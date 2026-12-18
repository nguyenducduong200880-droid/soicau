// Đồng bộ tăng dần dữ liệu XSMB từ Google Apps Script (GAS) hoặc Firebase Realtime Database (RTDB)

const PRIZE_OBJECT_KEYS = ['db', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7'];
let isXtdSyncInFlight = false;

function normalizeBackendUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function getStoredBackendOverrides() {
  try {
    const raw = localStorage.getItem(BACKEND_CONFIG_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    return {};
  }
}

function getBackendConfig() {
  const saved = getStoredBackendOverrides();
  const def = (typeof DEFAULT_BACKEND_CONFIG === 'object' && DEFAULT_BACKEND_CONFIG) ? DEFAULT_BACKEND_CONFIG : {};
  const gasApiUrl = normalizeBackendUrl(saved.gasApiUrl || def.gasApiUrl || '');
  const firebaseRtdbUrl = normalizeBackendUrl(saved.firebaseRtdbUrl || def.firebaseRtdbUrl || '');
  const rawMode = saved.syncMode || def.syncMode || 'gas';
  const syncMode = rawMode === 'rtdb' ? 'rtdb' : 'gas';

  return {
    gasApiUrl,
    firebaseRtdbUrl,
    syncMode
  };
}

function saveBackendConfig(config) {
  const payload = {
    gasApiUrl: normalizeBackendUrl(config && config.gasApiUrl),
    firebaseRtdbUrl: normalizeBackendUrl(config && config.firebaseRtdbUrl),
    syncMode: (config && config.syncMode === 'rtdb') ? 'rtdb' : 'gas'
  };
  localStorage.setItem(BACKEND_CONFIG_STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

function clearStoredBackendConfig() {
  localStorage.removeItem(BACKEND_CONFIG_STORAGE_KEY);
  localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
}

function getStoredAdminToken() {
  try {
    return String(localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || '').trim();
  } catch (err) {
    return '';
  }
}

function saveStoredAdminToken(token) {
  const clean = String(token || '').trim();
  if (clean) {
    localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, clean);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  }
  return clean;
}

function normalizeDateString(rawDate, fallbackKey) {
  let dd = 0;
  let mm = 0;
  let yyyy = 0;

  if (typeof rawDate === 'string') {
    const trimmed = rawDate.trim();
    const dmyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const ymdDashMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const compactMatch = trimmed.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (dmyMatch) {
      dd = parseInt(dmyMatch[1], 10);
      mm = parseInt(dmyMatch[2], 10);
      yyyy = parseInt(dmyMatch[3], 10);
    } else if (ymdDashMatch) {
      yyyy = parseInt(ymdDashMatch[1], 10);
      mm = parseInt(ymdDashMatch[2], 10);
      dd = parseInt(ymdDashMatch[3], 10);
    } else if (compactMatch) {
      yyyy = parseInt(compactMatch[1], 10);
      mm = parseInt(compactMatch[2], 10);
      dd = parseInt(compactMatch[3], 10);
    }
  }

  if ((!dd || !mm || !yyyy) && fallbackKey) {
    const keyMatch = String(fallbackKey).trim().match(/^(\d{4})(\d{2})(\d{2})$/);
    if (keyMatch) {
      yyyy = parseInt(keyMatch[1], 10);
      mm = parseInt(keyMatch[2], 10);
      dd = parseInt(keyMatch[3], 10);
    }
  }

  if (yyyy < 1900 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
  const dt = new Date(Date.UTC(yyyy, mm - 1, dd));
  if (dt.getUTCFullYear() !== yyyy || dt.getUTCMonth() !== mm - 1 || dt.getUTCDate() !== dd) {
    return '';
  }
  return `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${String(yyyy).padStart(4, '0')}`;
}

function normalizePrizeGroupValues(rawVal) {
  if (Array.isArray(rawVal)) {
    return rawVal
      .map(v => String(v === null || v === undefined ? '' : v).trim())
      .filter(v => /^\d+$/.test(v));
  }
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
    return [String(Math.trunc(rawVal))];
  }
  if (typeof rawVal === 'string') {
    const tokens = rawVal.match(/\d+/g);
    return tokens ? tokens.filter(v => /^\d+$/.test(v)) : [];
  }
  return [];
}

// Chuyển đổi kỳ quay từ Firebase/GAS ({ date, prizes: { db, g1..g7 }, kyHieu } hoặc { date, giai }) về chuẩn cục bộ { date, giai: [db, g1..g7] }
function normalizeRemoteDrawToLocal(item, fallbackKey) {
  if (!item || typeof item !== 'object') return null;

  const dateStr = normalizeDateString(item.date, fallbackKey || item.key);
  if (!dateStr) return null;

  let giai = null;
  if (Array.isArray(item.giai) && item.giai.length === 8) {
    const candidate = item.giai.map(normalizePrizeGroupValues);
    if (candidate.every(group => Array.isArray(group) && group.length >= 1)) {
      giai = candidate;
    }
  }
  if (!giai && item.prizes && typeof item.prizes === 'object') {
    const candidate = PRIZE_OBJECT_KEYS.map(key => normalizePrizeGroupValues(item.prizes[key]));
    if (candidate.every(group => Array.isArray(group) && group.length >= 1)) {
      giai = candidate;
    }
  }

  if (!giai || giai.length !== 8) return null;

  const normalized = { date: dateStr, giai };
  if (Array.isArray(item.kyHieu)) {
    const cleanKyHieu = item.kyHieu.map(k => String(k || '').trim()).filter(Boolean);
    if (cleanKyHieu.length > 0) {
      normalized.kyHieu = cleanKyHieu;
    }
  }
  return normalized;
}

function updateSyncStatusUI(status, message) {
  const latestDate = Array.isArray(historyData) && historyData.length > 0
    ? historyData[historyData.length - 1].date
    : '';
  xtdLastSyncInfo = {
    status: status || 'idle',
    message: message || '',
    addedCount: xtdLastSyncInfo.addedCount || 0,
    latestDate,
    lastRunAt: Date.now()
  };

  const dotEl = document.getElementById('xtdSyncStatusDot');
  const textEl = document.getElementById('xtdSyncStatusText');
  if (dotEl) {
    const clsMap = {
      idle: 'xtd-sync-idle',
      syncing: 'xtd-sync-running',
      ok: 'xtd-sync-ok',
      warn: 'xtd-sync-warn',
      error: 'xtd-sync-error'
    };
    dotEl.className = `xtd-sync-dot ${clsMap[status] || 'xtd-sync-idle'}`;
  }
  if (textEl && message) {
    textEl.textContent = message;
  }
}

function applyPublicModulesConfig(publicConfig) {
  if (!publicConfig || typeof publicConfig !== 'object') return;
  xtdPublicConfig = publicConfig;

  if (!Array.isArray(publicConfig.enabledModules) || publicConfig.enabledModules.length === 0) return;
  const enabledSet = new Set(publicConfig.enabledModules.map(m => String(m).trim()).filter(Boolean));
  if (enabledSet.size === 0) return;

  const catalog = Array.isArray(XTD_MODULES_CATALOG) ? XTD_MODULES_CATALOG : [];
  catalog.forEach(mod => {
    const navEl = document.getElementById(`nav-${mod.id}`);
    if (!navEl) return;
    const isEnabled = enabledSet.has(mod.id);
    const rowWrapper = navEl.closest('[data-module-row]');
    if (rowWrapper) {
      rowWrapper.classList.toggle('hidden', !isEnabled);
    } else {
      navEl.classList.toggle('hidden', !isEnabled);
    }
  });

  const isCatalogModule = catalog.some(m => m.id === currentModule);
  if (isCatalogModule && !enabledSet.has(currentModule)) {
    const firstEnabled = catalog.find(m => enabledSet.has(m.id));
    if (firstEnabled && typeof openXtdModule === 'function') {
      openXtdModule(firstEnabled.id);
    }
  }
}

async function fetchRemotePublicConfig(cfg) {
  try {
    let url = '';
    if (cfg.syncMode === 'gas' && cfg.gasApiUrl) {
      const sep = cfg.gasApiUrl.includes('?') ? '&' : '?';
      url = `${cfg.gasApiUrl}${sep}action=config`;
    } else if (cfg.firebaseRtdbUrl) {
      url = `${cfg.firebaseRtdbUrl}/config/public.json`;
    } else if (cfg.gasApiUrl) {
      const sep = cfg.gasApiUrl.includes('?') ? '&' : '?';
      url = `${cfg.gasApiUrl}${sep}action=config`;
    }
    if (!url) return null;

    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data) return null;
    if (typeof data.ok === 'boolean') {
      return data.ok ? (data.config || null) : null;
    }
    return typeof data === 'object' ? data : null;
  } catch (err) {
    return null;
  }
}

async function fetchIncrementalDrawsViaGas(gasApiUrl, afterKey) {
  const sep = gasApiUrl.includes('?') ? '&' : '?';
  const url = `${gasApiUrl}${sep}action=sync&after=${encodeURIComponent(afterKey)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const payload = await res.json();
  if (!payload || payload.ok === false) {
    throw new Error((payload && payload.error) || 'GAS trả về phản hồi không hợp lệ');
  }
  const rawList = Array.isArray(payload.draws) ? payload.draws : [];
  return rawList
    .map(item => normalizeRemoteDrawToLocal(item, item && item.key))
    .filter(Boolean);
}

async function fetchIncrementalDrawsViaRtdb(firebaseRtdbUrl, afterKey) {
  const metaRes = await fetch(`${firebaseRtdbUrl}/lottery/xsmb/meta.json`, { cache: 'no-store' });
  if (!metaRes.ok) {
    throw new Error(`RTDB meta HTTP ${metaRes.status}`);
  }
  const meta = await metaRes.json();
  if (!meta || !meta.latestKey || String(meta.latestKey) <= afterKey) {
    return [];
  }

  const hasRealAfter = Boolean(afterKey && afterKey !== '00000000');
  const nextKey = hasRealAfter
    ? (getNextYyyymmddKey(afterKey) || String((parseInt(afterKey, 10) || 0) + 1).padStart(8, '0'))
    : '';
  const drawsUrl = nextKey
    ? `${firebaseRtdbUrl}/lottery/xsmb/draws.json?orderBy=${encodeURIComponent('"$key"')}&startAt=${encodeURIComponent(`"${nextKey}"`)}`
    : `${firebaseRtdbUrl}/lottery/xsmb/draws.json`;
  const drawsRes = await fetch(drawsUrl, { cache: 'no-store' });
  if (!drawsRes.ok) {
    throw new Error(`RTDB draws HTTP ${drawsRes.status}`);
  }
  const drawsMap = await drawsRes.json();
  if (!drawsMap || typeof drawsMap !== 'object') {
    return [];
  }

  const list = [];
  Object.entries(drawsMap).forEach(([key, drawObj]) => {
    if (String(key) > afterKey) {
      const normalized = normalizeRemoteDrawToLocal(drawObj, key);
      if (normalized) list.push(normalized);
    }
  });
  return list;
}

async function syncLatestFromBackend(options = {}) {
  const manual = Boolean(options && options.manual);
  const cfg = getBackendConfig();
  const activeUrl = cfg.syncMode === 'rtdb' ? cfg.firebaseRtdbUrl : cfg.gasApiUrl;

  if (!activeUrl) {
    if (manual) {
      updateSyncStatusUI('warn', 'Chưa cấu hình URL Backend (bấm ⚙️ Quản trị)');
    } else {
      updateSyncStatusUI('idle', 'Chế độ nội bộ (chưa gắn Backend)');
    }
    return { ok: true, skipped: true, reason: 'unconfigured', addedCount: 0 };
  }

  if (isXtdSyncInFlight) {
    return { ok: true, skipped: true, reason: 'in-flight', addedCount: 0 };
  }

  isXtdSyncInFlight = true;
  updateSyncStatusUI('syncing', `Đang đồng bộ (${cfg.syncMode === 'rtdb' ? 'RTDB' : 'GAS'})...`);

  try {
    const latestKey = getLatestHistoryKey(historyData) || '00000000';
    const remoteDraws = cfg.syncMode === 'rtdb'
      ? await fetchIncrementalDrawsViaRtdb(cfg.firebaseRtdbUrl, latestKey)
      : await fetchIncrementalDrawsViaGas(cfg.gasApiUrl, latestKey);

    let addedCount = 0;
    if (remoteDraws.length > 0) {
      const prevDates = new Set(historyData.map(d => d.date));
      remoteDraws.forEach(d => {
        if (!prevDates.has(d.date)) addedCount++;
      });

      historyData = mergeHistoryRecords(historyData, remoteDraws);
      await saveToXtdIDB(historyData);

      const newLatestDate = historyData.length > 0 ? historyData[historyData.length - 1].date : '';
      const modeLabel = cfg.syncMode === 'rtdb' ? 'Firebase RTDB' : 'GAS';
      dataSourceLabel = `CSDL thật + Đồng bộ ${modeLabel} (tới ${newLatestDate})`;

      syncFiltersToLatestRecord();
      populateXtdDateSelect();
      openXtdModule(currentModule || 'kq-mien-bac');

      xtdLastSyncInfo.addedCount = addedCount;
      updateSyncStatusUI('ok', addedCount > 0
        ? `Đã đồng bộ +${addedCount} kỳ mới (${newLatestDate})`
        : `Đã cập nhật dữ liệu (${newLatestDate})`
      );
    } else {
      const currentLatestDate = historyData.length > 0 ? historyData[historyData.length - 1].date : '';
      xtdLastSyncInfo.addedCount = 0;
      updateSyncStatusUI('ok', currentLatestDate
        ? `Đã mới nhất (${currentLatestDate})`
        : 'Đã đồng bộ mới nhất'
      );
    }

    fetchRemotePublicConfig(cfg).then(pub => {
      if (pub) applyPublicModulesConfig(pub);
    });

    return { ok: true, addedCount, latestKey: getLatestHistoryKey(historyData) };
  } catch (err) {
    console.warn('Đồng bộ tăng dần chưa khả dụng:', err && err.message ? err.message : err);
    const offlineHint = window.location.protocol === 'file:'
      ? 'Mở file:// — dùng dữ liệu cục bộ'
      : 'Không kết nối được Backend (dùng dữ liệu cục bộ)';
    updateSyncStatusUI('error', offlineHint);
    return { ok: false, error: err && err.message ? err.message : String(err), addedCount: 0 };
  } finally {
    isXtdSyncInFlight = false;
  }
}

async function manualSyncFromHeader() {
  const btn = document.getElementById('xtdManualSyncBtn');
  if (btn) btn.disabled = true;
  try {
    await syncLatestFromBackend({ manual: true });
  } finally {
    if (btn) btn.disabled = false;
  }
}
