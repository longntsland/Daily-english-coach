#!/usr/bin/env python3
"""
Merge content/part*.json into public/data/lessons.json and strictly validate
all 90 days against docs/schema.md.
"""
import glob
import json
import os
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(ROOT, "content")
OUTPUT_PATH = os.path.join(ROOT, "public", "data", "lessons.json")

PHASES = [
    {
        "id": 1,
        "title": "Giai đoạn 1: Phá băng & Phản xạ đời sống",
        "subtitle": "Ngày 1 – 30",
        "goal": "Xây thói quen đều đặn, nắm vững 105+ từ/cụm & 21 mẫu câu giao tiếp hằng ngày.",
        "startDay": 1,
        "endDay": 30,
        "badge": {
            "id": "badge_p1",
            "name": "Phá băng đời sống",
            "icon": "🌱",
            "desc": "Hoàn thành 30 ngày đầu tiên và làm chủ phản xạ giao tiếp đời sống."
        }
    },
    {
        "id": 2,
        "title": "Giai đoạn 2: Giao tiếp công việc & Xử lý tình huống",
        "subtitle": "Ngày 31 – 60",
        "goal": "Viết email/tin nhắn lịch sự, đặt lịch, follow-up, trao đổi khách hàng & đi công tác.",
        "startDay": 31,
        "endDay": 60,
        "badge": {
            "id": "badge_p2",
            "name": "Bản lĩnh công sở",
            "icon": "💼",
            "desc": "Hoàn thành 60 ngày và làm chủ giao tiếp công việc & xử lý tình huống."
        }
    },
    {
        "id": 3,
        "title": "Giai đoạn 3: Đọc hiểu thực chiến & Nâng cấp B1",
        "subtitle": "Ngày 61 – 90",
        "goal": "Làm chủ phrasal verbs, đọc hiểu tin tức/công nghệ, lập luận mạch lạc chuẩn B1.",
        "startDay": 61,
        "endDay": 90,
        "badge": {
            "id": "badge_p3",
            "name": "Chinh phục B1 90 ngày",
            "icon": "🏆",
            "desc": "Hoàn thành xuất sắc toàn bộ hành trình 90 ngày tiếng Anh thực chiến."
        }
    }
]


def validate_quiz_item(q, ctx, errors):
    kind = q.get("kind")
    if kind not in ("fill", "listen", "order"):
        errors.append(f"{ctx}: invalid quiz kind '{kind}'")
        return
    if not q.get("prompt"):
        errors.append(f"{ctx}: missing prompt")
    if kind in ("fill", "listen"):
        opts = q.get("options")
        ans = q.get("answer")
        if not isinstance(opts, list) or len(opts) != 4:
            errors.append(f"{ctx}: options must be list of 4")
        if not isinstance(ans, int) or not (0 <= ans <= 3):
            errors.append(f"{ctx}: invalid answer index {ans}")
        if kind == "listen":
            if not q.get("audioText"):
                errors.append(f"{ctx}: listen question missing audioText")
            if not q.get("audio"):
                errors.append(f"{ctx}: listen question missing audio path")
    elif kind == "order":
        words = q.get("words")
        ans_text = q.get("answerText")
        if not isinstance(words, list) or len(words) < 3:
            errors.append(f"{ctx}: order question words too short")
        elif " ".join(words).strip() != str(ans_text or "").strip():
            errors.append(
                f"{ctx}: order mismatch: ' '.join(words)='{' '.join(words)}' != answerText='{ans_text}'"
            )


