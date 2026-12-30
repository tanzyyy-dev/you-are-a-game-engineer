// Loads the figures and sets that scripts/forge writes: a gzipped JSON header plus raw buffers.
import * as T from "three";

type Ref = [at: number, size: number, kind: string, n: number, unit: number];
type Head = {
  meshes: {
    name: string;
    at: Record<string, Ref>;
    index: Ref;
    lo: number[];
    hi: number[];
    [k: string]: unknown;
  }[];
  bones: [name: string, parent: number, at: [number, number, number]][];
  nodes: Record<string, unknown>;
};
const kinds = {
  f: Float32Array,
  B: Uint8Array,
  b: Int8Array,
  H: Uint16Array,
  h: Int16Array,
  I: Uint32Array,
} as const;

export async function unpack(url: string) {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
  const buf = await new Response(
    r.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0];
  const head = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buf, 4, n)),
  ) as Head;
  const view = ([at, size, kind]: Ref) =>
    new kinds[kind as keyof typeof kinds](buf, 4 + n + at, size);
  const geometries = head.meshes.map((m) => {
    const g = new T.BufferGeometry();
    for (const [k, ref] of Object.entries(m.at)) {
      if (k === "position") {
        // Quantised to the mesh's own box; unpacked once here.
        const q = view(ref);
        const p = new Float32Array((q.length / 4) * 3);
        for (let i = 0, j = 0; i < q.length; i += 4)
          for (let c = 0; c < 3; c++)
            p[j++] = m.lo[c] + (q[i + c] / 65535) * (m.hi[c] - m.lo[c]);
        g.setAttribute(k, new T.BufferAttribute(p, 3));
      } else g.setAttribute(k, new T.BufferAttribute(view(ref), ref[3], !!ref[4]));
    }
    g.setIndex(new T.BufferAttribute(view(m.index), 1));
    g.computeBoundingSphere();
    g.name = m.name;
    return g;
  });
  return { head, geometries };
}

const images = new T.ImageBitmapLoader();
images.setOptions({ imageOrientation: "none", premultiplyAlpha: "none" });
/** half: for screens too small to show the difference. */
export async function texture(url: string, colour = false, aniso = 4, half = false) {
  let picture: ImageBitmap | HTMLCanvasElement = await images.loadAsync(url);
  if (half) {
    const c = document.createElement("canvas");
    c.width = picture.width / 2;
    c.height = picture.height / 2;
    c.getContext("2d", { alpha: false })!.drawImage(picture, 0, 0, c.width, c.height);
    picture.close();
    picture = c;
  }
  const t = new T.Texture(picture);
  t.flipY = false;
  t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  // The graphics card makes its own copy. Ours is four times what the card needs for a light map, and
  // a browser is in no hurry to throw it away: a phone would rather close the page.
  const done = () => (picture instanceof ImageBitmap ? picture.close() : (picture.width = picture.height = 0));
  t.onUpdate = done;
  t.addEventListener("dispose", done); // it may never have been shown
  return t;
}

/** The end of a film. What is on the card has to have been deleted by now: a browser may keep a
 *  canvas nobody can see any more, and everything in it, for as long as it likes. */
export function quit(gl: T.WebGLRenderer) {
  gl.setSize(1, 1, false);
  gl.dispose();
  gl.forceContextLoss();
}
