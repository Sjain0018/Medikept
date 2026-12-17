import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePatientAccess } from '../../middlewares/familyAccess.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './reminder.controller';
import * as schema from './reminder.schema';

const router = Router();
router.use(authenticate);

router.get('/today', requirePatientAccess(), controller.getToday);
router.get('/history', requirePatientAccess(), controller.getHistory);
router.post(
  '/:logId/action',
  requirePatientAccess(),
  validateBody(schema.reminderActionSchema),
  controller.handleAction
);

export default router;
