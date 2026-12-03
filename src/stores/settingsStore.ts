import { create } from "zustand";
import { DEFAULT_SETTINGS } from "../constants/kpi";
import { Settings } from "../types";
import { readSettings, writeSettings } from "../services/storage";
import { readToken, writeToken } from "../services/secureStorage";
interface State {
  settings: Settings;
  token: string;
  ready: boolean;
  error: string;
  hydrate: () => Promise<void>;
  save: (s: Settings) => Promise<void>;
  connect: (url: string, token: string) => Promise<void>;
}
let saving = false;
export const useSettingsStore = create<State>((set, get) => ({
  settings: {
    ...DEFAULT_SETTINGS,
    rates: { ...DEFAULT_SETTINGS.rates },
    targets: [...DEFAULT_SETTINGS.targets],
  },
  token: "",
  ready: false,
  error: "",
  hydrate: async () => {
    try {
      const [settings, token] = await Promise.all([
        readSettings(),
        readToken(),
      ]);
      set({ settings, token, ready: true });
    } catch (e) {
      set({
        ready: true,
        error: e instanceof Error ? e.message : "Không đọc được cấu hình.",
      });
    }
  },
  save: async (settings) => {
    if (saving) throw new Error("Đang lưu cấu hình, vui lòng thử lại.");
    saving = true;
    try {
      await writeSettings(settings);
      set({ settings, error: "" });
    } finally {
      saving = false;
    }
  },
  connect: async (apiUrl, token) => {
    if (saving) throw new Error("Đang lưu cấu hình, vui lòng thử lại.");
    saving = true;
    const oldToken = get().token;
    try {
      await writeToken(token);
      await writeSettings({ ...get().settings, apiUrl });
      set((s) => ({ settings: { ...s.settings, apiUrl }, token, error: "" }));
    } catch (e) {
      await writeToken(oldToken).catch(() => {});
      throw e;
    } finally {
      saving = false;
    }
  },
}));
