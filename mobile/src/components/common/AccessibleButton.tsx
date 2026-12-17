import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle } from 'react-native';
import { AppTheme } from '../../constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  theme: AppTheme;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export const AccessibleButton: React.FC<Props> = ({
  title,
  onPress,
  theme,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) => {
  const bgMap = {
    primary: theme.primary,
    success: theme.success,
    warning: theme.warning,
    danger: theme.danger,
    outline: 'transparent',
  };

  const isOutline = variant === 'outline';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        {
          backgroundColor: bgMap[variant],
          borderColor: isOutline ? theme.primary : 'transparent',
          borderWidth: isOutline ? 2 : 0,
          minHeight: Math.round(48 * theme.fontScale),
          opacity: disabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? theme.primary : '#FFFFFF'} />
      ) : (
        <Text
          style={[
            styles.label,
            {
              color: isOutline ? theme.primary : '#FFFFFF',
              fontSize: Math.round(16 * theme.fontScale),
            },
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
