#!/usr/bin/env python3
"""Worker lấy kết quả XSMB từ xosothudo.com.vn và đồng bộ lên Firebase RTDB."""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import sys
import time
from typing import Any
import unicodedata
from urllib.parse import urlparse

from bs4 import BeautifulSoup, Tag
from google.auth.transport.requests import Request as GoogleAuthRequest
from google.oauth2 import service_account
import requests

DEFAULT_SOURCE_URL = "http://xosothudo.com.vn/"
REQUIRED_PRIZE_KEYS = ("db", "g1", "g2", "g3", "g4", "g5", "g6", "g7")
FIREBASE_SCOPES = (
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/firebase.database",
)
VN_TZ = timezone(timedelta(hours=7))

PRIZE_LABEL_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("db", ("dac biet", "giai db", "giai d.b", "db", "d.b")),
    ("g1", ("giai nhat", "giai 1", "g1", "g.1")),
    ("g2", ("giai nhi", "giai 2", "g2", "g.2")),
    ("g3", ("giai ba", "giai 3", "g3", "g.3")),
    ("g4", ("giai tu", "giai bon", "giai 4", "g4", "g.4")),
    ("g5", ("giai nam", "giai 5", "g5", "g.5")),
    ("g6", ("giai sau", "giai 6", "g6", "g.6")),
    ("g7", ("giai bay", "giai 7", "g7", "g.7")),
)


def parse_bool(value: str | bool | None, default: bool = False) -> bool:
    """Chuyển đổi cờ boolean từ biến môi trường hoặc tham số."""
    if isinstance(value, bool):
        return value
    if value is None:
        return default
    normalized = str(value).strip().lower()
    if normalized in ("1", "true", "yes", "on"):
        return True
    if normalized in ("0", "false", "no", "off", ""):
        return False
    return default


def normalize_vietnamese(text: str) -> str:
    """Chuẩn hóa chuỗi tiếng Việt về chữ thường không dấu để đối chiếu nhãn."""
    decomposed = unicodedata.normalize("NFD", text.strip().lower())
    without_marks = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    without_marks = without_marks.replace("đ", "d")
    return re.sub(r"\s+", " ", without_marks).strip()


def map_row_label(label_raw: str) -> str | None:
    """Ánh xạ nhãn cột 1 trong bảng kết quả sang khóa chuẩn hóa."""
    norm = normalize_vietnamese(label_raw)
    if not norm or len(norm) > 50:
        return None
    if "ky hieu" in norm:
        return "kyHieu"

    for key, patterns in PRIZE_LABEL_RULES:
        for pattern in patterns:
            if pattern in ("db", "d.b", "g1", "g.1", "g2", "g.2", "g3", "g.3", "g4", "g.4", "g5", "g.5", "g6", "g.6", "g7", "g.7"):
                if norm == pattern:
                    return key
            elif pattern in norm:
                return key
    return None


def _parse_dmy_match(day_s: str, month_s: str, year_s: str) -> tuple[str, str]:
    """Chuẩn hóa và kiểm tra hợp lệ ngày DD/MM/YYYY -> (YYYYMMDD, DD/MM/YYYY)."""
    dt = datetime.strptime(f"{int(day_s):02d}/{int(month_s):02d}/{year_s}", "%d/%m/%Y")
    return dt.strftime("%Y%m%d"), dt.strftime("%d/%m/%Y")


def extract_dates(soup: BeautifulSoup) -> tuple[str, str]:
    """Trích xuất và đối chiếu chéo ngày quay từ #txtLotteryDate và <h2>."""
    key_from_span: str | None = None
    date_from_span: str | None = None

    date_el = soup.select_one("#txtLotteryDate")
    if date_el is not None:
        raw_span = (date_el.get_text(strip=True) or str(date_el.get("value") or "")).strip()
        match_ymd = re.search(r"\b(\d{8})\b", raw_span)
        if match_ymd:
            dt = datetime.strptime(match_ymd.group(1), "%Y%m%d")
            key_from_span = dt.strftime("%Y%m%d")
            date_from_span = dt.strftime("%d/%m/%Y")
        else:
            match_dmy = re.search(r"\b(\d{1,2})/(\d{1,2})/(\d{4})\b", raw_span)
            if match_dmy:
                key_from_span, date_from_span = _parse_dmy_match(*match_dmy.groups())

    key_from_h2: str | None = None
    date_from_h2: str | None = None

    h2_candidates: list[Tag] = []
    result_box = soup.select_one("#lblLotteryResult")
    if result_box is not None:
        h2_candidates.extend(result_box.find_all("h2"))
    all_h2 = soup.find_all("h2")
    h2_candidates.extend(
        h2 for h2 in all_h2 if any(kw in normalize_vietnamese(h2.get_text(" ", strip=True)) for kw in ("mo thuong", "ket qua"))
    )
    h2_candidates.extend(all_h2)

    for h2 in h2_candidates:
        h2_text = h2.get_text(" ", strip=True)
        match_dmy = re.search(r"\b(\d{1,2})/(\d{1,2})/(\d{4})\b", h2_text)
        if match_dmy:
            key_from_h2, date_from_h2 = _parse_dmy_match(*match_dmy.groups())
            break

    if key_from_span and key_from_h2 and key_from_span != key_from_h2:
        raise ValueError(
            f"Ngày mở thưởng không khớp giữa #txtLotteryDate ({key_from_span}) và <h2> ({date_from_h2})"
        )

    final_key = key_from_span or key_from_h2
    final_date = date_from_h2 or date_from_span
    if not final_key or not final_date:
        raise ValueError("Không tìm thấy ngày mở thưởng hợp lệ trong #txtLotteryDate hoặc <h2>")

    return final_key, final_date


