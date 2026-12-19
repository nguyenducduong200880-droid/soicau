let dbTuanStartDate = '';
let dbTuanEndDate = '';
let dbTuanShowDate = true;

function toggleDbTuanShowDate(checked) {
  dbTuanShowDate = Boolean(checked);
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderDbTuanView(ws);
}

function closeDbTuanDayPanel() {
  const panel = document.getElementById('dbTuanDetailPanel');
  if (!panel) return;
  panel.classList.add('hidden');
  panel.classList.remove('flex');
}

function buildDbTuanFullDayCardHtml(dayObj) {
  const shortLabels = ['DB', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
  const parts = dayObj.date.split('/');
  const dt = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
  const dow = dt.getDay();
  const dowFull = (DAYS_OF_WEEK_VN[dow] || '').toUpperCase();
  const provinceName = PROVINCES_BY_DAY[dow] || 'Hà Nội';

  const dauMap = Array.from({ length: 10 }, () => []);
  const visualRows = [];
  dayObj.giai.forEach((group, gIdx) => {
    group.forEach(numStr => {
      const last2 = numStr.slice(-2);
      const h = parseInt(last2[0], 10);
      if (!isNaN(h)) dauMap[h].push(last2[1]);
    });
    const isDb = gIdx === 0;
    const perRow = group.length === 6 ? 3 : (group.length === 4 && gIdx === 4 ? 4 : group.length);
    const totalRows = Math.ceil(group.length / perRow);
    for (let r = 0; r < totalRows; r++) {
      const slice = group.slice(r * perRow, (r + 1) * perRow);
      const numsHtml = `<div class="flex items-center justify-center flex-wrap ${gIdx === 4 || gIdx === 7 ? 'gap-x-5' : 'gap-x-6'} gap-y-0.5">${slice.map(s => `<span>${s}</span>`).join('')}</div>`;
      visualRows.push({
        gIdx,
        isDb,
        isFirstSubRow: r === 0,
        rowSpan: totalRows,
        numsHtml
      });
    }
  });
  dauMap.forEach(arr => arr.sort());

  let combinedRows = '';
  const totalDisplayRows = Math.max(10, visualRows.length);
  for (let rowIdx = 0; rowIdx < totalDisplayRows; rowIdx++) {
    const vr = visualRows[rowIdx];
    const tails = rowIdx < 10 ? (dauMap[rowIdx] || []) : [];
    let rowLeft = '';
    if (vr) {
      if (vr.isFirstSubRow) {
        rowLeft += `<td ${vr.rowSpan > 1 ? `rowspan="${vr.rowSpan}"` : ''} class="border border-[#bdbdbd] bg-[#f7f7f7] text-left px-2.5 py-1.5 font-normal text-[#333] w-14 text-[14px] align-middle">${shortLabels[vr.gIdx] || ''}</td>`;
      }
      const topBorderCls = (vr.rowSpan > 1 && !vr.isFirstSubRow) ? 'border-t-0' : '';
      const bottomBorderCls = (vr.rowSpan > 1 && vr.isFirstSubRow) ? 'border-b-0' : '';
      rowLeft += `<td class="border border-[#bdbdbd] ${topBorderCls} ${bottomBorderCls} text-center px-3 ${vr.isDb ? 'py-1.5 font-bold text-[#d50000] text-[24px] leading-tight tracking-wide' : 'py-1.5 font-semibold text-[#111] text-[20px] leading-snug'} align-middle">${vr.numsHtml}</td>`;
    } else {
      rowLeft = '<td colspan="2" class="border border-[#bdbdbd] bg-white"></td>';
    }
    const dauCell = rowIdx < 10 ? String(rowIdx) : '';
    const duoiCell = rowIdx < 10 ? tails.join(', ') : '';
    combinedRows += `
      <tr>
        ${rowLeft}
        <td class="border border-[#bdbdbd] text-center font-semibold text-[#111] w-11 py-1 text-[19px] bg-[#f7f7f7] align-middle">${dauCell}</td>
        <td class="border border-[#bdbdbd] text-left px-2.5 py-1 font-semibold text-[#111] text-[19px] leading-tight w-[160px] align-middle">${duoiCell}</td>
      </tr>
    `;
  }

  return `
    <div class="w-full max-w-[700px] max-h-[90vh] overflow-auto bg-white border-2 border-[#c62828] rounded shadow-2xl">
      <div class="sticky top-0 z-10 bg-[#c62828] text-white font-bold px-3 py-2 text-[15px] uppercase tracking-tight flex items-center justify-between gap-2">
        <span>XỔ SỐ MIỀN BẮC NGÀY ${dayObj.date} (${dowFull})</span>
        <button type="button" onclick="closeDbTuanDayPanel()" class="bg-white/20 hover:bg-white/30 text-white font-bold px-2.5 py-0.5 rounded text-xs cursor-pointer" title="Đóng">✕ Đóng</button>
      </div>
      <table class="w-full border-collapse">
        <thead>
          <tr class="bg-[#f0f0f0] text-[#333] h-[30px]">
            <th colspan="2" class="border border-[#bdbdbd] px-2.5 text-[13px] font-bold italic text-left">
              XSMB &gt; XSMB ${DAYS_OF_WEEK_VN[dow] || ''} (${provinceName})
            </th>
            <th class="border border-[#bdbdbd] text-[13px] font-bold w-11 text-center">ĐẦU</th>
            <th class="border border-[#bdbdbd] text-[13px] font-bold w-[160px] text-center">ĐUÔI</th>
          </tr>
        </thead>
        <tbody>${combinedRows}</tbody>
      </table>
    </div>
  `;
}

function openDbTuanDayPanel(dateStr) {
  if (!Array.isArray(historyData)) return;
  const dayObj = historyData.find(d => d && d.date === dateStr);
  if (!dayObj) return;

  let panel = document.getElementById('dbTuanDetailPanel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'dbTuanDetailPanel';
    panel.className = 'fixed inset-0 z-[90] bg-black/50 hidden items-center justify-center p-3';
    panel.addEventListener('click', (e) => {
      if (e.target === panel) closeDbTuanDayPanel();
    });
    document.body.appendChild(panel);
  }

  panel.innerHTML = buildDbTuanFullDayCardHtml(dayObj);
  panel.classList.remove('hidden');
  panel.classList.add('flex');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const panel = document.getElementById('dbTuanDetailPanel');
    if (panel && !panel.classList.contains('hidden')) {
      closeDbTuanDayPanel();
    }
  }
});

