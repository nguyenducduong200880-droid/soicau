// Logic điều khiển trang Quản trị & Cấu hình (admin.html)

const MANUAL_PRIZE_FIELDS = [
  { key: 'db', label: 'Đặc biệt (G.ĐB)', placeholder: 'VD: 92737', hint: 'Thường 1 số (5 chữ số)' },
  { key: 'g1', label: 'Giải nhất (G.1)', placeholder: 'VD: 56687', hint: 'Thường 1 số (5 chữ số)' },
  { key: 'g2', label: 'Giải nhì (G.2)', placeholder: 'VD: 58815, 04472', hint: 'Thường 2 số (5 chữ số)' },
  { key: 'g3', label: 'Giải ba (G.3)', placeholder: 'VD: 27500, 90597, 19354, 43440, 19494, 20408', hint: 'Thường 6 số (5 chữ số)' },
  { key: 'g4', label: 'Giải tư (G.4)', placeholder: 'VD: 9669, 7662, 5206, 5601', hint: 'Thường 4 số (4 chữ số)' },
  { key: 'g5', label: 'Giải năm (G.5)', placeholder: 'VD: 5703, 7584, 6889, 9429, 3816, 1871', hint: 'Thường 6 số (4 chữ số)' },
  { key: 'g6', label: 'Giải sáu (G.6)', placeholder: 'VD: 648, 840, 771', hint: 'Thường 3 số (3 chữ số)' },
  { key: 'g7', label: 'Giải bảy (G.7)', placeholder: 'VD: 67, 64, 92, 33', hint: 'Thường 4 số (2 chữ số)' }
];

function escapeHtmlAdmin(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showAdminBanner(type, message) {
  const el = document.getElementById('adminActionBanner');
  if (!el) return;
  const styles = {
    info: 'border-blue-300 bg-blue-50 text-blue-900',
    success: 'border-green-400 bg-green-50 text-green-900',
    warn: 'border-amber-400 bg-amber-50 text-amber-900',
    error: 'border-red-400 bg-red-50 text-red-900'
  };
  el.className = `border px-3 py-2 text-xs font-semibold rounded ${styles[type] || styles.info}`;
  el.textContent = message;
  el.classList.remove('hidden');
}

function formatTimestampVn(ts) {
  if (!ts) return '--';
  const dt = new Date(Number(ts));
  if (Number.isNaN(dt.getTime())) return String(ts);
  try {
    return dt.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (err) {
    return dt.toLocaleString('vi-VN');
  }
}

function getTodayVietnamIsoDate() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = {};
    parts.forEach(p => { map[p.type] = p.value; });
    if (map.year && map.month && map.day) {
      return `${map.year}-${map.month}-${map.day}`;
    }
  } catch (err) {}
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function renderDefaultBackendSnippet() {
  const pre = document.getElementById('adminConfigSnippet');
  if (!pre) return;
  const gasUrl = normalizeBackendUrl(document.getElementById('adminGasApiUrl')?.value || '');
  const rtdbUrl = normalizeBackendUrl(document.getElementById('adminFirebaseRtdbUrl')?.value || '');
  const syncMode = document.getElementById('adminSyncMode')?.value === 'rtdb' ? 'rtdb' : 'gas';

  pre.textContent = [
    'const DEFAULT_BACKEND_CONFIG = {',
    `  gasApiUrl: '${gasUrl.replace(/'/g, "\\'")}',`,
    `  firebaseRtdbUrl: '${rtdbUrl.replace(/'/g, "\\'")}',`,
    `  syncMode: '${syncMode}'`,
    '};'
  ].join('\n');
}

function copyDefaultBackendSnippet() {
  const pre = document.getElementById('adminConfigSnippet');
  if (!pre) return;
  const text = pre.textContent || '';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showAdminBanner('success', 'Đã copy đoạn mã DEFAULT_BACKEND_CONFIG! Bạn có thể dán vào js/config.js.'))
      .catch(() => showAdminBanner('info', 'Hãy bôi đen và copy đoạn mã trong khung phía trên.'));
  } else {
    showAdminBanner('info', 'Hãy bôi đen và copy đoạn mã trong khung phía trên.');
  }
}

function toggleAdminTokenVisibility() {
  const input = document.getElementById('adminTokenInput');
  const btn = document.getElementById('adminToggleTokenBtn');
  if (!input || !btn) return;
  const isPwd = input.type === 'password';
  input.type = isPwd ? 'text' : 'password';
  btn.textContent = isPwd ? 'Ẩn' : 'Hiện';
}

