import cron from 'node-cron';
import { Medicine } from '../../models/Medicine.model';
import { ReminderLog } from '../../models/ReminderLog.model';
import { User } from '../../models/User.model';
import { sendPushNotifications } from '../../config/push';
import { floorToMinute, getLocalTimeParts } from '../../utils/timezone';
import { getCaregiverPushTokens, isMedicineDueOnDate } from './reminder.service';

let isTickRunning = false;

function buildLocalizedBody(
  medName: string,
  dosage: string,
  mealRelation: string,
  lang: 'en' | 'hi',
  customPrompt?: { en?: string; hi?: string }
): { title: string; body: string } {
  if (lang === 'hi') {
    const mealHi: Record<string, string> = {
      before_food: 'खाने से पहले',
      after_food: 'खाने के बाद',
      with_food: 'खाने के साथ',
      anytime: 'किसी भी समय',
    };
    return {
      title: `💊 दवाई का समय: ${medName}`,
      body: customPrompt?.hi || `${medName} (${dosage}) लें — ${mealHi[mealRelation] || ''}`.trim(),
    };
  }

  const mealEn: Record<string, string> = {
    before_food: 'before food',
    after_food: 'after food',
    with_food: 'with food',
    anytime: 'anytime',
  };
  return {
    title: `💊 Medicine Time: ${medName}`,
    body: customPrompt?.en || `Please take ${medName} (${dosage}) ${mealEn[mealRelation] || ''}`.trim(),
  };
}

export async function runReminderTick(): Promise<void> {
  if (isTickRunning) return;
  isTickRunning = true;

  try {
    const now = floorToMinute(new Date());

    // 1. Dispatch due medicines for the current minute
    const activeMedicines = await Medicine.find({
      isActive: true,
      $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }],
    });

    for (const med of activeMedicines) {
      const tz = med.timezone || 'Asia/Kolkata';
      if (!isMedicineDueOnDate(med, now, tz)) continue;

      const local = getLocalTimeParts(now, tz);
      const dueSlot = med.slots.find((s) => s.time === local.hhmm);
      if (!dueSlot) continue;

      // Upsert idempotently for (medicineId, scheduledAt)
      const log = await ReminderLog.findOneAndUpdate(
        { medicineId: med._id, scheduledAt: now },
        {
          $setOnInsert: {
            medicineId: med._id,
            patientId: med.patientId,
            slotLabel: dueSlot.label,
            scheduledAt: now,
            status: 'pending',
          },
        },
        { upsert: true, new: true }
      );

      if (log.status === 'pending' && !log.patientNotifiedAt) {
        const patient = await User.findById(med.patientId).select('pushTokens preferences');
        if (patient) {
          const lang = patient.preferences?.language || 'en';
          const msg = buildLocalizedBody(med.name, med.dosage, med.mealRelation, lang, med.voicePrompt);
          const tokens = patient.pushTokens.map((p) => p.token);

          await sendPushNotifications({
            tokens,
            title: msg.title,
            body: msg.body,
            categoryId: 'MEDICINE_REMINDER',
            data: {
              type: 'MEDICINE_DUE',
              logId: String(log._id),
              medicineId: String(med._id),
              medicineName: med.name,
              dosage: med.dosage,
              mealRelation: med.mealRelation,
              language: lang,
              voiceText: msg.body,
            },
          });

          log.status = 'notified';
          log.patientNotifiedAt = new Date();
          await log.save();
        }
      }
    }

    // 2. Re-notify snoozed reminders whose 15-min snooze has elapsed
    const dueSnoozes = await ReminderLog.find({
      status: 'snoozed',
      snoozedUntil: { $lte: new Date() },
    }).populate('medicineId', 'name dosage mealRelation voicePrompt');

    for (const log of dueSnoozes) {
      const med = log.medicineId as unknown as {
        _id: string;
        name: string;
        dosage: string;
        mealRelation: string;
        voicePrompt?: { en?: string; hi?: string };
      };
      const patient = await User.findById(log.patientId).select('pushTokens preferences');
      if (patient && med) {
        const lang = patient.preferences?.language || 'en';
        const msg = buildLocalizedBody(med.name, med.dosage, med.mealRelation, lang, med.voicePrompt);
        await sendPushNotifications({
          tokens: patient.pushTokens.map((p) => p.token),
          title: `⏰ Snooze Reminder: ${med.name}`,
          body: msg.body,
          categoryId: 'MEDICINE_REMINDER',
          data: {
            type: 'MEDICINE_DUE',
            logId: String(log._id),
            medicineName: med.name,
            dosage: med.dosage,
            language: lang,
            voiceText: msg.body,
          },
        });
      }
      log.status = 'notified';
      log.snoozedUntil = undefined;
      await log.save();
    }

    // 3. Detect missed doses (30 minutes past scheduledAt without Taken/Skipped)
    const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
    const missedCandidates = await ReminderLog.find({
      status: { $in: ['pending', 'notified'] },
      scheduledAt: { $lte: thirtyMinsAgo },
      caregiverAlertedMissedAt: { $exists: false },
    }).populate('medicineId', 'name dosage');

    for (const log of missedCandidates) {
      log.status = 'missed';
      log.caregiverAlertedMissedAt = new Date();
      await log.save();

      const med = log.medicineId as unknown as { name: string; dosage: string };
      const [patient, caregiverData] = await Promise.all([
        User.findById(log.patientId).select('name'),
        getCaregiverPushTokens(log.patientId),
      ]);

      if (caregiverData.tokens.length > 0 && patient && med) {
        await sendPushNotifications({
          tokens: caregiverData.tokens,
          title: `⚠️ Missed Dose Alert: ${patient.name}`,
          body: `${patient.name} hasn't marked ${med.name} (${med.dosage}) as taken (30+ mins overdue).`,
          data: {
            type: 'DOSE_MISSED',
            logId: String(log._id),
            patientId: String(log.patientId),
          },
        });
      }
    }
  } catch (err) {
    console.error('[Cron] Reminder tick error:', err);
  } finally {
    isTickRunning = false;
  }
}

export function startReminderCron(): void {
  cron.schedule('* * * * *', () => {
    void runReminderTick();
  });
  console.log('[Cron] Medicine reminder & missed-dose scheduler started (every 1m)');
}
