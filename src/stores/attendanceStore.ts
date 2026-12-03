import { create } from "zustand";
import * as Crypto from "expo-crypto";
import { Attendance } from "../types";
import { apiRequest, isAttendance } from "../services/attendanceApi";
import { useSettingsStore } from "./settingsStore";
import { dateKey } from "../utils/format";
interface State {
  today: Attendance | null;
  active: Attendance | null;
  history: Attendance[];
  month: string;
  busy: boolean;
  loaded: boolean;
  error: string;
  verified: boolean;
  refresh: (month?: string) => Promise<void>;
  write: (
    action: "checkIn" | "checkOut" | "updateAttendance",
    payload: Record<string, unknown>,
  ) => Promise<void>;
  clear: () => void;
}
const connection = () => {
  const s = useSettingsStore.getState();
  return { url: s.settings.apiUrl, token: s.token };
};
let generation = 0;
let pending: { key: string; id: string } | null = null;
function normalize(a: unknown): Attendance | null {
  if (a === null) return null;
  if (!isAttendance(a))
    throw new Error(
      "Dữ liệu chấm công không hợp lệ. Kiểm tra dữ liệu trên Sheets.",
    );
  return a;
}
export const useAttendanceStore = create<State>((set, get) => ({
  today: null,
  active: null,
  history: [],
  month: dateKey().slice(0, 7),
  busy: false,
  loaded: false,
  error: "",
  verified: false,
  clear: () => {
    generation++;
    pending = null;
    set({
      today: null,
      active: null,
      history: [],
      busy: false,
      loaded: false,
      verified: false,
      error: "",
    });
  },
  refresh: async (month = get().month) => {
    if (get().busy) return;
    const run = generation;
    set({
      busy: true,
      error: "",
      month,
      ...(month !== get().month ? { history: [], loaded: false } : {}),
    });
    try {
      const c = connection();
      const [current, rows] = await Promise.all([
        apiRequest<{ today: Attendance | null; active: Attendance | null }>(
          c,
          "getTodayAttendance",
        ),
        apiRequest<Attendance[]>(c, "getAttendanceByMonth", { month }),
      ]);
      if (!current || typeof current !== "object")
        throw new Error("Dữ liệu ngày công trả về không hợp lệ.");
      const today = normalize(current.today),
        active = normalize(current.active);
      if (!Array.isArray(rows)) throw new Error("Lịch sử trả về không hợp lệ.");
      const history = rows
        .map((r) => normalize(r))
        .filter((r): r is Attendance => r !== null);
      if (run === generation)
        set({ today, active, history, loaded: true, verified: true });
    } catch (e) {
      if (run === generation)
        set({
          error: e instanceof Error ? e.message : "Không tải được chấm công.",
          verified: false,
        });
    } finally {
      if (run === generation) set({ busy: false });
    }
  },
  write: async (action, payload) => {
    if (get().busy) throw new Error("Đang xử lý chấm công.");
    const run = generation;
    const key = JSON.stringify({ action, payload });
    if (!pending || pending.key !== key)
      pending = { key, id: Crypto.randomUUID() };
    const id = pending.id;
    set({ busy: true, error: "" });
    try {
      const saved = await apiRequest<Attendance>(
        connection(),
        action,
        payload,
        id,
      );
      if (!isAttendance(saved))
        throw new Error(
          "Máy chủ chưa trả bản ghi xác nhận hợp lệ. Hãy tải lại trước khi thao tác tiếp.",
        );
      if (run !== generation) return;
      pending = null;
      set({ busy: false });
      await get().refresh();
      if (get().error)
        throw new Error(
          "Đã lưu trên máy chủ nhưng chưa tải lại được. Hãy tải lại để xác minh.",
        );
    } catch (e) {
      if (run === generation)
        set({
          error: e instanceof Error ? e.message : "Không lưu được chấm công.",
          verified: false,
        });
      throw e;
    } finally {
      if (run === generation) set({ busy: false });
    }
  },
}));
