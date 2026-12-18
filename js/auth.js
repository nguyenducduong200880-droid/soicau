// Khóa bảo vệ chống bấm nhầm cho các nút chức năng trên header (xác thực qua ADMIN_TOKEN trên GAS)

const HEADER_UNLOCK_SESSION_KEY = 'xtd_header_unlocked_v1';
let pendingHeaderAction = null;
let isHeaderAuthChecking = false;

function isHeaderActionsUnlocked() {
  try {
    return sessionStorage.getItem(HEADER_UNLOCK_SESSION_KEY) === '1';
  } catch (err) {
    return false;
  }
}

function setHeaderActionsUnlocked(unlocked) {
  try {
    if (unlocked) {
      sessionStorage.setItem(HEADER_UNLOCK_SESSION_KEY, '1');
    } else {
      sessionStorage.removeItem(HEADER_UNLOCK_SESSION_KEY);
    }
  } catch (err) {}
  updateHeaderLockIndicator();
}

function updateHeaderLockIndicator() {
  const lockedLabel = document.getElementById('xtdHeaderLockStatus');
  const lockBtn = document.getElementById('xtdHeaderRelockBtn');
  const unlocked = isHeaderActionsUnlocked();

  if (lockedLabel) {
    lockedLabel.textContent = unlocked ? '🔓 Đã mở khóa' : '🔒 Nút đang khóa';
    lockedLabel.className = unlocked
      ? 'text-[11px] font-semibold text-[#2e7d32]'
      : 'text-[11px] font-semibold text-[#bf360c]';
  }
  if (lockBtn) {
    lockBtn.classList.toggle('hidden', !unlocked);
  }
}

function relockHeaderActions() {
  setHeaderActionsUnlocked(false);
  if (typeof updateSyncStatusUI === 'function') {
    updateSyncStatusUI('idle', 'Đã khóa lại các nút chức năng');
  }
}

function executeHeaderActionByName(actionName, fromAsyncUnlock = false) {
  if (actionName === 'import-json') {
    const input = document.getElementById('xtdJsonFileInput');
    if (input) {
      input.click();
      if (fromAsyncUnlock && typeof updateSyncStatusUI === 'function') {
        updateSyncStatusUI('ok', 'Đã mở khóa — nếu hộp thoại chọn file chưa mở, bấm lại nút Nạp JSON');
      }
    }
    return;
  }
  if (actionName === 'update-modal') {
    if (typeof openXtdUpdateModal === 'function') {
      openXtdUpdateModal();
      if (fromAsyncUnlock && typeof updateSyncStatusUI === 'function') {
        updateSyncStatusUI('ok', 'Đã mở khóa — nếu hộp thoại chọn file chưa mở, bấm lại nút Cập nhật');
      }
    }
    return;
  }
  if (actionName === 'manual-sync') {
    if (typeof manualSyncFromHeader === 'function') {
      manualSyncFromHeader();
    }
    return;
  }
  if (actionName === 'export-json') {
    if (typeof openXtdExportModal === 'function') {
      openXtdExportModal();
    }
    return;
  }
  if (actionName === 'open-admin') {
    window.location.href = 'admin.html';
  }
}

function guardHeaderAction(actionName) {
  if (isHeaderActionsUnlocked()) {
    executeHeaderActionByName(actionName, false);
    return;
  }
  openHeaderPasswordModal(actionName);
}

function guardHeaderLink(event, actionName) {
  if (isHeaderActionsUnlocked()) {
    return true;
  }
  if (event) event.preventDefault();
  openHeaderPasswordModal(actionName || 'open-admin');
  return false;
}

