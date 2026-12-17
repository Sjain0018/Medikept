import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './modules/auth/auth.routes';
import familyRoutes from './modules/family/family.routes';
import medicineRoutes from './modules/medicines/medicine.routes';
import reminderRoutes from './modules/reminders/reminder.routes';
import recordRoutes from './modules/records/record.routes';
import shareRoutes from './modules/share/share.routes';
import subscriptionRoutes from './modules/subscriptions/subscription.routes';
import { handleWebhook } from './modules/subscriptions/subscription.controller';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

export const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));

// Razorpay webhook MUST receive raw unparsed body for HMAC-SHA256 verification
app.post(
  '/api/v1/subscriptions/webhook',
  express.raw({ type: 'application/json' }),
  handleWebhook
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'family-health-api', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/family', familyRoutes);
app.use('/api/v1/medicines', medicineRoutes);
app.use('/api/v1/reminders', reminderRoutes);
app.use('/api/v1/records', recordRoutes);
app.use('/api/v1/share', shareRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
