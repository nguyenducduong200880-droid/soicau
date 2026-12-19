function setXtdBridgeTarget(mode) {
  xtdBridgeTarget = mode;
  xtdSelectedBridgeIdx = -1;
  if (mode === 'db') {
    xtdBridgeIncludeRev = true;
  } else if (mode === 'db-bt') {
    xtdBridgeIncludeRev = false;
  }
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderSoiCauView(ws);
}

function setXtdBridgeMinDays(val) {
  xtdBridgeMinDays = parseInt(val, 10) || 1;
  xtdSelectedBridgeIdx = -1;
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderSoiCauView(ws);
}

function toggleXtdBridgeIncludeRev(checked) {
  xtdBridgeIncludeRev = !!checked;
  xtdSelectedBridgeIdx = -1;
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderSoiCauView(ws);
}

function setXtdBridgeLayout(mode) {
  xtdBridgeLayout = mode;
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderSoiCauView(ws);
}

function selectXtdBridge(idx) {
  xtdSelectedBridgeIdx = xtdSelectedBridgeIdx === idx ? -1 : idx;
  const ws = document.getElementById('xtdWorkspace');
  if (ws) renderSoiCauView(ws);
}

// === 3 THUẬT TOÁN SOI CẦU GIẢI ĐẶC BIỆT MỚI ===
function buildPascalDbHtml(dayObj) {
  const db = dayObj.giai[0][0];
  const g1 = dayObj.giai[1][0];
  const rows = [db + g1];
  while (rows[rows.length - 1].length > 2) {
    const prev = rows[rows.length - 1];
    let next = '';
    for (let i = 0; i < prev.length - 1; i++) {
      next += String((parseInt(prev[i], 10) + parseInt(prev[i + 1], 10)) % 10);
    }
    rows.push(next);
  }
  const finalPair = rows[rows.length - 1];
  const revPair = finalPair[1] + finalPair[0];
  const pyramidHtml = rows.map((r, idx) => {
    const isLast = idx === rows.length - 1;
    return `<div class="font-mono tracking-[0.25em] leading-relaxed ${isLast ? 'text-lg font-black text-[#d50000] bg-amber-100 inline-block px-3 py-0.5 rounded border border-amber-400 mt-1' : 'text-xs font-bold text-slate-700'}">${r}</div>`;
  }).join('');
  return `
    <div class="border border-[#9e9e9e] bg-white rounded overflow-hidden">
      <div class="bg-[#e3f2fd] text-[#0d47a1] font-bold px-2.5 py-1.5 text-xs border-b border-[#9e9e9e]">
        1. Tam giác Pascal (ĐB ${db} + G.1 ${g1})
      </div>
      <div class="p-3 text-center">
        ${pyramidHtml}
        <div class="mt-2 text-xs font-bold text-slate-800">
          Cặp Pascal kỳ ${dayObj.date}: <span class="text-[#d50000] text-sm">${finalPair}${finalPair !== revPair ? ' - ' + revPair : ''}</span>
        </div>
      </div>
    </div>
  `;
}

