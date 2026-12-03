import { Production, Rates } from "../types";
import { positive, positiveInteger } from "./validation";
export function calculateKpi(entries: Production, rates: Rates, hours: number) {
  const totalEvenBoxes = entries.even.reduce((s, e) => s + e.boxes, 0);
  const grossMixOddUnits = entries.mixOdd.reduce((s, e) => s + e.units, 0);
  const totalMixEvenBoxes = entries.mixEven.reduce((s, e) => s + e.boxes, 0);
  const totalDeductedUnits = entries.mixEven.reduce(
    (s, e) => s + e.pcb * e.boxes,
    0,
  );
  const netMixOddUnits = grossMixOddUnits - totalDeductedUnits;
  const valid =
    positive(hours) &&
    Object.values(rates).every(positive) &&
    entries.even.every((e) => positiveInteger(e.boxes)) &&
    entries.mixOdd.every((e) => positiveInteger(e.units)) &&
    entries.mixEven.every(
      (e) => positiveInteger(e.boxes) && positiveInteger(e.pcb),
    ) &&
    [
      totalEvenBoxes,
      grossMixOddUnits,
      totalMixEvenBoxes,
      totalDeductedUnits,
    ].every(Number.isSafeInteger) &&
    netMixOddUnits >= 0;
  const contributions = valid
    ? {
        even: (totalEvenBoxes / rates.even / hours) * 100,
        mixOdd: (netMixOddUnits / rates.mixOdd / hours) * 100,
        mixEven: (totalMixEvenBoxes / rates.mixEven / hours) * 100,
      }
    : null;
  const totalStandardHours = valid
    ? totalEvenBoxes / rates.even +
      netMixOddUnits / rates.mixOdd +
      totalMixEvenBoxes / rates.mixEven
    : null;
  const kpi =
    totalStandardHours === null ? null : (totalStandardHours / hours) * 100;
  const finite =
    kpi !== null && Number.isFinite(kpi) && Number.isFinite(totalStandardHours);
  return {
    totalEvenBoxes,
    grossMixOddUnits,
    totalMixEvenBoxes,
    totalDeductedUnits,
    netMixOddUnits,
    valid: valid && finite,
    kpi: finite ? kpi : null,
    totalStandardHours: finite ? totalStandardHours : null,
    contributions: finite ? contributions : null,
  };
}
export function stableCeil(value: number): number {
  return Math.ceil(
    value - Math.min(1e-7, Number.EPSILON * 16 * Math.max(1, Math.abs(value))),
  );
}
export function targetSuggestion(
  target: number,
  hours: number,
  standardHours: number | null,
  rates: Rates,
) {
  if (
    !positive(target) ||
    !positive(hours) ||
    standardHours === null ||
    !Number.isFinite(standardHours) ||
    standardHours < 0 ||
    !Object.values(rates).every(positive)
  )
    return null;
  const targetHours = (target / 100) * hours;
  const diff = targetHours - standardHours;
  const remainingHours =
    diff <= Number.EPSILON * 16 * Math.max(1, targetHours, standardHours)
      ? 0
      : diff;
  const result = {
    even: stableCeil(remainingHours * rates.even),
    mixOdd: stableCeil(remainingHours * rates.mixOdd),
    mixEven: stableCeil(remainingHours * rates.mixEven),
  };
  if (!Object.values(result).every(Number.isSafeInteger)) return null;
  return {
    ...result,
    remainingPercent: (remainingHours / hours) * 100,
    reached: Object.values(result).every((n) => n === 0),
  };
}
