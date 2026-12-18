function renderKqView(ws, showProvince = false) {
  if (!ws || !Array.isArray(historyData) || historyData.length === 0) return;
  const safeIdx = Math.min(Math.max(0, currentDateIdx), historyData.length - 1);
  const count = showProvince ? 1 : Math.min(30, safeIdx + 1);
  const shortLabels = ['DB', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];

  let cardsHtml = '';
  for (let offset = 0; offset < count; offset++) {
    const idx = safeIdx - offset;
    const dayObj = historyData[idx];
    if (!dayObj) continue;

    const parts = dayObj.date.split('/');
    const ddmm = `${parts[0]}/${parts[1]}`;
    const dt = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    const dow = dt.getDay();
    const dowFull = (DAYS_OF_WEEK_VN[dow] || '').toUpperCase();
    const provinceName = PROVINCES_BY_DAY[dow] || 'Hà Nội';

    const dauMap = Array.from({ length: 10 }, () => []);
    let combinedRows = '';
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
        const numsHtml = `<div class="flex items-center justify-center flex-wrap ${gIdx === 4 || gIdx === 7 ? 'gap-x-6' : 'gap-x-7'} gap-y-0.5">${slice.map(s => `<span>${s}</span>`).join('')}</div>`;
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

    const totalDisplayRows = Math.max(10, visualRows.length);
    for (let rowIdx = 0; rowIdx < totalDisplayRows; rowIdx++) {
      const vr = visualRows[rowIdx];
      const hasDauRow = rowIdx < 10;
      const tails = hasDauRow ? (dauMap[rowIdx] || []) : [];
      let rowLeft = '';
      if (vr) {
        if (vr.isFirstSubRow) {
          rowLeft += `<td ${vr.rowSpan > 1 ? `rowspan="${vr.rowSpan}"` : ''} class="border border-[#bdbdbd] bg-[#f7f7f7] text-left px-2.5 py-1.5 font-normal text-[#333] w-14 text-[15px] align-middle" style="font-family: Arial, Tahoma, sans-serif;">${shortLabels[vr.gIdx]}</td>`;
        }
        const topBorderCls = (vr.rowSpan > 1 && !vr.isFirstSubRow) ? 'border-t-0' : '';
        const bottomBorderCls = (vr.rowSpan > 1 && vr.isFirstSubRow) ? 'border-b-0' : '';
        rowLeft += `<td class="border border-[#bdbdbd] ${topBorderCls} ${bottomBorderCls} text-center px-3 ${vr.isDb ? 'py-1.5 font-bold text-[#d50000] text-[26px] leading-tight tracking-wide' : 'py-1.5 font-semibold text-[#111] text-[22px] leading-snug'} align-middle" style="font-family: Arial, Tahoma, sans-serif;">${vr.numsHtml}</td>`;
      } else {
        rowLeft = `<td colspan="2" class="border border-[#bdbdbd]"></td>`;
      }
      combinedRows += `
        <tr>
          ${rowLeft}
          <td class="border border-[#bdbdbd] text-center font-semibold text-[#111] w-11 py-1.5 text-[21px] bg-[#f7f7f7] align-middle" style="font-family: Arial, Tahoma, sans-serif;">${hasDauRow ? rowIdx : ''}</td>
          <td class="border border-[#bdbdbd] text-left px-2.5 py-1.5 font-semibold text-[#111] text-[21px] leading-tight w-[170px] align-middle" style="font-family: Arial, Tahoma, sans-serif;">${hasDauRow ? tails.join(', ') : ''}</td>
        </tr>
      `;
    }

    const headerTitle = offset === 0
      ? `${offset + 1}. XỔ SỐ MIỀN BẮC NGÀY ${ddmm} (${dowFull})`
      : `${offset + 1}. XSMB NGÀY ${ddmm} (${dowFull})`;

    cardsHtml += `
      <div class="border border-[#9e9e9e] bg-white mb-4 shadow-xs max-w-[700px] mx-auto">
        <div class="bg-[#c62828] text-white font-bold px-3 py-1.5 text-[16px] uppercase tracking-tight">
          ${headerTitle}
        </div>
        <table class="w-full border-collapse">
          <thead>
            <tr class="bg-[#f0f0f0] text-[#333] h-[32px]">
              <th colspan="2" class="border border-[#bdbdbd] px-2.5 text-[13px] font-bold italic text-left">
                <div class="flex items-center justify-between">
                  <span>XSMB &gt; XSMB ${DAYS_OF_WEEK_VN[dow] || ''} (${provinceName})</span>
                  ${offset === 0 ? `
                    <span class="not-italic flex items-center gap-1">
                      <button onclick="onGlobalDateChange(${Math.max(0, safeIdx - 1)})" class="px-1.5 bg-white border border-slate-400 rounded text-[11px] font-bold cursor-pointer hover:bg-orange-50">◀</button>
                      <button onclick="onGlobalDateChange(${Math.min(historyData.length - 1, safeIdx + 1)})" class="px-1.5 bg-white border border-slate-400 rounded text-[11px] font-bold cursor-pointer hover:bg-orange-50">▶</button>
                    </span>
                  ` : ''}
                </div>
              </th>
              <th class="border border-[#bdbdbd] text-[14px] font-bold w-11 text-center">ĐẦU</th>
              <th class="border border-[#bdbdbd] text-[14px] font-bold w-[170px] text-center">ĐUÔI</th>
            </tr>
          </thead>
          <tbody>${combinedRows}</tbody>
        </table>
      </div>
    `;
  }

  ws.innerHTML = cardsHtml;
}

function renderRegionalView(ws, modId) {
  if (ws) {
    ws.innerHTML = `<div class="border border-[#9e9e9e] bg-white p-4 text-center font-bold text-slate-600">Chuyên mục ${modId === 'kq-mien-trung' ? 'Xổ Số Miền Trung' : 'Xổ Số Miền Nam'} đang chờ nạp dữ liệu riêng.</div>`;
  }
}

function renderGuideView(ws) {
  if (ws) {
    ws.innerHTML = `<div class="border border-[#9e9e9e] bg-white p-3 text-xs leading-relaxed space-y-1.5"><div class="font-bold text-[#d84315] text-sm">Hướng dẫn sử dụng XUANTOCDO.VN</div><p>• Bấm <b>📂 Nạp file JSON thật</b> để nạp file dữ liệu thật và lưu vĩnh viễn vào IndexedDB.</p><p>• Mục <b>Soi cầu đặc biệt</b> đã tích hợp đủ Cầu ĐB Cặp, Bạch Thủ, Tam giác Pascal, Cầu Kẹp Số và Bạc Nhớ Markov.</p></div>`;
  }
}
