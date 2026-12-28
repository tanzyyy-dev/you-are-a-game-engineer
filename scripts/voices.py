"""Dialogue for the escape. Each role follows its own earlier generated voice.

  python3 scripts/voices.py
  irodori-tts-cli --offline --batch-jsonl output/voice/lines.jsonl
"""
import json
from pathlib import Path

OUT = Path("output/voice")
OUT.mkdir(exist_ok=True, parents=True)
HERO, LADY = "output/audio/v0.wav", "output/audition/791.wav"
SENTRY = "四十代の男性。太く荒々しい、腹から響く低い声。時代劇の武骨な門番。"
LINES = [
    ("who", "何奴！", "鋭く威嚇する短い怒声。", dict(voice_caption=SENTRY), (31, 88, 402)),
    ("behind", "私の後ろへ！", "切迫した、短く力強い声。", dict(ref_wav=HERO), (12, 77)),
    ("unhurt", "お怪我は、ありませんか。", "息を整え、静かに気遣う。", dict(ref_wav=HERO), (5, 61)),
    ("fine", "はい。あなたが、いてくださるから。", "まだ少し震えながら、信頼を込めて柔らかく。", dict(ref_wav=LADY), (9, 40)),
    ("moon", "月が、こんなに近い。", "息をのみ、感極まって静かに。", dict(ref_wav=LADY), (3, 58)),
    ("thanks2", "ありがとう。迎えに来てくれて。", "涙をこらえ、微笑んで、ゆっくりと。", dict(ref_wav=LADY), (14, 91)),
    ("home", "帰りましょう。", "優しく、穏やかに。", dict(ref_wav=HERO), (21, 66)),
]
with (OUT / "lines.jsonl").open("w") as f:
    for name, text, style, voice, seeds in LINES:
        for seed in seeds:
            row = dict(text=text, style_caption=style, seed=seed, output_wav=str(OUT / f"{name}-{seed}.wav"), **voice)
            print(json.dumps(row, ensure_ascii=False), file=f)
