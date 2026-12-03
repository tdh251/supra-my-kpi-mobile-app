import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";
import { ProductionSheet } from "../src/components/ProductionSheet";
import { useKpiStore } from "../src/stores/kpiStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { useAttendanceStore } from "../src/stores/attendanceStore";
import { DEFAULT_SETTINGS } from "../src/constants/kpi";
import { NotificationProvider } from "../src/components/common";
beforeEach(() => {
  useKpiStore.getState().reset("2026-12-03", 8);
  useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, ready: true });
  useAttendanceStore.getState().clear();
});
test("nhập Chẵn và nhấn nhiều lần không tạo trùng", async () => {
  const close = jest.fn();
  await render(
    <PaperProvider>
      <NotificationProvider>
        <ProductionSheet category="even" quick onClose={close} />
      </NotificationProvider>
    </PaperProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText("Số thùng"), "99");
  const confirm = screen.getByText("Xác nhận");
  await fireEvent.press(confirm);
  await fireEvent.press(confirm);
  await waitFor(() => expect(useKpiStore.getState().even).toHaveLength(1));
  expect(close).toHaveBeenCalledTimes(1);
});
test("sản lượng sai hiện lỗi và không tạo bản ghi", async () => {
  await render(
    <PaperProvider>
      <ProductionSheet category="mixEven" quick onClose={jest.fn()} />
    </PaperProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText("PCB"), "-12");
  await fireEvent.changeText(screen.getByLabelText("Số thùng"), "10");
  await fireEvent.press(screen.getByText("Xác nhận"));
  expect(useKpiStore.getState().mixEven).toHaveLength(0);
  expect(screen.getByRole("alert")).toBeTruthy();
});
