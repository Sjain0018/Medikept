import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useFamilyStore } from '../../store/useFamilyStore';
import { remindersApi } from '../../api/services.api';
import { TodayScheduleItem } from '../../types/models.types';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';
import { RoleSwitcherHeader } from '../../components/common/RoleSwitcherHeader';

export const CaregiverDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { patients, selectedPatientId, loadFamily, selectPatient } = useFamilyStore();
  const [schedule, setSchedule] = useState<TodayScheduleItem[]>([]);
  const [stats, setStats] = useState({ total: 0, taken: 0, missed: 0, pending: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const loadSchedule = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadFamily();
      const targetId = useFamilyStore.getState().selectedPatientId || undefined;
      const res = await remindersApi.getToday(targetId);
      setSchedule(res.schedule);
      setStats(res.stats);
    } finally {
      setRefreshing(false);
    }
  }, [loadFamily]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule, selectedPatientId]);

  const statusColor = (status: string) => {
    if (status === 'taken') return '#15803D';
    if (status === 'missed') return '#B91C1C';
    if (status === 'snoozed') return '#B45309';
    return '#0F4C81';
  };

  return (
    <View style={{ flex: 1, backgroundColor: standardTheme.bg }}>
      <RoleSwitcherHeader />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadSchedule} />}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.heading}>Linked Parents</Text>
          <TouchableOpacity onPress={() => navigation.navigate('FamilyLink')}>
            <Text style={styles.link}>+ Link Parent / QR</Text>
          </TouchableOpacity>
        </View>

        {patients.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No parent linked yet. Tap "+ Link Parent / QR" to generate an invite code, or manage your own medicines below.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {patients.map((item) => {
              const active = item.patient._id === selectedPatientId;
              return (
                <TouchableOpacity
                  key={item.linkId}
                  onPress={() => selectPatient(item.patient._id)}
                  style={[styles.patientChip, active && styles.patientChipActive]}
                >
                  <Text style={[styles.chipTitle, active && { color: '#FFF' }]}>
                    {item.patient.name}
                  </Text>
                  <Text style={[styles.chipSub, active && { color: '#DBEAFE' }]}>
                    {item.relationshipLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.taken}</Text>
            <Text style={styles.statLbl}>Taken</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#B45309' }]}>{stats.pending}</Text>
            <Text style={styles.statLbl}>Pending</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#B91C1C' }]}>{stats.missed}</Text>
            <Text style={styles.statLbl}>Missed</Text>
          </View>
        </View>

        <View style={styles.actionsGrid}>
          <AccessibleButton
            title="+ Add Medicine"
            onPress={() => navigation.navigate('AddMedicine')}
            theme={standardTheme}
            style={{ flex: 1 }}
          />
          <AccessibleButton
            title="Doctor Share"
            variant="outline"
            onPress={() => navigation.navigate('DoctorShare')}
            theme={standardTheme}
            style={{ flex: 1 }}
          />
        </View>

        <Text style={[styles.heading, { marginTop: 18 }]}>Today's Dose Adherence</Text>
        {schedule.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No doses scheduled for today.</Text>
          </View>
        ) : (
          schedule.map((item) => (
            <View key={`${item.medicineId}-${item.slotTime}`} style={styles.medCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.medName}>{item.medicineName}</Text>
                <View style={[styles.badge, { backgroundColor: statusColor(item.status) }]}>
                  <Text style={styles.badgeText}>{item.status.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.medMeta}>
                {item.dosage} • {item.slotLabel.toUpperCase()} ({item.slotTime}) •{' '}
                {item.mealRelation.replace('_', ' ')}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  heading: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  link: { color: '#0F4C81', fontWeight: '700', fontSize: 14 },
  patientChip: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  patientChipActive: { backgroundColor: '#0F4C81', borderColor: '#0F4C81' },
  chipTitle: { fontWeight: '700', color: '#0F172A', fontSize: 15 },
  chipSub: { fontSize: 12, color: '#64748B' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statBox: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statNum: { fontSize: 22, fontWeight: '800', color: '#15803D' },
  statLbl: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  actionsGrid: { flexDirection: 'row', gap: 10 },
  emptyCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: { color: '#64748B', fontSize: 14, lineHeight: 20 },
  medCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  medName: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  medMeta: { fontSize: 13, color: '#475569', marginTop: 4 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
});

