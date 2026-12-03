/** Explicit administrator repair for old overnight rows without an end date.
 * Set script properties LEGACY_FIX_DATE=yyyy-MM-dd,
 * LEGACY_FIX_CHECKOUT_DATE=yyyy-MM-dd, LEGACY_FIX_BREAK_MINUTES=60.
 * Run this function manually only after checking the source row.
 * No automatic migration, inferred date, deletion, or header change.
 */
function migrateLegacyOvernight() {
  return mkLock_(function () {
    const cfg = mkConfig_(), props = PropertiesService.getScriptProperties();
    if (cfg.mode !== 'legacy-v12') mkError_('CONFIG', 'Chỉ áp dụng cho legacy-v12.');
    const day = mkDate_(props.getProperty('LEGACY_FIX_DATE')), endDay = mkDate_(props.getProperty('LEGACY_FIX_CHECKOUT_DATE'));
    const rest = mkBreak_(Number(props.getProperty('LEGACY_FIX_BREAK_MINUTES')));
    const count = cfg.sheet.getLastRow() - cfg.first + 1;
    if (count <= 0) mkError_('DATA', 'Sheet chưa có ngày công.');
    const rows = cfg.sheet.getRange(cfg.first, 1, count, 9).getValues();
    const matches = rows.map((r, i) => ({ r: r, i: i })).filter(x => x.r[1] !== '' && mkCellDay_(x.r[1]) === day);
    if (matches.length !== 1) mkError_('DATA', 'Ngày cần sửa phải có đúng một bản ghi.');
    const r = matches[0].r, row = matches[0].i + cfg.first;
    if (!['Đi làm', 'Đi làm chủ nhật', 'Đi làm ngày lễ'].includes(String(r[2]))) mkError_('REST_DAY', 'Không sửa ngày nghỉ.');
    const start = mkClock_(r[3]), end = mkClock_(r[4]);
    if (!start || !end) mkError_('DATA', 'Ca phải có đủ giờ vào/ra.');
    const checkIn = mkStamp_(day + 'T' + start + ':00+07:00'), checkOut = mkStamp_(endDay + 'T' + end + ':00+07:00');
    const hours = mkHours_(checkIn, checkOut, rest), now = new Date();
    if (cfg.sheet.getRange(row, 4, 1, 4).getFormulas()[0].some(Boolean) || cfg.sheet.getRange(row, 9).getFormula()) mkError_('FORMULA', 'Ô có công thức. Không ghi đè.');
    const metadata = { checkIn: checkIn, checkOut: checkOut, breakMinutes: rest, updatedAt: now.toISOString(), requestId: Utilities.getUuid() };
    const note = cfg.sheet.getRange(row, 2).getNote(), idx = note.lastIndexOf(MK_NOTE_MARKER);
    cfg.sheet.getRange(row, 2).setNote((idx >= 0 ? note.slice(0, idx) : note) + MK_NOTE_MARKER + JSON.stringify(metadata));
    const settings = cfg.sheet.getParent().getSheetByName('Cau_hinh');
    const configured = settings ? Number(settings.getRange('B5').getValue()) : 8;
    const base = Number.isFinite(configured) && configured > 0 ? configured : 8;
    const fraction = stamp => (Number(Utilities.formatDate(new Date(stamp), MK_TZ, 'HH')) * 60 + Number(Utilities.formatDate(new Date(stamp), MK_TZ, 'mm'))) / 1440;
    cfg.sheet.getRange(row, 4, 1, 4).setValues([[fraction(checkIn), fraction(checkOut), Math.max(0, hours - base) / 24, hours / 24]]);
    cfg.sheet.getRange(row, 9).setValue(now);
    SpreadsheetApp.flush();
    return { date: day, checkIn: checkIn, checkOut: checkOut, breakMinutes: rest, workingHours: hours };
  });
}
