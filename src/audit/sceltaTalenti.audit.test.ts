// Audit delle scelte dei talenti (G10 del confronto audit ↔ bug).
//   C20: un talento con una scelta, preso e non ancora scelto, non ha righe sulla scelta («solo se: <opzione>») e le regole che
//        la aspettano non agiscono (sceltaTalentiLib.ts).
//   C21: un talento non ripetibile già preso dal giocatore e dato anche dal background o dall'eredità si vede nel piano: una
//        nota sulla riga del giocatore che senza il doppione non c'è (il controllo non pretende il testo). Al 1° livello,
//        poi, il talento dell'origine ci deve essere anche se il giocatore ne ha una copia a un livello superiore (ST-09).
// Modalità normale: campione deterministico. Tutto: AUDIT_FULL=1 npx vitest run --config vitest.audit.config.ts sceltaTalenti.audit
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ancestries, backgrounds, classes, heritages } from '../data';
import { buildLevelSections } from '../components/desktop/levelSections';
import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { isRepeatableFeat } from '../utils/featAvailability';
import { foundrySlug } from '../utils/foundrySlug';
import {
    Baseline, backgroundSources, baseSheet, heritageSources, observedWithStrikes, selectOrigin, translator, unreachable,
    type OriginSource,
} from './backgroundHeritageLib';
import { expectedGrants } from './backgroundHeritageChecks';
import { EXCEPTIONS, KNOWN_BLOCKED, KNOWN_BUGS, KNOWN_CASES, KNOWN_PROVEN, KNOWN_SILENT, KNOWN_WAITING } from './sceltaTalenti.known';
import { checkTalent, choiceRows, choiceTalents, pickAll, sheetWith, stableHash, type TalentFinding, type TalentSource } from './sceltaTalentiLib';

const FULL = process.env.AUDIT_FULL === '1';
const MODE = FULL ? 'completa' : 'normale';
const OUT = process.env.AUDIT_OUT ?? 'audit-out';
/** Dei talenti con la sola scelta aperta (elenco calcolato) il campione normale ne prende uno su quattro */
const ONE_IN = 4;
/** I nove di fix-qa-e1.md («Stesso caso nei talenti, NON corretto»): sempre nel campione */
const E1_NINE = ['animal-senses', 'natural-senses', 'greater-animal-senses', 'eyes-of-night', 'aqueous-dragonblood', 'summiting-dragonblood', 'hold-mark', 'arcane-locomotion', 'bloodline-mutation'];

const listed = [...KNOWN_BUGS, ...EXCEPTIONS].flatMap(entry => Object.entries(entry.keys));
const talentOf = (key: string) => key.split(':')[1];
const listedTalents = new Set(listed.filter(([key]) => key.startsWith('scelta-talento:')).map(([key]) => talentOf(key)));

const all = choiceTalents();
const isE1 = (id: string) => E1_NINE.some(slug => id === slug || id.startsWith(`${slug}-`));
const sampled = (t: TalentSource) => FULL
    || (t.dependent.length > 0 && (t.staticList || stableHash(t.feat.id) % ONE_IN === 0)) || isE1(t.feat.id) || listedTalents.has(t.feat.id);
const sample = all.filter(sampled);

// ---------------------------------------------------------------------------
// C21
// ---------------------------------------------------------------------------

const human = ancestries.find(a => a.name === 'Human')!.id;
const origins = (): OriginSource[] => [
    ...heritageSources(slug => ancestries.find(a => foundrySlug(a.name) === slug)?.id ?? human), ...backgroundSources(human),
];

interface DoubleState { key: string; source: OriginSource; feat: LoadedFeat }

/** Le coppie origine / talento non ripetibile concesso, come le trova l'audit di background ed eredità senza scelte */
function doubleStates(): DoubleState[] {
    return origins().flatMap(source => expectedGrants(selectOrigin(baseSheet(source.ancestryId, 20), source), source)
        .filter(feat => !isRepeatableFeat(feat))
        .map(feat => ({ key: `${source.kind}:${source.slug}:${feat.id}`, source, feat })))
        .sort((a, b) => a.key.localeCompare(b.key));
}

/** La copia presa dal giocatore, in un posto di talento del 2° livello (lo stato `gia-posseduto` dell'audit) */
const ownEntry = (feat: LoadedFeat): CharacterFeat => ({ featId: feat.rawId || feat.id, level: 2, source: 'skill', slotType: 'skill' }) as CharacterFeat;
const ownIndex = (c: Character, feat: LoadedFeat) =>
    (c.feats ?? []).findIndex(f => f.level === 2 && f.slotType === 'skill' && !f.grantedBy && getFeatById(f.featId)?.id === feat.id);

