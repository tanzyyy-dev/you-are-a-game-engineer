// The screening room. It gives a film the whole window, keeps an eye on it, and always comes back
// with an answer, whatever becomes of the film.
import { files, prepare } from "./audio";
import type { Delivery } from "./job";
import { rolling } from "./pace";
import { main, view } from "./page";
import { reins } from "./reins";
import type { Still } from "./stage/stage";
import { sweep } from "./sweep";

export type Showing = { result: "escape" | "error"; stills: Still[] };
type Finish = (result: string, stills?: Still[]) => void;
type Film = { sounds: string[]; show: (alive: () => void, finish: Finish, cancelled: () => boolean) => Promise<() => void> };

function room(title: string, note: string, load: () => Promise<Film>) {
  return new Promise<Showing>((leave) => {
    document.body.classList.add("demo");
    // The veil lifts by itself when the canvas goes live.
    view(`<canvas></canvas><div class="veil"><svg viewBox="-20 -20 40 40"><path d="M0-19 5-5 19 0 5 5 0 19-5 5-19 0-5-5z"/><circle r="3.2"/></svg><b>${title}</b><span>${note}</span></div>`);
    let done = false,
      stop = () => {},
      last = performance.now() + 78000; // on a thin line the film's own code takes its time; ninety seconds in all
    const watch = setInterval(() => {
      if (!document.hidden && performance.now() - last > 12000) finish("error");
      if (document.hidden) last = Math.max(last, performance.now());
    }, 1000);
    const finish: Finish = (result, stills = []) => {
      if (done) return;
      done = true;
      clearInterval(watch);
      stop();
      stop = () => {}; // it holds on to the whole film
      rolling(false);
      document.body.classList.remove("demo");
      leave({ result: result === "error" ? "error" : "escape", stills });
      void sweep();
    };
    void (async () => {
      try {
        const { sounds, show } = await load();
        await Promise.race([prepare(sounds), new Promise((r) => setTimeout(r, 4000))]);
        if (done) return;
        last = performance.now();
        rolling(true);
        const close = await show(() => void (last = performance.now()), finish, () => done);
        if (done) close();
        else stop = close;
      } catch (err) {
        console.error(err);
        finish("error");
      }
    })();
  });
}

/** The film, with whatever its makers have done to it. Without makers: as the client had it in mind. */
export const screen = (made: Delivery | undefined, closeup: boolean, home: string) =>
  room("忍者からくり屋敷", "支度中", async () => {
    const [stage, gags] = await Promise.all([import("./stage"), import("./stage/gags")]);
    return { sounds: gags.heard(made), show: (alive, finish, cancelled) => stage.show(alive, finish, closeup, cancelled, made, home) };
  });

/** The client's current version, exactly as it was before anybody was asked to do it again.
 *  ways: the buttons over it, each of which ends it. */
export const early = (...ways: [label: string, far: 1 | 2, go?: () => void][]) =>
  room("月下の二人", "現行版を開いています", async () => {
    const film = await import("./early/show");
    return {
      sounds: files,
      show: async (alive, finish, cancelled) => {
        main.insertAdjacentHTML("beforeend", '<div id="card"><span>忍者からくり屋敷脱出劇</span></div><div id="sub" aria-live="polite"></div><div id="end"></div>');
        const bar = reins(
          main,
          ...ways.map(([label, far, go]): [string, 1 | 2, () => void] => [
            label,
            far,
            () => {
              go?.();
              finish("escape");
            },
          ]),
        );
        try {
          const close = await film.show(alive, finish, true, cancelled);
          bar.paced();
          bar.wake();
          return () => {
            bar.free();
            close();
          };
        } catch (err) {
          bar.free();
          throw err;
        }
      },
    };
  });
