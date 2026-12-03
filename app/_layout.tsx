import { useShallow } from "zustand/react/shallow";
import { MotionProvider, useMotionSettings } from "../src/motion/settings";
import React, { useEffect, useState } from "react";
import { AppState, useColorScheme, View } from "react-native";
import { Stack } from "expo-router";
import {
  ActivityIndicator,
  Button,
  PaperProvider,
  Text,
} from "react-native-paper";
import { StatusBar } from "expo-status-bar";
import NetInfo from "@react-native-community/netinfo";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSettingsStore } from "../src/stores/settingsStore";
import { useKpiStore } from "../src/stores/kpiStore";
import { useAttendanceStore } from "../src/stores/attendanceStore";
import { lightTheme, darkTheme } from "../src/theme";
import { NotificationProvider } from "../src/components/common";
import { dateKey } from "../src/utils/format";
export default function RootLayout() {
  return (
    <MotionProvider>
      <AppLayout />
    </MotionProvider>
  );
}
function AppLayout() {
  const { reduced } = useMotionSettings();
  const system = useColorScheme();
  const { settings, ready, error, hydrate, token } = useSettingsStore();
  const kpi = useKpiStore(
    useShallow((s) => ({
      ready: s.ready,
      sessionDate: s.sessionDate,
      storageError: s.storageError,
      hydrate: s.hydrate,
      retrySave: s.retrySave,
    })),
  );
  const [offline, setOffline] = useState(false);
  const theme = (
    settings.theme === "system" ? system === "dark" : settings.theme === "dark"
  )
    ? darkTheme
    : lightTheme;
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  useEffect(
    () =>
      NetInfo.addEventListener((s) =>
        setOffline(s.isConnected === false || s.isInternetReachable === false),
      ),
    [],
  );
  useEffect(() => {
    if (ready) void useKpiStore.getState().hydrate();
  }, [ready]);
  useEffect(() => {
    if (!ready) return;
    useAttendanceStore.getState().clear();
    if (settings.apiUrl && token)
      void useAttendanceStore.getState().refresh(dateKey().slice(0, 7));
  }, [ready, settings.apiUrl, token, kpi.sessionDate]);
  useEffect(() => {
    const check = () => {
      if (useKpiStore.getState().ensureDay()) {
        useAttendanceStore.getState().clear();
        if (useSettingsStore.getState().token)
          void useAttendanceStore.getState().refresh(dateKey().slice(0, 7));
      }
    };
    const timer = setInterval(check, 1000);
    let midnight: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const now = Date.now();
      const offset = 7 * 3600000;
      const next =
        (Math.floor((now + offset) / 86400000) + 1) * 86400000 - offset;
      midnight = setTimeout(
        () => {
          check();
          schedule();
        },
        next - now + 5,
      );
    };
    schedule();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        check();
        if (useSettingsStore.getState().token)
          void useAttendanceStore.getState().refresh(dateKey().slice(0, 7));
      }
    });
    check();
    return () => {
      clearInterval(timer);
      clearTimeout(midnight);
      sub.remove();
    };
  }, []);
  return (
    <SafeAreaProvider>
      <PaperProvider
        theme={{
          ...theme,
          animation: { ...theme.animation, scale: reduced ? 0 : 1 },
        }}
      >
        <NotificationProvider>
          <StatusBar style={theme.dark ? "light" : "dark"} />
          {!ready || !kpi.ready ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <ActivityIndicator />
              {!!kpi.storageError && (
                <>
                  <Text>{kpi.storageError}</Text>
                  <Button onPress={() => void kpi.hydrate()}>
                    Thử tải lại
                  </Button>
                </>
              )}
              <Text style={{ textAlign: "center" }}>Đang tải cấu hình…</Text>
            </View>
          ) : (
            <>
              <View
                style={{ flex: 1, backgroundColor: theme.colors.background }}
              >
                {offline && (
                  <Text
                    style={{
                      backgroundColor: theme.colors.errorContainer,
                      padding: 10,
                      textAlign: "center",
                    }}
                  >
                    Đang offline · Tính KPI vẫn hoạt động
                  </Text>
                )}
                {error && (
                  <Text style={{ padding: 10, color: theme.colors.error }}>
                    {error}
                  </Text>
                )}
                {!!kpi.storageError && (
                  <View>
                    <Text
                      accessibilityRole="alert"
                      style={{ padding: 10, color: theme.colors.error }}
                    >
                      {kpi.storageError}
                    </Text>
                    <Button onPress={kpi.retrySave}>Thử lưu lại</Button>
                  </View>
                )}
                <Stack
                  key={kpi.sessionDate}
                  screenOptions={{ headerShown: false }}
                />
              </View>
            </>
          )}
        </NotificationProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