function buildKepSoAndDangSoHtml(dayObj) {
  const kepItems = [];
  const dangItems = [];
  for (let gIdx = 0; gIdx <= 5; gIdx++) {
    dayObj.giai[gIdx].forEach((numStr, nIdx) => {
      const label = `${PRIZE_SHORT_NAMES[gIdx]}${dayObj.giai[gIdx].length > 1 ? '.' + (nIdx + 1) : ''}`;
      // Dạng kẹp giữa X A X hoặc X AB X
      for (let i = 0; i <= numStr.length - 3; i++) {
        if (numStr[i] === numStr[i + 2] && numStr[i] !== numStr[i + 1]) {
          const pair = numStr[i] + numStr[i + 1];
          kepItems.push(`<span class="px-2 py-0.5 bg-orange-50 border border-orange-300 rounded text-xs font-bold">${label} (${numStr}) → <b class="text-[#d50000]">${pair}</b></span>`);
          break;
        }
      }
      // Dạng số chỉ gồm đúng 2 chữ số khác nhau
      const uniq = Array.from(new Set(numStr.split('')));
      if (numStr.length >= 4 && uniq.length === 2) {
        dangItems.push(`<span class="px-2 py-0.5 bg-emerald-50 border border-emerald-300 rounded text-xs font-bold">${label} (${numStr}) → <b class="text-[#2e7d32]">${uniq[0]}${uniq[1]} - ${uniq[1]}${uniq[0]}</b></span>`);
      }
    });
  }
  return `
    <div class="border border-[#9e9e9e] bg-white rounded overflow-hidden">
      <div class="bg-[#e3f2fd] text-[#0d47a1] font-bold px-2.5 py-1.5 text-xs border-b border-[#9e9e9e]">
        2. Cầu kẹp số & Cầu dạng số (ĐB → G.5)
      </div>
      <div class="p-2.5 space-y-2 text-xs">
        <div>
          <div class="font-bold text-[#bf360c] mb-1">• Dạng kẹp giữa (X-A-X):</div>
          <div class="flex flex-wrap gap-1.5">${kepItems.length ? kepItems.join('') : '<span class="text-slate-500 italic">Kỳ này không có giải kẹp số.</span>'}</div>
        </div>
        <div>
          <div class="font-bold text-[#1b5e20] mb-1">• Dạng chỉ gồm 2 chữ số (ABAA / AABB...):</div>
          <div class="flex flex-wrap gap-1.5">${dangItems.length ? dangItems.join('') : '<span class="text-slate-500 italic">Kỳ này không có giải dạng số đặc biệt.</span>'}</div>
        </div>
      </div>
    </div>
  `;
}

function buildBacNhoDbHtml(endIdx) {
  const targetLast2 = historyData[endIdx].giai[0][0].slice(-2);
  const tHead = targetLast2[0];
  const tTail = targetLast2[1];
  const exactNext = [];
  const touchCount = Array(10).fill(0);
  const sumCount = Array(10).fill(0);
  const pairCount = {};
  let matchExactCount = 0;
  let matchTouchCount = 0;

  for (let d = 0; d < endIdx; d++) {
    const cur2 = historyData[d].giai[0][0].slice(-2);
    const nxt2 = historyData[d + 1].giai[0][0].slice(-2);
    if (cur2 === targetLast2) {
      matchExactCount++;
      exactNext.push(`${historyData[d + 1].date.slice(0, 5)}→<b>${nxt2}</b>`);
    }
    if (cur2[0] === tHead || cur2[1] === tHead || cur2[0] === tTail || cur2[1] === tTail) {
      matchTouchCount++;
      const n0 = parseInt(nxt2[0], 10);
      const n1 = parseInt(nxt2[1], 10);
      touchCount[n0]++;
      if (n1 !== n0) touchCount[n1]++;
      sumCount[(n0 + n1) % 10]++;
      pairCount[nxt2] = (pairCount[nxt2] || 0) + 1;
    }
  }

  const topTouch = touchCount.map((c, i) => ({ val: i, c })).sort((a, b) => b.c - a.c).slice(0, 5);
  const topSum = sumCount.map((c, i) => ({ val: i, c })).sort((a, b) => b.c - a.c).slice(0, 5);
  const topPairs = Object.entries(pairCount).sort((a, b) => b[1] - a[1]).slice(0, 10);

  return `
    <div class="border border-[#9e9e9e] bg-white rounded overflow-hidden">
      <div class="bg-[#e3f2fd] text-[#0d47a1] font-bold px-2.5 py-1.5 text-xs border-b border-[#9e9e9e]">
        3. Bạc nhớ Giải Đặc Biệt (Markov bậc 1 — quét ${endIdx} kỳ lịch sử)
      </div>
      <div class="p-2.5 space-y-2 text-xs">
        <div>
          Khi kỳ trước về ĐB <b>${targetLast2}</b> (tìm thấy <b>${matchExactCount}</b> lần trong kho):<br>
          <div class="mt-1 text-slate-700">${exactNext.length ? exactNext.slice(-12).join(', ') : '<span class="italic text-slate-500">Chưa có lần lặp chính xác 2 số cuối trước đó.</span>'}</div>
        </div>
        <div class="pt-1 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <div class="font-bold text-[#bf360c] mb-1">Top Chạm hay nổ sau chạm ${tHead}/${tTail} (${matchTouchCount} mẫu):</div>
            <div class="flex flex-wrap gap-1">${topTouch.map(x => `<span class="px-1.5 py-0.5 bg-amber-50 border border-amber-300 rounded font-bold">Chạm ${x.val} (${x.c})</span>`).join('')}</div>
          </div>
          <div>
            <div class="font-bold text-[#1565c0] mb-1">Top Tổng hay nổ sau chạm ${tHead}/${tTail}:</div>
            <div class="flex flex-wrap gap-1">${topSum.map(x => `<span class="px-1.5 py-0.5 bg-blue-50 border border-blue-300 rounded font-bold">Tổng ${x.val} (${x.c})</span>`).join('')}</div>
          </div>
        </div>
        <div class="pt-1 border-t border-slate-200">
          <div class="font-bold text-slate-800 mb-1">Top 10 cặp ĐB về nhiều nhất ngày hôm sau:</div>
          <div class="flex flex-wrap gap-1">${topPairs.map(([p, c]) => `<span class="px-1.5 py-0.5 bg-slate-50 border border-slate-300 rounded font-bold"><b class="text-[#d50000]">${p}</b> (${c})</span>`).join('')}</div>
        </div>
      </div>
    </div>
  `;
}

