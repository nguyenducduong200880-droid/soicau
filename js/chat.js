function toggleXtdChat() {
  const panel = document.getElementById('xtdChatPanel');
  if (!panel) return;
  panel.classList.toggle('hidden');
  panel.classList.toggle('flex');
}

function promptGeminiApiKey() {
  const cur = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  const val = prompt('Dán Gemini API Key (lấy miễn phí tại aistudio.google.com) để bật chat AI tự do.\nĐể trống và bấm OK nếu muốn dùng chế độ thống kê nội bộ (không cần key):', cur);
  if (val === null) return;
  const trimmed = val.trim();
  if (trimmed) {
    localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    appendChatBubble('ai', '✅ Đã lưu <b>Gemini API Key</b> trên trình duyệt của bạn! Giờ bạn có thể hỏi đáp tự do.');
  } else {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
    appendChatBubble('ai', 'ℹ️ Đã xóa API Key. Khung chat chuyển về chế độ <b>Phân tích dữ liệu nội bộ (Offline)</b>.');
  }
}

function copyLocalStatsForGemini() {
  const summary = buildLocalStatsSummary();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(summary).then(() => {
      appendChatBubble('ai', '📋 Đã copy toàn bộ tóm tắt dữ liệu thật! Bạn chỉ cần dán (Ctrl+V) vào khung chat Gemini để phân tích sâu hơn.');
    }).catch(() => {
      appendChatBubble('ai', '<b>Báo cáo dữ liệu thật:</b><br>' + summary);
    });
  } else {
    appendChatBubble('ai', '<b>Báo cáo dữ liệu thật:</b><br>' + summary);
  }
}

function appendChatBubble(role, htmlText) {
  const box = document.getElementById('xtdChatMessages');
  if (!box) return;
  const div = document.createElement('div');
  div.className = role === 'user'
    ? 'ml-auto max-w-[85%] bg-[#e64a19] text-white rounded-lg px-2.5 py-1.5 font-medium'
    : 'mr-auto max-w-[92%] bg-white border border-slate-300 text-slate-800 rounded-lg px-2.5 py-1.5 leading-relaxed';
  div.innerHTML = htmlText;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

function buildLocalStatsSummary() {
  if (!Array.isArray(historyData) || historyData.length === 0) return 'Chưa có dữ liệu.';
  const latest = historyData[historyData.length - 1];
  const ganList = [];
  for (let i = 0; i < 100; i++) {
    const pair = String(i).padStart(2, '0');
    let gan = 0;
    for (let d = historyData.length - 1; d >= 0; d--) {
      let hit = false;
      historyData[d].giai.forEach(g => g.forEach(n => {
        if (n.slice(-2) === pair) hit = true;
      }));
      if (hit) break;
      gan++;
    }
    ganList.push({ pair, gan });
  }
  ganList.sort((a, b) => b.gan - a.gan);
  const topGan = ganList.slice(0, 10).map(x => `${x.pair} (${x.gan} ngày)`).join(', ');
  return `Tổng số kỳ đang lưu: ${historyData.length} kỳ. Kỳ mới nhất: ${latest.date}, ĐB: ${latest.giai[0][0]}. Top 10 lô gan nhất: ${topGan}.`;
}

function answerLocalQuery(rawQuery) {
  if (!Array.isArray(historyData) || historyData.length === 0) return 'Chưa có dữ liệu.';
  const q = rawQuery.toLowerCase();
  const latest = historyData[historyData.length - 1];
  const latestYear = latest.date.split('/')[2];

  if (q.includes('cầu') || q.includes('cau') || q.includes('tỷ lệ') || q.includes('ty le') || q.includes('bạch thủ') || q.includes('bach thu')) {
    const yearSlice = historyData.filter(d => d.date.endsWith('/' + latestYear)).map(flattenDayDigits);
    if (yearSlice.length < 6) return 'Dữ liệu năm ' + latestYear + ' hiện chưa đủ 6 kỳ để tính tỷ lệ thắng cầu.';
    const isBtOnly = q.includes('bạch thủ') || q.includes('bach thu');
    const bt = computeFullYearBridgeBacktest(yearSlice, !isBtOnly);
    const matchDay = q.match(/[3-8]/);
    const b = bt[matchDay ? matchDay[0] : '5'] || bt['5'];
    const pctCap = b.kèo > 0 ? ((b.trúngCặp / b.kèo) * 100).toFixed(2) : '0.00';
    const pctNhay = b.tổngConĐánh > 0 ? ((b.tổngNháy / b.tổngConĐánh) * 100).toFixed(2) : '0.00';
    return `<b>📊 ${b.label} ${isBtOnly ? '(Bạch thủ)' : '(Cặp)'}:</b> Nổ ${b.trúngCặp}/${b.kèo} (${pctCap}%), ăn/con ${pctNhay}%.`;
  }

  if (q.includes('gan')) {
    const ganList = [];
    for (let i = 0; i < 100; i++) {
      const pair = String(i).padStart(2, '0');
      let gan = 0;
      for (let d = historyData.length - 1; d >= 0; d--) {
        let hit = false;
        historyData[d].giai.forEach(g => g.forEach(n => {
          if (n.slice(-2) === pair) hit = true;
        }));
        if (hit) break;
        gan++;
      }
      ganList.push({ pair, gan });
    }
    ganList.sort((a, b) => b.gan - a.gan);
    return `<b>🔥 Top 10 lô gan nhất (${latest.date}):</b><br>` + ganList.slice(0, 10).map((x, idx) => `${idx + 1}. <b>${x.pair}</b> (${x.gan} ngày)`).join('<br>');
  }

  if (q.includes('kết quả') || q.includes('ket qua') || q.includes('hôm nay') || q.includes('đb') || q.includes('mới nhất')) {
    return `<b>📅 Kỳ mới nhất (${latest.date}):</b> ĐB <b class="text-red-600">${latest.giai[0][0]}</b>, G.1 <b>${latest.giai[1][0]}</b>, G.7 <b>${latest.giai[7].join(', ')}</b>.`;
  }

  return `<b>Tóm tắt dữ liệu thật hiện có:</b><br>${buildLocalStatsSummary()}`;
}

async function callGeminiWithSearch(userPrompt, systemText, apiKey) {
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: userPrompt }] }],
      tools: [{ google_search: {} }],
      systemInstruction: { parts: [{ text: systemText }] }
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const candidate = data.candidates?.[0];
  return { text: candidate?.content?.parts?.[0]?.text || 'Chưa nhận được phản hồi.' };
}

