import * as T from "three";
import { doll, house } from "./art";
import lines from "./lines.json";
import { bell, hit, soundtrack } from "./audio";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export function show(
  heartbeat: () => void,
  finish: (ok: boolean) => void,
  closeup: boolean,
) {
  const canvas = document.querySelector("canvas")!;
  const sub = document.querySelector("#sub")!,
    end = document.querySelector("#end")!;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.06, 95);
  scene.background = new T.Color(0x202041);
  scene.fog = new T.Fog(0x49365c, 9, 64);
  const light = new T.DirectionalLight(0xffddbb, 2.25);
  light.position.set(3, 6, 4);
  const rim = new T.DirectionalLight(0x98bfff, 2.2);
  rim.position.set(-3, 3, -5);
  const lamp = new T.PointLight(0xff7833, 11, 6);
  scene.add(light, rim, lamp, new T.HemisphereLight(0xffeeea, 0xcf8695, 1.03));
  const {
    cage,
    guard,
    blade,
    doors,
    pad,
    wheel,
    patrolLight,
    glow,
    seal,
    shard,
  } = house(scene);
  const actors = [doll(scene), doll(scene, true)];
  actors[0].root.position.set(-0.94, 0, 1);
  actors[1].root.position.set(0.88, 0, -0.23);
  actors[0].root.rotation.y = 2.12;
  actors[1].root.rotation.y = -0.96;
  const petals = new Float32Array(180 * 3);
  const geo = new T.BufferGeometry();
  const attr = new T.BufferAttribute(petals, 3);
  geo.setAttribute("position", attr);
  const petal = document.createElement("canvas");
  petal.width = petal.height = 32;
  const brush = petal.getContext("2d")!;
  brush.fillStyle = "#fff";
  brush.beginPath();
  brush.moveTo(3, 29);
  brush.bezierCurveTo(3, 8, 13, 4, 26, 3);
  brush.lineTo(22, 10);
  brush.lineTo(30, 7);
  brush.quadraticCurveTo(31, 23, 3, 29);
  brush.fill();
  const mask = new T.CanvasTexture(petal);
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xffb4b4,
      size: 0.133,
      map: mask,
      alphaTest: 0.45,
    }),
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
    const run = dist > 0.001 && v > 0;
    const len = Math.min(v * dt, dist);
    if (run) {
      p.x += (len * dx) / dist;
      p.z += (len * dz) / dist;
      const before = strides[i];
      strides[i] += len * 5.3;
      if (Math.floor(before / Math.PI) !== Math.floor(strides[i] / Math.PI))
        hit(i ? 370 : 219, 0.134, 0.088, 0, true);
    }
    const yaw = actor.root.rotation.y;
    const turn = (run ? Math.atan2(dx, dz) : face) - yaw;
    actor.root.rotation.y +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 11);
    actor.pose(strides[i], run, duck, t, reach);
  }
  const pi = Math.PI;
  const reel = soundtrack();
  function advance(dt: number) {
    t += dt;
    cage.position.y = ease((t - 2.48) / 1.43) * 3.92;
    cage.visible = t < 4;
    // The sentinel stops, doubles back, then leaves the shoji.
    guard.position.z =
      -9.4 + ease((t - 9.12) / 3.36) * 5.64 - ease((t - 14.53) / 3.18) * 6.83;
    guard.visible = t > 8.7 && t < 17.6;
    guard.position.y = 0.038 * Math.sin(10 * t);
    patrolLight.position.set(2.27, 1.35, guard.position.z);
    patrolLight.intensity = guard.visible ? 7 + Math.sin(17 * t) : 0;
    const swing = ((t - 26.74) * Math.PI) / 1.84;
    blade.rotation.z = 1.01 * Math.cos(swing) * ease((t - 17.3) / 1.38);
    wheel.rotation.z = swing * 0.71;
    const phase = (t - 18.46) % 1.84;
    shard.visible = t > 18.45 && phase < 0.24 && t < 29;
    shard.scale.setScalar(0.24 + phase * 4);
    glow.position.set(0, 0.52, -12.76);
    glow.intensity = shard.visible ? 13 * (1 - phase / 0.24) : 0;
    const duck =
      ease((t - 9.56) * 3) -
      ease((t - 12.83) * 4) * 0.5 +
      ease((t - 14.18) * 5) * 0.5 -
      ease((t - 16.94) * 3);
    const princess = actors[1].root.position;
    if (
      Math.hypot(princess.x - pad.position.x, princess.z - pad.position.z) <
      0.06
    )
      pressedAt = Math.min(t, pressedAt);
    const press = ease((t - pressedAt) * 4);
    pad.position.y = 0.053 - press * 0.067;
    seal.visible = t > 30 && press === 0;
    seal.scale.setScalar(1 + 0.16 * Math.sin(t * 5));
    doors.forEach(
      (door, i) =>
        (door.position.x =
          (i ? 1 : -1) * (0.68 + ease((t - pressedAt - 0.45) / 2.34) * 1.37)),
    );
    if (t > 25.8 && blade.rotation.z > 0.32) committedToCrossing = true;
    if (t < 6.14) {
      move(0, -0.56, -0.94, 0.86, dt, 2.24, 0, ease(t - 1.4) - ease(t - 3.3));
      move(1, 0.88, 0.23, 0, dt, -0.96, 0.36 * (1 - ease(t - 3)));
    } else if (t < 17.38) {
      move(0, -0.87, 6.62, 2.18, dt, 1.45, duck);
      if (t > 6.96)
        move(1, -0.04, 5.38, 1.85, dt, 2.22, duck, t > 14 && t < 15 ? 0.68 : 0);
      else move(1, 0.88, 0.23, 0, dt, -0.96);
    } else if (!committedToCrossing) {
      move(
        0,
        -0.62,
        12.14,
        1.88,
        dt,
        t > 21 && t < 24.7 ? 0.97 : pi,
        0,
        ease(t - 21) - ease(t - 24.5),
      );
      move(1, 0.47, 11.21, 1.91, dt, pi, 0, ease((t - 25) * 3));
    } else if (t < 32.86) {
      move(
        0,
        -0.45,
        18.15,
        2.32,
        dt,
        pi,
        0,
        ease((t - 29) * 4) -
          ease((t - 29.6) * 5) +
          ease((t - 29.9) * 6) -
          ease((t - 30.4) * 4),
      );
      move(1, 0.47, 16.38, 2.32, dt, pi);
    } else if (t < 38.84 || doors[1].position.x < 2) {
      move(0, -0.45, 18.15, 0, dt, t < 37 ? 1.18 : pi);
      move(1, 1.85, 17.45, t < 34.34 ? 0 : 1.16, dt, t < 37 ? -1.9 : pi);
    } else {
      const bow = ease((t - 48.1) * 2.5) - ease((t - 49.35) * 2.2);
      move(0, -0.7, 29, 2.34, dt, 1.52, bow * 0.53);
      if (t < 39.68) move(1, 0.52, 18.52, 2.34, dt, pi);
      else move(1, 0.7, 29, 2.65, dt, -1.52, bow * 0.31);
    }
  }
  const cues: [number, () => void][] = [
    [2.45, bell],
    [35.85, bell],
    [51, bell],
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
        reel.sync(t);
        if (t >= 56) {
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
        const lineIndex =
          lines.filter(([start]) => t >= Number(start)).length - 1;
        const [start, who, words] = lines[lineIndex] ?? [0, -1, ""];
        const speaking =
          t - Number(start) <
          [
            2.69, 3.02, 3.93, 1, 1.16, 2.82, 1.08, 2.42, 2.96, 2.95, 2.58, 1.16,
            1.65,
          ][lineIndex];
        actors.forEach((actor, i) => actor.react(t, speaking && i === who));
        const night = ease((t - 37) / 3);
        light.intensity = 1.42 + 0.25 * Math.sin(t * 2) + night * 0.52;
        rim.intensity = 2.05 + night * 1.72;
        lamp.intensity = (8 + Math.sin(t * 4.21)) * (1 - 0.56 * night);
        if (t < 3.8)
          shot(0.24 + t * 0.13, 1.44, 4.39 - t * 0.21, 0.08, 0.99, 0.04);
        else if (t < 6.15)
          shot(-0.12, 1.28, 1.96 - (t - 3.8) * 0.13, 0.86, 1.19, -0.23, 39);
        else if (t < 10.1)
          shot(
            -0.15,
            1.94,
            z + 4.08,
            -0.32 + 0.54 * (1 - ease((t - 6.96) / 2)),
            1,
            z - 1.32,
          );
        else if (t < 12.87) shot(-1.17, 1.33, -10.45, 0.63, 1.27, -6.27, 59);
        else if (t < 15.12) shot(0.27, 1.07, -9.2, -0.44, 1.05, -6, 49);
        else if (t < 17.38)
          shot(
            1.02,
            1.62,
            guard.position.z - 0.29,
            2.85,
            1.59,
            guard.position.z,
            78,
          );
        else if (t < 20.6) shot(0.1, 2.15, z + 3.96, 0, 1.28, z - 1.5);
        else if (t < 21.55) shot(0.06, 1.99, -10.92, 0, 3.03, -12.84, 37);
        else if (t < 24.36) shot(2.21, 1.47, -12.55, -0.13, 1.15, -11.57, 56);
        else if (t < 26.03 && closeup)
          shot(1.1, 1.31, -12.66, 0.47, 1.16, -11.21, 41);
        else if (t < 28.35)
          shot(-1.26, 1.69, -8.73 - (t - 24) * 0.2, 0.06, 1.28, -12.62, 58);
        else if (t < 32.78)
          shot(-0.8, 1.52, -13.81 - (t - 28.35) * 0.22, 0.2, 1.06, -18, 52);
        else if (t < 34.47) shot(-1.42, 1.26, -17.48, 0.44, 1.17, -16.38, 40);
        else if (t < 36.32) shot(1.04, 0.64, -16.04, 1.85, 0.26, -17.45, 51);
        else if (t < 38.87)
          shot(
            1.24 - ease((t - 36.32) / 2.55),
            2.25,
            -13.97,
            0.52,
            1,
            -17.84,
            53,
          );
        else if (t < 41.1) shot(0.07, 1.47, z + 3.44, 0, 1.44, z - 2);
        else if (t < 44.32) shot(0.08, 1.22, z - 3.94, 0, 0.94, z, 42);
        else if (t < 47.25) shot(-0.58, 1.22, -30.84, 0.67, 1.15, -29, 39);
        else if (t < 50.96) shot(0.22, 1.18, -25.34, 0, 1.16, -29, 44);
        else
          shot(
            0.32 * (t - 51),
            1.1 + (t - 51) * 0.61,
            -25 + (t - 51) * 0.86,
            0,
            1.75,
            -30,
            50,
          );
        if (shard.visible) camera.position.y += 0.046 * Math.sin(t * 94);
        for (let i = 0; i < 180; i++) {
          petals[i * 3] = Math.sin(i * 87) * 7 + Math.sin(i + t);
          petals[i * 3 + 1] = (i * 3.242 + 60 - t * 0.87) % 6;
          petals[i * 3 + 2] = -20 - ((i * 7.57) % 19);
        }
        attr.needsUpdate = true;
        const line = speaking
          ? (who === 0 ? "忍" : "姫") + "「" + words + "」"
          : "";
        if (line !== sub.textContent) sub.textContent = line;
        if (t >= 51 && !end.textContent)
          end.innerHTML = "<span>月下の二人<small>無事脱出</small></span>";
        canvas.style.opacity = String(1 - ease((t - 53.64) / 2.25));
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
    reel.stop();
    cancelAnimationFrame(frame);
    canvas.removeEventListener("webglcontextlost", lost);
    scene.traverse((a) => {
      if (a instanceof T.Mesh || a instanceof T.Points) {
        a.geometry.dispose();
        a.material.dispose();
      }
    });
    mask.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
