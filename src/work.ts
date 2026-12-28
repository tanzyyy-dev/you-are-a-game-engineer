import { models, efforts, jobs, assign } from "./job.ts";
type Receipt = ReturnType<typeof assign>;
const plans = [
  {
    file: "house.ts",
    read: "brief.md",
    test: "route",
    check: "牢から橋まで二人が通れるか",
    issue: "正面の格子を閉じると、探索が終了しました。",
    fix: "東西の部屋を探索対象に追加。絵戸の裏まで接続。",
    pass: "牢 → 分かれ道 → 中庭 → 月見橋",
    note: "西の蔵は未調査。偵察中は姫を残せること。",
  },
  {
    file: "escort.ts",
    read: "house.ts",
    test: "follow",
    check: "曲がり角で姫が忍を追い越さないか",
    issue: "最短距離で追従すると、姫だけ壁を抜けます。",
    fix: "忍が通った足跡を追うよう修正。壁抜けの術は返却しました。",
    pass: "待機 → 誘導 → 合流",
    note: "姫の歩幅は忍より小さい。巡回の隙は二人分必要。",
  },
  {
    file: "patrol.ts",
    read: "escort.ts",
    test: "ambush",
    check: "巡回と振り子を二人とも抜けられるか",
    issue: "忍の通過後、見張りが姫に気づきます。",
    fix: "忍が姫の速度で安全時間を計算。刃の先には停止レバーを設置。",
    pass: "発見 0　刃との接触 0",
    note: "巡回中は音を絞る。刃の停止を待って姫を誘導。",
  },
  {
    file: "cut.ts",
    read: "patrol.ts",
    test: "premiere",
    check: "字幕と足音が縦画面でも伝わるか",
    issue: "縦画面の端で飛び込む忍が見切れました。",
    fix: "二人の中点へ寄せ、足音の手前で伴奏を落としました。",
    pass: "橋に到着 2 / 2　負傷 0",
    note: "納品可能です。無傷の条件に忍も含めておきました。",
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
        ? "刃を抜ける忍の踏み込みに寄る。"
        : "突破の間も刃と二人を同じ画面に収める。",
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
        "正面の格子を閉じて迂回を確認",
        "歩幅を半分にして追従を再試行",
        "巡回開始を半拍ずらして再試行",
        "横・縦を切り替えてブラウザ再生",
      ][j],
    );
  if (j === 3) add("BUILD", "build --release　→ 月下の二人");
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
