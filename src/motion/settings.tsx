import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { AccessibilityInfo } from "react-native";
import { useSettingsStore } from "../stores/settingsStore";
const MotionContext = createContext(true);
export function MotionProvider({ children }: React.PropsWithChildren) {
  const preference = useSettingsStore((s) => s.settings.motion ?? "system");
  const [systemReduced, setSystemReduced] = useState(true);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) setSystemReduced(v);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setSystemReduced,
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return (
    <MotionContext.Provider value={systemReduced || preference === "reduced"}>
      {children}
    </MotionContext.Provider>
  );
}
export const useMotionSettings = () => ({ reduced: useContext(MotionContext) });
export function useClosingTransition(onClosed: () => void) {
  const { reduced } = useMotionSettings();
  const [closing, setClosing] = useState(false);
  const callback = useRef(onClosed);
  useEffect(() => {
    callback.current = onClosed;
  }, [onClosed]);
  useEffect(() => {
    if (!closing) return;
    if (reduced) {
      callback.current();
      return;
    }
    const timer = setTimeout(() => callback.current(), 140);
    return () => clearTimeout(timer);
  }, [closing, reduced]);
  const close = useCallback(() => {
    setClosing(true);
  }, []);
  return { closing, close };
}
