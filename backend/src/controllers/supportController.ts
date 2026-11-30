import { Request, Response } from 'express';
import { supportService } from '../services/supportService';
import { sendSafeError } from '../middleware/errorHandler';

function getClientIp(req: Request): string {
  return req.ip || req.socket?.remoteAddress || '';
}

export const supportController = {
  async createTicket(req: any, res: Response) {
    try {
      const ticket = await supportService.createTicket(req.body, req.user);
      return res.status(201).json({
        message: 'Support ticket submitted successfully.',
        ticket,
      });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async lookupTicket(req: Request, res: Response) {
    try {
      const { ticketCode, email } = req.body;
      const ticket = await supportService.lookupTicket(ticketCode, email);
      return res.status(200).json({ ticket });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async getMyTickets(req: any, res: Response) {
    try {
      const tickets = await supportService.getUserTickets(String(req.user._id));
      return res.status(200).json({ tickets });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async getAllTickets(req: Request, res: Response) {
    try {
      const result = await supportService.getAllTicketsAdmin(req.query as any);
      return res.status(200).json(result);
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },

  async updateTicket(req: any, res: Response) {
    try {
      const ticket = await supportService.updateTicketAdmin(
        String(req.params.id),
        req.body,
        req.user?._id ? String(req.user._id) : undefined,
        getClientIp(req)
      );
      return res.status(200).json({
        message: 'Support ticket updated successfully.',
        ticket,
      });
    } catch (error: any) {
      return sendSafeError(res, error, 500);
    }
  },
};
