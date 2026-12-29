export const jobs = [
  [
    "屋敷を建てる",
    "座敷牢から断崖まで、五つの間をつなぐ",
    "座敷牢・廊下・袋小路・歯車の間・鬼面の間",
  ],
  ["忍と姫を動かす", "姫を救い、手を引いて走る", "救出・手つなぎ・二人乗り"],
  [
    "仕掛けと敵を仕込む",
    "竹槍、回転扉、そして鬼面の武者",
    "竹槍・回転扉・鬼面の武者",
  ],
  [
    "仕上げて納品する",
    "照明・音響・カメラを統合して試走",
    "月明かり・声・カットイン・試走済み",
  ],
];
export const models = [
  ["Zenith Intelligence", "ZEN 4 Pro", 22],
  ["Velocity AI", "RUSH 2 Flash", 11],
  ["Context Labs", "MIX 3.5", 16],
  ["Wild Computing", "WILD Free", 0],
] as const;
export const efforts = ["Low", "Medium", "High"];
export function estimate(model: number, e: number, j: number) {
  return Math.round(
    models[model][2] * [0.65, 1, 1.55][e] * [1.1, 1, 1.25, 0.85][j],
  );
}
export function assign(used: number, m: number, e: number, j: number) {
  if (used === 100) m = 3;
  const predicted = estimate(m, e, j);
  const variation = [
    [2, 3, 1, 2],
    [-2, 1, 4, -1],
    [1, -2, 2, -3],
    [0, 0, 0, 0],
  ][m][j];
  const cost =
    m === 3 ? 0 : Math.min(100 - used, predicted + variation + e - 1);
  return { m, e, predicted, cost, used: used + cost, artifact: jobs[j][2] };
}
/** What this team ends up handing over. Hurry nearly everyone and you get the first thing that ran. */
export function delivery(records: { e: number }[]): "finished" | "hurried" {
  return records.filter((r) => r.e === 0).length > 2 ? "hurried" : "finished";
}
