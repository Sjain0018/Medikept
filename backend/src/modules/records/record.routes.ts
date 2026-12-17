import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePatientAccess } from '../../middlewares/familyAccess.middleware';
import { checkHealthRecordQuota } from '../../middlewares/subscription.middleware';
import { uploadRecordFiles } from '../../middlewares/upload.middleware';
import * as controller from './record.controller';

const router = Router();
router.use(authenticate);

router.get('/', requirePatientAccess('canViewRecords'), controller.listRecords);
router.post(
  '/',
  requirePatientAccess('canViewRecords'),
  checkHealthRecordQuota,
  uploadRecordFiles.array('files', 5),
  controller.createRecord
);
router.delete('/:id', requirePatientAccess('canViewRecords'), controller.archiveRecord);

export default router;
