import {
  roundAttendanceTime,
  localTimestamp,
  workingHours,
} from "../src/utils/attendance";
import { clock, dateKey, shiftMonth } from "../src/utils/format";
test.each([
  ["07:00", "07:00"],
  ["07:29", "07:00"],
  ["07:30", "07:30"],
  ["07:59", "07:30"],
  ["23:59", "23:30"],
])("làm tròn %s → %s", (input, expected) =>
  expect(
    clock(roundAttendanceTime(new Date(`2026-12-03T${input}:59+07:00`))),
  ).toBe(expected),
);
test("múi giờ Việt Nam không lệ thuộc máy chủ", () => {
  expect(dateKey(new Date("2026-12-02T18:00:00Z"))).toBe("2026-12-03");
  expect(clock(roundAttendanceTime(new Date("2026-12-03T00:59:40Z")))).toBe(
    "07:30",
  );
});
test("trừ nghỉ 60 phút từ giờ đã làm tròn", () =>
  expect(
    workingHours(
      localTimestamp("2026-12-03", "07:24"),
      localTimestamp("2026-12-03", "16:48"),
      60,
    ),
  ).toBe(8.5));
test("ca qua ngày cần rõ ngày checkout", () => {
  const start = localTimestamp("2026-12-02", "22:00");
  expect(workingHours(start, localTimestamp("2026-12-03", "07:00"), 60)).toBe(
    8,
  );
  expect(
    workingHours(start, localTimestamp("2026-12-02", "07:00"), 60),
  ).toBeNull();
});
test.each([
  [-1, "16:00"],
  [600, "16:00"],
  [60, "07:00"],
  [60, "06:00"],
])("thời gian nghỉ/check-out không hợp lệ %s %s", (rest, end) =>
  expect(
    workingHours(
      localTimestamp("2026-12-03", "07:00"),
      localTimestamp("2026-12-03", end),
      rest,
    ),
  ).toBeNull(),
);
test("ngày sai, giờ sai, chưa đủ ca", () => {
  expect(localTimestamp("2026-02-30", "07:00")).toBeNull();
  expect(localTimestamp("2026-12-03", "24:00")).toBeNull();
  expect(workingHours(null, null, 60)).toBeNull();
  expect(workingHours("invalid", "invalid", 60)).toBeNull();
});
test("chuyển tháng qua năm", () => {
  expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  expect(shiftMonth("2026-01", -1)).toBe("2025-12");
});
