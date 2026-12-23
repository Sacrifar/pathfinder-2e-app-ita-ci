import type { Plugin } from 'vite'

// Categories read only through src/data/pf2e-loader.ts (class-features are read raw by several utils: left untouched)
const SLIM_PATH = /\/src\/data\/pf2e\/(equipment|feats|spells|actions|ancestries|heritages|classes|backgrounds|conditions)\/.*\.json$/

/**
 * Drops fields of the Foundry JSON that no code reads (about -8% of the bundled game data).
 * Before reading a new field of these files in the loader, remove it from here.
 */
export function pf2eJsonSlim(): Plugin {
  return {
    name: 'pf2e-json-slim',
    enforce: 'pre',
    transform(code, id) {
      if (!SLIM_PATH.test(id.split('?')[0])) return null
      const item = JSON.parse(code)
      delete item.img
      delete item.folder
      if (item.system) {
        // Wands with a fixed spell (lotto I3, utils/namedWands.ts): only the spell name and rank stay (identical to scripts/generate-pf2e-data.mjs)
        const sp = item.system.category === 'wand' ? item.system.spell : undefined
        delete item.system.spell
        if (sp?.name) item.system.spell = { name: sp.name, rank: sp.system?.location?.heightenedLevel ?? sp.system?.level?.value ?? 1 }
        delete item.system.overlays
        if (item.system.description) delete item.system.description.gm
      }
      return { code: JSON.stringify(item), map: null }
    },
  }
}