function dmyToIsoDateInput(dmy) {
  const parts = String(dmy || '').split('/');
  if (parts.length !== 3) return '';
  return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
}

function isoDateInputToKey(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0;
  return parseInt(`${m[1]}${m[2]}${m[3]}`, 10);
}

function shiftIsoDateDays(iso, deltaDays) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  const dt = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10) + deltaDays));
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function onDbTuanDateRangeChange(changedWhich) {
  const startEl = document.getElementById('dbTuanStartDate');
  const endEl = document.getElementById('dbTuanEndDate');
  let startVal = startEl ? startEl.value : dbTuanStartDate;
  let endVal = endEl ? endEl.value : dbTuanEndDate;

  if (startVal && endVal && startVal > endVal) {
    if (changedWhich === 'start') {
      endVal = startVal;
    } else {
      startVal = endVal;
    }
  }

  dbTuanStartDate = startVal;
  dbTuanEndDate = endVal;
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderDbTuanView(ws);
}

function renderDbTuanView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;

  const sorted = historyData
    .slice()
    .sort((a, b) => parseDateSortableKey(a.date) - parseDateSortableKey(b.date));
  const minDateIso = dmyToIsoDateInput(sorted[0].date);
  const maxDateIso = dmyToIsoDateInput(sorted[sorted.length - 1].date);

  if (!dbTuanEndDate || dbTuanEndDate < minDateIso || dbTuanEndDate > maxDateIso) {
    dbTuanEndDate = maxDateIso;
  }
  if (!dbTuanStartDate || dbTuanStartDate < minDateIso || dbTuanStartDate > maxDateIso) {
    const defaultStart = shiftIsoDateDays(dbTuanEndDate, -41);
    dbTuanStartDate = defaultStart < minDateIso ? minDateIso : defaultStart;
  }
  if (dbTuanStartDate > dbTuanEndDate) {
    dbTuanStartDate = dbTuanEndDate;
  }

  const startKey = isoDateInputToKey(dbTuanStartDate);
  const endKey = isoDateInputToKey(dbTuanEndDate);
  const slice = sorted.filter(dayObj => {
    const k = parseDateSortableKey(dayObj.date);
    return k >= startKey && k <= endKey;
  });

  const weeks = [];
  let currentWeek = Array(7).fill(null);
  slice.forEach(dayObj => {
    const parts = dayObj.date.split('/');
    const dt = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    const colIdx = dt.getDay() === 0 ? 6 : dt.getDay() - 1;
    if (colIdx === 0 && currentWeek.some(Boolean)) {
      weeks.push(currentWeek);
      currentWeek = Array(7).fill(null);
    }
    const fullDb = dayObj.giai[0][0];
    currentWeek[colIdx] = { fullDate: dayObj.date, date: `${parts[0]}/${parts[1]}`, first3: fullDb.slice(0, 3), last2: fullDb.slice(-2) };
  });
  if (currentWeek.some(Boolean)) weeks.push(currentWeek);

  const rowsHtml = weeks.length === 0
    ? '<tr><td colspan="7" class="border border-[#bdbdbd] py-4 text-center text-slate-500">Không có dữ liệu trong khoảng ngày đã chọn.</td></tr>'
    : weeks.map(week => `<tr>${week.map((cell, cIdx) => {
        const bg = cIdx >= 5 ? 'bg-emerald-50/70' : 'bg-white';
        if (!cell) return `<td class="border border-[#bdbdbd] py-2.5 px-1.5 ${bg}"></td>`;
        const dateLine = dbTuanShowDate ? `<div class="text-xs font-semibold text-slate-600 mt-0.5">${cell.date}</div>` : '';
        return `<td onclick="openDbTuanDayPanel('${cell.fullDate}')" title="Bấm xem kết quả đầy đủ ngày ${cell.fullDate}" class="border border-[#bdbdbd] py-2.5 px-1.5 text-center cursor-pointer hover:bg-amber-100/80 transition-colors ${bg}"><div class="font-extrabold text-base sm:text-lg tracking-wide leading-tight"><span class="text-slate-900">${cell.first3}</span><span class="text-[#d50000] font-black">${cell.last2}</span></div>${dateLine}</td>`;
      }).join('')}</tr>`).join('');

  ws.innerHTML = `
    <div class="space-y-2">
      <div class="bg-orange-50 border border-orange-200 p-2 rounded flex flex-wrap items-center gap-3 text-xs">
        <label class="inline-flex items-center gap-1.5 font-bold text-[#bf360c]">
          <span>Ngày bắt đầu:</span>
          <input type="date" id="dbTuanStartDate" value="${dbTuanStartDate}" min="${minDateIso}" max="${maxDateIso}" onchange="onDbTuanDateRangeChange('start')" class="border border-slate-400 bg-white text-black px-2 py-1 rounded font-bold cursor-pointer">
        </label>
        <label class="inline-flex items-center gap-1.5 font-bold text-[#bf360c]">
          <span>Ngày kết thúc:</span>
          <input type="date" id="dbTuanEndDate" value="${dbTuanEndDate}" min="${minDateIso}" max="${maxDateIso}" onchange="onDbTuanDateRangeChange('end')" class="border border-slate-400 bg-white text-black px-2 py-1 rounded font-bold cursor-pointer">
        </label>
        <label class="inline-flex items-center gap-1.5 font-bold text-[#333] cursor-pointer bg-white border border-slate-300 px-2.5 py-1 rounded hover:bg-orange-100/50">
          <input type="checkbox" id="dbTuanShowDateToggle" ${dbTuanShowDate ? 'checked' : ''} onchange="toggleDbTuanShowDate(this.checked)" class="accent-[#e64a19] cursor-pointer">
          <span>Hiện ngày tháng</span>
        </label>
      </div>
      <div class="overflow-auto border border-[#9e9e9e] bg-white max-h-[68vh]">
        <table class="w-full min-w-[520px] border-collapse text-xs">
          <thead>
            <tr class="bg-[#e3f2fd] text-[#0d47a1] sticky top-0 z-10 text-xs font-bold">
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">Thứ 2</th>
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">Thứ 3</th>
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">Thứ 4</th>
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">Thứ 5</th>
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">Thứ 6</th>
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">Thứ 7</th>
              <th class="border border-[#9e9e9e] py-2 w-[14.28%]">C.Nhật</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderChamDbView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 99), endIdx + 1);
  const rows = Array.from({ length: 10 }, (_, ch) => {
    const chStr = String(ch);
    let hits = 0, gan = 0, lastDate = 'Chưa về', found = false;
    for (let d = slice.length - 1; d >= 0; d--) {
      const last2 = slice[d].giai[0][0].slice(-2);
      if (last2[0] === chStr || last2[1] === chStr) {
        hits++;
        if (!found) {
          found = true;
          lastDate = slice[d].date;
        }
      } else if (!found) gan++;
    }
    return `<tr class="${ch % 2 === 0 ? 'bg-white' : 'bg-slate-50'}"><td class="border border-[#bdbdbd] py-1.5 text-center font-extrabold text-[#d50000]">Chạm ${ch}</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold">${hits} lần</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold ${gan >= 10 ? 'bg-amber-100 text-[#bf360c]' : ''}">${gan} ngày</td><td class="border border-[#bdbdbd] py-1.5 text-center">${lastDate}</td></tr>`;
  }).join('');
  ws.innerHTML = `<div class="space-y-2"><div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">Thống kê chạm giải đặc biệt (${slice.length} kỳ gần nhất, đến <b>${historyData[endIdx].date}</b>).</div><table class="w-full border-collapse text-xs bg-white border border-[#9e9e9e]"><thead><tr class="bg-[#e3f2fd] text-[#0d47a1]"><th class="border border-[#9e9e9e] py-1.5">Chạm ĐB</th><th class="border border-[#9e9e9e] py-1.5">Số lần về</th><th class="border border-[#9e9e9e] py-1.5">Gan chưa về</th><th class="border border-[#9e9e9e] py-1.5">Ngày về gần nhất</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderDbTongView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 99), endIdx + 1);
  const rows = Array.from({ length: 10 }, (_, tong) => {
    let hits = 0, gan = 0, lastDate = 'Chưa về', found = false;
    const nums = [];
    for (let d = slice.length - 1; d >= 0; d--) {
      const last2 = slice[d].giai[0][0].slice(-2);
      if ((parseInt(last2[0], 10) + parseInt(last2[1], 10)) % 10 === tong) {
        hits++;
        if (!found) {
          found = true;
          lastDate = slice[d].date;
        }
        if (nums.length < 8) nums.push(last2);
      } else if (!found) gan++;
    }
    return `<tr class="${tong % 2 === 0 ? 'bg-white' : 'bg-slate-50'}"><td class="border border-[#bdbdbd] py-1.5 text-center font-extrabold text-[#d50000]">Tổng ${tong}</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold">${hits} lần</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold ${gan >= 15 ? 'bg-amber-100 text-[#bf360c]' : ''}">${gan} ngày</td><td class="border border-[#bdbdbd] py-1.5 text-center">${lastDate}</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold text-slate-700">${nums.join(', ') || '-'}</td></tr>`;
  }).join('');
  ws.innerHTML = `<div class="space-y-2"><div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">Bảng đặc biệt theo tổng (${slice.length} kỳ gần nhất, đến <b>${historyData[endIdx].date}</b>).</div><table class="w-full border-collapse text-xs bg-white border border-[#9e9e9e]"><thead><tr class="bg-[#e3f2fd] text-[#0d47a1]"><th class="border border-[#9e9e9e] py-1.5">Tổng ĐB</th><th class="border border-[#9e9e9e] py-1.5">Số lần về</th><th class="border border-[#9e9e9e] py-1.5">Gan chưa về</th><th class="border border-[#9e9e9e] py-1.5">Ngày về gần nhất</th><th class="border border-[#9e9e9e] py-1.5">Các số gần nhất</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderDbBoSoView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 199), endIdx + 1);
  const rows = BO_SO_DB.map((b, idx) => {
    const setNums = new Set(b.nums);
    let hits = 0, gan = 0, lastDate = 'Chưa về', found = false;
    for (let d = slice.length - 1; d >= 0; d--) {
      if (setNums.has(slice[d].giai[0][0].slice(-2))) {
        hits++;
        if (!found) {
          found = true;
          lastDate = slice[d].date;
        }
      } else if (!found) gan++;
    }
    return `<tr class="${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}"><td class="border border-[#bdbdbd] py-1.5 text-center font-extrabold text-[#d50000]">Bộ ${b.bo}</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold">${hits} lần</td><td class="border border-[#bdbdbd] py-1.5 text-center font-bold ${gan >= 20 ? 'bg-amber-100 text-[#bf360c]' : ''}">${gan} ngày</td><td class="border border-[#bdbdbd] py-1.5 text-center">${lastDate}</td><td class="border border-[#bdbdbd] py-1.5 px-2 text-center text-slate-700">${b.nums.join(', ')}</td></tr>`;
  }).join('');
  ws.innerHTML = `<div class="space-y-2"><div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">Bảng đặc biệt theo bộ số (${slice.length} kỳ gần nhất, đến <b>${historyData[endIdx].date}</b>).</div><table class="w-full border-collapse text-xs bg-white border border-[#9e9e9e]"><thead><tr class="bg-[#e3f2fd] text-[#0d47a1]"><th class="border border-[#9e9e9e] py-1.5">Bộ số</th><th class="border border-[#9e9e9e] py-1.5">Số lần về</th><th class="border border-[#9e9e9e] py-1.5">Gan chưa về</th><th class="border border-[#9e9e9e] py-1.5">Ngày về gần nhất</th><th class="border border-[#9e9e9e] py-1.5">Các số trong bộ</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderChuKyDbView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const calcGan = (fn) => {
    const res = [];
    for (let i = 0; i < 10; i++) {
      let gan = 0, lastDate = 'Chưa về';
      for (let d = endIdx; d >= 0; d--) {
        if (fn(historyData[d].giai[0][0].slice(-2), i)) {
          lastDate = historyData[d].date;
          break;
        }
        gan++;
      }
      res.push({ val: i, gan, lastDate });
    }
    return res.sort((a, b) => b.gan - a.gan);
  };
  const box = (title, prefix, list) => `<div class="border border-[#9e9e9e] bg-white rounded overflow-hidden"><div class="bg-[#e3f2fd] text-[#0d47a1] font-bold px-2.5 py-1.5 text-xs border-b border-[#9e9e9e]">${title}</div><table class="w-full text-xs border-collapse"><tbody>${list.map(x => `<tr><td class="border-b border-slate-200 py-1 px-2 font-extrabold text-[#d50000]">${prefix} ${x.val}</td><td class="border-b border-slate-200 py-1 px-2 text-center font-bold">${x.gan} ngày</td><td class="border-b border-slate-200 py-1 px-2 text-right text-slate-600">${x.lastDate}</td></tr>`).join('')}</tbody></table></div>`;
  ws.innerHTML = `<div class="space-y-2"><div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">Tổng hợp chu kỳ giải đặc biệt (đến <b>${historyData[endIdx].date}</b>).</div><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${box('Top Đầu ĐB Gan', 'Đầu', calcGan((l2, i) => parseInt(l2[0], 10) === i).slice(0, 5))}${box('Top Đuôi ĐB Gan', 'Đuôi', calcGan((l2, i) => parseInt(l2[1], 10) === i).slice(0, 5))}${box('Top Tổng ĐB Gan', 'Tổng', calcGan((l2, i) => (parseInt(l2[0], 10) + parseInt(l2[1], 10)) % 10 === i).slice(0, 5))}${box('Top Chạm ĐB Gan', 'Chạm', calcGan((l2, i) => parseInt(l2[0], 10) === i || parseInt(l2[1], 10) === i).slice(0, 5))}</div></div>`;
}