function openHeaderPasswordModal(actionName) {
  pendingHeaderAction = actionName || null;
  const modal = document.getElementById('xtdAuthModal');
  const input = document.getElementById('xtdAuthPasswordInput');
  const errEl = document.getElementById('xtdAuthErrorMsg');
  const submitBtn = document.getElementById('xtdAuthSubmitBtn');

  if (!modal) return;
  if (errEl) {
    errEl.textContent = '';
    errEl.classList.add('hidden');
  }
  if (submitBtn) submitBtn.disabled = false;

  if (input) {
    const savedToken = (typeof getStoredAdminToken === 'function') ? getStoredAdminToken() : '';
    input.value = savedToken || '';
    input.type = 'password';
  }
  const toggleBtn = document.getElementById('xtdAuthTogglePwdBtn');
  if (toggleBtn) toggleBtn.textContent = 'Hiện';

  modal.classList.remove('hidden');
  modal.classList.add('flex');

  setTimeout(() => {
    if (input) {
      input.focus();
      input.select();
    }
  }, 50);
}

function closeHeaderPasswordModal() {
  pendingHeaderAction = null;
  const modal = document.getElementById('xtdAuthModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function toggleHeaderPasswordVisibility() {
  const input = document.getElementById('xtdAuthPasswordInput');
  const btn = document.getElementById('xtdAuthTogglePwdBtn');
  if (!input || !btn) return;
  const isPwd = input.type === 'password';
  input.type = isPwd ? 'text' : 'password';
  btn.textContent = isPwd ? 'Ẩn' : 'Hiện';
}

function showHeaderAuthError(msg) {
  const errEl = document.getElementById('xtdAuthErrorMsg');
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.classList.remove('hidden');
}

async function verifyAdminPasswordWithGas(candidateToken) {
  const cfg = (typeof getBackendConfig === 'function')
    ? getBackendConfig()
    : (typeof DEFAULT_BACKEND_CONFIG === 'object' ? DEFAULT_BACKEND_CONFIG : {});
  const gasUrl = String((cfg && cfg.gasApiUrl) || '').trim().replace(/\/+$/, '');

  if (!gasUrl) {
    throw new Error('Chưa cấu hình GAS Web App URL (gasApiUrl) để kiểm tra mật khẩu.');
  }

  // Dùng action getAdminOverview có sẵn trên Code.gs để so khớp ADMIN_TOKEN mà không cần sửa/deploy lại GAS
  const res = await fetch(gasUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      action: 'getAdminOverview',
      adminToken: candidateToken
    })
  });

  if (!res.ok) {
    throw new Error(`Máy chủ GAS trả về HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data || data.ok === false) {
    throw new Error((data && data.error) || 'Mật khẩu Admin Token không đúng.');
  }
  return true;
}

async function submitHeaderPasswordForm(event) {
  if (event) event.preventDefault();
  if (isHeaderAuthChecking) return;

  const input = document.getElementById('xtdAuthPasswordInput');
  const submitBtn = document.getElementById('xtdAuthSubmitBtn');
  const errEl = document.getElementById('xtdAuthErrorMsg');
  const password = String(input ? input.value : '').trim();

  if (!password) {
    showHeaderAuthError('Vui lòng nhập mật khẩu (Admin Token).');
    if (input) input.focus();
    return;
  }

  if (errEl) errEl.classList.add('hidden');
  isHeaderAuthChecking = true;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang kiểm tra...';
  }

  try {
    await verifyAdminPasswordWithGas(password);
    if (typeof saveStoredAdminToken === 'function') {
      saveStoredAdminToken(password);
    }
    setHeaderActionsUnlocked(true);

    const actionToRun = pendingHeaderAction;
    closeHeaderPasswordModal();
    if (actionToRun) {
      executeHeaderActionByName(actionToRun, true);
    }
  } catch (err) {
    showHeaderAuthError(err && err.message ? err.message : 'Xác thực mật khẩu thất bại.');
  } finally {
    isHeaderAuthChecking = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '🔓 Xác nhận mở khóa';
    }
  }
}

document.addEventListener('DOMContentLoaded', updateHeaderLockIndicator);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('xtdAuthModal');
    if (modal && !modal.classList.contains('hidden')) {
      closeHeaderPasswordModal();
    }
  }
});
