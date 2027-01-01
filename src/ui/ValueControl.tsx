import { useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";

import { IconButton } from "./IconButton";
import { SPACE, TOUCH, TYPE, useTheme } from "./theme";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (value: number) => string;
  /** A change is a transaction: onBegin, one or more onChange, onEnd (one undo step). */
  onBegin: () => void;
  onChange: (value: number) => void;
  onEnd: () => void;
};

const roundTo = (v: number, step: number) => Math.round(v / step) * step;

/** Slider with − and + steppers and a readout; adjustable for screen readers. Pinch is never the only route. */
export function ValueControl({
  label,
  value,
  min,
  max,
  step,
  format = String,
  onBegin,
  onChange,
  onEnd,
}: Props) {
  const t = useTheme();
  const width = useRef(0);
  const [sliding, setSliding] = useState(false);
  const clampValue = (v: number) =>
    Math.min(max, Math.max(min, roundTo(v, step)));
  const fraction = (value - min) / (max - min || 1);

  const stepBy = (direction: 1 | -1) => {
    const next = clampValue(value + direction * step);
    if (next === value) return;
    onBegin();
    onChange(next);
    onEnd();
  };

  const fromTouch = (e: GestureResponderEvent) => {
    if (width.current <= 0) return;
    const f = Math.min(1, Math.max(0, e.nativeEvent.locationX / width.current));
    onChange(clampValue(min + f * (max - min)));
  };

  return (
    <View>
      {/* Visible name; hidden from screen readers because the slider already carries it. */}
      <Text
        style={[TYPE.label, styles.label, { color: t.textSecondary }]}
        maxFontSizeMultiplier={1.6}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {label}
      </Text>
      <View style={styles.row}>
        <IconButton
          icon="minus"
          label={`Decrease ${label}`}
          onPress={() => stepBy(-1)}
          disabled={value <= min}
        />
        <View
          style={styles.trackArea}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now: value, text: format(value) }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) =>
            stepBy(e.nativeEvent.actionName === "increment" ? 1 : -1)
          }
          onLayout={(e: LayoutChangeEvent) =>
            (width.current = e.nativeEvent.layout.width)
          }
          onStartShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={(e) => {
            setSliding(true);
            onBegin();
            fromTouch(e);
          }}
          onResponderMove={fromTouch}
          onResponderRelease={() => {
            setSliding(false);
            onEnd();
          }}
          onResponderTerminate={() => {
            setSliding(false);
            onEnd();
          }}
        >
          <View style={[styles.track, { backgroundColor: t.borderStrong }]}>
            <View
              style={[
                styles.fill,
                { width: `${fraction * 100}%`, backgroundColor: t.text },
              ]}
            />
          </View>
          <View
            style={[
              styles.thumb,
              {
                left: `${fraction * 100}%`,
                backgroundColor: t.text,
                transform: [{ scale: sliding ? 1.15 : 1 }],
              },
            ]}
          />
        </View>
        <IconButton
          icon="plus"
          label={`Increase ${label}`}
          onPress={() => stepBy(1)}
          disabled={value >= max}
        />
        <Text
          style={[TYPE.label, styles.readout, { color: t.text }]}
          maxFontSizeMultiplier={1.6}
        >
          {format(value)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginLeft: SPACE.md },
  row: { flexDirection: "row", alignItems: "center", gap: SPACE.xs },
  trackArea: { flex: 1, height: TOUCH, justifyContent: "center" },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4 },
  thumb: {
    position: "absolute",
    width: 20,
    height: 20,
    marginLeft: -10,
    borderRadius: 10,
  },
  readout: { minWidth: 52, textAlign: "right" },
});