function loadLocalConfigIntoForm() {
  const cfg = getBackendConfig();
  const token = getStoredAdminToken();

  const gasEl = document.getElementById('adminGasApiUrl');
  const rtdbEl = document.getElementById('adminFirebaseRtdbUrl');
  const modeEl = document.getElementById('adminSyncMode');
  const tokenEl = document.getElementById('adminTokenInput');
  const badgeEl = document.getElementById('adminConfigBadge');

  if (gasEl) gasEl.value = cfg.gasApiUrl || '';
  if (rtdbEl) rtdbEl.value = cfg.firebaseRtdbUrl || '';
  if (modeEl) modeEl.value = cfg.syncMode || 'gas';
  if (tokenEl) tokenEl.value = token || '';

  if (badgeEl) {
    const activeUrl = cfg.syncMode === 'rtdb' ? cfg.firebaseRtdbUrl : cfg.gasApiUrl;
    badgeEl.textContent = activeUrl
      ? `Chế độ: ${cfg.syncMode.toUpperCase()}`
      : 'Chưa cấu hình URL';
  }

  renderDefaultBackendSnippet();
}

function readFormBackendSettings() {
  return {
    gasApiUrl: normalizeBackendUrl(document.getElementById('adminGasApiUrl')?.value || ''),
    firebaseRtdbUrl: normalizeBackendUrl(document.getElementById('adminFirebaseRtdbUrl')?.value || ''),
    syncMode: document.getElementById('adminSyncMode')?.value === 'rtdb' ? 'rtdb' : 'gas',
    adminToken: String(document.getElementById('adminTokenInput')?.value || '').trim()
  };
}

function handleSaveLocalConfigSubmit(e) {
  e.preventDefault();
  const form = readFormBackendSettings();

  if (form.gasApiUrl && !/^https?:\/\/.+/i.test(form.gasApiUrl)) {
    showAdminBanner('error', 'GAS Web App URL phải bắt đầu bằng https:// hoặc http://.');
    return;
  }
  if (form.firebaseRtdbUrl && !/^https?:\/\/.+/i.test(form.firebaseRtdbUrl)) {
    showAdminBanner('error', 'Firebase RTDB URL phải bắt đầu bằng https:// hoặc http://.');
    return;
  }

  saveBackendConfig({
    gasApiUrl: form.gasApiUrl,
    firebaseRtdbUrl: form.firebaseRtdbUrl,
    syncMode: form.syncMode
  });
  saveStoredAdminToken(form.adminToken);
  loadLocalConfigIntoForm();
  showAdminBanner('success', 'Đã lưu cấu hình Backend & Admin Token vào localStorage trên trình duyệt này.');
}

function resetAdminLocalSettings() {
  clearStoredBackendConfig();
  loadLocalConfigIntoForm();
  showAdminBanner('info', 'Đã xóa cấu hình ghi đè trên localStorage và khôi phục theo DEFAULT_BACKEND_CONFIG.');
}

// BẮT BUỘC dùng Content-Type: text/plain;charset=utf-8 để tránh CORS preflight trên Google Apps Script
async function callGasAdminPost(action, extraPayload = {}) {
  const form = readFormBackendSettings();
  const cfg = getBackendConfig();
  const gasUrl = form.gasApiUrl || cfg.gasApiUrl;
  const adminToken = form.adminToken || getStoredAdminToken();

  if (!gasUrl) {
    throw new Error('Vui lòng nhập GAS Web App URL trước khi thao tác quản trị.');
  }
  if (!adminToken) {
    throw new Error('Vui lòng nhập Admin Token để xác thực với GAS.');
  }

  const bodyObj = Object.assign({}, extraPayload, {
    adminToken,
    action
  });

  const res = await fetch(gasUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify(bodyObj)
  });

  if (!res.ok) {
    throw new Error(`GAS trả về HTTP ${res.status}`);
  }
  const json = await res.json();
  if (!json || json.ok === false) {
    throw new Error((json && (json.error || json.message)) || `Thao tác ${action} thất bại.`);
  }
  return json;
}