def main():
    part_files = sorted(glob.glob(os.path.join(CONTENT_DIR, "part*.json")))
    if not part_files:
        print("ERROR: No content/part*.json files found.", file=sys.stderr)
        sys.exit(1)

    lessons = []
    for path in part_files:
        with open(path, "r", encoding="utf-8") as f:
            chunk = json.load(f)
        if not isinstance(chunk, list):
            print(f"ERROR: {path} must be a JSON array.", file=sys.stderr)
            sys.exit(1)
        lessons.extend(chunk)

    lessons.sort(key=lambda x: x.get("day", 0))

    errors = []
    warnings = []
    days = [l.get("day") for l in lessons]
    if days != list(range(1, 91)):
        missing = sorted(set(range(1, 91)) - set(days))
        dups = [d for d, c in Counter(days).items() if c > 1]
        errors.append(f"Day coverage invalid: count={len(days)}, missing={missing}, duplicates={dups}")

    vocab_ids = set()
    vocab_words = Counter()
    type_counts = Counter()
    audio_items = 0

    for lesson in lessons:
        day = lesson.get("day")
        ltype = lesson.get("type")
        type_counts[ltype] += 1
        ctx = f"Day {day} ({ltype})"

        for req in ("day", "phase", "week", "type", "title", "topic"):
            if not lesson.get(req):
                errors.append(f"{ctx}: missing '{req}'")

        if ltype == "daily":
            vocab = lesson.get("vocab", [])
            if len(vocab) != 5:
                errors.append(f"{ctx}: expected 5 vocab items, got {len(vocab)}")
            for i, v in enumerate(vocab, 1):
                vid = v.get("id")
                if not vid:
                    errors.append(f"{ctx} vocab#{i}: missing id")
                elif vid in vocab_ids:
                    errors.append(f"{ctx} vocab#{i}: duplicate vocab id '{vid}'")
                else:
                    vocab_ids.add(vid)
                for field in ("word", "ipa", "meaning", "collocation", "example", "exampleVi", "audioWord", "audioExample"):
                    if not v.get(field):
                        errors.append(f"{ctx} vocab {vid}: missing '{field}'")
                vocab_words[str(v.get("word", "")).strip().lower()] += 1
                audio_items += 2

            pat = lesson.get("pattern", {})
            if not pat.get("formula") or not pat.get("usage"):
                errors.append(f"{ctx}: pattern missing formula or usage")
            examples = pat.get("examples", [])
            if len(examples) != 2:
                errors.append(f"{ctx}: pattern must have 2 examples, got {len(examples)}")
            for j, ex in enumerate(examples, 1):
                if not ex.get("en") or not ex.get("vi") or not ex.get("audio"):
                    errors.append(f"{ctx}: pattern example#{j} incomplete")
                audio_items += 1

            quiz = lesson.get("quiz", [])
            if len(quiz) != 4:
                errors.append(f"{ctx}: expected 4 quiz items, got {len(quiz)}")
            kinds = [q.get("kind") for q in quiz]
            if Counter(kinds) != Counter({"fill": 2, "listen": 1, "order": 1}):
                errors.append(f"{ctx}: daily quiz kinds must be 2 fill, 1 listen, 1 order (got {kinds})")
            for qi, q in enumerate(quiz, 1):
                validate_quiz_item(q, f"{ctx} q{qi}", errors)
                if q.get("kind") == "listen":
                    audio_items += 1

        elif ltype == "weekly_review":
            dlg = lesson.get("dialogue", {})
            lines = dlg.get("lines", [])
            if not dlg.get("title") or not dlg.get("context") or len(lines) < 5:
                errors.append(f"{ctx}: dialogue incomplete or too few lines ({len(lines)})")
            for li, line in enumerate(lines, 1):
                for field in ("speaker", "en", "vi", "audio"):
                    if not line.get(field):
                        errors.append(f"{ctx} dialogue line#{li}: missing '{field}'")
                audio_items += 1
            quiz = lesson.get("quiz", [])
            if len(quiz) != 10:
                errors.append(f"{ctx}: expected 10 quiz items, got {len(quiz)}")
            for qi, q in enumerate(quiz, 1):
                validate_quiz_item(q, f"{ctx} q{qi}", errors)
                if q.get("kind") == "listen":
                    audio_items += 1

        elif ltype == "rest":
            for field in ("message", "tip", "weekDays"):
                if not lesson.get(field):
                    errors.append(f"{ctx}: missing '{field}'")

        elif ltype == "milestone":
            if day not in (30, 60, 90):
                errors.append(f"{ctx}: milestone must be on day 30, 60, or 90")
            if not lesson.get("badge", {}).get("id"):
                errors.append(f"{ctx}: missing badge.id")
            readings = lesson.get("readings", [])
            if len(readings) != 2:
                errors.append(f"{ctx}: expected 2 readings, got {len(readings)}")
            for ri, r in enumerate(readings, 1):
                if not r.get("title") or not r.get("text") or not r.get("audio"):
                    errors.append(f"{ctx} reading#{ri}: incomplete")
                audio_items += 1
                rqs = r.get("questions", [])
                if len(rqs) < 2:
                    errors.append(f"{ctx} reading#{ri}: needs >= 2 comprehension questions")
                for rqi, rq in enumerate(rqs, 1):
                    if not rq.get("prompt") or len(rq.get("options", [])) != 4 or not isinstance(rq.get("answer"), int):
                        errors.append(f"{ctx} reading#{ri} q{rqi}: invalid reading question")
            quiz = lesson.get("quiz", [])
            if len(quiz) != 20:
                errors.append(f"{ctx}: expected 20 quiz items, got {len(quiz)}")
            for qi, q in enumerate(quiz, 1):
                validate_quiz_item(q, f"{ctx} q{qi}", errors)
                if q.get("kind") == "listen":
                    audio_items += 1
        else:
            errors.append(f"{ctx}: unknown type '{ltype}'")

    dup_words = [w for w, c in vocab_words.items() if c > 1]
    if dup_words:
        warnings.append(f"Duplicate vocab words across days ({len(dup_words)}): {dup_words[:15]}")

    if errors:
        print(f"VALIDATION FAILED with {len(errors)} error(s):", file=sys.stderr)
        for e in errors[:40]:
            print(f"  - {e}", file=sys.stderr)
        sys.exit(1)

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    bundle = {
        "version": "1.0.0",
        "title": "Lộ trình 90 ngày tiếng Anh (A1+/A2 → B1)",
        "totalDays": len(lessons),
        "srsIntervals": [1, 3, 7, 14, 30],
        "phases": PHASES,
        "lessons": lessons
    }
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(bundle, f, ensure_ascii=False, indent=2)

    size_kb = os.path.getsize(OUTPUT_PATH) / 1024
    print(f"SUCCESS: Built {OUTPUT_PATH} ({size_kb:.1f} KB)")
    print(f"  Days: {len(lessons)} | Types: {dict(type_counts)}")
    print(f"  Vocab cards: {len(vocab_ids)} (unique words: {len(vocab_words)})")
    print(f"  Total audio targets for edge-tts: {audio_items}")
    if warnings:
        print("WARNINGS:")
        for w in warnings:
            print(f"  ! {w}")


if __name__ == "__main__":
    main()
