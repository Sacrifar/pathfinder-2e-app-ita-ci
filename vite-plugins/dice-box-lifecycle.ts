import type { Plugin } from 'vite'

// DiceBox 1.1.4 keeps the worker and Babylon engine private and has no destroy API.
// Adapt the installed ESM modules in memory in both dev and production. Fail
// explicitly on a changed upstream implementation rather than patching it halfway.
export function diceBoxLifecycle(): Plugin {
  return {
    name: 'dice-box-lifecycle',
    enforce: 'pre',
    transform(code, id) {
      const file = id.replaceAll('\\', '/').split('?')[0]
      if (!file.includes('/@3d-dice/dice-box/dist/')) return
      function replace(needle: string, value: string) {
        if (!code.includes(needle) || code.indexOf(needle) !== code.lastIndexOf(needle)) {
          throw new Error(`DiceBox changed: check ${file} for ${needle}`)
        }
        code = code.replace(needle, value)
      }

      if (file.endsWith('/dice-box.es.js')) {
        // The capability check allocates a second context on a detached canvas.
        replace('return !!window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"));',
          `const probe = window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"));
           probe?.getExtension("WEBGL_lose_context")?.loseContext();
           return !!probe;`)
        replace('window.addEventListener("resize", b);',
          `this.onWindowResize = b;
           window.addEventListener("resize", b);`)
        replace('  resizeWorld() {', `  dispose() {
            window.removeEventListener("resize", this.onWindowResize);
            W(this, p)?.terminate();
            W(this, u)?.dispose?.();
          }
          resizeWorld() {`)
      } else if (file.endsWith('/world.onscreen.js')) {
        // Leave room beyond the physics walls for the projected vertices of a
        // resting die. Do not resize the canvas or change the physics or faces.
        replace('t.fov = 0.25,', 't.fov = 0.275,')
        replace('  connect(e) {', `  dispose() {
            const engine = C(this, oe);
            const gl = engine._gl;
            C(this, ne)?.close();
            engine.dispose();
            gl?.getExtension("WEBGL_lose_context")?.loseContext();
          }
          connect(e) {`)
      } else return
      return { code, map: null }
    },
  }
}