def extract_cell_numbers(cell: Tag) -> list[str]:
    """Trích xuất động toàn bộ cụm chữ số từ ô giải thưởng, giữ nguyên số 0 đầu."""
    span_cells = cell.select("span.cell")
    if span_cells:
        numbers: list[str] = []
        for span in span_cells:
            numbers.extend(re.findall(r"\d+", span.get_text("", strip=True)))
        return numbers
    return re.findall(r"\d+", cell.get_text(" ", strip=True))


def extract_ky_hieu(cell: Tag) -> list[str]:
    """Trích xuất danh sách ký hiệu vé từ ô Ký hiệu."""
    span_cells = cell.select("span.cell")
    if span_cells:
        tokens = [re.sub(r"\s+", "", s.get_text("", strip=True)) for s in span_cells]
        return [token for token in tokens if token]
    return re.findall(r"[A-Za-z0-9]+", cell.get_text(" ", strip=True))


def validate_prizes(prizes: dict[str, list[str]]) -> None:
    """Kiểm tra đủ 8 giải db, g1..g7, không rỗng và mọi phần tử đều toàn chữ số."""
    missing = [key for key in REQUIRED_PRIZE_KEYS if key not in prizes]
    if missing:
        raise ValueError(f"Thiếu nhóm giải bắt buộc: {', '.join(missing)}")

    for key in REQUIRED_PRIZE_KEYS:
        values = prizes[key]
        if not isinstance(values, list) or len(values) == 0:
            raise ValueError(f"Giải '{key}' bị rỗng")
        for num in values:
            if not isinstance(num, str) or not re.fullmatch(r"\d+", num):
                raise ValueError(f"Giá trị không hợp lệ trong giải '{key}': {num!r}")


def parse_xsmb_html(html: str, source_url: str = DEFAULT_SOURCE_URL) -> dict[str, Any]:
    """Parse HTML trang kết quả XSMB của xosothudo.com.vn thành cấu trúc chuẩn."""
    soup = BeautifulSoup(html, "html.parser")
    date_key, date_str = extract_dates(soup)

    container = soup.select_one("#lblLotteryResult")
    if container is None:
        raise ValueError("Không tìm thấy vùng kết quả #lblLotteryResult")

    if container.name != "table" and container.find("table") is None:
        raise ValueError("Không tìm thấy bảng kết quả <table> trong #lblLotteryResult")

    prizes: dict[str, list[str]] = {}
    ky_hieu: list[str] = []

    for row in container.find_all("tr"):
        # Bỏ qua hàng chứa bảng lồng nhau để tránh gộp toàn bộ bảng con thành một ô
        if row.find("table") is not None:
            continue
        cells = row.find_all(["td", "th"], recursive=False)
        if len(cells) < 2:
            cells = row.find_all(["td", "th"])
        if len(cells) < 2:
            continue

        mapped_key = map_row_label(cells[0].get_text(" ", strip=True))
        if mapped_key is None:
            continue

        if mapped_key == "kyHieu":
            parsed_kh = extract_ky_hieu(cells[1])
            if parsed_kh:
                ky_hieu = parsed_kh
        else:
            parsed_nums = extract_cell_numbers(cells[1])
            if mapped_key not in prizes or not prizes[mapped_key]:
                prizes[mapped_key] = parsed_nums

    validate_prizes(prizes)

    source_host = urlparse(source_url).netloc or "xosothudo.com.vn"
    return {
        "key": date_key,
        "date": date_str,
        "kyHieu": ky_hieu,
        "prizes": {key: prizes[key] for key in REQUIRED_PRIZE_KEYS},
        "source": source_host,
    }