async function handleXtdChatSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('xtdChatInput');
  const btn = document.getElementById('xtdChatSendBtn');
  const query = (input.value || '').trim();
  if (!query) return;
  input.value = '';
  appendChatBubble('user', query);

  const userApiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!userApiKey) {
    appendChatBubble('ai', answerLocalQuery(query));
    return;
  }

  const loadingBubble = appendChatBubble('ai', '<i>Đang tra cứu dữ liệu & phân tích với Gemini...</i>');
  btn.disabled = true;
  try {
    const sys = `Bạn là trợ lý AI chuyên thống kê Xổ Số Miền Bắc. Dữ liệu nội bộ: ${buildLocalStatsSummary()}.`;
    const { text } = await callGeminiWithSearch(query, sys, userApiKey);
    loadingBubble.innerHTML = text.replace(/\n/g, '<br>');
  } catch (err) {
    loadingBubble.innerHTML = `<div class="text-amber-700 text-[10px] mb-1">Không gọi được API (${err.message}). Trả lời nội bộ:</div>${answerLocalQuery(query)}`;
  } finally {
    btn.disabled = false;
  }
}

async function autoFetchLatestXsmbRealtime() {
  const userApiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  if (!userApiKey) {
    appendChatBubble('ai', '🔑 Chưa gắn Gemini API Key. Bấm nút <b>🔑 Key</b> ở góc trên khung chat.');
    return;
  }
  const bubble = appendChatBubble('ai', '<i>Đang tìm kết quả XSMB mới nhất...</i>');
  try {
    const { text } = await callGeminiWithSearch(
      'Tra cứu kết quả xổ số miền Bắc (XSMB) kỳ quay mới nhất gần đây nhất.',
      'Chỉ trả về kết quả XSMB mới nhất tìm được.',
      userApiKey
    );
    bubble.innerHTML = `<b>Kết quả XSMB mới nhất:</b><br>${text.replace(/\n/g, '<br>')}`;
  } catch (err) {
    bubble.innerHTML = `<span class="text-red-600">Lỗi: ${err.message}</span>`;
  }
}
