"""Dialogue for whatever goes wrong with the film (src/stage/gags). The same four people say it, as
earnestly as ever; a few voices from outside the mansion join them.

  python3 scripts/voices_gags.py cast              # the newcomers, three tries each
  python3 scripts/voices_gags.py [id ...] [seed ...]
  irodori-tts-cli --offline --batch-jsonl output/gags/lines-0.jsonl   (and -1 ...)
"""
import json
import sys
from pathlib import Path

from voices_best import CAST as BEST

OUT = Path("output/gags")
NEW = {
    "rush": ("二十代前半の男性。早口で、少し眠たげで投げやりな、自分の部屋で一人で録音している若者の声。", "えっと、効果音の素材が見つからないので、自分で録ります。あとで差し替えるんで、とりあえずこれで。", "棒読みで、早口に、やる気なく。", 41),
    "mom": ("五十代の女性。のんびりとしてよく通る、家庭的な明るい母親の声。", "もう、いつまで部屋にこもってるの。お味噌汁が冷めちゃうから、早く下りていらっしゃい。", "階段の下から二階へ、のんびりと呼びかける。", 5),
    "ad": ("三十代の男性。明るく張りのある、調子のよいテレビコマーシャルのナレーターの声。", "お部屋探しなら、今がチャンス。敷金も礼金も、なんとゼロ。お電話、お待ちしております！", "軽快に、にこやかに、たたみかけるように。", 17),
    "nature": ("六十代の男性。低く落ち着いた、ささやくような声の、自然番組のナレーター。", "夜明け前の、静かな森です。一羽の鳥が、そっと巣に戻ってきました。私たちには、まだ気づいていません。", "息をひそめ、ささやくように、しみじみと。", 17),
}
CAST = {**BEST, **NEW}
LINES = [
    # 台本 GOMA 2: nobody in this mansion could hurt a fly
    ("g_justnow", "princess", "わらわも、今来たところじゃ。", "待ち合わせの相手に気をつかい、にっこりと、さらりと優しく。"),
    ("g_always", "guard", "いつも、お世話になっております。", "取引先に頭を下げるように、丁寧に、にこやかに。"),
    ("g_likewise", "ninja", "……こちらこそ。", "ひそひそ声で、反射的に、丁寧に。"),
    ("g_hurt", "guard", "お怪我は、ございませんかー！", "遠くへ向かって、心配そうに大声で叫ぶ。"),
    ("g_guest", "guard", "お客さまじゃあ！ お茶を、お茶をお持ちせい！", "大慌てで、腹の底から叫ぶ。"),
    ("g_care", "guard", "お、お気をつけて……！？", "目を疑い、うわずった声で、それでも丁寧に。"),
    ("g_face", "oni", "この面で、怖い思いをされた方は、おられぬか。", "地を這うように低く、ゆっくりと、威圧的に。"),
    ("g_sorry", "oni", "まことにっ、申し訳っ、ございませえぇん！", "渾身の力を込めた、恐ろしい雄叫びのような大声で、全力で謝罪する。"),
    ("g_where", "oni", "お客様……。どちらですか！", "怒りに震えるように低くうなってから、怒鳴る。"),
    ("g_there", "oni", "お気をつけてえっ！", "獲物を見つけたように、激しく怒鳴る。"),
    ("g_stay", "oni", "もう遅い。泊まって、いかれよ。", "勝ち誇ったように、低くゆっくりと。"),
    ("g_hold", "ninja", "離しません！ ……ご迷惑で、なければ。", "歯を食いしばって力強く叫び、最後は急に遠慮がちに小さく。"),
    # 台本 MIX 3.5: four hundred hours of cookery
    ("m_tonight", "ninja", "本日は、姫の救出。材料は、二人前です。", "小声で、静かな決意を込めて、凛々しく。"),
    ("m_low", "ninja", "弱火で、焦らず。私の後ろを。", "ささやき声で、落ち着いて、頼もしく。"),
    ("m_skewer", "ninja", "竹串がすっと通れば、火が通っています。", "恐怖を押し殺し、落ち着いて丁寧に教えるように。"),
    ("m_notdone", "princess", "通っておらぬわ……！", "恐怖に震え、ひきつった声で、鋭く。"),
    ("m_three", "ninja", "三秒以内なら、大丈夫です！", "歯を食いしばり、必死に、力強く。"),
    ("m_aged", "oni", "三百年、寝かせたものが、こちらです。", "地を這うように低く、ゆっくりと、威圧的に。"),
    ("m_steam", "ninja", "蓋をして、蒸らします。", "小声で、冷静に、すばやく。"),
    ("m_salt", "oni", "塩気が……。足りぬ！", "怒りに震え、低くうなってから怒鳴る。"),
    ("m_pinch", "oni", "ここで、お塩っ！", "獲物を見つけたように、激しく怒鳴る。"),
    ("m_simmer", "oni", "あとは、煮込むだけだ。", "勝ち誇り、低くゆっくりと。"),
    # 台本 MORE 9: the best part costs extra
    ("p_sponsor", "ad", "この救出は、全国竹槍組合の提供で、お送りします。", "軽快に、にこやかに、歯切れよく。"),
    ("p_wait", "ninja", "待て。……床が、", "低く鋭く、張りつめた緊張感で。言いかけたところで、ふっつり止まる。"),
    ("p_paid", "ad", "お支払い、ありがとうございます！", "軽快に、にこやかに、歯切れよく。"),
    ("p_breathes", "ninja", "息をしている。", "低く、静かに、重々しく。"),
    ("p_thatsall", "princess", "それだけか！", "ひそひそ声のまま、憤慨して鋭く。"),
    ("p_trust", "ninja", "姫。私を、", "静かに、まっすぐ、優しく力強く。言いかけたところで、ふっつり止まる。"),
    ("p_cancel", "oni", "解約は、できぬぞ。", "勝ち誇り、低くゆっくりと。"),
    # 台本 WILD Free: the very same cast
    ("w_n1", "ninja", "ガア。", "静かに、まっすぐ、凛々しく、大真面目に。"),
    ("w_n2", "ninja", "ガア……。ガア、ガア。", "小声で、静かな決意を込めて、大真面目に。"),
    ("w_n3", "ninja", "ガアッ！", "切迫した、短く力強い声で叫ぶ。"),
    ("w_n4", "ninja", "ガア。ガア、ガアガアガア。", "ささやき声で、落ち着いて、頼もしく。"),
    ("w_p1", "princess", "ピヨ。", "静かに微笑み、迷いなく、しみじみと。"),
    ("w_p2", "princess", "ピヨ……。ピヨピヨ、ピヨ。", "強がって言い、最後は少し涙声で。"),
    ("w_p3", "princess", "ピヨオッ！", "驚いて、かわいらしく叫ぶ。"),
    ("w_p4", "princess", "ピヨピヨ、ピヨピヨピヨ。", "いたずらっぽく、うれしそうに。"),
    ("w_g1", "guard", "モウ。", "ほっとして、気の抜けた調子で。"),
    ("w_g2", "guard", "モォ……モウウ、モウ……モォ。", "首をかしげ、ぼんやりと不思議そうに。"),
    ("w_g3", "guard", "モオオウ！ モウ、モオオオウ！", "大慌てで、腹の底から叫ぶ。"),
    ("w_o1", "oni", "ピヨ。", "地を這うように低く、ゆっくりと、威圧的に。"),
    ("w_o2", "oni", "ピヨ……。ピヨ、ピヨピヨピヨ。", "地を這うように低く、ゆっくりと、威圧的に。"),
    ("w_o3", "oni", "ピヨオッ！", "激しく怒鳴る。"),
    ("w_human", "ninja", "……人間です。", "大真面目に、ぎこちなく、何かのふりをして。"),
    ("w_onlyman", "guard", "なんだ、人間か。", "ほっとして、気の抜けた調子で。"),
    # 動き VIVID 6: there seem to be more of her
    ("v_call", "ninja", "……姫？", "振り返り、いぶかしげに、小声で。"),
    ("v_what", "princess", "なんじゃ。", "きょとんとして、当たり前のように。"),
    # 動き PRIMA 5 and WILD Free
    ("d_count", "ninja", "いち、に、さん。……いち、に、さん。", "踊りの拍子を、小声で真剣に数える。"),
    ("d_yo", "guard", "よっ！ 忍屋！", "歌舞伎の客席から、威勢よく掛け声をかける。"),
    ("t_teeth", "ninja", "はなひまへん！", "何かを口にくわえたまま、歯を食いしばって叫ぶ。"),
    ("t_hang", "ninja", "ひっかり、ふかまっへ！", "何かを口にくわえたまま、切迫して叫ぶ。"),
    ("t_yowl", "ninja", "なあああぁおぉぅ……。", "けんかの前の猫のように、低い声から高く、長く、うなりながら鳴く。"),
    ("t_growl", "oni", "まあああぁおぉぅ……。", "けんかの前の大きな猫のように、地を這うように低く、長く、うなりながら鳴く。"),
    ("t_hiss", "ninja", "ふしゃーっ！", "怒った猫のように、歯をむき出して、鋭く息を吐いて威嚇する。"),
    ("t_spit", "oni", "ふしゃあああっ！", "怒った巨大な猫のように、歯をむき出して、激しく息を吐いて威嚇する。"),
    ("t_long", "princess", "……長い。", "うたた寝から覚めて、すっかりあきれ、低く平らに、ぽつりと。"),
    # 敵 ZEN 108
    ("z_dream", "guard", "夢を見ておるのは、わしか。……忍か。", "寝ぼけたまま、悟りを開いたように、しみじみとつぶやく。"),
    ("z_why", "oni", "……何のために、斬るのだ。", "ふと我に返り、静かに、深く自問する。"),
    ("z_free", "oni", "もう、逃げずとも、よいのだ。", "仏のように穏やかに、低く、しみじみと。"),
    ("z_happened", "princess", "何が、あったのじゃ……。", "あっけにとられ、心配そうに、小声で。"),
    # 敵 GOMA 2
    ("k_first", "oni", "お先に、どうぞ。", "重い物を持ち上げながら、紳士的に、低く優しく。"),
    ("k_thanks", "princess", "か、かたじけない……。", "戸惑いながら、小さく礼を言う。"),
    ("k_lost", "oni", "お忘れ物ですよ。", "息を切らしながら、低く、とても優しく。"),
    # 敵 NONO 2
    ("n_break", "guard", "……休憩は、あと五分ある。", "眠そうに片目を開け、きっぱりと、またすぐ眠そうに。"),
    ("n_bye", "oni", "お先に、失礼します。", "会社員のように礼儀正しく、きっぱりと、低く。"),
    ("n_tired", "ninja", "お……お疲れ様でした。", "あっけにとられながら、反射的に礼儀正しく。"),
    ("n_home", "ninja", "……おうち、こちらなんですね。", "長く気まずい沈黙のあと、社交辞令で、小声で。"),
    ("n_yes", "oni", "……三丁目です。", "気まずそうに、低く、ぽつりと。"),
    # 音 RUSH 2 Flash: recorded at home, one take each
    ("r_ta", "rush", "たっ、たっ、たっ、たっ、たっ。", "棒読みで、足音の効果音を口でまねる。"),
    ("r_boom", "rush", "どーん。", "棒読みで、爆発の効果音を口でまねる。やる気なく。"),
    ("r_zubo", "rush", "ずぼぼぼぼぼっ。", "棒読みで、竹槍が突き出る効果音を口でまねる。"),
    ("r_shu", "rush", "しゅっ。", "棒読みで、風を切る効果音を口でまねる。短く。"),
    ("r_kin", "rush", "かきーん。", "棒読みで、刀がぶつかる効果音を口でまねる。"),
    ("r_gii", "rush", "ぎいいいっ。", "棒読みで、床がきしむ効果音を口でまねる。"),
    ("r_pata", "rush", "ぱたん。", "棒読みで、戸が閉まる効果音を口でまねる。短く。"),
    ("r_bofu", "rush", "ぼふーん。", "棒読みで、煙玉がはじける効果音を口でまねる。"),
    ("r_gero", "rush", "げこ、げこ。", "棒読みで、大きな蛙の鳴き声を口でまねる。"),
    ("r_zapa", "rush", "ざっぱーん。", "棒読みで、大波の効果音を口でまねる。"),
    ("r_hyu", "rush", "ひゅうううう。", "棒読みで、風の効果音を口でまねる。"),
    ("r_goro", "rush", "ごろごろごろごろ。", "棒読みで、大きな歯車が回る効果音を口でまねる。"),
    ("r_don", "rush", "どん。", "棒読みで、太鼓の効果音を口でまねる。短く。"),
    ("r_kacha", "rush", "かちゃ。", "棒読みで、錠前が開く効果音を口でまねる。短く。"),
    ("r_pechi", "rush", "ぺちん。", "棒読みで、何かが顔に当たる効果音を口でまねる。短く。"),
    ("r_taking", "rush", "いま録ってる！", "部屋の中から、うるさそうに大声で怒鳴り返す。"),
    ("r_dinner", "mom", "ごはんよー。", "階段の下から二階へ、のんびりと大きな声で呼びかける。"),
    # 仕上げ
    ("f_yet", "oni", "……まだか。", "長いこと待ちくたびれて、低く、退屈そうに。"),
    ("a_ad", "ad", "訳あり物件なら、からくり不動産！ 即入居、可！", "軽快に、にこやかに、たたみかけるように。"),
    ("a_small", "ad", "鬼、つき。", "早口で、ごく小さな声で、注意書きを読むように。"),
    ("x_weather", "princess", "天気の話は、後にせい！", "高い所から落ちている最中に、あきれて鋭く突っ込む。"),
    ("y_ducks", "nature", "……おや。鴨の親子です。", "息をひそめ、ささやくように、うれしそうに。"),
    ("y_safe", "nature", "みんな、無事に渡れたようですね。", "ささやくように、心から安堵して、しみじみと。"),
    ("y_ninja", "nature", "野生の忍です。……巣に、近づいていきます。", "息をひそめ、ささやくように、しみじみと。"),
]
# The reader trips over some of the writing: what it is told to say, where that differs.
SPOKEN = {
    "m_notdone": "とおっておらぬわっ！",
    "z_dream": "夢を見ておるのは、わしか。……しのびか。",
    "m_pinch": "ここで、おしおっ！",
}
if __name__ == "__main__":
    args = sys.argv[1:]
    (OUT / "say").mkdir(parents=True, exist_ok=True)
    (OUT / "cast").mkdir(parents=True, exist_ok=True)
    seeds = [int(a) for a in args if a.isdigit()] or [3, 19]
    only = [a for a in args if not a.isdigit()]
    if only == ["cast"]:
        f = OUT / "cast.jsonl"
        f.write_text("".join(json.dumps(dict(text=text, style_caption=style, voice_caption=voice, seed=seed, output_wav=str(OUT / "cast" / f"{who}-{seed}.wav")), ensure_ascii=False) + "\n" for who, (voice, text, style, _) in NEW.items() for seed in (5, 17, 41, 73)))
        print(f)
        sys.exit()
    rows = []
    for name, who, text, style in LINES:
        if only and name not in only:
            continue
        ref = (OUT if who in NEW else Path("output/best")) / "cast" / f"{who}-{CAST[who][3]}.wav"
        for seed in seeds:
            rows.append(dict(text=SPOKEN.get(name, text), style_caption=style, seed=seed, ref_wav=str(ref), output_wav=str(OUT / "say" / f"{name}-{seed}.wav")))
    n = 48
    for i in range(0, len(rows), n):
        f = OUT / f"lines-{i // n}.jsonl"
        f.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows[i : i + n]))
        print(f, len(rows[i : i + n]))
