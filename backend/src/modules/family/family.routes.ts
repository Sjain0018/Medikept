import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { checkFamilyLinkQuota } from '../../middlewares/subscription.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './family.controller';
import * as schema from './family.schema';

const router = Router();

router.use(authenticate);

router.get('/', controller.listMembers);
router.post('/invite', checkFamilyLinkQuota, validateBody(schema.createInviteSchema), controller.createInvite);
router.post('/accept', checkFamilyLinkQuota, validateBody(schema.acceptInviteSchema), controller.acceptInvite);
router.delete('/:linkId', controller.revokeLink);

export default router;
