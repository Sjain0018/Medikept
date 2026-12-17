import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { getTheme } from '../../constants/theme';

export const RoleSwitcherHeader: React.FC = () => {
  const { user, switchRole, logout } = useAuthStore();
  if (!user) return null;

  const theme = getTheme(user.preferences.elderlyMode, user.preferences.highContrast);
  const nextRole = user.activeRole === 'caregiver' ? 'patient' : 'caregiver';

  return (
    <View style={[styles.bar, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
      <View>
        <Text style={[styles.name, { color: theme.text, fontSize: Math.round(16 * theme.fontScale) }]}>
          {user.name}
        </Text>
        <Text style={[styles.roleBadge, { color: theme.primary }]}>
          {user.activeRole === 'caregiver' ? 'Caregiver Mode' : 'Parent / Patient Mode'}
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => switchRole(nextRole)}
          style={[styles.switchBtn, { borderColor: theme.primary }]}
        >
          <Text style={[styles.switchText, { color: theme.primary }]}>
            Switch to {nextRole === 'caregiver' ? 'Caregiver' : 'Parent'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={{ color: theme.danger, fontWeight: '600', fontSize: 13 }}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  name: { fontWeight: '700' },
  roleBadge: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  switchBtn: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  switchText: { fontSize: 12, fontWeight: '700' },
  logoutBtn: { paddingHorizontal: 6, paddingVertical: 6 },
});
