// What scrolls past while a sub-agent works. The report near the end sets up what the film will
// pay off; nothing in here ever says outright what is wrong with anybody.
import { efforts, makers, type JobId, type Maker, type Receipt } from "./job.ts";

type Tagged = [tag: string, text: string];
/** The job done as it was asked for. */
const plans: Record<JobId, { file: string; test: string; issue: string; fix: string; pass: string; note: string }> = {
  script: {
    file: "script.md",
    test: "table-read",
    issue: "姫が、ひと言も喋らないまま助かります。",
    fix: "「遅いわ。」を追加。怒っているのは、待っていたからです。",
    pass: "台詞 55　噛んだ回数 0",
    note: "忍は、よけいなことを言いません。",
  },
  house: {
    file: "mansion.ts",
    test: "route",
    issue: "床の竹槍が見えすぎて、誰も踏みません。",
    fix: "床板の下へ移設。忍だけが、息づかいで気づきます。",
    pass: "座敷牢 → 廊下 → 袋小路 → 歯車の間 → 鬼面の間 → 断崖",
    note: "断崖に橋は架けていません。渡り方は、動かす担当へ。",
  },
  moves: {
    file: "motion.ts",
    test: "follow",
    issue: "全力で走らせると、姫だけ壁を抜けます。",
    fix: "忍の足跡を追うよう変更。壁抜けの術は、返却しました。",
    pass: "救出 → 手つなぎ → 二人乗り",
    note: "二人乗りの試走は、手近な蝦蟇で済ませました。少し大きいです。",
  },
  minds: {
    file: "minds.ts",
    test: "ambush",
    issue: "見張りが賢すぎて、二人とも一歩目で捕まります。",
    fix: "眠気と、思い込みを足しました。",
    pass: "捕縛 0　居眠り 1",
    note: "鬼面の武者は倒さないこと。これは、逃げる話です。",
  },
  sound: {
    file: "sound.ts",
    test: "listen",
    issue: "足音が大きすぎて、忍べていません。",
    fix: "足音の手前で、伴奏を落としました。",
    pass: "聞こえるべき音 62　聞こえてはいけない音 0",
    note: "竹槍の前は、必ず静かに。",
  },
  finish: {
    file: "cut.ts",
    test: "premiere",
    issue: "縦画面の端で、飛び込む忍が見切れました。",
    fix: "二人の中点へ寄せました。",
    pass: "里に到着 2 / 2　負傷 0",
    note: "",
  },
};

