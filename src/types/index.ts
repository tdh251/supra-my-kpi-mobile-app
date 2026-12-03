export type Category = "even" | "mixOdd" | "mixEven";
export interface EvenEntry {
  id: string;
  boxes: number;
}
export interface MixOddEntry {
  id: string;
  units: number;
}
export interface MixEvenEntry {
  id: string;
  pcb: number;
  boxes: number;
}
export interface Production {
  even: EvenEntry[];
  mixOdd: MixOddEntry[];
  mixEven: MixEvenEntry[];
}
export interface Rates {
  even: number;
  mixOdd: number;
  mixEven: number;
}
export type ThemeMode = "system" | "light" | "dark";
export interface Settings {
  rates: Rates;
  defaultHours: number;
  breakMinutes: number;
  useActualHours: boolean;
  targets: number[];
  theme: ThemeMode;
  apiUrl: string;
  motion?: "system" | "full" | "reduced";
}
export interface Attendance {
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  breakMinutes: number;
  workingHours: number | null;
  status: string;
  updatedAt: string;
}
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}
export type ApiAction =
  | "ping"
  | "getTodayAttendance"
  | "checkIn"
  | "checkOut"
  | "updateAttendance"
  | "getAttendanceByMonth";
