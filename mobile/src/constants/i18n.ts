import { Language } from '../types/models.types';

const strings = {
  en: {
    appTitle: 'ParivarCare Health',
    todayMedicines: "Today's Medicines",
    taken: 'TAKEN',
    snooze: 'SNOOZE 15m',
    skip: 'SKIP',
    listenReminder: 'Listen Voice Alert',
    beforeFood: 'Before Food',
    afterFood: 'After Food',
    withFood: 'With Food',
    anytime: 'Anytime',
    noMedicinesToday: 'No medicines scheduled for today.',
    caregiverDashboard: 'Caregiver Dashboard',
    addMedicine: 'Add Medicine',
    healthVault: 'Health Vault',
    doctorShare: '1-Click Doctor Share',
    upgradePro: 'Care Plans',
  },
  hi: {
    appTitle: 'परिवार केयर हेल्थ',
    todayMedicines: 'आज की दवाइयाँ',
    taken: 'दवा ले ली',
    snooze: '15 मिनट बाद',
    skip: 'छोड़ें',
    listenReminder: 'आवाज़ में सुनें',
    beforeFood: 'खाने से पहले',
    afterFood: 'खाने के बाद',
    withFood: 'खाने के साथ',
    anytime: 'किसी भी समय',
    noMedicinesToday: 'आज के लिए कोई दवाई नहीं है।',
    caregiverDashboard: 'केयरगिवर डैशबोर्ड',
    addMedicine: 'दवाई जोड़ें',
    healthVault: 'स्वास्थ्य रिकॉर्ड',
    doctorShare: 'डॉक्टर को भेजें',
    upgradePro: 'प्रीमियम प्लान',
  },
} as const;

export function t(lang: Language, key: keyof (typeof strings)['en']): string {
  return strings[lang]?.[key] ?? strings.en[key];
}
