import { Settings } from "../types";
export const DEFAULT_KPI_RATES = {
  even: 99,
  mixOdd: 240,
  mixEven: 56.3,
} as const;
export const DEFAULT_WORK_HOURS = 8;
export const DEFAULT_KPI_TARGETS = [80, 100, 110, 130, 150, 180, 210];
export const DEFAULT_SETTINGS: Settings = {
  rates: { ...DEFAULT_KPI_RATES },
  defaultHours: DEFAULT_WORK_HOURS,
  breakMinutes: 60,
  useActualHours: true,
  targets: [...DEFAULT_KPI_TARGETS],
  theme: "system",
  motion: "system",
  apiUrl: "",
};
export const CATEGORY = {
  even: { name: "Chẵn", unit: "thùng", color: "#3B82F6" },
  mixOdd: { name: "Mix Lẻ", unit: "Units", color: "#16A34A" },
  mixEven: { name: "Mix Chẵn", unit: "thùng", color: "#8B5CF6" },
} as const;
