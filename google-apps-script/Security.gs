function mkAuthenticate_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!expected || expected.length < 32) mkError_('CONFIG', 'Máy chủ chưa có API_TOKEN đủ dài (ít nhất 32 ký tự).');
  if (typeof token !== 'string' || token.length > 512) mkError_('UNAUTHORIZED', 'Token không hợp lệ.');
  const a = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token), b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, expected);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) mkError_('UNAUTHORIZED', 'Token không hợp lệ.');
}
function mkLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) mkError_('BUSY', 'Đang có yêu cầu khác. Vui lòng tải lại.');
  try { return fn(); } finally { lock.releaseLock(); }
}
function mkRequestId_(id) { if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(id)) mkError_('VALIDATION', 'Request ID không hợp lệ.'); return id; }
