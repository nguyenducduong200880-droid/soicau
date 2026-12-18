function openXtdIDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function saveToXtdIDB(data) {
  try {
    const db = await openXtdIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    console.warn('Không lưu được vào IndexedDB:', err);
    return false;
  }
}

async function loadFromXtdIDB() {
  try {
    const db = await openXtdIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    console.warn('Không đọc được từ IndexedDB:', err);
    return null;
  }
}

function parseDateSortableKey(dateStr) {
  if (typeof dateStr !== 'string') return 0;
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return 0;
  return parseInt(`${parts[2]}${parts[1].padStart(2, '0')}${parts[0].padStart(2, '0')}`, 10) || 0;
}

function dateToYyyymmdd(dateStr) {
  if (typeof dateStr !== 'string') return '';
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return '';
  const dd = parts[0].padStart(2, '0');
  const mm = parts[1].padStart(2, '0');
  const yyyy = parts[2].trim();
  const key = `${yyyy}${mm}${dd}`;
  return /^\d{8}$/.test(key) ? key : '';
}

function yyyymmddToDate(keyStr) {
  const s = String(keyStr || '').trim();
  if (!/^\d{8}$/.test(s)) return '';
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`;
}

function getNextYyyymmddKey(keyStr) {
  const s = String(keyStr || '').trim();
  if (!/^\d{8}$/.test(s)) return '';
  const y = parseInt(s.slice(0, 4), 10);
  const m = parseInt(s.slice(4, 6), 10);
  const d = parseInt(s.slice(6, 8), 10);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return '';
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  if (Number.isNaN(dt.getTime())) return '';
  const ny = String(dt.getUTCFullYear()).padStart(4, '0');
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ny}${nm}${nd}`;
}

function getLatestHistoryKey(records = historyData) {
  if (!Array.isArray(records) || records.length === 0) return '';
  let maxKey = '';
  for (let i = 0; i < records.length; i++) {
    const k = dateToYyyymmdd(records[i] && records[i].date);
    if (k && k > maxKey) {
      maxKey = k;
    }
  }
  return maxKey;
}

function isValidHistoryRecord(item) {
  if (!item || typeof item.date !== 'string') return false;
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(item.date.trim())) return false;
  if (!Array.isArray(item.giai) || item.giai.length !== 8) return false;
  return item.giai.every(
    group => Array.isArray(group) && group.length > 0 && group.every(n => typeof n === 'string' && /^\d+$/.test(n))
  );
}

// Gộp danh sách kỳ quay mới vào danh sách hiện tại (chống trùng theo ngày, sắp xếp tăng dần)
function mergeHistoryRecords(baseList, incomingList) {
  const byDate = new Map();
  if (Array.isArray(baseList)) {
    baseList.forEach(item => {
      if (isValidHistoryRecord(item)) byDate.set(item.date, item);
    });
  }
  if (Array.isArray(incomingList)) {
    incomingList.forEach(item => {
      if (isValidHistoryRecord(item)) byDate.set(item.date, item);
    });
  }
  return Array.from(byDate.values()).sort((a, b) => parseDateSortableKey(a.date) - parseDateSortableKey(b.date));
}

