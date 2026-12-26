/**
 * Audit dei prerequisiti dei talenti (controllo K6 / lotto L6 di docs/audit/ANALISI-BUCHI-AUDIT-2.md).
 *
 * Reintroduce, come test permanente, l'audit `docs/audit/unknown-prerequisites.md` (2026-11-08), che era un test temporaneo poi
 * rimosso. Il parser (`checkPrerequisites`, `src/utils/prereqValidator.ts`) non lancia più "Unknown prerequisite": una frase che non
 * capisce passa come `met: true` con la frase intera tra i `warnings` (decisione utente 2026-11-08). Quindi una stringa è
 * NON RICONOSCIUTA quando compare tra i warning e non è né narrativa né verificata e mancante ma non bloccante.
 *
 * Controlli:
 *  1. Ratchet delle stringhe non riconosciute. Si valuta ogni talento di `getFeats()` (con un personaggio senza classe e con un
 *     Guerriero e un Mago di livello 20; si contano solo le stringhe non riconosciute in TUTTI i casi). Le stringhe note stanno in
 *     `prerequisites.baseline.json`: una stringa nuova (o un conteggio più alto) rende il test rosso; se ne sparisce una il test
 *     chiede di abbassare la baseline (`AUDIT_UPDATE_BASELINE=1`).
 *  2. Ratchet delle stringhe "ingoiate": prerequisito che un personaggio vuoto di livello 20 soddisfa senza warning. Un
 *     prerequisito vero (rango, caratteristica, talento, classe) non può essere soddisfatto da un personaggio vuoto: se lo è, il
 *     parser ha consumato la frase senza controllarla tutta (B198: "trained in light armor and simple weapons" controllava solo
 *     la prima metà). Le voci vuote per natura (il testo non è un requisito) stanno in `VACUOUS_BY_NATURE`.
 *  3. Casi fissi dei bug già chiusi (B198, B226, B264): riconosciuti, bloccano chi non li ha, passano a chi li ha.
 *
 * Output JSON: `$AUDIT_OUT/prerequisites.json` (default `audit-out/`). Lancio: `npm run audit:effects` o
 * `npx vitest run src/audit/prerequisites.audit.test.ts --config vitest.audit.config.ts`.
 */
import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { getFeats, getClasses } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites, isNarrativePrerequisite } from '../utils/prereqValidator';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const BASELINE_PATH = path.join(process.cwd(), 'src', 'audit', 'prerequisites.baseline.json');

interface Baseline {
    /** Stringhe (minuscole) che il parser non riconosce: restano warning. */
    unrecognized: string[];
}

/**
 * Prerequisiti che un personaggio vuoto soddisfa senza warning PER SCELTA del parser (non sono un requisito verificabile sulla
 * scheda). Ogni voce ha il motivo; una frase soddisfatta da un personaggio vuoto e non elencata qui fa rosso il test.
 */
