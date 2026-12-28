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
      eyes.scale.y = blink < 0.14 || (t > 48.7 && t < 49.1) ? 0.12 : 1;
      lips.scale.y = talk ? 0.65 + 0.54 * Math.sin(t * 24) : 0.22;
      head.rotation.z =
        (talk ? 0.064 * Math.sin(t * 4) : 0.02 * Math.cos(t * 3)) +
        (princess && t > 32 && t < 35 ? 0.16 : 0);
      head.rotation.x += talk ? 0.07 * Math.sin(t * 11) : 0;
      head.rotation.y =
        (t > 11 && t < 17 ? 0.26 * Math.sin(t * 2) : 0) +
        (princess && t > 24 && t < 26 ? -0.53 : 0);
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
  const room = group(scene),
    cage = group(scene, 0.88, 0, 0.55);
  for (let i = -4; i <= 4; i++)
    shape(cage, wood, i * 0.235, 1.5, 0, 0.075, 3, 0.09);
  for (const y of [0.2, 1, 2.6]) shape(cage, gold, 0, y, 0, 2.1, 0.066, 0.13);
  bake(cage);
  shape(room, wood, 0, 1.9, 6.48, 6, 3.8, 0.1);
  for (let k = -6; k < 20; k++) {
    shape(
      room,
      [0x994533, 0xa65037, 0x853831][(k + 6) % 3],
      0,
      -0.074,
      -k,
      6,
      0.136,
      0.989,
    );
    for (const s of [-1, 1]) {
      shape(
        room,
        k < 3 ? 0x9781a1 : k < 10 ? 0xefbb72 : k < 16 ? 0x496083 : 0xc77a56,
        s * 3,
        1.86,
        -k,
        0.06,
        3.76,
        1,
        cube,
        false,
      );
      for (let h = 0; h < 2; h++)
        shape(room, wood, s * 2.95, 1.86, -k + h * 0.5, 0.08, 3.79, 0.04);
      if (k % 3 === 0) {
        shape(room, ink, s * 2.83, 1.86, -k, 0.24, 3.78, 0.24);
        shape(room, wood, 0, 3.65, -k, 6, 0.26, 0.24);
        shape(room, ink, s * 2.48, 2.97, -k, 0.03, 0.62, 0.03);
        oval(room, 0xff6432, s * 2.48, 2.51, -k, 0.226, 0.357, 0.226, false);
        for (const y of [2.39, 2.51, 2.63])
          shape(
            room,
            wood,
            s * 2.48,
            y,
            -k,
            1,
            1,
            1,
            new T.CylinderGeometry(0.232, 0.232, 0.016, 12),
          );
        for (const y of [2.21, 2.81])
          shape(room, ink, s * 2.48, y, -k, 0.29, 0.086, 0.29);
      }
    }
  }
  shape(room, ink, 0, 3.88, -6, 6, 0.2, 28);
  for (const s of [-1, 1]) {
    for (let h = 0; h < 10; h++)
      shape(room, wood, s * 2.91, h * 0.4, -7, 0.09, 0.044, 26);
    shape(room, wood, s * 2.9, 0.32, -7, 0.15, 0.64, 26);
    shape(room, gold, s * 1.97, 0, -7, 0.035, 0.012, 26);
    shape(room, ink, s * 2.15, 1.85, -19, 1.72, 3.8, 0.3);
    shape(room, wood, s * 1.45, 1.85, -19, 0.2, 3.8, 0.45);
  }
  // Bamboo shadows, recessed transoms and brass corner caps
  for (const s of [-1, 1]) {
    for (let k = -3; k <= 18; k += 3) {
      shape(room, 0x27152a, s * 2.8, 3.32, -k, 0.22, 0.38, 3);
      for (let u = 0; u < 8; u++)
        shape(
          room,
          gold,
          s * 2.68,
          3.32,
          -k + u * 0.36,
          0.05,
          0.26,
          0.051,
        ).rotation.x = u % 2 ? 0.65 : -0.65;
      for (const y of [0.33, 2.95])
        shape(room, gold, s * 2.83, y, -k, 0.26, 0.071, 0.26);
      if (k >= 3 && k <= 9 && s === 1) continue;
      for (let j = 0; j < 4; j++) {
        const z = -k + 0.5 * Math.sin(k + j);
        shape(
          room,
          0x4b3853,
          s * 2.961,
          1.78,
          z,
          0.018,
          2.98,
          0.032,
          cube,
          false,
        ).rotation.x = 0.25 * Math.sin(j + 2);
        for (let a = 0; a < 4; a++)
          shape(
            room,
            0x483451,
            s * 2.962,
            1.2 + j * 0.48,
            z + 0.19 * Math.cos(a),
            0.009,
            0.068,
            0.27,
            cube,
            false,
          ).rotation.x = a * 0.81;
      }
    }
  }
  // Entry portals with split indigo curtains, clear of the walking line.
  for (const d of [3, 10, 15]) {
    for (const s of [-1, 1]) {
      shape(room, ink, s * 2.07, 1.83, -d, 0.29, 3.66, 0.29);
      shape(room, wood, s * 2.53, 0.52, -d, 0.88, 1, 0.2);
      shape(room, gold, s * 2.07, 0.28, -d, 0.31, 0.08, 0.31);
      shape(room, 0x283052, s * 1.76, 2.69, -d, 0.52, 1.52, 0.03);
      oval(room, gold, s * 1.76, 2.33, -d, 0.13, 0.13, 0.035);
    }
    shape(room, wood, 0, 3.43, -d, 6, 0.37, 0.46);
    shape(room, gold, 0, 3.25, -d, 4.2, 0.035, 0.48);
  }
  const guard = group(scene, 2.858, 0, -9);
  oval(guard, ink, 0, 1.5, 0, 0.02, 0.71, 0.38, false);
  oval(guard, ink, 0, 2.31, 0, 0.021, 0.35, 0.34, false);
  shape(
    guard,
    ink,
    0,
    2.68,
    0,
    1,
    1,
    1,
    new T.ConeGeometry(0.63, 0.37, 12),
    false,
  ).scale.x = 0.045;
  shape(guard, ink, 0, 1.56, 0.56, 0.02, 3.11, 0.05, cube, false).rotation.x =
    0.18;
  for (const s of [-1, 1])
    oval(guard, ink, 0, 0.55, s * 0.2, 0.02, 0.71, 0.14, false);
  bake(guard);
  const blade = group(scene, 0, 3.55, -13);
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
  const wheel = group(scene, 0, 3.05, -12.75);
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
  const shard = group(scene, 0, 0.07, -13);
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

  shape(room, ink, 0, 0, -13, 6, 0.02, 0.29);
  for (const s of [-1, 1])
    shape(room, red, 0, 0.006, -13 + s * 0.23, 6, 0.018, 0.088);
  for (const s of [-1, 1]) {
    shape(room, wood, s * 3.85, 1.83, -18.81, 2, 3.72, 0.23);
    shape(room, ink, s * 2.41, 4.41, -17, 5.76, 0.29, 6.18).rotation.z =
      -s * 0.28;
    shape(room, red, s * 2.8, 1.9, -19.31, 0.29, 3.8, 0.31);
  }
  shape(room, wood, 0, 3.61, -19.32, 9.72, 0.36, 0.3);
  shape(room, wood, 0, 4, -18.9, 4.7, 1.11, 0.22);
  const doors = [-1, 1].map((s) => {
    const door = group(scene, s * 0.68, 0, -19);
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
  const pad = shape(
    scene,
    gold,
    1.85,
    0.05,
    -17.45,
    1,
    1,
    1,
    new T.CylinderGeometry(0.54, 0.56, 0.117, 8),
    false,
  );
  for (let k = 0; k < 5; k++) {
    const angle = (k * 2 * Math.PI) / 5;
    oval(
      room,
      red,
      1.85 + 0.17 * Math.sin(angle),
      0.117,
      -17.45 + 0.17 * Math.cos(angle),
      0.135,
      0.01,
      0.135,
    );
  }
  const seal = shape(
    scene,
    0xffdd89,
    1.85,
    0.125,
    -17.45,
    1,
    1,
    1,
    new T.TorusGeometry(0.45, 0.018, 6, 24),
    false,
  );
  seal.rotation.x = Math.PI / 2;
  // Bridge, banks and layered mountain silhouettes
  for (let i = 0; i < 19; i++) {
    shape(room, 0x833240, 0, -0.08, -20 - i, 3.6, 0.15, 0.976);
    for (const s of [-1, 1])
      if (i % 2 === 0) {
        shape(room, red, s * 1.72, 0.42, -20 - i, 0.15, 1, 0.15);
        oval(room, gold, s * 1.72, 1, -20 - i, 0.11, 0.16, 0.11);
      }
  }
  for (const s of [-1, 1])
    for (const y of [0.35, 0.77])
      shape(room, red, s * 1.72, y, -29, 0.11, 0.125, 19);
  shape(room, 0x213456, 0, -1, -39, 120, 0.1, 70);
  for (let i = 0; i < 19; i++)
    shape(
      room,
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
  oval(scene, 0xffdfa3, 0, 10, -60, 5, 5, 2, false).material.fog = false;
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = s * (5.64 + (i % 2) * 1.8),
        z = -23 - i * 4;
      shape(room, ink, x, 1, z, 0.48, 6, 0.47).rotation.z = s * 0.31;
      for (let j = 0; j < 6; j++)
        oval(
          room,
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
    shape(room, wood, x, -0.86, z, 0.72, 0.19, 0.72);
    shape(
      room,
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
        room,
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
      room,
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
  return {
    cage,
    guard,
    blade,
    doors,
    pad,
    wheel,
    shard,
    glow,
    patrolLight,
    seal,
  };
}
