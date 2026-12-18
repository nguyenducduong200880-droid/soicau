function getLatestHistoryYear() {
  if (!Array.isArray(historyData) || historyData.length === 0) return 2026;
  const lastDate = historyData[historyData.length - 1].date || '';
  const y = parseInt(lastDate.split('/')[2], 10);
  return Number.isFinite(y) ? y : 2026;
}

function getEarliestHistoryYear() {
  if (!Array.isArray(historyData) || historyData.length === 0) return 2017;
  const firstDate = historyData[0].date || '';
  const y = parseInt(firstDate.split('/')[2], 10);
  return Number.isFinite(y) ? y : 2017;
}

function getActiveHistorySlice() {
  const maxYear = getLatestHistoryYear();
  const minYear = maxYear - currentSpanYears + 1;
  return historyData.filter(d => {
    const y = parseInt(d.date.split('/')[2], 10);
    return y >= minYear;
  });
}

function startXtdClock() {
  const update = () => {
    const now = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const hh = now.getHours();
    const ampm = hh >= 12 ? 'PM' : 'AM';
    const h12 = String(hh % 12 || 12).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const el = document.getElementById('xtdLiveClock');
    if (el) {
      el.textContent = `${days[now.getDay()]} - ${months[now.getMonth()]} - ${String(now.getDate()).padStart(2, '0')} - ${h12}:${mm}:${ss} ${ampm}`;
    }
  };
  update();
  setInterval(update, 1000);
}

function updateBannerMetadata() {
  const bannerDaysEl = document.getElementById('bannerTotalDays2026');
  const bannerRangeEl = document.getElementById('bannerYearRange');
  const bannerSourceEl = document.getElementById('bannerDataSource');

  const activeSlice = getActiveHistorySlice();
  if (bannerDaysEl) bannerDaysEl.textContent = activeSlice.length.toLocaleString('vi-VN');

  const maxYear = getLatestHistoryYear();
  const minYear = Math.max(getEarliestHistoryYear(), maxYear - currentSpanYears + 1);
  if (bannerRangeEl) bannerRangeEl.textContent = `${minYear}–${maxYear}`;
  if (bannerSourceEl) bannerSourceEl.textContent = dataSourceLabel;
}

function populateXtdDateSelect() {
  const maxYear = getLatestHistoryYear();
  const minYear = maxYear - currentSpanYears + 1;

  const spanSel = document.getElementById('globalSpanYearsFilter');
  if (spanSel) {
    Array.from(spanSel.options).forEach(opt => {
      const span = parseInt(opt.value, 10);
      if (span === 1) opt.textContent = `1 năm (${maxYear})`;
      else opt.textContent = `${span} năm (${maxYear - span + 1}-${maxYear})`;
    });
  }

  updateBannerMetadata();

  const yearSel = document.getElementById('globalYearFilter');
  if (yearSel) {
    const yearsOpts = ['<option value="all">Tất cả năm</option>'];
    for (let y = maxYear; y >= minYear; y--) {
      yearsOpts.push(`<option value="${y}">${y}</option>`);
    }
    yearSel.innerHTML = yearsOpts.join('');
    if (currentYearFilter !== 'all' && parseInt(currentYearFilter, 10) < minYear) {
      currentYearFilter = 'all';
    }
    yearSel.value = currentYearFilter;
  }

  const monthSel = document.getElementById('globalMonthFilter');
  if (monthSel) {
    monthSel.value = currentMonthFilter;
  }

  const sel = document.getElementById('globalDateSelect');
  if (!sel) return;
  const filteredIndices = [];
  historyData.forEach((d, idx) => {
    const parts = d.date.split('/');
    const m = parts[1];
    const y = parseInt(parts[2], 10);
    if (y < minYear) return;
    const matchYear = currentYearFilter === 'all' || String(y) === currentYearFilter;
    const matchMonth = currentMonthFilter === 'all' || m === currentMonthFilter;
    if (matchYear && matchMonth) {
      filteredIndices.push(idx);
    }
  });

  sel.innerHTML = filteredIndices
    .slice()
    .reverse()
    .map(idx => `<option value="${idx}">${historyData[idx].date}</option>`)
    .join('');

  if (filteredIndices.length > 0 && !filteredIndices.includes(currentDateIdx)) {
    currentDateIdx = filteredIndices[filteredIndices.length - 1];
  }
  sel.value = String(currentDateIdx);
}

function onGlobalSpanYearsChange(spanVal) {
  currentSpanYears = parseInt(spanVal, 10) || 10;
  populateXtdDateSelect();
  openXtdModule(currentModule);
}

function onGlobalYearChange(yearVal) {
  currentYearFilter = yearVal;
  populateXtdDateSelect();
  openXtdModule(currentModule);
}

function onGlobalMonthChange(monthVal) {
  currentMonthFilter = monthVal;
  populateXtdDateSelect();
  openXtdModule(currentModule);
}

function onGlobalDateChange(idxStr) {
  currentDateIdx = parseInt(idxStr, 10);
  const sel = document.getElementById('globalDateSelect');
  if (sel) sel.value = String(currentDateIdx);
  openXtdModule(currentModule);
}

function flattenDayDigits(dayObj) {
  const digits = [];
  const lotoSet = new Set();
  dayObj.giai.forEach((group, gIdx) => {
    group.forEach((numStr, nIdx) => {
      lotoSet.add(numStr.slice(-2));
      for (let c = 0; c < numStr.length; c++) {
        digits.push({
          ch: numStr[c],
          label: `${PRIZE_SHORT_NAMES[gIdx]}${group.length > 1 ? '.' + (nIdx + 1) : ''}[${c + 1}]`
        });
      }
    });
  });
  return { date: dayObj.date, digits, lotoSet };
}
