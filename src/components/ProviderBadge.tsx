// src/components/ProviderBadge.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { detectOperator } from '../utils/detectOperator';
import { colors, spacing, borderRadius } from '../theme';

interface ProviderBadgeProps {
  phoneNumber: string;
}

export function ProviderBadge({ phoneNumber }: ProviderBadgeProps) {
  const op = detectOperator(phoneNumber);
  if (!op?.provider) return null;

  return (
    <View style={[styles.badge, { backgroundColor: op.color }]}>
      <Text style={styles.label}>{op.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  label: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
});
