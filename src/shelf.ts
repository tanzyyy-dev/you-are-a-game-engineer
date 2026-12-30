// The films on the front page: what has been delivered so far, what brought it about, and the way
// back into the screening room. What is still to be found shows no more than its number.
import { early, screen, type Showing } from "./cinema";
import { delivery, efforts, job, makers, type Ending } from "./job";
import { action, main, pressed } from "./page";
import { films, forget, keep, redo, type Reel } from "./saves";
import { conditions, verdict } from "./verdict";

const order: Ending[] = ["best", "draft", "RUSH", "NONO", "GOMA", "ZEN", "MIX", "POO", "PRIMA", "VIVID", "MORE", "WILD", "halt", "curtain"];
const kanji = [..."一二三四五六七八九十", "十一", "十二", "十三", "十四"];
export const count = () => ({ have: 1 + Object.keys(films()).length, all: 1 + order.length });

/** How it ended, small enough to be remembered. */
export function print({ stills }: Showing) {
  const from = stills.at(-1)?.picture;
  if (!from) return;
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 300;
  c.getContext("2d")!.drawImage(from, 0, 0, 480, 300);
  return c.toDataURL("image/jpeg", 0.74);
}

type Card = { id: string; tag: string; title: string; why: string; still?: string; reel?: Reel };
function cards(): (Card | undefined)[] {
  const have = films();
  return [
    { id: "early", tag: "現行版", title: "月下の二人", why: "オープニングを観る。依頼人が送ってきた、いまのゲームです。", still: "moonlit.webp" },
    ...order.map((ending) => {
      const reel = have[ending];
      if (!reel) return;
      const { title, grade } = verdict(delivery(redo(reel.team)!));
      return { id: ending, tag: grade, title, why: conditions(ending), still: reel.still, reel };
    }),
  ];
}
const picture = ({ still, title }: Card) => (still ? `<img src="${still}" alt="" />` : `<i>${title}</i>`);

/** back: draw the front page again. overture: the client's version, with everything said about it. */
export function shelf(back: () => void, overture: () => void) {
  const list = cards(),
    { have, all } = count();
  main.insertAdjacentHTML(
    "beforeend",
    `<section class="shelf"><h2>解放したムービー<small>${have} / ${all}</small></h2>
	 <p>納品されたムービーは、ここに残ります。押すと、解放した条件を確かめて、もう一度観られます。</p>
	 <ol>${list
     .map((c, i) =>
       c
         ? `<li><button data-film="${c.id}"><span class="print">${picture(c)}</span><small>${c.tag}</small><b>${c.title}</b></button></li>`
         : `<li class="shut"><span class="print"><i>其ノ${kanji[i - 1]}</i></span><small>未解放</small></li>`,
     )
     .join("")}</ol><button class="forget">記録を消して、最初からにする</button><dialog aria-labelledby="film"></dialog></section>`,
  );
  const box = main.querySelector("dialog")!;
  box.onclick = (e) => e.target === box && box.close(); // beside it is as good as the button
  for (const c of list) if (c) main.querySelector<HTMLButtonElement>(`[data-film="${c.id}"]`)!.onclick = pressed(() => show(c));
  main.querySelector<HTMLButtonElement>(".forget")!.onclick = pressed(ask);

  /** A way out of the dialog that changes nothing. */
  function shut(label: string, slip: Element) {
    const b = document.createElement("button");
    b.className = "close";
    b.textContent = label;
    b.onclick = () => box.close();
    slip.append(b);
    return b;
  }
  function ask() {
    box.className = "ask";
    box.innerHTML = `<div class="slip"><h3 id="film">記録を消しますか？</h3>
	 <p>${have > 1 ? `解放したムービー ${have - 1} 本と、` : ""}オープニングを観た記録を、このブラウザから消します。元には戻せません。</p></div>`;
    const slip = box.querySelector(".slip")!;
    action(
      "消して、最初からにする",
      () => {
        forget();
        back();
      },
      slip,
    );
    shut("やめる", slip).autofocus = true;
    box.showModal();
  }
  function show(c: Card) {
    box.className = "";
    box.innerHTML = `<div class="print">${picture(c)}</div><div class="slip"><small>${c.tag}</small><h3 id="film">${c.title}</h3>
	 <p><b>解放条件</b>${c.why}</p>
	 ${c.reel ? `<table><caption>このムービーを納品した顔ぶれ</caption>${c.reel.team.map(([id, maker, effort]) => `<tr><th>${job(id).title}</th><td>${makers[maker].name}</td><td>${efforts[effort]}</td></tr>`).join("")}</table>` : ""}</div>`;
    const slip = box.querySelector(".slip")!;
    action(c.reel ? "もう一度観る" : "観る", () => void watch(c), slip).autofocus = true;
    if (!c.reel) action("オープニングから観る", overture, slip);
    shut("閉じる", slip);
    box.showModal();
  }
  async function watch({ id, reel }: Card) {
    const home = "一覧へ戻る";
    let shown: Showing;
    if (reel) {
      const records = redo(reel.team)!,
        made = delivery(records);
      shown = await screen(made.ending === "best" ? undefined : made, reel.closeup, home);
      if (shown.result === "escape") keep(records, reel.closeup, shown.stills.length, print(shown));
    } else shown = await early([home, 2]);
    back();
    const card = main.querySelector<HTMLElement>(`[data-film="${id}"]`)!;
    card.scrollIntoView({ block: "center" });
    card.focus({ preventScroll: true });
    if (shown.result === "error") card.closest("section")!.querySelector("p")!.innerHTML = "<strong>途中で描画が止まりました。もう一度お試しください。</strong>";
  }
}
