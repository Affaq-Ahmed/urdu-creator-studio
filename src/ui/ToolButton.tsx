import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { ICON, SPACE, TOUCH, TYPE, useTheme } from './theme';

type Props = {
  icon: IconName;
  /** Filled variant shown while active. */
  activeIcon?: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  /** Why it is disabled, or what it does. */
  hint?: string;
  tone?: 'default' | 'danger';
};

/** Editor dock and context-bar item: icon over a caption label; active is filled icon plus underline. */
export function ToolButton({ icon, activeIcon, label, onPress, active = false, disabled = false, hint, tone = 'default' }: Props) {
  const t = useTheme();
  const color = tone === 'danger' ? t.danger : t.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, { opacity: disabled ? 0.38 : pressed ? 0.7 : 1 }]}
    >
      <Icon name={active && activeIcon ? activeIcon : icon} size={ICON.tool} color={color} />
      <Text style={[TYPE.caption, { color }]} maxFontSizeMultiplier={1.6} numberOfLines={2}>
        {label}
      </Text>
      <View style={[styles.underline, { backgroundColor: active ? t.text : 'transparent' }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minWidth: 52, minHeight: TOUCH, paddingTop: SPACE.xs, alignItems: 'center', justifyContent: 'center', gap: 2 },
  underline: { height: 2, width: 20, borderRadius: 1, marginTop: 2 },
});
