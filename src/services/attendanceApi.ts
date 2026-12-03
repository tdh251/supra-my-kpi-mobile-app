import { ApiAction, ApiResponse, Attendance } from "../types";
import { validApiUrl, validBreak } from "../utils/validation";
import { workingHours } from "../utils/attendance";
import { dateKey } from "../utils/format";
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export interface Connection {
  url: string;
  token: string;
}
export function isAttendance(v: unknown): v is Attendance {
  if (!v || typeof v !== "object") return false;
  const a = v as Attendance;
  const validStamp = (s: unknown) =>
    s === null ||
    (typeof s === "string" &&
      /Z$|[+-]\d\d:\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      Date.parse(s) % 1800000 === 0);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(a.date) ||
    !validStamp(a.checkIn) ||
    !validStamp(a.checkOut) ||
    !validBreak(a.breakMinutes) ||
    typeof a.status !== "string" ||
    typeof a.updatedAt !== "string"
  )
    return false;
  if (a.checkIn && dateKey(new Date(a.checkIn)) !== a.date) return false;
  if (a.checkOut && !a.checkIn) return false;
  return a.checkIn && a.checkOut
    ? workingHours(a.checkIn, a.checkOut, a.breakMinutes) !== null
    : true;
}
export async function apiRequest<T>(
  connection: Connection,
  action: ApiAction,
  payload: Record<string, unknown> = {},
  requestId?: string,
  timeout = 20000,
): Promise<T> {
  if (!validApiUrl(connection.url) || !connection.token)
    throw new ApiError(
      "NOT_CONNECTED",
      "Chưa kết nối Google Sheets. Hãy cấu hình trong Cài đặt.",
    );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(connection.url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action,
        token: connection.token,
        payload,
        requestId,
      }),
      signal: controller.signal,
    });
    if (!response.ok)
      throw new ApiError("HTTP", `Máy chủ trả lỗi HTTP ${response.status}.`);
    let body: ApiResponse<T>;
    try {
      body = await response.json();
    } catch {
      throw new ApiError(
        "INVALID_RESPONSE",
        "Phản hồi không phải JSON. Kiểm tra URL /exec và quyền triển khai Apps Script.",
      );
    }
    if (!body || body.success !== true)
      throw new ApiError(
        body?.error?.code ?? "API",
        body?.error?.message ?? "Máy chủ từ chối yêu cầu.",
      );
    if (body.data === undefined)
      throw new ApiError(
        "INVALID_RESPONSE",
        "Máy chủ không trả dữ liệu xác nhận. Hãy tải lại để kiểm tra.",
      );
    return body.data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted)
      throw new ApiError(
        "TIMEOUT",
        "Hết thời gian chờ. Yêu cầu có thể đã được lưu. Hãy tải lại trước khi thao tác tiếp.",
      );
    throw new ApiError(
      "NETWORK",
      "Không kết nối được máy chủ. Kiểm tra Internet rồi thử tải lại.",
    );
  } finally {
    clearTimeout(timer);
  }
}
