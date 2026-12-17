import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { familyApi } from '../../api/services.api';
import { useFamilyStore } from '../../store/useFamilyStore';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';

export const FamilyLinkScreen: React.FC = () => {
  const loadFamily = useFamilyStore((s) => s.loadFamily);
  const [relationshipLabel, setRelationshipLabel] = useState('Mother');
  const [inviteData, setInviteData] = useState<{
    inviteCode: string;
    qrPayload: string;
    expiresAt: string;
  } | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerateInvite = async () => {
    setLoading(true);
    try {
      const data = await familyApi.createInvite(relationshipLabel.trim() || 'Parent');
      setInviteData(data);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not generate invite');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeemInvite = async () => {
    if (!codeInput.trim()) return;
    setLoading(true);
    try {
      await familyApi.acceptInvite(codeInput.trim());
      await loadFamily();
      Alert.alert('Linked!', 'Family accounts linked successfully.');
      setCodeInput('');
    } catch (err: any) {
      Alert.alert('Failed', err?.response?.data?.message || 'Invalid invite code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.heading}>Invite a Parent (Caregiver)</Text>
        <Text style={styles.sub}>
          Generate a 24-hour secure code or QR for your parent to enter on their phone.
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Relationship (e.g. Mother, Father)"
          value={relationshipLabel}
          onChangeText={setRelationshipLabel}
        />
        <AccessibleButton
          title="Generate Invite Code & QR"
          onPress={handleGenerateInvite}
          loading={loading}
          theme={standardTheme}
        />

        {inviteData && (
          <View style={styles.qrBox}>
            <QRCode value={inviteData.qrPayload} size={170} />
            <Text style={styles.code}>{inviteData.inviteCode}</Text>
            <AccessibleButton
              title="Copy Invite Code"
              variant="outline"
              theme={standardTheme}
              onPress={async () => {
                await Clipboard.setStringAsync(inviteData.inviteCode);
                Alert.alert('Copied', 'Invite code copied to clipboard');
              }}
            />
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Join Family with Invite Code</Text>
        <Text style={styles.sub}>
          If your child sent you an 8-character family code, enter it below.
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Enter 8-character code (e.g. A7K9M2PQ)"
          autoCapitalize="characters"
          value={codeInput}
          onChangeText={setCodeInput}
        />
        <AccessibleButton
          title="Link Account"
          variant="success"
          onPress={handleRedeemInvite}
          loading={loading}
          theme={standardTheme}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, backgroundColor: '#F3F6FA', flexGrow: 1 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heading: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 13, color: '#64748B', lineHeight: 19 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#F8FAFC',
  },
  qrBox: { alignItems: 'center', gap: 12, paddingTop: 10 },
  code: { fontSize: 24, fontWeight: '900', letterSpacing: 3, color: '#0F4C81' },
});

