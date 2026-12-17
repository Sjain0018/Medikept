import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePatientAccess } from '../../middlewares/familyAccess.middleware';
import { checkMedicineQuota } from '../../middlewares/subscription.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './medicine.controller';
import * as schema from './medicine.schema';

const router = Router();
router.use(authenticate);

router.get('/', requirePatientAccess(), controller.listMedicines);
router.post(
  '/',
  requirePatientAccess('canManageMedicines'),
  checkMedicineQuota,
  validateBody(schema.createMedicineSchema),
  controller.createMedicine
);
router.patch(
  '/:id',
  requirePatientAccess('canManageMedicines'),
  validateBody(schema.updateMedicineSchema),
  controller.updateMedicine
);
router.delete('/:id', requirePatientAccess('canManageMedicines'), controller.deleteMedicine);

export default router;