async function testBackendConnection() {
  const form = readFormBackendSettings();
  const gasUrl = form.gasApiUrl || getBackendConfig().gasApiUrl;
  const rtdbUrl = form.firebaseRtdbUrl || getBackendConfig().firebaseRtdbUrl;

  if (!gasUrl && !rtdbUrl) {
    showAdminBanner('warn', 'Chưa nhập GAS Web App URL hoặc Firebase RTDB URL để kiểm tra.');
    return;
  }

  showAdminBanner('info', 'Đang kiểm tra kết nối...');
  const messages = [];

  try {
    if (gasUrl) {
      const sep = gasUrl.includes('?') ? '&' : '?';
      const gasRes = await fetch(`${gasUrl}${sep}action=ping`, { cache: 'no-store' });
      if (!gasRes.ok) throw new Error(`GAS HTTP ${gasRes.status}`);
      const gasData = await gasRes.json();
      if (!gasData || gasData.ok === false) {
        throw new Error((gasData && gasData.error) || 'GAS ping thất bại');
      }
      messages.push(`GAS OK (${gasData.service || 'xtd-gas-api'}, v${gasData.version || '1.0'})`);
    }

    if (rtdbUrl) {
      const rtdbRes = await fetch(`${rtdbUrl}/lottery/xsmb/meta.json`, { cache: 'no-store' });
      if (!rtdbRes.ok) throw new Error(`RTDB HTTP ${rtdbRes.status}`);
      const meta = await rtdbRes.json();
      messages.push(`RTDB OK (latestDate: ${(meta && meta.latestDate) || 'chưa có'})`);
    }

    const badgeEl = document.getElementById('adminConfigBadge');
    if (badgeEl) badgeEl.textContent = 'Kết nối OK';
    showAdminBanner('success', `Kiểm tra thành công: ${messages.join(' • ')}`);
  } catch (err) {
    const badgeEl = document.getElementById('adminConfigBadge');
    if (badgeEl) badgeEl.textContent = 'Lỗi kết nối';
    showAdminBanner('error', `Không kết nối được: ${err && err.message ? err.message : err}`);
  }
}

function renderModulesCheckboxes(selectedIds) {
  const container = document.getElementById('remoteModulesContainer');
  if (!container) return;

  const catalog = Array.isArray(XTD_MODULES_CATALOG) ? XTD_MODULES_CATALOG : [];
  const selectedSet = Array.isArray(selectedIds) && selectedIds.length > 0
    ? new Set(selectedIds)
    : new Set(catalog.map(m => m.id));

  container.innerHTML = catalog.map(mod => {
    const checked = selectedSet.has(mod.id) ? 'checked' : '';
    return `
      <label class="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#d84315]">
        <input type="checkbox" name="enabledModuleItem" value="${escapeHtmlAdmin(mod.id)}" ${checked} class="accent-[#e64a19]">
        <span>${escapeHtmlAdmin(mod.label)}</span>
      </label>
    `;
  }).join('');
}

function toggleAllModulesSelection(checked) {
  document.querySelectorAll('input[name="enabledModuleItem"]').forEach(cb => {
    cb.checked = Boolean(checked);
  });
}

function renderLogsTable(logsInput) {
  const tbody = document.getElementById('overviewLogsBody');
  if (!tbody) return;

  let rows = [];
  if (Array.isArray(logsInput)) {
    rows = logsInput.slice();
  } else if (logsInput && typeof logsInput === 'object') {
    rows = Object.entries(logsInput).map(([key, val]) => Object.assign({ key }, val || {}));
    rows.sort((a, b) => String(b.key || '').localeCompare(String(a.key || '')));
  }

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="px-3 py-3 text-center text-slate-500">Chưa có nhật ký crawl nào trên /logs/xsmb_crawler.</td></tr>';
    return;
  }

  const badgeColors = {
    success: 'bg-green-100 text-green-800 border-green-300',
    manual: 'bg-blue-100 text-blue-800 border-blue-300',
    deferred: 'bg-amber-100 text-amber-800 border-amber-300',
    pending: 'bg-orange-100 text-orange-800 border-orange-300',
    skipped: 'bg-slate-100 text-slate-700 border-slate-300',
    error: 'bg-red-100 text-red-800 border-red-300'
  };

  tbody.innerHTML = rows.map(item => {
    const st = String(item.status || '--');
    const cls = badgeColors[st] || 'bg-slate-100 text-slate-800 border-slate-300';
    return `
      <tr class="hover:bg-orange-50/40">
        <td class="border-t border-r border-[#dcdcdc] px-2 py-1.5 font-mono font-semibold">${escapeHtmlAdmin(item.key || '--')}</td>
        <td class="border-t border-r border-[#dcdcdc] px-2 py-1.5">
          <span class="inline-block border px-1.5 py-0.5 rounded text-[11px] font-bold ${cls}">${escapeHtmlAdmin(st)}</span>
        </td>
        <td class="border-t border-r border-[#dcdcdc] px-2 py-1.5 text-center">${escapeHtmlAdmin(item.totalNumbers ?? 0)}</td>
        <td class="border-t border-r border-[#dcdcdc] px-2 py-1.5">${escapeHtmlAdmin(item.source || '--')}</td>
        <td class="border-t border-r border-[#dcdcdc] px-2 py-1.5">${escapeHtmlAdmin(item.message || '--')}</td>
        <td class="border-t border-[#dcdcdc] px-2 py-1.5 whitespace-nowrap">${escapeHtmlAdmin(formatTimestampVn(item.at))}</td>
      </tr>
    `;
  }).join('');
}

