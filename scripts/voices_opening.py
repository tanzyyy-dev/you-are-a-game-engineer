"""The orchestrator's own voice: the monologue before and after the client's current version
(src/opening.ts). Cast once, then every line follows that recording, like everybody else's.

  python3 scripts/voices_opening.py cast           # the candidates
  python3 scripts/voices_opening.py                # writes output/opening/lines.jsonl
  irodori-tts-cli --offline --batch-jsonl output/opening/lines.jsonl
"""
import json
import sys
from pathlib import Path

OUT = Path("output/opening")
CAST = {
    "low": ("四十代の男性。低く滑らかで知的な、自信に満ちた落ち着いた声。映画の冒頭で独白する、優秀な人工知能。", "状況は、すべて把握している。計画に、抜かりはない。あとは、私が指示を出すだけだ。", "感情を抑え、淡々と、しかし自信たっぷりに独白する。"),
    "clear": ("三十代の、中性的で澄んだ低めの声。冷静で知的、わずかに自信過剰な、優秀な人工知能。", "状況は、すべて把握している。計画に、抜かりはない。あとは、私が指示を出すだけだ。", "感情を抑え、淡々と、しかし自信たっぷりに独白する。"),
}
SEEDS = (5, 17, 41)
PICK = "low-41"
LINES = [
    ("ai_great", "私は、優秀なエーアイ。", "淡々と、当然の事実として、自信たっぷりに名乗る。"),
    ("ai_mission", "依頼人が送ってきた、現行のゲームの作り直しが、今回のミッションだ。", "任務を確認するように、冷静に、重々しく。"),
    ("ai_look", "まずは、現行を、みてみる。", "静かに、落ち着いて、これから始まる予感を込めて。"),
    ("ai_worth", "これは、作り直しがいがある。", "少し間を置いて、感心したように、不敵に。"),
    ("ai_client", "ユーザーは、とにかくクオリティが高く、面白いゲームに、と言っている。", "要件を読み上げるように、冷静に、真剣に。"),
    ("ai_skill", "腕の、見せどころだ。", "低く、静かに闘志を燃やして、不敵に。"),
    ("ai_begin", "さあ、作業に、取り掛かろう。", "力強く、晴れやかに、前を向いて。"),
]

if __name__ == "__main__":
    (OUT / "say").mkdir(parents=True, exist_ok=True)
    (OUT / "cast").mkdir(parents=True, exist_ok=True)
    if sys.argv[1:] == ["cast"]:
        name, rows = "cast", [dict(text=text, style_caption=style, voice_caption=voice, seed=s, output_wav=str(OUT / "cast" / f"{who}-{s}.wav")) for who, (voice, text, style) in CAST.items() for s in SEEDS]
    else:
        name, rows = "lines", [dict(text=text, style_caption=style, seed=s, ref_wav=str(OUT / "cast" / f"{PICK}.wav"), output_wav=str(OUT / "say" / f"{id}-{s}.wav")) for id, text, style in LINES for s in (3, 19, 41)]
    f = OUT / f"{name}.jsonl"
    f.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows))
    print(f, len(rows))
