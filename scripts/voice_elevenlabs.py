#!/usr/bin/env python3
"""Озвучка поздравлений Деда Мороза через ElevenLabs.

Берёт фразы из frontend/public/voice/ded-moroz/manifest.json, озвучивает каждую
и кладёт mp3 рядом, проставляя в манифест file и duration. Сайт сразу начнёт
проигрывать записи вместо голоса браузера (после сборки и деплоя).

Нужен только Python 3.9+, без сторонних пакетов. ffmpeg необязателен:
с ним точнее длительность и доступна обработка --fx (чуть ниже тон и лёгкое эхо).

Использование:
    export ELEVENLABS_API_KEY=...            # ключ из elevenlabs.io → Profile → API keys
    python scripts/voice_elevenlabs.py --list-voices
    python scripts/voice_elevenlabs.py --voice <voice_id>
    python scripts/voice_elevenlabs.py --voice <voice_id> --only 03 11 --force
    python scripts/voice_elevenlabs.py --voice <voice_id> --fx

Важно: на бесплатном тарифе ElevenLabs нет коммерческой лицензии, а публикация
требует указания ElevenLabs. Для сайта озвучивайте на платном тарифе.
Ключ не коммитьте: он читается только из переменной окружения.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICE_DIR = Path(os.environ.get("DM_VOICE_DIR") or ROOT / "frontend" / "public" / "voice" / "ded-moroz")
MANIFEST = VOICE_DIR / "manifest.json"
API = os.environ.get("ELEVENLABS_API_URL", "https://api.elevenlabs.io/v1").rstrip("/")

# Неторопливый, тёплый, «сказочный» голос: стабильнее обычного, немного выразительности
DEFAULT_SETTINGS = {"stability": 0.55, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True, "speed": 0.92}


def api_key() -> str:
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        sys.exit("Нет ключа: задайте переменную окружения ELEVENLABS_API_KEY.")
    return key


def request(method: str, path: str, *, body: dict | None = None, query: str = "", accept: str = "application/json") -> bytes:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{API}{path}{query}", data=data, method=method)
    req.add_header("xi-api-key", api_key())
    req.add_header("Accept", accept)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as res:
                return res.read()
        except urllib.error.HTTPError as err:
            detail = err.read().decode("utf-8", "replace")[:400]
            if err.code == 429 and attempt < 3:  # лимит запросов — подождём
                time.sleep(5 * (attempt + 1))
                continue
            sys.exit(f"ElevenLabs ответил {err.code}: {detail}")
        except urllib.error.URLError as err:
            if attempt < 3:
                time.sleep(3)
                continue
            sys.exit(f"Нет связи с ElevenLabs: {err.reason}")
    raise RuntimeError("unreachable")


def list_voices() -> None:
    data = json.loads(request("GET", "/voices"))
    for v in data.get("voices", []):
        labels = v.get("labels") or {}
        desc = ", ".join(str(x) for x in (labels.get("gender"), labels.get("age"), labels.get("accent"), labels.get("description")) if x)
        print(f"{v.get('voice_id')}  {v.get('name')}  {desc}")


def ffprobe_duration(path: Path) -> float | None:
    if not shutil.which("ffprobe"):
        return None
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
            capture_output=True, text=True, timeout=30, check=True,
        ).stdout.strip()
        return round(float(out), 2)
    except (subprocess.SubprocessError, ValueError):
        return None


def apply_fx(path: Path) -> None:
    """Чуть ниже тон (−1,5 полутона, темп сохраняем) и лёгкое эхо зимнего леса."""
    if not shutil.which("ffmpeg"):
        print("  ffmpeg не найден — обработку --fx пропускаю")
        return
    ratio = 2 ** (-1.5 / 12)
    flt = (
        f"asetrate=44100*{ratio:.5f},aresample=44100,atempo={1 / ratio:.5f},"
        "aecho=0.8:0.55:60|140:0.18|0.10,loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(path), "-af", flt, "-codec:a", "libmp3lame", "-b:a", "128k", str(tmp_path)],
            check=True, timeout=120,
        )
        shutil.move(str(tmp_path), path)
    finally:
        tmp_path.unlink(missing_ok=True)


def main() -> None:
    ap = argparse.ArgumentParser(description="Озвучка поздравлений Деда Мороза через ElevenLabs")
    ap.add_argument("--voice", default=os.environ.get("ELEVENLABS_VOICE_ID", ""), help="voice_id голоса (см. --list-voices)")
    ap.add_argument("--model", default="eleven_multilingual_v2", help="модель (по умолчанию eleven_multilingual_v2)")
    ap.add_argument("--only", nargs="*", help="озвучить только эти id фраз")
    ap.add_argument("--force", action="store_true", help="переозвучить, даже если файл уже есть")
    ap.add_argument("--fx", action="store_true", help="обработка ffmpeg: ниже тон и лёгкое эхо")
    ap.add_argument("--list-voices", action="store_true", help="показать голоса аккаунта и выйти")
    ap.add_argument("--dry-run", action="store_true", help="показать, что будет озвучено, без запросов")
    args = ap.parse_args()

    if args.list_voices:
        list_voices()
        return

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    phrases = manifest.get("phrases", [])
    todo = [
        p for p in phrases
        if (not args.only or str(p.get("id")) in args.only)
        and (args.force or not p.get("file") or not (VOICE_DIR / str(p["file"]).split("?")[0]).exists())
    ]
    if not todo:
        print("Все фразы уже озвучены. Для переозвучки добавьте --force.")
        return
    chars = sum(len(p["text"]) for p in todo)
    print(f"К озвучке фраз: {len(todo)}, {chars} символов (~ столько же кредитов ElevenLabs).")
    if args.dry_run:
        for p in todo:
            print(f"  {p['id']}: {p['text']}")
        return
    if not args.voice:
        sys.exit("Укажите голос: --voice <voice_id> или ELEVENLABS_VOICE_ID (список: --list-voices).")

    for p in todo:
        pid = str(p["id"])
        name = f"dm-{pid}.mp3"
        dest = VOICE_DIR / name
        print(f"  {pid}: {p['text'][:60]}…")
        audio = request(
            "POST",
            f"/text-to-speech/{args.voice}",
            query="?output_format=mp3_44100_128",
            accept="audio/mpeg",
            body={"text": p["text"], "model_id": args.model, "voice_settings": DEFAULT_SETTINGS},
        )
        dest.write_bytes(audio)
        if args.fx:
            apply_fx(dest)
        digest = hashlib.sha1(dest.read_bytes()).hexdigest()[:8]
        # ?v=… — браузер не возьмёт старую запись из кеша после переозвучки
        p["file"] = f"{name}?v={digest}"
        p["duration"] = ffprobe_duration(dest) or round(dest.stat().st_size * 8 / 128000, 2)
        # сохраняем после каждой фразы: прерванный запуск не теряет готовое
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Готово, записей: {len(todo)} (папка {VOICE_DIR}). Соберите фронтенд и выкатывайте.")


if __name__ == "__main__":
    main()
