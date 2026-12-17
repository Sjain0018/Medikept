import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { env } from '../../config/env';
import { ShareLink } from '../../models/ShareLink.model';
import { User } from '../../models/User.model';
import { Medicine } from '../../models/Medicine.model';
import { HealthRecord } from '../../models/HealthRecord.model';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { generateShareToken, sha256 } from '../../utils/crypto';
import { DoctorSummaryBundle, streamHealthSummaryPdf } from './pdf.generator';
import { renderDoctorShareHtml } from '../../templates/doctorShare.html';

async function resolveBundleForToken(rawToken: string): Promise<{
  link: InstanceType<typeof ShareLink>;
  bundle: DoctorSummaryBundle;
}> {
  const tokenHash = sha256(rawToken);
  const link = await ShareLink.findOne({ tokenHash });

  if (!link || link.isRevoked) {
    throw new ApiError(404, 'Share link is invalid or has been revoked');
  }
  if (link.expiresAt.getTime() < Date.now()) {
    throw new ApiError(410, 'This 24-hour medical share link has expired');
  }

  const patient = await User.findById(link.patientId);
  if (!patient) throw new ApiError(404, 'Patient not found');

  const recordFilter: Record<string, unknown> = {
    patientId: link.patientId,
    isArchived: false,
  };
  if (link.filters.recordIds?.length) {
    recordFilter._id = { $in: link.filters.recordIds };
  }
  if (link.filters.categories?.length) {
    recordFilter.category = { $in: link.filters.categories };
  }
  if (link.filters.fromDate || link.filters.toDate) {
    recordFilter.recordDate = {};
    if (link.filters.fromDate) {
      (recordFilter.recordDate as Record<string, Date>).$gte = link.filters.fromDate;
    }
    if (link.filters.toDate) {
      (recordFilter.recordDate as Record<string, Date>).$lte = link.filters.toDate;
    }
  }

  const [records, medicines] = await Promise.all([
    HealthRecord.find(recordFilter).sort({ recordDate: -1 }),
    link.filters.includeActiveMedicines
      ? Medicine.find({ patientId: link.patientId, isActive: true }).sort({ name: 1 })
      : Promise.resolve([]),
  ]);

  link.accessCount += 1;
  link.lastAccessedAt = new Date();
  await link.save();

  return {
    link,
    bundle: {
      patient,
      medicines,
      records,
      generatedAt: link.createdAt,
      expiresAt: link.expiresAt,
    },
  };
}

export const createShareLink = asyncHandler(async (req: Request, res: Response) => {
  const patientId = req.targetPatientId!;
  const rawToken = generateShareToken();
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const share = await ShareLink.create({
    patientId,
    createdBy: req.user!._id,
    tokenHash,
    filters: {
      categories: req.body.categories,
      fromDate: req.body.fromDate ? new Date(req.body.fromDate) : undefined,
      toDate: req.body.toDate ? new Date(req.body.toDate) : undefined,
      recordIds: req.body.recordIds?.map((id: string) => new Types.ObjectId(id)),
      includeMedicalProfile: req.body.includeMedicalProfile ?? true,
      includeActiveMedicines: req.body.includeActiveMedicines ?? true,
    },
    format: req.body.format ?? 'both',
    expiresAt,
  });

  const shareUrl = `${env.APP_BASE_URL}/api/v1/share/public/${rawToken}`;
  const pdfUrl = `${env.APP_BASE_URL}/api/v1/share/public/${rawToken}/pdf`;

  res.status(201).json({
    success: true,
    data: {
      shareId: String(share._id),
      shareUrl,
      pdfUrl,
      qrValue: shareUrl,
      expiresAt: share.expiresAt,
    },
  });
});

export const listShareLinks = asyncHandler(async (req: Request, res: Response) => {
  const links = await ShareLink.find({ patientId: req.targetPatientId! })
    .select('-tokenHash')
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ success: true, data: { links } });
});

export const revokeShareLink = asyncHandler(async (req: Request, res: Response) => {
  const link = await ShareLink.findOne({
    _id: req.params.id,
    patientId: req.targetPatientId!,
  });
  if (!link) throw new ApiError(404, 'Share link not found');

  link.isRevoked = true;
  await link.save();
  res.json({ success: true, message: 'Share link revoked' });
});

export const viewPublicSummary = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = String(req.params.token);
  const { bundle } = await resolveBundleForToken(rawToken);
  const pdfUrl = `${env.APP_BASE_URL}/api/v1/share/public/${rawToken}/pdf`;

  if (req.headers.accept?.includes('application/json')) {
    res.json({
      success: true,
      data: {
        patientName: bundle.patient.name,
        medicalProfile: bundle.patient.medicalProfile,
        medicines: bundle.medicines,
        records: bundle.records,
        expiresAt: bundle.expiresAt,
        pdfUrl,
      },
    });
    return;
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderDoctorShareHtml(bundle, pdfUrl));
});

export const downloadPublicPdf = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = String(req.params.token);
  const { bundle } = await resolveBundleForToken(rawToken);

  const safeName = bundle.patient.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}_Health_Summary.pdf"`);

  const doc = streamHealthSummaryPdf(bundle);
  doc.pipe(res);
});
