/**
 * Audit: una RollOption `toggleable: 'totm'` (bersaglio del momento: `origin:type:hazard`, `target:condition:off-guard`...) non e' mai accesa
 * di default. La scheda non sa cosa si attacca: i modificatori che la leggono restano modificatori condizionati (spunta sul tiro o testo),
 * mai nel totale fisso (decisione utente, AGENTS.md «Effetti situazionali»). Prima del fix una `totm` senza predicato finiva sempre nelle roll
 * options e il +1 di Twitchy contro i pericoli era sempre in CA e TS.
 *
 * Per ogni sorgente con una regola `totm` (talenti, retaggi, privilegi di ascendenza, background, oggetti, privilegi di classe, effetti):
 *   - il censimento va in `audit-out/totm-census.json` (sorgente, opzione, regole che la leggono);
 *   - per ogni talento, un personaggio che lo ha non ha l'opzione tra le roll options e nessuna regola che la legge (FlatModifier, DamageDice,
 *     AdjustModifier...) ha il predicato deciso a 'pass': il modificatore e' condizionato, non nel totale fisso.
 * Un talento nuovo con una `totm` e' coperto da solo; se il test diventa rosso, una `totm` e' finita nel totale fisso.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages, getAncestryFeatures, getBackgrounds, getArmor, getShields, getWeapons, getGear } from '../data/pf2e-loader';
import { loadClassFeatures } from '../data/classFeatures';
import { getEffectLibrary } from '../data/effectLibrary';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { buildSheetFacts, evaluateSheetPredicate } from '../utils/activeRules';

interface Rule { key?: string; toggleable?: unknown; option?: unknown; predicate?: unknown; selector?: unknown; suboptions?: unknown }
interface Source { kind: string; name: string; id?: string; level?: number; traits?: string[]; rules: Rule[] }

const asRules = (rules: unknown): Rule[] => (Array.isArray(rules) ? (rules as Rule[]) : []);

function allSources(): Source[] {
    const withRules = (kind: string) => (f: { name: string; rules?: unknown }): Source => ({ kind, name: f.name, rules: asRules(f.rules) });
    return [
        ...getFeats().map(f => ({ kind: 'feat', name: f.name, id: f.rawId || f.id, level: Number(f.level) || 1, traits: (f.traits ?? []).map(String), rules: asRules(f.rules) })),
        ...getHeritages().map(withRules('heritage')),
        ...getAncestryFeatures().map(withRules('ancestry-feature')),
        ...getBackgrounds().map(withRules('background')),
        ...[...getArmor(), ...getShields(), ...getWeapons(), ...getGear()].map(withRules('item')),
        ...[...loadClassFeatures().values()].map(withRules('class-feature')),
        ...getEffectLibrary().map(withRules('effect')),
    ];
}

/** Opzioni `totm` di una sorgente (le sub-opzioni giornaliere, come il terreno del Geomante, sono scelte e non passano di qui) */
const totmOptions = (rules: Rule[]): string[] => rules.filter(r => r?.key === 'RollOption' && r.toggleable === 'totm' && typeof r.option === 'string' && !Array.isArray(r.suboptions)).map(r => r.option as string);

const readersOf = (rules: Rule[], options: string[]): Rule[] =>
    rules.filter(r => r?.key !== 'RollOption' && r.predicate !== undefined && options.some(o => JSON.stringify(r.predicate).includes(`"${o}"`)));

function characterWithFeat(feat: Source): Character {
    const cls = classes.find(c => feat.traits?.includes(c.name.toLowerCase())) ?? classes.find(c => c.name === 'Fighter')!;
    const ancestry = ancestries.find(a => feat.traits?.includes(a.name.toLowerCase()));
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: cls.id, level: 20, ancestryId: ancestry?.id,
        feats: [{ featId: feat.id!, level: Math.min(20, feat.level ?? 1), source: 'class' }],
    } as Character);
}

describe('totm: la RollOption del bersaglio del momento non e\' mai accesa di default', () => {
    const sources = allSources().map(s => ({ s, options: totmOptions(s.rules) })).filter(x => x.options.length > 0);

    it('censimento: scrive audit-out/totm-census.json', () => {
        const census = sources.map(({ s, options }) => ({ kind: s.kind, name: s.name, options, readers: readersOf(s.rules, options).map(r => ({ key: r.key, selector: r.selector })) }));
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'totm-census.json'), JSON.stringify(census, null, 2));
        expect(census.length).toBeGreaterThan(0);
    });

    it('nessun talento con una totm la tiene accesa, e le regole che la leggono non sono nel totale fisso', () => {
        const wrong: string[] = [];
        for (const { s, options } of sources.filter(x => x.s.kind === 'feat')) {
            const facts = buildSheetFacts(characterWithFeat(s));
            for (const o of options) if (facts.rollOptions.has(o) || facts.toggleableOptions.has(o)) wrong.push(`${s.name}: ${o} accesa di default`);
            for (const r of readersOf(s.rules, options)) {
                if (evaluateSheetPredicate(r.predicate, facts) === 'pass') wrong.push(`${s.name}: ${r.key} ${JSON.stringify(r.selector)} nel totale fisso (predicato ${JSON.stringify(r.predicate)})`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it('i valori di `toggleable` nei dati sono solo true o \'totm\' (un valore nuovo cadrebbe nel ramo «opzione semplice», sempre accesa)', () => {
        const other = new Set<string>();
        for (const s of allSources()) for (const r of s.rules) if (r?.key === 'RollOption' && r.toggleable !== undefined && r.toggleable !== true && r.toggleable !== false && r.toggleable !== 'totm') other.add(`${s.name}: ${JSON.stringify(r.toggleable)}`);
        expect([...other]).toEqual([]);
    });

    it('un privilegio di classe con una totm (Furtività: target:condition:off-guard) non la tiene accesa', () => {
        const rogue = classes.find(c => c.name === 'Rogue')!;
        const facts = buildSheetFacts(recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 20 } as Character));
        expect(facts.rollOptions.has('target:condition:off-guard')).toBe(false);
    });
});
