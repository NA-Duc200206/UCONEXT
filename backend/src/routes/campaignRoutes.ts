import { Router } from 'express';
import { campaignController } from '../controllers/campaignController';
import { authenticateToken, isAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createCampaignSchema, updateCampaignSchema } from '../schemas/campaign';
import { idParamSchema } from '../schemas/common';

const router = Router();

router.get('/active', campaignController.getActive);

router.get('/', authenticateToken, isAdmin, campaignController.getAll);
router.post('/', authenticateToken, isAdmin, validate({ body: createCampaignSchema }), campaignController.create);
router.put(
  '/:id',
  authenticateToken,
  isAdmin,
  validate({ params: idParamSchema, body: updateCampaignSchema }),
  campaignController.update
);
router.delete(
  '/:id',
  authenticateToken,
  isAdmin,
  validate({ params: idParamSchema }),
  campaignController.delete
);

export default router;
