import { apiRequest, isAttendance } from "../src/services/attendanceApi";
const c = {
  url: "https://script.google.com/macros/s/test/exec",
  token: "unit-test-token",
};
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});
test("token chỉ nằm trong body, đọc cũng xác thực", async () => {
  const fetcher = jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: { version: "1.0" } }),
  } as Response);
  expect(await apiRequest(c, "ping")).toEqual({ version: "1.0" });
  const [url, options] = fetcher.mock.calls[0]!;
  expect(url).not.toContain(c.token);
  expect(JSON.parse(options?.body as string).token).toBe(c.token);
});
test("API từ chối xác thực", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Token không hợp lệ." },
    }),
  } as Response);
  await expect(apiRequest(c, "ping")).rejects.toMatchObject({
    code: "UNAUTHORIZED",
  });
});
test("mất mạng không giả thành công hoặc tự retry ghi", async () => {
  const f = jest
    .spyOn(global, "fetch")
    .mockRejectedValue(new TypeError("Failed to fetch"));
  await expect(
    apiRequest(c, "checkIn", {}, "request-id"),
  ).rejects.toMatchObject({ code: "NETWORK" });
  expect(f).toHaveBeenCalledTimes(1);
});
test("timeout không tự retry", async () => {
  jest.useFakeTimers();
  const f = jest.spyOn(global, "fetch").mockImplementation(
    (_url, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () =>
          reject(new Error("aborted")),
        );
      }),
  );
  const request = expect(
    apiRequest(c, "checkOut", {}, "request-id", 100),
  ).rejects.toMatchObject({ code: "TIMEOUT" });
  await jest.advanceTimersByTimeAsync(101);
  await request;
  expect(f).toHaveBeenCalledTimes(1);
});
test("không kết nối, HTTPS sai, HTML lỗi", async () => {
  await expect(
    apiRequest({ ...c, url: "http://bad" }, "ping"),
  ).rejects.toMatchObject({ code: "NOT_CONNECTED" });
  jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => {
      throw new Error("html");
    },
  } as unknown as Response);
  await expect(apiRequest(c, "ping")).rejects.toMatchObject({
    code: "INVALID_RESPONSE",
  });
});
test("không chấp nhận dữ liệu chấm công sai từ máy chủ", () => {
  expect(
    isAttendance({
      date: "2026-12-03",
      checkIn: "invalid",
      checkOut: null,
      breakMinutes: 60,
      status: "Đi làm",
      updatedAt: "",
    }),
  ).toBe(false);
});
test("máy chủ báo success nhưng thiếu dữ liệu xác nhận bị từ chối", async () => {
  jest
    .spyOn(global, "fetch")
    .mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);
  await expect(
    apiRequest(c, "checkIn", {}, "request-id"),
  ).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
});
