import { Request, Response } from 'express';
import { Medicine } from '../../models/Medicine.model';
import { User } from '../../models/User.model';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

export const listMedicines = asyncHandler(async (req: Request, res: Response) => {
  const patientId = req.targetPatientId!;
  const includeInactive = req.query.includeInactive === 'true';

  const filter: Record<string, unknown> = { patientId };
  if (!includeInactive) filter.isActive = true;

  const medicines = await Medicine.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: { medicines } });
});

export const createMedicine = asyncHandler(async (req: Request, res: Response) => {
  const patientId = req.targetPatientId!;
  const patient = await User.findById(patientId).select('preferences.timezone');
  if (!patient) throw new ApiError(404, 'Patient not found');

  const startDate = req.body.startDate ? new Date(req.body.startDate) : new Date();
  const endDate = req.body.durationDays
    ? new Date(startDate.getTime() + req.body.durationDays * 24 * 60 * 60 * 1000)
    : undefined;

  const medicine = await Medicine.create({
    ...req.body,
    patientId,
    createdBy: req.user!._id,
    startDate,
    endDate,
    timezone: req.body.timezone || patient.preferences.timezone || 'Asia/Kolkata',
  });

  res.status(201).json({ success: true, data: { medicine } });
});

export const updateMedicine = asyncHandler(async (req: Request, res: Response) => {
  const medicine = await Medicine.findOne({
    _id: req.params.id,
    patientId: req.targetPatientId!,
  });
  if (!medicine) throw new ApiError(404, 'Medicine not found');

  Object.assign(medicine, req.body);
  if (req.body.durationDays && medicine.startDate) {
    medicine.endDate = new Date(
      medicine.startDate.getTime() + req.body.durationDays * 24 * 60 * 60 * 1000
    );
  }
  await medicine.save();

  res.json({ success: true, data: { medicine } });
});

export const deleteMedicine = asyncHandler(async (req: Request, res: Response) => {
  const medicine = await Medicine.findOne({
    _id: req.params.id,
    patientId: req.targetPatientId!,
  });
  if (!medicine) throw new ApiError(404, 'Medicine not found');

  medicine.isActive = false;
  await medicine.save();

  res.json({ success: true, message: 'Medicine deactivated' });
});
