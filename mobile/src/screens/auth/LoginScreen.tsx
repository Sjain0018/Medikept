import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/useAuthStore';
import { UserRole } from '../../types/models.types';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';

export const LoginScreen: React.FC = () => {
  const setSession = useAuthStore((s) => s.setSession);
  const [authMode, setAuthMode] = useState<'phone' | 'email'>('phone');
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<UserRole>('caregiver');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async () => {
    setLoading(true);
    try {
      const res = await authApi.requestOtp({
        phone: phone.trim(),
        name: name.trim() || undefined,
        activeRole: role,
      });
      setOtpSent(true);
      if (res.devOtp) {
        Alert.alert('OTP Sent (Dev Mode)', `Your test OTP is: ${res.devOtp}`);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    try {
      const data = await authApi.verifyOtp({ phone: phone.trim(), otp: otp.trim() });
      await setSession(data.user, data.accessToken, data.refreshToken);
    } catch (err: any) {
      Alert.alert('Verification Failed', err?.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async () => {
    setLoading(true);
    try {
      const data = isRegister
        ? await authApi.registerEmail({
            name: name.trim(),
            email: email.trim(),
            password,
            activeRole: role,
          })
        : await authApi.loginEmail({ email: email.trim(), password });
      await setSession(data.user, data.accessToken, data.refreshToken);
    } catch (err: any) {
      Alert.alert('Auth Error', err?.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>ParivarCare</Text>
      <Text style={styles.subtitle}>Family Health Vault & Remote Medicine Reminders</Text>

      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[styles.segment, authMode === 'phone' && styles.segmentActive]}
          onPress={() => setAuthMode('phone')}
        >
          <Text style={[styles.segmentText, authMode === 'phone' && styles.segmentTextActive]}>
            Phone + OTP
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segment, authMode === 'email' && styles.segmentActive]}
          onPress={() => setAuthMode('email')}
        >
          <Text style={[styles.segmentText, authMode === 'email' && styles.segmentTextActive]}>
            Email / Password
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>I am signing in as:</Text>
      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[styles.segment, role === 'caregiver' && styles.segmentActive]}
          onPress={() => setRole('caregiver')}
        >
          <Text style={[styles.segmentText, role === 'caregiver' && styles.segmentTextActive]}>
            Child (Caregiver)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segment, role === 'patient' && styles.segmentActive]}
          onPress={() => setRole('patient')}
        >
          <Text style={[styles.segmentText, role === 'patient' && styles.segmentTextActive]}>
            Parent (Patient)
          </Text>
        </TouchableOpacity>
      </View>

      {authMode === 'phone' ? (
        <View style={styles.card}>
          <TextInput
            style={styles.input}
            placeholder="Full Name (optional for existing users)"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="+919876543210"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          {otpSent && (
            <TextInput
              style={styles.input}
              placeholder="Enter 6-digit OTP"
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
            />
          )}
          {!otpSent ? (
            <AccessibleButton
              title="Send OTP"
              onPress={handleRequestOtp}
              loading={loading}
              theme={standardTheme}
            />
          ) : (
            <View style={{ gap: 10 }}>
              <AccessibleButton
                title="Verify & Sign In"
                onPress={handleVerifyOtp}
                loading={loading}
                variant="success"
                theme={standardTheme}
              />
              <TouchableOpacity onPress={() => setOtpSent(false)}>
                <Text style={styles.link}>Change Phone Number</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.card}>
          {isRegister && (
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
            />
          )}
          <TextInput
            style={styles.input}
            placeholder="Email address"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Password (min 6 characters)"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <AccessibleButton
            title={isRegister ? 'Create Account' : 'Sign In'}
            onPress={handleEmailSubmit}
            loading={loading}
            theme={standardTheme}
          />
          <TouchableOpacity onPress={() => setIsRegister((v) => !v)}>
            <Text style={styles.link}>
              {isRegister ? 'Already have an account? Sign In' : 'New user? Create an account'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, justifyContent: 'center', backgroundColor: '#F3F6FA' },
  brand: { fontSize: 30, fontWeight: '800', color: '#0F4C81', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 24, marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  segmentRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: '#0F4C81', borderColor: '#0F4C81' },
  segmentText: { fontWeight: '600', color: '#334155' },
  segmentTextActive: { color: '#FFF' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#F8FAFC',
  },
  link: { color: '#0F4C81', textAlign: 'center', fontWeight: '600', marginTop: 6 },
});

