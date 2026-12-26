/**
 * Scansione dell'archivio creature (SF2 seguiti testi): ogni riga di Colpo dell'archivio, resa in italiano da
 * `monsterDamageTextIt`, non deve contenere parole inglesi di danno o di effetto in una voce tradotta a meta'.
 * Rimpiazza lo script temporaneo del lotto L12-3a (12283 righe di Colpo).
 *
 * Regola per voce (le voci sono separate da «plus» / virgola, come in `translateDamage`):
 *  - voce tradotta (uscita diversa dall'ingresso) con ancora una parola inglese della lista = frase mista = errore;
 *  - voce di danno (inizia con un numero) rimasta identica con parole della lista = errore, salvo whitelist motivata;
 *  - voce senza numero rimasta identica = nome di un effetto proprio della creatura («spirit touch», «ghoul fever»):
 *    resta in inglese per scelta (non esiste nel glossario), quindi non e' un errore.
 * Ogni riga distinta si traduce una volta sola (insieme di stringhe uniche): tempo di scansione trascurabile rispetto al
 * caricamento degli shard.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { FoundryCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { monsterDamageTextIt } from './monsterTextIt';
import { attackDamage } from './monsterDisplay';
import { loadSummonTexts } from './summonTexts';

/** Parole inglesi di danno, di effetto e di collegamento che non devono comparire in una voce tradotta (lista chiusa). */
const ENGLISH_WORDS = [
    'damage', 'persistent', 'splash', 'piercing', 'slashing', 'bludgeoning', 'fire', 'cold', 'acid', 'electricity', 'sonic',
    'force', 'mental', 'poison', 'bleed', 'vitality', 'void', 'spirit', 'positive', 'negative', 'precision', 'untyped',
    'chaotic', 'lawful', 'holy', 'unholy', 'good', 'evil', 'plus', 'or', 'improved', 'grab', 'knockdown', 'push', 'pull', 'trip',
    'feet', 'foot', 'ft', 'line', 'cone', 'emanation', 'burst',
] as const;
const ENGLISH_RE = new RegExp(`\\b(?:${ENGLISH_WORDS.join('|')})\\b`, 'i');

/**
 * Voci che restano per intero in inglese pur avendo parole della lista: dopo il tipo di danno c'e' un effetto proprio della
 * creatura che non e' nel glossario («poison and Crisis of Faith»), quindi la voce non si traduce a meta' (resa «tutto o niente»).
 */
const WHITELIST: ReadonlySet<string> = new Set([
    '2d8 persistent poison and Crisis of Faith',
]);

// Gli shard (circa 6 100 creature, ~100 MB di JS generato) si leggono da disco come testo: importarli come moduli costa
// ~16 s di trasformazione Vite, la lettura diretta ~2 s. Il file e' `export default JSON.parse("<json>");`.
const SHARD_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../data/generated/creatures');
function readShard(file: string): Record<string, FoundryCreature> {
    const source = readFileSync(resolve(SHARD_DIR, file), 'utf8');
    return new Function(`return ${source.slice(source.indexOf('export default ') + 'export default '.length)}`)() as Record<string, FoundryCreature>;
}

const PIECE_SPLIT = /\s+plus\s+|\s+più\s+|,\s*/i;

describe('monsterTextIt - scansione di tutte le righe di Colpo dell\'archivio creature', () => {
    it('nessuna voce di Colpo esce dalla resa italiana tradotta a meta\' (salvo whitelist motivata)', async () => {
        const damages = new Set<string>();
        await loadSummonTexts();
        const files = readdirSync(SHARD_DIR).filter(file => /^shard-\d+\.js$/.test(file)).sort();
        expect(files.length, 'shard dell\'archivio non generati: npm run generate:pf2e-data').toBeGreaterThan(0);
        let creatureCount = 0;
        for (const file of files) {
            for (const [id, creature] of Object.entries(readShard(file))) {
                creatureCount += 1;
                // Solo gli item «melee» (i Colpi): azioni e incantesimi non servono e la loro conversione e' la parte lenta
                const strikesOnly = { ...creature, items: creature.items.filter(item => item.type === 'melee') };
                for (const attack of foundryCreatureToGMMonster(strikesOnly, { id: `db:${id}` }).attacks) {
                    if (attack.damage) damages.add(attack.damage);
                }
            }
        }
        // Sanita': la scansione deve vedere l'intero archivio (conteggio di creature e di righe di Colpo, non il numero di shard)
        expect(creatureCount, 'creature lette dagli shard').toBeGreaterThan(5000);
        expect(damages.size).toBeGreaterThan(1000);

        const offenders: string[] = [];
        for (const damage of damages) {
            const italian = monsterDamageTextIt(damage);
            expect(attackDamage(italian), damage + ' → ' + italian).toEqual(attackDamage(damage));
            const before = damage.split(PIECE_SPLIT);
            const after = italian.split(PIECE_SPLIT);
            // Stesso numero di voci in ingresso e in uscita (le virgole tra parentesi restano al loro posto in entrambi)
            const bad = before.length !== after.length
                ? ENGLISH_RE.test(italian)
                : after.some((piece, i) => {
                    if (WHITELIST.has(before[i])) return false;
                    const translated = piece !== before[i];
                    if (translated) return ENGLISH_RE.test(piece);
                    return /^\d/.test(piece) && ENGLISH_RE.test(piece);
                });
            if (bad) offenders.push(`${damage}  =>  ${italian}`);
        }
        expect(offenders, offenders.slice(0, 40).join('\n')).toEqual([]);
        // Una whitelist non piu' necessaria va tolta
        for (const entry of WHITELIST) {
            expect([...damages].some(damage => damage.split(PIECE_SPLIT).includes(entry)), `whitelist non piu' usata: ${entry}`).toBe(true);
        }
    }, 120_000);
});
