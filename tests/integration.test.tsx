import { renderHook, act } from "@testing-library/react-native";
import { useKpi } from "../src/hooks/useKpi";
import { useKpiStore } from "../src/stores/kpiStore";
import { useAttendanceStore } from "../src/stores/attendanceStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { DEFAULT_SETTINGS } from "../src/constants/kpi";
test("KPI chuyển từ giờ dự tính sang giờ công xác minh, đổi định mức và theme không mất sản lượng", async () => {
  useKpiStore.getState().reset("2026-12-03", 8);
  useKpiStore.getState().save("even", { boxes: 792 });
  useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, ready: true });
  useAttendanceStore.getState().clear();
  const { result } = await renderHook(() => useKpi());
  expect(result.current.kpi).toBe(100);
  await act(() =>
    useAttendanceStore.setState({
      verified: true,
      today: {
        date: "2026-12-03",
        checkIn: "2026-12-03T00:00:00Z",
        checkOut: "2026-12-03T09:30:00Z",
        breakMinutes: 60,
        workingHours: 8.5,
        status: "Đi làm",
        updatedAt: "",
      },
    }),
  );
  expect(result.current.useActual).toBe(true);
  expect(result.current.kpi).toBeCloseTo((8 / 8.5) * 100);
  await act(() =>
    useSettingsStore.setState({
      settings: {
        ...DEFAULT_SETTINGS,
        theme: "dark",
        rates: { ...DEFAULT_SETTINGS.rates, even: 198 },
      },
    }),
  );
  expect(result.current.kpi).toBeCloseTo((4 / 8.5) * 100);
  expect(useKpiStore.getState().even).toHaveLength(1);
  await act(() => useAttendanceStore.setState({ verified: false }));
  expect(result.current.useActual).toBe(false);
  expect(result.current.hours).toBe(8);
});
