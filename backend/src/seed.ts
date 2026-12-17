import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db';
import { User } from './models/User.model';
import { FamilyLink } from './models/FamilyLink.model';
import { Medicine } from './models/Medicine.model';
import { HealthRecord } from './models/HealthRecord.model';

export const DEMO_ACCOUNTS = {
  caregiver: {
    name: 'Aarav Sharma (Child)',
    email: 'caregiver@parivarcare.demo',
    phone: '+919900000001',
    password: 'Caregiver@123',
  },
  patient: {
    name: 'Ramesh Sharma (Parent)',
    email: 'parent@parivarcare.demo',
    phone: '+919900000002',
    password: 'Parent@123',
  },
} as const;

async function seed() {
  await connectDB();

  const caregiverHash = await bcrypt.hash(DEMO_ACCOUNTS.caregiver.password, 12);
  const patientHash = await bcrypt.hash(DEMO_ACCOUNTS.patient.password, 12);

  const caregiver = await User.findOneAndUpdate(
    { email: DEMO_ACCOUNTS.caregiver.email },
    {
      $setOnInsert: {
        name: DEMO_ACCOUNTS.caregiver.name,
        email: DEMO_ACCOUNTS.caregiver.email,
        phone: DEMO_ACCOUNTS.caregiver.phone,
        passwordHash: caregiverHash,
        authProvider: 'email',
        isVerified: true,
        roles: ['caregiver', 'patient'],
        activeRole: 'caregiver',
        preferences: {
          language: 'en',
          elderlyMode: false,
          highContrast: false,
          voiceAlertsEnabled: true,
          timezone: 'Asia/Kolkata',
        },
      },
    },
    { upsert: true, new: true }
  );

  const patient = await User.findOneAndUpdate(
    { email: DEMO_ACCOUNTS.patient.email },
    {
      $setOnInsert: {
        name: DEMO_ACCOUNTS.patient.name,
        email: DEMO_ACCOUNTS.patient.email,
        phone: DEMO_ACCOUNTS.patient.phone,
        passwordHash: patientHash,
        authProvider: 'email',
        isVerified: true,
        roles: ['caregiver', 'patient'],
        activeRole: 'patient',
        preferences: {
          language: 'hi',
          elderlyMode: true,
          highContrast: false,
          voiceAlertsEnabled: true,
          timezone: 'Asia/Kolkata',
        },
        medicalProfile: {
          bloodGroup: 'B+',
          allergies: ['Penicillin'],
          chronicConditions: ['Type 2 Diabetes', 'Hypertension'],
          pastDiagnoses: ['Mild Hypertension (2022)'],
        },
      },
    },
    { upsert: true, new: true }
  );

  await FamilyLink.findOneAndUpdate(
    { caregiverId: caregiver._id, patientId: patient._id, status: 'active' },
    {
      $setOnInsert: {
        caregiverId: caregiver._id,
        patientId: patient._id,
        initiatedBy: caregiver._id,
        initiatorRole: 'caregiver',
        inviteCode: 'DEMO2026',
        inviteExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        status: 'active',
        relationshipLabel: 'Father',
        permissions: {
          canManageMedicines: true,
          canViewRecords: true,
          canGenerateShareLinks: true,
        },
        linkedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  const existingMeds = await Medicine.countDocuments({ patientId: patient._id });
  if (existingMeds === 0) {
    await Medicine.create([
      {
        patientId: patient._id,
        createdBy: caregiver._id,
        name: 'Metformin 500mg',
        dosage: '1 tablet',
        form: 'tablet',
        slots: [
          { label: 'morning', time: '08:30' },
          { label: 'night', time: '20:30' },
        ],
        mealRelation: 'after_food',
        instructions: 'Take after breakfast and dinner',
        isActive: true,
      },
      {
        patientId: patient._id,
        createdBy: caregiver._id,
        name: 'Amlodipine 5mg',
        dosage: '1 tablet',
        form: 'tablet',
        slots: [{ label: 'morning', time: '08:00' }],
        mealRelation: 'before_food',
        instructions: 'For blood pressure',
        isActive: true,
      },
    ]);
  }

  const existingRecords = await HealthRecord.countDocuments({ patientId: patient._id });
  if (existingRecords === 0) {
    await HealthRecord.create({
      patientId: patient._id,
      uploadedBy: caregiver._id,
      category: 'vitals',
      title: 'Morning BP & Fasting Sugar Check',
      recordDate: new Date(),
      vitals: {
        systolicBP: 126,
        diastolicBP: 82,
        bloodSugarFasting: 112,
        weightKg: 68,
      },
      notes: 'Baseline demo vitals entry',
    });
  }

  console.log('[Seed] Demo accounts ready:');
  console.log(`  Caregiver -> ${DEMO_ACCOUNTS.caregiver.email} / ${DEMO_ACCOUNTS.caregiver.password}`);
  console.log(`  Patient   -> ${DEMO_ACCOUNTS.patient.email} / ${DEMO_ACCOUNTS.patient.password}`);
}

seed()
  .catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
