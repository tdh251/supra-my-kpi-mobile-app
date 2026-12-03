import {
  MotionButton as Button,
  MotionIconButton as IconButton,
} from "../../src/motion/components";
import React, { useState } from "react";
import { View } from "react-native";
import {
  Chip,
  SegmentedButtons,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import {
  Settings as SettingsIcon,
  Trash2,
  Pencil,
  Plus,
} from "lucide-react-native";
import {
  Confirm,
  Header,
  Page,
  Panel,
  Section,
  Sheet,
  styles,
  useNotify,
} from "../../src/components/common";
import {
  CATEGORY,
  DEFAULT_KPI_RATES,
  DEFAULT_KPI_TARGETS,
  DEFAULT_SETTINGS,
} from "../../src/constants/kpi";
import { useSettingsStore } from "../../src/stores/settingsStore";
import { useAttendanceStore } from "../../src/stores/attendanceStore";
import { Category, ThemeMode } from "../../src/types";
import { number } from "../../src/utils/format";
import {
  parseDecimal,
  positive,
  validApiUrl,
  validBreak,
} from "../../src/utils/validation";
import { apiRequest } from "../../src/services/attendanceApi";
export default function SettingsScreen() {
  const { settings, token, save, connect } = useSettingsStore();
  const notify = useNotify();
  const t = useTheme();
  const [rateDraft, setRateDraft] = useState<{
    even: string;
    mixOdd: string;
    mixEven: string;
  } | null>(null);
  const rates = rateDraft ?? {
    even: String(settings.rates.even).replace(".", ","),
    mixOdd: String(settings.rates.mixOdd).replace(".", ","),
    mixEven: String(settings.rates.mixEven).replace(".", ","),
  };
  const setRates = (fn: (s: typeof rates) => typeof rates) =>
    setRateDraft(fn(rates));
  const [hourDraft, setHours] = useState<string | null>(null);
  const [restDraft, setRest] = useState<string | null>(null);
  const hours = hourDraft ?? String(settings.defaultHours).replace(".", ",");
  const rest = restDraft ?? String(settings.breakMinutes);
  const [urlDraft, setUrl] = useState<string | null>(null);
  const [secretDraft, setSecret] = useState<string | null>(null);
  const url = urlDraft ?? settings.apiUrl,
    secret = secretDraft ?? token;
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [targetSheet, setTargetSheet] = useState(false);
  const [targetValue, setTargetValue] = useState("");
  const [targetError, setTargetError] = useState("");
  const [editingTarget, setEditingTarget] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<
    "rates" | "targets" | "all" | "disconnect" | null
  >(null);
  const run = async (fn: () => Promise<void>, message: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      notify(message);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Không lưu được cài đặt.");
    } finally {
      setBusy(false);
    }
  };
  const saveRates = () =>
    void run(async () => {
      const parsed = {
        even: parseDecimal(rates.even),
        mixOdd: parseDecimal(rates.mixOdd),
        mixEven: parseDecimal(rates.mixEven),
      };
      if (!Object.values(parsed).every(positive))
        throw new Error("Định mức phải là số lớn hơn 0.");
      await save({ ...settings, rates: parsed });
      setRateDraft(null);
    }, "Đã lưu định mức. KPI đã cập nhật.");
  const saveWork = () =>
    void run(async () => {
      const defaultHours = parseDecimal(hours),
        breakMinutes = parseDecimal(rest);
      if (
        !positive(defaultHours) ||
        defaultHours > 24 ||
        !validBreak(breakMinutes)
      )
        throw new Error(
          "Giờ dự tính: trên 0 đến 24. Nghỉ: số nguyên từ 0 đến 1.440 phút.",
        );
      await save({ ...settings, defaultHours, breakMinutes });
      setHours(null);
      setRest(null);
    }, "Đã lưu giờ mặc định. Giờ dự tính của phiên hiện tại giữ nguyên.");
  const checkConnection = () =>
    void run(async () => {
      if (!validApiUrl(url.trim()) || !secret.trim())
        throw new Error("Nhập URL HTTPS Apps Script /exec và API Token.");
      const ping = await apiRequest<{ version: string }>(
        { url: url.trim(), token: secret.trim() },
        "ping",
      );
      if (!ping || ping.version !== "1.0")
        throw new Error("Phiên bản API chưa tương thích.");
      setStatus("Kết nối thành công");
    }, "Kết nối Google Sheets thành công.");
  const saveTarget = async () => {
    if (busy) return;
    setBusy(true);
    setTargetError("");
    try {
      const value = parseDecimal(targetValue);
      if (!positive(value) || value > 10000)
        throw new Error("Mốc KPI phải lớn hơn 0 và không quá 10.000%.");
      const targets = settings.targets.filter((n) => n !== editingTarget);
      targets.push(value);
      const unique = [...new Set(targets)].sort((a, b) => a - b);
      if (unique.length > 30) throw new Error("Tối đa 30 mốc KPI.");
      await save({ ...settings, targets: unique });
      setTargetValue("");
      setEditingTarget(null);
      notify("Đã lưu mốc KPI.");
    } catch (e) {
      setTargetError(
        e instanceof Error ? e.message : "Không lưu được mốc KPI.",
      );
    } finally {
      setBusy(false);
    }
  };
  const restore = () => {
    const kind = confirm;
    setConfirm(null);
    setRateDraft(null);
    setHours(null);
    setRest(null);
    setUrl(null);
    setSecret(null);
    setStatus("");
    void run(
      async () => {
        if (kind === "rates")
          await save({ ...settings, rates: { ...DEFAULT_KPI_RATES } });
        if (kind === "targets")
          await save({ ...settings, targets: [...DEFAULT_KPI_TARGETS] });
        if (kind === "all")
          await save({
            ...DEFAULT_SETTINGS,
            rates: { ...DEFAULT_SETTINGS.rates },
            targets: [...DEFAULT_KPI_TARGETS],
            apiUrl: settings.apiUrl,
          });
        if (kind === "disconnect") {
          await connect("", "");
          useAttendanceStore.getState().clear();
        }
      },
      kind === "disconnect" ? "Đã ngắt kết nối." : "Đã khôi phục mặc định.",
    );
  };
  return (
    <Page>
      <Header title="Cài đặt" subtitle="Tùy chỉnh My KPI" icon={SettingsIcon} />
      <Section title="Định mức sản lượng" aside="Mỗi giờ" />
      <Panel>
        {(Object.keys(CATEGORY) as Category[]).map((c) => (
          <TextInput
            key={c}
            mode="outlined"
            label={`${CATEGORY[c].name} · ${CATEGORY[c].unit}/giờ`}
            accessibilityLabel={`Định mức ${CATEGORY[c].name}`}
            value={rates[c]}
            keyboardType="decimal-pad"
            onChangeText={(v) => setRates((s) => ({ ...s, [c]: v }))}
          />
        ))}
        <Button mode="contained" disabled={busy} onPress={saveRates}>
          Lưu định mức
        </Button>
        <Button disabled={busy} onPress={() => setConfirm("rates")}>
          Khôi phục định mức mặc định
        </Button>
      </Panel>
      <Section title="Giờ làm việc" />
      <Panel>
        <TextInput
          mode="outlined"
          label="Giờ dự tính mặc định"
          value={hours}
          keyboardType="decimal-pad"
          onChangeText={setHours}
        />
        <TextInput
          mode="outlined"
          label="Thời gian nghỉ mặc định (phút)"
          value={rest}
          keyboardType="number-pad"
          onChangeText={setRest}
        />
        <View style={styles.row}>
          <Text style={{ flex: 1 }}>Dùng giờ chấm công thực tế</Text>
          <Switch
            accessibilityLabel="Dùng giờ chấm công thực tế"
            value={settings.useActualHours}
            disabled={busy}
            onValueChange={(v) =>
              void run(
                () => save({ ...settings, useActualHours: v }),
                "Đã cập nhật cách tính giờ.",
              )
            }
          />
        </View>
        <Text style={{ fontSize: 11, color: t.colors.onSurfaceVariant }}>
          Giờ mặc định áp dụng khi bắt đầu phiên mới. Có thể chỉnh riêng giờ hôm
          nay trên tab KPI.
        </Text>
        <Button mode="contained" disabled={busy} onPress={saveWork}>
          Lưu giờ mặc định
        </Button>
      </Panel>
      <Section title="Tùy chọn ứng dụng" />
      <Panel>
        <Button mode="outlined" onPress={() => setTargetSheet(true)}>
          Mục tiêu KPI · {settings.targets.length} mốc
        </Button>
        <Text variant="titleSmall">Giao diện</Text>
        <SegmentedButtons
          value={settings.theme}
          onValueChange={(v) =>
            void run(
              () => save({ ...settings, theme: v as ThemeMode }),
              "Đã đổi giao diện.",
            )
          }
          buttons={[
            { value: "system", label: "Hệ thống", disabled: busy },
            { value: "light", label: "Sáng", disabled: busy },
            { value: "dark", label: "Tối", disabled: busy },
          ]}
        />
      </Panel>
      <Section title="Hiệu ứng chuyển động" />
      <Panel>
        <SegmentedButtons
          value={settings.motion ?? "system"}
          onValueChange={(v) =>
            void run(
              () =>
                save({
                  ...settings,
                  motion: v as "system" | "full" | "reduced",
                }),
              "Đã cập nhật hiệu ứng chuyển động.",
            )
          }
          buttons={[
            {
              value: "system",
              label: "Hệ thống",
              accessibilityLabel: "Chuyển động theo hệ thống",
              disabled: busy,
            },
            { value: "full", label: "Đầy đủ", disabled: busy },
            {
              value: "reduced",
              label: "Giảm",
              accessibilityLabel: "Giảm chuyển động",
              disabled: busy,
            },
          ]}
        />
        <Text style={{ fontSize: 11, color: t.colors.onSurfaceVariant }}>
          Luôn tôn trọng cài đặt giảm chuyển động của thiết bị.
        </Text>
      </Panel>
      <Section title="Kết nối Google Sheets" />
      <Panel>
        <Chip compact>
          {settings.apiUrl && token ? "Đã lưu kết nối" : "Chưa kết nối"}
        </Chip>
        <TextInput
          mode="outlined"
          label="Apps Script Web App URL"
          accessibilityLabel="Apps Script Web App URL"
          value={url}
          onChangeText={(v) => {
            setUrl(v);
            setStatus("");
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <TextInput
          mode="outlined"
          label="API Token"
          accessibilityLabel="API Token"
          value={secret}
          onChangeText={(v) => {
            setSecret(v);
            setStatus("");
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!!status && <Text style={{ color: t.colors.primary }}>{status}</Text>}
        <Button
          mode="outlined"
          loading={busy}
          disabled={busy}
          onPress={checkConnection}
        >
          Kiểm tra kết nối
        </Button>
        <Button
          mode="contained"
          disabled={busy}
          onPress={() =>
            void run(async () => {
              if (!validApiUrl(url.trim()) || !secret.trim())
                throw new Error(
                  "URL phải là HTTPS Apps Script /exec và token không để trống.",
                );
              await connect(url.trim(), secret.trim());
              setUrl(null);
              setSecret(null);
            }, "Đã lưu kết nối an toàn.")
          }
        >
          Lưu kết nối
        </Button>
        <Button
          textColor={t.colors.error}
          disabled={busy || !settings.apiUrl}
          onPress={() => setConfirm("disconnect")}
        >
          Ngắt kết nối
        </Button>
        <Text style={{ fontSize: 11, color: t.colors.onSurfaceVariant }}>
          Token được lưu bằng Android Keystore. Xem docs/GOOGLE_SHEETS_SETUP.md
          để triển khai API tương thích Web App V12.12.
        </Text>
      </Panel>
      <Section title="Thông tin ứng dụng" />
      <Panel>
        <Text variant="titleMedium">My KPI · 1.1.0</Text>
        <Text>My KPI · By ChatGPT</Text>
        <Button disabled={busy} onPress={() => setConfirm("all")}>
          Khôi phục cài đặt mặc định
        </Button>
      </Panel>
      <Sheet
        visible={targetSheet}
        title="Mục tiêu KPI"
        onClose={() => setTargetSheet(false)}
      >
        {settings.targets.map((v) => (
          <View key={v} style={styles.row}>
            <Text style={{ flex: 1 }}>
              {number(v, Number.isInteger(v) ? 0 : 1)}%
            </Text>
            <IconButton
              accessibilityLabel={`Sửa mốc ${v}`}
              icon={(p) => <Pencil {...p} />}
              onPress={() => {
                setEditingTarget(v);
                setTargetError("");
                setTargetValue(String(v));
              }}
            />
            <IconButton
              accessibilityLabel={`Xóa mốc ${v}`}
              disabled={busy}
              icon={(p) => <Trash2 {...p} />}
              iconColor={t.colors.error}
              onPress={() =>
                void run(
                  () =>
                    save({
                      ...settings,
                      targets: settings.targets.filter((n) => n !== v),
                    }),
                  "Đã xóa mốc KPI.",
                )
              }
            />
          </View>
        ))}
        <TextInput
          mode="outlined"
          label={
            editingTarget === null ? "Thêm mốc KPI (%)" : "Sửa mốc KPI (%)"
          }
          accessibilityLabel="Mốc KPI (%)"
          value={targetValue}
          keyboardType="decimal-pad"
          onChangeText={setTargetValue}
        />
        {!!targetError && (
          <Text accessibilityRole="alert" style={{ color: t.colors.error }}>
            {targetError}
          </Text>
        )}
        <Button
          mode="contained"
          disabled={busy}
          icon={(p) => <Plus {...p} />}
          onPress={saveTarget}
        >
          Lưu mốc
        </Button>
        {editingTarget !== null && (
          <Button
            onPress={() => {
              setEditingTarget(null);
              setTargetValue("");
            }}
          >
            Hủy chỉnh sửa
          </Button>
        )}
        <Button
          disabled={busy}
          onPress={() => {
            setTargetSheet(false);
            setConfirm("targets");
          }}
        >
          Khôi phục các mốc mặc định
        </Button>
      </Sheet>
      <Confirm
        visible={!!confirm}
        title={
          confirm === "disconnect" ? "Ngắt kết nối?" : "Khôi phục mặc định?"
        }
        message={
          confirm === "disconnect"
            ? "Xóa URL và token trên điện thoại. Dữ liệu trên Google Sheets được giữ nguyên."
            : "Khôi phục nhóm cài đặt đã chọn. Sản lượng, kết nối đã lưu và dữ liệu Google Sheets được giữ nguyên."
        }
        onCancel={() => setConfirm(null)}
        onConfirm={restore}
      />
    </Page>
  );
}