function showXtdToast(msg, duration = 3500) {
  let el = document.getElementById('xtdToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'xtdToast';
    el.className = 'fixed top-4 left-1/2 -translate-x-1/2 z-[100] hidden max-w-[90vw] bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-lg shadow-xl border border-amber-400';
    document.body.appendChild(el);
  }
  el.innerHTML = String(msg).replace(/\n/g, '<br>');
  el.classList.remove('hidden');
  clearTimeout(window.__xtdToastTimer);
  window.__xtdToastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function copyTextToClipboard(text, successMsg = 'Đã copy vào bộ nhớ tạm!') {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    const ok = document.execCommand('copy');
    if (ok) {
      showXtdToast(successMsg, 4000);
      return;
    }
    throw new Error('copy command returned false');
  } catch (err) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showXtdToast(successMsg, 4000))
        .catch(() => showXtdToast('Không copy tự động được. Hãy bấm nút Tải file .md!'));
    } else {
      showXtdToast('Không copy tự động được. Hãy bấm nút Tải file .md!');
    }
  } finally {
    document.body.removeChild(ta);
  }
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showXtdToast(`⬇️ Đã tải file báo cáo: <b>${filename}</b>`, 3500);
}

function generateBridgeMarkdownReport(endIdx, parsed, isDbOnly, useRev) {
  const dateStr = historyData[endIdx].date;
  const modeName = isDbOnly
    ? (useRev ? 'Cầu Đặc Biệt Cặp (Có Lộn)' : 'Cầu Đặc Biệt Bạch Thủ (1 số, duyệt đủ 2 chiều i≠j)')
    : (useRev ? 'Cầu Loto Cặp (Có Lộn)' : 'Cầu Loto Bạch Thủ (1 số, duyệt đủ 2 chiều i≠j)');
  const refDigits = parsed[endIdx].digits;
  const uniqueNums = Array.from(new Set(xtdBridges.map(b => b.pair))).sort();

  const lines = [
    `# BÁO CÁO SOI CẦU CHUẨN TỪ CODE — KỲ ${dateStr}`,
    '',
    `> **LƯU Ý CHO NOTEBOOKLM:** Đây là số liệu chính xác 100% được tính bằng vòng lặp JavaScript trên toàn bộ ${refDigits.length} vị trí (${historyData.length} kỳ lịch sử). **Chỉ sử dụng đúng số liệu trong báo cáo này để phân tích, không tự suy đoán hay chạy lại vòng lặp.**`,
    '',
    `- **Chế độ:** ${modeName}`,
    `- **Biên độ tối thiểu:** ≥ ${xtdBridgeMinDays} ngày`,
    `- **Tổng số cầu phát sinh:** ${xtdBridges.length} cầu`,
    `- **Số con duy nhất (rút gọn):** ${uniqueNums.length} con`,
    `- **Dàn số duy nhất:** \`${uniqueNums.join(', ')}\``,
    '',
    '## Bảng Chi Tiết Các Cầu Chạy Thông (tối đa 200 cầu dài nhất)',
    '| STT | Số chốt | Biên độ | Vị trí 1 | Vị trí 2 | Chi tiết tọa độ |',
    '| :---: | :---: | :---: | :---: | :---: | :--- |'
  ];

  xtdBridges.slice(0, 200).forEach((b, idx) => {
    const l1 = refDigits[b.pos1] ? refDigits[b.pos1].label : `Vị trí ${b.pos1}`;
    const l2 = refDigits[b.pos2] ? refDigits[b.pos2].label : `Vị trí ${b.pos2}`;
    lines.push(`| ${idx + 1} | **${b.pair}** | ${b.streak}N | ${b.pos1} | ${b.pos2} | ${l1} + ${l2} |`);
  });

  return lines.join('\n');
}

