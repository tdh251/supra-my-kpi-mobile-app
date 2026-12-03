import React, { memo, useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  type PressableProps,
} from "react-native";
import {
  Button,
  IconButton,
  Text,
  useTheme,
  type ButtonProps,
  type IconButtonProps,
} from "react-native-paper";
import Animated, {
  cancelAnimation,
  FadeInDown,
  FadeOut,
  LinearTransition,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { Check, type LucideIcon } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useMotionSettings } from "./settings";
import { MOTION, easeOut, formatAnimatedNumber, spring } from "./tokens";
const AnimatedInput = Animated.createAnimatedComponent(TextInput);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
let lastHaptic = 0;
export function successHaptic() {
  if (Date.now() - lastHaptic < 300) return;
  lastHaptic = Date.now();
  void Haptics.notificationAsync(
    Haptics.NotificationFeedbackType.Success,
  ).catch(() => {});
}
export function useAnimatedCounter(
  value: number,
  duration: number,
  reduced: boolean,
) {
  const current = useSharedValue(value);
  useEffect(() => {
    cancelAnimation(current);
    current.value = reduced
      ? value
      : withTiming(value, { duration, easing: easeOut });
  }, [value, duration, reduced, current]);
  useEffect(() => () => cancelAnimation(current), [current]);
  return current;
}
export const AnimatedNumber = memo(function AnimatedNumber({
  value,
  digits = 0,
  suffix = "",
  prefix = "",
  duration = MOTION.slow,
  style,
  testID,
  viewportOnly = false,
}: {
  value: number;
  digits?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  style?: StyleProp<TextStyle>;
  testID?: string;
  viewportOnly?: boolean;
}) {
  const { reduced } = useMotionSettings();
  const t = useTheme();
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const current = useSharedValue(value);
  const [initialText] = useState(() =>
    formatAnimatedNumber(value, digits, suffix, prefix),
  );
  useEffect(() => {
    let active = true;
    const update = (animate: boolean) => {
      if (!active) return;
      cancelAnimation(current);
      current.value = animate
        ? withTiming(value, { duration, easing: easeOut })
        : value;
    };
    if (reduced || !viewportOnly) update(!reduced);
    else
      ref.current?.measureInWindow((_x, y, width, height) =>
        update(
          width > 0 && y + height > 0 && y < Dimensions.get("window").height,
        ),
      );
    return () => {
      active = false;
      cancelAnimation(current);
    };
  }, [value, duration, reduced, viewportOnly, current]);
  const props = useAnimatedProps<TextInputProps & { text: string }>(() => {
    const text = formatAnimatedNumber(current.value, digits, suffix, prefix);
    return { text, value: text };
  });
  const flat = StyleSheet.flatten(style) ?? {};
  const size = flat.fontSize ?? 14;
  return (
    <AnimatedInput
      ref={ref}
      testID={testID}
      editable={false}
      pointerEvents="none"
      accessibilityRole="text"
      accessibilityLabel={formatAnimatedNumber(value, digits, suffix, prefix)}
      defaultValue={initialText}
      animatedProps={props}
      underlineColorAndroid="transparent"
      style={[
        {
          padding: 0,
          margin: 0,
          color: t.colors.onSurface,
          fontSize: 14,
          height: Math.ceil(size * 1.3),
          fontVariant: ["tabular-nums"],
          minWidth: 0,
        },
        style,
      ]}
    />
  );
});
export function AnimatedProgressRing({ value }: { value: number | null }) {
  const { reduced } = useMotionSettings();
  const progress = useAnimatedCounter(value ?? 0, MOTION.progress, reduced);
  const achieved = useAnimatedCounter(
    value !== null && value >= 100 ? 1 : 0,
    MOTION.normal,
    reduced,
  );
  const length = 2 * Math.PI * 36;
  const props = useAnimatedProps(() => ({
    strokeDashoffset:
      length * (1 - Math.min(100, Math.max(0, progress.value)) / 100),
    stroke: interpolateColor(achieved.value, [0, 1], ["#92BBFF", "#86EFAC"]),
  }));
  return (
    <View style={{ width: 88, height: 88 }}>
      <Svg
        width={88}
        height={88}
        viewBox="0 0 88 88"
        accessibilityLabel="Tiến độ KPI"
      >
        <Circle
          cx={44}
          cy={44}
          r={36}
          fill="none"
          stroke="#334F88"
          strokeWidth={7}
        />
        <AnimatedCircle
          animatedProps={props}
          cx={44}
          cy={44}
          r={36}
          fill="none"
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={`${length} ${length}`}
          rotation={-90}
          origin="44,44"
        />
      </Svg>
      <View
        style={{
          position: "absolute",
          inset: 0,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {value === null ? (
          <Text style={{ color: "white" }}>—</Text>
        ) : (
          <AnimatedNumber
            value={value}
            suffix="%"
            duration={MOTION.counter}
            style={{
              color: "white",
              fontWeight: "700",
              width: 64,
              textAlign: "center",
            }}
          />
        )}
      </View>
    </View>
  );
}
export function usePressAnimation() {
  const { reduced } = useMotionSettings();
  const scale = useSharedValue(1);
  useEffect(() => () => cancelAnimation(scale), [scale]);
  return {
    animatedStyle: useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    })),
    pressIn: () => {
      scale.set(reduced ? 1 : withTiming(0.97, { duration: MOTION.instant }));
    },
    pressOut: () => {
      scale.set(reduced ? 1 : withSpring(1, spring));
    },
  };
}
export function AnimatedPressable({
  children,
  containerStyle,
  ...props
}: PressableProps & { containerStyle?: StyleProp<ViewStyle> }) {
  const { animatedStyle, pressIn, pressOut } = usePressAnimation();
  return (
    <Animated.View style={[containerStyle, animatedStyle]}>
      <Pressable
        {...props}
        onPressIn={(e) => {
          pressIn();
          props.onPressIn?.(e);
        }}
        onPressOut={(e) => {
          pressOut();
          props.onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
export function MotionButton(props: ButtonProps) {
  const { animatedStyle, pressIn, pressOut } = usePressAnimation();
  return (
    <Animated.View style={animatedStyle}>
      <Button
        {...props}
        onPressIn={(e) => {
          pressIn();
          props.onPressIn?.(e);
        }}
        onPressOut={(e) => {
          pressOut();
          props.onPressOut?.(e);
        }}
      />
    </Animated.View>
  );
}
export function MotionIconButton(props: IconButtonProps) {
  const { animatedStyle, pressIn, pressOut } = usePressAnimation();
  return (
    <Animated.View style={animatedStyle}>
      <IconButton
        {...props}
        onPressIn={(e) => {
          pressIn();
          props.onPressIn?.(e);
        }}
        onPressOut={(e) => {
          pressOut();
          props.onPressOut?.(e);
        }}
      />
    </Animated.View>
  );
}
export function AnimatedListItem({
  children,
  changed,
  initial = false,
}: React.PropsWithChildren<{ changed: string; initial?: boolean }>) {
  const { reduced } = useMotionSettings();
  const theme = useTheme();
  const flash = useSharedValue(0);
  const previous = useRef(changed);
  useEffect(() => {
    if (previous.current !== changed) {
      previous.current = changed;
      flash.value = reduced ? 0 : 1;
      flash.value = withTiming(0, { duration: MOTION.slow });
    }
  }, [changed, reduced, flash]);
  useEffect(() => () => cancelAnimation(flash), [flash]);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      flash.value,
      [0, 1],
      [theme.colors.surface, theme.colors.surfaceVariant],
    ),
    borderRadius: 20,
  }));
  return (
    <Animated.View
      collapsable={false}
      entering={
        reduced || initial
          ? undefined
          : FadeInDown.duration(MOTION.normal).withInitialValues({
              opacity: 0,
              transform: [{ translateY: 10 }],
            })
      }
      exiting={reduced ? undefined : FadeOut.duration(MOTION.fast)}
      layout={reduced ? undefined : LinearTransition.duration(MOTION.normal)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
export function AnimatedSuccessCheck({
  reached,
  color = "#16A34A",
  haptic = false,
  pulseKey = 0,
  baselineKey = "",
}: {
  reached: boolean;
  color?: string;
  haptic?: boolean;
  pulseKey?: number;
  baselineKey?: string;
}) {
  const { reduced } = useMotionSettings();
  const previous = useRef(reached);
  const previousPulse = useRef(pulseKey);
  const previousBaseline = useRef(baselineKey);
  const progress = useSharedValue(reached ? 1 : 0);
  useEffect(() => {
    if (previousBaseline.current !== baselineKey) {
      progress.value = reached ? 1 : 0;
    } else if (
      reached &&
      (!previous.current || pulseKey !== previousPulse.current)
    ) {
      if (haptic) successHaptic();
      progress.value = reduced ? 1 : 0;
      progress.value = reduced ? 1 : withSpring(1, spring);
    } else if (!reached) progress.value = 0;
    previous.current = reached;
    previousPulse.current = pulseKey;
    previousBaseline.current = baselineKey;
  }, [reached, reduced, haptic, pulseKey, baselineKey, progress]);
  useEffect(() => () => cancelAnimation(progress), [progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: reduced ? 1 : 0.85 + 0.15 * progress.value }],
  }));
  return (
    <Animated.View
      accessibilityLabel={reached ? "Đã đạt" : undefined}
      style={[{ alignItems: "flex-end" }, style]}
    >
      <Check size={16} color={color} />
    </Animated.View>
  );
}
export function AnimatedTabIcon({
  focused,
  icon: Icon,
}: {
  focused: boolean;
  icon: LucideIcon;
}) {
  const t = useTheme();
  const { reduced } = useMotionSettings();
  const progress = useAnimatedCounter(focused ? 1 : 0, MOTION.normal, reduced);
  const active = useAnimatedStyle(() => ({ opacity: progress.value }));
  const inactive = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  return (
    <View
      style={{
        width: 44,
        height: 28,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            backgroundColor: t.colors.primary + "22",
          },
          active,
        ]}
      />
      <Animated.View style={inactive}>
        <Icon color={t.colors.onSurfaceVariant} size={23} />
      </Animated.View>
      <Animated.View style={[{ position: "absolute" }, active]}>
        <Icon color={t.colors.primary} size={23} />
      </Animated.View>
    </View>
  );
}
export function AnimatedTabLabel({
  focused,
  label,
}: {
  focused: boolean;
  label: string;
}) {
  const t = useTheme();
  const { reduced } = useMotionSettings();
  const p = useAnimatedCounter(focused ? 1 : 0, MOTION.normal, reduced);
  const style = useAnimatedStyle(() => ({
    color: interpolateColor(
      p.value,
      [0, 1],
      [t.colors.onSurfaceVariant, t.colors.primary],
    ),
  }));
  return (
    <Animated.Text style={[{ fontSize: 11 }, style]}>{label}</Animated.Text>
  );
}
