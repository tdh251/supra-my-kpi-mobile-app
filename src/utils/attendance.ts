import { dateKey } from "./format";
import { validBreak } from "./validation";
export function roundAttendanceTime(date: Date): Date {
  // UTC+07:00 has no daylight saving; offset is divisible by 30 minutes.
  return new Date(Math.floor(date.getTime() / 1800000) * 1800000);
}
export function workingHours(
  checkIn: string | null,
  checkOut: string | null,
  breakMinutes: number,
): number | null {
  if (!checkIn || !checkOut || !validBreak(breakMinutes)) return null;
  const duration = (Date.parse(checkOut) - Date.parse(checkIn)) / 3600000;
  const net = duration - breakMinutes / 60;
  return Number.isFinite(net) && duration > 0 && duration <= 24 && net > 0
    ? net
    : null;
}
export function localTimestamp(day: string, time: string): string | null {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    return null;
  const date = new Date(`${day}T${time}:00+07:00`);
  if (!Number.isFinite(date.getTime()) || dateKey(date) !== day) return null;
  return roundAttendanceTime(date).toISOString();
}
