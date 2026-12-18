function setFreqOrientation(mode) {
  freqOrientation = mode;
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderTanSuatView(ws);
}

function renderTanSuatView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const startIdx = Math.max(0, endIdx - 29);

  const sliceDays = [];
  for (let d = endIdx; d >= startIdx; d--) {
    const dayObj = historyData[d];
    const hits = {};
    dayObj.giai.forEach((group, gIdx) => {
      group.forEach(numStr => {
        const pair = numStr.slice(-2);
        hits[pair] = (hits[pair] || 0) + 1;
        if (gIdx === 0) hits[pair + '_db'] = true;
      });
    });
    const parts = dayObj.date.split('/');
    sliceDays.push({ shortDate: `${parts[0]}/${parts[1]}`, hits });
  }

  const selectedArr = Array.from(freqSelectedNums).sort();
  const btnClass = (active) => active
    ? 'bg-[#e64a19] text-white font-bold px-2.5 py-1 rounded text-xs cursor-pointer'
    : 'bg-white text-slate-800 border border-slate-300 hover:bg-orange-50 font-bold px-2.5 py-1 rounded text-xs cursor-pointer';

  let tableHtml = '';
  if (freqOrientation === 'ngang') {
    tableHtml += '<thead><tr><th>Loto</th>' + sliceDays.map(d => `<th>${d.shortDate}</th>`).join('') + '</tr></thead><tbody>';
    selectedArr.forEach(num => {
      tableHtml += `<tr><th>${num}</th>`;
      sliceDays.forEach(d => {
        const c = d.hits[num];
        const isDb = d.hits[num + '_db'];
        tableHtml += c
          ? `<td class="${isDb ? 'bg-amber-200 text-[#d50000] font-extrabold' : 'bg-white font-bold'}">${c}</td>`
          : `<td class="bg-slate-300/80"></td>`;
      });
      tableHtml += '</tr>';
    });
    tableHtml += '</tbody>';
  } else {
    tableHtml += '<thead><tr><th>Ngày</th>' + selectedArr.map(n => `<th>${n}</th>`).join('') + '</tr></thead><tbody>';
    sliceDays.forEach(d => {
      tableHtml += `<tr><th>${d.shortDate}</th>`;
      selectedArr.forEach(num => {
        const c = d.hits[num];
        const isDb = d.hits[num + '_db'];
        tableHtml += c
          ? `<td class="${isDb ? 'bg-amber-200 text-[#d50000] font-extrabold' : 'bg-white font-bold'}">${c}</td>`
          : `<td class="bg-slate-300/80"></td>`;
      });
      tableHtml += '</tr>';
    });
    tableHtml += '</tbody>';
  }

  ws.innerHTML = `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 bg-orange-50 border border-orange-200 p-2 rounded">
        <div class="text-xs font-bold text-[#bf360c]">
          Thống kê tần suất loto ${sliceDays.length} kỳ gần nhất (nền vàng/chữ đỏ là giải Đặc Biệt).
        </div>
        <div class="flex items-center gap-1.5">
          <button onclick="setFreqOrientation('ngang')" class="${btnClass(freqOrientation === 'ngang')}">Xem chiều ngang</button>
          <button onclick="setFreqOrientation('doc')" class="${btnClass(freqOrientation === 'doc')}">Xem chiều dọc</button>
        </div>
      </div>
      <div class="overflow-auto border border-[#9e9e9e] max-h-[65vh] bg-white">
        <table class="xtd-matrix">${tableHtml}</table>
      </div>
    </div>
  `;
}

