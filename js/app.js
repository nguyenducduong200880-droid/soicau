function openXtdModule(modId) {
  currentModule = modId;
  document.querySelectorAll('.menu-link').forEach(el => el.classList.remove('active'));
  const activeNav = document.getElementById(`nav-${modId}`);
  if (activeNav) activeNav.classList.add('active');

  const headingEl = document.getElementById('xtdMainHeading');
  const ws = document.getElementById('xtdWorkspace');
  const globalFilterEl = document.getElementById('globalFilterControls');
  if (globalFilterEl) {
    globalFilterEl.classList.toggle('hidden', modId === 'db-tuan');
  }

  if (modId === 'kq-mien-bac' || modId === 'kq-tinh') {
    headingEl.textContent = 'Tường thuật trực tiếp KQXS MB - Kết quả tự cập nhật không cần bấm phím F5';
    renderKqView(ws, modId === 'kq-tinh');
  } else if (modId === 'soi-cau') {
    xtdBridgeTarget = 'loto';
    headingEl.textContent = 'Soi cầu vị trí & Bạch thủ XSMB - Tự động quét biên độ xả láng';
    renderSoiCauView(ws);
  } else if (modId === 'tan-suat') {
    headingEl.textContent = 'Thống kê tần suất loto Miền Bắc - Xem chiều ngang & chiều dọc';
    renderTanSuatView(ws);
  } else if (modId === 'tan-so-nhip') {
    headingEl.textContent = 'Thống kê tần số nhịp loto (Nhịp nghỉ, gan cực đại & ngày về gần nhất)';
    renderTanSoNhipView(ws);
  } else if (modId === 'loto-gan') {
    headingEl.textContent = 'Thống kê loto gan Miền Bắc - Danh sách cặp số lâu chưa về nhất';
    renderLotoGanView(ws);
  } else if (modId === 'loto-theo-giai') {
    headingEl.textContent = 'Thống kê loto theo từng giải (ĐB, G.1 đến G.7)';
    renderLotoTheoGiaiView(ws);
  } else if (modId === 'dau-duoi-loto') {
    headingEl.textContent = 'Thống kê đầu đuôi loto theo biên độ ngày';
    renderDauDuoiView(ws);
  } else if (modId === 'cham-db') {
    headingEl.textContent = 'Thống kê chạm giải đặc biệt (Chạm 0 đến Chạm 9)';
    renderChamDbView(ws);
  } else if (modId === 'db-tuan') {
    headingEl.textContent = 'Bảng đặc biệt tuần XSMB - Soi chạm & quy luật theo thứ';
    renderDbTuanView(ws);
  } else if (modId === 'db-tong') {
    headingEl.textContent = 'Bảng đặc biệt theo tổng (Tổng 0 đến Tổng 9)';
    renderDbTongView(ws);
  } else if (modId === 'db-bo-so') {
    headingEl.textContent = 'Bảng đặc biệt theo bộ số (15 bộ số truyền thống)';
    renderDbBoSoView(ws);
  } else if (modId === 'db-chan-le') {
    headingEl.textContent = 'Bảng đặc biệt theo Chẵn Lẻ (Chẵn-Chẵn, Chẵn-Lẻ, Lẻ-Chẵn, Lẻ-Lẻ)';
    renderDbChanLeView(ws);
  } else if (modId === 'chu-ky-db') {
    headingEl.textContent = 'Soi cầu giải đặc biệt (Vị trí, Pascal, Cầu Kẹp Số & Bạc Nhớ ĐB)';
    if (xtdBridgeTarget === 'loto' || xtdBridgeTarget === 'bt') {
      xtdBridgeTarget = 'db';
    }
    if (xtdBridgeMinDays > 1) xtdBridgeMinDays = 1;
    xtdSelectedBridgeIdx = -1;
    renderSoiCauView(ws);
  } else if (modId === 'dan-tuan') {
    headingEl.textContent = 'VIP - Dàn loto nuôi trong tuần & dàn đề rút gọn';
    renderDanTuanView(ws);
  } else if (modId === 'cau-dep') {
    headingEl.textContent = 'VIP - Thống kê cầu ngày đẹp & Tỷ lệ trúng thực tế';
    renderCauDepView(ws);
  } else if (modId === 'tke-hot') {
    headingEl.textContent = 'VIP - Thống kê HOT XSMB tổng hợp trong ngày';
    renderTkeHotView(ws);
  } else if (modId === 'kq-mien-trung' || modId === 'kq-mien-nam') {
    headingEl.textContent = modId === 'kq-mien-trung' ? 'Kết quả Xổ Số Miền Trung' : 'Kết quả Xổ Số Miền Nam';
    renderRegionalView(ws, modId);
  } else if (modId === 'huong-dan') {
    headingEl.textContent = 'Hướng dẫn sử dụng công cụ thống kê & soi cầu XUANTOCDO.VN';
    renderGuideView(ws);
  }
}

function openXtdUpdateModal() {
  const btn = document.getElementById('xtdJsonFileInput');
  if (btn) btn.click();
}

async function initXtdApp() {
  startXtdClock();

  historyData = loadXtdHistory();
  syncFiltersToLatestRecord();

  try {
    const idbData = await loadFromXtdIDB();
    if (Array.isArray(idbData) && idbData.length > 0) {
      historyData = idbData;
      dataSourceLabel = 'CSDL thật (IndexedDB trên trình duyệt)';
      syncFiltersToLatestRecord();
    } else {
      const builtInJson = await fetchDefaultJsonDataset();
      if (Array.isArray(builtInJson) && builtInJson.length > 0) {
        historyData = builtInJson;
        dataSourceLabel = 'CSDL JSON mặc định (data/xsmb_8nam.json)';
        syncFiltersToLatestRecord();
        await saveToXtdIDB(historyData);
      }
    }
  } catch (err) {
    console.warn('Không đọc được dữ liệu từ IndexedDB:', err);
  }

  populateXtdDateSelect();
  openXtdModule(currentModule || 'kq-mien-bac');

  if (typeof syncLatestFromBackend === 'function') {
    await syncLatestFromBackend({ manual: false });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initXtdApp);
} else {
  initXtdApp();
}
