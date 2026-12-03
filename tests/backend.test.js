import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import { test, expect } from "@jest/globals";
const nativeHeaders = [
  "Date",
  "CheckIn",
  "CheckOut",
  "BreakMinutes",
  "WorkingHours",
  "CreatedAt",
  "UpdatedAt",
  "RequestId",
];
const legacyHeaders = [
  "ID",
  "Ngày",
  "Trạng thái",
  "Checkin",
  "Checkout",
  "OT",
  "Giờ",
  "Ghi chú",
  "Cập nhật",
];
function harness(mode = "native-v1") {
  const rows =
    mode === "native-v1" ? [[...nativeHeaders]] : [[], [...legacyHeaders]];
  const notes = new Map();
  const formulas = new Map();
  let locked = false;
  const key = (r, c) => `${r}:${c}`;
  const sheet = {
    getLastRow: () => rows.length,
    getParent: () => ({ getSheetByName: () => null }),
    getRange: (r, c, h = 1, w = 1) => ({
      getValues: () =>
        Array.from({ length: h }, (_, y) =>
          Array.from(
            { length: w },
            (_, x) => rows[r + y - 1]?.[c + x - 1] ?? "",
          ),
        ),
      getDisplayValues: () =>
        Array.from({ length: h }, (_, y) =>
          Array.from({ length: w }, (_, x) =>
            String(rows[r + y - 1]?.[c + x - 1] ?? ""),
          ),
        ),
      getFormulas: () =>
        Array.from({ length: h }, (_, y) =>
          Array.from(
            { length: w },
            (_, x) => formulas.get(key(r + y, c + x)) ?? "",
          ),
        ),
      getFormula: () => formulas.get(key(r, c)) ?? "",
      getNotes: () =>
        Array.from({ length: h }, (_, y) =>
          Array.from(
            { length: w },
            (_, x) => notes.get(key(r + y, c + x)) ?? "",
          ),
        ),
      getNote: () => notes.get(key(r, c)) ?? "",
      setNote: (text) => notes.set(key(r, c), text),
      setValues: (values) =>
        values.forEach((line, y) => {
          while (rows.length < r + y) rows.push([]);
          line.forEach((v, x) => {
            rows[r + y - 1][c + x - 1] = v;
          });
        }),
      setValue: (value) => {
        while (rows.length < r) rows.push([]);
        rows[r - 1][c - 1] = value;
      },
    }),
  };
  const props = {
    API_TOKEN: "test-only-token-32-characters-long-12345",
    SPREADSHEET_ID: "test",
    SHEET_NAME: "test",
    SCHEMA_MODE: mode,
    EXPECTED_HEADERS_JSON: JSON.stringify(legacyHeaders),
  };
  const context = vm.createContext({
    Date,
    JSON,
    Set,
    console,
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (n) => props[n] ?? null }),
    },
    SpreadsheetApp: {
      openById: () => ({ getSheetByName: () => sheet }),
      flush: () => {},
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          if (locked) return false;
          locked = true;
          return true;
        },
        releaseLock: () => {
          locked = false;
        },
      }),
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }),
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: "sha256" },
      computeDigest: (algorithm, value) =>
        Array.from(crypto.createHash(algorithm).update(value).digest()),
      formatDate: (date, _zone, pattern) => {
        const p = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Ho_Chi_Minh",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }).formatToParts(date);
        const get = (name) => p.find((v) => v.type === name).value;
        return pattern === "yyyy-MM-dd"
          ? `${get("year")}-${get("month")}-${get("day")}`
          : pattern === "HH:mm"
            ? `${get("hour")}:${get("minute")}`
            : pattern === "HH"
              ? get("hour")
              : get("minute");
      },
    },
  });
  for (const name of [
    "Config",
    "Security",
    "Attendance",
    "LegacyMigration",
    "Code",
  ])
    vm.runInContext(
      fs.readFileSync(`google-apps-script/${name}.gs`, "utf8"),
      context,
    );
  const call = (
    action,
    payload = {},
    requestId = "test-request-123456789",
    token = props.API_TOKEN,
  ) =>
    context.doPost({
      postData: {
        contents: JSON.stringify({ action, payload, requestId, token }),
      },
    });
  return { call, rows, props, formulas, notes, context };
}
const edit = {
  date: "2026-01-02",
  checkIn: "2026-01-02T07:24:00+07:00",
  checkOut: "2026-01-02T16:48:00+07:00",
  breakMinutes: 60,
  expectedUpdatedAt: "",
};
test("server xác thực cả ping/đọc/ghi và không ghi khi sai token", () => {
  const h = harness();
  for (const action of [
    "ping",
    "getTodayAttendance",
    "getAttendanceByMonth",
    "checkIn",
  ])
    expect(h.call(action, {}, undefined, "wrong").error.code).toBe(
      "UNAUTHORIZED",
    );
  expect(h.rows).toHaveLength(1);
});
test("server làm tròn, tính nghỉ, idempotency sau mất response, chống stale edit", () => {
  const h = harness();
  const saved = h.call("updateAttendance", edit);
  expect(saved.success).toBe(true);
  expect(saved.data.workingHours).toBe(8.5);
  expect(h.call("updateAttendance", edit).data).toEqual(saved.data);
  expect(h.rows).toHaveLength(2);
  expect(
    h.call("updateAttendance", edit, "different-request-123456").error.code,
  ).toBe("CONFLICT");
});
test("server hỗ trợ qua ngày rõ ràng và không suy đoán ca qua đêm", () => {
  const h = harness();
  expect(
    h.call("updateAttendance", {
      ...edit,
      checkIn: "2026-01-02T22:00:00+07:00",
      checkOut: "2026-01-03T07:00:00+07:00",
    }).data.workingHours,
  ).toBe(8);
  const other = harness();
  expect(
    other.call("updateAttendance", {
      ...edit,
      checkIn: "2026-01-02T22:00:00+07:00",
      checkOut: "2026-01-02T07:00:00+07:00",
    }).error.code,
  ).toBe("VALIDATION");
});
test.each([-1, 600, 1.5, null])("server chặn nghỉ sai %s", (rest) => {
  const h = harness();
  expect(
    h.call("updateAttendance", { ...edit, breakMinutes: rest }).success,
  ).toBe(false);
  expect(h.rows).toHaveLength(1);
});
test("server không ghi đè công thức/tiêu đề", () => {
  const h = harness();
  h.formulas.set("2:5", "=1");
  expect(h.call("updateAttendance", edit).error.code).toBe("FORMULA");
  h.rows[0][0] = "unexpected";
  expect(h.call("ping").error.code).toBe("SCHEMA");
});
test("server ngày trùng báo lỗi, không xóa hoặc gộp", () => {
  const h = harness();
  h.call("updateAttendance", edit);
  h.rows.push([...h.rows[1]]);
  expect(h.call("getTodayAttendance").error.code).toBe("DUPLICATE_DATE");
  expect(h.rows).toHaveLength(3);
});
test("legacy giữ id/ngày/trạng thái/ghi chú và không tạo sheet phụ", () => {
  const h = harness("legacy-v12");
  const d = new Date("2026-01-02T12:00:00+07:00");
  h.rows.push([
    "keep-id",
    d,
    "Đi làm",
    7 / 24,
    16.5 / 24,
    "",
    8.5 / 24,
    "ghi chú giữ nguyên",
    new Date("2026-01-02T17:00:00+07:00"),
  ]);
  const row = h.call("getAttendanceByMonth", { month: "2026-01" }).data[0];
  const result = h.call("updateAttendance", {
    ...edit,
    breakMinutes: 30,
    expectedUpdatedAt: row.updatedAt,
  });
  expect(result.data.workingHours).toBe(9);
  expect(h.rows[2][0]).toBe("keep-id");
  expect(h.rows[2][1]).toBe(d);
  expect(h.rows[2][7]).toBe("ghi chú giữ nguyên");
  expect(
    h.call("getAttendanceByMonth", { month: "2026-01" }).data[0].breakMinutes,
  ).toBe(30);
});
test("legacy ngày nghỉ không ghi đè", () => {
  const h = harness("legacy-v12");
  h.rows.push(["a", "2026-01-02", "Nghỉ phép", "", "", "", "", "note", ""]);
  expect(h.call("updateAttendance", edit).error.code).toBe("REST_DAY");
});
test("check-in tự động dùng ngày/giờ máy chủ và chặn lần hai", () => {
  const h = harness();
  const today = h.context.mkDay_(new Date());
  expect(h.call("checkIn", { date: today, breakMinutes: 60 }).success).toBe(
    true,
  );
  expect(
    h.call("checkIn", { date: today, breakMinutes: 60 }, "other-request-123456")
      .error.code,
  ).toBe("ALREADY_CHECKED_IN");
  const current = h.call("getTodayAttendance").data;
  expect(current.today.date).toBe(today);
  expect(Date.parse(current.today.checkIn) % 1800000).toBe(0);
});
test("legacy ca qua đêm chỉ sửa bằng ngày kết thúc do quản trị xác nhận", () => {
  const h = harness("legacy-v12");
  h.rows.push([
    "old-id",
    "2026-01-02",
    "Đi làm",
    (22 * 60 + 14) / 1440,
    (7 * 60 + 20) / 1440,
    "",
    8 / 24,
    "giữ nguyên",
    new Date("2026-01-03T08:00:00+07:00"),
  ]);
  expect(h.call("getAttendanceByMonth", { month: "2026-01" }).error.code).toBe(
    "LEGACY_OVERNIGHT",
  );
  Object.assign(h.props, {
    LEGACY_FIX_DATE: "2026-01-02",
    LEGACY_FIX_CHECKOUT_DATE: "2026-01-03",
    LEGACY_FIX_BREAK_MINUTES: "60",
  });
  expect(h.context.migrateLegacyOvernight().workingHours).toBe(8);
  const record = h.call("getAttendanceByMonth", { month: "2026-01" }).data[0];
  expect(record.checkOut).toBe("2026-01-03T00:00:00.000Z");
  expect(h.rows[2][7]).toBe("giữ nguyên");
  h.rows[2][3] = 21 / 24;
  expect(h.call("getAttendanceByMonth", { month: "2026-01" }).error.code).toBe(
    "CONFLICT",
  );
});