function renderTanSoNhipView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const latestDate = historyData[endIdx].date;
  const startIdx = Math.max(0, endIdx - 99);
  const totalDays = endIdx - startIdx + 1;

  const stats = [];
  for (let i = 0; i < 100; i++) {
    const pair = String(i).padStart(2, '0');
    let totalHits = 0;
    let currentGan = 0;
    let maxGan = 0;
    let runGan = 0;
    let foundRecent = false;
    let lastDate = 'Chưa về';
    const hitIndices = [];

    for (let d = endIdx; d >= startIdx; d--) {
      let hitToday = false;
      historyData[d].giai.forEach(g => g.forEach(numStr => {
        if (numStr.slice(-2) === pair) {
          hitToday = true;
          totalHits++;
        }
      }));
      if (hitToday) {
        hitIndices.push(d);
        if (!foundRecent) {
          foundRecent = true;
          lastDate = historyData[d].date;
        }
        if (runGan > maxGan) maxGan = runGan;
        runGan = 0;
      } else {
        runGan++;
        if (!foundRecent) currentGan++;
      }
    }
    if (runGan > maxGan) maxGan = runGan;

    let avgRhythm = '-';
    if (hitIndices.length >= 2) {
      let gapSum = 0;
      for (let k = 0; k < hitIndices.length - 1; k++) {
        gapSum += (hitIndices[k] - hitIndices[k + 1]);
      }
      avgRhythm = (gapSum / (hitIndices.length - 1)).toFixed(1) + ' ngày';
    }

    stats.push({ pair, avgRhythm, maxGan, currentGan, totalHits, lastDate });
  }

  stats.sort((a, b) => b.totalHits - a.totalHits || a.currentGan - b.currentGan);
  const rowsHtml = stats.map((item, idx) => `
    <tr class="hover:bg-orange-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}">
      <td class="border border-[#bdbdbd] py-1 text-center font-extrabold text-[#d50000]">${item.pair}</td>
      <td class="border border-[#bdbdbd] py-1 text-center font-bold">${item.avgRhythm}</td>
      <td class="border border-[#bdbdbd] py-1 text-center">${item.maxGan} ngày</td>
      <td class="border border-[#bdbdbd] py-1 text-center font-bold ${item.currentGan >= 10 ? 'bg-amber-100 text-[#bf360c]' : ''}">${item.currentGan} ngày</td>
      <td class="border border-[#bdbdbd] py-1 text-center font-bold">${item.totalHits} lần</td>
      <td class="border border-[#bdbdbd] py-1 text-center">${item.lastDate}</td>
    </tr>
  `).join('');

  ws.innerHTML = `
    <div class="space-y-2">
      <div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">
        Thống kê tần số nhịp loto trong <b>${totalDays}</b> kỳ gần nhất (tính đến <b>${latestDate}</b>).
      </div>
      <div class="overflow-auto border border-[#9e9e9e] max-h-[65vh] bg-white">
        <table class="w-full border-collapse text-xs">
          <thead>
            <tr class="bg-[#e3f2fd] text-[#0d47a1] sticky top-0">
              <th class="border border-[#9e9e9e] py-1.5 w-14">Loto</th>
              <th class="border border-[#9e9e9e] py-1.5">Nhịp nghỉ TB</th>
              <th class="border border-[#9e9e9e] py-1.5">Gan cực đại</th>
              <th class="border border-[#9e9e9e] py-1.5">Gan hiện tại</th>
              <th class="border border-[#9e9e9e] py-1.5">Tổng về</th>
              <th class="border border-[#9e9e9e] py-1.5">Về gần nhất</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderLotoGanView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const latestDate = historyData[endIdx].date;

  const stats = [];
  for (let i = 0; i < 100; i++) {
    const pair = String(i).padStart(2, '0');
    let ganDays = 0, lastDate = 'Chưa về', totalHits = 0, foundRecent = false;
    for (let d = endIdx; d >= 0; d--) {
      let hitToday = false;
      historyData[d].giai.forEach(g => g.forEach(numStr => {
        if (numStr.slice(-2) === pair) {
          hitToday = true;
          totalHits++;
        }
      }));
      if (hitToday && !foundRecent) {
        foundRecent = true;
        lastDate = historyData[d].date;
      }
      if (!foundRecent) ganDays++;
    }
    stats.push({ pair, ganDays, lastDate, totalHits });
  }

  stats.sort((a, b) => b.ganDays - a.ganDays || a.totalHits - b.totalHits);
  const rowsHtml = stats.slice(0, 40).map((item, idx) => `
    <tr class="hover:bg-orange-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}">
      <td class="border border-[#bdbdbd] py-1 text-center font-bold">${idx + 1}</td>
      <td class="border border-[#bdbdbd] py-1 text-center font-extrabold text-[#d50000]">${item.pair}</td>
      <td class="border border-[#bdbdbd] py-1 text-center font-bold ${item.ganDays >= 10 ? 'bg-amber-100 text-[#bf360c]' : ''}">${item.ganDays} ngày</td>
      <td class="border border-[#bdbdbd] py-1 text-center">${item.lastDate}</td>
      <td class="border border-[#bdbdbd] py-1 text-center font-bold">${item.totalHits} lần</td>
    </tr>
  `).join('');

  ws.innerHTML = `
    <div class="space-y-2">
      <div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">
        Thống kê loto gan Miền Bắc tính đến ngày <b>${latestDate}</b> (trên tổng <b>${endIdx + 1}</b> kỳ).
      </div>
      <div class="overflow-auto border border-[#9e9e9e] max-h-[65vh] bg-white">
        <table class="w-full border-collapse text-xs">
          <thead>
            <tr class="bg-[#e3f2fd] text-[#0d47a1] sticky top-0">
              <th class="border border-[#9e9e9e] py-1.5 w-10">STT</th>
              <th class="border border-[#9e9e9e] py-1.5 w-16">Loto</th>
              <th class="border border-[#9e9e9e] py-1.5">Số ngày chưa về</th>
              <th class="border border-[#9e9e9e] py-1.5">Ngày về gần nhất</th>
              <th class="border border-[#9e9e9e] py-1.5">Tổng lần về</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderLotoTheoGiaiView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 29), endIdx + 1);

  const cardsHtml = PRIZE_FULL_NAMES.map((pName, gIdx) => {
    const counts = {};
    slice.forEach(d => d.giai[gIdx].forEach(numStr => {
      const pair = numStr.slice(-2);
      counts[pair] = (counts[pair] || 0) + 1;
    }));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
    return `
      <div class="border border-[#9e9e9e] bg-white rounded overflow-hidden">
        <div class="bg-[#e3f2fd] text-[#0d47a1] font-bold px-2.5 py-1 text-xs border-b border-[#9e9e9e]">
          ${pName} (${PRIZE_SHORT_NAMES[gIdx]})
        </div>
        <div class="p-2 flex flex-wrap gap-1.5 text-xs">
          ${top.map(([num, c]) => `<span class="px-1.5 py-0.5 border border-slate-300 rounded bg-slate-50 font-bold"><b class="text-[#d50000]">${num}</b>: ${c}</span>`).join('')}
        </div>
      </div>
    `;
  }).join('');

  ws.innerHTML = `
    <div class="space-y-2">
      <div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">
        Thống kê loto theo từng giải trong <b>${slice.length}</b> kỳ gần nhất (tính đến <b>${historyData[endIdx].date}</b>).
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${cardsHtml}</div>
    </div>
  `;
}

