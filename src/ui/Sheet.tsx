import { useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './IconButton';
import { RADIUS, SPACE, TYPE, useTheme } from './theme';
import { useReduceMotion } from './useReduceMotion';

type Props = { visible: boolean; title: string; onClose: () => void; children: ReactNode };

/** Modal bottom sheet (no library): scrim closes it, back closes it, cross-fades under reduce motion (and before that setting is known); the animation is fixed per opening. */
export function Sheet({ visible, title, onClose, children }: Props) {
  const t = useTheme();
  const reduceMotion = useReduceMotion();
  const animation = usePresentedAnimation(visible, reduceMotion);
  const insets = useSafeAreaInsets();
  return (
    <Modal
      testID="sheet-modal"
      visible={visible}
      transparent
      animationType={animation}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        {/* Touch shortcut only: screen readers use the Close button inside the modal view. */}
        <Pressable
          testID="sheet-scrim"
          style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }]}
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: t.scheme === 'dark' ? t.surfaceRaised : t.surface, borderColor: t.border, paddingBottom: insets.bottom + SPACE.lg },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: t.borderStrong }]} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[TYPE.title, styles.title, { color: t.text }]}>
              {title}
            </Text>
            <IconButton icon="close" label={`Close ${title}`} onPress={onClose} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    gap: SPACE.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginRight: -SPACE.sm },
  title: { flex: 1 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, opacity: 0.6 },
});

/**
 * The modal animation for one presentation: fixed when the sheet opens, because changing it on an
 * open modal makes Android dismiss and re-show the dialog, and kept while it closes (iOS applies the
 * style before dismissing). The setting applies from the next opening.
 */
export function usePresentedAnimation(visible: boolean, reduceMotion: boolean | null): 'slide' | 'fade' {
  const wanted: 'slide' | 'fade' = reduceMotion === false ? 'slide' : 'fade';
  const [presentation, setPresentation] = useState({ visible, animation: wanted });
  if (visible !== presentation.visible) {
    // Only opening picks up the setting; closing (iOS dismisses with the current style) keeps it.
    const animation = visible ? wanted : presentation.animation;
    setPresentation({ visible, animation });
    return animation;
  }
  return presentation.animation;
}
