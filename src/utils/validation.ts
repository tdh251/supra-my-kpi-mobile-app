export function parseDecimal(text: string): number {
  const s = text.trim();
  return /^\d+(?:[.,]\d+)?$/.test(s) ? Number(s.replace(",", ".")) : NaN;
}
export const positive = (n: number) => Number.isFinite(n) && n > 0;
export const positiveInteger = (n: number) => Number.isSafeInteger(n) && n > 0;
export const validBreak = (n: number) =>
  Number.isSafeInteger(n) && n >= 0 && n <= 1440;
export function validApiUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.hostname === "script.google.com" &&
      /^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname) &&
      !u.search &&
      !u.hash &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}
