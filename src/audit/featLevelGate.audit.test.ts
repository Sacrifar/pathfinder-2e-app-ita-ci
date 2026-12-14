/**
 * Audit «rilevatori has* e livello del talento» (candidato strumento di sf2-livello-has, sf2-4c-livello, sf2-lh-concessi).
 *
 * Regola del builder (AGENTS.md): una voce di talento presa a un livello SUPERIORE a quello del personaggio resta in `character.feats[]`
 * ma non produce effetti. Quindi ogni rilevatore `has*(character)` esportato dai `src/utils/*SimpleFeats.ts` deve dare `false` per un
 * personaggio di livello 1 che ha TUTTI i talenti del gioco a livello 20 (con id `_id` e, in una seconda prova, con lo slug).
 * Un rilevatore che dà `true` legge `character.feats` ignorando il livello della voce (non passa da `getEffectiveFeats`).
 *
 * Controllo di sanità (l'audit non e' vuoto): con gli stessi talenti a livello 1 almeno una quota dei rilevatori deve dare `true`.
 *
 * I rilevatori che oggi falliscono NON si correggono qui: stanno in `featLevelGate.known.ts` (`KNOWN`, «file:funzione»). Il test e' rosso se
 * ne compare uno nuovo fuori dall'elenco, o se un rilevatore dell'elenco non fallisce piu' (da togliere). Output JSON in `$AUDIT_OUT/feat-level-gate.json`.
 * Lancio: `npm run audit:effects -- featLevelGate` (o `npx vitest --run --config vitest.audit.config.ts src/audit/featLevelGate.audit.test.ts`).
 */
import { describe, expect, it } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { KNOWN } from './featLevelGate.known';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const modules = import.meta.glob('../utils/*SimpleFeats.ts', { eager: true }) as Record<string, Record<string, unknown>>;

type Detector = (character: Character) => unknown;

function detectors(): Array<{ key: string; fn: Detector }> {
    const out: Array<{ key: string; fn: Detector }> = [];
    for (const [file, mod] of Object.entries(modules)) {
        const base = path.basename(file, '.ts');
        for (const [name, fn] of Object.entries(mod)) {
            if (typeof fn === 'function' && /^has[A-Z0-9]/.test(name) && fn.length === 1) out.push({ key: `${base}:${name}`, fn: fn as Detector });
        }
    }
    return out.sort((a, b) => a.key.localeCompare(b.key));
}

function characterWith(level: number, featLevel: number, bySlug: boolean): Character {
    const feats: CharacterFeat[] = getFeats().map(f => ({ featId: bySlug ? f.id : (f.rawId || f.id), level: featLevel, source: 'class', slotType: 'class' }));
    return { ...createEmptyCharacter(), level, feats } as Character;
}

function run(character: Character, fns: Array<{ key: string; fn: Detector }>): Set<string> {
    const trues = new Set<string>();
    for (const { key, fn } of fns) {
        try { if (fn(character) === true) trues.add(key); } catch { /* un rilevatore che richiede altri campi non e' un difetto di livello */ }
    }
    return trues;
}

describe('rilevatori has* e livello del talento', () => {
    const fns = detectors();
    const failing = new Set<string>();
    for (const bySlug of [false, true]) for (const k of run(characterWith(1, 20, bySlug), fns)) failing.add(k);
    const sane = new Set<string>();
    for (const bySlug of [false, true]) for (const k of run(characterWith(1, 1, bySlug), fns)) sane.add(k);

    it('scrive il rapporto', () => {
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(path.join(OUT, 'feat-level-gate.json'), JSON.stringify({
            detectors: fns.length, failing: [...failing].sort(), trueAtLevel1: sane.size,
            // Rilevatori che danno false anche con il talento a livello 1: la prova non li copre (dipendono da scelte, classe o altri campi)
            untested: fns.map(f => f.key).filter(k => !sane.has(k)).sort(),
        }, null, 2));
        expect(fns.length).toBeGreaterThan(500);
    });

    it('sanità: a livello giusto una parte dei rilevatori risponde true (altrimenti la prova sopra e\' vuota)', () => {
        expect(sane.size).toBeGreaterThan(fns.length / 2);
    });

    it('nessun rilevatore nuovo ignora il livello della voce (tranne KNOWN)', () => {
        const nuovi = [...failing].filter(k => !KNOWN.includes(k)).sort();
        expect(nuovi).toEqual([]);
    });

    it('KNOWN non contiene rilevatori che ora rispettano il livello', () => {
        const risolti = KNOWN.filter(k => !failing.has(k));
        expect(risolti).toEqual([]);
    });
});