export const VACUOUS_BY_NATURE: Array<{ match: RegExp; reason: string }> = [
    { match: /^member of\b/, reason: 'appartenenza a un\'organizzazione: parseAndCheckPrereq la accetta in silenzio (`/^member of\\b/ → met:true`, nessun warning); la scheda non ha dati sulle affiliazioni' },
    { match: /^you don't have an animal companion, construct companion, or other companion\b/, reason: 'negazione: senza compagni è vera davvero (Captain Dedication, `hasAnyCompanion`)' },
];
const isVacuousByNature = (text: string) => VACUOUS_BY_NATURE.some(v => v.match.test(text));

/** Un solo `LoadedFeatLike` finto per valutare una frase: livello 1, nessun tratto (niente effetto "dedica di classe non bloccante"). */
const asFeat = (id: string | undefined, prerequisites: string[]) => ({ id, level: 1, prerequisites });

export function characters(): Character[] {
    const level20 = (extra: Partial<Character>): Character => ({ ...createEmptyCharacter(), level: 20, ...extra });
    const classId = (name: string) => getClasses().find(c => c.name === name)?.id;
    return [
        level20({}),
        level20({ classId: classId('Fighter') }),
        level20({ classId: classId('Wizard') }),
    ];
}

/** Stringhe non riconosciute (warning non narrativi) di un elenco di prerequisiti, per un personaggio. */
export function unrecognizedFor(id: string | undefined, prerequisites: string[], character: Character): string[] {
    const result = checkPrerequisites(asFeat(id, prerequisites), character);
    return (result.warnings ?? []).filter(w => !isNarrativePrerequisite(w) && !result.checkedWarnings?.includes(w));
}

function readBaseline(): Baseline | null {
    try { return JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as Baseline; } catch { return null; }
}

describe('prerequisites audit', () => {
    for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m as 'log').mockImplementation(() => {});

    const chars = characters();
    // stringa minuscola → { quanti talenti, esempi }
    const unrecognized = new Map<string, { count: number; examples: string[] }>();
    const swallowed = new Map<string, { count: number; examples: string[] }>();
    let feats = 0, withPrereqs = 0, strings = 0;

    beforeAll(() => {
        for (const f of getFeats()) {
            feats++;
            if (!f.prerequisites?.length) continue;
            withPrereqs++;
            // Per ogni talento: warning non narrativi comuni a TUTTI i personaggi di prova
            const perChar = chars.map(c => new Set(unrecognizedFor(f.id, f.prerequisites, c).map(w => w.toLowerCase())));
            const common = [...perChar[0]].filter(w => perChar.every(s => s.has(w)));
            for (const w of common) {
                const e = unrecognized.get(w) ?? { count: 0, examples: [] };
                e.count++;
                if (e.examples.length < 3) e.examples.push(f.name);
                unrecognized.set(w, e);
            }
            // Prerequisiti soddisfatti da un personaggio vuoto, uno per uno (senza warning e senza blocchi)
            for (const p of f.prerequisites) {
                strings++;
                const r = checkPrerequisites(asFeat(f.id, [p]), chars[0]);
                if (r.met && !(r.warnings?.length)) {
                    const key = p.trim().toLowerCase();
                    const e = swallowed.get(key) ?? { count: 0, examples: [] };
                    e.count++;
                    if (e.examples.length < 3) e.examples.push(f.name);
                    swallowed.set(key, e);
                }
            }
        }
    });

    it('la scansione ha visto i talenti (guardia contro un loader vuoto)', () => {
        expect(feats).toBeGreaterThan(5000);
        expect(withPrereqs).toBeGreaterThan(1000);
    });

    it('ratchet: stringhe non riconosciute dal parser', () => {
        const current: Baseline = { unrecognized: [...unrecognized.keys()].sort() };
        fs.writeFileSync(path.join(OUT, 'prerequisites.json'), JSON.stringify({
            feats, withPrereqs, prerequisiteStrings: strings,
            unrecognized: [...unrecognized].sort((a, b) => b[1].count - a[1].count).map(([text, v]) => ({ text, ...v })),
            swallowed: [...swallowed].sort((a, b) => b[1].count - a[1].count).map(([text, v]) => ({ text, ...v })),
        }, null, 1));

        if (process.env.AUDIT_UPDATE_BASELINE === '1') {
            fs.writeFileSync(BASELINE_PATH, JSON.stringify(current, null, 2) + '\n');
            return;
        }
        const baseline = readBaseline();
        expect(baseline, 'manca src/audit/prerequisites.baseline.json: lancia con AUDIT_UPDATE_BASELINE=1').not.toBeNull();
        const known = new Set(baseline!.unrecognized);
        const newUnrecognized = current.unrecognized.filter(s => !known.has(s));
        expect(newUnrecognized, 'prerequisiti non riconosciuti dal parser (nuovi rispetto alla baseline): insegnali a prereqValidator.ts')
            .toEqual([]);
        expect(current.unrecognized.length).toBeLessThanOrEqual(baseline!.unrecognized.length);

        // Se la situazione è migliorata la baseline va abbassata (altrimenti il ratchet non protegge il nuovo valore)
        const gone = baseline!.unrecognized.filter(s => !unrecognized.has(s));
        expect(gone, 'la baseline contiene stringhe ora riconosciute: abbassala con AUDIT_UPDATE_BASELINE=1 (nuovo valore, meno voci)')
            .toEqual([]);
    });

    it('nessun prerequisito vero è soddisfatto da un personaggio vuoto senza warning (parser che ingoia la frase)', () => {
        const unexpected = [...swallowed.keys()].filter(s => !isVacuousByNature(s)).sort();
        expect(unexpected, 'prerequisiti soddisfatti da un personaggio vuoto di livello 20 senza warning: il parser controlla tutta la frase? Se è voluto aggiungi a VACUOUS_BY_NATURE con motivo')
            .toEqual([]);
    });
});

// ---- Casi fissi (bug chiusi) --------------------------------------------------------------------------------------------

type Prof = 'trained' | 'expert' | 'master' | 'legendary';
const person = (extra: Partial<Character>): Character => ({ ...createEmptyCharacter(), level: 8, ...extra });
const skill = (name: string, proficiency: Prof) => ({ name, ability: 'int' as const, proficiency });

/** [bug, frase, personaggio che la soddisfa, personaggio a cui manca un pezzo] */
const FIXED_CASES: Array<[string, string, Character, Character]> = [
    ['B198', 'trained in light armor and simple weapons',
        person({ armorProficiencies: [{ category: 'light', proficiency: 'trained' }], weaponProficiencies: [{ category: 'simple', proficiency: 'trained' }] }),
        person({ armorProficiencies: [{ category: 'light', proficiency: 'trained' }], weaponProficiencies: [] })],
    ['B264', 'expert in any Lore skill',
        person({ skills: [skill('Cooking Lore', 'expert')] }),
        person({ skills: [skill('Cooking Lore', 'trained')] })],
    ['B226', 'trained in sawtooth sabres',
        person({ weaponProficiencies: [{ category: 'advanced', proficiency: 'trained' }] }),
        person({ weaponProficiencies: [{ category: 'martial', proficiency: 'trained' }] })],
];

describe('prerequisites audit: casi fissi', () => {
    it.each(FIXED_CASES)('%s "%s": riconosciuta, soddisfatta da chi la ha, bloccata a chi manca un pezzo', (_bug, text, ok, missing) => {
        const okResult = checkPrerequisites(asFeat(undefined, [text]), ok);
        expect(okResult.warnings ?? [], 'la frase non è riconosciuta dal parser').toEqual([]);
        expect(okResult.met).toBe(true);
        const missingResult = checkPrerequisites(asFeat(undefined, [text]), missing);
        expect(missingResult.met).toBe(false);
        expect(checkPrerequisites(asFeat(undefined, [text]), person({})).met, 'un personaggio vuoto non deve soddisfarla').toBe(false);
    });

    it('il ratchet vede una stringa nuova non riconosciuta (prova del rilevatore)', () => {
        const odd = 'zzz frobnicated the gribble twice';
        expect(unrecognizedFor(undefined, [odd], person({}))).toEqual([odd]);
        expect(unrecognizedFor('nimble-strike', ['Nimble Roll', odd], person({}))).toEqual([odd]);
        expect(unrecognizedFor(undefined, ['trained in Athletics'], person({}))).toEqual([]);
        expect(unrecognizedFor(undefined, ["you're from nex"], person({}))).toEqual([]);
    });
});
