import { Easing } from "react-native-reanimated";
export const MOTION = {
  instant: 80,
  fast: 140,
  normal: 220,
  slow: 320,
  counter: 450,
  progress: 500,
  stagger: 35,
} as const;
export const easeOut = Easing.out(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const spring = {
  damping: 25,
  stiffness: 300,
  mass: 0.8,
  overshootClamping: true,
} as const;
export function formatAnimatedNumber(
  value: number,
  digits = 0,
  suffix = "",
  prefix = "",
): string {
  "worklet";
  const parts = Math.abs(value).toFixed(digits).split(".");
  const whole = (parts[0] ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${prefix}${value < 0 && Number(value.toFixed(digits)) !== 0 ? "-" : ""}${whole}${digits ? `,${parts[1]}` : ""}${suffix}`;
}
