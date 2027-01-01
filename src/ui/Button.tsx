import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { RADIUS, SPACE, TOUCH, TYPE, useTheme } from './theme';

type Variant = 'primary' | 'secondary' | 'quiet' | 'destructive';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  hint?: string;
};

/** DESIGN_SYSTEM §4 Button: 48 dp, radius md; one primary per screen. */
export function Button({ label, onPress, variant = 'primary', icon, loading = false, disabled = false, hint }: Props) {
  const t = useTheme();
  const inactive = disabled || loading;
  const colors = {
    primary: { bg: t.accent, fg: t.onAccent, border: t.accent },
    secondary: { bg: t.surface, fg: t.text, border: t.borderStrong },
    quiet: { bg: 'transparent', fg: t.accentText, border: 'transparent' },
    destructive: { bg: t.danger, fg: t.onDanger, border: t.danger },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colors.bg, borderColor: colors.border, opacity: disabled ? 0.38 : pressed ? 0.7 : 1 },
      ]}
    >
      {/* Both layers stay mounted so the width does not change while loading. */}
      <View style={[styles.row, loading && styles.hidden]}>
        {icon ? <Icon name={icon} size={20} color={colors.fg} /> : null}
        <Text style={[TYPE.label, { color: colors.fg }]} maxFontSizeMultiplier={1.6}>
          {label}
        </Text>
      </View>
      {loading ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.fg} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  hidden: { opacity: 0 },
});
