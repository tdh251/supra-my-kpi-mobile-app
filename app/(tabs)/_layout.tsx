import React from "react";
import { Tabs } from "expo-router";
import {
  ChartNoAxesCombined,
  CalendarCheck,
  Settings,
} from "lucide-react-native";
import { useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
export default function TabLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.colors.primary,
        tabBarInactiveTintColor: t.colors.onSurfaceVariant,
        tabBarStyle: {
          height: 62 + Math.max(insets.bottom, 8),
          paddingTop: 5,
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: t.colors.surface,
          borderTopColor: t.colors.outline,
        },
        tabBarLabelStyle: { fontSize: 11 },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "KPI",
          tabBarIcon: (p) => <ChartNoAxesCombined color={p.color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: "Chấm công",
          tabBarIcon: (p) => <CalendarCheck color={p.color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Cài đặt",
          tabBarIcon: (p) => <Settings color={p.color} size={23} />,
        }}
      />
    </Tabs>
  );
}
