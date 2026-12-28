import fs from 'node:fs'
import type { Plugin } from 'vite'
import { assertNoKeyCollisions, creatureTextKeyOfNormalized, normalizeSummonText } from '../src/utils/creatureTextKey'

/**
 * Comprime al volo i file di traduzione delle creature quando li importa `src/utils/creatureTextLoaders.ts`:
 * - `<file>.it.json?compact` → `{ texts: { <impronta del testo inglese>: <italiano> } }` (niente `en`, `name`, `creatures`, né voci non tradotte);
 * - `<file>.it.json?names` → `{ <nome inglese di capacità>: <italiano> }` (i `names` del lotto, che servono subito all'avvio in italiano).
 * I file sorgente (`en` + `it`, per chi traduce, i test e gli script) non cambiano. Senza questo plugin (un config di test che non lo carica)
 * lo stesso import dà il file sorgente intero e il caricatore lo accetta (summonTexts.ts), solo più pesante.
 * Valgono i lotti dei testi (`entries: [{ name, creatures, en, it }]`) e delle descrizioni (`entries: [{ id, name, en, it }]`).
 */
const PREFIX = '\0creature-texts:'
const SPLIT = /^(.*\.it\.json)\?(compact|names)$/

/**
 * Quante voci tiene la cache `pf2e-it-translations` del service worker (vite.config.ts, `expiration.maxEntries`): tutti i chunk `.it` di una
 * versione devono starci con un margine, o la cache butta i più vecchi e l'italiano offline perde dei pezzi. Guardia: creatureChunks.test.ts.
 */
export const IT_TRANSLATIONS_MAX_ENTRIES = 48

/** File per chunk di testi: 5 di norma (un file = una sessione di traduzione); la tranche 2 (`creatures-tranche-texts`, fino a 76 lotti) a 10 */
const DEFAULT_FILES_PER_CHUNK = 5
export const FILES_PER_CHUNK: Readonly<Record<string, number>> = { tranche: 10 }

/**
 * Il nome del chunk per un modulo di questo plugin (`manualChunks` di vite.config.ts), `undefined` per ogni altro modulo.
 * Nomi che finiscono per `.it`: le regole del service worker (precache escluso, cache `pf2e-it-translations`) li riconoscono da `.it-<hash>.js`.
 * I nomi in un chunk solo; i testi: evocati e bestiario insieme (`base`), le altre cartelle a gruppi di file (FILES_PER_CHUNK) secondo il numero nel nome.
 */
export function creatureChunkName(id: string): string | undefined {
    if (!id.startsWith(PREFIX)) return undefined
    const rest = id.slice(PREFIX.length)
    if (rest.startsWith('names:')) return 'creature-names.it'
    const folder = /creatures-([a-z]+)(?:-texts)?\//.exec(rest)?.[1] ?? 'other'
    const number = Number(/(\d+)\.it\.json/.exec(rest)?.[1] ?? 1)
    if (folder === 'summon' || folder === 'bestiary') return 'creature-texts-base.it'
    // T22: i file dei testi a lotti paralleli (`n<lotto><sotto-lotto>-NN`, es. n1a-01, n6c-04) un chunk per lotto: il numero finale riparte da 01
    // in ogni sotto-lotto e non va usato per raggruppare (finirebbero tutti nello stesso chunk)
    const lot = /\/n(\d)[a-z]-\d+\.it\.json/.exec(rest)?.[1]
    // le descrizioni sono molte (milioni di caratteri): un chunk per lotto; i testi di capacità (tranche) sono pochi: un chunk solo per tutti i lotti
    // (un chunk per lotto porterebbe i `.it` oltre il limite della cache del service worker, vedi creatureChunks.test.ts)
    if (lot) return folder === 'tranche' ? 'creature-tranche-n.it' : `creature-${folder}-n${lot}.it`
    const size = FILES_PER_CHUNK[folder] ?? DEFAULT_FILES_PER_CHUNK
    return `creature-${folder}-${Math.floor((Math.max(number, 1) - 1) / size)}.it`
}

interface SourceFile {
    entries?: Array<{ en?: string; it?: string }>
    names?: Record<string, string>
}

export function creatureTextsCompact(): Plugin {
    return {
        name: 'creature-texts-compact',
        enforce: 'pre',
        async resolveId(source, importer) {
            const match = SPLIT.exec(source)
            if (!match || !/creatures-(?:[a-z]+-texts|descriptions)\//.test(match[1])) return null
            const resolved = await this.resolve(match[1], importer, { skipSelf: true })
            if (!resolved || resolved.external) return null
            // il suffisso `.js` evita che il plugin JSON di Vite (che riconosce `.json` in fondo all'id) riprenda il codice generato
            return `${PREFIX}${match[2]}:${resolved.id}.js`
        },
        load(id) {
            if (!id.startsWith(PREFIX)) return null
            const rest = id.slice(PREFIX.length)
            const kind = rest.slice(0, rest.indexOf(':'))
            const file = rest.slice(kind.length + 1, -'.js'.length)
            this.addWatchFile(file)
            const json = JSON.parse(fs.readFileSync(file, 'utf8')) as SourceFile
            if (kind === 'names') {
                const names: Record<string, string> = {}
                for (const [en, it] of Object.entries(json.names ?? {})) if (it?.trim()) names[en] = it.trim()
                return { code: `export default ${JSON.stringify(names)}`, map: null }
            }
            const translated = (json.entries ?? []).filter(entry => entry.en && entry.it?.trim())
            assertNoKeyCollisions(translated.map(entry => entry.en as string))
            const texts: Record<string, string> = {}
            for (const entry of translated) texts[creatureTextKeyOfNormalized(normalizeSummonText(entry.en as string))] = (entry.it as string).trim()
            return { code: `export default ${JSON.stringify({ texts })}`, map: null }
        },
    }
}
