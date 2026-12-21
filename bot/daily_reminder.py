#!/usr/bin/env python3
"""
Zero-cost Telegram Daily Reminder Bot (runs via GitHub Actions Cron or local cron).

Environment variables:
  TELEGRAM_BOT_TOKEN  - Bot token from @BotFather
  TELEGRAM_CHAT_ID    - Target user or group chat_id (supports comma-separated list)
  MINI_APP_URL        - Hosted Mini App base URL, e.g. https://user.github.io/english-90-miniapp/
  START_DATE          - Course start date in YYYY-MM-DD (ICT, UTC+7), e.g. 2026-01-01
  REMINDER_MODE       - 'morning' (default) or 'evening'
  FORCE_DAY           - Optional integer 1..90 to override date calculation
"""
import datetime
import json
import os
import sys
import urllib.request
import urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS_PATH = os.path.join(ROOT, "public", "data", "lessons.json")
ICT_TZ = datetime.timezone(datetime.timedelta(hours=7))


def compute_current_day() -> int:
    force_day = os.getenv("FORCE_DAY", "").strip()
    if force_day.isdigit():
        return max(1, min(90, int(force_day)))

    start_str = os.getenv("START_DATE", "").strip()
    if not start_str:
        return 1
    start_date = datetime.date.fromisoformat(start_str)
    today_ict = datetime.datetime.now(ICT_TZ).date()
    delta = (today_ict - start_date).days + 1
    return max(1, min(90, delta))


def load_lesson(day: int) -> dict:
    with open(LESSONS_PATH, "r", encoding="utf-8") as f:
        bundle = json.load(f)
    for lesson in bundle["lessons"]:
        if lesson["day"] == day:
            return lesson
    raise ValueError(f"Lesson day {day} not found")


def build_message(lesson: dict, mode: str, app_url: str) -> dict:
    day = lesson["day"]
    ltype = lesson["type"]
    clean_base = app_url.rstrip("/")
    lesson_url = f"{clean_base}/?day={day}"

    if mode == "evening":
        text = (
            f"🌙 <b>Nhắc nhẹ buổi tối — Ngày {day}/90</b>\n\n"
            f"Dành <b>2 phút</b> ôn nhanh SRS hoặc chốt bài <i>{lesson['title']}</i> trước khi ngủ để giữ chuỗi 🔥 nhé!"
        )
        btn_text = f"🔥 Ôn nhanh Ngày {day}"
    else:
        badge_map = {
            "daily": "📘 Bài học 8 phút",
            "weekly_review": "💬 Ôn tập cuối tuần (Hội thoại + 10 câu Quiz)",
            "rest": "🌿 Chủ Nhật nhẹ nhàng (SRS & Học bù)",
            "milestone": "🏆 BÀI KIỂM TRA CỘT MỐC CHẶNG",
        }
        kind_label = badge_map.get(ltype, "📘 Bài học hôm nay")
        vocab_preview = ""
        if ltype == "daily" and lesson.get("vocab"):
            words = ", ".join(f"<code>{v['word']}</code>" for v in lesson["vocab"])
            vocab_preview = f"\n🔑 <b>5 từ hôm nay:</b> {words}\n"

        text = (
            f"☀️ <b>Chào buổi sáng! Ngày {day}/90 đã sẵn sàng</b>\n"
            f"{kind_label}\n\n"
            f"🎯 <b>{lesson['title']}</b>\n"
            f"📂 Chủ đề: {lesson['topic']}"
            f"{vocab_preview}\n"
            f"⏱️ Chỉ mất khoảng <b>{lesson.get('estimatedMinutes', 8)} phút</b>. Bấm nút bên dưới để học ngay!"
        )
        btn_text = f"🚀 Mở bài Ngày {day}"

    return {
        "text": text,
        "parse_mode": "HTML",
        "reply_markup": {
            "inline_keyboard": [
                [
                    {
                        "text": btn_text,
                        "web_app": {"url": lesson_url},
                    }
                ]
            ]
        },
    }


def send_telegram_message(token: str, chat_id: str, payload: dict):
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    body = json.dumps({"chat_id": chat_id, **payload}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    day = compute_current_day()
    lesson = load_lesson(day)
    mode = os.getenv("REMINDER_MODE", "morning").strip().lower()
    app_url = os.getenv("MINI_APP_URL", "https://example.github.io/english-90-miniapp/")
    payload = build_message(lesson, mode, app_url)

    if "--dry-run" in sys.argv:
        print(json.dumps({"day": day, "mode": mode, "payload": payload}, ensure_ascii=False, indent=2))
        return

    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    chat_ids = [c.strip() for c in os.getenv("TELEGRAM_CHAT_ID", "").split(",") if c.strip()]
    if not token or not chat_ids:
        print("ERROR: Thiếu TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID.", file=sys.stderr)
        sys.exit(1)

    for cid in chat_ids:
        try:
            res = send_telegram_message(token, cid, payload)
            print(f"Sent Day {day} ({mode}) to {cid}: ok={res.get('ok')}")
        except urllib.error.HTTPError as e:
            print(f"HTTP error sending to {cid}: {e.code} {e.read().decode('utf-8', 'ignore')}", file=sys.stderr)
            sys.exit(1)


if __name__ == "__main__":
    main()