function applyAdminOverviewToUI(data) {
  const meta = data.meta || {};
  const xsmbCfg = (data.config && data.config.xsmb) || data.configXsmb || {};
  const publicCfg = (data.config && data.config.public) || data.configPublic || {};

  const metaDateEl = document.getElementById('overviewMetaLatestDate');
  const metaDetailEl = document.getElementById('overviewMetaDetail');
  if (metaDateEl) metaDateEl.textContent = meta.latestDate || 'Chưa có';
  if (metaDetailEl) {
    metaDetailEl.textContent = `Key: ${meta.latestKey || '--'} • Cập nhật: ${formatTimestampVn(meta.updatedAt)}`;
  }

  const crawlStateEl = document.getElementById('overviewCrawlState');
  const crawlDetailEl = document.getElementById('overviewCrawlDetail');
  if (crawlStateEl) {
    crawlStateEl.textContent = xsmbCfg.enabled === false ? 'Đang TẮT' : 'Đang BẬT';
    crawlStateEl.className = xsmbCfg.enabled === false
      ? 'text-sm font-bold text-[#d50000] mt-1'
      : 'text-sm font-bold text-[#2e7d32] mt-1';
  }
  if (crawlDetailEl) {
    crawlDetailEl.textContent = `Sau ${xsmbCfg.crawlAfter || '18:40'} • ${xsmbCfg.sourceUrl || 'http://xosothudo.com.vn/'}`;
  }

  const sourceUrlInput = document.getElementById('remoteSourceUrl');
  const crawlAfterInput = document.getElementById('remoteCrawlAfter');
  const enabledInput = document.getElementById('remoteCrawlEnabled');
  if (sourceUrlInput && xsmbCfg.sourceUrl) sourceUrlInput.value = xsmbCfg.sourceUrl;
  if (crawlAfterInput && xsmbCfg.crawlAfter) crawlAfterInput.value = xsmbCfg.crawlAfter;
  if (enabledInput && xsmbCfg.enabled !== undefined) enabledInput.checked = Boolean(xsmbCfg.enabled);

  if (Array.isArray(publicCfg.enabledModules)) {
    renderModulesCheckboxes(publicCfg.enabledModules);
  }

  renderLogsTable(data.logs);
}

async function loadAdminOverview() {
  showAdminBanner('info', 'Đang tải trạng thái tổng quan từ GAS...');
  try {
    const data = await callGasAdminPost('getAdminOverview');
    applyAdminOverviewToUI(data);
    showAdminBanner('success', `Đã tải tổng quan thành công! Kỳ mới nhất trên Firebase: ${(data.meta && data.meta.latestDate) || '--'}.`);
  } catch (err) {
    showAdminBanner('error', `Lỗi tải tổng quan: ${err && err.message ? err.message : err}`);
  }
}

