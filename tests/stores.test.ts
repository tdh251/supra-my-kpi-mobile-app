import AsyncStorage from "@react-native-async-storage/async-storage";
import { useKpiStore } from "../src/stores/kpiStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { useAttendanceStore } from "../src/stores/attendanceStore";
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
test("đổi tháng gặp lỗi mạng không hiển thị dữ liệu tháng cũ dưới tháng mới", async () => {
  useSettingsStore.setState({
    settings: {
      ...DEFAULT_SETTINGS,
      apiUrl: "https://script.google.com/macros/s/test/exec",
    },
    token: "unit-test-only-token",
  });
  useAttendanceStore.getState().clear();
  useAttendanceStore.setState({
    month: "2026-01",
    loaded: true,
    history: [
      {
        date: "2026-01-02",
        checkIn: null,
        checkOut: null,
        breakMinutes: 60,
        workingHours: null,
        status: "Đi làm",
        updatedAt: "",
      },
    ],
  });
  const fetcher = jest
    .spyOn(global, "fetch")
    .mockRejectedValue(new TypeError("offline"));
  try {
    await useAttendanceStore.getState().refresh("2026-02");
    expect(useAttendanceStore.getState().month).toBe("2026-02");
    expect(useAttendanceStore.getState().history).toEqual([]);
    expect(useAttendanceStore.getState().loaded).toBe(false);
    expect(useAttendanceStore.getState().error).not.toBe("");
  } finally {
    fetcher.mockRestore();
  }
});
