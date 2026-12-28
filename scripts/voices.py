"""Independent VoiceDesign auditions, no voice reference."""
import json
from pathlib import Path
out=Path('output/audition')
out.mkdir(exist_ok=True,parents=True)
with (out/'voices.jsonl').open('w') as f:
 for seed,voice in [
 (522,'二十歳ほどの若い成人女性。透明感のある澄んだ高めの地声、可憐で柔らかく、息が少し混じる。自然な日本語。'),
 (791,'十九歳の若い成人女性。軽く鈴のように響く明るい声。初々しく上品、素直で繊細な発声。'),
 (2843,'二十代前半の若い女性。細く透き通った中高音、控えめで優しい声。実写映画の自然な演技。')]:
  print(json.dumps(dict(seed=seed,text="はい。ありがとうございます。",voice_caption=voice,style_caption="安堵して、静かに、感謝を込めて。",output_wav=str(out/f'{seed}.wav')),ensure_ascii=False),file=f)
