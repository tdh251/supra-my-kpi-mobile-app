/** Add these files to the SAME Apps Script project as Web App V12.12.
 * Properties: API_TOKEN, SPREADSHEET_ID, SHEET_NAME, SCHEMA_MODE,
 * EXPECTED_HEADERS_JSON. No credentials belong in source control.
 */
const MK_TZ = 'Asia/Ho_Chi_Minh';
const MK_NATIVE_HEADERS = ['Date', 'CheckIn', 'CheckOut', 'BreakMinutes', 'WorkingHours', 'CreatedAt', 'UpdatedAt', 'RequestId'];
function mkError_(code, message) { const e = new Error(message); e.code = code; throw e; }
function mkConfig_() {
  const p = PropertiesService.getScriptProperties();
  const mode = p.getProperty('SCHEMA_MODE');
  if (!['legacy-v12', 'native-v1'].includes(mode)) mkError_('CONFIG', 'Cấu hình SCHEMA_MODE: legacy-v12 hoặc native-v1.');
  const id = p.getProperty('SPREADSHEET_ID'), name = p.getProperty('SHEET_NAME');
  if (!id || !name) mkError_('CONFIG', 'Chưa cấu hình SPREADSHEET_ID / SHEET_NAME.');
  const sheet = SpreadsheetApp.openById(id).getSheetByName(name);
  if (!sheet) mkError_('SCHEMA', 'Không tìm thấy sheet đã cấu hình. API không tự tạo sheet.');
  const row = mode === 'legacy-v12' ? 2 : 1, width = mode === 'legacy-v12' ? 9 : 8;
  let expected;
  try { expected = mode === 'native-v1' ? MK_NATIVE_HEADERS : JSON.parse(p.getProperty('EXPECTED_HEADERS_JSON') || 'null'); } catch (_) { expected = null; }
  const actual = sheet.getRange(row, 1, 1, width).getDisplayValues()[0];
  if (!Array.isArray(expected) || expected.length !== width || actual.some((v, i) => v !== expected[i])) mkError_('SCHEMA', 'Cấu trúc tiêu đề khác cấu hình. Hãy kiểm tra hàng tiêu đề, không ghi đè dữ liệu.');
  return { sheet: sheet, mode: mode, first: row + 1, width: width };
}
/** Read-only inspection. Copy the exact header list to EXPECTED_HEADERS_JSON. */
function inspectAttendanceSchema() {
  const p = PropertiesService.getScriptProperties();
  const s = SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID')).getSheetByName(p.getProperty('SHEET_NAME'));
  if (!s) throw new Error('Không tìm thấy sheet.');
  console.log(JSON.stringify(s.getRange(2, 1, 1, 9).getDisplayValues()[0]));
}
/** Optional fallback ONLY for a genuinely new spreadsheet. Never called by API. */
function initializeNewAttendanceSheet() {
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('SCHEMA_MODE') !== 'native-v1') throw new Error('Chỉ dùng cho schema native-v1.');
  const db = SpreadsheetApp.openById(p.getProperty('SPREADSHEET_ID')), name = p.getProperty('SHEET_NAME');
  if (!name || db.getSheetByName(name)) throw new Error('Tên sheet thiếu hoặc đã tồn tại; không thay đổi.');
  db.insertSheet(name).getRange(1, 1, 1, MK_NATIVE_HEADERS.length).setValues([MK_NATIVE_HEADERS]);
}
