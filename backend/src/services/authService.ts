import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, AuditLog, Category, Product, Coupon } from '../models';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import { emailService } from './emailService';
import { cacheService } from '../utils/cache';
import { auditService } from './auditService';
import { disconnectUserSockets } from '../config/socket';
import { getJwtSecret, getJwtRefreshSecret } from '../config/env';
import { logger } from '../config/logger';

const BCRYPT_SALT_ROUNDS = 12;
const PHONE_REGEX = /^[0-9+\-\s()]{8,20}$/;
const INVALID_CREDENTIALS_MESSAGE = 'Email hoặc mật khẩu không đúng.';
const DUMMY_PASSWORD_HASH = '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';

function createHttpError(message: string, statusCode: number) {
  const error: any = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getFirebaseAdminAuth() {
  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  if (!projectId) {
    const error: any = new Error('Firebase Authentication is not configured on the server (missing FIREBASE_PROJECT_ID).');
    error.statusCode = 500;
    throw error;
  }

  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

function mapFirebaseProvider(
  signInProvider?: string
): 'google' | 'facebook' | 'github' | 'apple' | 'phone' | 'firebase' {
  switch (signInProvider) {
    case 'google.com':
      return 'google';
    case 'facebook.com':
      return 'facebook';
    case 'github.com':
      return 'github';
    case 'apple.com':
      return 'apple';
    case 'phone':
      return 'phone';
    default:
      return 'firebase';
  }
}

const RESET_TOKEN_TTL_MINUTES = 15;
const MAX_REFRESH_SESSIONS = 5;

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function signAccessToken(user: any): string {
  const tv = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;
  return jwt.sign(
    { id: user._id, role: user.role, tv },
    getJwtSecret(),
    { expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as jwt.SignOptions['expiresIn'] }
  );
}

function signRefreshToken(user: any): string {
  const tv = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;
  return jwt.sign(
    { id: user._id, type: 'refresh', tv, jti: crypto.randomBytes(12).toString('hex') },
    getJwtRefreshSecret(),
    { expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
  );
}

async function issueAuthTokens(user: any, replaceHashedRefreshToken?: string) {
  const token = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const hashedRefresh = hashToken(refreshToken);

  const existingTokens: string[] = Array.isArray(user.refreshTokens) ? user.refreshTokens : [];
  const filteredTokens = replaceHashedRefreshToken
    ? existingTokens.filter((t) => t !== replaceHashedRefreshToken)
    : existingTokens;

  user.refreshTokens = [...filteredTokens, hashedRefresh].slice(-MAX_REFRESH_SESSIONS);
  await user.save();

  return { token, refreshToken };
}

function validatePasswordStrength(password: string) {
  if (!password || password.length < 8 || password.length > 128) {
    throw createHttpError('Password must be between 8 and 128 characters.', 400);
  }
  if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    throw createHttpError('Password must include at least one uppercase letter, one lowercase letter, and one number.', 400);
  }
}

function sanitizeUser(userDoc: any) {
  const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.refreshTokens;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return {
    ...obj,
    preferredCategories: Array.isArray(obj.preferredCategories) ? obj.preferredCategories : [],
    recentlyViewed: Array.isArray(obj.recentlyViewed) ? obj.recentlyViewed : [],
    savedAddresses: Array.isArray(obj.savedAddresses) ? obj.savedAddresses : [],
    savedCoupons: Array.isArray(obj.savedCoupons) ? obj.savedCoupons : [],
    id: obj._id
  };
}

function validateAddressPayload(data: any, isPartial = false) {
  const result: { label?: string; fullName?: string; phone?: string; address?: string } = {};

  if (!isPartial || data?.label !== undefined) {
    const rawLabel = data?.label === undefined ? '' : String(data.label).trim();
    const label = !isPartial && !rawLabel ? 'Home' : rawLabel;
    if (label.length < 1 || label.length > 40) {
      throw createHttpError('Address label must be between 1 and 40 characters.', 400);
    }
    result.label = label;
  }

  if (!isPartial || data?.fullName !== undefined) {
    const fullName = String(data?.fullName ?? '').trim();
    if (fullName.length < 2 || fullName.length > 80) {
      throw createHttpError('Recipient full name must be between 2 and 80 characters.', 400);
    }
    result.fullName = fullName;
  }

  if (!isPartial || data?.phone !== undefined) {
    const phone = String(data?.phone ?? '').trim();
    if (!PHONE_REGEX.test(phone)) {
      throw createHttpError('Please enter a valid phone number (8-20 characters).', 400);
    }
    result.phone = phone;
  }

  if (!isPartial || data?.address !== undefined) {
    const address = String(data?.address ?? '').trim();
    if (address.length < 5 || address.length > 300) {
      throw createHttpError('Shipping address must be between 5 and 300 characters.', 400);
    }
    result.address = address;
  }

  return result;
}

export const authService = {
  async login(email: string, password: string, ipAddress: string) {
    const normalizedEmail = email?.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      const error: any = new Error('Email and password are required.');
      error.statusCode = 400;
      throw error;
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password +refreshTokens');
    const passwordHash = user?.password || DUMMY_PASSWORD_HASH;
    const isMatch = await bcrypt.compare(password, passwordHash);

    if (!user || !user.password || !isMatch) {
      throw createHttpError(INVALID_CREDENTIALS_MESSAGE, 400);
    }

    const { token, refreshToken } = await issueAuthTokens(user);
    const formattedUser = sanitizeUser(user);

    try {
      await AuditLog.create({
        userId: user._id as any,
        action: 'LOGIN',
        targetType: 'User',
        targetId: user._id.toString(),
        ipAddress: ipAddress || ''
      });
    } catch (logErr) {
      logger.error({ err: logErr }, 'Failed to create login audit log');
    }

    return { token, refreshToken, user: formattedUser };
  },

  async register(name: string, email: string, password: string, ipAddress: string) {
    const trimmedName = name?.trim();
    const normalizedEmail = email?.trim().toLowerCase();
    if (!trimmedName || !normalizedEmail || !password) {
      const error: any = new Error('Please fill in all fields.');
      error.statusCode = 400;
      throw error;
    }

    validatePasswordStrength(password);

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      const error: any = new Error('Email already exists.');
      error.statusCode = 400;
      throw error;
    }

    const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'customer'
    });

    const { token, refreshToken } = await issueAuthTokens(user);
    const formattedUser = sanitizeUser(user);

    try {
      await AuditLog.create({
        userId: user._id as any,
        action: 'REGISTER',
        targetType: 'User',
        targetId: user._id.toString(),
        ipAddress: ipAddress || ''
      });
    } catch (logErr) {
      logger.error({ err: logErr }, 'Failed to create registration audit log');
    }

    return { token, refreshToken, user: formattedUser };
  },

  async getProfile(userDoc: any) {
    return sanitizeUser(userDoc);
  },

  async syncCart(userDoc: any, cart: any[]) {
    if (!cart || !Array.isArray(cart)) {
      const error: any = new Error('Cart items must be an array.');
      error.statusCode = 400;
      throw error;
    }

    userDoc.cart = cart;
    await userDoc.save();
    return true;
  },

  async getAllUsers() {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return users.map(u => ({
      ...u.toObject(),
      id: u._id
    }));
  },

  async updateUserRole(userId: string, role: string, actorId?: string, ipAddress?: string) {
    const validRoles = ['customer', 'admin', 'warehouse', 'support'];
    if (!validRoles.includes(role)) {
      const error: any = new Error('Invalid role specified.');
      error.statusCode = 400;
      throw error;
    }
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      const error: any = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }
    const existingUser = await User.findById(userId).select('role email');
    if (!existingUser) {
      const error: any = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }
    const previousRole = existingUser.role;
    const roleChanged = previousRole !== role;
    const updatePayload: any = roleChanged
      ? { $set: { role }, $inc: { tokenVersion: 1 } }
      : { $set: { role } };
    const user = await User.findByIdAndUpdate(userId, updatePayload, { returnDocument: 'after' }).select('-password');
    if (!user) {
      const error: any = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }
    if (roleChanged) {
      disconnectUserSockets(String(user._id));
    }
    await cacheService.invalidateByPrefix('cache:analytics:');
    await auditService.record({
      userId: actorId,
      action: 'USER_ROLE_UPDATE',
      targetType: 'User',
      targetId: String(user._id),
      oldValue: { role: previousRole, email: existingUser.email },
      newValue: { role: user.role, email: user.email },
      ipAddress,
    });
    return {
      ...user.toObject(),
      id: user._id
    };
  },

  async updateProfile(
    userDoc: any,
    data: {
      name?: string;
      avatar?: string;
      phone?: string;
      dateOfBirth?: Date | string | null;
      gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
    }
  ) {
    if (data.name !== undefined) {
      const trimmedName = String(data.name).trim();
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        const error: any = new Error('Name must be between 2 and 80 characters.');
        error.statusCode = 400;
        throw error;
      }
      userDoc.name = trimmedName;
    }

    if (data.avatar !== undefined) {
      const trimmedAvatar = String(data.avatar).trim();
      if (trimmedAvatar.length > 500) {
        const error: any = new Error('Avatar URL is too long.');
        error.statusCode = 400;
        throw error;
      }
      userDoc.avatar = trimmedAvatar;
    }

    if (data.phone !== undefined) {
      const trimmedPhone = String(data.phone).trim();
      if (trimmedPhone !== '' && !PHONE_REGEX.test(trimmedPhone)) {
        throw createHttpError('Phone number must be 8-20 valid characters.', 400);
      }
      userDoc.phone = trimmedPhone;
    }

    if (data.dateOfBirth !== undefined) {
      if (data.dateOfBirth === null || data.dateOfBirth === '') {
        userDoc.dateOfBirth = null;
      } else {
        const parsedDob = new Date(data.dateOfBirth);
        if (
          Number.isNaN(parsedDob.getTime()) ||
          parsedDob.getTime() > Date.now() ||
          parsedDob.getUTCFullYear() < 1900
        ) {
          throw createHttpError('Date of birth must be a valid past date.', 400);
        }
        userDoc.dateOfBirth = parsedDob;
      }
    }

    if (data.gender !== undefined) {
      const allowedGenders = ['male', 'female', 'other', 'prefer_not_to_say'];
      if (!allowedGenders.includes(data.gender)) {
        throw createHttpError('Invalid gender value.', 400);
      }
      userDoc.gender = data.gender;
    }

    await userDoc.save();
    return sanitizeUser(userDoc);
  },

  async getSavedVouchers(userId: string) {
    const user: any = await User.findById(userId).select('savedCoupons').lean();
    const couponIds = Array.isArray(user?.savedCoupons) ? user.savedCoupons : [];
    if (couponIds.length === 0) {
      return [];
    }

    const coupons = await Coupon.find({
      _id: { $in: couponIds },
      isDeleted: { $ne: true },
    })
      .sort({ endDate: 1 })
      .lean();

    const now = new Date();
    return coupons.map((c: any) => {
      let status: 'active' | 'expired' | 'exhausted' = 'active';
      if (!c.isActive || new Date(c.endDate) < now || new Date(c.startDate) > now) {
        status = 'expired';
      } else if (c.usedCount >= c.usageLimit) {
        status = 'exhausted';
      }
      return {
        ...c,
        id: c._id,
        status,
      };
    });
  },

  async saveVoucher(userId: string, couponId: string) {
    if (!mongoose.Types.ObjectId.isValid(couponId)) {
      throw createHttpError('Coupon not found.', 404);
    }

    const coupon = await Coupon.findById(couponId);
    if (!coupon || coupon.isDeleted) {
      throw createHttpError('Coupon not found.', 404);
    }

    const now = new Date();
    if (!coupon.isActive || coupon.endDate < now || coupon.usedCount >= coupon.usageLimit) {
      throw createHttpError('This voucher is no longer active or has reached its usage limit.', 400);
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { $addToSet: { savedCoupons: coupon._id } },
      { returnDocument: 'after' }
    ).select('savedCoupons');

    return (updated?.savedCoupons || []).map((id: any) => String(id));
  },

  async removeSavedVoucher(userId: string, couponId: string) {
    if (!mongoose.Types.ObjectId.isValid(couponId)) {
      throw createHttpError('Invalid coupon ID.', 400);
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { $pull: { savedCoupons: new mongoose.Types.ObjectId(couponId) } },
      { returnDocument: 'after' }
    ).select('savedCoupons');

    return (updated?.savedCoupons || []).map((id: any) => String(id));
  },

  async changePassword(userDoc: any, data: { currentPassword?: string; newPassword?: string }) {
    const currentPassword = data?.currentPassword || '';
    const newPassword = data?.newPassword || '';

    if (!currentPassword || !newPassword) {
      const error: any = new Error('Current password and new password are required.');
      error.statusCode = 400;
      throw error;
    }

    validatePasswordStrength(newPassword);

    if (currentPassword === newPassword) {
      const error: any = new Error('New password must be different from your current password.');
      error.statusCode = 400;
      throw error;
    }

    const userWithPassword = await User.findById(userDoc._id).select('+password +refreshTokens');
    if (!userWithPassword) {
      const error: any = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

    const isMatch = await bcrypt.compare(currentPassword, userWithPassword.password || '');
    if (!isMatch) {
      const error: any = new Error('Current password is incorrect.');
      error.statusCode = 400;
      throw error;
    }

    const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
    userWithPassword.password = await bcrypt.hash(newPassword, salt);
    userWithPassword.refreshTokens = [];
    userWithPassword.tokenVersion = (userWithPassword.tokenVersion ?? 0) + 1;
    await userWithPassword.save();
    disconnectUserSockets(String(userWithPassword._id));

    try {
      await AuditLog.create({
        userId: userDoc._id as any,
        action: 'CHANGE_PASSWORD',
        targetType: 'User',
        targetId: userDoc._id.toString(),
        ipAddress: ''
      });
    } catch (logErr) {
      logger.error({ err: logErr }, 'Failed to create password change audit log');
    }

    return true;
  },

  async updatePreferences(userDoc: any, preferredCategories: unknown) {
    if (!Array.isArray(preferredCategories)) {
      throw createHttpError('preferredCategories must be an array.', 400);
    }

    const rawIds = preferredCategories.map((id) => String(id ?? '').trim());
    for (const id of rawIds) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createHttpError('One or more category IDs are invalid.', 400);
      }
    }

    const uniqueIds = Array.from(new Set(rawIds));
    if (uniqueIds.length > 5) {
      throw createHttpError('You can select up to 5 preferred categories.', 400);
    }

    if (uniqueIds.length > 0) {
      const existingCount = await Category.countDocuments({ _id: { $in: uniqueIds } });
      if (existingCount !== uniqueIds.length) {
        throw createHttpError('One or more selected categories do not exist.', 400);
      }
    }

    userDoc.preferredCategories = uniqueIds.map((id) => new mongoose.Types.ObjectId(id));
    await userDoc.save();
    return sanitizeUser(userDoc);
  },

  async getAddresses(userDoc: any) {
    return (userDoc.savedAddresses || []).map((addr: any) =>
      typeof addr.toObject === 'function' ? addr.toObject() : addr
    );
  },

  async addAddress(userDoc: any, data: any) {
    const validated = validateAddressPayload(data, false);
    userDoc.savedAddresses = userDoc.savedAddresses || [];

    if (userDoc.savedAddresses.length >= 10) {
      throw createHttpError('You can save up to 10 shipping addresses.', 400);
    }

    const shouldBeDefault = userDoc.savedAddresses.length === 0 || Boolean(data?.isDefault);
    if (shouldBeDefault) {
      userDoc.savedAddresses.forEach((addr: any) => {
        addr.isDefault = false;
      });
    }

    userDoc.savedAddresses.push({
      label: validated.label || 'Home',
      fullName: validated.fullName!,
      phone: validated.phone!,
      address: validated.address!,
      isDefault: shouldBeDefault
    });

    await userDoc.save();
    return sanitizeUser(userDoc);
  },

  async updateAddress(userDoc: any, addressId: string, data: any) {
    if (!mongoose.Types.ObjectId.isValid(addressId)) {
      throw createHttpError('Invalid address ID.', 400);
    }

    userDoc.savedAddresses = userDoc.savedAddresses || [];
    const target = userDoc.savedAddresses.find((addr: any) => String(addr._id) === addressId);
    if (!target) {
      throw createHttpError('Saved address not found.', 404);
    }

    const validated = validateAddressPayload(data, true);
    if (validated.label !== undefined) target.label = validated.label;
    if (validated.fullName !== undefined) target.fullName = validated.fullName;
    if (validated.phone !== undefined) target.phone = validated.phone;
    if (validated.address !== undefined) target.address = validated.address;

    if (data?.isDefault === true) {
      userDoc.savedAddresses.forEach((addr: any) => {
        addr.isDefault = String(addr._id) === addressId;
      });
    } else if (data?.isDefault === false && target.isDefault) {
      const fallback = userDoc.savedAddresses.find((addr: any) => String(addr._id) !== addressId);
      if (fallback) {
        target.isDefault = false;
        fallback.isDefault = true;
      } else {
        target.isDefault = true;
      }
    }

    await userDoc.save();
    return sanitizeUser(userDoc);
  },

  async deleteAddress(userDoc: any, addressId: string) {
    if (!mongoose.Types.ObjectId.isValid(addressId)) {
      throw createHttpError('Invalid address ID.', 400);
    }

    userDoc.savedAddresses = userDoc.savedAddresses || [];
    const idx = userDoc.savedAddresses.findIndex((addr: any) => String(addr._id) === addressId);
    if (idx === -1) {
      throw createHttpError('Saved address not found.', 404);
    }

    const wasDefault = Boolean(userDoc.savedAddresses[idx].isDefault);
    userDoc.savedAddresses.splice(idx, 1);

    if (wasDefault && userDoc.savedAddresses.length > 0) {
      userDoc.savedAddresses[0].isDefault = true;
    }

    await userDoc.save();
    return sanitizeUser(userDoc);
  },

  async getRecentlyViewed(userId: string) {
    const user = await User.findById(userId).populate({
      path: 'recentlyViewed.productId',
      match: { isDeleted: { $ne: true } },
      populate: { path: 'categoryId', select: 'name slug' }
    });

    if (!user) {
      throw createHttpError('User not found.', 404);
    }

    const validEntries = (user.recentlyViewed || [])
      .filter((entry: any) => entry && entry.productId)
      .sort((a: any, b: any) => new Date(b.viewedAt || 0).getTime() - new Date(a.viewedAt || 0).getTime());

    return validEntries.map((entry: any) => {
      const prodDoc = entry.productId;
      const prodObj = typeof prodDoc.toObject === 'function' ? prodDoc.toObject() : { ...prodDoc };
      return {
        ...prodObj,
        id: prodObj._id,
        category: prodObj.categoryId,
        viewedAt: entry.viewedAt
      };
    });
  },

  async recordRecentlyViewed(userId: string, productId: string) {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      throw createHttpError('Invalid product ID.', 400);
    }

    const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } }).select('_id');
    if (!product) {
      throw createHttpError('Product not found.', 404);
    }

    const objectId = new mongoose.Types.ObjectId(productId);
    await User.findByIdAndUpdate(userId, {
      $pull: { recentlyViewed: { productId: objectId } }
    });
    await User.findByIdAndUpdate(userId, {
      $push: {
        recentlyViewed: {
          $each: [{ productId: objectId, viewedAt: new Date() }],
          $position: 0,
          $slice: 16
        }
      }
    });

    return this.getRecentlyViewed(userId);
  },

  async clearRecentlyViewed(userId: string) {
    await User.findByIdAndUpdate(userId, { $set: { recentlyViewed: [] } });
    return [];
  },

  async refreshSession(rawRefreshToken: string) {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      const error: any = new Error('Refresh token is required.');
      error.statusCode = 401;
      throw error;
    }

    let decoded: any;
    try {
      decoded = jwt.verify(rawRefreshToken, getJwtRefreshSecret());
    } catch {
      const error: any = new Error('Refresh token is invalid or expired.');
      error.statusCode = 401;
      throw error;
    }

    if (!decoded?.id || decoded.type !== 'refresh') {
      const error: any = new Error('Invalid refresh token payload.');
      error.statusCode = 401;
      throw error;
    }

    const user = await User.findById(decoded.id).select('+refreshTokens');
    const hashedIncoming = hashToken(rawRefreshToken);

    if (!user) {
      const error: any = new Error('Refresh token has been revoked.');
      error.statusCode = 401;
      throw error;
    }

    const currentTv = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;
    const isPresent = Array.isArray(user.refreshTokens) && user.refreshTokens.includes(hashedIncoming);

    if (!isPresent || (typeof decoded.tv === 'number' && decoded.tv !== currentTv)) {
      // Refresh token reuse or post-revocation replay detected: revoke every active session
      user.refreshTokens = [];
      user.tokenVersion = currentTv + 1;
      await user.save();
      disconnectUserSockets(String(user._id));

      try {
        await AuditLog.create({
          userId: user._id as any,
          action: 'REFRESH_TOKEN_REUSE_DETECTED',
          targetType: 'User',
          targetId: user._id.toString(),
          ipAddress: ''
        });
      } catch (logErr) {
        logger.error({ err: logErr }, 'Failed to create refresh reuse audit log');
      }

      const error: any = new Error('Refresh token has been revoked.');
      error.statusCode = 401;
      throw error;
    }

    const { token, refreshToken } = await issueAuthTokens(user, hashedIncoming);
    return { token, refreshToken, user: sanitizeUser(user) };
  },

  async logoutAll(userId: string, ipAddress = '') {
    await User.findByIdAndUpdate(userId, {
      $set: { refreshTokens: [] },
      $inc: { tokenVersion: 1 },
    });
    disconnectUserSockets(String(userId));

    try {
      await AuditLog.create({
        userId: userId as any,
        action: 'LOGOUT_ALL',
        targetType: 'User',
        targetId: String(userId),
        ipAddress: ipAddress || ''
      });
    } catch (logErr) {
      logger.error({ err: logErr }, 'Failed to create logout-all audit log');
    }

    return true;
  },

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      return true;
    }

    try {
      const decoded: any = jwt.verify(rawRefreshToken, getJwtRefreshSecret());
      if (decoded?.id) {
        await User.updateOne(
          { _id: decoded.id },
          { $pull: { refreshTokens: hashToken(rawRefreshToken) } }
        );
      }
    } catch {
      // Best-effort cleanup; ignore expired or malformed tokens on logout
    }
    return true;
  },

  async forgotPassword(email: string, clientOrigin?: string) {
    const normalizedEmail = email?.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      const error: any = new Error('Please enter a valid email address.');
      error.statusCode = 400;
      throw error;
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+resetPasswordToken +resetPasswordExpires');
    if (!user) {
      // Do not leak whether an account exists
      return true;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
    await user.save();

    const baseClientUrl = (process.env.CLIENT_URL || clientOrigin || 'http://localhost:3000').replace(/\/+$/, '');
    const resetUrl = `${baseClientUrl}/reset-password?token=${rawToken}`;

    // Dispatch password reset email asynchronously to prevent timing-based email enumeration
    const emailPayload = {
      to: user.email,
      name: user.name,
      resetUrl,
      expiresInMinutes: RESET_TOKEN_TTL_MINUTES
    };
    setImmediate(() => {
      emailService.sendPasswordResetEmail(emailPayload).catch((err) => {
        logger.error({ err }, 'Failed to send password reset email');
      });
    });

    return true;
  },

  async resetPassword(rawToken: string, newPassword: string, ipAddress = '') {
    const token = rawToken?.trim();
    if (!token) {
      const error: any = new Error('Password reset token is required.');
      error.statusCode = 400;
      throw error;
    }

    validatePasswordStrength(newPassword);

    const hashedToken = hashToken(token);
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() }
    }).select('+password +refreshTokens +resetPasswordToken +resetPasswordExpires');

    if (!user) {
      const error: any = new Error('Password reset link is invalid or has expired.');
      error.statusCode = 400;
      throw error;
    }

    const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.refreshTokens = [];
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    disconnectUserSockets(String(user._id));

    try {
      await AuditLog.create({
        userId: user._id as any,
        action: 'RESET_PASSWORD',
        targetType: 'User',
        targetId: user._id.toString(),
        ipAddress: ipAddress || ''
      });
    } catch (logErr) {
      logger.error({ err: logErr }, 'Failed to create password reset audit log');
    }

    return true;
  },

  async loginWithFirebase(idToken: string, ipAddress = '') {
    const cleanToken = idToken?.trim();
    if (!cleanToken) {
      const error: any = new Error('Firebase ID token is required.');
      error.statusCode = 400;
      throw error;
    }

    let decoded: DecodedIdToken;
    try {
      decoded = await getFirebaseAdminAuth().verifyIdToken(cleanToken);
    } catch (err: any) {
      if (err?.statusCode === 500) throw err;
      const error: any = new Error('Invalid or expired Firebase authentication token.');
      error.statusCode = 401;
      throw error;
    }

    const normalizedEmail = decoded.email?.trim().toLowerCase();
    const phone = decoded.phone_number?.trim();
    const provider = mapFirebaseProvider(decoded.firebase?.sign_in_provider);

    if (!normalizedEmail && !phone) {
      const error: any = new Error('Authenticated account must provide an email address or phone number.');
      error.statusCode = 400;
      throw error;
    }

    let user = await User.findOne({ firebaseUid: decoded.uid }).select('+refreshTokens');
    let auditAction = 'SOCIAL_LOGIN';

    if (!user && normalizedEmail) {
      const emailMatch = await User.findOne({ email: normalizedEmail }).select('+refreshTokens');
      if (emailMatch) {
        if (decoded.email_verified !== true) {
          throw createHttpError(
            'Email address from social provider is not verified and cannot be linked to an existing account.',
            403
          );
        }
        user = emailMatch;
      }
    }

    if (!user && phone) {
      user = await User.findOne({ phone }).select('+refreshTokens');
    }

    if (!user) {
      if (normalizedEmail && decoded.email_verified === false) {
        throw createHttpError('Please verify your social account email address before signing in.', 403);
      }
      auditAction = 'SOCIAL_REGISTER';
      const fallbackEmail = normalizedEmail || `${decoded.uid}@phone.uconext.local`;
      user = await User.create({
        name: decoded.name?.trim() || (normalizedEmail ? normalizedEmail.split('@')[0] : phone || 'UCONEXT User'),
        email: fallbackEmail,
        firebaseUid: decoded.uid,
        phone: phone || undefined,
        authProvider: provider,
        avatar: decoded.picture || undefined,
        role: 'customer'
      });
    } else {
      let changed = false;
      if (!user.firebaseUid) {
        user.firebaseUid = decoded.uid;
        changed = true;
      }
      if (!user.phone && phone) {
        user.phone = phone;
        changed = true;
      }
      if (!user.avatar && decoded.picture) {
        user.avatar = decoded.picture;
        changed = true;
      }
      if (changed) {
        await user.save();
      }
    }

    const { token, refreshToken } = await issueAuthTokens(user);
    const formattedUser = sanitizeUser(user);

    try {
      await AuditLog.create({
        userId: user._id as any,
        action: auditAction,
        targetType: 'User',
        targetId: user._id.toString(),
        ipAddress: ipAddress || ''
      });
    } catch (logErr) {
      logger.error({ err: logErr }, 'Failed to create Firebase auth audit log');
    }

    return { token, refreshToken, user: formattedUser };
  }
};