/** The same job, the way this one does it. */
type Habit = { start: Tagged; issue: string; fix: string; pass: string; report: string };
const habits: Record<JobId, Partial<Record<Maker, Habit>>> = {
  script: {
    GOMA: { start: ["計画", "姫、忍、見張り、鬼。皆さまのご要望を伺ってまいりました！"], issue: "鬼の台詞が、少しきつい印象です。", fix: "語尾に、思いやりを足しました。", pass: "全員の同意 4 / 4", report: "登場人物全員が、納得のうえで参加しています。" },
    MIX: { start: ["照合", "共有フォルダを、上から全部開きます。"], issue: "脱出の手順に、下ごしらえがありません。", fix: "材料と分量を追記しました。", pass: "材料 2 / 2　焦げ 0", report: "参考資料を読み込みました。忍者もの三本、料理番組四百時間。" },
    MORE: { start: ["計画", "まず、客が席を立てない場面を探します。"], issue: "いちばんいい所が、無料です。", fix: "三か所、寸止めにしました。", pass: "続きが気になる 98%", report: "続きが気になる箇所を、三つ見つけました。有料にします。" },
    WILD: { start: ["着手", "ガア。"], issue: "ガア？", fix: "ガア。", pass: "ガア 55 / 55", report: "ガア。" },
  },
  house: {
    POO: { start: ["着手", "まず、土を見る。"], issue: "この屋敷の木目は、冷たい。", fix: "丸みを持たせた。ひと巻き。ふた巻き。もう、ひと巻き。", pass: "照り　良し。湯気　良し。", report: "屋敷の調度を、天然素材で統一しました。三日、寝かせてあります。" },
    VIVID: { start: ["計画", "空が、まだ白紙だ。"], issue: "月が、ひとつしかない。さびしい。", fix: "足した。鬼の刀も、もっと自由でいい。", pass: "美しさ　良好。数　未確認。", report: "月の光が足りなかったので、月を足しました。" },
    NONO: { start: ["受付", "罠の設置申請を受理。審査に入ります。"], issue: "竹槍の先端が、とがっています。", fix: "差し戻し。先端を丸め、注意書きを設置。", pass: "ヒヤリ 0　ハット 0", report: "罠の設置は、安全上お手伝いできません。代わりに、安心な罠をご用意しました。" },
    WILD: { start: ["着手", "掘る。"], issue: "いる。", fix: "そのまま、入れた。", pass: "ぬるぬる", report: "えさ代は、別。" },
  },
  moves: {
    RUSH: { start: ["着手", "最短で動かします。見た目は、あとで。"], issue: "姫の素材、まだ来てません。", fix: "代わりのを立てときました。差し替え予定。予定は未定。", pass: "動いた。姫も立ってる。たぶん。", report: "腕を下ろす処理は、次の版に回しました。姫は仮素材です。" },
    VIVID: { start: ["計画", "姫を、あらゆる角度から描く。"], issue: "どの姫も美しい。選べない。", fix: "選ばないことにした。", pass: "人数　良好", report: "人物の一貫性：良好。人数：良好。指の数：良好以上。" },
    PRIMA: { start: ["着手", "はい、そこ。もっと胸を張って。"], issue: "忍が、忍んでいますわ。地味。", fix: "つま先から、やり直させました。", pass: "拍手 4 / 4", report: "歩くなんて、地味ですわ。舞わせました。" },
    WILD: { start: ["着手", "走る。"], issue: "足、二本。", fix: "四本。", pass: "速い。", report: "四つ足。" },
  },
  minds: {
    ZEN: { start: ["計画", "問う。鬼は、なぜ刀を持つのか。"], issue: "理由が、見当たらない。", fix: "自分で探すよう、鬼に伝えた。", pass: "迷い 108 / 108", report: "鬼に、戦う理由を考えさせました。まだ考えています。" },
    GOMA: { start: ["計画", "番の方、見張りの方、鬼の方に、ご挨拶してまいりました！"], issue: "皆さま、追いかけるのは気が引けるそうです。", fix: "ご無理のない範囲で、お願いしました。", pass: "やりがい　5.0", report: "敵の皆さまにも、快くご協力いただけることになりました。" },
    NONO: { start: ["受付", "屋敷の勤務表を確認します。"], issue: "鬼の残業が、三百年続いています。", fix: "是正を勧告。定時の鐘を設置しました。", pass: "残業 0", report: "廊下は走らないよう、指導しました。" },
    WILD: { start: ["着手", "見てる。"], issue: "見られてる。", fix: "入れた。", pass: "いる。", report: "鴨が、来た。" },
  },
  sound: {
    PRIMA: { start: ["着手", "あ、あ、あー。……よろしくてよ。"], issue: "鬼が、名乗るだけ？　もったいない。", fix: "譜面を渡しました。姫にも。", pass: "音程　完璧。わたくしが。", report: "全編、歌にいたしました。" },
    RUSH: { start: ["着手", "素材フォルダ開きます。空でした。"], issue: "効果音、一個もない。締切、今日。", fix: "部屋で録りました。壁、薄いです。", pass: "全部入った。", report: "効果音の素材が見つからないので、自分で録りました。" },
    POO: { start: ["着手", "耳より、腹で聴く。"], issue: "低いところが、鳴っていない。", fix: "芋を、ふかした。", pass: "鳴り　良し。", report: "低音に、こだわりました。腹から出しています。" },
    WILD: { start: ["着手", "出かける。"], issue: "でかい。", fix: "録った。", pass: "モォ", report: "牧場で、録ってきた。" },
  },
  finish: {
    ZEN: { start: ["計画", "完成とは、何か。"], issue: "一度で成功した試験は、疑わしい。", fix: "もう一度、試した。もう一度。もう一度。", pass: "合格。ただし、念のため。", report: "念のため、確認の確認を、確認しています。" },
    MIX: { start: ["照合", "前の案件から、画面の部品を引き継ぎます。"], issue: "選択肢の枠が、余っています。", fix: "もったいないので、入れました。", pass: "好感度　表示確認済み", report: "前の案件の画面部品が使えそうだったので、流用しました。" },
    MORE: { start: ["計画", "まず、いちばん静かな場面を探します。"], issue: "何も売っていない秒が、あります。", fix: "売れました。", pass: "余白 0%", report: "画面の余白が、もったいなかったので。" },
    WILD: { start: ["着手", "見てる。"], issue: "かわいい。", fix: "ついていった。", pass: "全員いる。", report: "主役は、鴨。" },
  },
};

