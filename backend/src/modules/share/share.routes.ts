import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePatientAccess } from '../../middlewares/familyAccess.middleware';
import { requirePremiumFeature } from '../../middlewares/subscription.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './share.controller';
import * as schema from './share.schema';

const router = Router();

// Public doctor access routes (token-gated, 24h expiry)
router.get('/public/:token', controller.viewPublicSummary);
router.get('/public/:token/pdf', controller.downloadPublicPdf);

// Authenticated family management routes
router.use(authenticate);
router.get('/', requirePatientAccess('canGenerateShareLinks'), controller.listShareLinks);
router.post(
  '/',
  requirePatientAccess('canGenerateShareLinks'),
  requirePremiumFeature('1-Click Doctor Share'),
  validateBody(schema.createShareSchema),
  controller.createShareLink
);
router.delete('/:id', requirePatientAccess('canGenerateShareLinks'), controller.revokeShareLink);

export default router;
