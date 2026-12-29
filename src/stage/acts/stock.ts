// One of everything the film can show, for the rehearsal behind the loading screen. What a scene
// makes for itself is listed by the way it is drawn: two things drawn alike need only one entry.
import * as T from "three";
import { Bubble, Cord, Veil } from "../bits";
import { Arc } from "../fx";
import { skin } from "../puppet";
import { StageSet } from "../set";
import { Mist, Shaft, Sky, Water } from "../sky";
import type { Stage } from "../stage";
import { peephole } from "./cliff";
import { light, rings, steel, V } from "./kit";
import { Geyser, Ribbon, sigil } from "./magic";

export function everything(s: Stage) {
  const root = new T.Group(),
    box = new T.BoxGeometry(0.1, 0.1, 0.1),
    tinted = box.clone();
  tinted.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(72).fill(1), 3));
  const put = (m: T.Material, g = box) => {
    const x = new T.Mesh(g, m);
    x.castShadow = x.receiveShadow = !m.transparent;
    root.add(x);
  };

  // Things with nothing special about them.
  put(new T.MeshStandardMaterial());
  put(new T.MeshBasicMaterial({ side: T.BackSide }));
  put(new T.MeshBasicMaterial({ side: T.DoubleSide }));
  put(new T.MeshBasicMaterial({ ...light, side: T.FrontSide }));
  put(new T.MeshBasicMaterial({ ...light }));
  put(new T.MeshBasicMaterial({ ...light, vertexColors: true }), tinted);
  root.add(new T.InstancedMesh(box, new T.MeshBasicMaterial({ ...light }), 1));
  root.add(new Cord(4, 0.02, new T.MeshStandardMaterial({ vertexColors: true })).mesh);

  // Everything loose, the cold steel among it, and grass.
  root.add(s.props.samples(), s.props.field("susuki", 1).root);
  const odachi = s.props.make("odachi");
  for (const c of odachi.children as T.Mesh[]) {
    const m = c.material as T.MeshStandardMaterial;
    if (m.name === "gold") c.material = steel(m);
  }
  root.add(odachi);

  // Rooms, weather and water.
  const { noise } = s.fx,
    moon: [number, number, number] = [0.3, 0.5, 0.6];
  const scraps = StageSet.swatches(s.glow);
  scraps.reflect(s.blank.texture);
  root.add(
    scraps.root,
    new Sky(noise, { moon }).mesh,
    new Water(noise, { y: 0, moon }).mesh,
    new Mist(noise, { y: 0, moon, layers: 1 }).root,
    new Shaft(noise, { corners: [[-1, 0, 0], [1, 1, 0]], dir: [0, -1, -1], length: 1, slices: 1 }).mesh,
  );

  // People: some have eyes that burn.
  const [body] = s.cast.ninja.p.meshes,
    m = body.material as T.MeshStandardMaterial,
    eyes = new T.SkinnedMesh(body.geometry, skin("glow", m.map!, m.normalMap!, m.roughnessMap!));
  (eyes.material as T.MeshStandardMaterial).envMap = s.blank.texture;
  eyes.bind(body.skeleton, new T.Matrix4());
  root.add(eyes);

  // Shadows: the renderer keeps one material for them all and rebuilds it to suit whoever comes next.
  const dot = new T.DataTexture(new Uint8Array(4), 1, 1);
  dot.needsUpdate = true;
  for (const side of [T.FrontSide, T.BackSide, T.DoubleSide])
    for (const map of [null, dot]) {
      const q = () => new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side, map }),
        stained = new T.InstancedMesh(box, q(), 1),
        who = new T.SkinnedMesh(body.geometry, q());
      stained.setColorAt(0, new T.Color());
      who.bind(body.skeleton, new T.Matrix4());
      root.add(new T.Mesh(box, q()), new T.InstancedMesh(box, q(), 1), stained, who);
    }

  // Tricks.
  root.add(new Bubble().mesh, new Arc(0xffffff).mesh, new Ribbon(s, 4).mesh, sigil(s, 0.1));
  root.add(new Veil(new T.WebGLRenderTarget(4, 4), 0, [0, 1], [0, 1], 2, 2).mesh);
  rings(s, 0.1);
  peephole(s, V(), 0.1);
  new Geyser(s, V(), 0.1);
  // Whatever this team has brought along. If it cannot even be looked at, better now than later.
  for (const g of s.gags)
    try {
      for (const o of g.stock?.(s) ?? []) root.add(o);
    } catch (why) {
      console.error(why);
    }
  s.each.clear();
  s.flames.add(V());
  s.fx.smoke.emit(V(), V());
  s.fx.sparks.emit(V(), V());
  s.fx.chips.emit(V(), V(), [0.1, 0.1, 0.1]);
  s.flames.update(0, 0);
  s.fx.update(0, s.eye.cam, 0, 1);
  for (const o of [...s.extras.children]) root.add(o);
  return root;
}
