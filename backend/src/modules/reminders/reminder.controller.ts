import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import * as reminderService from './reminder.service';

export const getToday = asyncHandler(async (req: Request, res: Response) => {
  const data = await reminderService.getTodayScheduleForPatient(req.targetPatientId!);
  res.json({ success: true, data });
});

export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const days = Math.min(Number(req.query.days) || 7, 90);
  const logs = await reminderService.getAdherenceHistory(req.targetPatientId!, days);
  res.json({ success: true, data: { logs } });
});

export const handleAction = asyncHandler(async (req: Request, res: Response) => {
  const log = await reminderService.recordReminderAction({
    logId: String(req.params.logId),
    actingUserId: String(req.user!._id),
    patientId: req.targetPatientId!,
    action: req.body.action,
    notes: req.body.notes,
    medicineId: req.body.medicineId,
    slotLabel: req.body.slotLabel,
    scheduledAt: req.body.scheduledAt,
  });

  res.json({ success: true, data: { log } });
});
