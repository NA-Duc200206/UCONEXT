import { Router } from 'express';
import { supportController } from '../controllers/supportController';
import { authenticateToken, isAdmin, optionalAuthenticateToken } from '../middleware/auth';
import { supportCreateLimiter, supportLookupLimiter } from '../middleware/rateLimits';
import { validate } from '../middleware/validate';
import {
  createSupportTicketSchema,
  lookupSupportTicketSchema,
  listSupportTicketsQuerySchema,
  updateSupportTicketSchema,
} from '../schemas/support';
import { idParamSchema } from '../schemas/common';

const router = Router();

router.post(
  '/tickets',
  supportCreateLimiter,
  optionalAuthenticateToken,
  validate({ body: createSupportTicketSchema }),
  supportController.createTicket
);
router.post(
  '/tickets/lookup',
  supportLookupLimiter,
  validate({ body: lookupSupportTicketSchema }),
  supportController.lookupTicket
);
router.get('/tickets/mine', authenticateToken, supportController.getMyTickets);

// Admin
router.get(
  '/tickets',
  authenticateToken,
  isAdmin,
  validate({ query: listSupportTicketsQuerySchema }),
  supportController.getAllTickets
);
router.patch(
  '/tickets/:id',
  authenticateToken,
  isAdmin,
  validate({ params: idParamSchema, body: updateSupportTicketSchema }),
  supportController.updateTicket
);

export default router;
