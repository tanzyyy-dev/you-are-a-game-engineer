/** Have the browser clear up after a film. All that was drawn hangs on a few small objects, and
 *  WebKit, which goes by the size of the objects, sees no hurry: the next film would then come on
 *  top of the last one, and a phone ends the page at some two gigabytes. Being asked for large
 *  blocks, however briefly, does make it look. Nothing is ever written to them, so they cost nothing. */
export async function sweep() {
  let asked = 0;
  try {
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 10));
      asked += new ArrayBuffer(16 * 2 ** 20).byteLength; // the sum keeps the build from leaving it out
    }
  } catch {
    // No block to be had: then the browser is clearing up already.
  }
  return asked;
}