def fetch_xsmb_html(source_url: str, timeout: int = 20) -> str:
    """Tải HTML từ trang nguồn với header trình duyệt và xử lý encoding UTF-8."""
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/131.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
    }
    resp = requests.get(source_url, headers=headers, timeout=timeout, allow_redirects=True)
    resp.raise_for_status()

    if not resp.encoding or resp.encoding.lower() == "iso-8859-1":
        try:
            return resp.content.decode("utf-8")
        except UnicodeDecodeError:
            resp.encoding = resp.apparent_encoding or "utf-8"
    return resp.text


def load_service_account_info(raw_or_path: str) -> dict[str, Any]:
    """Đọc thông tin Service Account từ chuỗi JSON hoặc đường dẫn tệp."""
    value = raw_or_path.strip()
    if not value:
        raise ValueError("Thiếu biến môi trường FIREBASE_SERVICE_ACCOUNT_JSON")

    if value.startswith("{"):
        info = json.loads(value)
    else:
        sa_path = Path(value).expanduser()
        if not sa_path.is_file():
            raise FileNotFoundError(f"Không tìm thấy tệp Service Account JSON: {sa_path}")
        info = json.loads(sa_path.read_text(encoding="utf-8"))

    if not isinstance(info, dict) or "client_email" not in info or "private_key" not in info:
        raise ValueError("Service Account JSON không hợp lệ (thiếu client_email hoặc private_key)")

    private_key = info["private_key"]
    if isinstance(private_key, str) and "\\n" in private_key and "\n" not in private_key:
        info["private_key"] = private_key.replace("\\n", "\n")
    return info


def get_firebase_access_token(service_account_info: dict[str, Any]) -> str:
    """Sinh Google OAuth2 Access Token cho Firebase Realtime Database."""
    credentials = service_account.Credentials.from_service_account_info(
        service_account_info,
        scopes=list(FIREBASE_SCOPES),
    )
    credentials.refresh(GoogleAuthRequest())
    if not credentials.token:
        raise RuntimeError("Không lấy được OAuth2 access token từ Google")
    return str(credentials.token)


def fb_request(
    method: str,
    db_url: str,
    path: str,
    token: str,
    payload: Any = None,
    timeout: int = 20,
) -> Any:
    """Gửi HTTP request có Bearer OAuth2 token tới Firebase RTDB REST API."""
    base = db_url.strip().rstrip("/")
    clean_path = path.strip().lstrip("/")
    url = f"{base}/{clean_path}.json" if clean_path else f"{base}/.json"
    headers = {"Authorization": f"Bearer {token}"}
    if payload is not None:
        headers["Content-Type"] = "application/json; charset=utf-8"

    resp = requests.request(method, url, headers=headers, json=payload, timeout=timeout)
    resp.raise_for_status()
    if not resp.content:
        return None
    return resp.json()


def fb_get(db_url: str, path: str, token: str) -> Any:
    return fb_request("GET", db_url, path, token)


def fb_put(db_url: str, path: str, payload: Any, token: str) -> Any:
    return fb_request("PUT", db_url, path, token, payload=payload)


def fb_patch(db_url: str, path: str, payload: Any, token: str) -> Any:
    return fb_request("PATCH", db_url, path, token, payload=payload)


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Crawler XSMB -> Firebase RTDB")
    parser.add_argument(
        "--html-file",
        default=os.environ.get("HTML_SAMPLE_FILE", ""),
        help="Đường dẫn tệp HTML mẫu để chạy offline hoặc thay thế nguồn HTTP",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        default=parse_bool(os.environ.get("FORCE_CRAWL"), False),
        help="Ép ghi đè dù kỳ quay đã tồn tại trên Firebase RTDB",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        default=parse_bool(os.environ.get("DRY_RUN"), False),
        help="Chỉ parse và in JSON kết quả ra stdout, không ghi lên Firebase",
    )
    return parser


