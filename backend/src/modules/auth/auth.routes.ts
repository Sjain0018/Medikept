import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as controller from './auth.controller';
import * as schema from './auth.schema';

const router = Router();

router.post('/register-email', validateBody(schema.registerEmailSchema), controller.registerEmail);
router.post('/login-email', validateBody(schema.loginEmailSchema), controller.loginEmail);
router.post('/otp/request', validateBody(schema.requestOtpSchema), controller.requestOtp);
router.post('/otp/verify', validateBody(schema.verifyOtpSchema), controller.verifyOtp);
router.post('/refresh', validateBody(schema.refreshTokenSchema), controller.refresh);

router.get('/me', authenticate, controller.getMe);
router.patch('/role', authenticate, validateBody(schema.switchRoleSchema), controller.switchRole);
router.patch(
  '/preferences',
  authenticate,
  validateBody(schema.updatePreferencesSchema),
  controller.updatePreferences
);
router.post(
  '/push-token',
  authenticate,
  validateBody(schema.registerPushTokenSchema),
  controller.registerPushToken
);

export default router;
