import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from './Icon';
import { RADIUS, SPACE, TOUCH, TYPE, useTheme } from './theme';

type Props = { tone: 'warning' | 'danger' | 'success'; message: string; actionLabel?: string; onAction?: () => void };

const ICONS = { warning: 'alert-outline', danger: 'alert-circle-outline', success: 'check-circle-outline' } as const;

/** Icon + message + optional action on surface with a leading bar in the state colour; announced. */
export function InlineBanner({ tone, message, actionLabel, onAction }: Props) {
  const t = useTheme();
  const color = t[tone];
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return (
    <View style={[styles.banner, { backgroundColor: t.surfaceRaised, borderLeftColor: color }]}>
      <Icon name={ICONS[tone]} size={20} color={color} />
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[TYPE.body, styles.message, { color: t.text }]}>
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onAction} style={styles.action}>
          <Text style={[TYPE.label, { color: t.accentText }]} maxFontSizeMultiplier={1.6}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderLeftWidth: 4,
    borderRadius: RADIUS.md,
    paddingLeft: SPACE.md,
    paddingRight: SPACE.xs,
    paddingVertical: SPACE.xs,
  },
  message: { flex: 1, paddingVertical: SPACE.sm },
  action: { minHeight: TOUCH, justifyContent: 'center', paddingHorizontal: SPACE.sm },
});