def main() -> int:
    args = build_arg_parser().parse_args()
    html_file = (args.html_file or "").strip()
    force_crawl = bool(args.force)
    dry_run = bool(args.dry_run)

    db_url = os.environ.get("FIREBASE_DB_URL", "").strip().rstrip("/")
    sa_raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()

    # Hỗ trợ test parser offline với HTML_SAMPLE_FILE ngay cả khi chưa gắn biến Firebase
    if html_file and (dry_run or not db_url or not sa_raw):
        sample_path = Path(html_file).expanduser()
        if not sample_path.is_file():
            print(f"[ERROR] Không tìm thấy HTML_SAMPLE_FILE: {sample_path}", file=sys.stderr)
            return 1
        html = sample_path.read_text(encoding="utf-8", errors="replace")
        parsed = parse_xsmb_html(html)
        print(json.dumps(parsed, ensure_ascii=False, indent=2))
        return 0

    if not db_url:
        print("[ERROR] Thiếu biến môi trường FIREBASE_DB_URL", file=sys.stderr)
        return 1
    if not sa_raw:
        print("[ERROR] Thiếu biến môi trường FIREBASE_SERVICE_ACCOUNT_JSON", file=sys.stderr)
        return 1

    token: str | None = None
    try:
        sa_info = load_service_account_info(sa_raw)
        token = get_firebase_access_token(sa_info)

        config_xsmb = fb_get(db_url, "config/xsmb", token)
        if not isinstance(config_xsmb, dict):
            config_xsmb = {}

        if config_xsmb.get("enabled") is False and not force_crawl:
            print("[INFO] Crawler đang tạm tắt trong /config/xsmb (enabled=false). Thoát êm.")
            return 0

        source_url = str(config_xsmb.get("sourceUrl") or DEFAULT_SOURCE_URL).strip() or DEFAULT_SOURCE_URL
        meta = fb_get(db_url, "lottery/xsmb/meta", token)
        existing_latest_key = str(meta.get("latestKey") or "").strip() if isinstance(meta, dict) else ""

        if html_file:
            sample_path = Path(html_file).expanduser()
            if not sample_path.is_file():
                raise FileNotFoundError(f"Không tìm thấy HTML_SAMPLE_FILE: {sample_path}")
            html = sample_path.read_text(encoding="utf-8", errors="replace")
        else:
            html = fetch_xsmb_html(source_url)

        parsed = parse_xsmb_html(html, source_url=source_url)
        draw_key = parsed["key"]
        draw_date = parsed["date"]

        existing_draw = fb_get(db_url, f"lottery/xsmb/draws/{draw_key}", token)
        already_exists = (
            (bool(existing_latest_key) and draw_key <= existing_latest_key)
            or (isinstance(existing_draw, dict) and bool(existing_draw.get("prizes")))
        )
        if already_exists and not force_crawl:
            print(
                f"[INFO] Kỳ {draw_date} ({draw_key}) đã tồn tại "
                f"(latestKey={existing_latest_key or 'none'}). Thoát êm."
            )
            return 0

        now_ms = int(time.time() * 1000)
        draw_payload = {
            "date": draw_date,
            "kyHieu": parsed["kyHieu"],
            "prizes": parsed["prizes"],
            "source": parsed["source"],
            "fetchedAt": now_ms,
        }
        fb_put(db_url, f"lottery/xsmb/draws/{draw_key}", draw_payload, token)

        if not existing_latest_key or draw_key >= existing_latest_key:
            fb_put(
                db_url,
                "lottery/xsmb/meta",
                {
                    "latestKey": draw_key,
                    "latestDate": draw_date,
                    "updatedAt": now_ms,
                },
                token,
            )
        else:
            fb_patch(db_url, "lottery/xsmb/meta", {"updatedAt": now_ms}, token)

        total_numbers = sum(len(nums) for nums in parsed["prizes"].values())
        fb_put(
            db_url,
            f"logs/xsmb_crawler/{draw_key}",
            {
                "status": "success",
                "message": f"Đã cập nhật kỳ {draw_date} ({total_numbers} số)",
                "totalNumbers": total_numbers,
                "source": "github-actions",
                "at": now_ms,
            },
            token,
        )

        print(
            f"[OK] Đã lưu kỳ {draw_date} ({draw_key}) lên Firebase RTDB "
            f"- {total_numbers} số, ĐB={parsed['prizes']['db'][0]}"
        )
        return 0
    except Exception as exc:
        print(f"[ERROR] Crawl XSMB thất bại: {exc}", file=sys.stderr)
        if token and db_url:
            today_key = datetime.now(VN_TZ).strftime("%Y%m%d")
            try:
                fb_put(
                    db_url,
                    f"logs/xsmb_crawler/{today_key}",
                    {
                        "status": "error",
                        "message": str(exc)[:500],
                        "totalNumbers": 0,
                        "source": "github-actions",
                        "at": int(time.time() * 1000),
                    },
                    token,
                )
            except Exception as log_exc:
                print(f"[WARN] Không ghi được log lỗi lên RTDB: {log_exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