function buildMultiYearHistory(yearsCount = 10) {
  const exactRecentMap = {
    '05/12/2026': [['21849'],['60315'],['47920','85163'],['19402','73685','52041','86719','34950','61278'],['5084','9237','1468','7902'],['3815','6490','2753','8146','9521','4079'],['714','392','805'],['16','42','89','53']],
    '06/12/2026': [['54217'],['81904'],['30682','74195'],['92510','48367','15904','67283','80412','29756'],['6391','1845','7028','4593'],['9124','5780','3406','6819','2057','8361'],['428','961','175'],['28','64','91','37']],
    '07/12/2026': [['83546'],['29471'],['61038','95240'],['47182','80935','36419','51704','72863','14590'],['8912','3460','5274','9608'],['7451','1938','6082','4295','8710','3546'],['683','219','547'],['52','84','19','60']],
    '08/12/2026': [['19834'],['74620'],['52916','38047'],['60425','91783','24591','48302','15674','83910'],['3745','6192','8509','2084'],['5928','8341','1670','9403','4186','7259'],['930','485','612'],['35','71','08','94']],
    '09/12/2026': [['42177'],['67076'],['63574','99255'],['44266','61629','73932','18163','60384','48366'],['6008','6666','1723','4673'],['8595','8379','7269','8901','6926','8393'],['474','416','588'],['44','24','45','59']],
    '10/12/2026': [['79951'],['47105'],['67342','02504'],['10418','72338','69055','83861','00663','11600'],['1152','2481','6830','0170'],['8421','1571','0433','4055','2680','4916'],['856','232','124'],['78','58','24','75']],
    '11/12/2026': [['15871'],['12368'],['97693','99221'],['33529','52333','27753','79248','29965','89129'],['0262','2313','8757','3221'],['3261','9378','3385','7035','7442','6678'],['665','908','319'],['10','49','45','11']],
    '12/12/2026': [['86211'],['93395'],['96708','16513'],['24924','10237','02182','99749','63428','41930'],['2547','6010','3788','0992'],['6179','3326','1389','5394','5138','8596'],['093','119','081'],['02','66','76','31']],
    '13/12/2026': [['56008'],['32086'],['16570','89463'],['85494','53431','52374','56052','82649','59803'],['5891','7204','2532','7928'],['6208','2490','0356','9050','4954','1194'],['743','421','161'],['36','97','63','44']],
    '14/12/2026': [['35437'],['46074'],['22124','28461'],['83618','04169','42141','11419','09509','18525'],['2983','8697','0777','0085'],['1834','2903','4309','6550','6195','3846'],['905','677','231'],['33','17','46','23']],
    '15/12/2026': [['08241'],['12682'],['27619','56523'],['16504','06260','29785','31845','83675','01971'],['1824','6257','3632','8704'],['0031','9590','2592','9222','1220','1397'],['073','955','114'],['42','14','07','27']],
    '16/12/2026': [['41379'],['59341'],['29435','67489'],['93996','82625','86937','14397','88922','99797'],['8885','9586','2629','5641'],['9694','6432','7411','9239','5259','5084'],['950','791','589'],['21','29','82','06']],
    '17/12/2026': [['92737'],['56687'],['58815','04472'],['27500','90597','19354','43440','19494','20408'],['9669','7662','5206','5601'],['5703','7584','6889','9429','3816','1871'],['648','840','771'],['67','64','92','33']]
  };

  const startYear = 2026 - yearsCount + 1;
  const startDt = new Date(startYear, 0, 1);
  const endDt = new Date(2026, 11, 17);
  const list = [];

  for (let d = new Date(startDt); d <= endDt; d.setDate(d.getDate() + 1)) {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const dateStr = `${dd}/${mm}/${yyyy}`;

    if (exactRecentMap[dateStr]) {
      list.push({ date: dateStr, giai: exactRecentMap[dateStr] });
    } else {
      let seed = (yyyy * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) >>> 0;
      const randDigits = (len) => {
        let out = '';
        for (let i = 0; i < len; i++) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          out += String(seed % 10);
        }
        return out;
      };

      list.push({
        date: dateStr,
        giai: [
          [randDigits(5)],
          [randDigits(5)],
          [randDigits(5), randDigits(5)],
          [randDigits(5), randDigits(5), randDigits(5), randDigits(5), randDigits(5), randDigits(5)],
          [randDigits(4), randDigits(4), randDigits(4), randDigits(4)],
          [randDigits(4), randDigits(4), randDigits(4), randDigits(4), randDigits(4), randDigits(4)],
          [randDigits(3), randDigits(3), randDigits(3)],
          [randDigits(2), randDigits(2), randDigits(2), randDigits(2)]
        ]
      });
    }
  }
  return list;
}

function loadXtdHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 350) {
        dataSourceLabel = 'Bộ nhớ trình duyệt (localStorage)';
        return parsed;
      }
    }
  } catch (e) {}
  dataSourceLabel = 'Lưu ý: Kỳ 05/12–17/12 là mẫu cố định, trước 05/12 là dữ liệu mô phỏng';
  return buildMultiYearHistory(10);
}

// Tự động tải file JSON mặc định trên máy chủ tĩnh (GitHub Pages / HTTP server)
async function fetchDefaultJsonDataset() {
  if (window.location.protocol === 'file:') return null;
  try {
    const res = await fetch(DEFAULT_JSON_URL, { cache: 'no-cache' });
    if (!res.ok) return null;
    const parsed = await res.json();
    if (!Array.isArray(parsed) || parsed.length === 0 || !isValidHistoryRecord(parsed[0])) {
      return null;
    }
    return parsed;
  } catch (err) {
    console.warn('Không tải được JSON mặc định qua HTTP:', err);
    return null;
  }
}

function syncFiltersToLatestRecord() {
  if (!Array.isArray(historyData) || historyData.length === 0) return;
  currentDateIdx = historyData.length - 1;
  const lastParts = historyData[currentDateIdx].date.split('/');
  if (lastParts.length === 3) {
    currentYearFilter = lastParts[2];
    currentMonthFilter = lastParts[1];
  }
}

function importRealJsonFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function (e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        alert('File JSON không đúng định dạng mảng dữ liệu XSMB.');
        return;
      }
      const sample = parsed[0];
      if (!isValidHistoryRecord(sample)) {
        alert('Cấu trúc JSON không khớp (mỗi kỳ cần có "date" và mảng "giai" gồm 8 nhóm giải).');
        return;
      }

      historyData = parsed;
      dataSourceLabel = `CSDL JSON thật (${file.name})`;
      syncFiltersToLatestRecord();

      const savedOk = await saveToXtdIDB(historyData);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(historyData));
      } catch (storageErr) {}

      populateXtdDateSelect();
      openXtdModule(currentModule);
      alert(
        `Đã nạp thành công ${historyData.length.toLocaleString('vi-VN')} kỳ quay thật từ file ${file.name}!` +
        (savedOk ? '\nDữ liệu đã được lưu vĩnh viễn trên trình duyệt — lần sau mở lại sẽ tự động có sẵn.' : '')
      );
    } catch (err) {
      alert('Lỗi đọc file JSON: ' + err.message);
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}
