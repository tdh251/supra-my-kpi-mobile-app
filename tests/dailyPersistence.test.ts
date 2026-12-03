import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DAILY_KPI_KEY,
  flushKpiWrites,
  useKpiStore,
} from "../src/stores/kpiStore";
import { useSettingsStore } from "../src/stores/settingsStore";
beforeEach(async () => {
  await flushKpiWrites();
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-03T05:00:00Z"));
  await AsyncStorage.clear();
  useKpiStore.getState().reset("2026-12-03", 8);
  await flushKpiWrites();
});
afterEach(async () => {
  await flushKpiWrites();
  jest.restoreAllMocks();
  jest.useRealTimers();
});
test("kh?i ph?c snapshot sau ti?n tr?nh m?i, ?? b?n ghi v? gi?", async () => {
  const s = useKpiStore.getState();
  s.save("even", { boxes: 99 });
  s.save("mixOdd", { units: 2000 });
  s.save("mixEven", { pcb: 12, boxes: 10 });
  s.setHours(9.5);
  await flushKpiWrites();
  useKpiStore.setState({
    even: [],
    mixOdd: [],
    mixEven: [],
    plannedHours: 8,
    ready: false,
  });
  await s.hydrate();
  expect(useKpiStore.getState()).toMatchObject({
    plannedHours: 9.5,
    ready: true,
  });
  expect(useKpiStore.getState().even[0]?.boxes).toBe(99);
  expect(useKpiStore.getState().mixEven).toHaveLength(1);
});
test("ghi li?n ti?p gi? b?n m?i nh?t v? reset th? c?ng c?ng ???c l?u", async () => {
  const s = useKpiStore.getState();
  for (let i = 0; i < 30; i++) s.save("even", { boxes: i + 1 });
  await flushKpiWrites();
  expect(
    JSON.parse((await AsyncStorage.getItem(DAILY_KPI_KEY))!).evenEntries,
  ).toHaveLength(30);
  s.reset("2026-12-03", 8);
  await flushKpiWrites();
  expect(
    JSON.parse((await AsyncStorage.getItem(DAILY_KPI_KEY))!).evenEntries,
  ).toEqual([]);
});
test("?ang m?: th?m ngay sau n?a ??m kh?ng g?p ng?y, d?ng gi? m?c ??nh m?i", async () => {
  const s = useKpiStore.getState();
  s.save("even", { boxes: 99 });
  s.setHours(10);
  useSettingsStore.setState((s) => ({
    settings: { ...s.settings, defaultHours: 7 },
  }));
  jest.setSystemTime(new Date("2026-12-03T17:00:00Z"));
  s.save("even", { boxes: 1 });
  await flushKpiWrites();
  expect(useKpiStore.getState().sessionDate).toBe("2026-12-04");
  expect(useKpiStore.getState().even.map((e) => e.boxes)).toEqual([1]);
  expect(useKpiStore.getState().plannedHours).toBe(7);
});
test("?? ??ng: m? ng?y m?i kh?ng hi?n th? ng?y c?", async () => {
  const s = useKpiStore.getState();
  s.save("mixOdd", { units: 240 });
  await flushKpiWrites();
  jest.setSystemTime(new Date("2026-12-03T17:00:00Z"));
  await s.hydrate();
  expect(useKpiStore.getState().mixOdd).toEqual([]);
  expect(JSON.parse((await AsyncStorage.getItem(DAILY_KPI_KEY))!).date).toBe(
    "2026-12-04",
  );
});
test("JSON h?ng ???c c?nh b?o v? kh?i t?o ng?y hi?n t?i", async () => {
  await AsyncStorage.setItem(DAILY_KPI_KEY, "{bad");
  await useKpiStore.getState().hydrate();
  expect(useKpiStore.getState().ready).toBe(true);
  expect(useKpiStore.getState().storageError).not.toBe("");
  expect(useKpiStore.getState().even).toEqual([]);
});
test("l?i ghi ???c th?ng b?o, gi? RAM v? c? th? th? l?u l?i", async () => {
  jest
    .spyOn(AsyncStorage, "setItem")
    .mockRejectedValueOnce(new Error("disk full"));
  useKpiStore.getState().save("even", { boxes: 9 });
  await flushKpiWrites();
  expect(useKpiStore.getState().storageError).not.toBe("");
  expect(useKpiStore.getState().even).toHaveLength(1);
  useKpiStore.getState().retrySave();
  await flushKpiWrites();
  expect(useKpiStore.getState().storageError).toBe("");
});
test("l?i ??c ch?n hydration thay v? ghi ?? d? li?u ch?a ??c", async () => {
  jest.spyOn(AsyncStorage, "getItem").mockRejectedValueOnce(new Error("disk"));
  await useKpiStore.getState().hydrate();
  expect(useKpiStore.getState().ready).toBe(false);
  await useKpiStore.getState().hydrate();
  expect(useKpiStore.getState().ready).toBe(true);
});
