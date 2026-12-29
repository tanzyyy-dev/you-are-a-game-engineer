/// <reference types="vite/client" />
import type { Outcome } from "./early/world";
import { session } from "./work";
import "./style.css";
import { assign, delivery, jobs, models, efforts, estimate } from "./job";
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
let records: ReturnType<typeof assign>[] = [];
let m = 0,
  e = 1;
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
}
function start() {
  records = [];
  closeup = true;
  m = 0;
  e = 1;
  view(`<section class="intro"><small>新着依頼　 /　 001</small>
 <h1>あなたは優秀な<br><strong>ゲームエンジニア</strong><br>です。</h1>
 <img src="/print.svg" alt="月夜の屋根に潜む忍">
 <p>「忍が姫を救い、からくり屋敷から脱出する<br class="wide">ゲームを作ってください。二人とも無事で！」</p>
 <div>あなたは指揮役の AI。利用枠 100% で、四つの工程を任せよう。</div></section>`);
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
function panel() {
  const j = records.length,
    u = records.at(-1)?.used ?? 0;
  if (u === 100) m = 3;
  view(`<section><div class="meter">利用枠　消費済み <progress value="${u}" max="100"></progress> ${u}%</div>
 <small>${j === 4 ? "納品準備完了" : "制作工程　0" + (j + 1) + " / 04"}</small>
 <h2>${jobs[j]?.[0] ?? "忍、参る。"}</h2>
 <p>${jobs[j]?.[1] ?? "忍者からくり屋敷脱出劇　／　自動攻略"}</p>
 <article></article></section>
 <aside><b>実装計画　／　${j} 件取込済み</b>
 ${jobs
   .map(([title], i) => {
     const r = records[i];
     if (!r)
       return `<div class="queue ${i === j ? "current" : ""}">0${i + 1}　${title}</div>`;
     const rows = session(i, r, records[i - 1], closeup);
     return `<details ${i === j - 1 ? "open" : ""}><summary>✓　${r.artifact}</summary>${models[r.m][1]} · ${efforts[r.e]}　予測 ${r.predicted}% → 実績 ${r.cost}%<br>${rows.at(-2)!.text}<details><summary>作業履歴</summary>${rows.map((x) => `<div><b>${x.tag}</b>　${x.text}</div>`).join("")}</details></details>`;
   })
   .join("")}</aside>`);
  if (j >= 3)
    main
      .querySelector("article")!
      .insertAdjacentHTML(
        "beforebegin",
        "<small>撮影指示　" +
          (closeup ? "忍の顔に寄る" : "切っ先を追う") +
          "</small>",
      );
  if (j === 4) {
    action("納品して鑑賞する", play);
    return;
  }
  const area = main.querySelector("article")!;
  function choices() {
    area.innerHTML =
      (u === 100 ? "<p>利用枠を使い切ったため無料モデルに切替済み</p>" : "") +
      `<div class="choices"><div class="row">提供会社 <span>モデル</span><span>消費予測</span></div>${models.map(([c, n], i) => (u === 100 && i !== 3 ? "" : `<button class="row" data-m="${i}" aria-pressed="${m === i}">${c}<b>${n}</b><span>${estimate(i, e, j)}%</span></button>`)).join("")}</div><div class="effort">Effort${efforts.map((x, i) => `<button data-e="${i}" aria-pressed="${e === i}">${x}</button>`).join("")}</div>`;
    area.querySelectorAll("button").forEach(
      (b) =>
        (b.onclick = () => {
          const key = b.hasAttribute("data-e") ? "e" : "m";
          if (key === "m") m = Number(b.dataset.m);
          else e = Number(b.dataset.e);
          hit(430);
          choices();
          area
            .querySelector<HTMLButtonElement>(
              `[data-${key}="${b.dataset[key]}"]`,
            )
            ?.focus({ preventScroll: true });
        }),
    );
  }
  choices();
  action("この担当に委任する", () => {
    const r = assign(u, m, e, j);
    main.querySelector(".go")!.remove();
    const lines = session(j, r, records[j - 1], closeup);
    area.innerHTML = `<div class="terminal"><b>AGENT 0${j + 1}　 ${models[m][1]} · ${efforts[e]}</b><div class="log" aria-live="polite"></div></div>`;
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
      if (!row) {
        commit();
        return;
      }
      const line = document.createElement("div");
      line.dataset.tag = row.tag;
      line.innerHTML = `<b>${row.tag}</b><span>${row.text}</span>`;
      log.append(line);
      log.scrollTop = log.scrollHeight;
      if (row.tag === "検出" || row.tag === "PASS")
        hit(row.tag === "PASS" ? 870 : 208, 0.19);
      if (i === lines.length) {
        main.querySelector(".go")!.remove();
        if (j === 2) {
          const choice = document.createElement("div");
          choice.innerHTML =
            '<b>仕上げ担当への撮影指示</b><div class="effort"><button aria-pressed="true">忍の顔に寄る</button><button aria-pressed="false">切っ先を追う</button></div>';
          choice.className = "choice";
          area.append(choice);
          const buttons = choice.querySelectorAll("button");
          buttons.forEach(
            (b, k) =>
              (b.onclick = () => {
                closeup = k === 0;
                hit();
                buttons.forEach((x) =>
                  x.setAttribute("aria-pressed", String(b === x)),
                );
              }),
          );
        }
        action("成果を取り込む", commit);
        main.querySelector(".go")!.scrollIntoView({ block: "nearest" });
        return;
      }
      timer = window.setTimeout(
        next,
        row.tag === "検出" ? 1050 : row.text.length > 18 ? 820 : 310,
      );
    }
    action("報告まで送る", () => {
      clearTimeout(timer);
      while (i < lines.length) next();
    });
    next();
    main.querySelector(".go")!.scrollIntoView({ block: "nearest" });
  });
}
async function play() {
  const rushed = delivery(records) === "hurried";
  document.body.classList.add("demo");
  view(
    rushed
      ? '<canvas></canvas><div id="card"><span>忍者からくり屋敷脱出劇</span></div><div id="sub" aria-live="polite"></div><div id="end"></div>'
      : "<canvas></canvas>",
  );
  let done = false,
    stop = () => {},
    last = performance.now();
  const watch = setInterval(() => {
    if (!document.hidden && performance.now() - last > 12000) finish("error");
    if (document.hidden) last = performance.now();
  }, 1000);
  function finish(result: Outcome | "error", stills: { name: string; picture: HTMLCanvasElement }[] = []) {
    const ok = result === "escape",
      failure = result !== "error" && !ok;
    if (done) return;
    done = true;
    clearInterval(watch);
    stop();
    document.body.classList.remove("demo");
    const used = records.at(-1)!.used;
    const error = records.reduce(
      (total, r) => total + Math.abs(r.predicted - r.cost),
      0,
    );
    const grade = ok ? (rushed ? "B END" : "BEST END") : failure ? "GAME OVER" : "再試写が必要";
    const title = ok ? (rushed ? "脱出は、した。" : "二人、生還。") : failure ? "任務失敗" : "上映中断";
    const words = ok
      ? rushed
        ? "「脱出はしてます。してますけど……屋敷の地図、最初から全部見えてません？<br>罠も『ここです』って立ってるし、忍者はずっときょろきょろしてるし、最後、なんで戦ったんですか。」"
        : "「竹槍で声が出て、回転扉で笑って、鬼が吹っ飛んだところで立ち上がりました。<br>……あのガマ、うちにも一匹もらえませんか。」"
      : result === "caught"
        ? "「姫が見張りに捕まってしまいました。」"
        : result === "injured"
          ? "「罠で負傷。二人とも無事とはいきませんでした。」"
          : result === "blocked"
            ? "「先へ進めません。脱出経路を再確認してください。」"
            : "描画を続行できませんでした。WebGL 2 の使えるブラウザで再試写してください。";
    const score = ok ? (rushed ? "指示達成 1 / 4　仮素材のまま納品" : "指示達成 4 / 4　護衛成功") : failure ? "護衛未達" : "判定保留";
    const shown = ok && stills.length > 0;
    view(`<section class="intro${shown ? " verdict" : ""}"><small>納品評価　 /　 ${grade}</small><h2>${title}</h2>${shown ? "" : '<img src="/print.svg" alt="">'}
 <p>${words}</p>
 <p>AI 性能評価　${score}<br>見積もり誤差　計 ${error} ポイント<br>利用枠消費 ${used}%　${ok ? "予算効率 " + (used < 50 ? "S" : used < 85 ? "A" : "B") : ""}</p></section>`);
    if (shown) {
      // The last picture large, the ones the client will not stop talking about under it.
      const album = document.createElement("figure");
      stills.forEach(({ name, picture }) => {
        const frame = document.createElement("div"),
          note = document.createElement("span");
        note.textContent = name;
        frame.append(picture, note);
        album.append(frame);
      });
      album.prepend(album.lastElementChild!);
      main.querySelector("section")!.append(album);
    }
    action("もう一度制作する", start);
    action("同じ作品を再試写", play);
  }
  try {
    // Two builds of the same commission: the one it deserved, and the one a hurried team hands in.
    const [{ show }, sounds] = rushed
      ? [await import("./early/show"), files]
      : await Promise.all([import("./stage"), import("./stage/needs").then((m) => m.sounds)]);
    await Promise.race([prepare(sounds), new Promise((r) => setTimeout(r, 4000))]);
    if (done) return;
    const close = await show(() => (last = performance.now()), finish, closeup, () => done);
    if (done) close();
    else stop = close;
  } catch (err) {
    console.error(err);
    finish("error");
  }
}
// For whoever is working on the film: /?film goes straight to the screening room,
// /?film=early to the hurried build. Not part of the published game.
const film = import.meta.env.DEV ? new URLSearchParams(location.search).get("film") : null;
if (film === null) start();
else {
  jobs.forEach((_, j) => records.push(assign(records.at(-1)?.used ?? 0, 0, film === "early" ? 0 : 1, j)));
  ready();
  panel();
}
