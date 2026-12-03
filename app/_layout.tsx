import React, { useEffect, useState } from "react";
import { AppState, useColorScheme, View } from "react-native";
import { Stack } from "expo-router";
import { ActivityIndicator, PaperProvider, Text } from "react-native-paper";
import { StatusBar } from "expo-status-bar";
import NetInfo from "@react-native-community/netinfo";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSettingsStore } from "../src/stores/settingsStore";
import { useKpiStore } from "../src/stores/kpiStore";
import { useAttendanceStore } from "../src/stores/attendanceStore";
import { lightTheme, darkTheme } from "../src/theme";
import { Confirm, NotificationProvider } from "../src/components/common";
import { dateKey } from "../src/utils/format";
export default function RootLayout() {
  const system = useColorScheme();
  const { settings, ready, error, hydrate, token } = useSettingsStore();
  const [newDay, setNewDay] = useState("");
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
    if (ready && !useKpiStore.getState().hoursInitialized)
      useKpiStore.getState().setHours(settings.defaultHours);
  }, [ready, settings.defaultHours]);
  useEffect(() => {
    if (!ready) return;
    useAttendanceStore.getState().clear();
    if (settings.apiUrl && token) void useAttendanceStore.getState().refresh();
  }, [ready, settings.apiUrl, token]);
  useEffect(() => {
    const check = () => {
      const today = dateKey();
      if (today !== useKpiStore.getState().sessionDate) setNewDay(today);
    };
    const timer = setInterval(check, 15000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        check();
        if (useSettingsStore.getState().token)
          void useAttendanceStore.getState().refresh();
      }
    });
    check();
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <NotificationProvider>
          <StatusBar style={theme.dark ? "light" : "dark"} />
          {!ready ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <ActivityIndicator />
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
                <Stack screenOptions={{ headerShown: false }} />
              </View>
              <Confirm
                visible={!!newDay}
                title="Đã sang ngày mới"
                message="Đặt lại sản lượng và giờ dự tính để bắt đầu ngày mới? Nếu chọn Hủy, số liệu vẫn thuộc phiên ngày cũ; ứng dụng sẽ nhắc lại."
                onCancel={() => setNewDay("")}
                onConfirm={() => {
                  useKpiStore.getState().reset(newDay, settings.defaultHours);
                  setNewDay("");
                  if (token) void useAttendanceStore.getState().refresh();
                }}
              />
            </>
          )}
        </NotificationProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
