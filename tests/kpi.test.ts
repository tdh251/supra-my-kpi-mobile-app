import { calculateKpi, stableCeil, targetSuggestion } from "../src/utils/kpi";
import { DEFAULT_KPI_RATES as rates } from "../src/constants/kpi";
import { Production } from "../src/types";
const empty = (): Production => ({ even: [], mixOdd: [], mixEven: [] });
test("sản lượng bằng 0", () =>
  expect(calculateKpi(empty(), rates, 8).kpi).toBe(0));
test.each([
  [99, 1],
  [792, 8],
  [1584, 16],
])("%i Chẵn trong %i giờ đạt 100%%", (boxes, hours) => {
  const p = empty();
  p.even.push({ id: "a", boxes });
  expect(calculateKpi(p, rates, hours).kpi).toBeCloseTo(100, 10);
});
test.each([
  [240, 1],
  [1920, 8],
])("%i Mix Lẻ trong %i giờ đạt 100%%", (units, hours) => {
  const p = empty();
  p.mixOdd.push({ id: "a", units });
  expect(calculateKpi(p, rates, hours).kpi).toBeCloseTo(100, 10);
});
test("56 Mix Chẵn đạt khoảng 99,47%", () => {
  const p = empty();
  p.mixOdd = [{ id: "u", units: 56 }];
  p.mixEven = [{ id: "b", boxes: 56, pcb: 1 }];
  expect(calculateKpi(p, rates, 1).kpi).toBeCloseTo(99.4671403, 6);
});
test("nhiều loại, không làm tròn trung gian, vượt 100%, thay đổi giờ và định mức", () => {
  const p = empty();
  p.even = [{ id: "a", boxes: 99 }];
  p.mixOdd = [{ id: "u", units: 240 }];
  expect(calculateKpi(p, rates, 1).kpi).toBe(200);
  expect(calculateKpi(p, rates, 2).kpi).toBe(100);
  expect(calculateKpi(p, { ...rates, even: 198 }, 1).kpi).toBe(150);
});
test.each([0, -1, NaN, Infinity])("giờ/định mức sai %s được chặn", (n) => {
  expect(calculateKpi(empty(), rates, n).valid).toBe(false);
  expect(calculateKpi(empty(), { ...rates, even: n }, 8).kpi).toBeNull();
});
test("khấu trừ bắt buộc 2000 → 1700, sửa/xóa tính lại từ nguồn", () => {
  const p = empty();
  p.mixOdd = [{ id: "u", units: 2000 }];
  p.mixEven = [
    { id: "a", pcb: 12, boxes: 10 },
    { id: "b", pcb: 24, boxes: 5 },
    { id: "c", pcb: 6, boxes: 10 },
  ];
  const k = calculateKpi(p, rates, 8);
  expect(k.totalMixEvenBoxes).toBe(25);
  expect(k.totalDeductedUnits).toBe(300);
  expect(k.netMixOddUnits).toBe(1700);
  p.mixEven[0]!.boxes = 20;
  expect(calculateKpi(p, rates, 8).netMixOddUnits).toBe(1580);
  p.mixEven.splice(0, 1);
  expect(calculateKpi(p, rates, 8).netMixOddUnits).toBe(1820);
  expect(p.mixOdd[0]!.units).toBe(2000);
});
test("khấu trừ vượt tổng không ép về 0, không có KPI/gợi ý", () => {
  const p = empty();
  p.mixEven = [{ id: "b", pcb: 12, boxes: 10 }];
  const k = calculateKpi(p, rates, 8);
  expect(k.netMixOddUnits).toBe(-120);
  expect(k.kpi).toBeNull();
  expect(targetSuggestion(100, 8, k.totalStandardHours, rates)).toBeNull();
});
test("gợi ý độc lập và sai số floating point", () => {
  expect(targetSuggestion(100, 8, 7, rates)).toMatchObject({
    even: 99,
    mixOdd: 240,
    mixEven: 57,
  });
  expect(targetSuggestion(80, 8, 8, rates)?.reached).toBe(true);
  expect(stableCeil(99.00000000000001)).toBe(99);
  expect(stableCeil(99.001)).toBe(100);
  expect(targetSuggestion(100, 8, 8 - 1e-15, rates)?.reached).toBe(true);
});
test("sản lượng thập phân/âm/quá giới hạn được chặn", () => {
  for (const boxes of [-1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    const p = empty();
    p.even = [{ id: "a", boxes }];
    expect(calculateKpi(p, rates, 8).valid).toBe(false);
  }
});
test("ceil không làm thiếu đơn vị với giá trị lớn", () => {
  expect(stableCeil(1e15)).toBe(1e15);
  expect(stableCeil(1e12 + 0.5)).toBe(1e12 + 1);
});
