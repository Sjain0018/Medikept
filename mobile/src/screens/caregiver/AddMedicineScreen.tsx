import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { medicinesApi } from '../../api/services.api';
import { useFamilyStore } from '../../store/useFamilyStore';
import { MealRelation, MedicineSlot, SlotLabel } from '../../types/models.types';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';

const DEFAULT_SLOTS: Record<SlotLabel, string> = {
  morning: '08:00',
  afternoon: '13:30',
  night: '21:00',
  custom: '17:00',
};

export const AddMedicineScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const selectedPatientId = useFamilyStore((s) => s.selectedPatientId);

  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('1 tablet');
  const [selectedSlots, setSelectedSlots] = useState<SlotLabel[]>(['morning']);
  const [slotTimes, setSlotTimes] = useState<Record<SlotLabel, string>>(DEFAULT_SLOTS);
  const [mealRelation, setMealRelation] = useState<MealRelation>('after_food');
  const [durationDays, setDurationDays] = useState('30');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleSlot = (label: SlotLabel) => {
    setSelectedSlots((prev) =>
      prev.includes(label) ? prev.filter((s) => s !== label) : [...prev, label]
    );
  };

  const handleSave = async () => {
    if (!name.trim() || selectedSlots.length === 0) {
      Alert.alert('Missing Details', 'Enter medicine name and select at least one time slot.');
      return;
    }

    const slots: MedicineSlot[] = selectedSlots.map((label) => ({
      label,
      time: slotTimes[label],
    }));

    setLoading(true);
    try {
      await medicinesApi.create({
        patientId: selectedPatientId || undefined,
        name: name.trim(),
        dosage: dosage.trim(),
        form: 'tablet',
        slots,
        mealRelation,
        durationDays: Number(durationDays) || undefined,
        instructions: instructions.trim() || undefined,
      });
      Alert.alert('Saved', 'Medicine reminder scheduled for your parent.');
      navigation.goBack();
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'FREE_TIER_MEDICINE_LIMIT' || err?.response?.status === 402) {
        Alert.alert(
          'Free Limit Reached (2 Active Medicines)',
          err?.response?.data?.message || 'Upgrade to Premium for unlimited reminders.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'View Plans', onPress: () => navigation.navigate('Pricing') },
          ]
        );
      } else {
        Alert.alert('Error', err?.response?.data?.message || 'Failed to save medicine');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Schedule Medicine Reminder</Text>

      <Text style={styles.label}>Medicine Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., Metformin 500mg"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Dosage</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., 1 tablet / 5 ml"
        value={dosage}
        onChangeText={setDosage}
      />

      <Text style={styles.label}>Timing Slots (24h HH:mm)</Text>
      {(['morning', 'afternoon', 'night'] as SlotLabel[]).map((slot) => {
        const active = selectedSlots.includes(slot);
        return (
          <View key={slot} style={styles.slotRow}>
            <TouchableOpacity
              style={[styles.slotBtn, active && styles.slotBtnActive]}
              onPress={() => toggleSlot(slot)}
            >
              <Text style={[styles.slotText, active && { color: '#FFF' }]}>
                {slot.toUpperCase()}
              </Text>
            </TouchableOpacity>
            {active && (
              <TextInput
                style={styles.timeInput}
                value={slotTimes[slot]}
                onChangeText={(val) => setSlotTimes((p) => ({ ...p, [slot]: val }))}
                placeholder="08:00"
              />
            )}
          </View>
        );
      })}

      <Text style={styles.label}>Food Relation</Text>
      <View style={styles.pillRow}>
        {(
          [
            ['before_food', 'Before Food'],
            ['after_food', 'After Food'],
            ['with_food', 'With Food'],
            ['anytime', 'Anytime'],
          ] as Array<[MealRelation, string]>
        ).map(([val, lbl]) => (
          <TouchableOpacity
            key={val}
            onPress={() => setMealRelation(val)}
            style={[styles.pill, mealRelation === val && styles.pillActive]}
          >
            <Text style={[styles.pillText, mealRelation === val && { color: '#FFF' }]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Duration (Days)</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={durationDays}
        onChangeText={setDurationDays}
      />

      <Text style={styles.label}>Special Instructions (Optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Take with warm water"
        value={instructions}
        onChangeText={setInstructions}
      />

      <AccessibleButton
        title="Save & Activate Reminder"
        onPress={handleSave}
        loading={loading}
        theme={standardTheme}
        style={{ marginTop: 12 }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, backgroundColor: '#F3F6FA', flexGrow: 1 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '700', color: '#334155', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  slotBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
    alignItems: 'center',
  },
  slotBtnActive: { backgroundColor: '#0F4C81', borderColor: '#0F4C81' },
  slotText: { fontWeight: '700', color: '#334155' },
  timeInput: {
    width: 90,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 10,
    textAlign: 'center',
    fontWeight: '700',
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
  },
  pillActive: { backgroundColor: '#0F4C81', borderColor: '#0F4C81' },
  pillText: { fontSize: 13, fontWeight: '600', color: '#334155' },
});

