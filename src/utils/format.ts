export const TIME_ZONE = "Asia/Ho_Chi_Minh";
export const number = (n: number, digits = 0) =>
  new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n);
export function dateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const p = (name: string) => parts.find((v) => v.type === name)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}`;
}
export const displayDate = (key: string) => key.split("-").reverse().join("/");
export const clock = (iso: string | Date | null, seconds = false) =>
  iso
    ? new Intl.DateTimeFormat("vi-VN", {
        timeZone: TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        ...(seconds ? { second: "2-digit" } : {}),
        hourCycle: "h23",
      }).format(new Date(iso))
    : "—";
export function shiftMonth(month: string, delta: number): string {
  const [y = 2026, m = 1] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
