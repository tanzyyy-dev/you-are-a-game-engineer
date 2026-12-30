// How it begins: the one who will be giving the orders is switched on, introduces itself, opens what
// the client has sent, watches it to the end, and has thoughts. After the first time, only for
// whoever asks.
import { files, hit, mixer, prepare } from "./audio";
import { early } from "./cinema";
import { action, main, view } from "./page";
import { reins } from "./reins";
import { remember } from "./saves";
import spoken from "./opening.json";

type Line = keyof typeof spoken;
/** What it thinks, in pieces that stay on one line; under some of them, the small print. */
const thoughts: Record<Line, { text: string; small?: string }> = {
  ai_great: { text: "私は|優秀なAI。", small: "※自己評価" },
  ai_mission: { text: "依頼人が|送ってきた|現行の|ゲームの|作り直しが|今回の|ミッションだ。" },
  ai_look: { text: "まずは|現行を|みてみる。" },
  ai_worth: { text: "これは|作り直しがいが|ある。" },
  ai_client: { text: "ユーザーは、|とにかく|クオリティが高く、|面白い|ゲームにと|言っている。" },
  ai_skill: { text: "腕の|見せどころだ。", small: "※腕はない" },
  ai_begin: { text: "さあ、|作業に|取り掛かろう。", small: "※作業は、ひとに任せる" },
};
const voices = [...Object.keys(spoken).map((l) => "say_" + l), "silk", "drum"];
/** What anybody would notice about the client's version. */
const findings = ["屋敷の地図が、最初から全部見えている", "罠が「ここです」と立っている", "忍が、ずっときょろきょろしている", "最後、なぜ戦ったのかが分からない"];
const mail = `<article class="mail"><small>新着依頼　/　001</small><h2>ゲームの作り直しについて</h2>
	<p>忍が姫を救い、からくり屋敷から脱出するゲームです。いまのものを添付します。<mark>とにかくクオリティが高く、面白いゲームに</mark>作り直してください。</p>
	<figure><img src="moonlit.webp" alt="" /><figcaption>添付<b>月下の二人</b>現行版</figcaption></figure></article>`;
const report = `<article class="report"><img src="moonlit.webp" alt="" /><b>月下の二人　／　現行版　所見</b><ul>${findings.map((f) => `<li>${f}</li>`).join("")}</ul></article>`;

/** Before anything else. A browser stays silent until somebody has pressed something, and the first
 *  words are too good to be missed; so it is off until it is switched on. */
export function launch(then: () => void) {
  document.body.classList.add("demo");
  view(`<section class="mind launch"><div><small>指揮役 AI　／　停止中</small>
	 <h1>あなたは優秀な<br><strong>ゲームエンジニア</strong><br>です。</h1></div></section>`);
  const host = main.querySelector(".launch > div")!;
  action("起動する", then, host);
  host.insertAdjacentHTML("beforeend", "<p>音が出ます。右上で切り替えられます。</p>");
  void prepare(voices);
}

