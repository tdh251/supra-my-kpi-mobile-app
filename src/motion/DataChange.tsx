import React, { useEffect, useRef } from "react";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useMotionSettings } from "./settings";
import { MOTION, easeOut } from "./tokens";
export function DataChange({
  revision,
  children,
}: React.PropsWithChildren<{ revision: string }>) {
  const { reduced } = useMotionSettings();
  const previous = useRef(revision);
  const opacity = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(opacity);
    if (reduced) opacity.value = 1;
    else if (previous.current !== revision) {
      opacity.value = 0.8;
      opacity.value = withTiming(1, {
        duration: reduced ? 0 : MOTION.normal,
        easing: easeOut,
      });
    }
    previous.current = revision;
    return () => cancelAnimation(opacity);
  }, [revision, reduced, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[{ alignItems: "center", gap: 12 }, style]}>
      {children}
    </Animated.View>
  );
}