function renderDauDuoiView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 29), endIdx + 1);
  const head = Array(10).fill(0), tail = Array(10).fill(0);
  slice.forEach(d => d.giai.forEach(g => g.forEach(numStr => {
    const p = numStr.slice(-2);
    head[parseInt(p[0], 10)]++;
    tail[parseInt(p[1], 10)]++;
  })));
  const rows = Array.from({ length: 10 }, (_, i) => `
    <tr class="${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}">
      <td class="border border-[#bdbdbd] py-1.5 text-center font-extrabold text-[#d50000]">${i}</td>
      <td class="border border-[#bdbdbd] py-1.5 text-center font-bold">${head[i]} lần</td>
      <td class="border border-[#bdbdbd] py-1.5 text-center font-bold">${tail[i]} lần</td>
    </tr>
  `).join('');
  ws.innerHTML = `
    <div class="space-y-2">
      <div class="bg-orange-50 border border-orange-200 p-2 rounded text-xs font-bold text-[#bf360c]">
        Thống kê đầu đuôi loto trong <b>${slice.length}</b> kỳ gần nhất (tính đến <b>${historyData[endIdx].date}</b>).
      </div>
      <table class="w-full border-collapse text-xs bg-white border border-[#9e9e9e]">
        <thead><tr class="bg-[#e3f2fd] text-[#0d47a1]"><th class="border border-[#9e9e9e] py-1.5 w-20">Đầu / Đuôi</th><th class="border border-[#9e9e9e] py-1.5">Tổng về Đầu</th><th class="border border-[#9e9e9e] py-1.5">Tổng về Đuôi</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderDanTuanView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const endIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const slice = historyData.slice(Math.max(0, endIdx - 6), endIdx + 1);
  const counts = {};
  slice.forEach(d => d.giai.forEach(g => g.forEach(n => {
    const p = n.slice(-2);
    counts[p] = (counts[p] || 0) + 1;
  })));
  const hot = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12);
  ws.innerHTML = `<div class="border border-[#9e9e9e] bg-white p-3 space-y-2"><div class="font-bold text-[#bf360c]">Dàn loto nổi bật 7 ngày gần nhất (đến ${historyData[endIdx].date}):</div><div class="flex flex-wrap gap-2">${hot.map(([num, c]) => `<span class="px-2.5 py-1 bg-orange-50 border border-orange-300 rounded font-extrabold text-sm"><b class="text-[#d50000]">${num}</b> (${c} nháy)</span>`).join('')}</div></div>`;
}

function renderTkeHotView(ws) {
  if (ws) renderLotoGanView(ws);
}
