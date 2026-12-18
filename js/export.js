// Tính năng xuất dữ liệu kết quả XSMB ra tệp JSON theo số năm tính từ ngày hiện tại

let xtdExportMode = 'years'; // 'years' | 'all'

function getVietnamTodayPartsForExport() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = {};
    parts.forEach(p => {
      map[p.type] = p.value;
    });
    const year = parseInt(map.year, 10);
    const month = parseInt(map.month, 10);
    const day = parseInt(map.day, 10);
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      return { year, month, day };
    }
  } catch (err) {}

  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  };
}

function formatPartsToYmdKey(year, month, day) {
  return parseInt(
    `${String(year).padStart(4, '0')}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`,
    10
  );
}

function formatPartsToDmy(year, month, day) {
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${String(year).padStart(4, '0')}`;
}

function getDaysInMonthGregorian(year, month) {
  return new Date(year, month, 0).getDate();
}

function computeExportDateWindow(yearsCount, mode) {
  const today = getVietnamTodayPartsForExport();
  const todayKey = formatPartsToYmdKey(today.year, today.month, today.day);
  const todayDmy = formatPartsToDmy(today.year, today.month, today.day);

  const sortedValid = (Array.isArray(historyData) ? historyData : [])
    .filter(item => isValidHistoryRecord(item))
    .slice()
    .sort((a, b) => parseDateSortableKey(a.date) - parseDateSortableKey(b.date));

  const latestDataKey = sortedValid.length > 0
    ? parseDateSortableKey(sortedValid[sortedValid.length - 1].date)
    : 0;

  // Mốc neo sử dụng ngày hiện tại (GMT+7); chỉ nới lên latestDataKey nếu đồng hồ thiết bị bị lùi về quá khứ
  const useTodayAnchor = latestDataKey <= todayKey;
  const anchorParts = useTodayAnchor
    ? today
    : (() => {
        const lastParts = sortedValid[sortedValid.length - 1].date.split('/');
        return {
          day: parseInt(lastParts[0], 10),
          month: parseInt(lastParts[1], 10),
          year: parseInt(lastParts[2], 10)
        };
      })();

  const anchorKey = formatPartsToYmdKey(anchorParts.year, anchorParts.month, anchorParts.day);
  const anchorDmy = formatPartsToDmy(anchorParts.year, anchorParts.month, anchorParts.day);

  if (mode === 'all') {
    return {
      mode: 'all',
      yearsCount: null,
      anchorKey,
      anchorDmy,
      todayDmy,
      startKey: sortedValid.length > 0 ? parseDateSortableKey(sortedValid[0].date) : 0,
      startDmy: sortedValid.length > 0 ? sortedValid[0].date : anchorDmy,
      records: sortedValid
    };
  }

  const safeYears = Math.max(1, Math.min(50, parseInt(yearsCount, 10) || 5));
  const startYear = Math.max(1900, anchorParts.year - safeYears);
  const maxDayInStartMonth = getDaysInMonthGregorian(startYear, anchorParts.month);
  const startDay = Math.min(anchorParts.day, maxDayInStartMonth);

  const startKey = formatPartsToYmdKey(startYear, anchorParts.month, startDay);
  const startDmy = formatPartsToDmy(startYear, anchorParts.month, startDay);

  const records = sortedValid.filter(item => {
    const key = parseDateSortableKey(item.date);
    return key >= startKey && key <= anchorKey;
  });

  return {
    mode: 'years',
    yearsCount: safeYears,
    anchorKey,
    anchorDmy,
    todayDmy,
    startKey,
    startDmy,
    records
  };
}

function buildExportJsonPayload(records, options = {}) {
  const includeKyHieu = Boolean(options.includeKyHieu);
  const compact = Boolean(options.compact);

  const cleanRecords = records.map(item => {
    const out = {
      date: String(item.date),
      giai: item.giai.map(group => group.map(num => String(num)))
    };
    if (includeKyHieu && Array.isArray(item.kyHieu) && item.kyHieu.length > 0) {
      out.kyHieu = item.kyHieu.map(k => String(k));
    }
    return out;
  });

  return compact
    ? JSON.stringify(cleanRecords)
    : JSON.stringify(cleanRecords, null, 2);
}

function formatByteSizeLabel(byteLength) {
  if (byteLength < 1024) return `${byteLength} B`;
  if (byteLength < 1024 * 1024) return `${(byteLength / 1024).toFixed(1)} KB`;
  return `${(byteLength / (1024 * 1024)).toFixed(2)} MB`;
}

function buildExportFileName(windowInfo) {
  const firstKey = windowInfo.records.length > 0
    ? String(parseDateSortableKey(windowInfo.records[0].date))
    : String(windowInfo.startKey || '');
  const lastKey = windowInfo.records.length > 0
    ? String(parseDateSortableKey(windowInfo.records[windowInfo.records.length - 1].date))
    : String(windowInfo.anchorKey || '');

  const prefix = windowInfo.mode === 'all'
    ? 'xsmb_toanbo'
    : `xsmb_${windowInfo.yearsCount}nam`;

  if (firstKey && lastKey) {
    return `${prefix}_${firstKey}_${lastKey}.md`;
  }
  return `${prefix}.md`;
}

function updateExportPresetButtonsUI() {
  const input = document.getElementById('xtdExportYearsInput');
  const currentVal = input ? parseInt(input.value, 10) : 5;

  document.querySelectorAll('[data-export-preset]').forEach(btn => {
    const preset = btn.getAttribute('data-export-preset');
    const isActive = (xtdExportMode === 'all' && preset === 'all') ||
      (xtdExportMode === 'years' && String(currentVal) === preset);

    btn.className = isActive
      ? 'px-2.5 py-1 rounded text-xs font-bold border bg-[#e64a19] text-white border-[#bf360c] cursor-pointer'
      : 'px-2.5 py-1 rounded text-xs font-bold border bg-white text-slate-800 border-slate-300 hover:bg-orange-50 cursor-pointer';
  });
}

function selectExportPreset(preset) {
  const input = document.getElementById('xtdExportYearsInput');
  if (preset === 'all') {
    xtdExportMode = 'all';
  } else {
    xtdExportMode = 'years';
    if (input) input.value = String(parseInt(preset, 10) || 5);
  }
  updateExportPreview();
}

function onExportYearsInputChange() {
  xtdExportMode = 'years';
  updateExportPreview();
}

function updateExportPreview() {
  updateExportPresetButtonsUI();

  const yearsInput = document.getElementById('xtdExportYearsInput');
  const compactCb = document.getElementById('xtdExportCompactCheckbox');
  const kyHieuCb = document.getElementById('xtdExportKyHieuCheckbox');
  const previewEl = document.getElementById('xtdExportPreviewBox');
  const downloadBtn = document.getElementById('xtdConfirmExportBtn');

  const yearsVal = yearsInput ? parseInt(yearsInput.value, 10) : 5;
  const info = computeExportDateWindow(yearsVal, xtdExportMode);

  const count = info.records.length;
  const actualFrom = count > 0 ? info.records[0].date : '--';
  const actualTo = count > 0 ? info.records[count - 1].date : '--';
  const fileName = buildExportFileName(info);

  const jsonStr = buildExportJsonPayload(info.records, {
    compact: Boolean(compactCb && compactCb.checked),
    includeKyHieu: Boolean(kyHieuCb && kyHieuCb.checked)
  });
  const byteSize = new Blob([jsonStr], { type: 'text/markdown;charset=utf-8' }).size;

  if (previewEl) {
    const windowLabel = info.mode === 'all'
      ? 'Toàn bộ kho dữ liệu hiện có'
      : `${info.yearsCount} năm từ ngày hiện tại (${info.startDmy} → ${info.anchorDmy})`;

    previewEl.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
        <div><span class="text-slate-600">Phạm vi yêu cầu:</span> <b class="text-[#bf360c]">${windowLabel}</b></div>
        <div><span class="text-slate-600">Số kỳ sẽ xuất:</span> <b class="text-[#2e7d32]">${count.toLocaleString('vi-VN')} kỳ</b></div>
        <div><span class="text-slate-600">Dữ liệu thực tế:</span> <b>${actualFrom}</b> → <b>${actualTo}</b></div>
        <div><span class="text-slate-600">Dung lượng ước tính:</span> <b>${formatByteSizeLabel(byteSize)}</b></div>
      </div>
      <div class="mt-1.5 pt-1.5 border-t border-orange-200 text-[11px] text-slate-700">
        Tên tệp tải về: <code class="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-semibold">${fileName}</code>
      </div>
      ${count === 0 ? '<div class="mt-1.5 text-[11px] font-bold text-[#d50000]">Không có kỳ quay nào nằm trong khoảng ngày đã chọn.</div>' : ''}
    `;
  }

  if (downloadBtn) {
    downloadBtn.disabled = count === 0;
  }
}

