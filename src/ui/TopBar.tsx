import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SPACE, TYPE, useTheme } from './theme';

type Props = { title?: string; leading?: ReactNode; trailing?: ReactNode };

/** 56 dp bar: leading control, optional centred title, trailing actions. */
export function TopBar({ title, leading, trailing }: Props) {
  const t = useTheme();
  return (
    <View style={styles.bar}>
      <View style={styles.side}>{leading}</View>
      {title ? (
        <Text accessibilityRole="header" numberOfLines={1} style={[TYPE.headline, styles.title, { color: t.text }]}>
          {title}
        </Text>
      ) : (
        <View style={styles.title} />
      )}
      <View style={[styles.side, styles.trailing]}>{trailing}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACE.xs },
  side: { flexDirection: 'row', alignItems: 'center', minWidth: 48 },
  trailing: { justifyContent: 'flex-end', gap: SPACE.xs },
  title: { flex: 1, textAlign: 'center' },
});
