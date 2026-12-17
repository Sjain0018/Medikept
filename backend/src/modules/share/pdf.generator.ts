import PDFDocument from 'pdfkit';
import { IUser } from '../../models/User.model';
import { IMedicine } from '../../models/Medicine.model';
import { IHealthRecord } from '../../models/HealthRecord.model';

export interface DoctorSummaryBundle {
  patient: IUser;
  medicines: IMedicine[];
  records: IHealthRecord[];
  generatedAt: Date;
  expiresAt: Date;
}

export function streamHealthSummaryPdf(bundle: DoctorSummaryBundle): PDFKit.PDFDocument {
  const doc = new PDFDocument({ margin: 45, size: 'A4' });

  doc
    .fontSize(20)
    .fillColor('#0F4C81')
    .text('Family Health & Medication Summary', { align: 'left' });
  doc
    .fontSize(9)
    .fillColor('#555555')
    .text(`Generated: ${bundle.generatedAt.toDateString()} | Valid Until: ${bundle.expiresAt.toLocaleString()}`);
  doc.moveDown(1);

  // Patient Demographics & Medical Baseline
  doc.fontSize(13).fillColor('#111827').text('Patient Profile', { underline: true });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#1F2937');
  doc.text(`Name: ${bundle.patient.name}`);
  if (bundle.patient.medicalProfile?.bloodGroup) {
    doc.text(`Blood Group: ${bundle.patient.medicalProfile.bloodGroup}`);
  }
  if (bundle.patient.medicalProfile?.gender) {
    doc.text(`Gender: ${bundle.patient.medicalProfile.gender}`);
  }
  if (bundle.patient.medicalProfile?.allergies?.length) {
    doc.text(`Allergies: ${bundle.patient.medicalProfile.allergies.join(', ')}`);
  }
  if (bundle.patient.medicalProfile?.chronicConditions?.length) {
    doc.text(`Chronic Conditions: ${bundle.patient.medicalProfile.chronicConditions.join(', ')}`);
  }
  doc.moveDown(0.8);

  // Active Medications
  if (bundle.medicines.length > 0) {
    doc.fontSize(13).fillColor('#111827').text('Current Medications', { underline: true });
    doc.moveDown(0.3);
    bundle.medicines.forEach((m, idx) => {
      const timings = m.slots.map((s) => `${s.label} (${s.time})`).join(', ');
      doc
        .fontSize(10)
        .fillColor('#1F2937')
        .text(`${idx + 1}. ${m.name} — ${m.dosage} [${m.form}]`);
      doc
        .fontSize(9)
        .fillColor('#4B5563')
        .text(`   Schedule: ${timings} | ${m.mealRelation.replace('_', ' ')}`);
    });
    doc.moveDown(0.8);
  }

  // Health Records & Vitals
  doc.fontSize(13).fillColor('#111827').text(`Medical Records (${bundle.records.length})`, { underline: true });
  doc.moveDown(0.4);

  bundle.records.forEach((rec, idx) => {
    doc
      .fontSize(11)
      .fillColor('#0F4C81')
      .text(`${idx + 1}. [${rec.category.toUpperCase()}] ${rec.title}`);
    doc
      .fontSize(9)
      .fillColor('#4B5563')
      .text(
        `Date: ${new Date(rec.recordDate).toDateString()}${
          rec.doctorName ? ` | Doctor: ${rec.doctorName}` : ''
        }${rec.facilityName ? ` | Facility: ${rec.facilityName}` : ''}`
      );
    if (rec.diagnosis) doc.fontSize(9).fillColor('#1F2937').text(`Diagnosis: ${rec.diagnosis}`);
    if (rec.notes) doc.fontSize(9).fillColor('#1F2937').text(`Notes: ${rec.notes}`);

    if (rec.vitals) {
      const v = rec.vitals;
      const parts: string[] = [];
      if (v.systolicBP && v.diastolicBP) parts.push(`BP: ${v.systolicBP}/${v.diastolicBP} mmHg`);
      if (v.bloodSugarFasting) parts.push(`FBS: ${v.bloodSugarFasting} mg/dL`);
      if (v.bloodSugarPP) parts.push(`PPBS: ${v.bloodSugarPP} mg/dL`);
      if (v.weightKg) parts.push(`Weight: ${v.weightKg} kg`);
      if (v.spo2) parts.push(`SpO2: ${v.spo2}%`);
      if (parts.length > 0) {
        doc.fontSize(9).fillColor('#065F46').text(`Vitals: ${parts.join(' | ')}`);
      }
    }

    if (rec.attachments?.length) {
      rec.attachments.forEach((att) => {
        doc
          .fontSize(8)
          .fillColor('#2563EB')
          .text(`Attachment (${att.originalName}): ${att.fileUrl}`, { link: att.fileUrl });
      });
    }
    doc.moveDown(0.5);
  });

  doc.end();
  return doc;
}
