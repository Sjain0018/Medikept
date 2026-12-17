import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { remindersApi } from '../../api/services.api';
import { TodayScheduleItem } from '../../types/models.types';
import { getTheme } from '../../constants/theme';
import { t } from '../../constants/i18n';
import { AccessibleButton } from '../../components/common/AccessibleButton';
import { RoleSwitcherHeader } from '../../components/common/RoleSwitcherHeader';
import { speakMedicineReminder } from '../../services/voiceAlert.service';

export const PatientHomeScreen: React.FC = () => {
  const { user, updatePreferences } = useAuthStore();
  const [schedule, setSchedule] = useState<TodayScheduleItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const prefs = user?.preferences ?? {
    language: 'en' as const,
    elderlyMode: true,
    highContrast: false,
    voiceAlertsEnabled: true,
    timezone: 'Asia/Kolkata',
  };

  const theme = getTheme(prefs.elderlyMode, prefs.highContrast);

  const loadToday = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await remindersApi.getToday();
      setSchedule(res.schedule);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

  const handleAction = async (item: TodayScheduleItem, action: 'taken' | 'snooze' | 'skip') => {
    try {
      await remindersApi.actOnReminder(item.logId, {
        action,
        medicineId: item.medicineId,
        slotLabel: item.slotLabel,
        scheduledAt: item.scheduledAt,
      });
      await loadToday();
      if (action === 'taken') {
        Alert.alert('✅ Done', `${item.medicineName} marked as taken. Family notified!`);
      } else if (action === 'snooze') {
        Alert.alert('⏰ Snoozed', 'We will remind you again in 15 minutes.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not update reminder');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <RoleSwitcherHeader />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadToday} />}
      >
        <View style={[styles.prefsCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.prefRow}>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: Math.round(15 * theme.fontScale) }}>
              Elderly Large Text
            </Text>
            <Switch
              value={prefs.elderlyMode}
              onValueChange={(v) => updatePreferences({ elderlyMode: v })}
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: Math.round(15 * theme.fontScale) }}>
              High Contrast
            </Text>
            <Switch
              value={prefs.highContrast}
              onValueChange={(v) => updatePreferences({ highContrast: v })}
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: Math.round(15 * theme.fontScale) }}>
              Voice Language
            </Text>
            <TouchableOpacity
              onPress={() => updatePreferences({ language: prefs.language === 'en' ? 'hi' : 'en' })}
              style={[styles.langBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: '#FFF', fontWeight: '800' }}>
                {prefs.language === 'en' ? 'EN → हिंदी' : 'हिंदी → EN'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text
          style={{
            color: theme.text,
            fontSize: Math.round(22 * theme.fontScale),
            fontWeight: '800',
            marginVertical: 12,
          }}
        >
          {t(prefs.language, 'todayMedicines')}
        </Text>

        {schedule.length === 0 ? (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ color: theme.mutedText, fontSize: Math.round(16 * theme.fontScale) }}>
              {t(prefs.language, 'noMedicinesToday')}
            </Text>
          </View>
        ) : (
          schedule.map((item) => {
            const done = item.status === 'taken' || item.status === 'skipped';
            return (
              <View
                key={`${item.medicineId}-${item.slotTime}`}
                style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: Math.round(20 * theme.fontScale),
                      fontWeight: '800',
                      flex: 1,
                    }}
                  >
                    {item.medicineName}
                  </Text>
                  <Text
                    style={{
                      color: theme.primary,
                      fontSize: Math.round(16 * theme.fontScale),
                      fontWeight: '800',
                    }}
                  >
                    {item.slotTime}
                  </Text>
                </View>

                <Text
                  style={{
                    color: theme.mutedText,
                    fontSize: Math.round(15 * theme.fontScale),
                    marginTop: 4,
                  }}
                >
                  {item.dosage} • {item.mealRelation.replace('_', ' ')}
                </Text>

                {prefs.voiceAlertsEnabled && (
                  <TouchableOpacity
                    onPress={() =>
                      speakMedicineReminder({
                        medicineName: item.medicineName,
                        dosage: item.dosage,
                        mealRelation: item.mealRelation,
                        language: prefs.language,
                      })
                    }
                    style={[styles.voiceBtn, { borderColor: theme.primary }]}
                  >
                    <Text style={{ color: theme.primary, fontWeight: '700', fontSize: Math.round(14 * theme.fontScale) }}>
                      🔊 {t(prefs.language, 'listenReminder')}
                    </Text>
                  </TouchableOpacity>
                )}

                {done ? (
                  <View
                    style={[
                      styles.statusBanner,
                      { backgroundColor: item.status === 'taken' ? '#DCFCE7' : '#F1F5F9' },
                    ]}
                  >
                    <Text
                      style={{
                        color: item.status === 'taken' ? theme.success : theme.mutedText,
                        fontWeight: '800',
                        fontSize: Math.round(16 * theme.fontScale),
                      }}
                    >
                      {item.status === 'taken' ? '✅ TAKEN' : '⏭️ SKIPPED'}
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 10, marginTop: 14 }}>
                    <AccessibleButton
                      title={`✅ ${t(prefs.language, 'taken')}`}
                      variant="success"
                      theme={theme}
                      onPress={() => handleAction(item, 'taken')}
                    />
                    <View style={styles.secondaryRow}>
                      <AccessibleButton
                        title={`⏰ ${t(prefs.language, 'snooze')}`}
                        variant="warning"
                        theme={theme}
                        onPress={() => handleAction(item, 'snooze')}
                        style={{ flex: 1 }}
                      />
                      <AccessibleButton
                        title={t(prefs.language, 'skip')}
                        variant="outline"
                        theme={theme}
                        onPress={() => handleAction(item, 'skip')}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  prefsCard: { borderRadius: 14, padding: 14, borderWidth: 1.5, gap: 10 },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  langBtn: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  card: { borderRadius: 16, padding: 18, borderWidth: 2, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  voiceBtn: {
    marginTop: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  statusBanner: { marginTop: 12, borderRadius: 10, padding: 12, alignItems: 'center' },
  secondaryRow: { flexDirection: 'row', gap: 10 },
});