function openXtdExportModal() {
  const modal = document.getElementById('xtdExportModal');
  if (!modal) return;
  xtdExportMode = 'years';
  const input = document.getElementById('xtdExportYearsInput');
  if (input && (!input.value || parseInt(input.value, 10) < 1)) {
    input.value = '5';
  }
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  updateExportPreview();
}

function closeXtdExportModal() {
  const modal = document.getElementById('xtdExportModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function downloadXsmbJsonExport() {
  const yearsInput = document.getElementById('xtdExportYearsInput');
  const compactCb = document.getElementById('xtdExportCompactCheckbox');
  const kyHieuCb = document.getElementById('xtdExportKyHieuCheckbox');

  const yearsVal = yearsInput ? parseInt(yearsInput.value, 10) : 5;
  const info = computeExportDateWindow(yearsVal, xtdExportMode);
  if (info.records.length === 0) {
    alert('Không có dữ liệu kỳ quay nào trong khoảng thời gian đã chọn.');
    return;
  }

  const jsonContent = buildExportJsonPayload(info.records, {
    compact: Boolean(compactCb && compactCb.checked),
    includeKyHieu: Boolean(kyHieuCb && kyHieuCb.checked)
  });
  const fileName = buildExportFileName(info);

  const blob = new Blob([jsonContent], { type: 'text/markdown;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);

  if (typeof updateSyncStatusUI === 'function') {
    updateSyncStatusUI('ok', `Đã xuất ${info.records.length.toLocaleString('vi-VN')} kỳ ra ${fileName}`);
  }
  closeXtdExportModal();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('xtdExportModal');
    if (modal && !modal.classList.contains('hidden')) {
      closeXtdExportModal();
    }
  }
});
