import { Request, Response } from 'express';
import { HealthRecord } from '../../models/HealthRecord.model';
import { uploadBufferToCloudinary } from '../../config/storage';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { createRecordSchema } from './record.schema';

export const listRecords = asyncHandler(async (req: Request, res: Response) => {
  const patientId = req.targetPatientId!;
  const { category, fromDate, toDate, search } = req.query;

  const filter: Record<string, unknown> = { patientId, isArchived: false };
  if (category && category !== 'all') filter.category = category;

  if (fromDate || toDate) {
    filter.recordDate = {};
    if (fromDate) (filter.recordDate as Record<string, Date>).$gte = new Date(String(fromDate));
    if (toDate) (filter.recordDate as Record<string, Date>).$lte = new Date(String(toDate));
  }

  if (search) {
    const regex = new RegExp(String(search), 'i');
    filter.$or = [{ title: regex }, { doctorName: regex }, { diagnosis: regex }, { notes: regex }];
  }

  const records = await HealthRecord.find(filter).sort({ recordDate: -1, createdAt: -1 });
  res.json({ success: true, data: { records } });
});

export const createRecord = asyncHandler(async (req: Request, res: Response) => {
  const patientId = req.targetPatientId!;

  // Handle multipart/form-data where vitals/tags may arrive as JSON strings
  const rawBody = { ...req.body };
  if (typeof rawBody.vitals === 'string') {
    rawBody.vitals = JSON.parse(rawBody.vitals);
  }
  if (typeof rawBody.tags === 'string') {
    rawBody.tags = JSON.parse(rawBody.tags);
  }

  const parsed = createRecordSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', parsed.error.flatten().fieldErrors);
  }

  const files = (req.files as Express.Multer.File[]) || [];
  const attachments = [];

  for (const file of files) {
    const uploaded = await uploadBufferToCloudinary(
      file.buffer,
      `family-health/${patientId}`,
      file.mimetype,
      file.originalname
    );
    attachments.push({
      ...uploaded,
      mimeType: file.mimetype,
      originalName: file.originalname,
      sizeBytes: file.size,
    });
  }

  const record = await HealthRecord.create({
    ...parsed.data,
    patientId,
    uploadedBy: req.user!._id,
    recordDate: parsed.data.recordDate ? new Date(parsed.data.recordDate) : new Date(),
    attachments,
  });

  res.status(201).json({ success: true, data: { record } });
});

export const archiveRecord = asyncHandler(async (req: Request, res: Response) => {
  const record = await HealthRecord.findOne({
    _id: req.params.id,
    patientId: req.targetPatientId!,
  });
  if (!record) throw new ApiError(404, 'Health record not found');

  record.isArchived = true;
  await record.save();
  res.json({ success: true, message: 'Health record removed' });
});
