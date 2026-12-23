import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme, type PluginSlotProps } from '@divergedev/remote-core';
import { useDivergeCell } from '../api/queries';

/**
 * Cross-plane slot mounted in Converge's RunDetailScreen and MissionDetailScreen.
 * Renders nothing on Converge-only setups; links directly to the Diverge cockpit
 * when a Diverge endpoint is paired.
 */
export function DivergeRunLinkSlot(_props: PluginSlotProps) {
  const theme = useTheme();
  const router = useRouter();
  const divergeCell = useDivergeCell();

  if (!divergeCell) {
    return null;
  }

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.info}>
        <Text style={[styles.eyebrow, { color: theme.textMuted }]}>DIVERGE SANDBOXES & PREVIEWS</Text>
        <Text style={[styles.title, { color: theme.text }]}>{divergeCell.displayName}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Inspect Diverge sandboxes and previews"
        onPress={() => router.push('/p/diverge/hub' as never)}
        style={[styles.btn, { borderColor: theme.primary, backgroundColor: theme.surfaceAlt }]}
      >
        <Text style={[styles.btnText, { color: theme.primary }]}>Inspect →</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  btn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