function planRows(character: Character) {
    const heritage = heritages.find(h => h.id === character.heritageId);
    const background = backgrounds.find(b => b.id === character.backgroundId);
    const selectedClass = classes.find(c => c.id === character.classId);
    const t = translator('it');
    return buildLevelSections({
        character, t: t as never, language: 'it', getName: ((e: { name: string; nameIt?: string }) => e.nameIt || e.name) as never,
        choiceSummary: (() => '') as never, ancestryName: '', className: '', secondaryClassName: null,
        backgroundName: background?.name ?? '', heritageName: heritage?.name ?? '',
        selectedAncestry: ancestries.find(a => a.id === character.ancestryId), selectedBackground: background, selectedClass,
        onOpenSelection: () => undefined, openChoiceModal: () => undefined,
    }).flatMap(section => section.choices);
}

/** Ciò che la riga (o le righe) della copia del giocatore dicono di sé: il valore e ogni segnale di avviso */
export function rowSignals(rows: ReturnType<typeof planRows>, entryIndex: number): string[] {
    return rows.filter(r => r.featEntryIndex === entryIndex)
        .map(r => JSON.stringify([r.value ?? '', r.staleNote ?? '', r.lockedNote ?? '', r.valueFlags ?? []]));
}

/** C'è un avviso se con il doppione la riga del giocatore dice qualcosa che senza l'origine non dice */
export const warns = (withOrigin: string[], withoutOrigin: string[]) => withOrigin.some(signal => !withoutOrigin.includes(signal));

function checkDouble(state: DoubleState): { rowFound: boolean; warned: boolean; copies: number; blockedAtLevelOne: boolean } {
    const { source, feat } = state;
    const own = ownEntry(feat);
    const alone = baseSheet(source.ancestryId, 20, [own]);
    const doubled = selectOrigin(baseSheet(source.ancestryId, 20, [own]), source);
    const before = rowSignals(planRows(alone), ownIndex(alone, feat));
    const after = rowSignals(planRows(doubled), ownIndex(doubled, feat));
    const count = (c: Character, upTo: number) => (c.feats ?? []).filter(f => f.level <= upTo && getFeatById(f.featId)?.id === feat.id).length;
    // al 1° livello la copia del giocatore (2° livello) non vale ancora: se la stessa origine, da sola, al 1° livello dà il
    // talento e con quella copia sopra il livello non lo dà più, la concessione è bloccata
    const atOne = selectOrigin(baseSheet(source.ancestryId, 1, [own]), source);
    const originAlone = selectOrigin(baseSheet(source.ancestryId, 1), source);
    return {
        rowFound: before.length > 0 && after.length > 0, warned: warns(after, before), copies: count(doubled, 20),
        blockedAtLevelOne: count(originAlone, 1) > 0 && count(atOne, 1) === 0,
    };
}

const states = doubleStates();
/** Normale: per ogni talento concesso la prima origine che lo dà (in ordine di chiave) */
const firstOfFeat = new Map([...states].reverse().map(s => [s.feat.id, s]));
const stateSample = FULL ? states : [...firstOfFeat.values()];
const silentKey = (featId: string) => `gia-posseduto:senza-avviso:${featId}`;
const blockedKey = (kind: string) => `gia-posseduto:origine-bloccata-al-1-livello:${kind}`;
/** Le attese di C21 per modalità: ST-07 per talento (nel completo tutte le coppie, nel normale la sola prima), ST-09 per forma */
const listedPairs = new Map<string, number>([
    ...Object.entries(KNOWN_SILENT).map(([featId, origins]) => [silentKey(featId), FULL ? origins : 1] as [string, number]),
    ...Object.entries(KNOWN_BLOCKED[MODE]).map(([kind, cases]) => [blockedKey(kind), cases] as [string, number]),
]);

// ---------------------------------------------------------------------------
// cricchetto
// ---------------------------------------------------------------------------

/** Chiavi nuove, chiavi elencate che non si vedono più e chiavi con casi diversi, tra quelle che la corsa poteva vedere */
function ratchet(findings: Map<string, number>, inScope: (key: string) => boolean) {
    const expected = new Map([...listed, ...listedPairs].filter(([key]) => inScope(key)));
    return {
        nuovi: [...findings].filter(([key]) => !expected.has(key)).map(([key, cases]) => `${key} (${cases})`),
        spariti: [...expected.keys()].filter(key => !findings.has(key)),
        diversi: [...findings].filter(([key, cases]) => expected.has(key) && expected.get(key) !== cases).map(([key, cases]) => `${key}: ${cases} casi, elencati ${expected.get(key)}`),
    };
}
const CLEAN = { nuovi: [], spariti: [], diversi: [] };
const bugKeys = new Set([...KNOWN_BUGS.flatMap(b => Object.keys(b.keys)), ...listedPairs.keys()]);
const bugCases = (findings: Map<string, number>) => [...findings].filter(([key]) => bugKeys.has(key)).reduce((n, [, cases]) => n + cases, 0);

