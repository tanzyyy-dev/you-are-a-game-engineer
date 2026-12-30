/// <reference types="vite/client" />
import type { Still } from "./stage/stage";
import { session } from "./work";
import "./style.css";
import { assign, crew, delivery, efforts, job, jobs, makers, open, type Effort, type JobId, type Maker, type Receipt } from "./job";
import { album, verdict } from "./verdict";
import { hit, prepare } from "./audio";
import { early, screen } from "./cinema";
import { launch, opening } from "./opening";
import { action, main, view } from "./page";
import { keep, opened } from "./saves";
import { count, print, shelf } from "./shelf";

let closeup = true;
let records: Receipt[] = [];
/** The front page: the job that has come in, and whatever has been delivered so far. */
function start() {
  records = [];
  closeup = true;
  const begin = () => {
    ready();
    panel();
  };
  // The first time, there is something to be watched before there is anything to be done.
  if (!opened()) return launch(() => void opening(begin));
  view(`<section class="intro"><small>新着依頼　 /　 001</small>
	 <h1>あなたは優秀な<br><strong>ゲームエンジニア</strong><br>です。</h1>
	 <img src="print.svg" alt="月夜の屋根に潜む忍">
	 <p>「添付の忍者ゲームを作り直してください。<br class="wide">とにかくクオリティが高く、面白いゲームに！」</p>
	 <div>あなたは指揮役の AI。利用枠 100% で、六つの工程を任せよう。</div></section>`);
  action("依頼を引き受ける", begin);
  shelf(start, () => void opening(start));
}
/** Bring in the opening while the team works, one file at a time, so the curtain rises promptly. */
let warm = false;
function ready() {
  if (warm) return;
  warm = true;
  void import("./stage/needs")
    .then(async ({ sounds, opening }) => {
      await prepare(sounds);
      for (const f of opening) await fetch(f).then((r) => r.arrayBuffer());
    })
    .catch(() => (warm = false));
}
const two = (n: number) => String(n).padStart(2, "0");
const history = () =>
  records
    .map((r, i) => {
      const rows = session(r, records[i - 1], closeup);
      return `<details ${i === records.length - 1 ? "open" : ""}><summary>✓　${job(r.job).title}</summary>${makers[r.maker].name} · ${efforts[r.effort]}　予測 ${r.predicted}% → 実績 ${r.cost}%<br>${rows.find((x) => x.tag === "報告")!.text}<details><summary>作業履歴</summary>${rows.map((x) => `<div><b>${x.tag}</b>　${x.text}</div>`).join("")}</details></details>`;
    })
    .join("");
