import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  Linking,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { useNavigation } from '@react-navigation/native';
import { shareApi } from '../../api/services.api';
import { useAuthStore } from '../../store/useAuthStore';
import { useFamilyStore } from '../../store/useFamilyStore';
import { RecordCategory } from '../../types/models.types';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';

const SHARE_CATEGORIES: Array<{ key: RecordCategory; label: string }> = [
  { key: 'prescription', label: 'Prescriptions' },
  { key: 'lab_report', label: 'Lab Reports' },
  { key: 'vitals', label: 'Vitals (BP/Sugar)' },
  { key: 'vaccination', label: 'Vaccinations' },
  { key: 'chronic_condition', label: 'Chronic Conditions' },
  { key: 'doctor_visit', label: 'Doctor Visits' },
];

export const DoctorShareScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const selectedPatientId = useFamilyStore((s) => s.selectedPatientId);
  const patientId = user?.activeRole === 'caregiver' ? selectedPatientId || undefined : undefined;

  const [selectedCats, setSelectedCats] = useState<RecordCategory[]>([
    'prescription',
    'lab_report',
    'vitals',
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    shareUrl: string;
    pdfUrl: string;
    qrValue: string;
    expiresAt: string;
  } | null>(null);

  const toggleCat = (cat: RecordCategory) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const data = await shareApi.generate({
        patientId,
        categories: selectedCats.length ? selectedCats : undefined,
        includeMedicalProfile: true,
        includeActiveMedicines: true,
      });
      setResult(data);
    } catch (err: any) {
      if (err?.response?.status === 402 || err?.response?.data?.code === 'SUBSCRIPTION_REQUIRED') {
        Alert.alert(
          'Premium Feature',
          err?.response?.data?.message || 'Upgrade to share 24h doctor links and PDFs.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'View Plans', onPress: () => navigation.navigate('Pricing') },
          ]
        );
      } else {
        Alert.alert('Error', err?.response?.data?.message || 'Failed to create share link');
      }
    } finally {
      setLoading(false);
    }
  };

  const shareViaWhatsApp = async () => {
    if (!result) return;
    const msg = `Patient Health Summary (expires in 24h):\nWeb Summary: ${result.shareUrl}\nPDF Download: ${result.pdfUrl}`;
    const url = `whatsapp://send?text=${encodeURIComponent(msg)}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      await Share.share({ message: msg });
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>1-Click Doctor Share</Text>
      <Text style={styles.sub}>
        Generate a secure read-only link & formatted PDF summary valid for 24 hours.
      </Text>

      <Text style={styles.label}>Select Categories to Include</Text>
      <View style={styles.pillRow}>
        {SHARE_CATEGORIES.map((c) => {
          const active = selectedCats.includes(c.key);
          return (
            <TouchableOpacity
              key={c.key}
              onPress={() => toggleCat(c.key)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && { color: '#FFF' }]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <AccessibleButton
        title="Generate 24h Secure Link & PDF"
        onPress={handleGenerate}
        loading={loading}
        theme={standardTheme}
      />

      {result && (
        <View style={styles.resultCard}>
          <QRCode value={result.qrValue} size={170} />
          <Text style={styles.expiry}>
            Expires: {new Date(result.expiresAt).toLocaleString()}
          </Text>

          <View style={styles.btnGrid}>
            <AccessibleButton
              title="Share via WhatsApp"
              variant="success"
              theme={standardTheme}
              onPress={shareViaWhatsApp}
            />
            <AccessibleButton
              title="Download / Open PDF"
              theme={standardTheme}
              onPress={() => Linking.openURL(result.pdfUrl)}
            />
            <AccessibleButton
              title="Share via Email / Other"
              variant="outline"
              theme={standardTheme}
              onPress={() =>
                Share.share({
                  title: 'Medical Health Summary',
                  message: `View medical summary (24h valid): ${result.shareUrl}\nPDF: ${result.pdfUrl}`,
                })
              }
            />
            <AccessibleButton
              title="Copy Share Link"
              variant="outline"
              theme={standardTheme}
              onPress={async () => {
                await Clipboard.setStringAsync(result.shareUrl);
                Alert.alert('Copied', '24-hour doctor link copied!');
              }}
            />
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, gap: 12, backgroundColor: '#F3F6FA', flexGrow: 1 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 13, color: '#64748B', lineHeight: 19 },
  label: { fontSize: 14, fontWeight: '700', color: '#334155', marginTop: 4 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  pill: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillActive: { backgroundColor: '#0F4C81', borderColor: '#0F4C81' },
  pillText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  resultCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 8,
  },
  expiry: { fontSize: 12, color: '#B45309', fontWeight: '700' },
  btnGrid: { width: '100%', gap: 10 },
});

