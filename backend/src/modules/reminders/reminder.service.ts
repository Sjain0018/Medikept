import { Types } from 'mongoose';
import { Medicine, IMedicine } from '../../models/Medicine.model';
import { ReminderLog } from '../../models/ReminderLog.model';
import { FamilyLink } from '../../models/FamilyLink.model';
import { User } from '../../models/User.model';
import { sendPushNotifications } from '../../config/push';
import { ApiError } from '../../utils/ApiError';
import { diffCalendarDays, getLocalTimeParts } from '../../utils/timezone';

export function isMedicineDueOnDate(med: IMedicine, referenceDate: Date, timeZone: string): boolean {
  if (!med.isActive) return false;
  if (med.startDate && referenceDate < new Date(med.startDate.getTime() - 24 * 60 * 60 * 1000)) {
    return false;
  }
  if (med.endDate && referenceDate > med.endDate) {
    return false;
  }

  const local = getLocalTimeParts(referenceDate, timeZone);

  if (med.frequency.type === 'specific_days') {
    const days = med.frequency.daysOfWeek || [];
    return days.includes(local.dayOfWeek);
  }

  if (med.frequency.type === 'interval') {
    const interval = med.frequency.intervalDays || 1;
    const diff = diffCalendarDays(referenceDate, med.startDate);
    return diff >= 0 && diff % interval === 0;
  }

  return true;
}

export async function getCaregiverPushTokens(patientId: Types.ObjectId | string): Promise<{
  tokens: string[];
  caregiverNames: string[];
}> {
  const links = await FamilyLink.find({ patientId, status: 'active' }).select('caregiverId');
  const caregiverIds = links.map((l) => l.caregiverId).filter(Boolean);
  if (caregiverIds.length === 0) return { tokens: [], caregiverNames: [] };

  const caregivers = await User.find({ _id: { $in: caregiverIds } }).select('name pushTokens');
  const tokens = caregivers.flatMap((c) => c.pushTokens.map((p) => p.token));
  return { tokens, caregiverNames: caregivers.map((c) => c.name) };
}

export async function getTodayScheduleForPatient(patientId: string) {
  const patient = await User.findById(patientId).select('preferences.timezone name');
  if (!patient) throw new ApiError(404, 'Patient not found');

  const tz = patient.preferences.timezone || 'Asia/Kolkata';
  const now = new Date();
  const medicines = await Medicine.find({ patientId, isActive: true });

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const logs = await ReminderLog.find({
    patientId,
    scheduledAt: { $gte: new Date(startOfDay.getTime() - 12 * 3600 * 1000), $lte: new Date(endOfDay.getTime() + 12 * 3600 * 1000) },
  }).populate('medicineId', 'name dosage form mealRelation instructions voicePrompt');

  const logByKey = new Map<string, (typeof logs)[number]>();
  for (const log of logs) {
    const medId = String((log.medicineId as unknown as { _id: string })._id || log.medicineId);
    logByKey.set(`${medId}:${log.slotLabel}:${log.scheduledAt.toISOString()}`, log);
  }

  const localNow = getLocalTimeParts(now, tz);
  const items: Array<Record<string, unknown>> = [];

  for (const med of medicines) {
    if (!isMedicineDueOnDate(med, now, tz)) continue;

    for (const slot of med.slots) {
      const [hh, mm] = slot.time.split(':').map(Number);
      // Approximate today's slot timestamp in UTC aligned with server/TZ offset
      const slotLocalGuess = new Date(
        Date.UTC(localNow.year, localNow.month - 1, localNow.day, hh, mm, 0, 0)
      );
      const offsetMs = slotLocalGuess.getTime() - Date.UTC(
        localNow.year,
        localNow.month - 1,
        localNow.day,
        localNow.hour,
        localNow.minute,
        0,
        0
      );
      const scheduledAt = new Date(now.getTime() + offsetMs);
      scheduledAt.setUTCSeconds(0, 0);

      const exactKey = `${String(med._id)}:${slot.label}:${scheduledAt.toISOString()}`;
      const matchedLog =
        logByKey.get(exactKey) ||
        logs.find((l) => {
          const id = String((l.medicineId as unknown as { _id: string })._id || l.medicineId);
          return id === String(med._id) && l.slotLabel === slot.label;
        });

      items.push({
        logId: matchedLog ? String(matchedLog._id) : null,
        medicineId: String(med._id),
        medicineName: med.name,
        dosage: med.dosage,
        form: med.form,
        mealRelation: med.mealRelation,
        instructions: med.instructions,
        voicePrompt: med.voicePrompt,
        slotLabel: slot.label,
        slotTime: slot.time,
        scheduledAt: matchedLog ? matchedLog.scheduledAt : scheduledAt,
        status: matchedLog ? matchedLog.status : 'upcoming',
        snoozedUntil: matchedLog?.snoozedUntil,
        actionAt: matchedLog?.actionAt,
      });
    }
  }

  items.sort((a, b) => String(a.slotTime).localeCompare(String(b.slotTime)));

  const stats = {
    total: items.length,
    taken: items.filter((i) => i.status === 'taken').length,
    missed: items.filter((i) => i.status === 'missed').length,
    pending: items.filter((i) => ['upcoming', 'pending', 'notified', 'snoozed'].includes(String(i.status))).length,
  };

  return { patientName: patient.name, date: now.toISOString(), stats, schedule: items };
}