async function triggerRemoteCrawl() {
  const btn = document.getElementById('btnTriggerCrawl');
  if (btn) btn.disabled = true;
  showAdminBanner('info', 'Đang gửi lệnh lấy kết quả XSMB mới nhất qua GAS...');
  try {
    const result = await callGasAdminPost('triggerCrawl');
    const summary = result.message || `Đã lấy kỳ ${result.date || result.key || ''}`;
    showAdminBanner('success', `Lấy kết quả thành công: ${summary}`);
    await loadAdminOverview();
    await refreshLocalIndexedDbInfo();
  } catch (err) {
    showAdminBanner('error', `Không lấy được kết quả: ${err && err.message ? err.message : err}`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function saveRemoteConfig(e) {
  e.preventDefault();
  const btn = document.getElementById('btnSaveRemoteConfig');
  const sourceUrl = String(document.getElementById('remoteSourceUrl')?.value || '').trim();
  const crawlAfter = String(document.getElementById('remoteCrawlAfter')?.value || '').trim();
  const enabled = Boolean(document.getElementById('remoteCrawlEnabled')?.checked);
  const enabledModules = Array.from(document.querySelectorAll('input[name="enabledModuleItem"]:checked'))
    .map(cb => cb.value);

  if (!/^https?:\/\/.+/i.test(sourceUrl)) {
    showAdminBanner('error', 'URL nguồn phải bắt đầu bằng http:// hoặc https://.');
    return;
  }
  if (!/^\d{1,2}:\d{2}$/.test(crawlAfter)) {
    showAdminBanner('error', 'Giờ crawlAfter phải có định dạng HH:mm (ví dụ 18:40).');
    return;
  }
  if (enabledModules.length === 0) {
    showAdminBanner('warn', 'Cần bật ít nhất 1 chuyên mục hiển thị.');
    return;
  }

  if (btn) btn.disabled = true;
  showAdminBanner('info', 'Đang lưu cấu hình lên Firebase qua GAS...');
  try {
    await callGasAdminPost('updateConfig', {
      config: {
        xsmb: { sourceUrl, crawlAfter, enabled },
        public: { enabledModules }
      }
    });
    showAdminBanner('success', 'Đã lưu cấu hình nguồn & chuyên mục lên Firebase thành công!');
    await loadAdminOverview();
  } catch (err) {
    showAdminBanner('error', `Lỗi lưu cấu hình: ${err && err.message ? err.message : err}`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderManualPrizeInputs() {
  const grid = document.getElementById('manualPrizesGrid');
  if (!grid) return;

  grid.innerHTML = MANUAL_PRIZE_FIELDS.map(f => `
    <div class="border border-[#dcdcdc] bg-[#fafafa] p-2 rounded">
      <div class="flex items-center justify-between mb-1">
        <label for="manualPrize_${f.key}" class="font-bold text-[#333]">${escapeHtmlAdmin(f.label)}</label>
        <span id="manualCount_${f.key}" class="text-[11px] font-bold text-slate-500">0 số</span>
      </div>
      <input
        type="text"
        id="manualPrize_${f.key}"
        oninput="updateManualPrizeCount('${f.key}')"
        placeholder="${escapeHtmlAdmin(f.placeholder)}"
        required
        class="w-full border border-slate-400 bg-white px-2 py-1 rounded font-mono text-xs focus:outline-none focus:border-[#e64a19]"
      >
      <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtmlAdmin(f.hint)}</div>
    </div>
  `).join('');
}

function updateManualPrizeCount(prizeKey) {
  const input = document.getElementById(`manualPrize_${prizeKey}`);
  const countEl = document.getElementById(`manualCount_${prizeKey}`);
  if (!input || !countEl) return;
  const nums = normalizePrizeGroupValues(input.value);
  countEl.textContent = `${nums.length} số`;
  countEl.className = nums.length > 0
    ? 'text-[11px] font-bold text-[#2e7d32]'
    : 'text-[11px] font-bold text-slate-500';
}

function parseIsoDateToDmyAndKey(isoStr) {
  const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return {
    key: `${m[1]}${m[2]}${m[3]}`,
    date: `${m[3]}/${m[2]}/${m[1]}`
  };
}

function updateManualDrawDatePreview() {
  const input = document.getElementById('manualDrawDate');
  const preview = document.getElementById('manualDrawDatePreview');
  if (!input || !preview) return;
  const parsed = parseIsoDateToDmyAndKey(input.value);
  preview.textContent = parsed
    ? `Định dạng lưu: ${parsed.date} (key: ${parsed.key})`
    : 'Vui lòng chọn ngày hợp lệ';
}

function clearManualDrawForm() {
  const khEl = document.getElementById('manualKyHieu');
  if (khEl) khEl.value = '';
  MANUAL_PRIZE_FIELDS.forEach(f => {
    const input = document.getElementById(`manualPrize_${f.key}`);
    if (input) input.value = '';
    updateManualPrizeCount(f.key);
  });
}

async function submitManualDraw(e) {
  e.preventDefault();
  const dateInput = document.getElementById('manualDrawDate');
  const dateInfo = parseIsoDateToDmyAndKey(dateInput ? dateInput.value : '');
  if (!dateInfo) {
    showAdminBanner('error', 'Vui lòng chọn ngày mở thưởng hợp lệ.');
    return;
  }

  const prizes = {};
  for (let i = 0; i < MANUAL_PRIZE_FIELDS.length; i++) {
    const f = MANUAL_PRIZE_FIELDS[i];
    const rawVal = document.getElementById(`manualPrize_${f.key}`)?.value || '';
    const tokens = rawVal.split(/[\s,;|\-]+/).map(s => s.trim()).filter(Boolean);
    if (tokens.length === 0) {
      showAdminBanner('error', `${f.label} đang để trống.`);
      return;
    }
    const invalidToken = tokens.find(t => !/^\d+$/.test(t));
    if (invalidToken) {
      showAdminBanner('error', `${f.label} chứa giá trị không phải chữ số: "${invalidToken}".`);
      return;
    }
    prizes[f.key] = tokens;
  }

  const kyHieuRaw = String(document.getElementById('manualKyHieu')?.value || '').trim();
  const kyHieu = kyHieuRaw ? (kyHieuRaw.match(/[A-Za-z0-9-]+/g) || []) : [];

  const btn = document.getElementById('btnSaveManualDraw');
  if (btn) btn.disabled = true;
  showAdminBanner('info', `Đang lưu kỳ quay ngày ${dateInfo.date} lên Firebase qua GAS...`);

  try {
    const res = await callGasAdminPost('saveManualDraw', {
      date: dateInfo.date,
      key: dateInfo.key,
      prizes,
      kyHieu
    });

    // Cập nhật luôn vào IndexedDB cục bộ nếu trình duyệt đang lưu kho dữ liệu nền
    try {
      const idbData = await loadFromXtdIDB();
      if (Array.isArray(idbData) && idbData.length > 0) {
        const localDraw = normalizeRemoteDrawToLocal({
          date: dateInfo.date,
          key: dateInfo.key,
          prizes,
          kyHieu
        }, dateInfo.key);
        if (localDraw) {
          const merged = mergeHistoryRecords(idbData, [localDraw]);
          await saveToXtdIDB(merged);
        }
      }
    } catch (idbErr) {}

    showAdminBanner('success', `Đã lưu kỳ quay ngày ${res.date || dateInfo.date} (key ${res.key || dateInfo.key}) thành công!`);
    await loadAdminOverview();
    await refreshLocalIndexedDbInfo();
  } catch (err) {
    showAdminBanner('error', `Lỗi lưu kỳ quay thủ công: ${err && err.message ? err.message : err}`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function refreshLocalIndexedDbInfo() {
  const titleEl = document.getElementById('overviewLocalLatest');
  const detailEl = document.getElementById('overviewLocalDetail');
  if (!titleEl || !detailEl) return;

  try {
    const idbData = await loadFromXtdIDB();
    if (Array.isArray(idbData) && idbData.length > 0) {
      const sorted = idbData.slice().sort((a, b) => parseDateSortableKey(a.date) - parseDateSortableKey(b.date));
      const latest = sorted[sorted.length - 1];
      titleEl.textContent = latest ? latest.date : '--';
      detailEl.textContent = `Tổng ${sorted.length.toLocaleString('vi-VN')} kỳ đang lưu trong IndexedDB`;
    } else {
      titleEl.textContent = 'Chưa nạp IndexedDB';
      detailEl.textContent = 'Mở trang chủ index.html để tự động nạp data/xsmb_8nam.json';
    }
  } catch (err) {
    titleEl.textContent = 'Không đọc được';
    detailEl.textContent = err && err.message ? err.message : '';
  }
}

function initAdminPage() {
  if (typeof startXtdClock === 'function') {
    startXtdClock();
  }
  loadLocalConfigIntoForm();
  renderModulesCheckboxes();
  renderManualPrizeInputs();

  const dateInput = document.getElementById('manualDrawDate');
  if (dateInput) {
    dateInput.value = getTodayVietnamIsoDate();
    updateManualDrawDatePreview();
  }

  ['adminGasApiUrl', 'adminFirebaseRtdbUrl', 'adminSyncMode'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', renderDefaultBackendSnippet);
      el.addEventListener('change', renderDefaultBackendSnippet);
    }
  });

  refreshLocalIndexedDbInfo();

  const cfg = getBackendConfig();
  const token = getStoredAdminToken();
  if (cfg.gasApiUrl && token) {
    loadAdminOverview();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminPage);
} else {
  initAdminPage();
}