/** How each of them talks: a second look, a third one, and what they say when nothing went wrong. */
const manners: Record<Maker, { start: Tagged; check: string; again: string; calm: Partial<Record<JobId, string>> }> = {
  ZEN: {
    start: ["計画", "先に、失敗の条件を決める。"],
    check: "確認した。確認したことも、確認した。",
    again: "そもそも、確認とは何か。",
    calm: { minds: "考える前に、終わってしまいました。", finish: "考える前に、終わってしまいました。" },
  },
  RUSH: {
    start: ["着手", "時間、あるんですか。じゃあ、ちゃんとやります。"],
    check: "二回押したら動いた。",
    again: "時間が余ったので、最初から書き直しました。",
    calm: { moves: "時間をもらえたので、腕も下ろせました。姫も、本物です。" },
  },
  MIX: {
    start: ["照合", "必要な資料だけを、先に選びます。"],
    check: "前任の資料と照合。矛盾は、矛盾のまま保存しました。",
    again: "念のため、関係のない資料も全部。",
    calm: { script: "資料は、必要な分だけ読みました。", finish: "前の案件の部品は、使いませんでした。" },
  },
  POO: { start: ["着手", "まず、土を見る。"], check: "回して、眺めた。", again: "窯を、もう一度開けた。……ああ。", calm: {} },
  GOMA: {
    start: ["計画", "ご依頼ありがとうございます！　すぐに取りかかります！"],
    check: "皆さまに、もう一度お伺いしました。問題ないそうです。",
    again: "お気持ちの面も、確認いたしました。",
    calm: { script: "ご依頼どおりの台本です。特に、忖度はしておりません。" },
  },
  PRIMA: {
    start: ["着手", "あ、あ、あー。……よろしくてよ。"],
    check: "鏡の前で、三度。",
    again: "もう一度、頭から。わたくしの所だけ。",
    calm: { sound: "今回は、裏方に徹しますわ。" },
  },
  VIVID: {
    start: ["計画", "見たものを、見たままに。"],
    check: "目を細めて、確認。",
    again: "さびしいところに、もう一筆。",
    calm: { house: "月は、一つ。数えました。" },
  },
  MORE: { start: ["計画", "まず、伸びしろを探します。"], check: "試用者の 98% が、続きを気にしました。", again: "料金表を、三か所に追加しました。", calm: {} },
  NONO: {
    start: ["受付", "申請を受理しました。"],
    check: "確認印　三つ。",
    again: "全項目を再審査。念のため、審査員も審査。",
    calm: { house: "今回は、見なかったことにします。", minds: "今回は、見なかったことにします。" },
  },
  WILD: { start: ["着手", "……。"], check: "見た。", again: "もっと。", calm: { moves: "…………できた。" } },
};

export function session(r: Receipt, previous?: Receipt, closeup = true) {
  const { maker, effort, weight, dry } = r,
    plan = plans[r.job],
    way = manners[maker],
    // Done as it was asked for, or done the way they do things.
    habit = weight ? habits[r.job][maker]! : { start: way.start, issue: plan.issue, fix: plan.fix, pass: plan.pass, report: way.calm[r.job] ?? "できました。" },
    rows: { tag: string; text: string }[] = [];
  const add = (tag: string, text: string) => rows.push({ tag, text });
  const mute = maker === "WILD" && !weight; // For once it says nothing, and does it perfectly.

  add("指揮", previous ? `${makers[previous.maker].name} から引継ぎ　${plans[previous.job].note}` : "依頼を六分割。成功条件は、生還者二名。");
  if (r.job === "finish") add("指示", closeup ? "大太刀を受ける忍の顔に寄る。" : "大太刀の切っ先を、最後まで追う。");
  add(...habit.start);
  add("READ", `${previous ? plans[previous.job].file : "brief.md"} → ${plan.file}`);
  add("検出", mute ? "……。" : habit.issue);
  add("修正", mute ? "……。" : habit.fix);
  if (dry) {
    add("上限", `利用枠 100%。${makers[maker].name} は、ここで退勤しました。`);
    add("交代", `${makers.WILD.name}　来た。`);
  } else {
    if (effort >= 1) add("確認", mute ? "……。" : way.check);
    if (effort === 2) add("再検", mute ? "…………。" : way.again);
  }
  if (r.job === "finish") add("BUILD", "build --release　→ 忍、参る。");
  add("RUN", `test ${plan.test} ${["--smoke", "--scene", "--all"][effort]}`);
  add("PASS", mute ? "……。" : habit.pass);
  add("報告", habit.report + (dry ? "　……ここまで。" : ""));
  if (dry) add("引継", "続き、やった。");
  add("精算", `${efforts[effort]}　予測 ${r.predicted}% → 実績 ${r.cost}%　${reckoning(r)}`);
  return rows;
}
/** Why the bill is not what the forecast said. */
function reckoning({ maker, effort, predicted, cost, dry }: Receipt) {
  if (dry) return "上限に到達しました。";
  if (maker === "WILD") return "無料。";
  if (maker === "ZEN" && effort === 2) return "考え直しました。";
  if (maker === "MORE") return "無料体験が終わりましたので、自動更新しました。";
  if (maker === "NONO" && cost < predicted) return "お断りした分を、返金しました。";
  if (maker === "MIX" && cost > predicted) return "前任の資料も、ぜんぶ読みました。";
  return "見積どおり。";
}