/** The control room: which job next, and whom to ask. */
function panel(chosen?: JobId) {
  const used = records.at(-1)?.used ?? 0,
    left = open(records),
    all = records.length === jobs.length,
    now = left.find((j) => j.id === chosen) ?? left[0];
  view(`<section><div class="meter">利用枠　消費済み <progress value="${used}" max="100"></progress> ${used}%</div>
	 <small>${all ? "納品準備完了" : `制作工程　${two(records.length + 1)} / ${two(jobs.length)}`}</small>
	 ${left.length > 1 ? `<div class="tabs" role="group" aria-label="つぎの工程">${left.map((j) => `<button data-job="${j.id}" aria-pressed="${j === now}">${j.title}</button>`).join("")}</div>` : ""}
	 <h2>${all ? "忍、参る。" : now.title}</h2>
	 <p>${all ? "忍者からくり屋敷脱出劇　／　自動攻略" : now.brief}</p>
	 <article></article></section>
	 <aside><b>実装計画　／　${records.length} 件取込済み</b>${history()}
	 ${jobs
     .filter((j) => !records.some((r) => r.job === j.id))
     .map((j) => `<div class="queue ${j === now ? "current" : ""}">${j.title}</div>`)
     .join("")}</aside>`);
  if (all) {
    action("納品して鑑賞する", () => play());
    return;
  }
  main.querySelectorAll<HTMLButtonElement>("[data-job]").forEach(
    (b) =>
      (b.onclick = () => {
        hit(430);
        panel(b.dataset.job as JobId);
        main.querySelector<HTMLButtonElement>(`[data-job="${b.dataset.job}"]`)?.focus({ preventScroll: true });
      }),
  );
  const area = main.querySelector("article")!,
    spent = used >= 100;
  let pick: [Maker, Effort] | undefined = spent ? ["WILD", 1] : undefined;
  area.innerHTML = `${spent ? "<p>利用枠を使い切りました。残りは、無料のモデルが引き受けます。</p>" : ""}
	 <div class="choices"><div class="offer head"><span>誰に任せる？</span>${efforts.map((e) => `<i>${e}</i>`).join("")}</div>
	 ${crew(now.id, spent)
     .map(
       (m) =>
         `<div class="offer"><span>${makers[m].firm}<b>${makers[m].name}</b></span>${efforts
           .map((e, i) => `<button data-pick="${m}.${i}" aria-pressed="false" ${spent && i !== 1 ? "disabled" : ""} aria-label="${makers[m].name}、Effort ${e}、消費予測 ${makers[m].forecast[i]}%">${makers[m].forecast[i]}<small>%</small></button>`)
           .join("")}</div>`,
     )
     .join("")}</div>`;
  if (now.id === "finish") {
    const choice = document.createElement("div");
    choice.innerHTML = `<b>撮影指示</b><div class="effort"><button aria-pressed="${closeup}">忍の顔に寄る</button><button aria-pressed="${!closeup}">切っ先を追う</button></div>`;
    choice.className = "choice";
    area.append(choice);
    const buttons = choice.querySelectorAll("button");
    buttons.forEach(
      (b, k) =>
        (b.onclick = () => {
          closeup = k === 0;
          hit();
          buttons.forEach((x) => x.setAttribute("aria-pressed", String(b === x)));
        }),
    );
  }
  const go = action("この担当に委任する", () => pick && work(now.id, ...pick));
  const show = () => {
    area.querySelectorAll<HTMLButtonElement>("[data-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pick === pick?.join("."))));
    go.disabled = !pick;
  };
  area.querySelectorAll<HTMLButtonElement>("[data-pick]").forEach(
    (b) =>
      (b.onclick = () => {
        const [m, e] = b.dataset.pick!.split(".");
        pick = [m as Maker, Number(e) as Effort];
        hit(430);
        show();
      }),
  );
  show();
}
/** Watch them at it. */
function work(id: JobId, maker: Maker, effort: Effort) {
  const r = assign(records, id, maker, effort),
    lines = session(r, records.at(-1), closeup),
    area = main.querySelector("article")!;
  main.querySelector(".go")!.remove();
  main.querySelector(".tabs")?.remove();
  area.innerHTML = `<div class="terminal"><b>AGENT ${two(records.length + 1)}　 ${makers[r.maker].name} · ${efforts[r.effort]}</b><div class="log" aria-live="polite"></div></div>`;
  const log = area.querySelector<HTMLElement>(".log")!;
  const commit = () => {
    records.push(r);
    panel();
  };
  let i = 0,
    timer: number;
  function next() {
    clearTimeout(timer);
    const row = lines[i++];
    if (!row) return commit();
    const line = document.createElement("div");
    line.dataset.tag = row.tag;
    line.innerHTML = `<b>${row.tag}</b><span>${row.text}</span>`;
    log.append(line);
    log.scrollTop = log.scrollHeight;
    if (row.tag === "検出" || row.tag === "上限" || row.tag === "PASS") hit(row.tag === "PASS" ? 870 : 208, 0.19);
    if (i === lines.length) {
      main.querySelector(".go")!.remove();
      action("成果を取り込む", commit);
      main.querySelector(".go")!.scrollIntoView({ block: "nearest" });
      return;
    }
    // Leave the lines that matter on their own for a moment.
    timer = window.setTimeout(next, ["検出", "上限", "交代", "報告"].includes(row.tag) ? 1150 : row.text.length > 18 ? 820 : 340);
  }
  action("報告まで送る", () => {
    clearTimeout(timer);
    while (i < lines.length) next();
  });
  next();
  main.querySelector(".go")!.scrollIntoView({ block: "nearest" });
}
/** The screening. dream: not what was delivered, but what the client had in mind. */
async function play(dream?: () => void) {
  const made = delivery(records),
    shown = await screen(dream || made.ending === "best" ? undefined : made, closeup, dream ? "評価へ戻る" : "評価へ進む"),
    { result, stills } = shown;
  if (dream && result === "escape") return dream();
  review(result, stills, !dream && result === "escape" && keep(records, closeup, stills.length, print(shown)));
}
/** What came of it. */
function review(result: "escape" | "error", stills: Still[], fresh = false) {
  const made = delivery(records),
    ok = result === "escape",
    { title, grade, said } = ok ? verdict(made) : { title: "上映中断", grade: "再試写が必要", said: [] },
    pictures = ok ? album(stills, made) : [],
    used = records.at(-1)!.used,
    missed = records.reduce((n, r) => n + Math.abs(r.predicted - r.cost), 0);
  view(`<section class="intro${pictures.length ? " verdict" : ""}"><small>納品評価　 /　 ${grade}</small><h2>${title}</h2>${pictures.length ? "" : '<img src="print.svg" alt="">'}
	 ${said.length ? said.map((s) => `<p>「${s}」</p>`).join("") : "<p>描画を続行できませんでした。WebGL 2 の使えるブラウザで再試写してください。</p>"}
	 <table><caption>AI 性能評価　　利用枠消費 ${used}%　／　見積もり誤差　計 ${missed} ポイント</caption>
	 ${records.map((r) => `<tr><th>${job(r.job).title}</th><td>${makers[r.maker].name}</td><td>${efforts[r.effort]}</td><td>${r.predicted}% → ${r.cost}%${r.dry ? "　枯渇" : ""}</td></tr>`).join("")}</table>
	 ${fresh ? `<div class="fresh"><b>ムービーを解放　${count().have} / ${count().all}</b>トップページから、いつでも観られます。</div>` : ""}</section>`);
  if (pictures.length) {
    // The last picture large, the ones the client will not stop talking about under it.
    const wall = document.createElement("figure");
    for (const { name, picture, by } of pictures) {
      const frame = document.createElement("div"),
        note = document.createElement("span");
      note.textContent = name;
      if (by) note.insertAdjacentHTML("beforeend", `<b>${makers[by.maker].name}</b>`);
      frame.append(picture, note);
      wall.append(frame);
    }
    main.querySelector("section")!.append(wall);
  }
  const back = () => review(result, stills);
  action("もう一度制作する", start);
  action("同じ作品を再試写", () => play());
  // The best film there is should not have to be found first.
  if (made.ending !== "best") action("依頼者が思い描いていたもの", () => play(back));
}
// For whoever is working on the film: /?film goes straight to the screening room, /?film=early to
// the client's current version, /?film=opening to all that is said about it, and
// /?film=GOMA2,POO2,RUSH0,WILD1,PRIMA2,MORE1 to whatever that team delivers (jobs in their usual
// order). Not part of the published game.
const film = import.meta.env.DEV ? new URLSearchParams(location.search).get("film") : null;
if (film === null) start();
else if (film === "early") launch(() => void early(["一覧へ戻る", 2]).then(start));
else if (film === "opening") launch(() => void opening(start));
else {
  for (const [i, who] of (film || "GOMA0,NONO0,RUSH2,NONO0,PRIMA1,ZEN0").split(",").entries()) records.push(assign(records, jobs[i].id, who.slice(0, -1) as Maker, Number(who.at(-1)) as Effort));
  ready();
  panel();
}
