/** No doGet override: the existing HTML Web App stays available. */
function doPost(e) {
  let response;
  try {
    if (!e || !e.postData || e.postData.contents.length > 12000) mkError_('VALIDATION', 'Yêu cầu không hợp lệ.');
    let body; try { body = JSON.parse(e.postData.contents); } catch (_) { mkError_('VALIDATION', 'JSON không hợp lệ.'); }
    mkAuthenticate_(body.token);
    const data = mkLock_(function () { return mkRoute_(body.action, body.payload || {}, body.requestId); });
    response = { success: true, data: data };
  } catch (error) {
    response = { success: false, error: { code: error.code || 'SERVER', message: error.code ? error.message : 'Lỗi máy chủ. Kiểm tra cấu hình và quyền truy cập Google Sheets.' } };
  }
  return ContentService.createTextOutput(JSON.stringify(response)).setMimeType(ContentService.MimeType.JSON);
}
function mkRoute_(action, payload, requestId) {
  const cfg = mkConfig_();
  if (action === 'ping') return { version: '1.0', schema: cfg.mode, serverTime: new Date().toISOString() };
  if (action === 'getTodayAttendance') {
    const records = mkRead_(cfg), today = mkDay_(new Date());
    const open = records.filter(r => r.checkIn && !r.checkOut && Date.now() - Date.parse(r.checkIn) <= 86400000 && Date.parse(r.checkIn) <= Date.now());
    if (open.length > 1) mkError_('CONFLICT', 'Có nhiều ca chưa check-out. Hãy chỉnh sửa dữ liệu.');
    return { today: records.find(r => r.date === today) || null, active: open[0] || null };
  }
  if (action === 'getAttendanceByMonth') {
    if (typeof payload.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(payload.month)) mkError_('VALIDATION', 'Tháng không hợp lệ.');
    return mkRead_(cfg).filter(r => r.date.slice(0, 7) === payload.month).sort((a, b) => b.date.localeCompare(a.date));
  }
  if (['checkIn', 'checkOut', 'updateAttendance'].includes(action)) return mkWrite_(cfg, action, payload, mkRequestId_(requestId));
  mkError_('ACTION', 'API action không được hỗ trợ.');
}
