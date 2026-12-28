import * as T from "three";
import { doll, house } from "./art";
import { bell, hit } from "./audio";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export function show(heartbeat: () => void, finish: (ok: boolean) => void) {
  const canvas = document.querySelector("canvas")!;
  const sub = document.querySelector("#sub")!,
    end = document.querySelector("#end")!;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.06, 95);
  scene.background = new T.Color(0x554366);
  scene.fog = new T.Fog(0x694866, 11, 62);
  const light = new T.DirectionalLight(0xffddbb, 2.25);
  light.position.set(3, 6, 4);
  const rim = new T.DirectionalLight(0x98bfff, 2.2);
  rim.position.set(-3, 3, -5);
  const lamp = new T.PointLight(0xff7833, 11, 6);
  scene.add(light, rim, lamp, new T.HemisphereLight(0xffeeea, 0xffb8ac, 1.43));
  const { cage, guard, blade, doors, pad } = house(scene);
  const actors = [doll(scene), doll(scene, true)];
  actors[0].root.position.set(-0.94, 0, 1);
  actors[1].root.position.set(0.88, 0, -0.23);
  actors[0].root.rotation.y = 2.12;
  actors[1].root.rotation.y = -0.96;
  const petals = new Float32Array(180 * 3);
  const geo = new T.BufferGeometry();
  const attr = new T.BufferAttribute(petals, 3);
  geo.setAttribute("position", attr);
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({ color: 0xffb4b4, size: 0.096 }),
  );
  flakes.frustumCulled = false;
  scene.add(flakes);
  let width = 0,
    height = 0,
    t = 0,
    prev = 0,
    frame = 0,
    finished = false;
  const strides = [0, 0];
  let committedToCrossing = false,
    pressedAt = Infinity;
  function move(
    i: number,
    x: number,
    d: number,
    v: number,
    dt: number,
    face: number,
    duck = 0,
    reach = 0,
  ) {
    const actor = actors[i],
      p = actor.root.position;
    const dx = x - p.x,
      dz = -d - p.z,
      dist = Math.hypot(dx, dz);
    const run = dist > 0.001;
    const len = Math.min(v * dt, dist);
    if (run) {
      p.x += (len * dx) / dist;
      p.z += (len * dz) / dist;
      const before = strides[i];
      strides[i] += len * 5.3;
      if (Math.floor(before / Math.PI) !== Math.floor(strides[i] / Math.PI))
        hit(i ? 370 : 219, 0.124, 0.045);
    }
    const yaw = actor.root.rotation.y;
    const turn = (run ? Math.atan2(dx, dz) : face) - yaw;
    actor.root.rotation.y +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 11);
    actor.pose(strides[i], run, duck, t, reach);
  }
  const pi = Math.PI;
  function advance(dt: number) {
    t += dt;
    cage.position.y = ease((t - 1.5) / 0.86) * 3.9;
    cage.visible = t < 2.4;
    guard.position.z = -10 + ease((t - 5.3) / 4) * 7;
    guard.visible = t > 5.3 && t < 9.5;
    blade.rotation.z = 1.01 * Math.cos((t - 14.35) * 1.92);
    const crouch = ease((t - 6.4) * 3) - ease((t - 9) * 3);
    // The plate requires the princess to reach it. Hold while the latch slides.
    const princess = actors[1].root.position;
    if (
      Math.hypot(princess.x - pad.position.x, princess.z - pad.position.z) <
      0.06
    )
      pressedAt = Math.min(t, pressedAt);
    const press = ease((t - pressedAt) * 4);
    pad.position.y = 0.053 - press * 0.067;
    doors.forEach(
      (door, i) =>
        (door.position.x =
          (i ? 1 : -1) * (0.68 + ease((t - pressedAt - 0.45) / 1.4) * 1.37)),
    );
    if (t > 13.6 && blade.rotation.z > 0.31) committedToCrossing = true;
    if (t < 2.52) {
      move(0, -0.56, -0.94, 0.86, dt, 2.24, 0, ease(t - 1) - ease(t - 2));
      move(1, 0.88, 0.23, 0, dt, -0.96);
    } else if (t < 9.4) {
      move(0, -0.87, 6.62, 2.18, dt, 1.45, crouch);
      if (t > 3.45) move(1, -0.04, 5.38, 1.85, dt, 2.22, crouch);
      else move(1, 0.88, 0.23, 0, dt, -0.96);
    } else if (!committedToCrossing) {
      move(0, -0.62, 12.14, 2.12, dt, pi, 0, ease((t - 12) * 4));
      move(1, 0.47, 11.21, 1.91, dt, pi);
    } else if (t < 18.6) {
      move(
        0,
        -0.45,
        18.15,
        2.32,
        dt,
        pi,
        0,
        ease((t - 16.55) * 4) - ease((t - 17.9) * 3),
      );
      move(1, 0.47, 16.38, 2.32, dt, pi);
    } else if (t < 22.16 || doors[1].position.x < 2) {
      move(0, -0.45, 18.15, 0, dt, 1.18);
      move(1, 1.85, 17.45, 1.16, dt, -1.9);
    } else {
      const bow = ease((t - 27.39) * 2.5) - ease((t - 28.28) * 2.2);
      move(0, -0.7, 29, 2.34, dt, 1.52, bow * 0.53);
      if (t < 23) move(1, 0.52, 18.52, 2.34, dt, pi);
      else move(1, 0.7, 29, 2.65, dt, -1.52, bow * 0.31);
    }
  }
  const cues: [number, () => void][] = [
    [0.1, bell],
    [1.5, () => hit(490, 1.15, 0.36, 0, true, 120)],
    [2.31, () => hit(112, 0.4, 0.26)],
    ...[5.8, 6.6, 7.4, 8.2, 9].map((s): [number, () => void] => [
      s,
      () => {
        hit(103, 0.48, 0.24);
        hit(1130, 0.12, 0.13, 0.05, true);
      },
    ]),
    ...[10.26, 11.9, 13.53, 15.17].map((s): [number, () => void] => [
      s,
      () => hit(3400, 0.64, 0.43, 0, true, 250),
    ]),
    [17, () => hit(151, 0.26, 0.25)],
    [17.45, () => hit(151, 0.26, 0.25)],
    [20.14, bell],
    [20.58, () => hit(328, 2.6, 0.6, 0, true, 83)],
    [21.94, () => hit(97, 0.56, 0.26)],
    [23, () => hit(650, 7, 0.095, 0, true, 1800)],
    [27.8, bell],
  ];
  let cue = 0;
  function render(now: number) {
    try {
      heartbeat();
      if (!document.hidden) {
        let delta = prev ? Math.min((now - prev) / 1000, 0.22) : 0.001;
        while (delta > 0) {
          const step = Math.min(delta, 1 / 60);
          advance(step);
          delta -= step;
        }
        while (cue < cues.length && t >= cues[cue][0]) cues[cue++][1]();
        if (t >= 31) {
          finish(actors.every(({ root }) => root.position.z <= -28.9));
          return;
        }
        if (width !== innerWidth || height !== innerHeight) {
          width = innerWidth;
          height = innerHeight;
          renderer.setPixelRatio(
            Math.min(
              devicePixelRatio,
              1.65,
              Math.sqrt(1750000 / (width * height)),
            ),
          );
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
        }
        const a = actors[0].root.position,
          b = actors[1].root.position,
          z = (a.z + b.z) / 2;
        lamp.position.set(1, 2.45, z + 0.87);
        const narrow = clamp((1.2 - camera.aspect) * 1.3);
        function shot(
          x: number,
          y: number,
          cz: number,
          tx: number,
          ty: number,
          tz: number,
          fov = 47,
        ) {
          camera.position.set(x, y, cz);
          camera.lookAt(tx, ty, tz);
          camera.fov = Math.min(
            108,
            fov + narrow * 37 + Math.max(0, 0.46 - camera.aspect) * 72,
          );
          camera.updateProjectionMatrix();
        }
        if (t < 2.59)
          shot(0.24 + t * 0.16, 1.44, 4.34 - t * 0.27, 0.08, 0.99, 0.04);
        else if (t < 6.42)
          shot(
            -0.15,
            1.94,
            z + 4.08,
            -0.32 + 0.54 * (1 - ease((t - 3.45) / 2)),
            1,
            z - 1.32,
          );
        else if (t < 9.4) shot(-1.17, 1.33, -10.45, 0.63, 1.27, -6.27, 59);
        else if (t < 12.26) shot(0.1, 2.15, z + 3.96, 0, 1.28, z - 1.5);
        else if (t < 15.69)
          shot(-2.49, 1.79, -8.78 - (t - 12) * 0.37, 0.13, 1.29, -12.54, 60);
        else if (t < 18.61) shot(-0.8, 1.64, -13.81, 0.2, 1.06, -18, 52);
        else if (t < 22.45) shot(1.24, 2.54, -13.97, 0.62, 1, -17.84, 53);
        else if (t < 24.6) shot(0.07, 1.47, z + 3.44, 0, 1.44, z - 2);
        else if (t < 27.14) shot(0.08, 1.22, z - 3.94, 0, 0.94, z, 42);
        else
          shot(
            0.19 * (t - 27),
            0.87 + (t - 27) * 0.13,
            -24 - (t - 27) * 0.28,
            0,
            1.69,
            -30,
            50,
          );
        for (let i = 0; i < 180; i++) {
          petals[i * 3] = Math.sin(i * 87) * 7 + Math.sin(i + t);
          petals[i * 3 + 1] = (i * 3.242 + 60 - t * 0.87) % 6;
          petals[i * 3 + 2] = -20 - ((i * 7.57) % 19);
        }
        attr.needsUpdate = true;
        const line =
          t < 2.43
            ? "忍「姫、お迎えに。」"
            : t < 5.3
              ? "姫「足音を立てぬように。」"
              : t < 6.6
                ? ""
                : t < 9
                  ? "コツ……　コツ……"
                  : t < 11.8
                    ? ""
                    : t < 13.74
                      ? "忍「次の一振りで！」"
                      : t < 16.9
                        ? ""
                        : t < 18.7
                          ? "忍「……開かぬ。」"
                          : t < 20.57
                            ? "姫「押すのは、こちら。」"
                            : t < 23
                              ? ""
                              : t < 25.42
                                ? "忍「かたじけない。」"
                                : t < 27.8
                                  ? "姫「お互いさまです。」"
                                  : "";
        if (line !== sub.textContent) sub.textContent = line;
        if (t >= 27.8 && !end.textContent) end.textContent = "無事脱出　❀";
        renderer.render(scene, camera);
      }
      prev = now;
      frame = requestAnimationFrame(render);
    } catch (err) {
      console.error(err);
      finish(false);
    }
  }
  function lost() {
    finish(false);
  }
  canvas.addEventListener("webglcontextlost", lost);
  frame = requestAnimationFrame(render);
  return () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    canvas.removeEventListener("webglcontextlost", lost);
    scene.traverse((a) => {
      if (a instanceof T.Mesh || a instanceof T.Points) {
        a.geometry.dispose();
        a.material.dispose();
      }
    });
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
