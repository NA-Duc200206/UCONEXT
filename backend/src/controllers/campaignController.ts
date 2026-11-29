import { Request, Response } from 'express';
import { campaignService } from '../services/campaignService';
import { sendSafeError } from '../middleware/errorHandler';

function getClientIp(req: Request): string {
  return req.ip || req.socket?.remoteAddress || '';
}

export const campaignController = {
  async getActive(_req: Request, res: Response) {
    try {
      const campaigns = await campaignService.getActiveCampaigns();
      return res.status(200).json({ campaigns });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async getAll(_req: Request, res: Response) {
    try {
      const campaigns = await campaignService.getAllAdmin();
      return res.status(200).json({ campaigns });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async create(req: any, res: Response) {
    try {
      const campaign = await campaignService.create(
        req.body,
        req.user?._id ? String(req.user._id) : undefined,
        getClientIp(req)
      );
      return res.status(201).json({ message: 'Campaign created successfully.', campaign });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async update(req: any, res: Response) {
    try {
      const campaign = await campaignService.update(
        String(req.params.id),
        req.body,
        req.user?._id ? String(req.user._id) : undefined,
        getClientIp(req)
      );
      return res.status(200).json({ message: 'Campaign updated successfully.', campaign });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async delete(req: any, res: Response) {
    try {
      await campaignService.delete(
        String(req.params.id),
        req.user?._id ? String(req.user._id) : undefined,
        getClientIp(req)
      );
      return res.status(200).json({ message: 'Campaign deleted successfully.' });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },
};
