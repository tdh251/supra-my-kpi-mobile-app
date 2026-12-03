import { create } from "zustand";
import { Category, Production } from "../types";
import { dateKey } from "../utils/format";
import { positiveInteger } from "../utils/validation";
import * as Crypto from "expo-crypto";
interface KpiState extends Production {
  sessionDate: string;
  plannedHours: number;
  hoursInitialized: boolean;
  save: (
    category: Category,
    values: { boxes?: number; units?: number; pcb?: number },
    id?: string,
  ) => void;
  remove: (category: Category, id: string) => void;
  reset: (day: string, hours: number) => void;
  setHours: (hours: number) => void;
}
// No persistence middleware: production must never leave RAM.
export const useKpiStore = create<KpiState>((set) => ({
  even: [],
  mixOdd: [],
  mixEven: [],
  sessionDate: dateKey(),
  plannedHours: 8,
  hoursInitialized: false,
  save: (category, v, id) => {
    if (
      (category === "mixOdd" && !positiveInteger(v.units ?? NaN)) ||
      (category !== "mixOdd" && !positiveInteger(v.boxes ?? NaN)) ||
      (category === "mixEven" &&
        (!positiveInteger(v.pcb ?? NaN) ||
          !Number.isSafeInteger((v.pcb ?? 0) * (v.boxes ?? 0))))
    )
      throw new Error(
        "Sản lượng phải là số nguyên dương trong giới hạn an toàn.",
      );
    const entry = { ...v, id: id ?? Crypto.randomUUID() };
    set(
      (s) =>
        ({
          [category]: id
            ? s[category].map((e) => (e.id === id ? entry : e))
            : [...s[category], entry],
        }) as Partial<KpiState>,
    );
  },
  remove: (category, id) =>
    set(
      (s) =>
        ({
          [category]: s[category].filter((e) => e.id !== id),
        }) as Partial<KpiState>,
    ),
  reset: (day, hours) =>
    set({
      even: [],
      mixOdd: [],
      mixEven: [],
      sessionDate: day,
      plannedHours: hours,
      hoursInitialized: true,
    }),
  setHours: (plannedHours) => set({ plannedHours, hoursInitialized: true }),
}));