/** then: on with the work, whether they have seen all of this or none of it. */
export async function opening(then: () => void) {
  let over = false,
    hurry = () => {},
    desk = mixer(),
    bar: ReturnType<typeof reins> | undefined;
  /** Some seconds, or until somebody has read enough; true if they had. Nothing moves on behind
   *  another window. */
  const rest = (seconds: number) =>
    new Promise<boolean>((go) => {
      if (over) return go(true);
      const done = (cut: boolean) => {
          clearTimeout(timer);
          hurry = () => {};
          go(cut);
        },
        look = () => (document.hidden ? (timer = window.setTimeout(look, 200)) : done(false));
      let timer = window.setTimeout(look, seconds * 1000);
      hurry = () => done(true);
    });
  /** Straight to work. */
  const enough = () => {
    over = true;
    hurry();
  };
  function room() {
    document.body.classList.add("demo");
    view('<div class="mind"><div class="matter"></div><div class="thought"><p aria-live="polite"></p><small></small></div></div>');
    desk = mixer();
    bar = reins(main, ["先へ", 1, () => hurry()], ["作業に取り掛かる", 2, enough]);
    bar.bar.classList.add("on", "stay");
    bar.bar.querySelector("button")!.focus({ preventScroll: true });
    const mind = main.querySelector<HTMLElement>(".mind")!;
    mind.onclick = () => hurry();
    return mind;
  }
  function leave() {
    bar?.free();
    desk.stop();
    document.body.classList.remove("demo");
  }
  /** Think out loud, letter by letter, at the speed it is said. */
  async function think(line: Line, after = 0.9) {
    if (over) return;
    const { text, small } = thoughts[line],
      box = main.querySelector<HTMLElement>(".thought")!,
      p = box.querySelector("p")!,
      note = box.querySelector("small")!;
    note.className = "";
    note.textContent = small ?? "";
    p.setAttribute("aria-label", text.replaceAll("|", ""));
    p.innerHTML = text.split("|").map((w) => `<span>${[...w].map((c) => `<i>${c}</i>`).join("")}</span>`).join("");
    const letters = [...p.querySelectorAll("i")];
    desk.say(line);
    const now = (l: Element) => {
      p.querySelector(".now")?.classList.remove("now");
      l.classList.add("on", "now");
    };
    for (const [i, l] of letters.entries()) {
      now(l);
      if (i % 2 === 0) hit(1500, 0.016, 0.012);
      // One touch finishes the sentence, the next one moves on.
      if (await rest((spoken[line] * 0.94) / letters.length)) {
        for (const x of letters) x.classList.add("on");
        now(letters.at(-1)!);
        break;
      }
    }
    if (small) {
      await rest(0.35);
      note.className = "on";
      await rest(0.7);
    }
    if (await rest(after)) desk.stop();
  }

  // Its own voice first; the client's version comes in behind it.
  let mind = room();
  await Promise.race([prepare(voices), rest(4)]);
  // While it talks, there is time to fetch the film, and then what is to be heard in it.
  void import("./early/show").then(() => (over ? undefined : prepare(files))).catch(() => {});
  await rest(0.7);
  mind.classList.add("alone");
  await think("ai_great", 0.8);
  mind.classList.remove("alone");
  const matter = () => mind.querySelector<HTMLElement>(".matter")!;
  if (!over) {
    matter().innerHTML = mail;
    desk.play("silk", 0.5);
    await rest(0.5);
  }
  await think("ai_mission");
  mind.classList.add("look");
  await think("ai_look", 0.3);
  if (!over) {
    // Into the picture.
    const f = matter().querySelector("img")!,
      b = f.getBoundingClientRect(),
      k = Math.max(innerWidth / b.width, innerHeight / b.height) * 1.05;
    mind.classList.add("into");
    f.animate([{ transform: "none" }, { transform: `translate(${innerWidth / 2 - b.x - b.width / 2}px, ${innerHeight / 2 - b.y - b.height / 2}px) scale(${k})` }], { duration: 900, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" });
    await rest(1.1);
  }
  leave();
  if (!over) await early(["先へ", 1], ["作業に取り掛かる", 2, () => (over = true)]);

  if (!over) {
    mind = room();
    void prepare(voices);
    matter().innerHTML = report;
    await rest(0.9);
    for (const li of matter().querySelectorAll("li")) {
      if (over) break;
      li.classList.add("on");
      hit(208, 0.12, 0.05);
      await rest(0.85);
    }
    await rest(0.8);
    await think("ai_worth", 1.1);
    if (!over) {
      matter().innerHTML = mail;
      mind.classList.add("read");
      await rest(0.4);
    }
    await think("ai_client");
    matter().innerHTML = "";
    mind.classList.add("alone");
    desk.play("drum", 0.7);
    await think("ai_skill", 0.8);
    await think("ai_begin", 0.9);
    desk.play("drum", 0.9);
    mind.classList.add("gone");
    await rest(0.6);
    leave();
  }
  remember();
  then();
}