function exportBridgeReport(action) {
  if (!window.__lastBridgeReportMd) {
    showXtdToast('Chưa có dữ liệu cầu để xuất.');
    return;
  }
  if (action === 'copy') {
    copyTextToClipboard(window.__lastBridgeReportMd, '📋 Đã copy Báo Cáo Soi Cầu chuẩn Markdown! Dán thẳng vào NotebookLM làm Source nhé.');
  } else {
    const dateSafe = (historyData[currentDateIdx]?.date || 'xsmb').replace(/\//g, '-');
    downloadTextFile(`bao_cao_soi_cau_${dateSafe}.md`, window.__lastBridgeReportMd);
  }
}

function renderSoiCauView(ws) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const parsed = historyData.map(flattenDayDigits);
  const endIdx = Math.min(Math.max(0, currentDateIdx), parsed.length - 1);
  const totalPos = parsed[endIdx].digits.length;
  const useRev = (xtdBridgeTarget === 'bt' || xtdBridgeTarget === 'db-bt') ? false : xtdBridgeIncludeRev;
  const isDbOnly = xtdBridgeTarget === 'db' || xtdBridgeTarget === 'db-bt';
  const isDbAlgoTab = xtdBridgeTarget === 'db-algo';

  const btnClass = (active) => active
    ? 'bg-[#e64a19] text-white font-bold px-2.5 py-1 rounded text-xs cursor-pointer'
    : 'bg-white text-slate-800 border border-slate-300 hover:bg-orange-50 font-bold px-2.5 py-1 rounded text-xs cursor-pointer';

  if (isDbAlgoTab) {
    const dayObj = historyData[endIdx];
    ws.innerHTML = `
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-orange-50 border border-orange-200 p-2 rounded">
          <div class="flex flex-wrap items-center gap-1.5">
            <button onclick="setXtdBridgeTarget('db')" class="${btnClass(false)}">Cầu ĐB Cặp (Lộn)</button>
            <button onclick="setXtdBridgeTarget('db-bt')" class="${btnClass(false)}">Cầu ĐB Bạch Thủ</button>
            <button onclick="setXtdBridgeTarget('db-algo')" class="${btnClass(true)}">Pascal / Kẹp Số / Bạc Nhớ</button>
          </div>
          <div class="text-xs font-bold text-[#bf360c]">Kỳ phân tích: ${dayObj.date}</div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-2">
          ${buildPascalDbHtml(dayObj)}
          ${buildKepSoAndDangSoHtml(dayObj)}
        </div>
        ${buildBacNhoDbHtml(endIdx)}
      </div>
    `;
    return;
  }

  xtdBridges = [];
  const isOrderedBt = !useRev; // Bạch thủ duyệt đủ cả 2 chiều (i !== j)
  for (let i = 0; i < totalPos; i++) {
    const jStart = isOrderedBt ? 0 : i + 1;
    for (let j = jStart; j < totalPos; j++) {
      if (i === j) continue;
      let streak = 0;
      let startIdx = endIdx;
      const steps = [];
      for (let d = endIdx - 1; d >= 0; d--) {
        if (!parsed[d] || !parsed[d + 1] || i >= parsed[d].digits.length || j >= parsed[d].digits.length) {
          break;
        }
        const p1 = parsed[d].digits[i].ch + parsed[d].digits[j].ch;
        const p2 = parsed[d].digits[j].ch + parsed[d].digits[i].ch;
        const nextDb = historyData[d + 1].giai[0][0].slice(-2);
        const nextSet = isDbOnly ? new Set([nextDb]) : parsed[d + 1].lotoSet;
        const h1 = nextSet.has(p1);
        const h2 = useRev && nextSet.has(p2);
        if (h1 || h2) {
          streak++;
          startIdx = d;
          steps.unshift(`${parsed[d].date.slice(0, 5)} ghép <b>${p1}</b> → ${parsed[d + 1].date.slice(0, 5)} về <b>${h1 ? p1 : p2}</b>`);
        } else {
          break;
        }
      }
      if (streak >= xtdBridgeMinDays) {
        const ref = parsed[endIdx].digits;
        xtdBridges.push({ pos1: i, pos2: j, streak, startIdx, endIdx, pair: ref[i].ch + ref[j].ch, steps });
      }
    }
  }

  xtdBridges.sort((a, b) => b.streak - a.streak || a.pair.localeCompare(b.pair));
  if (xtdSelectedBridgeIdx >= xtdBridges.length) xtdSelectedBridgeIdx = -1;

  window.__lastBridgeReportMd = generateBridgeMarkdownReport(endIdx, parsed, isDbOnly, useRev);

  const chipsHtml = xtdBridges.length === 0
    ? '<span class="text-slate-500 text-xs">Không tìm thấy đường cầu nào đạt biên độ này.</span>'
    : xtdBridges.slice(0, 120).map((b, idx) => {
        const active = idx === xtdSelectedBridgeIdx;
        return `<button onclick="selectXtdBridge(${idx})" class="px-2 py-0.5 rounded border text-xs font-bold cursor-pointer ${active ? 'bg-blue-700 text-white border-blue-800' : 'bg-white text-slate-800 border-slate-300 hover:bg-amber-50'}">${b.pair} (${b.streak}N)</button>`;
      }).join('');

  let boardsHtml = '';
  if (xtdSelectedBridgeIdx === -1) {
    const allPos = new Set();
    xtdBridges.forEach(b => { allPos.add(b.pos1); allPos.add(b.pos2); });
    boardsHtml = buildXtdBridgeBoardHtml(endIdx, allPos, null, null);
  } else {
    const b = xtdBridges[xtdSelectedBridgeIdx];
    const cards = [];
    for (let d = b.startIdx; d <= b.endIdx; d++) {
      const hitSet = new Set();
      if (d > b.startIdx && parsed[d - 1] && b.pos1 < parsed[d - 1].digits.length && b.pos2 < parsed[d - 1].digits.length) {
        const prev1 = parsed[d - 1].digits[b.pos1].ch + parsed[d - 1].digits[b.pos2].ch;
        const prev2 = parsed[d - 1].digits[b.pos2].ch + parsed[d - 1].digits[b.pos1].ch;
        hitSet.add(prev1);
        if (useRev) hitSet.add(prev2);
      }
      cards.push(buildXtdBridgeBoardHtml(d, null, b, hitSet));
    }
    boardsHtml = `<div class="${xtdBridgeLayout === 'horizontal' ? 'flex gap-2 overflow-x-auto pb-2' : 'space-y-2'}">${cards.join('')}</div>`;
  }

  ws.innerHTML = `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 bg-orange-50 border border-orange-200 p-2 rounded">
        <div class="flex flex-wrap items-center gap-1.5">
          ${currentModule === 'chu-ky-db' ? `
            <button onclick="setXtdBridgeTarget('db')" class="${btnClass(xtdBridgeTarget === 'db')}">Cầu ĐB Cặp (Lộn)</button>
            <button onclick="setXtdBridgeTarget('db-bt')" class="${btnClass(xtdBridgeTarget === 'db-bt')}">Cầu ĐB Bạch Thủ</button>
            <button onclick="setXtdBridgeTarget('db-algo')" class="${btnClass(false)}">Pascal / Kẹp Số / Bạc Nhớ</button>
          ` : `
            <button onclick="setXtdBridgeTarget('loto')" class="${btnClass(xtdBridgeTarget === 'loto')}">Cầu Loto (27 giải)</button>
            <button onclick="setXtdBridgeTarget('bt')" class="${btnClass(xtdBridgeTarget === 'bt')}">Cầu Bạch Thủ (1 số)</button>
            <button onclick="setXtdBridgeTarget('db')" class="${btnClass(xtdBridgeTarget === 'db')}">Cầu ĐB Cặp (Lộn)</button>
            <button onclick="setXtdBridgeTarget('db-bt')" class="${btnClass(xtdBridgeTarget === 'db-bt')}">Cầu ĐB Bạch Thủ</button>
            <button onclick="setXtdBridgeTarget('db-algo')" class="${btnClass(false)}">Pascal / Kẹp Số / Bạc Nhớ</button>
          `}
          <select onchange="setXtdBridgeMinDays(this.value)" class="border border-slate-400 bg-white px-2 py-1 rounded text-xs font-bold">
            ${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${xtdBridgeMinDays === n ? 'selected' : ''}>Biên độ ≥ ${n}N</option>`).join('')}
          </select>
          <label class="inline-flex items-center gap-1 bg-white border border-slate-300 px-2 py-1 rounded text-xs font-bold cursor-pointer">
            <input type="checkbox" ${useRev ? 'checked' : ''} ${(xtdBridgeTarget === 'bt' || xtdBridgeTarget === 'db-bt') ? 'disabled' : ''} onchange="toggleXtdBridgeIncludeRev(this.checked)"> Cả lộn
          </label>
        </div>
        <div class="flex flex-wrap items-center gap-1">
          <button onclick="exportBridgeReport('copy')" class="bg-[#1565c0] hover:bg-[#0d47a1] text-white font-bold px-2.5 py-1 rounded text-xs cursor-pointer" title="Copy báo cáo chuẩn Markdown để dán vào NotebookLM">📋 Copy cho NotebookLM</button>
          <button onclick="exportBridgeReport('download')" class="bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-bold px-2.5 py-1 rounded text-xs cursor-pointer" title="Tải file .md để upload lên NotebookLM">⬇️ Tải .md</button>
          <button onclick="setXtdBridgeLayout('horizontal')" class="${btnClass(xtdBridgeLayout === 'horizontal')}">Xếp ngang</button>
          <button onclick="setXtdBridgeLayout('vertical')" class="${btnClass(xtdBridgeLayout === 'vertical')}">Xếp dọc</button>
        </div>
      </div>
      <div class="text-xs font-bold text-[#bf360c]">
        ${isDbOnly ? 'Soi cầu ĐẶC BIỆT' : 'Soi cầu vị trí'} đến ngày ${historyData[endIdx].date} — Tìm thấy ${xtdBridges.length} cầu chạy thông ≥ ${xtdBridgeMinDays} ngày:
      </div>
      <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 bg-slate-50 border border-slate-300 rounded">
        ${chipsHtml}
      </div>
      ${boardsHtml}
    </div>
  `;
}

function buildXtdBridgeBoardHtml(dayIdx, allPosSet, pinnedBridge, hitSet) {
  const dayObj = historyData[dayIdx];
  let gPos = 0;
  let rows = '';
  dayObj.giai.forEach((group, gIdx) => {
    const isRed = gIdx === 0 || gIdx === 7;
    const perRow = group.length === 6 ? 3 : (group.length === 4 && gIdx === 4 ? 2 : group.length);
    const totalRows = Math.ceil(group.length / perRow);
    for (let r = 0; r < totalRows; r++) {
      const slice = group.slice(r * perRow, (r + 1) * perRow);
      rows += '<tr>';
      if (r === 0) {
        rows += `<td rowspan="${totalRows}" class="xtd-kq-label ${isRed ? 'text-[#d50000]' : ''} text-[13px]">${PRIZE_FULL_NAMES[gIdx]}</td>`;
      }
      rows += `<td class="${gIdx === 0 ? 'text-[22px] py-1 font-bold' : 'text-[18px] py-1 font-semibold'}"><div class="flex items-center justify-around flex-wrap gap-x-3 gap-y-0.5">`;
      slice.forEach(numStr => {
        const isHit = hitSet && hitSet.has(numStr.slice(-2));
        let dHtml = '';
        for (let c = 0; c < numStr.length; c++) {
          const pIdx = gPos++;
          let cls = `d-cell ${isRed ? 'text-[#d50000]' : 'text-[#111]'}`;
          if (pinnedBridge) {
            if (pIdx === pinnedBridge.pos1) cls += ' d-pin-1';
            else if (pIdx === pinnedBridge.pos2) cls += ' d-pin-2';
          } else if (allPosSet && allPosSet.has(pIdx)) {
            cls += ' d-has-cau';
          }
          dHtml += `<span class="${cls}">${numStr[c]}</span>`;
        }
        rows += `<span class="${isHit ? 'loto-hit-box' : ''}">${dHtml}</span>`;
      });
      rows += '</div></td></tr>';
    }
  });
  return `
    <div class="${xtdBridgeLayout === 'horizontal' && pinnedBridge ? 'min-w-[300px] flex-1' : 'w-full'} border border-[#9e9e9e] bg-white">
      <div class="bg-[#fff3e0] border-b border-[#bdbdbd] px-2 py-1 text-center font-bold text-xs text-[#d84315]">
        KQXS Miền Bắc ngày ${dayObj.date}
      </div>
      <table class="xtd-kq-table"><tbody>${rows}</tbody></table>
    </div>
  `;
}

function computeFullYearBridgeBacktest(parsedSlice, includeRev = true) {
  const res = {};
  for (let k = 3; k <= 8; k++) {
    res[String(k)] = { label: `Cầu ${k} ngày`, kèo: 0, trúngCặp: 0, tổngNháy: 0, tổngConĐánh: 0 };
  }
  if (!Array.isArray(parsedSlice) || parsedSlice.length < 6) return res;
  for (let d = Math.max(5, parsedSlice.length - 30); d < parsedSlice.length - 1; d++) {
    if (!parsedSlice[d] || !parsedSlice[d + 1]) continue;
    const totalPos = parsedSlice[d].digits.length;
    for (let i = 0; i < totalPos; i++) {
      for (let j = i + 1; j < totalPos; j++) {
        let streak = 0;
        for (let k = d - 1; k >= Math.max(0, d - 8); k--) {
          if (!parsedSlice[k] || !parsedSlice[k + 1] || i >= parsedSlice[k].digits.length || j >= parsedSlice[k].digits.length) {
            break;
          }
          const p1 = parsedSlice[k].digits[i].ch + parsedSlice[k].digits[j].ch;
          const p2 = parsedSlice[k].digits[j].ch + parsedSlice[k].digits[i].ch;
          if (parsedSlice[k + 1].lotoSet.has(p1) || (includeRev && parsedSlice[k + 1].lotoSet.has(p2))) streak++;
          else break;
        }
        if (streak >= 3 && streak <= 8) {
          const b = res[String(streak)];
          const t1 = parsedSlice[d].digits[i].ch + parsedSlice[d].digits[j].ch;
          const t2 = parsedSlice[d].digits[j].ch + parsedSlice[d].digits[i].ch;
          const h1 = parsedSlice[d + 1].lotoSet.has(t1) ? 1 : 0;
          const h2 = (includeRev && t1 !== t2 && parsedSlice[d + 1].lotoSet.has(t2)) ? 1 : 0;
          b.kèo++;
          if (h1 || h2) b.trúngCặp++;
          b.tổngNháy += (h1 + h2);
          b.tổngConĐánh += (includeRev && t1 !== t2) ? 2 : 1;
        }
      }
    }
  }
  return res;
}

function renderCauDepView(ws) {
  if (ws) renderSoiCauView(ws);
}
