import { create } from "zustand";
import { Category, Production } from "../types";
import { dateKey } from "../utils/format";
import { positiveInteger } from "../utils/validation";
import * as Crypto from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSettingsStore } from "./settingsStore";
export interface DailyKpiData {
  date: string;
  plannedWorkingHours: number;
  evenEntries: Production["even"];
  mixOddEntries: Production["mixOdd"];
  mixEvenEntries: Production["mixEven"];
  updatedAt: string;
  schemaVersion: number;
}
export const DAILY_KPI_KEY = "my-kpi-daily-v1";
let queue: Promise<void> = Promise.resolve();
let hydrating: Promise<void> | null = null;
let revision = 0;
export const flushKpiWrites = () => queue;
function persistDaily() {
  const s = useKpiStore.getState();
  const rev = ++revision;
  const data: DailyKpiData = {
    date: s.sessionDate,
    plannedWorkingHours: s.plannedHours,
    evenEntries: s.even,
    mixOddEntries: s.mixOdd,
    mixEvenEntries: s.mixEven,
    updatedAt: new Date().toISOString(),
    schemaVersion: 1,
  };
  const json = JSON.stringify(data);
  queue = queue.then(async () => {
    try {
      await AsyncStorage.setItem(DAILY_KPI_KEY, json);
      if (rev === revision) useKpiStore.setState({ storageError: "" });
    } catch {
      useKpiStore.setState({
        storageError:
          "Không lưu được sản lượng. Giữ ứng dụng mở và bấm Thử lưu lại.",
      });
    }
  });
}
function validDaily(d: DailyKpiData): boolean {
  if (
    !d ||
    d.schemaVersion !== 1 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d.date) ||
    !Number.isFinite(d.plannedWorkingHours) ||
    d.plannedWorkingHours <= 0 ||
    d.plannedWorkingHours > 24 ||
    !Number.isFinite(Date.parse(d.updatedAt))
  )
    return false;
  const lists = [d.evenEntries, d.mixOddEntries, d.mixEvenEntries];
  if (!lists.every(Array.isArray)) return false;
  const all = lists.flat();
  return (
    all.every((e) => e && typeof e.id === "string" && e.id.length > 0) &&
    new Set(all.map((e) => e.id)).size === all.length &&
    d.evenEntries.every((e) => positiveInteger(e.boxes)) &&
    d.mixOddEntries.every((e) => positiveInteger(e.units)) &&
    d.mixEvenEntries.every(
      (e) =>
        positiveInteger(e.boxes) &&
        positiveInteger(e.pcb) &&
        Number.isSafeInteger(e.boxes * e.pcb),
    )
  );
}
interface KpiState extends Production {
  ready: boolean;
  storageError: string;
  hydrate: () => Promise<void>;
  ensureDay: () => boolean;
  retrySave: () => void;
  sessionDate: string;
  plannedHours: number;
  hoursInitialized: boolean;
  save: (
    category: Category,
    values: { boxes?: number; units?: number; pcb?: number },
    id?: string,
  ) => void;
  remove: (category: Category, id: string) => void;
  reset: (day: string, hours: number) => void;
  setHours: (hours: number) => void;
}
// One dated snapshot, serialized writes; no daily history or server synchronization.
export const useKpiStore = create<KpiState>((set, get) => ({
  ready: false,
  storageError: "",
  retrySave: persistDaily,
  hydrate: () => {
    if (hydrating) return hydrating;
    set({ ready: false, storageError: "" });
    hydrating = (async () => {
      await queue;
      let raw: string | null;
      try {
        raw = await AsyncStorage.getItem(DAILY_KPI_KEY);
      } catch {
        set({
          storageError: "Không đọc được sản lượng đã lưu. Bấm Thử tải lại.",
          ready: false,
        });
        return;
      }
      let data: DailyKpiData | null = null;
      let corrupt = false;
      if (raw) {
        try {
          data = JSON.parse(raw);
          if (!validDaily(data!)) {
            data = null;
            corrupt = true;
          }
        } catch {
          corrupt = true;
        }
      }
      const today = dateKey();
      if (data?.date === today)
        set({
          sessionDate: today,
          plannedHours: data.plannedWorkingHours,
          even: data.evenEntries,
          mixOdd: data.mixOddEntries,
          mixEven: data.mixEvenEntries,
          hoursInitialized: true,
          ready: true,
        });
      else {
        get().reset(today, useSettingsStore.getState().settings.defaultHours);
        await queue;
      }
      if (corrupt)
        set({
          storageError:
            "Dữ liệu sản lượng đã lưu bị lỗi. Đã khởi tạo lại ngày hiện tại; hãy kiểm tra sản lượng.",
        });
    })().finally(() => {
      hydrating = null;
    });
    return hydrating;
  },
  ensureDay: () => {
    if (!get().ready) return false;
    if (get().sessionDate === dateKey()) return false;
    get().reset(dateKey(), useSettingsStore.getState().settings.defaultHours);
    return true;
  },
  even: [],
  mixOdd: [],
  mixEven: [],
  sessionDate: dateKey(),
  plannedHours: 8,
  hoursInitialized: false,
  save: (category, v, id) => {
    if (!get().ready)
      throw new Error("Đang khôi phục sản lượng. Vui lòng thử lại.");
    const changed = get().ensureDay();
    if (changed && id)
      throw new Error("Đã sang ngày mới. Bản ghi ngày cũ đã được xóa.");
    if (id && !get()[category].some((e) => e.id === id))
      throw new Error("Bản ghi không còn tồn tại trong ngày hiện tại.");
    if (
      (category === "mixOdd" && !positiveInteger(v.units ?? NaN)) ||
      (category !== "mixOdd" && !positiveInteger(v.boxes ?? NaN)) ||
      (category === "mixEven" &&
        (!positiveInteger(v.pcb ?? NaN) ||
          !Number.isSafeInteger((v.pcb ?? 0) * (v.boxes ?? 0))))
    )
      throw new Error(
        "Sản lượng phải là số nguyên dương trong giới hạn an toàn.",
      );
    const entry = { ...v, id: id ?? Crypto.randomUUID() };
    set(
      (s) =>
        ({
          [category]: id
            ? s[category].map((e) => (e.id === id ? entry : e))
            : [...s[category], entry],
        }) as Partial<KpiState>,
    );
    persistDaily();
  },
  remove: (category, id) => {
    if (!get().ready || get().ensureDay()) return;
    set(
      (s) =>
        ({
          [category]: s[category].filter((e) => e.id !== id),
        }) as Partial<KpiState>,
    );
    persistDaily();
  },
  reset: (_day, hours) => {
    set({
      even: [],
      mixOdd: [],
      mixEven: [],
      sessionDate: dateKey(),
      plannedHours: hours,
      hoursInitialized: true,
      ready: true,
    });
    persistDaily();
  },
  setHours: (plannedHours) => {
    if (!get().ready) return;
    if (get().ensureDay()) return;
    if (
      !Number.isFinite(plannedHours) ||
      plannedHours <= 0 ||
      plannedHours > 24
    )
      return;
    set({ plannedHours, hoursInitialized: true });
    persistDaily();
  },
}));
