// Every baked room and how it is lit, heard and framed.
import type { Place } from "../stage";

export const roof: Place = {
  set: "roof",
  probe: [0, 2.5, 14],
  room: [[-60, -20, -30], [60, 60, 90]],
  moon: { from: [-3.2, 5.6, 5.4], colour: 0xb9cfff, power: 2.6 },
  mood: [1.25, 1.5, 1],
  env: 1.1,
  fill: 1.1,
  sky: { moon: [-0.27, 0.3, 0.92], size: 0.15, cloud: 0.46, zenith: 0x050c22, horizon: 0x2f4f86 },
  mist: { y: -12.5, depth: 4.5, layers: 5, scale: 0.011, colour: 0x1b2c4f, lit: 0x9dbbf2 },
  haze: [0x1c3056, 24, 150],
  tread: "mat",
  echo: 0.1,
};

export const cell: Place = {
  set: "cell",
  probe: [0, 1.5, 3],
  room: [[-2.6, 0, -0.4], [2.6, 3, 8.2]],
  bounds: [[-2.45, 0.1, -0.3], [2.45, 4.7, 8.05]],
  moon: { from: [1.6, 10.6, 10.4], colour: 0xb4ccff, power: 1.5, at: (p) => (p.z > 4.5 ? 1 : 0.15) },
  mood: [1.35, 1, 1],
  lamp: 0.9,
  env: 1.2,
  sky: {
    moon: [0.12, 0.55, 0.82], size: 0.1, cloud: 0.4, zenith: 0x0a1838, horizon: 0x35568e,
    house: { walls: [[-2.75, -0.3, -0.6], [2.75, 5, 8.35]], open: [[-1.1, 1.25, 8.2], [1.1, 2.7, 9]] }, // a high barred window
  },
  tread: "wood",
  echo: 0.35,
  haze: [0x05070e, 8, 60],
};

export const corridor: Place = {
  set: "corridor",
  probe: [0, 1.5, 10],
  room: [[-1.5, 0, -1], [1.5, 3.04, 29]],
  bounds: [[-1.34, 0.12, -0.8], [1.36, 2.72, 28.7]],
  // Moonlight is strongest where a screen stands open to the garden.
  moon: { from: [4, 4.7, -1.5], power: 1.5, at: (p) => 0.75 + 0.6 * Math.max(Math.exp(-((p.z - 4) ** 2) / 1.6), Math.exp(-((p.z - 20) ** 2) / 1.6)) },
  lamp: 1,
  env: 1.25,
  tread: "wood",
  echo: 0.55,
  haze: [0x05070e, 6, 60],
};

export const deadend: Place = {
  set: "deadend",
  probe: [0, 1.4, 5],
  room: [[-1.35, 0, -1], [1.35, 2.85, 9]],
  bounds: [[-1.24, 0.1, -0.9], [1.24, 2.6, 8.9]],
  moon: { from: [0.4, 3, -4], power: 0.5 },
  mood: [1, 0.5, 1],
  lamp: 1.15,
  env: 1.2,
  tread: "wood",
  echo: 0.4,
  haze: [0x05070e, 8, 40],
};

export const shaft: Place = {
  set: "shaft",
  probe: [0, 1.5, 7],
  room: [[-5.2, -13, -0.4], [5.2, 8.5, 17.4]],
  bounds: [[-5, -12, -0.25], [5, 8.0, 17.2]],
  moon: { from: [2.2, 6, 1], power: 1.7 },
  mood: [1.5, 0.62, 0.9],
  lamp: 1.5,
  deep: [-9.5, 0.2, 0.015],
  env: 1.15,
  tread: "wood",
  echo: 0.9,
  haze: [0x1a120c, 14, 60],
};

export const hall: Place = {
  set: "hall",
  probe: [0, 1.8, 12],
  room: [[-7, 0, -1], [7, 6.2, 27]],
  bounds: [[-6.8, 0.1, -0.9], [6.8, 5.9, 26.8]],
  moon: { from: [1.2, 4.4, 10], power: 1.6, baked: [0.25, 0.42, 0.82] },
  mood: [0.05, 2.1, 1.2],
  lamp: 1.2,
  env: 1.2,
  sky: {
    moon: [0.05, 0.16, 0.98], size: 0.14, cloud: 0.42, zenith: 0x050c22, horizon: 0x2f4f86,
    house: { walls: [[-7.15, -0.3, -4.7], [7.15, 6.35, 27.45]], open: [[-2.1, -0.3, 27.4], [2.1, 3.3, 28]] }, // the far gate
  },
  tread: "wood",
  echo: 1,
  haze: [0x070408, 12, 60],
};

export const cliff: Place = {
  set: "cliff",
  probe: [0, 2, 6],
  room: [[-60, -30, -40], [60, 60, 60]],
  moon: { from: [3.2, 5.4, 7], colour: 0xb9cfff, power: 2.3 },
  mood: [0.8, 1.3, 1],
  lamp: 0.7,
  env: 1.1,
  fill: 1.2,
  sky: { moon: [0.34, 0.4, 0.86], size: 0.12, cloud: 0.5, zenith: 0x050c22, horizon: 0x2f4f86 },
  water: { y: -18 },
  mist: { y: -15.5, depth: 5, layers: 3, scale: 0.013, colour: 0x1b2c4f, lit: 0x8fb0ea, thick: 0.8 },
  haze: [0x1c3056, 26, 150],
  tread: "mat",
  echo: 0.2,
};

export const valley: Place = {
  set: "valley",
  probe: [0, 14, 40],
  room: [[-90, -30, -90], [90, 60, 90]],
  moon: { from: [4.2, 5, 6], colour: 0xb9cfff, power: 1.7 },
  mood: [1.2, 1, 0.8],
  env: 1.1,
  fill: 1.2,
  sky: { moon: [0.4, 0.3, 0.86], size: 0.2, cloud: 0.42, zenith: 0x060f28, horizon: 0x3a5c96 },
  mist: { y: -1.5, depth: 4, layers: 4, scale: 0.016, colour: 0x24395f, lit: 0xa9c6f8, thick: 0.75 },
  haze: [0x243c68, 18, 105],
  tread: "mat",
  echo: 0.15,
};
