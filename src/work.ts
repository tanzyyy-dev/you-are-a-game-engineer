import { models, efforts, jobs, assign } from "./job.ts";
type Receipt = ReturnType<typeof assign>;
const plans = [
  {
    file: "mansion.ts",
    read: "brief.md",
    test: "route",
    check: "座敷牢から断崖まで、五つの間がつながるか",
    issue: "袋小路で行き止まり。探索が終了しました。",
    fix: "壁の一枚を回転扉に変更。継ぎ目は、風でだけ分かります。",
    pass: "座敷牢 → 廊下 → 袋小路 → 歯車の間 → 鬼面の間 → 断崖",
    note: "断崖に橋は架けていません。渡り方は次の担当へ。",
  },
  {
    file: "escort.ts",
    read: "mansion.ts",
    test: "follow",
    check: "姫が忍の手を離さずに走れるか",
    issue: "全力で走らせると、姫だけ壁を抜けます。",
    fix: "忍が通った足跡を追うよう修正。壁抜けの術は返却しました。",
    pass: "救出 → 手つなぎ → 二人乗り",
    note: "二人乗りの試走は、手近な蝦蟇で済ませました。少し大きいです。",
  },
  {
    file: "traps.ts",
    read: "escort.ts",
    test: "ambush",
    check: "竹槍と大太刀を、二人とも抜けられるか",
    issue: "床の竹槍が見えすぎて、誰も踏みません。",
    fix: "床板の下へ移設。踏む前に、忍が息づかいで気づきます。",
    pass: "捕縛 0　刃との接触 0（手甲を除く）",
    note: "鬼面の武者は倒さないこと。これは逃げる話です。",
  },
  {
    file: "cut.ts",
    read: "traps.ts",
    test: "premiere",
    check: "字幕と足音が縦画面でも伝わるか",
    issue: "縦画面の端で飛び込む忍が見切れました。",
    fix: "二人の中点へ寄せ、足音の手前で伴奏を落としました。",
    pass: "里に到着 2 / 2　負傷 0",
    note: "納品可能です。蝦蟇の出演料は別途。",
  },
];
export function session(
  j: number,
  r: Receipt,
  previous?: Receipt,
  closeup = true,
) {
  const { m, e } = r,
    p = plans[j];
  const rows: { tag: string; text: string }[] = [];
  const add = (tag: string, text: string) => rows.push({ tag, text });
  const test = (mode: string) => add("RUN", "test " + p.test + " " + mode);
  const edit = () => add("EDIT", p.file + "　" + jobs[j][1]);
  add(
    "指揮",
    previous
      ? models[previous.m][1] + " から引継ぎ　" + plans[j - 1].note
      : "依頼を四分割。まず脱出経路を確保。成功条件は生還者二名。",
  );
  if (j === 3)
    add(
      "指示",
      closeup
        ? "大太刀を受ける忍の顔に寄る。"
        : "大太刀の切っ先を、最後まで追う。",
    );
  const read = () => add("READ", p.read + " → " + p.file);
  if (m === 0) {
    add("計画", p.check + "。先に失敗条件を固定します。");
    read();
    test("--before");
  }
  if (m === 1) {
    add("着手", "最短で動かします。差分はあとで。");
    edit();
    test("--quick");
  }
  if (m === 2) {
    read();
    add(
      "照合",
      j
        ? "前任の申し送りと照らします。" + p.check + "？"
        : "「脱出」と「二人とも無事」を別々に判定します。",
    );
    test("--integration");
  }
  if (m === 3) {
    add("検索", "find tests/　既存の試走データを拝借。");
    read();
    test("--replay last");
  }
  add("検出", p.issue);
  if (m !== 1) edit();
  else read();
  add("修正", p.fix);
  if (e >= 1)
    add(
      "確認",
      [
        "境界値を追加",
        "直前の失敗を再現",
        "前工程から通し実行",
        "保存済みの記録と比較",
      ][m] + "　→ 解消",
    );
  if (e === 2)
    add(
      "再検",
      [
        "継ぎ目を知らない担当に、壁を探させて確認",
        "歩幅を半分にして追従を再試行",
        "小石を持たせずに踏ませて再試行",
        "横・縦を切り替えてブラウザ再生",
      ][j],
    );
  if (j === 3) add("BUILD", "build --release　→ 忍、参る。");
  test(["--smoke", "--scene", "--all"][e]);
  add("PASS", p.pass);
  add(
    "報告",
    [
      "受入条件を満たしました。",
      "通りました。次どうぞ。",
      "引継ぎを更新しました。",
      "借りたものは返しました。",
    ][m] +
      " " +
      p.note,
  );
  const diff = r.cost - r.predicted;
  add(
    "精算",
    efforts[e] +
      "　予測 " +
      r.predicted +
      "% → 実績 " +
      r.cost +
      "%　" +
      (m === 3
        ? "無料枠"
        : r.used === 100
          ? "上限到達"
          : diff > 0
            ? "追加調査 +" + diff + "pt"
            : diff < 0
              ? "再利用で " + diff + "pt"
              : "見積通り"),
  );
  return rows;
}
