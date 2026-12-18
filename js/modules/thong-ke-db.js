function setDbTuanLimit(val) {
  dbTuanLimit = val === 'all' ? 'all' : (parseInt(val, 10) || 42);
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderDbTuanView(ws);
}

function renderDbTuanView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const startIdx = dbTuanLimit === 'all' ? 0 : Math.max(0, endIdx - dbTuanLimit + 1);
  const slice = historyData.slice(startIdx, endIdx + 1);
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
    currentWeek[colIdx] = { date: `${parts[0]}/${parts[1]}`, first3: fullDb.slice(0, 3), last2: fullDb.slice(-2) };
  });
  if (currentWeek.some(Boolean)) weeks.push(currentWeek);
  const rowsHtml = weeks.map(week => `<tr>${week.map((cell, cIdx) => {
    const bg = cIdx >= 5 ? 'bg-emerald-50/70' : 'bg-white';
    if (!cell) return `<td class="border border-[#bdbdbd] py-2.5 px-1.5 ${bg}"></td>`;
    return `<td class="border border-[#bdbdbd] py-2.5 px-1.5 text-center ${bg}"><div class="font-extrabold text-base sm:text-lg tracking-wide leading-tight"><span class="text-slate-900">${cell.first3}</span><span class="text-[#d50000] font-black">${cell.last2}</span></div><div class="text-xs font-semibold text-slate-600 mt-0.5">${cell.date}</div></td>`;
  }).join('')}</tr>`).join('');
  ws.innerHTML = `
    <div class="space-y-2">
      <div class="bg-orange-50 border border-orange-200 p-2 rounded flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="font-bold text-[#bf360c]">
          Bảng đặc biệt tuần XSMB (<b>${slice.length}</b> kỳ gần nhất, tính đến <b>${historyData[endIdx].date}</b>).
        </span>
        <div class="flex items-center gap-1.5 text-black">
          <span class="font-bold">Số kỳ:</span>
          <select onchange="setDbTuanLimit(this.value)" class="border border-slate-400 bg-white px-2 py-0.5 rounded font-bold cursor-pointer">
            <option value="42" ${dbTuanLimit === 42 ? 'selected' : ''}>42 kỳ (6 tuần)</option>
            <option value="60" ${dbTuanLimit === 60 ? 'selected' : ''}>60 kỳ (~2 tháng)</option>
            <option value="90" ${dbTuanLimit === 90 ? 'selected' : ''}>90 kỳ (3 tháng)</option>
            <option value="180" ${dbTuanLimit === 180 ? 'selected' : ''}>180 kỳ (6 tháng)</option>
            <option value="365" ${dbTuanLimit === 365 ? 'selected' : ''}>365 kỳ (1 năm)</option>
            <option value="all" ${dbTuanLimit === 'all' ? 'selected' : ''}>Toàn bộ (${endIdx + 1} kỳ)</option>
          </select>
        </div>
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
