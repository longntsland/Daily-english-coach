#!/usr/bin/env python3
"""
Pre-generate static MP3 audio files from public/data/lessons.json using edge-tts (0 VND API).

Usage:
  pip install -r requirements.txt
  python3 scripts/generate_audio.py --days 1-7          # Generate Week 1 only
  python3 scripts/generate_audio.py --all               # Generate all 90 days
  python3 scripts/generate_audio.py --all --dry-run     # Preview audio manifest without calling API
"""
import argparse
import asyncio
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS_PATH = os.path.join(ROOT, "public", "data", "lessons.json")
PUBLIC_DIR = os.path.join(ROOT, "public")

VOICE_MAP = {
    "female": "en-US-AriaNeural",
    "male": "en-US-AndrewNeural",
    "default": "en-US-AriaNeural",
}


def parse_days_range(expr: str):
    days = set()
    for part in expr.split(","):
        part = part.strip()
        if "-" in part:
            start, end = part.split("-", 1)
            days.update(range(int(start), int(end) + 1))
        elif part:
            days.add(int(part))
    return days


def collect_audio_jobs(bundle, selected_days=None):
    jobs = []
    seen_paths = set()

    def add_job(rel_path, text, voice="default", rate="+0%"):
        if not rel_path or not text:
            return
        if rel_path in seen_paths:
            return
        seen_paths.add(rel_path)
        jobs.append({
            "rel_path": rel_path,
            "abs_path": os.path.join(PUBLIC_DIR, rel_path),
            "text": text.strip(),
            "voice": VOICE_MAP.get(voice, VOICE_MAP["default"]),
            "rate": rate,
        })

    for lesson in bundle.get("lessons", []):
        day = lesson.get("day")
        if selected_days is not None and day not in selected_days:
            continue

        ltype = lesson.get("type")
        if ltype == "daily":
            for v in lesson.get("vocab", []):
                add_job(v.get("audioWord"), v.get("word"), voice="female", rate="-5%")
                add_job(v.get("audioExample"), v.get("example"), voice="male", rate="+0%")
            for idx, ex in enumerate(lesson.get("pattern", {}).get("examples", [])):
                voice = "female" if idx % 2 == 0 else "male"
                add_job(ex.get("audio"), ex.get("en"), voice=voice)
            for q in lesson.get("quiz", []):
                if q.get("kind") == "listen":
                    add_job(q.get("audio"), q.get("audioText"), voice="female", rate="-5%")

        elif ltype == "weekly_review":
            for line in lesson.get("dialogue", {}).get("lines", []):
                voice = line.get("voice", "female")
                add_job(line.get("audio"), line.get("en"), voice=voice)
            for q in lesson.get("quiz", []):
                if q.get("kind") == "listen":
                    add_job(q.get("audio"), q.get("audioText"), voice="male", rate="-5%")

        elif ltype == "milestone":
            for r in lesson.get("readings", []):
                add_job(r.get("audio"), r.get("text"), voice="female", rate="-5%")
            for q in lesson.get("quiz", []):
                if q.get("kind") == "listen":
                    add_job(q.get("audio"), q.get("audioText"), voice="male", rate="-5%")

    return jobs


async def synthesize_all(jobs, concurrency=6, overwrite=False):
    try:
        import edge_tts
    except ImportError:
        print("ERROR: edge-tts chưa được cài đặt. Hãy chạy: pip install edge-tts", file=sys.stderr)
        sys.exit(1)

    sem = asyncio.Semaphore(concurrency)
    done_count = 0
    skipped_count = 0
    failed = []

    async def worker(job):
        nonlocal done_count, skipped_count
        abs_path = job["abs_path"]
        os.makedirs(os.path.dirname(abs_path), exist_ok=True)
        if not overwrite and os.path.exists(abs_path) and os.path.getsize(abs_path) > 512:
            skipped_count += 1
            return

        async with sem:
            for attempt in range(3):
                try:
                    comm = edge_tts.Communicate(
                        text=job["text"],
                        voice=job["voice"],
                        rate=job["rate"],
                    )
                    await comm.save(abs_path)
                    done_count += 1
                    if done_count % 25 == 0:
                        print(f"  Generated {done_count} files...")
                    return
                except Exception as exc:
                    if attempt == 2:
                        failed.append((job["rel_path"], str(exc)))
                    else:
                        await asyncio.sleep(1.2 * (attempt + 1))

    await asyncio.gather(*(worker(j) for j in jobs))
    print(f"Done! Generated: {done_count} | Skipped existing: {skipped_count} | Failed: {len(failed)}")
    if failed:
        for path, err in failed[:15]:
            print(f"  FAILED {path}: {err}", file=sys.stderr)
        sys.exit(1)


def main():
    parser = argparse.ArgumentParser(description="Generate static MP3 audio via edge-tts")
    parser.add_argument("--days", help="Day range, e.g. '1-7' or '1,2,6'")
    parser.add_argument("--all", action="store_true", help="Generate audio for all 90 days")
    parser.add_argument("--overwrite", action="store_true", help="Regenerate even if MP3 already exists")
    parser.add_argument("--concurrency", type=int, default=6, help="Max concurrent TTS requests (default 6)")
    parser.add_argument("--dry-run", action="store_true", help="Only print job stats without calling edge-tts")
    args = parser.parse_args()

    if not args.all and not args.days:
        parser.error("Vui lòng truyền --days 1-7 hoặc --all")

    with open(LESSONS_PATH, "r", encoding="utf-8") as f:
        bundle = json.load(f)

    selected = None if args.all else parse_days_range(args.days)
    jobs = collect_audio_jobs(bundle, selected)
    print(f"Collected {len(jobs)} audio files to generate.")

    if args.dry_run:
        for sample in jobs[:10]:
            print(f"  [{sample['voice']}] {sample['rel_path']} <- {sample['text'][:60]}")
        return

    asyncio.run(synthesize_all(jobs, concurrency=args.concurrency, overwrite=args.overwrite))


if __name__ == "__main__":
    main()
