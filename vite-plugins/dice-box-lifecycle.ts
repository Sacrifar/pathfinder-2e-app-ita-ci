import type { Plugin } from 'vite'

// DiceBox 1.1.4 keeps the worker and Babylon engine private and has no destroy API.
// Adapt the installed ESM modules in memory in both dev and production. Fail
// explicitly on a changed upstream implementation rather than patching it halfway.
export function diceBoxLifecycle() {
  const box = 'dice-box.es.js'
  const world = 'world.onscreen.js'
  const pending = new Set([box, world])
  return {
    name: 'dice-box-lifecycle',
    enforce: 'pre',
    buildStart() {
      pending.add(box)
      pending.add(world)
    },
    shouldTransformCachedModule({ id }) {
      if (id.includes('/@3d-dice/dice-box/dist/')) return true
    },
    // Output hooks run only when bundling, never on a dev server or in Vitest.
    generateBundle(this: void) {
      if (pending.size) throw new Error(`DiceBox changed: missing lifecycle transforms for ${[...pending].join(', ')}`)
    },
    transform(this: void, code, id) {
      const file = id.replace(/\\/g, '/').split('?')[0]
      if (!file.includes('/@3d-dice/dice-box/dist/')) return
      function replace(needle: string, value: string) {
        if (!code.includes(needle) || code.indexOf(needle) !== code.lastIndexOf(needle)) {
          throw new Error(`DiceBox changed: check ${file} for ${needle}`)
        }
        code = code.replace(needle, value)
      }

      function requireBindings(...bindings: string[]) {
        for (const binding of bindings) {
          if (!code.includes(binding)) throw new Error(`DiceBox changed: check ${file} for ${binding}`)
        }
      }

      if (file.endsWith('/' + box)) {
        requireBindings('W(this, p).postMessage(', 'W(this, u).connect(')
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
        pending.delete(box)
      } else if (file.endsWith('/' + world)) {
        requireBindings('C(this, oe).runRenderLoop(', 'C(this, ne).postMessage(')
        // Leave room beyond the physics walls for the projected vertices of a
        // resting die. Do not resize the canvas or change the physics or faces.
        replace('t.fov = 0.25,', 't.fov = 0.275,')
        // A delayed throw can run after close, even if the die was still
        // loading when dispose ran and its timer had not been registered yet.
        replace('Nt(this, ot, Kt).call(this, t);', 'if (!this.disposed) Nt(this, ot, Kt).call(this, t);')
        // Removing the listener cannot cancel a resize already queued for the next frame.
        replace('const t = C(this, fe).width = e.width,', 'if (this.disposed) return; const t = C(this, fe).width = e.width,')
        replace('  connect(e) {', `  dispose() {
            this.disposed = true;
            const engine = C(this, oe);
            const gl = engine._gl;
            C(this, ne)?.close();
            engine.dispose();
            gl?.getExtension("WEBGL_lose_context")?.loseContext();
          }
          connect(e) {`)
        pending.delete(world)
      } else return
      return { code, map: null }
    },
  } satisfies Plugin
}
