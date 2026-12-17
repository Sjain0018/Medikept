import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './subscription.controller';
import * as schema from './subscription.schema';

const router = Router();

router.get('/plans', controller.getPlans);

// Authenticated routes (webhook is mounted directly in app.ts with express.raw)
router.use(authenticate);
router.get('/status', controller.getStatus);
router.post('/order', validateBody(schema.createOrderSchema), controller.createOrder);
router.post('/verify', validateBody(schema.verifyPaymentSchema), controller.verifyPayment);

export default router;
