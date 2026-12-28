import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const ink = 0x141426,
  wood = 0x702e29,
  gold = 0xffb94e,
  red = 0xd02d34;
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 14, 10);
export function shape(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  geo: T.BufferGeometry = cube,
  lit = true,
) {
  const a = new T.Mesh(
    geo,
    lit
      ? new T.MeshStandardMaterial({ color: c, flatShading: true })
      : new T.MeshBasicMaterial({ color: c }),
  );
  a.position.set(x, y, z);
  a.scale.set(w, h, d);
  p.add(a);
  return a;
}
function oval(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  lit = true,
) {
  return shape(p, c, x, y, z, w, h, d, ball, lit);
}
// Bake rigid parts into one draw per shading mode.
export function bake(g: T.Group) {
  for (const basic of [true, false]) {
    const list: T.BufferGeometry[] = [];
    for (const a of [...g.children]) {
      if (!(a instanceof T.Mesh) || !!a.material.isMeshBasicMaterial !== basic)
        continue;
      a.updateMatrix();
      const b = a.geometry.clone().applyMatrix4(a.matrix);
      const colors = new Float32Array(b.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        a.material.color.toArray(colors, i);
      b.setAttribute("color", new T.BufferAttribute(colors, 3));
      list.push(b);
      g.remove(a);
    }
    if (list.length)
      g.add(
        new T.Mesh(
          mergeGeometries(list),
          basic
            ? new T.MeshBasicMaterial({ vertexColors: true })
            : new T.MeshStandardMaterial({
                vertexColors: true,
                flatShading: true,
              }),
        ),
      );
  }
}
export function doll(scene: T.Scene, princess = false) {
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 1.21, 0);
  const cloth = princess ? red : 0x263158;
  oval(root, 0x271626, 0, 0.015, 0, 0.42, 0.012, 0.31, false);
  oval(head, ink, 0, 0, 0, 0.41, 0.42, 0.39);
  oval(head, 0xffc18b, 0, -0.04, 0.108, 0.36, princess ? 0.35 : 0.155, 0.32);
  const eyes = group(head, 0, -0.042, 0.401);
  const lips = group(head, 0, -0.155, 0.407);
  if (princess) oval(lips, 0x83212b, 0, 0, 0, 0.04, 0.023, 0.012);
  const legs: T.Group[] = [],
    arms: T.Group[] = [];
  for (const s of [-1, 1]) {
    oval(eyes, ink, s * 0.136, 0, 0, 0.029, 0.055, 0.023);
    if (princess) {
      oval(head, 0xfc7771, s * 0.21, -0.098, 0.361, 0.046, 0.022, 0.018);
      oval(head, ink, s * 0.316, -0.152, 0.09, 0.095, 0.36, 0.135);
      oval(head, ink, s * 0.154, 0.203, 0.29, 0.23, 0.145, 0.13).rotation.z =
        -s * 0.36;
    } else
      shape(head, ink, s * 0.14, 0.028, 0.405, 0.17, 0.03, 0.022).rotation.z =
        s * 0.21;
    const leg = group(body, s * 0.133, 0.44, 0);
    legs.push(leg);
    oval(leg, cloth, 0, -0.156, 0, 0.123, 0.235, 0.125);
    oval(leg, ink, 0, -0.357, 0.048, 0.119, 0.088, 0.176);
    const arm = group(body, s * 0.24, 0.797, 0);
    arms.push(arm);
    oval(arm, cloth, 0, -0.15, 0, princess ? 0.154 : 0.099, 0.24, 0.12);
    oval(arm, princess ? 0xffcf98 : ink, 0, -0.355, 0, 0.085, 0.098, 0.09);
    arm.rotation.z = s * 0.24;
    bake(leg);
    bake(arm);
  }
  shape(
    body,
    cloth,
    0,
    0.605,
    0,
    1,
    1,
    1,
    new T.CylinderGeometry(0.24, 0.287, 0.56, 12),
  );
  shape(
    body,
    gold,
    0,
    0.564,
    0,
    1,
    1,
    1,
    new T.CylinderGeometry(0.276, 0.282, 0.104, 12),
  );
  const ribbon = group(body, 0, 0.9, -0.22);
  if (princess) {
    oval(head, ink, 0, 0.4, -0.105, 0.19, 0.176, 0.18);
    shape(head, gold, 0, 0.32, -0.08, 0.91, 0.027, 0.03).rotation.z = 0.16;
    for (let i = 0; i < 5; i++)
      oval(
        head,
        i % 2 ? 0xff8888 : red,
        0.34 + 0.08 * Math.cos(i * 1.257),
        0.21 + 0.08 * Math.sin(i * 1.257),
        0.23,
        0.068,
        0.069,
        0.07,
      );
    oval(head, gold, 0.34, 0.21, 0.263, 0.056, 0.055, 0.06);
    shape(
      body,
      red,
      0,
      0.338,
      0,
      1,
      1,
      1,
      new T.CylinderGeometry(0.25, 0.405, 0.412, 12),
    );
    for (const s of [-1, 1]) {
      oval(body, gold, s * 0.12, 0.57, -0.284, 0.147, 0.124, 0.071).rotation.z =
        s * 0.42;
      shape(
        body,
        0xffeedc,
        s * 0.081,
        0.765,
        0.227,
        0.046,
        0.309,
        0.056,
      ).rotation.z = -s * 0.61;
    }
    for (let i = 0; i < 12; i++)
      oval(
        body,
        0xffb093,
        0.37 * Math.cos(i * 0.524),
        0.215,
        0.37 * Math.sin(i * 0.524),
        0.045,
        0.043,
        0.045,
      );
  } else {
    oval(body, red, 0, 0.904, 0, 0.351, 0.13, 0.34);
    shape(ribbon, red, 0.12, 0, -0.38, 0.174, 0.056, 0.82).rotation.y = -0.31;
    shape(ribbon, red, -0.073, 0, -0.293, 0.105, 0.044, 0.63).rotation.y = 0.24;
    shape(
      head,
      0x363e62,
      0,
      0.132,
      0,
      1,
      1,
      1,
      new T.CylinderGeometry(0.372, 0.409, 0.106, 16),
    );
    shape(head, gold, 0, 0.127, 0.398, 0.1, 0.1, 0.026).rotation.z = 0.785;
    shape(body, ink, 0, 0.605, -0.28, 0.087, 1.12, 0.088).rotation.z = 0.85;
  }
  bake(eyes);
  bake(head);
  bake(body);
  bake(root);
  return {
    root,
    react(t: number, talk: boolean) {
      const blink = (t + (princess ? 0.8 : 0)) % 3.68;
      eyes.scale.y = blink < 0.14 || (talk && blink < 0.36) ? 0.12 : 1;
      lips.scale.y = talk ? 0.65 + 0.54 * Math.sin(t * 24) : 0.22;
      head.rotation.z =
        (talk ? 0.064 * Math.sin(t * 4) : 0.02 * Math.cos(t * 3)) +
        (princess && talk ? 0.16 : 0);
      head.rotation.x += talk ? 0.07 * Math.sin(t * 11) : 0;
      head.rotation.y = 0.08 * Math.sin(t * 2);
    },
    pose(
      step: number,
      running: boolean,
      duck: number,
      time: number,
      reach: number,
    ) {
      const swing = running ? Math.sin(step) : 0;
      body.position.y =
        -(princess ? 0.011 : 0.088) * swing * swing +
        0.008 * Math.sin(time * 4) -
        duck * (princess ? 0.078 : 0.14);
      body.rotation.x = duck * 0.42 + (running ? 0.112 : 0);
      head.rotation.x = -duck * 0.34 + 0.04 * Math.sin(time * 3);
      ribbon.rotation.x = -0.45 + 0.18 * Math.cos(time * 9);
      const stride = swing * (princess ? 0.28 : 0.78);
      legs[0].rotation.x = stride - duck * 0.63;
      legs[1].rotation.x = -stride - duck * 0.63;
      arms[0].rotation.x = -swing * 0.68;
      arms[1].rotation.x = swing * 0.68 - reach * 1.53;
    },
  };
}
export function house(scene: T.Scene) {
  const room = group(scene);
  const cage = group(scene, 0.88, 0, 0);
  for (let i = -4; i <= 4; i++)
    shape(cage, wood, i * 0.235, 1.5, 0, 0.075, 3, 0.09);
  for (const y of [0.2, 0.92, 2.6])
    shape(cage, gold, 0, y, 0, 2.1, 0.066, 0.13);
  bake(cage);
  const walls: { g: T.Group; x: number; d: number; side: boolean }[] = [];
  function wall(x: number, d: number, side = false, gap = false) {
    const g = group(scene, x, 0, -d);
    walls.push({ g, x, d, side });
    if (side) g.rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) {
      const w = gap ? 1.73 : 3;
      const mid = s * (3 - w / 2);
      shape(
        g,
        d > 15 ? 0x616080 : d > 8 ? 0xd99756 : 0xffc483,
        mid,
        1.7,
        0,
        w,
        3.4,
        0.085,
        cube,
        false,
      );
      for (let i = 0; i <= 5; i++)
        shape(g, wood, mid - w / 2 + (i * w) / 5, 1.7, 0, 0.052, 3.4, 0.125);
      for (let i = 0; i < 7; i++)
        shape(g, wood, mid, 0.56 + i * 0.44, 0, w, 0.051, 0.126);
      shape(g, wood, mid, 0.29, 0, w, 0.58, 0.164);
      shape(g, ink, mid, 3.08, 0, w, 0.52, 0.165);
      for (let i = 0; i < 6; i++)
        shape(
          g,
          gold,
          mid - 0.39 * w + i * w * 0.155,
          3.08,
          0,
          0.032,
          0.38,
          0.174,
        ).rotation.z = i % 2 ? 0.74 : -0.74;
      const post = s * (gap ? 1.28 : 2.93);
      shape(g, 0x421827, post, 1.72, 0, 0.18, 3.44, 0.24);
      for (const y of [0.35, 2.87])
        shape(g, gold, post, y, 0, 0.21, 0.082, 0.26);
      if (gap) {
        const lx = post + s * 0.44;
        oval(g, 0xff5928, lx, 2.18, 0, 0.24, 0.42, 0.24, false);
        for (const y of [1.83, 2.53]) shape(g, ink, lx, y, 0, 0.35, 0.07, 0.34);
      }
    }
    shape(g, wood, 0, 3.42, 0, 6, 0.24, 0.32);
    bake(g);
  }
  // Connected six-metre bays. Keep the patrol court open to the sky.
  const cells = [
    [0, 0],
    [-6, 6],
    [0, 6],
    [6, 6],
    [-6, 12],
    [0, 12],
    [6, 12],
    [-6, 18],
    [0, 18],
    [6, 18],
    [0, 24],
    [0, 30],
  ];
  const exists = (x: number, d: number) =>
    cells.some(([a, b]) => a === x && b === d);
  for (const [x, d] of cells) {
    const tatami = x === 6 && d <= 12;
    const yard = d === 18;
    if (!yard) {
      shape(room, 0x20152a, x, 3.87, -d, 6, 0.16, 6);
      for (const t of [-2, 0, 2])
        shape(room, wood, x, 3.67, -d + t, 6, 0.24, 0.24);
    }
    for (let i = 0; i < 10; i++) {
      shape(
        room,
        yard
          ? i % 2
            ? 0x505580
            : 0x464d72
          : tatami
            ? 0xcba959
            : i % 2
              ? 0x8d4739
              : 0x803930,
        x,
        -0.078,
        -d - 2.7 + i * 0.6,
        6,
        0.15,
        0.592,
      );
      if (tatami && i % 2 === 0)
        shape(room, 0x19413b, x, 0.002, -d - 2.99 + i * 0.6, 6, 0.01, 0.063);
    }
    for (const s of [-1, 1])
      shape(room, 0xd79c52, x + s * 2.6, 0, -d, 0.036, 0.012, 6);
    if (!exists(x - 6, d)) wall(x - 3, d, true);
    if (!exists(x, d - 6)) wall(x, d - 3);
    if (!yard || x === 6) wall(x + 3, d, true, exists(x + 6, d));
    if (d === 30) wall(0, 33, false, true);
    else
      wall(
        x,
        d + 3,
        false,
        exists(x, d + 6) && !(yard && x !== 0) && !(d === 12 && x !== 0),
      );
  }
  // The west archive, storage chests, and two banks of bamboo.
  for (const x of [-8.1])
    for (let k = 0; k < 2; k++) {
      shape(room, wood, x, 0.38 + k * 0.74, -3.7, 1.46, 0.71, 1.1);
      for (const s of [-1, 1])
        shape(
          room,
          ink,
          x + s * 0.53,
          0.38 + k * 0.74,
          -3.7,
          0.112,
          0.74,
          1.15,
        );
      shape(room, gold, x, 0.38 + k * 0.74, -3.13, 0.22, 0.19, 0.04);
    }
  const spikes = group(scene, -6, 0, -9);
  for (let i = 0; i < 7; i++) {
    const x = i * 0.35 - 1.05;
    shape(room, ink, x - 6, 0, -9, 0.21, 0.024, 1.52);
    for (const s of [-1, 1]) {
      shape(
        spikes,
        0x9cad51,
        x,
        -1.47,
        s * 0.39,
        1,
        1,
        1,
        new T.CylinderGeometry(0.084, 0.107, 2.25, 7),
      );
      shape(
        spikes,
        0xffea99,
        x,
        -0.17,
        s * 0.39,
        1,
        1,
        1,
        new T.ConeGeometry(0.095, 0.37, 7),
      );
    }
  }
  bake(spikes);
  const grate = group(scene, 0, 0, -9);
  for (let i = -5; i <= 5; i++)
    shape(grate, ink, i * 0.23, 1.64, 0, 0.118, 3.28, 0.14);
  for (const s of [-1, 1])
    shape(grate, wood, 0, 1.46, s * 0.11, 0.24, 3.51, 0.11).rotation.z =
      s * 0.74;
  bake(grate);
  const panel = group(scene, 7.24, 0, -9);
  shape(panel, 0x202747, -1.24, 1.68, 0, 2.48, 3.36, 0.17);
  for (const y of [0.21, 3.08])
    shape(panel, gold, -1.24, y, 0.1, 2.48, 0.05, 0.033);
  oval(panel, 0xfbc67f, -1.05, 2.02, 0.11, 0.648, 0.648, 0.028, false);
  for (let k = 0; k < 7; k++) {
    shape(panel, 0x533039, -1.67, 1.35, 0.15, 0.079, 2.39, 0.048).rotation.z =
      -0.26;
    oval(
      panel,
      0xc13740,
      -1.69 + Math.sin(k * 5) * 0.54,
      1.47 + 0.22 * Math.cos(k * 3) + 0.14 * k,
      0.196,
      0.31,
      0.158,
      0.04,
    );
  }
  bake(panel);
  // Stone lanterns and rushes along the patrol strip.
  for (const s of [-1, 1])
    for (let k = 0; k < 6; k++) {
      const x = (k % 2 ? 1 : -1) * (2.28 + Math.floor(k / 2) * 2.46);
      shape(room, 0x272643, x, 0.36, -18 + s * 2.38, 0.47, 0.72, 0.47);
      shape(
        room,
        0xffb857,
        x,
        0.97,
        -18 + s * 2.38,
        0.39,
        0.53,
        0.39,
        cube,
        false,
      );
      shape(
        room,
        ink,
        x,
        1.32,
        -18 + s * 2.38,
        1,
        1,
        1,
        new T.ConeGeometry(0.67, 0.42, 4),
      );
      for (let j = 0; j < 5; j++)
        oval(
          room,
          0x245455,
          x + 0.79,
          0.38,
          -18 + s * 2.48,
          0.095,
          0.74,
          0.14,
        ).rotation.z = (j - 2) * 0.38;
    }
  const guard = group(scene);
  oval(guard, ink, 0, 1.06, 0, 0.43, 0.68, 0.34);
  oval(guard, 0x342534, 0, 1.83, 0, 0.337, 0.381, 0.32);
  shape(
    guard,
    0x9e4929,
    0,
    2.22,
    0,
    1,
    1,
    1,
    new T.ConeGeometry(0.675, 0.41, 12),
  );
  shape(guard, red, 0, 1.24, 0, 0.84, 0.15, 0.66);
  for (const s of [-1, 1])
    oval(guard, 0xffc73c, s * 0.115, 1.87, 0.3, 0.071, 0.035, 0.029, false);
  shape(guard, wood, 0.5, 1.22, 0, 0.062, 2.49, 0.062);
  shape(
    guard,
    0xc6def1,
    0.5,
    2.63,
    0,
    1,
    1,
    1,
    new T.ConeGeometry(0.105, 0.48, 6),
  );
  bake(guard);
  const boots = [-1, 1].map((s) =>
    oval(guard, ink, 0.16 * s, 0.34, 0, 0.155, 0.41, 0.16),
  );
  const sight = shape(
    guard,
    0xff9931,
    0,
    0.024,
    0,
    1,
    1,
    1,
    new T.CircleGeometry(4.3, 30, -Math.PI * 0.5 - 0.54, 1.08),
    false,
  );
  sight.rotation.x = -Math.PI / 2;
  sight.material.transparent = true;
  sight.material.opacity = 0.23;
  sight.material.depthWrite = false;
  const lever = group(scene, 1.57, 1, -30.77);
  shape(room, wood, 1.57, 0.54, -30.77, 0.75, 1.08, 0.53);
  shape(lever, gold, 0, 0.32, 0, 0.066, 0.73, 0.076);
  oval(lever, red, 0, 0.69, 0, 0.15, 0.15, 0.15);
  bake(lever);
  const blade = group(scene, 0, 3.55, -27);
  shape(blade, ink, 0, -1.22, 0, 0.094, 2.5, 0.12);
  shape(
    blade,
    0xbde6ee,
    0,
    -2.16,
    0,
    1,
    1,
    1,
    new T.TorusGeometry(0.841, 0.189, 6, 32, 1.9),
  ).rotation.z = -2.52;
  oval(blade, gold, 0, -2.5, 0, 0.24, 0.24, 0.14);
  for (const s of [-1, 1]) {
    shape(blade, gold, 0, -1.17, s * 0.052, 0.032, 2.27, 0.028);
    oval(blade, ink, 0, -2.5, s * 0.142, 0.098, 0.098, 0.03);
  }
  bake(blade);
  const wheel = group(scene, 0, 3.05, -26.75);
  shape(wheel, gold, 0, 0, 0, 1, 1, 1, new T.TorusGeometry(0.42, 0.062, 6, 24));
  for (let k = 0; k < 16; k++) {
    const angle = (k * Math.PI) / 8;
    shape(
      wheel,
      wood,
      0.47 * Math.cos(angle),
      0.47 * Math.sin(angle),
      0,
      0.112,
      0.112,
      0.116,
    ).rotation.z = angle;
    if (k < 4)
      shape(wheel, gold, 0, 0, 0, 0.048, 0.82, 0.054).rotation.z = angle;
  }
  bake(wheel);
  const shard = group(scene, 0, 0.07, -27);
  for (let k = 0; k < 14; k++) {
    const spark = shape(
      shard,
      0xffc561,
      Math.sin(k * 27) * 0.74,
      0.11 + k * 0.031,
      Math.cos(k * 3) * 0.37,
      0.024,
      0.15,
      0.024,
      cube,
      false,
    );
    spark.rotation.z = k;
  }
  bake(shard);
  const glow = new T.PointLight(0xff8d37, 0, 5);
  scene.add(glow);
  const patrolLight = new T.PointLight(0xffad52, 0, 6);
  scene.add(patrolLight);

  shape(room, ink, 0, 0, -27, 6, 0.02, 0.29);
  for (const s of [-1, 1])
    shape(room, red, 0, 0.006, -27 + s * 0.23, 6, 0.018, 0.088);
  for (const s of [-1, 1]) {
    shape(room, wood, s * 3.85, 1.83, -32.81, 2, 3.72, 0.23);
    shape(room, ink, s * 2.41, 4.41, -31, 5.76, 0.29, 6.18).rotation.z =
      -s * 0.28;
    shape(room, red, s * 2.8, 1.9, -33.31, 0.29, 3.8, 0.31);
  }
  shape(room, wood, 0, 3.61, -33.32, 9.72, 0.36, 0.3);
  shape(room, wood, 0, 4, -32.9, 4.7, 1.11, 0.22);
  const doors = [-1, 1].map((s) => {
    const door = group(scene, s * 0.68, 0, -33);
    shape(door, 0xac2327, 0, 1.9, 0, 1.36, 3.8, 0.17);
    for (const y of [0.25, 1.7, 3.15])
      shape(door, ink, 0, y, 0.09, 1.36, 0.167, 0.055);
    oval(door, gold, -s * 0.44, 1.7, 0.13, 0.18, 0.18, 0.055);
    for (const y of [0.46, 2.94])
      shape(door, gold, 0, y, 0.091, 1.36, 0.02, 0.025);
    for (let i = 0; i < 5; i++) {
      const angle = ((i * 2) / 5 + 0.5) * Math.PI;
      oval(
        door,
        gold,
        0.129 * Math.cos(angle),
        2.34 + 0.129 * Math.sin(angle),
        0.095,
        0.093,
        0.093,
        0.018,
      );
    }
    oval(door, red, 0, 2.34, 0.114, 0.049, 0.049, 0.012);
    bake(door);
    return door;
  });
  const garden = group(scene, 0, 0, -14);
  // Bridge, banks and layered mountain silhouettes
  for (let i = 0; i < 19; i++) {
    shape(garden, 0x833240, 0, -0.08, -20 - i, 3.6, 0.15, 0.976);
    for (const s of [-1, 1])
      if (i % 2 === 0) {
        shape(garden, red, s * 1.72, 0.42, -20 - i, 0.15, 1, 0.15);
        oval(garden, gold, s * 1.72, 1, -20 - i, 0.11, 0.16, 0.11);
      }
  }
  for (const s of [-1, 1])
    for (const y of [0.35, 0.77])
      shape(garden, red, s * 1.72, y, -29, 0.11, 0.125, 19);
  shape(garden, 0x213456, 0, -1, -39, 120, 0.1, 70);
  for (let i = 0; i < 19; i++)
    shape(
      garden,
      i % 2 ? 0x413957 : 0x242442,
      (i - 9) * 5,
      -4,
      -48 - (i % 2) * 8,
      1,
      1,
      1,
      new T.ConeGeometry(12, 14 + 7 * Math.cos(i * 4), 7),
      false,
    );
  oval(scene, 0xffdfa3, 0, 10, -74, 5, 5, 2, false).material.fog = false;
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = s * (5.64 + (i % 2) * 1.8),
        z = -23 - i * 4;
      shape(garden, ink, x, 1, z, 0.48, 6, 0.47).rotation.z = s * 0.31;
      for (let j = 0; j < 6; j++)
        oval(
          garden,
          [0xe75563, 0xff999d, 0xa13257][j % 3],
          x + 1.84 * Math.sin(j * 4),
          3.5 + Math.sin(j * 2),
          z + Math.cos(j) * 2,
          2.18,
          1.22,
          1.67,
        );
    }
  // Floating lanterns and their broken reflections on the river
  for (let i = 0; i < 54; i++) {
    const x = (i % 2 ? 1 : -1) * (2.4 + Math.abs(Math.sin(i * 73)) * 13),
      z = -21 - i * 0.47;
    shape(garden, wood, x, -0.86, z, 0.72, 0.19, 0.72);
    shape(
      garden,
      i % 3 ? 0xff9251 : 0xffdd8f,
      x,
      -0.48,
      z,
      0.43,
      0.62,
      0.43,
      cube,
      false,
    );
    for (let j = 0; j < 4; j++)
      shape(
        garden,
        0xdf7467,
        x + 0.14 * Math.sin(j * 13),
        -0.98,
        z + 0.27 * j,
        0.42 - j * 0.065,
        0.014,
        0.033,
        cube,
        false,
      );
  }
  for (let k = 0; k < 190; k++)
    shape(
      garden,
      0xffedd1,
      Math.sin(k * 11) * 41,
      3 + 21 * Math.abs(Math.cos(k * 71)),
      -54,
      0.051,
      0.051,
      0.051,
      cube,
      false,
    );
  bake(room);
  bake(garden);
  return {
    cage,
    blade,
    wheel,
    shard,
    glow,
    patrolLight,
    doors,
    spikes,
    guard,
    sight,
    boots,
    walls,
    grate,
    lever,
    panel,
  };
}
