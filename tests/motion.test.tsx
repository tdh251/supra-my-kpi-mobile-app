import React from "react";
import { AccessibilityInfo } from "react-native";
import { Text } from "react-native-paper";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import {
  MotionProvider,
  useMotionSettings,
  useClosingTransition,
} from "../src/motion/settings";
import {
  AnimatedPressable,
  AnimatedSuccessCheck,
  useAnimatedCounter,
  AnimatedNumber,
} from "../src/motion/components";
import { formatAnimatedNumber, MOTION } from "../src/motion/tokens";
import { DEFAULT_SETTINGS } from "../src/constants/kpi";
import { useSettingsStore } from "../src/stores/settingsStore";
import { readSettings } from "../src/services/storage";

beforeEach(() => {
  useSettingsStore.setState({
    settings: { ...DEFAULT_SETTINGS, motion: "system" },
  });
  jest.mocked(Haptics.notificationAsync).mockClear();
});
afterEach(() => jest.restoreAllMocks());
test.each([
  [1234.56, 2, "1.234,56"],
  [210.12, 2, "210,12"],
  [-1700, 0, "-1.700"],
  [-0.2, 0, "0"],
])("format vi-VN %s", (v, digits, expected) =>
  expect(formatAnimatedNumber(v as number, digits as number)).toBe(expected),
);
test("motion settings cũ dùng system, không thay snapshot sản lượng", async () => {
  await AsyncStorage.setItem(
    "my-kpi-daily-v1",
    "unchanged-production-snapshot",
  );
  const legacy = { ...DEFAULT_SETTINGS, motion: undefined };
  await AsyncStorage.setItem("my-kpi-settings-v1", JSON.stringify(legacy));
  expect((await readSettings()).motion).toBe("system");
  await useSettingsStore
    .getState()
    .save({ ...DEFAULT_SETTINGS, motion: "reduced" });
  expect(await AsyncStorage.getItem("my-kpi-daily-v1")).toBe(
    "unchanged-production-snapshot",
  );
});
function Probe() {
  const { reduced } = useMotionSettings();
  return <Text testID="policy">{reduced ? "reduced" : "full"}</Text>;
}
test("OS Reduce Motion luôn được ưu tiên kể cả tùy chọn Đầy đủ", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(true);
  useSettingsStore.setState({
    settings: { ...DEFAULT_SETTINGS, motion: "full" },
  });
  await render(
    <MotionProvider>
      <Probe />
    </MotionProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("policy").props.children).toBe("reduced"),
  );
});
test("tùy chọn giảm chuyển động áp dụng ngay khi OS không yêu cầu giảm", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  await render(
    <MotionProvider>
      <Probe />
    </MotionProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("policy").props.children).toBe("full"),
  );
  await act(() =>
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, motion: "reduced" },
    }),
  );
  expect(screen.getByTestId("policy").props.children).toBe("reduced");
});
test("counter nhận cả tăng, giảm, vượt 100 và giá trị thay thế liên tục", async () => {
  const { result, rerender } = await renderHook<
    ReturnType<typeof useAnimatedCounter>,
    { v: number }
  >(({ v }) => useAnimatedCounter(v, MOTION.counter, true), {
    initialProps: { v: 90 },
  });
  expect(result.current.value).toBe(90);
  await rerender({ v: 210 });
  expect(result.current.value).toBe(210);
  await rerender({ v: 100 });
  expect(result.current.value).toBe(100);
  await rerender({ v: 20 });
  expect(result.current.value).toBe(20);
});
test("press xử lý ngay và chấp nhận hủy thao tác", async () => {
  const press = jest.fn();
  await render(
    <AnimatedPressable accessibilityLabel="press" onPress={press}>
      <Text>Nhấn</Text>
    </AnimatedPressable>,
  );
  await fireEvent(screen.getByLabelText("press"), "pressIn");
  await fireEvent(screen.getByLabelText("press"), "pressOut");
  expect(press).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText("press"));
  expect(press).toHaveBeenCalledTimes(1);
});
test("mốc đã đạt lúc mount không rung; chỉ rung khi vừa đạt và không lặp khi render lại", async () => {
  const { rerender } = await render(<AnimatedSuccessCheck reached haptic />);
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  await rerender(<AnimatedSuccessCheck reached={false} haptic />);
  await rerender(<AnimatedSuccessCheck reached haptic />);
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  await rerender(<AnimatedSuccessCheck reached haptic />);
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
});

test("counter không thay defaultValue khi cập nhật, tránh RN đẩy số đích trước animation", async () => {
  const { rerender } = await render(
    <AnimatedNumber testID="counter" value={88} digits={2} suffix="%" />,
  );
  expect(screen.getByTestId("counter").props.defaultValue).toBe("88,00%");
  await rerender(
    <AnimatedNumber testID="counter" value={210} digits={2} suffix="%" />,
  );
  expect(screen.getByTestId("counter").props.defaultValue).toBe("88,00%");
  expect(screen.getByTestId("counter").props.accessibilityLabel).toBe(
    "210,00%",
  );
});

test("khôi phục nguồn giờ thực tế không phát lại haptic mốc KPI", async () => {
  const { rerender } = await render(
    <AnimatedSuccessCheck reached={false} haptic baselineKey="planned" />,
  );
  await rerender(<AnimatedSuccessCheck reached haptic baselineKey="actual" />);
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
});

test("đổi sang giảm chuyển động khi đang đóng không giữ form ẩn bị kẹt", async () => {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const closed = jest.fn();
  const { result } = await renderHook(
    () => ({
      transition: useClosingTransition(closed),
      policy: useMotionSettings(),
    }),
    { wrapper: MotionProvider },
  );
  await waitFor(() => expect(result.current.policy.reduced).toBe(false));
  await act(() => result.current.transition.close());
  await act(() =>
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, motion: "reduced" },
    }),
  );
  await waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
});
