import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACE, TYPE, useTheme } from './theme';

/** Transient confirmation ("Shared"). The parent owns the 4 s timer. Never the only place an error appears. */
export function Toast({ message, visible }: { message: string; visible: boolean }) {
  const t = useTheme();
  useEffect(() => {
    if (visible) AccessibilityInfo.announceForAccessibility(message);
  }, [visible, message]);
  if (!visible) return null;
  return (
    <View pointerEvents="none" style={[styles.toast, { backgroundColor: t.text }]}>
      <Text accessibilityLiveRegion="polite" style={[TYPE.label, { color: t.bg }]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: SPACE.xxxl * 2,
    alignSelf: 'center',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
  },
});
