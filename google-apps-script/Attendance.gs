function mkDay_(date) { return Utilities.formatDate(date, MK_TZ, 'yyyy-MM-dd'); }
function mkRound_(date) { return new Date(Math.floor(date.getTime() / 1800000) * 1800000).toISOString(); }
function mkDate_(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) mkError_('VALIDATION', 'Ngày không hợp lệ.');
  const d = new Date(value + 'T12:00:00+07:00');
  if (isNaN(d.getTime()) || mkDay_(d) !== value) mkError_('VALIDATION', 'Ngày không tồn tại.');
  return value;
}
function mkStamp_(value) {
  if (value === null || value === '') return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || isNaN(Date.parse(value))) mkError_('VALIDATION', 'Timestamp phải có ngày và múi giờ.');
  return mkRound_(new Date(value));
}
function mkBreak_(value) { if (!Number.isSafeInteger(value) || value < 0 || value > 1440) mkError_('VALIDATION', 'Thời gian nghỉ không hợp lệ.'); return value; }
function mkHours_(start, end, rest) {
  if (!start || !end) return null;
  const duration = (Date.parse(end) - Date.parse(start)) / 3600000, net = duration - rest / 60;
  if (!Number.isFinite(net) || duration <= 0 || duration > 24 || net <= 0) mkError_('VALIDATION', 'Check-out phải sau check-in, ca tối đa 24 giờ và giờ sau nghỉ phải lớn hơn 0.');
  return net;
}
function mkCellDay_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return mkDay_(v);
  const s = String(v || '').trim(); const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return mkDate_(m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : s);
}
function mkClock_(v) {
  if (v === '' || v === null) return null;
  if (v instanceof Date) return Utilities.formatDate(v, MK_TZ, 'HH:mm');
  if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1) { const minutes = Math.round(v * 1440) % 1440; return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0'); }
  const m = String(v).match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) mkError_('DATA', 'Giờ trong sheet không hợp lệ.');
  return m[1].padStart(2, '0') + ':' + m[2];
}
function mkUpdated_(value) { return value instanceof Date ? value.toISOString() : String(value || ''); }
const MK_NOTE_MARKER = '\nMY_KPI_ANDROID_V1:';
function mkMetadata_(note, updated) {
  const idx = note.lastIndexOf(MK_NOTE_MARKER);
  if (idx < 0) return null;
  try { const m = JSON.parse(note.slice(idx + MK_NOTE_MARKER.length)); return m.updatedAt === updated ? m : null; } catch (_) { return null; }
}
function mkRead_(cfg) {
  const count = cfg.sheet.getLastRow() - cfg.first + 1;
  if (count <= 0) return [];
  const rows = cfg.sheet.getRange(cfg.first, 1, count, cfg.width).getValues();
  const notes = cfg.mode === 'legacy-v12' ? cfg.sheet.getRange(cfg.first, 2, count, 1).getNotes() : [];
  const seen = new Set();
  return rows.flatMap(function (r, index) {
    if (r.every(v => v === '')) return [];
    const date = mkCellDay_(r[cfg.mode === 'legacy-v12' ? 1 : 0]);
    if (seen.has(date)) mkError_('DUPLICATE_DATE', 'Sheet có ngày công trùng: ' + date + '. Không tự gộp hoặc xóa dữ liệu.'); seen.add(date);
    let checkIn, checkOut, rest, status, updatedAt;
    if (cfg.mode === 'legacy-v12') {
      status = String(r[2]); updatedAt = mkUpdated_(r[8]);
      const isRest = ['Nghỉ', 'Nghỉ phép', 'Nghỉ lễ'].includes(status);
      const start = isRest ? null : mkClock_(r[3]), end = isRest ? null : mkClock_(r[4]);
      const metadata = isRest ? null : mkMetadata_(notes[index][0], updatedAt);
      if (metadata && ((metadata.checkIn ? mkClock_(new Date(metadata.checkIn)) : null) !== start || (metadata.checkOut ? mkClock_(new Date(metadata.checkOut)) : null) !== end || (metadata.checkIn && mkDay_(new Date(metadata.checkIn)) !== date))) mkError_('CONFLICT', 'Giờ trên Sheet khác metadata Android ở ngày ' + date + '. Kiểm tra và xác nhận lại ngày kết thúc ca trước khi sửa.');
      checkIn = metadata ? metadata.checkIn : start ? mkStamp_(date + 'T' + start + ':00+07:00') : null;
      checkOut = metadata ? metadata.checkOut : end ? mkStamp_(date + 'T' + end + ':00+07:00') : null;
      rest = metadata ? metadata.breakMinutes : 60;
      // Legacy overnight rows have no end date. Require explicit correction; never infer it.
      if (!metadata && checkIn && checkOut && Date.parse(checkOut) <= Date.parse(checkIn)) mkError_('LEGACY_OVERNIGHT', 'Ngày ' + date + ' thiếu ngày kết thúc ca. Cần bổ sung ngày rõ ràng qua công cụ migrateLegacyOvernight.');
    } else { checkIn = mkStamp_(r[1]); checkOut = mkStamp_(r[2]); rest = Number(r[3]); status = 'Đi làm'; updatedAt = mkUpdated_(r[6]); }
    mkBreak_(rest);
    if (checkOut && !checkIn) mkError_('DATA', 'Ngày ' + date + ' có check-out nhưng thiếu check-in.');
    return [{ date: date, checkIn: checkIn, checkOut: checkOut, breakMinutes: rest, workingHours: mkHours_(checkIn, checkOut, rest), status: status, updatedAt: updatedAt }];
  });
}
function mkWrite_(cfg, action, p, requestId) {
  const date = mkDate_(p.date), records = mkRead_(cfg), existing = records.find(r => r.date === date), now = new Date();
  const rawRows = cfg.sheet.getLastRow() >= cfg.first ? cfg.sheet.getRange(cfg.first, 1, cfg.sheet.getLastRow() - cfg.first + 1, cfg.width).getValues() : [];
  const index = rawRows.findIndex(r => r.some(v => v !== '') && mkCellDay_(r[cfg.mode === 'legacy-v12' ? 1 : 0]) === date);
  const row = index < 0 ? Math.max(cfg.first, cfg.sheet.getLastRow() + 1) : index + cfg.first;
  const old = index < 0 ? null : rawRows[index];
  const previousMeta = cfg.mode === 'legacy-v12' && old ? mkMetadata_(cfg.sheet.getRange(row, 2).getNote(), mkUpdated_(old[8])) : null;
  const previousId = cfg.mode === 'legacy-v12' ? previousMeta && previousMeta.requestId : old && old[7];
  // Idempotency is persisted with the record, so a lost response cannot append a duplicate day.
  if (previousId === requestId && existing) return existing;
  if (existing && !['Đi làm', 'Đi làm chủ nhật', 'Đi làm ngày lễ'].includes(existing.status)) mkError_('REST_DAY', 'Ngày này được đánh dấu nghỉ. Sửa trạng thái trên Web App trước.');
  let checkIn = existing ? existing.checkIn : null, checkOut = existing ? existing.checkOut : null;
  const rest = mkBreak_(p.breakMinutes);
  if (action === 'checkIn') {
    if (date !== mkDay_(now)) mkError_('DATE_CHANGED', 'Ngày máy chủ đã thay đổi. Hãy tải lại.');
    if (checkIn) mkError_('ALREADY_CHECKED_IN', 'Ngày này đã check-in. Hãy tải lại.');
    if (records.some(r => r.checkIn && !r.checkOut)) mkError_('OPEN_SHIFT', 'Có ca chưa check-out. Hãy hoàn tất hoặc chỉnh sửa ca đó.');
    checkIn = mkRound_(now);
  } else if (action === 'checkOut') {
    if (!checkIn || checkOut) mkError_('INVALID_STATE', 'Cần check-in trước hoặc ca đã check-out. Hãy tải lại.');
    checkOut = mkRound_(now);
  } else {
    if (typeof p.expectedUpdatedAt !== 'string' || p.expectedUpdatedAt !== (existing ? existing.updatedAt : '')) mkError_('CONFLICT', 'Dữ liệu đã thay đổi trên thiết bị khác. Hãy tải lại trước khi sửa.');
    checkIn = mkStamp_(p.checkIn); checkOut = mkStamp_(p.checkOut);
    if (!checkIn || mkDay_(new Date(checkIn)) !== date) mkError_('VALIDATION', 'Check-in phải thuộc ngày công.');
    if (Date.parse(checkIn) > now.getTime() || (checkOut && Date.parse(checkOut) > now.getTime())) mkError_('VALIDATION', 'Không chấm công trước thời gian hiện tại.');
  }
  const hours = mkHours_(checkIn, checkOut, rest), updatedAt = now.toISOString();
  const result = { date: date, checkIn: checkIn, checkOut: checkOut, breakMinutes: rest, workingHours: hours, status: existing ? existing.status : 'Đi làm', updatedAt: updatedAt };
  if (cfg.mode === 'legacy-v12') {
    // Preserve A (id), B (date), C (status), H (user note); refuse formula overwrites.
    const formulas = cfg.sheet.getRange(row, 4, 1, 4).getFormulas()[0];
    if (formulas.some(Boolean) || cfg.sheet.getRange(row, 9).getFormula()) mkError_('FORMULA', 'Ô chấm công chứa công thức. Không ghi đè.');
    const clockFraction = s => s ? (Number(Utilities.formatDate(new Date(s), MK_TZ, 'HH')) * 60 + Number(Utilities.formatDate(new Date(s), MK_TZ, 'mm'))) / 1440 : '';
    if (!old) cfg.sheet.getRange(row, 1, 1, 3).setValues([[Utilities.getUuid(), new Date(date + 'T12:00:00+07:00'), 'Đi làm']]);
    let base = 8;
    const configSheet = cfg.sheet.getParent().getSheetByName('Cau_hinh');
    if (configSheet) { const value = Number(configSheet.getRange('B5').getValue()); if (Number.isFinite(value) && value > 0) base = value; }
    const note = cfg.sheet.getRange(row, 2).getNote(); const idx = note.lastIndexOf(MK_NOTE_MARKER);
    // Metadata first: final row UpdatedAt commits it. Repeating same request is safe after a partial failure.
    cfg.sheet.getRange(row, 2).setNote((idx >= 0 ? note.slice(0, idx) : note) + MK_NOTE_MARKER + JSON.stringify(Object.assign({}, result, { requestId: requestId })));
    cfg.sheet.getRange(row, 4, 1, 4).setValues([[clockFraction(checkIn), clockFraction(checkOut), hours ? Math.max(0, hours - base) / 24 : '', hours ? hours / 24 : '']]);
    cfg.sheet.getRange(row, 9).setValue(now);
  } else {
    if (cfg.sheet.getRange(row, 1, 1, 8).getFormulas()[0].some(Boolean)) mkError_('FORMULA', 'Bản ghi có công thức. Không ghi đè.');
    cfg.sheet.getRange(row, 1, 1, 8).setValues([[date, checkIn || '', checkOut || '', rest, hours === null ? '' : hours, old ? old[5] : now, now, requestId]]);
  }
  SpreadsheetApp.flush(); return result;
}
/** Optional read helper for patched Web App. Column G is the shared net duration. */
function mkLegacyHoursForRow_(r) {
  if (!['Đi làm', 'Đi làm chủ nhật', 'Đi làm ngày lễ'].includes(String(r[2]))) return 0;
  const stored = r[6] instanceof Date ? Number(Utilities.formatDate(r[6], MK_TZ, 'HH')) + Number(Utilities.formatDate(r[6], MK_TZ, 'mm')) / 60 : Number(r[6]) * 24;
  if (r[3] !== '' && r[4] !== '' && Number.isFinite(stored) && stored > 0) return stored;
  return 0;
}
