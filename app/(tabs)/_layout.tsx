import { AnimatedTabIcon, AnimatedTabLabel } from "../../src/motion/components";
import { useMotionSettings } from "../../src/motion/settings";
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
  const { reduced } = useMotionSettings();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "fade",
        transitionSpec: {
          animation: "timing",
          config: { duration: reduced ? 0 : 200 },
        },
        tabBarLabel: (p) => (
          <AnimatedTabLabel focused={p.focused} label={String(p.children)} />
        ),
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
          tabBarIcon: (p) => (
            <AnimatedTabIcon focused={p.focused} icon={ChartNoAxesCombined} />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: "Chấm công",
          tabBarIcon: (p) => (
            <AnimatedTabIcon focused={p.focused} icon={CalendarCheck} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Cài đặt",
          tabBarIcon: (p) => (
            <AnimatedTabIcon focused={p.focused} icon={Settings} />
          ),
        }}
      />
    </Tabs>
  );
}
