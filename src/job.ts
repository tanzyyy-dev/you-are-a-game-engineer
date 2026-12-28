export const jobs = [
  [
    "屋敷を建てる",
    "牢から月見橋までの脱出路を設計",
    "牢・東西の間・中庭・月見橋",
  ],
  ["忍と姫を動かす", "姫を救い、歩幅を合わせて移動", "救出と二人の追従動作"],
  ["警備を仕込む", "見張りと刃の罠を隠密で突破", "巡回・竹槍・往復刃"],
  [
    "仕上げて納品する",
    "照明・音響・カメラを統合して試走",
    "月明かりと効果音・試走済み",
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