function renderDbChanLeView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 99), endIdx + 1);
  const categories = [
    { key: 'CC', label: 'Chẵn - Chẵn', hits: 0, ganDays: 0, lastDate: 'Chưa về', found: false, recentNums: [] },
    { key: 'CL', label: 'Chẵn - Lẻ', hits: 0, ganDays: 0, lastDate: 'Chưa về', found: false, recentNums: [] },
    { key: 'LC', label: 'Lẻ - Chẵn', hits: 0, ganDays: 0, lastDate: 'Chưa về', found: false, recentNums: [] },
    { key: 'LL', label: 'Lẻ - Lẻ', hits: 0, ganDays: 0, lastDate: 'Chưa về', found: false, recentNums: [] }
  ];
  for (let i = slice.length - 1; i >= 0; i--) {
    const last2 = slice[i].giai[0][0].slice(-2);
    const key = (parseInt(last2[0], 10) % 2 === 0 ? 'C' : 'L') + (parseInt(last2[1], 10) % 2 === 0 ? 'C' : 'L');
    categories.forEach(cat => {
      if (cat.key === key) {
        cat.hits++;
        if (!cat.found) {
          cat.found = true;
          cat.lastDate = slice[i].date;
        }
        if (cat.recentNums.length < 8) cat.recentNums.push(last2);
      } else if (!cat.found) cat.ganDays++;
    });
  }
  const rowsHtml = categories.map((cat, idx) => `<tr class="${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}"><td class="border border-[#bdbdbd] py-2 text-center font-extrabold text-[#d50000]">${cat.label}</td><td class="border border-[#bdbdbd] py-2 text-center font-bold">${cat.hits} lần (${((cat.hits / slice.length) * 100).toFixed(1)}%)</td><td class="border border-[#bdbdbd] py-2 text-center font-bold ${cat.ganDays >= 10 ? 'bg-amber-100 text-[#bf360c]' : ''}">${cat.ganDays} ngày</td><td class="border border-[#bdbdbd] py-2 text-center">${cat.lastDate}</td><td class="border border-[#bdbdbd] py-2 px-2 text-center font-bold text-slate-700">${cat.recentNums.join(', ') || '-'}</td></tr>`).join('');
  ws.innerHTML = `<div class="space-y-2"><div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">Bảng đặc biệt theo Chẵn Lẻ (${slice.length} kỳ gần nhất, đến <b>${historyData[endIdx].date}</b>).</div><div class="overflow-auto border border-[#9e9e9e] bg-white"><table class="w-full border-collapse text-xs"><thead><tr class="bg-[#e3f2fd] text-[#0d47a1]"><th class="border border-[#9e9e9e] py-1.5">Dạng Chẵn Lẻ</th><th class="border border-[#9e9e9e] py-1.5">Số lần về (Tỷ lệ)</th><th class="border border-[#9e9e9e] py-1.5">Gan chưa về</th><th class="border border-[#9e9e9e] py-1.5">Ngày về gần nhất</th><th class="border border-[#9e9e9e] py-1.5">Các số gần nhất</th></tr></thead><tbody>${rowsHtml}</tbody></table></div></div>`;
}
