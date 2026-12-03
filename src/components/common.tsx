import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useMotionSettings } from "../motion/settings";
import { MOTION, spring } from "../motion/tokens";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  Button,
  IconButton,
  Snackbar,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { X, type LucideIcon } from "lucide-react-native";
const NotifyContext = createContext<(message: string) => void>(() => {});
export const useNotify = () => useContext(NotifyContext);
export function NotificationProvider({ children }: React.PropsWithChildren) {
  const [message, setMessage] = useState("");
  return (
    <NotifyContext.Provider value={setMessage}>
      {children}
      <Snackbar
        visible={!!message}
        onDismiss={() => setMessage("")}
        duration={5000}
        action={{ label: "Đóng", onPress: () => setMessage("") }}
      >
        {message}
      </Snackbar>
    </NotifyContext.Provider>
  );
}
export function Page({
  children,
  refreshControl,
}: React.PropsWithChildren<{ refreshControl?: React.ReactElement }>) {
  const theme = useTheme();
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: theme.colors.background }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.page}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={refreshControl}
        >
          {children}
          <Text style={styles.footer}>My KPI · By ChatGPT</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Header({
  title,
  subtitle,
  icon: Icon,
  action,
}: {
  title: string;
  subtitle: React.ReactNode;
  icon: LucideIcon;
  action?: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <Icon color="#FFFFFF" size={25} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="headlineSmall" style={{ fontWeight: "700" }}>
          {title}
        </Text>
        <Text style={{ color: t.colors.onSurfaceVariant, fontSize: 12 }}>
          {subtitle}
        </Text>
      </View>
      {action}
    </View>
  );
}
export function Panel({
  children,
  style,
}: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const t = useTheme();
  const { reduced } = useMotionSettings();
  const color = useSharedValue(t.colors.surface);
  useEffect(() => {
    color.value = reduced
      ? t.colors.surface
      : withTiming(t.colors.surface, { duration: MOTION.normal });
    return () => cancelAnimation(color);
  }, [t.colors.surface, reduced, color]);
  const surface = useAnimatedStyle(() => ({ backgroundColor: color.value }));
  return (
    <Animated.View
      style={[
        styles.panel,
        { backgroundColor: t.colors.surface, borderColor: t.colors.outline },
        surface,
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
export function Section({ title, aside }: { title: string; aside?: string }) {
  const t = useTheme();
  return (
    <View style={styles.section}>
      <Text variant="titleMedium" style={{ fontWeight: "700", flex: 1 }}>
        {title}
      </Text>
      {aside ? (
        <Text style={{ fontSize: 12, color: t.colors.onSurfaceVariant }}>
          {aside}
        </Text>
      ) : null}
    </View>
  );
}
export function Sheet({
  visible,
  title,
  onClose,
  children,
  variant = "sheet",
}: React.PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  variant?: "sheet" | "dialog";
}>) {
  const t = useTheme();
  const { reduced } = useMotionSettings();
  const [present, setPresent] = useState(visible);
  const wanted = useRef(visible);
  const progress = useSharedValue(0);
  const finish = useCallback(() => {
    if (!wanted.current) setPresent(false);
  }, []);
  useEffect(() => {
    wanted.current = visible;
    cancelAnimation(progress);
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Keep the native Modal mounted through its closing animation.
      setPresent(true);
      progress.value = reduced ? 1 : withSpring(1, spring);
    } else
      progress.value = withTiming(
        0,
        { duration: reduced ? 0 : MOTION.fast },
        (done) => {
          if (done) runOnJS(finish)();
        },
      );
    return () => cancelAnimation(progress);
  }, [visible, reduced, progress, finish]);
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panel = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: reduced
      ? []
      : variant === "dialog"
        ? [{ scale: 0.97 + 0.03 * progress.value }]
        : [{ translateY: (1 - progress.value) * 100 }],
  }));
  const drag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) =>
          !reduced && g.dy > 5 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_e, g) => {
          progress.set(1 - Math.min(1, Math.max(0, g.dy) / 300));
        },
        onPanResponderRelease: (_e, g) => {
          if (g.dy > 70 || g.vy > 0.8) onClose();
          else progress.set(withSpring(1, spring));
        },
        onPanResponderTerminate: () => {
          progress.set(withSpring(1, spring));
        },
      }),
    [reduced, progress, onClose],
  );
  return (
    <Modal
      visible={present}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.overlay, { backgroundColor: "transparent" }]}
        behavior="padding"
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "#02061788" },
            backdrop,
          ]}
        >
          <Pressable
            accessibilityLabel="Đóng nền hộp thoại"
            style={{ flex: 1 }}
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          pointerEvents={visible ? "auto" : "none"}
          style={[styles.sheet, { backgroundColor: t.colors.surface }, panel]}
        >
          <View {...drag.panHandlers} style={{ paddingVertical: 8 }}>
            <View style={styles.handle} />
          </View>
          <View style={styles.row}>
            <Text variant="titleLarge" style={{ flex: 1, fontWeight: "700" }}>
              {title}
            </Text>
            <IconButton
              accessibilityLabel="Đóng"
              icon={(p) => <X {...p} />}
              onPress={onClose}
            />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 24, gap: 14 }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Confirm({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
  confirmLabel = "Xác nhận",
}: {
  visible: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  return (
    <Sheet visible={visible} title={title} onClose={onCancel} variant="dialog">
      <Text>{message}</Text>
      <View style={[styles.row, { justifyContent: "flex-end" }]}>
        <Button onPress={onCancel}>Hủy</Button>
        <Button mode="contained" onPress={onConfirm}>
          {confirmLabel}
        </Button>
      </View>
    </Sheet>
  );
}
export const styles = StyleSheet.create({
  page: {
    padding: 18,
    paddingBottom: 30,
    gap: 12,
    maxWidth: 660,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 6,
  },
  brand: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  panel: { padding: 16, borderWidth: 1, borderRadius: 20, gap: 12 },
  section: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 7,
    marginBottom: 0,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  footer: { textAlign: "center", fontSize: 11, color: "#7C8BA5", marginTop: 8 },
  overlay: {
    flex: 1,
    backgroundColor: "#02061788",
    justifyContent: "flex-end",
  },
  sheet: {
    padding: 20,
    paddingBottom: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    maxWidth: 660,
    width: "100%",
    alignSelf: "center",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: "#DCE4F1",
    alignSelf: "center",
    marginBottom: 8,
  },
});
