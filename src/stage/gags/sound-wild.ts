// 音 × WILD Free. It went and recorded what there was. What there was, was a farm.
import type { Gag } from "../gag";

const me = { job: "sound", maker: "WILD" } as const;
export const soundWild: Gag[] = [
  {
    ...me,
    size: 1,
    // Slowly, now. One ceiling board, and not a soul to hear.
    sounds: { panel: "moo", creak: (play, gain, at, o) => play("moo", Math.min(1, gain * 0.9), at, { ...o, rate: (o?.rate ?? 1) * 0.94 }) },
  },
  {
    ...me,
    size: 2,
    // 「なんだ、今の音は！」 One does wonder.
    sounds: { spears: "rooster", lever: "goat" },
    audio: ["rooster", "goat"],
  },
  {
    ...me,
    size: 3,
    lead: true,
    audio: ["goat"],
    sounds: { clash: (play, gain, at) => play("goat", Math.min(1, gain * 0.9), at, { rate: 1.25, vary: 0.12 }) },
    beats: {
      // Steel on steel. He slowed it down, so that one might hear every bit of it.
      *"hall.parry"(s, play, { blade }) {
        s.sound.level(0, 0.04);
        s.slow(0.05, 2.35);
        s.sound.play("goat", 1, blade.mark, { rate: 0.52, vary: 0, wet: 0.5 });
        yield* s.pause(0.8);
        s.snap("メェェェ〜", me);
        yield* s.pause(1.45);
        s.sound.level(1, 0.15);
        yield* play();
      },
    },
  },
];
