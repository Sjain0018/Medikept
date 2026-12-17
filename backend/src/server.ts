import { app } from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { startReminderCron } from './modules/reminders/reminder.cron';

async function bootstrap() {
  await connectDB();
  startReminderCron();

  const server = app.listen(env.PORT, () => {
    console.log(`[Server] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = () => {
    console.log('[Server] Shutting down gracefully...');
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[Bootstrap] Fatal error:', err);
  process.exit(1);
});
