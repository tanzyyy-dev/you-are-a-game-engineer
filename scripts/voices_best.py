"""Dialogue for the full escape (src/stage). Roles were cast once with VoiceDesign, then
every line follows that same recording.

  python3 scripts/voices_best.py [id ...]          # writes output/best/lines-*.jsonl
  irodori-tts-cli --offline --batch-jsonl output/best/lines-0.jsonl   (and -1 ...)
"""
import json
import sys
from pathlib import Path

OUT = Path("output/best")
CAST = {
    "ninja": ("二十代前半の青年。凛々しく澄んだ、よく通る中低音の声。落ち着いて静かに話す、若い忍び。", "この屋敷には、まだいくつもの仕掛けが眠っています。どうか私の後ろを、離れずに歩いてください。", "静かに、頼もしく。", 41),
    "princess": ("十六歳くらいの少女。鈴のように澄んだ高めの声。気品があり、少し勝ち気で愛嬌のあるお姫様。", "わらわは、ずっと待っておったのじゃぞ。なのに、そなたときたら、少しも急いでおらぬではないか。", "少しすねて、愛らしく。", 5),
    "guard": ("四十代の太った男性。のんびりとして、少し間の抜けた、丸い低めの声の見張り番。", "ふああ、今夜もねむいのう。どうせ誰も来やせんのに、朝まで番をせよとは、殿も人使いが荒いわい。", "眠そうに、ぼやくように。", 73),
    "oni": ("五十代の巨漢の武者。地の底から響くような、しゃがれた重低音の声。時代劇の恐ろしい敵役。", "よくぞここまで参った。だが、この門をくぐって、生きて帰った者は、ただの一人もおらぬのだ。", "威圧的に、ゆっくりと、低く。", 640),
}
LINES = [
    ("vow", "ninja", "姫……今、参ります。", "小声で、静かな決意を込めて。"),
    ("dango", "guard", "むにゃむにゃ……団子は……もう食えん……。", "寝言。ぐっすり眠りながら、もごもごと。"),
    ("whoisit", "princess", "……誰じゃ？", "ひそひそ声で、おそるおそる。"),
    ("arrived", "ninja", "お迎えに上がりました、姫。", "ささやくように、うやうやしく優しく。"),
    ("late", "princess", "遅いわ。……ずっと、待っておったのじゃぞ。", "強がって言い、最後は少し涙声で。"),
    ("follow", "ninja", "お静かに。私の後ろを、離れずに。", "ささやき声で、落ち着いて。"),
    ("notme", "princess", "い、今のは、わらわではないぞ。", "ひそひそ声で、慌ててごまかす。"),
    ("wait", "ninja", "待て。……床が、息をしている。", "低く鋭く、張りつめた緊張感で。"),
    ("nothing", "princess", "なんじゃ。何も、起きぬでは……。", "拍子抜けして、少しあきれて。"),
    ("breath", "princess", "息、どころではないわ……！", "恐怖に震え、ひきつった声で。"),
    ("noise", "guard", "なんだ、今の音は！", "驚いて大声で怒鳴る。"),
    ("pardon", "ninja", "姫、御免！", "鋭く短く、勢いよく。"),
    ("eek", "princess", "ひゃああっ！", "驚いて、かわいらしく叫ぶ悲鳴。"),
    ("here", "ninja", "こちらへ。", "小声で、切迫して。"),
    ("odd", "guard", "はて……こんな所に、壁があったかのう。", "首をかしげ、ぼんやりと不思議そうに。"),
    ("nyan", "ninja", "……にゃあ。", "大真面目に、ぎこちなく猫の鳴きまねをする。"),
    ("cat", "guard", "なんだ、猫か。", "ほっとして、気の抜けた調子で。"),
    ("achoo", "princess", "は、は……はくしゅんっ！", "こらえきれず、かわいいくしゃみ。"),
    ("thief", "guard", "く、曲者じゃあ！ 出会え、出会えい！", "大慌てで、腹の底から叫ぶ。"),
    ("run", "ninja", "走って！", "切迫した、短く力強い声。"),
    ("dead", "princess", "行き止まりじゃ！", "息を切らし、うろたえて。"),
    ("draft", "ninja", "いえ……壁が、息を吸っています。", "静かに、何かに気づいた確信を込めて。"),
    ("gone", "guard", "き、消えた……！？", "目を疑い、うわずった声で。"),
    ("wow", "princess", "屋敷の裏が、こんな……。", "息をのみ、圧倒されて。"),
    ("step", "ninja", "足元に、お気をつけて。", "落ち着いて、優しく。"),
    ("slip", "princess", "きゃあっ！", "足を踏み外した、短い悲鳴。"),
    ("gotcha", "ninja", "離しません！", "歯を食いしばり、力を込めて。"),
    ("hang", "ninja", "しっかり、つかまって！", "切迫した、力強い声。"),
    ("again", "princess", "……今の、もう一回できるか？", "目を輝かせ、わくわくして。"),
    ("none", "oni", "この面を見て、生きて帰った者は、おらぬ。", "地を這うように低く、ゆっくりと、威圧的に。"),
    ("ogre", "princess", "お、鬼……！", "恐怖で息をのみ、震える声で。"),
    ("roar", "oni", "ぬおおおおおおっ！", "渾身の力を込めた、恐ろしい雄叫び。"),
    ("hush", "ninja", "姫、息を止めて。", "小声で、冷静に、すばやく。"),
    ("where", "oni", "小癪な……。どこだ！", "怒りに震え、低くうなってから怒鳴る。"),
    ("now", "ninja", "今です、走って！", "鋭く、勢いよく。"),
    ("there", "oni", "そこかあっ！", "獲物を見つけ、激しく怒鳴る。"),
    ("parry", "ninja", "させるか！", "気迫を込めて、鋭く叫ぶ。"),
    ("gate", "princess", "門が、閉まっておる！", "走りながら、必死に叫ぶ。"),
    ("reach", "ninja", "届け……！", "歯を食いしばり、祈るように。"),
    ("cliff", "princess", "……道が、ない。", "絶望して、息をのみ、小さく。"),
    ("end", "oni", "もう、逃げられぬぞ。", "勝ち誇り、低くゆっくりと。"),
    ("trust", "ninja", "姫。私を、信じてください。", "静かに、まっすぐ、優しく力強く。"),
    ("always", "princess", "とうに、信じておる。", "静かに微笑み、迷いなく。"),
    ("summon", "ninja", "出でよ、大蝦蟇！", "印を結び、気合いを込めて、高らかに叫ぶ。"),
    ("toad", "princess", "か、かえるうっ！？", "仰天して、すっとんきょうに叫ぶ。"),
    ("what", "oni", "な、なんじゃ、ありゃあ……！", "度肝を抜かれ、うろたえて。"),
    ("close", "princess", "月が、あんなに近い。", "息をのみ、うっとりと静かに。"),
    ("next", "princess", "次は、もう少し早う、迎えに来るのじゃぞ。", "いたずらっぽく、うれしそうに。"),
    ("nexttime", "ninja", "……次が、あるのですか。", "あきれつつ、少し笑って。"),
    ("giggle", "princess", "ふふっ、あはははっ！", "心から楽しそうに、明るく笑う。"),
    ("bridge", "ninja", "橋へ！", "走りながら、鋭く短く、力強く。"),
    ("hii", "princess", "ひいっ……！", "恐怖で息をのむ、短い悲鳴。"),
    ("ouch", "oni", "ぶべっ！", "顔をひっぱたかれた、間の抜けた短い悲鳴。"),
    ("gomen", "ninja", "しからば、御免！", "さわやかに、きりりと別れを告げる。"),
    ("ride", "princess", "ゆけっ、かえるどの！", "わくわくして、元気よく号令をかける。"),
]
if __name__ == "__main__":
    args = sys.argv[1:]
    seeds = [int(a) for a in args if a.isdigit()] or [3, 19]
    only = [a for a in args if not a.isdigit()]
    rows = []
    for name, who, text, style in LINES:
        if only and name not in only:
            continue
        ref = OUT / "cast" / f"{who}-{CAST[who][3]}.wav"
        for seed in seeds:
            rows.append(dict(text=text, style_caption=style, seed=seed, ref_wav=str(ref), output_wav=str(OUT / "say" / f"{name}-{seed}.wav")))
    (OUT / "say").mkdir(parents=True, exist_ok=True)
    n = 34
    for i in range(0, len(rows), n):
        f = OUT / f"lines-{i // n}.jsonl"
        f.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows[i : i + n]))
        print(f)