const dump: Record<string, unknown> = {};
const write = () => {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, `scelta-talenti-${MODE}.json`), JSON.stringify(dump, null, 1));
};
const found = { c20: new Map<string, number>(), c21: new Map<string, number>() };

describe(`scelte dei talenti (${MODE})`, () => {
    it('il campione contiene i talenti di fix-qa-e1.md e le due specie di scelta', () => {
        expect(sample.length).toBeGreaterThan(0);
        expect(E1_NINE.filter(slug => !sample.some(t => t.feat.id === slug || t.feat.id.startsWith(`${slug}-`)))).toEqual([]);
        expect(sample.some(t => !t.staticList)).toBe(true);
    });

    it('C20: prima della scelta il talento non ha righe sulla scelta e le regole che la aspettano non agiscono', () => {
        const findings: TalentFinding[] = [];
        const pending: string[] = [];
        const noBox: string[] = [];
        const errors: string[] = [];
        const started = Date.now();
        for (const talent of sample) {
            try {
                const result = checkTalent(talent);
                findings.push(...result.findings);
                // controllo al contrario: fatta la scelta, le righe sulla scelta devono sparire
                if (result.findings.some(f => f.key.endsWith(':solo-se'))) {
                    const left = choiceRows(talent, pickAll(sheetWith(talent.feat))).filter(r => r.where !== 'da-scegliere');
                    if (left.length) findings.push({ key: `scelta-talento:${talent.feat.id}:dopo-la-scelta`, cases: left.length, info: left.map(r => `${r.where}: ${r.atoms.join(', ')}`).join(' | ') });
                }
                if (result.pendingRows) pending.push(`${talent.feat.id} (${result.pendingRows})`);
                if (!result.hasBox) noBox.push(talent.feat.id);
            } catch (error) {
                errors.push(`${talent.feat.id}: ${String((error as Error).message)}`);
            }
        }
        for (const f of findings) found.c20.set(f.key, (found.c20.get(f.key) ?? 0) + f.cases);
        dump.c20 = {
            talenti: all.length, conRegoleCheAspettano: all.filter(t => t.dependent.length).length, campione: sample.length,
            elencoFisso: sample.filter(t => t.staticList).length, secondi: Math.round((Date.now() - started) / 1000),
            righeDaScegliere: pending, senzaCasella: noBox, errori: errors, risultati: findings,
        };
        write();
        expect(errors).toEqual([]);
        // una riga «scelta ancora da fare» nel pannello è un difetto (era ST-06, corretto): nessun talento può mostrarne una
        expect(pending).toEqual([]);
        const inSample = new Set(sample.map(t => t.feat.id));
        expect(ratchet(found.c20, key => key.startsWith('scelta-talento:') && inSample.has(talentOf(key)))).toEqual(CLEAN);
    }, 600_000);

    // Quanto vede davvero C20: se sulla scheda di prova nessuna regola del talento si vede nemmeno a scelta fatta, «prima della
    // scelta non agisce niente» lì è vero a vuoto. L'elenco dei provati è a cricchetto. Solo nel completo (costa quanto il controllo)
    it.runIf(FULL)('C20, copertura: in quanti talenti, fatta la scelta, almeno una regola che la aspetta si vede', () => {
        const withEffect: string[] = [];
        const empty: string[] = [];
        for (const talent of all.filter(t => t.dependent.length > 0)) {
            const picked = new Baseline({ label: 'scelta-fatta', run: () => pickAll(sheetWith(talent.feat)) });
            const seen = talent.dependent.some(index => !!observedWithStrikes(
                talent.source, index, [picked], new Set([...unreachable(String(talent.source.rules[index].key)), 'scelte']), new Set()));
            if (seen) withEffect.push(talent.feat.id);
            else empty.push((picked.sheet().feats[0]?.choices ?? []).some(Boolean) ? talent.feat.id : `${talent.feat.id} (scelta non fatta)`);
        }
        dump.c20Copertura = { conRegoleCheAspettano: withEffect.length + empty.length, provati: withEffect.length, aVuoto: empty.length, nomiAVuoto: empty, nomiProvati: withEffect };
        write();
        expect({ nuovi: withEffect.filter(id => !KNOWN_PROVEN.includes(id)), spariti: KNOWN_PROVEN.filter(id => !withEffect.includes(id)) }).toEqual({ nuovi: [], spariti: [] });
        expect(withEffect.length).toBe(KNOWN_PROVEN.length);
        expect(withEffect.length + empty.length).toBe(KNOWN_WAITING);
    }, 600_000);

    it('C20, controllo dello strumento: fatta la scelta, togliere una regola del talento si vede', () => {
        const talent = sample.find(t => t.feat.id === 'hold-mark')!;
        const picked = new Baseline({ label: 'scelta-fatta', run: () => pickAll(sheetWith(talent.feat)) });
        const seen = talent.dependent.map(index => observedWithStrikes(talent.source, index, [picked], new Set([...unreachable(String(talent.source.rules[index].key)), 'scelte']), new Set()));
        expect(seen.filter(Boolean).length).toBeGreaterThan(0);
        // le regole sono tornate al loro posto dopo l'ablazione
        expect(talent.dependent.every(index => talent.source.rules[index] !== undefined)).toBe(true);
    }, 120_000);

    it('C21: il piano avvisa quando il talento già preso lo dà anche il background o l’eredità', () => {
        const noRow: string[] = [];
        const blockedAtLevelOne: string[] = [];
        const silent: string[] = [];
        const copies: Record<number, number> = {};
        const errors: string[] = [];
        const started = Date.now();
        for (const state of stateSample) {
            try {
                const result = checkDouble(state);
                copies[result.copies] = (copies[result.copies] ?? 0) + 1;
                if (!result.rowFound) noRow.push(state.key);
                if (result.blockedAtLevelOne) {
                    blockedAtLevelOne.push(state.key);
                    found.c21.set(blockedKey(state.source.kind), (found.c21.get(blockedKey(state.source.kind)) ?? 0) + 1);
                }
                if (!result.warned) {
                    silent.push(state.key);
                    found.c21.set(silentKey(state.feat.id), (found.c21.get(silentKey(state.feat.id)) ?? 0) + 1);
                }
            } catch (error) {
                errors.push(`${state.key}: ${String((error as Error).message)}`);
            }
        }
        dump.c21 = {
            coppie: states.length, talenti: firstOfFeat.size, campione: stateSample.length, secondi: Math.round((Date.now() - started) / 1000),
            copiePerStato: copies, senzaRigaDelGiocatore: noRow, senzaCopiaAlPrimoLivello: blockedAtLevelOne, errori: errors, senzaAvviso: silent,
            perTalento: Object.fromEntries([...found.c21].filter(([key]) => key.startsWith('gia-posseduto:senza-avviso:')).map(([key, n]) => [key.split(':').pop(), n])),
        };
        write();
        expect(errors).toEqual([]);
        expect(noRow).toEqual([]);
        expect(ratchet(found.c21, key => key.startsWith('gia-posseduto:'))).toEqual(CLEAN);
    }, 600_000);

    it('C21, controllo dello strumento: una nota sulla riga del giocatore viene vista, una che c’era già no', () => {
        const row = JSON.stringify(['Talento', '', '', []]);
        expect(warns([row], [row])).toBe(false);
        expect(warns([JSON.stringify(['Talento', 'Lo dà già il background', '', []])], [row])).toBe(true);
        expect(warns([JSON.stringify(['Talento', '', '', ['warning']])], [row])).toBe(true);
        const flagged = JSON.stringify(['Talento (dedica mancante)', '', '', ['warning']]);
        expect(warns([flagged], [flagged])).toBe(false);
    });

    it('i casi dei difetti sono quelli elencati per questa modalità', () => {
        expect(bugCases(new Map([...found.c20, ...found.c21]))).toBe(KNOWN_CASES[MODE]);
    });

    it('l’elenco dei noti non ha doppioni, e i talenti provati sono talenti con regole che aspettano', () => {
        const keys = listed.map(([key]) => key);
        expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([]);
        expect(KNOWN_PROVEN.filter((id, i) => KNOWN_PROVEN.indexOf(id) !== i)).toEqual([]);
        // anche nel normale: un nome dell'elenco che non è più un talento con regole che aspettano è superato
        const waiting = new Set(all.filter(t => t.dependent.length > 0).map(t => t.feat.id));
        expect(KNOWN_PROVEN.filter(id => !waiting.has(id))).toEqual([]);
        expect(waiting.size).toBe(KNOWN_WAITING);
    });
});
