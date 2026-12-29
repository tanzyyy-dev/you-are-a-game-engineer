/// <reference types="vite/client" />
import type { Outcome } from "./early/world";
import type { Still } from "./stage/stage";
import { session } from "./work";
import "./style.css";
import { assign, crew, delivery, efforts, job, jobs, makers, open, type Effort, type JobId, type Maker, type Receipt } from "./job";
import { album, verdict } from "./verdict";
import { hit, enabled, files, toggle, unlock, prepare } from "./audio";
const main = document.querySelector("main")!;
const sound = document.querySelector<HTMLButtonElement>("#sound")!;
function label() {
  sound.textContent = enabled ? "音声　ON" : "音声　OFF";
  sound.setAttribute("aria-pressed", String(enabled));
}
sound.onclick = () => {
  toggle();
  label();
  hit();
};
label();
let closeup = true;
let records: Receipt[] = [];
function view(html: string) {
  main.innerHTML = html;
  window.scrollTo(0, 0);
}
function action(title: string, fn: () => void) {
  const button = document.createElement("button");
  button.className = "go";
  button.innerHTML = title + "<span>→</span>";
  button.onclick = () => {
    unlock();
    label();
    hit();
    fn();
  };
  main.querySelector("section")!.append(button);
  return button;
}
function start() {
  records = [];
  closeup = true;
  view(`<section class="intro"><small>新着依頼　 /　 001</small>
	 <h1>あなたは優秀な<br><strong>ゲームエンジニア</strong><br>です。</h1>
	 <img src="print.svg" alt="月夜の屋根に潜む忍">
	 <p>「忍が姫を救い、からくり屋敷から脱出する<br class="wide">ゲームを作ってください。二人とも無事で！」</p>
	 <div>あなたは指揮役の AI。利用枠 100% で、六つの工程を任せよう。</div></section>`);
  action("依頼を引き受ける", () => {
    ready();
    panel();
  });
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
    rushed = !dream && made.ending === "draft",
    plain = dream || made.ending === "best";
  document.body.classList.add("demo");
  // The veil lifts by itself when the canvas goes live.
  view(`<canvas></canvas><div class="veil"><svg viewBox="-20 -20 40 40"><path d="M0-19 5-5 19 0 5 5 0 19-5 5-19 0-5-5z"/><circle r="3.2"/></svg><b>忍者からくり屋敷</b><span>支度中</span></div>${
    rushed ? '<div id="card"><span>忍者からくり屋敷脱出劇</span></div><div id="sub" aria-live="polite"></div><div id="end"></div>' : ""
  }`);
  let done = false,
    stop = () => {},
    last = performance.now() + 78000; // on a thin line the film's own code takes its time; ninety seconds in all
  const watch = setInterval(() => {
    if (!document.hidden && performance.now() - last > 12000) finish("error");
    if (document.hidden) last = Math.max(last, performance.now());
  }, 1000);
  function finish(result: Outcome | "error", stills: Still[] = []) {
    if (done) return;
    done = true;
    clearInterval(watch);
    stop();
    document.body.classList.remove("demo");
    if (dream && result === "escape") return dream();
    review(result, stills);
  }
  try {
    // The film with whatever the team has done to it, or the first draft a hurried one hands in.
    const early = rushed && (await import("./early/show")),
      stage = !early && (await Promise.all([import("./stage"), import("./stage/gags")])),
      team = plain ? undefined : made;
    await Promise.race([prepare(stage ? stage[1].heard(team) : files), new Promise((r) => setTimeout(r, 4000))]);
    if (done) return;
    last = performance.now();
    const alive = () => void (last = performance.now()),
      close = early ? await early.show(alive, finish, closeup, () => done) : await (stage as Exclude<typeof stage, false>)[0].show(alive, finish, closeup, () => done, team);
    if (done) close();
    else stop = close;
  } catch (err) {
    console.error(err);
    finish("error");
  }
}
/** What came of it. */
function review(result: Outcome | "error", stills: Still[]) {
  const made = delivery(records),
    ok = result === "escape",
    { title, grade, said } = ok
      ? verdict(made)
      : result === "error"
        ? { title: "上映中断", grade: "再試写が必要", said: [] }
        : {
            title: "任務失敗",
            grade: "GAME OVER",
            said: [{ caught: "姫が見張りに捕まってしまいました。", injured: "罠で負傷。二人とも無事とはいきませんでした。", blocked: "先へ進めません。脱出経路を再確認してください。" }[result]],
          },
    pictures = ok ? album(stills, made) : [],
    used = records.at(-1)!.used,
    missed = records.reduce((n, r) => n + Math.abs(r.predicted - r.cost), 0);
  view(`<section class="intro${pictures.length ? " verdict" : ""}"><small>納品評価　 /　 ${grade}</small><h2>${title}</h2>${pictures.length ? "" : '<img src="print.svg" alt="">'}
	 ${said.length ? said.map((s) => `<p>「${s}」</p>`).join("") : "<p>描画を続行できませんでした。WebGL 2 の使えるブラウザで再試写してください。</p>"}
	 <table><caption>AI 性能評価　　利用枠消費 ${used}%　／　見積もり誤差　計 ${missed} ポイント</caption>
	 ${records.map((r) => `<tr><th>${job(r.job).title}</th><td>${makers[r.maker].name}</td><td>${efforts[r.effort]}</td><td>${r.predicted}% → ${r.cost}%${r.dry ? "　枯渇" : ""}</td></tr>`).join("")}</table></section>`);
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
// the hurried build, /?film=GOMA2,POO2,RUSH0,WILD1,PRIMA2,MORE1 to whatever that team delivers
// (jobs in their usual order). Not part of the published game.
const film = import.meta.env.DEV ? new URLSearchParams(location.search).get("film") : null;
if (film === null) start();
else {
  const usual = "GOMA0,NONO0,RUSH2,NONO0,PRIMA1,ZEN0",
    early = "GOMA0,NONO0,RUSH0,NONO0,PRIMA0,ZEN0";
  for (const [i, who] of (film === "early" ? early : film || usual).split(",").entries()) records.push(assign(records, jobs[i].id, who.slice(0, -1) as Maker, Number(who.at(-1)) as Effort));
  ready();
  panel();
}
