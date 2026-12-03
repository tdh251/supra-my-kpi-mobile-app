import {
  MotionIconButton as IconButton,
  AnimatedNumber,
  AnimatedProgressRing,
  AnimatedPressable,
  AnimatedSuccessCheck,
} from "../../src/motion/components";
import { useFocusEffect } from "expo-router";
import React, { useState, useCallback } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import {
  Box,
  Layers,
  Blocks,
  ChartNoAxesCombined,
  RotateCcw,
  Plus,
  Minus,
  ChevronRight,
  Clock3,
} from "lucide-react-native";

import { MOTION } from "../../src/motion/tokens";
import { Category } from "../../src/types";
import { CATEGORY } from "../../src/constants/kpi";
import { useKpiStore } from "../../src/stores/kpiStore";
import { useSettingsStore } from "../../src/stores/settingsStore";
import { useKpi } from "../../src/hooks/useKpi";
import {
  Confirm,
  Header,
  Page,
  Panel,
  Section,
  styles,
  useNotify,
} from "../../src/components/common";
import { ProductionSheet } from "../../src/components/ProductionSheet";
import { dateKey, displayDate, number } from "../../src/utils/format";
import { parseDecimal, positive } from "../../src/utils/validation";
import { targetSuggestion } from "../../src/utils/kpi";
const icons = { even: Box, mixOdd: Layers, mixEven: Blocks };
export default function KpiScreen() {
  const t = useTheme();
  const compact = useWindowDimensions().width < 360;
  const store = useKpiStore();
  useFocusEffect(
    useCallback(() => {
      useKpiStore.getState().ensureDay();
    }, []),
  );
  const { settings } = useSettingsStore();
  const [hours, setHours] = useState<string | null>(null);
  const parsedHours = hours === null ? undefined : parseDecimal(hours);
  const k = useKpi(
    parsedHours === undefined || (positive(parsedHours) && parsedHours <= 24)
      ? parsedHours
      : NaN,
  );
  const notify = useNotify();
  const [sheet, setSheet] = useState<{
    category: Category;
    quick: boolean;
  } | null>(null);
  const [reset, setReset] = useState(false);
  const setWorkHours = (value: number) => {
    if (!positive(value) || value > 24) {
      notify("Số giờ phải lớn hơn 0 và không quá 24.");
      setHours(null);
      return;
    }
    store.setHours(value);
    setHours(null);
  };
  const totals = {
    even: k.totalEvenBoxes,
    mixOdd: k.netMixOddUnits,
    mixEven: k.totalMixEvenBoxes,
  };
  const colors = {
    even: t.dark ? "#93B4FF" : CATEGORY.even.color,
    mixOdd: t.dark ? "#4ADE80" : CATEGORY.mixOdd.color,
    mixEven: t.dark ? "#C4A5FF" : CATEGORY.mixEven.color,
  };
  return (
    <Page>
      <Header
        title="My KPI"
        subtitle={displayDate(store.sessionDate)}
        icon={ChartNoAxesCombined}
        action={
          <IconButton
            accessibilityLabel="Đặt lại sản lượng"
            icon={(p) => <RotateCcw {...p} />}
            onPress={() => setReset(true)}
          />
        }
      />
      {store.sessionDate !== dateKey() && (
        <Text style={{ color: t.colors.error }}>
          Đang xem phiên ngày cũ. Đặt lại để bắt đầu hôm nay.
        </Text>
      )}
      <View style={local.hero}>
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <View style={{ flex: 1 }}>
            <Text style={local.eyebrow}>
              KPI {k.useActual ? "THỰC TẾ" : "DỰ KIẾN"}
            </Text>
            {k.kpi === null ? (
              <Text testID="kpi-value" style={local.value}>
                —
              </Text>
            ) : (
              <AnimatedNumber
                testID="kpi-value"
                value={k.kpi}
                digits={2}
                suffix="%"
                duration={MOTION.counter}
                style={local.value}
              />
            )}
            <Text style={local.muted}>
              {k.kpi === null
                ? "Kiểm tra lại dữ liệu sản lượng"
                : k.kpi >= 100
                  ? "Đã đạt mục tiêu hôm nay"
                  : `Còn ${number(100 - k.kpi, 2)}% để đạt mục tiêu`}
            </Text>
          </View>
          <AnimatedProgressRing value={k.kpi} />
        </View>
        <View style={local.divider} />
        <View style={[styles.row, { gap: 6 }]}>
          <Clock3 color="white" size={18} />
          <Text
            numberOfLines={1}
            style={{ color: "white", flex: 1, fontSize: 12 }}
          >
            Giờ dự tính
          </Text>
          <IconButton
            accessibilityLabel="Giảm 0,5 giờ"
            style={{ margin: 0, width: 40, height: 44 }}
            hitSlop={4}
            icon={(p) => <Minus {...p} />}
            iconColor="white"
            size={18}
            onPress={() =>
              setWorkHours(Math.round((store.plannedHours - 0.5) * 100) / 100)
            }
            disabled={store.plannedHours <= 0.5}
          />
          <TextInput
            accessibilityLabel="Số giờ dự tính"
            value={hours ?? String(store.plannedHours).replace(".", ",")}
            onChangeText={(v) => {
              setHours(v);
              const n = parseDecimal(v);
              if (positive(n) && n <= 24) store.setHours(n);
            }}
            keyboardType="decimal-pad"
            onBlur={() => {
              if (hours !== null) setWorkHours(parseDecimal(hours));
            }}
            onSubmitEditing={() =>
              setWorkHours(parseDecimal(hours ?? String(store.plannedHours)))
            }
            dense
            textColor="white"
            underlineColor="#7A93C4"
            activeUnderlineColor="white"
            style={{
              width: 48,
              backgroundColor: "transparent",
              textAlign: "center",
            }}
          />
          <IconButton
            accessibilityLabel="Tăng 0,5 giờ"
            style={{ margin: 0, width: 40, height: 44 }}
            hitSlop={4}
            icon={(p) => <Plus {...p} />}
            iconColor="white"
            size={18}
            onPress={() => setWorkHours(Math.min(24, store.plannedHours + 0.5))}
          />
        </View>
        <Text style={local.muted}>
          {k.useActual
            ? `Đang tính theo ${number(k.hours, 2)} giờ thực tế`
            : `Đang tính theo ${positive(k.hours) ? number(k.hours, 2) : "—"} giờ dự tính`}
          {k.actual !== null && !k.useActual
            ? ` · Thực tế ${number(k.actual, 2)} giờ`
            : ""}
        </Text>
      </View>
      {!k.valid && (
        <Panel style={{ borderColor: t.colors.error }}>
          <Text style={{ color: t.colors.error }} accessibilityRole="alert">
            {k.netMixOddUnits < 0
              ? `Khấu trừ vượt tổng Mix Lẻ ${number(-k.netMixOddUnits)} Units. Hãy bổ sung Mix Lẻ hoặc sửa Mix Chẵn.`
              : "Số giờ, định mức hoặc sản lượng không hợp lệ."}
          </Text>
          <Text>KPI và gợi ý tạm ẩn cho đến khi dữ liệu hợp lệ.</Text>
        </Panel>
      )}
      <Section
        title="Sản lượng hôm nay"
        aside={
          k.totalStandardHours === null
            ? undefined
            : `${number(k.totalStandardHours, 2)} giờ định mức`
        }
      />
      {(Object.keys(CATEGORY) as Category[]).map((category) => {
        const info = CATEGORY[category];
        const Icon = icons[category];
        return (
          <View
            key={category}
            style={[
              local.production,
              {
                backgroundColor: t.colors.surface,
                borderColor: t.colors.outline,
              },
            ]}
          >
            <AnimatedPressable
              containerStyle={{ flex: 1 }}
              android_ripple={{ color: t.colors.primary + "22" }}
              accessibilityRole="button"
              accessibilityLabel={`Chi tiết ${info.name}`}
              onPress={() => setSheet({ category, quick: false })}
              style={{ flex: 1, borderRadius: 18 }}
            >
              <View style={[styles.row, { padding: 13, paddingRight: 0 }]}>
                <View
                  style={[
                    local.tile,
                    { backgroundColor: `${colors[category]}19` },
                  ]}
                >
                  <Icon size={23} color={colors[category]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700" }}>{info.name}</Text>
                  <Text
                    style={{ color: t.colors.onSurfaceVariant, fontSize: 11 }}
                  >
                    {store[category].length} lần thêm ·{" "}
                    {k.contributions
                      ? `${number(k.contributions[category], 2)}%`
                      : "—"}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <AnimatedNumber
                    value={totals[category]}
                    style={{
                      color: colors[category],
                      fontWeight: "700",
                      fontSize: Math.min(
                        compact ? 20 : 24,
                        (compact ? 60 : 96) /
                          (number(totals[category]).length * 0.62),
                      ),
                      width: compact ? 60 : 96,
                      height: 32,
                      textAlign: "right",
                    }}
                  />
                  <Text
                    style={{ fontSize: 11, color: t.colors.onSurfaceVariant }}
                  >
                    {info.unit}
                  </Text>
                </View>
                <ChevronRight size={14} color={t.colors.onSurfaceVariant} />
              </View>
            </AnimatedPressable>
            <IconButton
              accessibilityLabel={`Thêm ${info.name}`}
              mode="contained"
              containerColor={`${colors[category]}19`}
              iconColor={colors[category]}
              icon={(p) => <Plus {...p} />}
              onPress={() => setSheet({ category, quick: true })}
            />
          </View>
        );
      })}
      <Section title="Mục tiêu KPI" aside="Cần làm thêm" />
      <Panel style={{ padding: 12 }}>
        <View style={styles.row}>
          {["KPI / Còn thiếu", "Chẵn", "Lẻ · Units", "Mix Chẵn"].map(
            (label, i) => (
              <Text
                key={label}
                style={{
                  flex: i ? 1 : 1.2,
                  textAlign: i ? "right" : "left",
                  fontSize: 10,
                  color: t.colors.onSurfaceVariant,
                }}
              >
                {label}
              </Text>
            ),
          )}
        </View>
        {settings.targets.map((target) => {
          const s = targetSuggestion(
            target,
            k.hours,
            k.totalStandardHours,
            settings.rates,
          );
          return (
            <View
              key={target}
              style={[
                styles.row,
                {
                  borderTopWidth: 1,
                  borderTopColor: t.colors.outline,
                  paddingTop: 10,
                  paddingBottom: 2,
                },
              ]}
            >
              <View style={{ flex: 1.2 }}>
                <Text style={{ fontWeight: "600" }}>
                  {number(target, Number.isInteger(target) ? 0 : 1)}%
                </Text>
                <Text
                  style={{ fontSize: 10, color: t.colors.onSurfaceVariant }}
                >
                  {s
                    ? s.reached
                      ? "Đã đạt"
                      : `Thiếu ${number(s.remainingPercent, 2)}%`
                    : "—"}
                </Text>
              </View>
              {(["even", "mixOdd", "mixEven"] as Category[]).map((c) => (
                <View key={c} style={{ flex: 1, height: 20 }}>
                  <View style={{ position: "absolute", right: 0, top: 0 }}>
                    <AnimatedSuccessCheck
                      reached={s?.reached ?? false}
                      baselineKey={`${store.sessionDate}/${k.useActual ? "actual" : "planned"}`}
                      color={colors[c]}
                      haptic={c === "even"}
                    />
                  </View>
                  {s ? (
                    !s.reached && (
                      <AnimatedNumber
                        viewportOnly
                        value={s[c]}
                        prefix="+"
                        suffix=""
                        style={{
                          textAlign: "right",
                          color: colors[c],
                          fontWeight: "600",
                          fontSize: 12,
                        }}
                      />
                    )
                  ) : (
                    <Text style={{ textAlign: "right" }}>—</Text>
                  )}
                </View>
              ))}
            </View>
          );
        })}
        {settings.targets.length === 0 && <Text>Thêm mốc trong Cài đặt.</Text>}
      </Panel>
      <Text
        style={{
          fontSize: 11,
          lineHeight: 17,
          color: t.colors.onSurfaceVariant,
        }}
      >
        Ba cột là ba phương án độc lập. Mix Chẵn là sản lượng mới: cộng Units
        gốc vào Mix Lẻ trước khi khấu trừ PCB × số thùng. Chuyển Units đã có
        sang Mix Chẵn sẽ cho mức tăng KPI khác.
      </Text>
      {sheet && (
        <ProductionSheet
          key={`${sheet.category}-${sheet.quick}`}
          {...sheet}
          onClose={() => setSheet(null)}
        />
      )}
      <Confirm
        visible={reset}
        title="Đặt lại sản lượng"
        message="Bạn có chắc chắn muốn đặt lại toàn bộ sản lượng hôm nay không?"
        confirmLabel="Đặt lại"
        onCancel={() => setReset(false)}
        onConfirm={() => {
          store.reset(dateKey(), settings.defaultHours);
          setReset(false);
          notify("Đã đặt lại sản lượng.");
        }}
      />
    </Page>
  );
}
const local = StyleSheet.create({
  hero: { backgroundColor: "#182F68", borderRadius: 24, padding: 18, gap: 8 },
  eyebrow: {
    color: "#C7D9FF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  value: {
    color: "#FFFFFF",
    fontSize: 40,
    fontWeight: "800",
    marginVertical: 4,
  },
  muted: { color: "#C7D9FF", fontSize: 11, lineHeight: 17 },
  divider: { height: 1, backgroundColor: "#FFFFFF25", marginTop: 8 },
  ringLabel: {
    position: "absolute",
    inset: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  production: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 18,
  },
  tile: {
    width: 42,
    height: 46,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
});
