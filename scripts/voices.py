"""Write the offline Irodori v5 batch. Only our own VoiceDesign takes serve as references."""
import json
from pathlib import Path
folder=Path("output/audio")
voices=[
 "二十代後半の男性。低めでよく響く、息を少し含んだ精悍な声。落ち着いた時代劇の青年。",
 "二十代の女性。透明感のある明るく上品な中高音、聡明で芯のある柔らかい声。"]
lines=[
 (0,"姫。お迎えに上がりました。","声をひそめ、丁寧に呼びかける。"),
 (1,"待っておりました。さあ、急いで。","ほっとした後、小声で促す。"),
 (1,"止まって。足音が、戻ってきます。","緊張したささやき声。"),
 (0,"行ったか。","小声で慎重に。"),
 (1,"まだです。","素早く鋭いささやき声。"),
 (0,"私の合図で、走ってください。","低く冷静に、短く指示する。"),
 (1,"今です！","鋭く叫ぶ。"),
 (0,"開かぬ。なぜだ。","焦りと困惑を隠せずに。"),
 (1,"その戸は、足で開けるのです。","少し得意げに、優しく教える。"),
 (0,"姫、なぜそこまでご存じで？","驚きと尊敬を込めて問いかける。"),
 (1,"毎晩、聞いておりましたから。","穏やかに、微笑みながら。"),
 (0,"かたじけない。","照れくさそうに静かに。"),
 (1,"お互いさまです。","明るく柔らかく笑みを含んで。")]
folder.mkdir(parents=True,exist_ok=True)
with (folder/'cast.jsonl').open('w') as f:
 for i,(v,line,direction) in enumerate(lines):
  params={'voice_caption':voices[v]} if i<2 else {'ref_wav':str(folder/f'v{v}.wav')}
  print(json.dumps(dict(text=line,style_caption=direction,seed=1610+i,output_wav=str(folder/f'v{i}.wav'),**params),ensure_ascii=False),file=f)
