import AsyncStorage from "@react-native-async-storage/async-storage";
import { useKpiStore } from "../src/stores/kpiStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { readSettings } from "../src/services/storage";
import { DEFAULT_SETTINGS } from "../src/constants/kpi";
beforeEach(async () => {
  await AsyncStorage.clear();
  useKpiStore.getState().reset("2026-12-03", 8);
});
test("CRUD ba loại chỉ ở RAM, không gọi AsyncStorage", () => {
  const store = useKpiStore.getState();
  jest.mocked(AsyncStorage.setItem).mockClear();
  store.save("even", { boxes: 100 });
  store.save("mixOdd", { units: 2000 });
  store.save("mixEven", { boxes: 10, pcb: 12 });
  const id = useKpiStore.getState().mixEven[0]!.id;
  store.save("mixEven", { boxes: 20, pcb: 6 }, id);
  expect(useKpiStore.getState().mixEven[0]!.pcb).toBe(6);
  store.remove("mixEven", id);
  expect(useKpiStore.getState().mixEven).toHaveLength(0);
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  expect(useKpiStore.getState().even).toHaveLength(1);
  store.reset("2026-12-04", 9);
  expect(useKpiStore.getState().even).toHaveLength(0);
});
test("store mới khởi tạo không có sản lượng", () => {
  useKpiStore.getState().save("even", { boxes: 99 });
  jest.isolateModules(() => {
    const fresh = jest.requireActual("../src/stores/kpiStore").useKpiStore;
    expect(fresh.getState().even).toHaveLength(0);
  });
});
test("settings lưu và đọc lại, không lẫn giờ của phiên hôm nay", async () => {
  await useSettingsStore
    .getState()
    .save({ ...DEFAULT_SETTINGS, defaultHours: 9, theme: "dark" });
  const stored = await readSettings();
  expect(stored.defaultHours).toBe(9);
  expect(stored.theme).toBe("dark");
  expect(useKpiStore.getState().plannedHours).toBe(8);
});
test("settings hỏng không bị tự ghi đè", async () => {
  await AsyncStorage.setItem("my-kpi-settings-v1", "bad-json");
  await expect(readSettings()).rejects.toThrow();
  expect(await AsyncStorage.getItem("my-kpi-settings-v1")).toBe("bad-json");
});
