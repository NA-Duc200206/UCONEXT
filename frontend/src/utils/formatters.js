/**
 * Format number to Vietnamese currency format (VND)
 * @param {number} amount
 * @returns {string} e.g. "1.500.000 ₫"
 */
export function formatVND(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '0 ₫';
  }
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))} ₫`;
}

/**
 * Format ISO date string to localized readable datetime (Vietnamese)
 * @param {string|Date} date
 * @returns {string}
 */
export function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';

  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatShortDate(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';

  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Vietnamese category display names
 */
export function translateCategoryName(name = '') {
  const map = {
    Cosmetics: 'Làm đẹp',
    Beauty: 'Làm đẹp',
    Fashion: 'Thời trang',
    Accessories: 'Đồng hồ',
    Watches: 'Đồng hồ',
    'Bags, Eyewear': 'Túi xách và Kính mắt',
    'Bags, Luggage': 'Túi xách và Hành lý',
    'Eyewear, Jewelry': 'Kính mắt và Trang sức',
    Electronics: 'Công nghệ thông minh',
    'Smart Technology': 'Công nghệ thông minh',
    Computing: 'Máy tính',
    'Laptops, Tablets': 'Laptop và Máy tính bảng',
    'Monitors, Desk': 'Màn hình và Bàn làm việc',
    Audio: 'Âm thanh',
    'Tech Gear': 'Phụ kiện công nghệ',
    'Charging, Storage': 'Sạc và Lưu trữ',
    'Tops, Shirts': 'Áo thun và Sơ mi',
    Outerwear: 'Áo khoác',
    'Bottoms, Dresses': 'Quần và Đầm',
    Skincare: 'Chăm sóc da',
    Fragrance: 'Nước hoa',
    'Makeup, Hair': 'Trang điểm và Tóc',
    'Kitchen, Coffee': 'Bếp và Cà phê',
    'Home & Living': 'Nhà cửa và Đời sống',
    'Home Living': 'Nhà cửa và Đời sống',
  };
  return map[name] || name;
}

/**
 * Category descriptions in Vietnamese
 */
export function translateCategoryDesc(name = '', fallback = '') {
  const map = {
    Cosmetics: 'Chăm sóc da chuyên sâu, nước hoa cao cấp và mỹ phẩm chính hãng',
    Skincare: 'Serum, kem dưỡng ẩm, sữa rửa mặt và chống nắng hằng ngày',
    Fragrance: 'Nước hoa Eau de Parfum và Cologne lưu hương tinh tế',
    'Makeup, Hair': 'Son môi, phấn nền và tinh dầu dưỡng tóc cao cấp',
    'Tops, Shirts': 'Áo thun, polo, áo len và sơ mi cắt may tinh tế',
    Outerwear: 'Áo khoác dáng dài, áo da, blazer và áo giữ nhiệt',
    'Bottoms, Dresses': 'Quần jeans, quần âu, jogger và đầm thiết kế',
    Watches: 'Đồng hồ cơ, automatic và đồng hồ thông minh',
    'Bags, Luggage': 'Balo, túi đeo chéo, ví da và vali cabin cao cấp',
    'Eyewear, Jewelry': 'Kính râm thiết kế, trang sức tinh xảo và thắt lưng da',
    'Laptops, Tablets': 'Ultrabook, máy tính bảng và máy đọc sách gọn nhẹ',
    'Monitors, Desk': 'Màn hình đồ họa, bàn phím cơ và chuột chuẩn xác',
    Audio: 'Tai nghe không dây, earbuds, micro và loa di động',
    'Charging, Storage': 'Sạc nhanh GaN, pin dự phòng, ổ cứng SSD và camera hành động',
    'Kitchen, Coffee': 'Dụng cụ pha cà phê thủ công, nồi gang và thiết bị bếp',
    'Home & Living': 'Tiện ích gia đình hiện đại, tối giản và bền bỉ',
    'Home Living': 'Máy hút bụi thông minh, lọc không khí, đèn và chăn ga cao cấp',
  };
  return map[name] || fallback || '';
}

export function formatOrderStatus(status = '') {
  const map = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    packaging: 'Đang đóng gói',
    shipping: 'Đang giao hàng',
    delivered: 'Đã giao',
    completed: 'Hoàn tất',
    cancelled: 'Đã hủy',
    refund_requested: 'Yêu cầu hoàn tiền',
    refund_completed: 'Đã hoàn tiền',
  };
  return map[String(status).toLowerCase()] || status;
}

export function formatPaymentStatus(status = '') {
  const map = {
    pending: 'Chờ thanh toán',
    paid: 'Đã thanh toán',
    failed: 'Thanh toán thất bại',
    review: 'Cần kiểm tra',
  };
  return map[String(status).toLowerCase()] || status;
}

export function formatTicketStatus(status = '') {
  const map = {
    open: 'Mới tiếp nhận',
    in_progress: 'Đang xử lý',
    resolved: 'Đã giải quyết',
    closed: 'Đã đóng',
  };
  return map[String(status).toLowerCase()] || status;
}

export function formatTicketCategory(category = '') {
  const map = {
    order: 'Đơn hàng',
    payment: 'Thanh toán / VNPAY',
    shipping: 'Vận chuyển',
    return: 'Đổi trả và Hoàn tiền',
    account: 'Tài khoản',
    other: 'Khác',
  };
  return map[String(category).toLowerCase()] || category;
}

/**
 * Editorial curated images for categories
 */
export function getCategoryEditorialImage(name = '') {
  const map = {
    Cosmetics: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&q=80&w=900',
    Skincare: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=900',
    Fragrance: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=900',
    'Makeup, Hair': 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=900',
    Fashion: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=900',
    'Tops, Shirts': 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&q=80&w=900',
    Outerwear: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=900',
    'Bottoms, Dresses': 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80&w=900',
    Accessories: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=900',
    Watches: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=900',
    'Bags, Luggage': 'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&q=80&w=900',
    'Eyewear, Jewelry': 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=900',
    Electronics: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=900',
    'Laptops, Tablets': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80&w=900',
    'Monitors, Desk': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=900',
    Audio: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=900',
    'Charging, Storage': 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80&w=900',
    'Kitchen, Coffee': 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=900',
    'Home & Living': 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=900',
    'Home Living': 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=900',
  };
  return map[name] || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=900';
}

export const FALLBACK_IMAGE_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23e2e8f0'/%3E%3Cpath d='M250 245h100v110H250z' fill='none' stroke='%2394a3b8' stroke-width='6' rx='10'/%3E%3Ccircle cx='280' cy='278' r='10' fill='%2394a3b8'/%3E%3Cpath d='M255 340l32-34 22 22 18-18 18 30z' fill='%2394a3b8'/%3E%3C/svg%3E";

export function getSafeImageUrl(url) {
  if (!url) return FALLBACK_IMAGE_URL;
  if (url.includes('photo-1590564313990-98a8d0d9a70e')) {
    return 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&q=80&w=800';
  }
  return url;
}

export function handleImageError(e) {
  if (e?.currentTarget) {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_IMAGE_URL;
  }
}
