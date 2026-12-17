export interface AppTheme {
  bg: string;
  card: string;
  text: string;
  mutedText: string;
  primary: string;
  primaryText: string;
  success: string;
  warning: string;
  danger: string;
  border: string;
  fontScale: number;
}

export const standardTheme: AppTheme = {
  bg: '#F3F6FA',
  card: '#FFFFFF',
  text: '#0F172A',
  mutedText: '#64748B',
  primary: '#0F4C81',
  primaryText: '#FFFFFF',
  success: '#15803D',
  warning: '#B45309',
  danger: '#B91C1C',
  border: '#E2E8F0',
  fontScale: 1,
};

export const elderlyHighContrastTheme: AppTheme = {
  bg: '#FFFFFF',
  card: '#F8FAFC',
  text: '#000000',
  mutedText: '#1E293B',
  primary: '#003366',
  primaryText: '#FFFFFF',
  success: '#006400',
  warning: '#9A3412',
  danger: '#991B1B',
  border: '#0F172A',
  fontScale: 1.32,
};

export function getTheme(elderlyMode: boolean, highContrast: boolean): AppTheme {
  if (elderlyMode && highContrast) return elderlyHighContrastTheme;
  if (elderlyMode) return { ...standardTheme, fontScale: 1.25 };
  return standardTheme;
}