export async function recordReminderAction(input: {
  logId?: string;
  actingUserId: string;
  patientId: string;
  action: 'taken' | 'snooze' | 'skip';
  notes?: string;
  medicineId?: string;
  slotLabel?: 'morning' | 'afternoon' | 'night' | 'custom';
  scheduledAt?: string;
}) {
  let log = input.logId && input.logId !== 'direct' ? await ReminderLog.findById(input.logId) : null;

  if (!log) {
    if (!input.medicineId || !input.slotLabel || !input.scheduledAt) {
      throw new ApiError(404, 'Reminder log not found');
    }
    const schedDate = new Date(input.scheduledAt);
    schedDate.setUTCSeconds(0, 0);
    log = await ReminderLog.findOneAndUpdate(
      { medicineId: input.medicineId, scheduledAt: schedDate },
      {
        $setOnInsert: {
          medicineId: input.medicineId,
          patientId: input.patientId,
          slotLabel: input.slotLabel,
          scheduledAt: schedDate,
          status: 'notified',
        },
      },
      { upsert: true, new: true }
    );
  }

  if (!log) {
    throw new ApiError(404, 'Reminder log not found');
  }

  if (String(log.patientId) !== input.patientId) {
    throw new ApiError(403, 'Reminder log does not belong to this patient');
  }

  const now = new Date();
  if (input.action === 'taken') {
    log.status = 'taken';
    log.actionAt = now;
    log.actionBy = new Types.ObjectId(input.actingUserId);
  } else if (input.action === 'skip') {
    log.status = 'skipped';
    log.actionAt = now;
    log.actionBy = new Types.ObjectId(input.actingUserId);
  } else if (input.action === 'snooze') {
    log.status = 'snoozed';
    log.snoozedUntil = new Date(now.getTime() + 15 * 60 * 1000);
    log.snoozeCount += 1;
    log.actionAt = now;
    log.actionBy = new Types.ObjectId(input.actingUserId);
  }

  if (input.notes) log.notes = input.notes;
  await log.save();

  // Immediately notify caregivers when parent takes medicine
  if (input.action === 'taken' && !log.caregiverAlertedTakenAt) {
    const [medicine, patient, caregiverData] = await Promise.all([
      Medicine.findById(log.medicineId).select('name dosage'),
      User.findById(log.patientId).select('name'),
      getCaregiverPushTokens(log.patientId),
    ]);

    if (caregiverData.tokens.length > 0 && medicine && patient) {
      await sendPushNotifications({
        tokens: caregiverData.tokens,
        title: `✅ ${patient.name} took their medicine`,
        body: `${medicine.name} (${medicine.dosage}) marked as Taken.`,
        data: {
          type: 'DOSE_TAKEN',
          logId: String(log._id),
          patientId: String(log.patientId),
        },
      });
      log.caregiverAlertedTakenAt = new Date();
      await log.save();
    }
  }

  return log;
}

export async function getAdherenceHistory(patientId: string, days = 7) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const logs = await ReminderLog.find({
    patientId,
    scheduledAt: { $gte: since },
  })
    .populate('medicineId', 'name dosage form mealRelation')
    .sort({ scheduledAt: -1 })
    .limit(100);

  return logs;
}
