import { StyleSheet, Text, View } from 'react-native';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { SPACE, TYPE, useTheme } from './theme';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Destructive confirmation as a sheet: same look on Android and iOS. */
export function ConfirmSheet({ visible, title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const t = useTheme();
  return (
    <Sheet visible={visible} title={title} onClose={onCancel}>
      <Text style={[TYPE.body, { color: t.textSecondary }]}>{message}</Text>
      <View style={styles.actions}>
        <Button label={confirmLabel} variant="destructive" onPress={onConfirm} />
        <Button label="Cancel" variant="secondary" onPress={onCancel} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ actions: { gap: SPACE.sm } });
