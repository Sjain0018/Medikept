import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Linking,
  Modal,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useNavigation } from '@react-navigation/native';
import { recordsApi } from '../../api/services.api';
import { useAuthStore } from '../../store/useAuthStore';
import { useFamilyStore } from '../../store/useFamilyStore';
import { HealthRecord, RecordCategory } from '../../types/models.types';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';

const CATEGORIES: Array<{ key: 'all' | RecordCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'prescription', label: 'Prescriptions' },
  { key: 'lab_report', label: 'Lab Reports' },
  { key: 'vaccination', label: 'Vaccination' },
  { key: 'chronic_condition', label: 'Chronic' },
  { key: 'vitals', label: 'Vitals' },
  { key: 'doctor_visit', label: 'Visits' },
];

export const HealthVaultScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const selectedPatientId = useFamilyStore((s) => s.selectedPatientId);
  const patientId = user?.activeRole === 'caregiver' ? selectedPatientId || undefined : undefined;

  const [category, setCategory] = useState<'all' | RecordCategory>('all');
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [showVitalsModal, setShowVitalsModal] = useState(false);

  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [sugar, setSugar] = useState('');
  const [weight, setWeight] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      const data = await recordsApi.list({
        patientId,
        category: category === 'all' ? undefined : category,
      });
      setRecords(data);
    } catch {
      // handled silently on initial mount
    }
  }, [patientId, category]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleQuotaError = (err: any) => {
    if (err?.response?.status === 402 || err?.response?.data?.code === 'FREE_TIER_RECORD_LIMIT') {
      Alert.alert(
        'Free Vault Limit Reached (5 Records)',
        err?.response?.data?.message || 'Upgrade to Premium for unlimited vault uploads.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => navigation.navigate('Pricing') },
        ]
      );
    } else {
      Alert.alert('Upload Failed', err?.response?.data?.message || 'Could not save health record');
    }
  };

  const uploadFileAsset = async (
    uri: string,
    name: string,
    mimeType: string,
    targetCat: RecordCategory
  ) => {
    setUploading(true);
    try {
      const formData = new FormData();
      if (patientId) formData.append('patientId', patientId);
      formData.append('category', targetCat);
      formData.append('title', name.replace(/\.[^/.]+$/, '') || 'Medical Document');
      formData.append('files', { uri, name, type: mimeType } as any);

      await recordsApi.createMultipart(formData);
      await loadRecords();
      Alert.alert('Uploaded', 'Document added to Health Vault.');
    } catch (err) {
      handleQuotaError(err);
    } finally {
      setUploading(false);
    }
  };

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Camera permission is required to scan prescriptions.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      await uploadFileAsset(
        asset.uri,
        asset.fileName || `prescription_${Date.now()}.jpg`,
        asset.mimeType || 'image/jpeg',
        category === 'all' || category === 'vitals' ? 'prescription' : category
      );
    }
  };

  const handlePickDocument = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets[0]) {
      const doc = res.assets[0];
      await uploadFileAsset(
        doc.uri,
        doc.name,
        doc.mimeType || 'application/pdf',
        category === 'all' || category === 'vitals' ? 'lab_report' : category
      );
    }
  };

  const handleSaveVitals = async () => {
    setUploading(true);
    try {
      await recordsApi.createVitals({
        patientId,
        title: `Vitals Check (${new Date().toLocaleDateString()})`,
        vitals: {
          systolicBP: bpSys ? Number(bpSys) : undefined,
          diastolicBP: bpDia ? Number(bpDia) : undefined,
          bloodSugarFasting: sugar ? Number(sugar) : undefined,
          weightKg: weight ? Number(weight) : undefined,
        },
      });
      setShowVitalsModal(false);
      setBpSys('');
      setBpDia('');
      setSugar('');
      setWeight('');
      await loadRecords();
    } catch (err) {
      handleQuotaError(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topActions}>
        <AccessibleButton
          title="📷 Scan Photo"
          onPress={handlePickPhoto}
          loading={uploading}
          theme={standardTheme}
          style={{ flex: 1 }}
        />
        <AccessibleButton
          title="📄 Upload PDF"
          variant="outline"
          onPress={handlePickDocument}
          loading={uploading}
          theme={standardTheme}
          style={{ flex: 1 }}
        />
      </View>

      <View style={styles.topActions}>
        <AccessibleButton
          title="+ Log Vitals (BP/Sugar)"
          variant="success"
          onPress={() => setShowVitalsModal(true)}
          theme={standardTheme}
          style={{ flex: 1 }}
        />
        <AccessibleButton
          title="1-Click Doctor Share"
          onPress={() => navigation.navigate('DoctorShare')}
          theme={standardTheme}
          style={{ flex: 1 }}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catBar}>
        {CATEGORIES.map((c) => {
          const active = c.key === category;
          return (
            <TouchableOpacity
              key={c.key}
              onPress={() => setCategory(c.key)}
              style={[styles.catPill, active && styles.catPillActive]}
            >
              <Text style={[styles.catText, active && { color: '#FFF' }]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        {records.map((rec) => (
          <View key={rec._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{rec.title}</Text>
              <Text style={styles.badge}>{rec.category.replace('_', ' ').toUpperCase()}</Text>
            </View>
            <Text style={styles.meta}>{new Date(rec.recordDate).toDateString()}</Text>
            {rec.vitals && (
              <Text style={styles.vitals}>
                {rec.vitals.systolicBP ? `BP: ${rec.vitals.systolicBP}/${rec.vitals.diastolicBP} mmHg  ` : ''}
                {rec.vitals.bloodSugarFasting ? `Sugar: ${rec.vitals.bloodSugarFasting} mg/dL  ` : ''}
                {rec.vitals.weightKg ? `Weight: ${rec.vitals.weightKg} kg` : ''}
              </Text>
            )}
            {rec.attachments?.map((att, idx) => (
              <TouchableOpacity key={idx} onPress={() => Linking.openURL(att.fileUrl)}>
                <Text style={styles.fileLink}>📎 Open {att.originalName}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal visible={showVitalsModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Vitals</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Systolic (120)"
                keyboardType="number-pad"
                value={bpSys}
                onChangeText={setBpSys}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Diastolic (80)"
                keyboardType="number-pad"
                value={bpDia}
                onChangeText={setBpDia}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Blood Sugar (mg/dL)"
              keyboardType="number-pad"
              value={sugar}
              onChangeText={setSugar}
            />
            <TextInput
              style={styles.input}
              placeholder="Weight (kg)"
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={setWeight}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <AccessibleButton
                title="Cancel"
                variant="outline"
                onPress={() => setShowVitalsModal(false)}
                theme={standardTheme}
                style={{ flex: 1 }}
              />
              <AccessibleButton
                title="Save Vitals"
                onPress={handleSaveVitals}
                loading={uploading}
                theme={standardTheme}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 14, backgroundColor: '#F3F6FA' },
  topActions: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  catBar: { maxHeight: 42, marginBottom: 10 },
  catPill: {
    backgroundColor: '#FFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  catPillActive: { backgroundColor: '#0F4C81', borderColor: '#0F4C81' },
  catText: { fontWeight: '600', color: '#334155', fontSize: 13 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', flex: 1 },
  badge: { fontSize: 11, fontWeight: '700', color: '#0F4C81', backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  meta: { fontSize: 12, color: '#64748B', marginTop: 4 },
  vitals: { fontSize: 13, fontWeight: '700', color: '#065F46', marginTop: 6 },
  fileLink: { color: '#2563EB', fontWeight: '600', marginTop: 6, fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 18, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, fontSize: 15 },
});
