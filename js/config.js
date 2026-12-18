// Hằng số lưu trữ và đường dẫn dữ liệu mặc định
const STORAGE_KEY = 'xtd_classic_history_10years_v2';
const IDB_NAME = 'XTD_REAL_DATA_DB';
const IDB_STORE = 'xsmb_store';
const IDB_KEY = 'real_history_json';
const GEMINI_KEY_STORAGE = 'xtd_user_gemini_api_key';
const DEFAULT_JSON_URL = './data/xsmb_8nam.json';

// Cấu hình đồng bộ Backend (công khai khi deploy GitHub Pages — KHÔNG đặt ADMIN_TOKEN tại đây)
// Muốn mọi người dùng truy cập GitHub Pages đều tự đồng bộ dữ liệu mới, điền URL Web App (/exec) vào gasApiUrl.
const BACKEND_CONFIG_STORAGE_KEY = 'xtd_backend_config_v1';
const ADMIN_TOKEN_STORAGE_KEY = 'xtd_admin_token_v1';
const DEFAULT_BACKEND_CONFIG = {
  gasApiUrl: 'https://script.google.com/macros/s/AKfycbzHgKRZ-OOFZb9AHcGLv-ZE0NmEPscywsL131sddnX7Gdetz2O8MfuBmf4GGl-X8pLFNQ/exec',
  firebaseRtdbUrl: 'https://soicau-3744e-default-rtdb.asia-southeast1.firebasedatabase.app',
  syncMode: 'gas'
};

// Danh mục 17 chuyên mục thống kê chính trên thanh bên
const XTD_MODULES_CATALOG = [
  { id: 'kq-mien-bac', label: 'Kết quả toàn Miền Bắc' },
  { id: 'kq-tinh', label: 'Kết quả theo tỉnh/thành' },
  { id: 'soi-cau', label: 'Soi cầu vị trí & Bạch thủ' },
  { id: 'tan-suat', label: 'Thống kê tần suất' },
  { id: 'tan-so-nhip', label: 'Thống kê tần số nhịp' },
  { id: 'loto-gan', label: 'Thống kê loto gan' },
  { id: 'loto-theo-giai', label: 'Thống kê loto theo giải' },
  { id: 'dau-duoi-loto', label: 'Thống kê đầu đuôi loto' },
  { id: 'cham-db', label: 'Thống kê chạm đặc biệt' },
  { id: 'db-tuan', label: 'Bảng đặc biệt tuần' },
  { id: 'db-tong', label: 'Bảng đặc biệt theo tổng' },
  { id: 'db-bo-so', label: 'Bảng đặc biệt theo bộ số' },
  { id: 'db-chan-le', label: 'Bảng đặc biệt theo chẵn lẻ' },
  { id: 'chu-ky-db', label: 'Soi cầu đặc biệt' },
  { id: 'dan-tuan', label: 'Dàn loto trong tuần' },
  { id: 'cau-dep', label: 'Thống kê cầu ngày đẹp' },
  { id: 'tke-hot', label: 'T.kê HOT XSMB' }
];

// Bảng danh mục giải thưởng, ngày trong tuần và 15 bộ số truyền thống
const PRIZE_FULL_NAMES = [
  'Giải đặc biệt',
  'Giải nhất',
  'Giải nhì',
  'Giải ba',
  'Giải tư',
  'Giải năm',
  'Giải sáu',
  'Giải bảy'
];
const PRIZE_SHORT_NAMES = ['ĐB', 'G.1', 'G.2', 'G.3', 'G.4', 'G.5', 'G.6', 'G.7'];
const DAYS_OF_WEEK_VN = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const PROVINCES_BY_DAY = {
  0: 'Thái Bình',
  1: 'Hà Nội',
  2: 'Quảng Ninh',
  3: 'Bắc Ninh',
  4: 'Hà Nội',
  5: 'Hải Phòng',
  6: 'Nam Định'
};

const BO_SO_DB = [
  { bo: '00', nums: ['00', '55', '05', '50'] },
  { bo: '11', nums: ['11', '66', '16', '61'] },
  { bo: '22', nums: ['22', '77', '27', '72'] },
  { bo: '33', nums: ['33', '88', '38', '83'] },
  { bo: '44', nums: ['44', '99', '49', '94'] },
  { bo: '01', nums: ['01', '10', '06', '60', '51', '15', '56', '65'] },
  { bo: '02', nums: ['02', '20', '07', '70', '52', '25', '57', '75'] },
  { bo: '03', nums: ['03', '30', '08', '80', '53', '35', '58', '85'] },
  { bo: '04', nums: ['04', '40', '09', '90', '54', '45', '59', '95'] },
  { bo: '12', nums: ['12', '21', '17', '71', '62', '26', '67', '76'] },
  { bo: '13', nums: ['13', '31', '18', '81', '63', '36', '68', '86'] },
  { bo: '14', nums: ['14', '41', '19', '91', '64', '46', '69', '96'] },
  { bo: '23', nums: ['23', '32', '28', '82', '73', '37', '78', '87'] },
  { bo: '24', nums: ['24', '42', '29', '92', '74', '47', '79', '97'] },
  { bo: '34', nums: ['34', '43', '39', '93', '84', '48', '89', '98'] }
];

// Trạng thái toàn cục của ứng dụng
let historyData = [];
let dataSourceLabel = 'Chưa nạp';
let currentModule = 'kq-mien-bac';
let currentSpanYears = 10;
let currentYearFilter = '2026';
let currentMonthFilter = '12';
let currentDateIdx = 0;

let xtdBridges = [];
let xtdSelectedBridgeIdx = -1;
let xtdBridgeLayout = 'vertical';
let xtdBridgeTarget = 'loto';
let xtdBridgeMinDays = 3;
let xtdBridgeIncludeRev = true;

let freqOrientation = 'ngang';
let freqSelectedNums = new Set(Array.from({ length: 100 }, (_, i) => String(i).padStart(2, '0')));
let dbTuanLimit = 42;

let xtdPublicConfig = null;
let xtdLastSyncInfo = {
  status: 'idle',
  message: '',
  addedCount: 0,
  latestDate: '',
  lastRunAt: 0
};
