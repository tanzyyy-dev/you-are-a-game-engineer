import * as T from "three";
import { doll, house } from "./art";
import { World, nodes, links, labels, type Outcome, type Point } from "./world";
import { bell, hit, soundtrack } from "./audio";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export function show(
  heartbeat: () => void,
  finish: (ok: Outcome | "error") => void,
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
  const w = new World();
  const stage = house(scene),
    actors = [doll(scene), doll(scene, true)];
  const sound = soundtrack();
  const hud = document.createElement("div");
  hud.id = "mission";
  hud.innerHTML = "<b></b><div></div>";
  const chart = document.createElement("canvas");
  chart.width = 172;
  chart.height = 162;
  hud.append(chart);
  canvas.after(hud);
  const pen = chart.getContext("2d")!;
  const h = w.hero,
    p = w.lady,
    g = w.guard;
  const facing = [h.yaw, p.yaw];
  const steps = [0, 0, 0];
  let previous = "",
    age = 0,
    outro = 0,
    elapsed = 0,
    acc = 0,
    prev = 0,
    frame = 0,
    width = 0,
    height = 0,
    spark = 0;
  function map() {
    const x = (n: number) => 86 + n * 10,
      y = (d: number) => 153 - d * 9;
    pen.clearRect(0, 0, 172, 162);
    pen.lineCap = "round";
    pen.lineWidth = 8;
    for (const [a, b] of links) {
      pen.strokeStyle =
        w.visited.has(a) && w.visited.has(b) ? "#f3d692" : "#756975";
      pen.beginPath();
      pen.moveTo(x(nodes[a].x), y(nodes[a].d));
      pen.lineTo(x(nodes[b].x), y(nodes[b].d));
      pen.stroke();
    }
    for (const n of w.blocked) {
      pen.fillStyle = "#f64128";
      pen.fillRect(x(nodes[n].x) - 11, y(9), 22, 6);
    }
    for (const a of [p, h]) {
      pen.fillStyle = a === h ? "#53e9ff" : "#ff846f";
      pen.beginPath();
      pen.arc(x(a.x), y(a.d), 7, 0, 7);
      pen.fill();
    }
  }
  function signals() {
    for (const ev of w.events.splice(0)) {
      switch (ev) {
        case "rescue":
          sound.play("v0", 0.88);
          break;
        case "release":
          sound.play("door", 0.21);
          break;
        case "inspect":
        case "retreat":
        case "unlock":
        case "armed":
          sound.play("gears", 0.77);
          break;
        case "call":
          bell();
          sound.play("door", 0.56);
          break;
        case "sweep":
          spark = 0.2;
          sound.play("steel", 0.42);
          break;
        case "alarm":
        case "fight":
          hit(120, 0.5, 0.26);
          break;
        case "dash":
          hit(710, 0.27, 0.42, 0, true);
          break;
      }
    }
    if (w.mode !== previous) {
      age = 0;
      previous = w.mode;
    }
    if (w.result && outro === 0) {
      if (w.result === "escape") {
        sound.play("thanks", 0.83);
        bell();
      } else hit(90, 1.7, 0.28);
    }
    const calm = w.mode === "hide";
    sound.sync(
      w.mode === "exit" ? "dawn" : h.d >= 16 ? "rush" : "search",
      w.result ? 0.16 : calm ? 0.035 : w.mode === "rescue" ? 0.16 : 0.43,
      h.d >= 33 || calm,
    );
    for (const [i, a] of [h, p, g].entries()) {
      if (a.stride - steps[i] > (i === 2 ? 1.42 : 0.74)) {
        steps[i] = a.stride;
        if (i !== 2 || Math.abs(h.d - 18) < 7)
          sound.play("steps", i === 2 ? 1.6 : i ? 0.33 : 0.49);
      }
    }
  }
  const petals = new T.BufferGeometry();
  const seeds = new Float32Array(450);
  for (let i = 0; i < 150; i++) {
    seeds[i * 3] = Math.sin(i * 47) * 5;
    seeds[i * 3 + 1] = i % 9;
    seeds[i * 3 + 2] = -34 - ((i * 17.38) % 16);
  }
  petals.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const flakes = new T.Points(
    petals,
    new T.PointsMaterial({ size: 0.063, color: 0xffc1c4 }),
  );
  flakes.frustumCulled = false;
  scene.add(flakes);
  function animate(dt: number) {
    const {
      cage,
      guard,
      sight,
      boots,
      blade,
      wheel,
      shard,
      glow,
      patrolLight,
      doors,
      grate,
      panel,
      spikes,
      lever,
    } = stage;
    cage.position.y = 3.8 * ease((w.cage - 0.53) * 2.13);
    grate.visible = !w.rules.gateOpen;
    panel.rotation.y = (-w.wall * Math.PI) / 2;
    spikes.position.y = w.spikes * 2.16;
    guard.position.set(g.x, 0, -g.d);
    guard.visible = h.d > 10 && h.d < 24;
    guard.rotation.y = g.yaw;
    guard.rotation.z = w.stunned > 0 ? 1.5 : 0;
    sight.visible = !w.alerted && w.stunned <= 0;
    boots.forEach(
      (leg, i) =>
        (leg.rotation.x = (i ? 1 : -1) * Math.sin(g.stride * 3.5) * 0.57),
    );
    patrolLight.position.set(g.x, 1.56, -g.d + 0.1);
    patrolLight.intensity = guard.visible ? 6 : 0;
    blade.rotation.z = w.angle;
    wheel.rotation.z = w.phase * 0.61;
    lever.rotation.x = w.stopped ? 1.46 : 0;
    doors.forEach(
      (a, i) => (a.position.x = (i ? 1 : -1) * (0.68 + w.door * 1.33)),
    );
    spark = Math.max(0, spark - dt);
    shard.visible = spark > 0;
    shard.scale.setScalar(1.24 - spark * 5);
    glow.position.set(0, 0.42, -27);
    glow.intensity = spark * 50;
    lamp.position.set(h.x + 0.9, 2.34, -h.d + 0.7);
    lamp.intensity = 6 + Math.sin(elapsed * 5);
    flakes.visible = h.d > 28;
    if (flakes.visible) {
      for (let i = 0; i < 150; i++)
        seeds[i * 3 + 1] = (i * 2.39 + 900 - elapsed * 0.83) % 9;
      petals.attributes.position.needsUpdate = true;
      flakes.position.x = Math.sin(elapsed);
    }
    actors.forEach((actor, i) => {
      const a = i ? p : h;
      const duck = w.mode === "hide" || (i && w.concealed) ? 0.76 : 0;
      const turn = a.yaw - facing[i];
      facing[i] +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 14);
      actor.root.rotation.y = facing[i];
      const vault = i
        ? 0
        : w.mode === "dash"
          ? clamp(1 - ((a.d - 27) / 1.48) ** 2)
          : w.mode === "retreat"
            ? clamp(1 - ((age - 0.26) / 0.26) ** 2)
            : 0;
      actor.root.position.set(a.x, 0.44 * vault, -a.d);
      const greet = w.result === "escape" && i && outro < 2.22;
      const reach =
        !i &&
        (w.mode === "unlock" ||
          w.mode === "brake" ||
          (w.mode === "rescue" && w.cage < 0.8) ||
          (w.mode === "scout" && age < 0.55));
      actor.pose(
        a.stride * 5.2,
        a.moving && !w.result,
        duck + (greet ? 0.46 : 0) + vault * 0.6,
        elapsed,
        reach ? 1 : 0,
      );
      actor.react(elapsed, !!greet);
    });
  }
  function compose() {
    const aspect = camera.aspect;
    // Cull the near wall of a bay if it intersects a character sightline.
    function shot(
      x: number,
      y: number,
      d: number,
      tx: number,
      ty: number,
      td: number,
      fov = 48,
    ) {
      camera.position.set(x, y, -d);
      camera.lookAt(tx, ty, -td);
      camera.fov = Math.min(104, fov + clamp((1.13 - aspect) * 1.37) * 35);
      camera.updateProjectionMatrix();
      for (const wall of stage.walls) {
        function obscures(a: Point) {
          const f = wall.side
            ? (wall.x - x) / (a.x - x)
            : (wall.d - d) / (a.d - d);
          const offset = wall.side
            ? d + f * (a.d - d) - wall.d
            : x + f * (a.x - x) - wall.x;
          return f >= -0.07 && f < 1 && Math.abs(offset) < 3.48;
        }
        wall.g.visible =
          !obscures(h) &&
          !obscures(p) &&
          !obscures({ x: tx, d: td }) &&
          (wall.side ? Math.abs(wall.x - x) : Math.abs(wall.d - d)) > 0.18;
        if (!wall.side && wall.x === 0 && wall.d === 9 && !wall.g.visible)
          stage.grate.visible = false;
      }
    }
    const middle = (h.d + p.d) / 2;
    if (w.result === "escape") {
      if (outro < 2.4) shot(0.05, 1.35, 44.36, 0, 1.05, 40.93, 45);
      else
        shot(0.12, 1.1 + outro * 0.31, 38 - (outro - 2) * 0.86, 0, 1.8, 42, 50);
    } else if (w.mode === "rescue")
      shot(0.32, 1.5, -3.8 + age * 0.19, 0.1, 1, 0.4);
    else if (w.mode === "scout" || w.mode === "retreat") {
      const retreat = w.mode === "retreat";
      shot(
        h.x + 1.21,
        retreat ? 3.6 : 2.58,
        2.05,
        h.x - 0.33,
        1,
        retreat ? 7.53 : 6.92,
        54,
      );
    } else if (w.mode === "inspect") shot(1.37, 2.6, 3.8, 0, 1.26, 8.13);
    else if (w.mode === "search")
      shot(h.x - 2.22, 3.26, 2.1, h.x - 0.45, 0.87, h.d + 0.46, 51);
    else if (w.mode === "unlock") shot(3.36, 2.49, 4.22, 6.26, 1.29, 8.01, 53);
    else if (w.mode === "hide")
      shot(0.16, 3.18, 9.65, g.x * 0.09, 1, 16.26, 55);
    else if (w.mode === "cross")
      shot(1.12, 3.22, middle - 4.82, 0, 1, middle + 1.42);
    else if (w.mode === "watch" || w.mode === "dash" || w.mode === "brake") {
      if (closeup && w.mode === "dash")
        shot(2.45, 1.41, 24.73, -0.3, 1.02, h.d, 61);
      else if (w.mode === "brake") shot(-1.4, 1.84, 27.58, 1.23, 1, 30.44, 55);
      else shot(1.18, 2.84, 20.31, 0, 1.18, 26.7, 53);
    } else if (w.mode === "call") shot(0.88, 3.16, 21.34, 0.56, 1.1, 28.14, 55);
    else if (w.mode === "exit")
      shot(-0.51, 2.07, middle - 4.16, 0.12, 1.24, middle + 1.33);
    else shot(h.x - 1.21, 2.92, h.d - 5.7, h.x + 0.16, 1, h.d + 0.41, 51);
  }
  function render(now: number) {
    try {
      heartbeat();
      const dt =
        prev && !document.hidden ? Math.min((now - prev) / 1000, 0.18) : 0;
      prev = now;
      if (!document.hidden) {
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
        elapsed += dt;
        age += dt;
        acc += dt;
        while (acc >= 1 / 60) {
          w.tick(1 / 60);
          acc -= 1 / 60;
        }
        signals();
        animate(dt);
        compose();
        hud.hidden = !!w.result;
        chart.hidden = w.node === "cover";
        if (!chart.hidden) map();
        const title = w.alerted
          ? "発見された"
          : w.stunned > 0
            ? labels.fight
            : labels[w.mode];
        if (hud.firstChild!.textContent !== title)
          hud.firstChild!.textContent = title;
        const escort = w.concealed
          ? "姫　待機"
          : w.mode === "rescue"
            ? "救出中"
            : "姫　同行";
        if (hud.children[1].textContent !== escort)
          hud.children[1].textContent = escort;
        if (w.result) {
          outro += dt;
          if (outro > 2.54 && !end.textContent)
            end.innerHTML =
              "<span>" +
              (w.result === "escape"
                ? "月下の二人<small>無事脱出</small>"
                : "任務失敗") +
              "</span>";
          canvas.style.opacity = String(1 - ease((outro - 5.54) / 1.33));
          if (outro > 6.92) {
            finish(w.result);
            return;
          }
        }
        const line =
          elapsed < 2.7
            ? "忍「姫。お迎えに上がりました。」"
            : w.result === "escape" && outro < 2.27
              ? "姫「はい。ありがとうございます。」"
              : "";
        if (sub.textContent !== line) sub.textContent = line;
        renderer.render(scene, camera);
      }
      frame = requestAnimationFrame(render);
    } catch (error) {
      console.error(error);
      finish("error");
    }
  }
  const lost = () => finish("error");
  canvas.addEventListener("webglcontextlost", lost);
  frame = requestAnimationFrame(render);
  return () => {
    sound.stop();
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
