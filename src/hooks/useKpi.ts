import { useKpiStore } from "../stores/kpiStore";
import { useSettingsStore } from "../stores/settingsStore";
import { useAttendanceStore } from "../stores/attendanceStore";
import { workingHours } from "../utils/attendance";
import { calculateKpi } from "../utils/kpi";
export function useKpi(plannedDraft?: number) {
  const production = useKpiStore();
  const { settings } = useSettingsStore();
  const { today, verified } = useAttendanceStore();
  const actual =
    verified && today?.date === production.sessionDate
      ? workingHours(today.checkIn, today.checkOut, today.breakMinutes)
      : null;
  const useActual = settings.useActualHours && actual !== null;
  const hours = useActual ? actual : (plannedDraft ?? production.plannedHours);
  return {
    ...calculateKpi(production, settings.rates, hours),
    hours,
    actual,
    useActual,
  };
}
