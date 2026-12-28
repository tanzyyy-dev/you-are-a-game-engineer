import "./style.css";
import { assign, jobs, models, efforts, estimate } from "./job";
import { hit, enabled, toggle, unlock } from "./audio";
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
  m = 0;
  e = 1;
  view(`<section class="intro"><small>新着依頼　 /　 001</small>
 <h1>あなたは優秀な<br><strong>ゲームエンジニア</strong><br>です。</h1>
 <img src="/print.svg" alt="月夜の屋根に潜む忍">
 <p>「忍が姫を救い、からくり屋敷から脱出する<br class="wide">ゲームを作ってください。二人とも無事で！」</p>
 <div>あなたは指揮役の AI。利用枠 100% で、四つの工程を任せよう。</div></section>`);
  action("依頼を引き受ける", () => panel());
}
function panel() {
  const j = records.length,
    u = records.at(-1)?.used ?? 0;
  if (u === 100) m = 3;
  view(`<section><div class="meter">利用枠　消費済み <progress value="${u}" max="100"></progress> ${u}%</div>
 <small>${j === 4 ? "納品準備完了" : "制作工程　0" + (j + 1) + " / 04"}</small>
 <h2>${jobs[j]?.[0] ?? "月下の二人"}</h2>
 <p>${jobs[j]?.[1] ?? "忍者からくり屋敷脱出劇　／　自動上映 約30秒"}</p>
 <article></article></section>
 <aside><b>制作記録</b>${records.map(({ m, e, cost, predicted, artifact }, i) => `<details ${i === j - 1 ? "open" : ""}><summary>0${i + 1}　${artifact}</summary>${models[m][1]} · ${efforts[e]}　予測 ${predicted}% → 実績 ${cost}%<br>${jobs[i][2]}<br>${jobs[i][3]}</details>`).join("") || "<p>工程が終わると、ここに成果と消費実績が残ります。</p>"}</aside>`);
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
  action("この担当で進める", () => {
    const r = assign(u, m, e, j);
    main.querySelector(".go")!.remove();
    area.innerHTML = `<div class="log" aria-live="polite"><b>${models[m][1]}　/　${efforts[e]}</b></div>`;
    const lines = [
      models[m][3],
      jobs[j][2],
      jobs[j][3],
      `✓ ${r.artifact}　 +${r.cost}%`,
    ];
    let i = 0,
      timer: number;
    function next() {
      clearTimeout(timer);
      if (i === lines.length) {
        records.push(r);
        panel();
        return;
      }
      hit(350 + i * 150);
      area.firstElementChild!.insertAdjacentHTML(
        "beforeend",
        "<p>" + lines[i++] + "</p>",
      );
      timer = window.setTimeout(next, [470, 1100, 920, 770][i - 1]);
    }
    action("ログを送る", next);
    next();
  });
}
async function play() {
  document.body.classList.add("demo");
  view('<canvas></canvas><div id="sub"></div><div id="end"></div>');
  let done = false,
    stop = () => {},
    last = performance.now();
  const watch = setInterval(() => {
    if (!document.hidden && performance.now() - last > 12000) finish(false);
    if (document.hidden) last = performance.now();
  }, 1000);
  function finish(ok: boolean) {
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
    view(`<section class="intro"><small>納品評価　 /　 ${ok ? "BEST END" : "再試写が必要"}</small><h2>${ok ? "二人、生還。" : "上映中断"}</h2><img src="/print.svg" alt="">
 <p>${ok ? "「二人とも無事！　ところで最後、<br>忍を助けたのは姫ですよね？」" : "描画を続行できませんでした。WebGL 2 の使えるブラウザで再試写してください。"}</p>
 <p>AI 性能評価　${ok ? "指示達成 4 / 4　護衛成功" : "判定保留"}<br>見積もり誤差　計 ${error} ポイント<br>利用枠消費 ${used}%　${ok ? "予算効率 " + (used < 50 ? "S" : used < 85 ? "A" : "B") : ""}</p></section>`);
    action("もう一度制作する", start);
    action("同じ作品を再試写", play);
  }
  try {
    const { show } = await import("./show");
    if (!done) stop = show(() => (last = performance.now()), finish);
  } catch (err) {
    console.error(err);
    finish(false);
  }
}
start();
