import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from './Icon';
import { ICON, TOUCH, useTheme } from './theme';

type Props = { icon: IconName; label: string; onPress: () => void; disabled?: boolean; hint?: string; color?: string };

/** 48×48 icon-only control; the label is required because nothing visible names it. */
export function IconButton({ icon, label, onPress, disabled = false, hint, color }: Props) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, { opacity: disabled ? 0.38 : pressed ? 0.7 : 1 }]}
    >
      <Icon name={icon} size={ICON.tool} color={color ?? t.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
