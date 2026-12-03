import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_KPI_TARGETS, DEFAULT_SETTINGS } from "../constants/kpi";
import { Settings } from "../types";
import { positive, validApiUrl, validBreak } from "../utils/validation";
const KEY = "my-kpi-settings-v1";
export function validateSettings(s: Settings): boolean {
  return (
    !!s &&
    !!s.rates &&
    ["even", "mixOdd", "mixEven"].every((k) =>
      positive(s.rates[k as keyof typeof s.rates]),
    ) &&
    positive(s.defaultHours) &&
    s.defaultHours <= 24 &&
    validBreak(s.breakMinutes) &&
    typeof s.useActualHours === "boolean" &&
    ["system", "light", "dark"].includes(s.theme) &&
    (s.motion === undefined ||
      ["system", "full", "reduced"].includes(s.motion)) &&
    Array.isArray(s.targets) &&
    s.targets.length <= 30 &&
    s.targets.every((n) => positive(n) && n <= 10000) &&
    (s.apiUrl === "" || validApiUrl(s.apiUrl))
  );
}
export async function readSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw)
    return {
      ...DEFAULT_SETTINGS,
      rates: { ...DEFAULT_SETTINGS.rates },
      targets: [...DEFAULT_SETTINGS.targets],
    };
  const s: Settings = JSON.parse(raw);
  if (!validateSettings(s))
    throw new Error(
      "Cấu hình đã lưu không hợp lệ. Đang dùng mặc định; bản cũ chưa bị ghi đè.",
    );
  s.motion ??= "system";
  const previousDefaults = [80, 90, 100, 110, 120, 130, 140, 150];
  if (
    s.targets.length === previousDefaults.length &&
    s.targets.every((value, i) => value === previousDefaults[i])
  ) {
    s.targets = [...DEFAULT_KPI_TARGETS];
    await writeSettings(s);
  }
  return s;
}
export async function writeSettings(s: Settings) {
  if (!validateSettings(s)) throw new Error("Cấu hình không hợp lệ.");
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}
