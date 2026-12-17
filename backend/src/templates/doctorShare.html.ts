import { DoctorSummaryBundle } from '../modules/share/pdf.generator';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderDoctorShareHtml(bundle: DoctorSummaryBundle, pdfUrl: string): string {
  const { patient, medicines, records, expiresAt } = bundle;
  const mp = patient.medicalProfile || {};

  const medRows = medicines
    .map(
      (m) => `
      <div class="card">
        <strong>${escapeHtml(m.name)}</strong> <span class="badge">${escapeHtml(m.dosage)}</span>
        <div class="meta">Timings: ${escapeHtml(m.slots.map((s) => `${s.label} (${s.time})`).join(', '))} • ${escapeHtml(
        m.mealRelation.replace('_', ' ')
      )}</div>
      </div>`
    )
    .join('');

  const recRows = records
    .map((r) => {
      const v = r.vitals;
      const vitalsLine = v
        ? [
            v.systolicBP && v.diastolicBP ? `BP: ${v.systolicBP}/${v.diastolicBP} mmHg` : '',
            v.bloodSugarFasting ? `Fasting Sugar: ${v.bloodSugarFasting} mg/dL` : '',
            v.bloodSugarPP ? `PP Sugar: ${v.bloodSugarPP} mg/dL` : '',
            v.weightKg ? `Weight: ${v.weightKg} kg` : '',
            v.spo2 ? `SpO2: ${v.spo2}%` : '',
          ]
            .filter(Boolean)
            .join(' • ')
        : '';

      const files = (r.attachments || [])
        .map(
          (a) =>
            `<a class="file-link" href="${escapeHtml(a.fileUrl)}" target="_blank" rel="noopener">📎 ${escapeHtml(
              a.originalName
            )}</a>`
        )
        .join(' ');

      return `
      <div class="card">
        <div class="row-between">
          <strong>${escapeHtml(r.title)}</strong>
          <span class="badge">${escapeHtml(r.category.replace('_', ' ').toUpperCase())}</span>
        </div>
        <div class="meta">${new Date(r.recordDate).toDateString()}${
        r.doctorName ? ` • Dr. ${escapeHtml(r.doctorName)}` : ''
      }${r.facilityName ? ` • ${escapeHtml(r.facilityName)}` : ''}</div>
        ${r.diagnosis ? `<p><strong>Diagnosis:</strong> ${escapeHtml(r.diagnosis)}</p>` : ''}
        ${r.notes ? `<p>${escapeHtml(r.notes)}</p>` : ''}
        ${vitalsLine ? `<p class="vitals">${escapeHtml(vitalsLine)}</p>` : ''}
        ${files ? `<div class="files">${files}</div>` : ''}
      </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Doctor Health Summary — ${escapeHtml(patient.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f3f6fa; color: #111827; margin: 0; padding: 20px; }
    .container { max-width: 820px; margin: 0 auto; background: #fff; border-radius: 14px; padding: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; border-bottom: 2px solid #e5e7eb; padding-bottom: 16px; }
    h1 { margin: 0; font-size: 22px; color: #0f4c81; }
    h2 { margin-top: 24px; font-size: 16px; color: #0f4c81; border-left: 4px solid #0f4c81; padding-left: 10px; }
    .btn { background: #0f4c81; color: #fff; padding: 10px 16px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 12px; }
    .stat { background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; }
    .card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px; margin-top: 10px; background: #fafafa; }
    .row-between { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .badge { background: #dbeafe; color: #1e40af; font-size: 11px; padding: 3px 8px; border-radius: 999px; font-weight: 600; }
    .meta { color: #6b7280; font-size: 13px; margin-top: 4px; }
    .vitals { color: #065f46; font-weight: 600; font-size: 14px; }
    .files { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 8px; }
    .file-link { color: #2563eb; text-decoration: none; font-size: 13px; background: #eff6ff; padding: 4px 10px; border-radius: 6px; }
    .expiry { font-size: 12px; color: #b45309; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>Patient Health Summary</h1>
        <div class="expiry">Read-only secure link • Expires ${escapeHtml(expiresAt.toLocaleString())}</div>
      </div>
      <a class="btn" href="${escapeHtml(pdfUrl)}">Download PDF Summary</a>
    </div>

    <div class="grid">
      <div class="stat"><div class="meta">Patient Name</div><strong>${escapeHtml(patient.name)}</strong></div>
      <div class="stat"><div class="meta">Blood Group</div><strong>${escapeHtml(mp.bloodGroup || 'Not set')}</strong></div>
      <div class="stat"><div class="meta">Allergies</div><strong>${escapeHtml(
        mp.allergies?.length ? mp.allergies.join(', ') : 'None recorded'
      )}</strong></div>
      <div class="stat"><div class="meta">Chronic Conditions</div><strong>${escapeHtml(
        mp.chronicConditions?.length ? mp.chronicConditions.join(', ') : 'None recorded'
      )}</strong></div>
    </div>

    <h2>Active Medications (${medicines.length})</h2>
    ${medRows || '<p class="meta">No active medications shared.</p>'}

    <h2>Health Records (${records.length})</h2>
    ${recRows || '<p class="meta">No health records matched the selected filter.</p>'}
  </div>
</body>
</html>`;
}
