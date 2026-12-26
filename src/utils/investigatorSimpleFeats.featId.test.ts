import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import * as simple from './investigatorSimpleFeats';
import * as pursue from './investigatorPursueALead';
import * as devise from './investigatorDeviseStratagem';
import * as vials from './investigatorVials';

/**
 * I rilevatori dei talenti dell'Investigatore (investigatorSimpleFeats, investigatorPursueALead, investigatorDeviseStratagem, investigatorVials)
 * riconoscono il talento salvato sia per slug sia per _id Foundry (AGENTS.md «Feat / item identifiers»). Tabella nome → slug ricavata dal
 * SORGENTE (i letterali tra apici nel corpo di ogni rilevatore che controlla un talento, indipendente dalla forma
 * `hasEffectiveFeat(character, 'slug')` / `getEffectiveFeats(…).some(f => f.featId === 'slug')`): nessun elenco a mano; gli _id si prendono dai
 * dati (`getFeatById(slug).rawId`), mai scritti a mano. Modello: fighterSimpleFeats.featId.test.ts.
 */
type Module = Record<string, unknown>;
const MODULES: Array<[string, Module]> = [
    ['investigatorSimpleFeats.ts', simple], ['investigatorPursueALead.ts', pursue], ['investigatorDeviseStratagem.ts', devise],
];
const unescape = (s: string) => s.replace(/\\(.)/g, '$1');
const literalsOf = (text: string) => [...text.matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)].map(m => unescape(m[1] ?? m[2]));

interface Detector { file: string; name: string; literals: string[]; slug?: string }
const DETECTORS: Detector[] = MODULES.flatMap(([file, mod]) => {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    return [...source.matchAll(/export function ((?:has\w+|detectivesReadinessApplies))\(character: Character\): boolean \{((?:(?!\n\})[\s\S])*)\n\}/g)]
        .filter(m => /hasEffectiveFeat\(character,|getEffectiveFeats\(character\)\.some/.test(m[2]) && typeof mod[m[1]] === 'function')
        .map(m => {
            const literals = literalsOf(m[2]).filter(l => !/^character$/.test(l));
            return { file, name: m[1], literals, slug: literals.find(l => !!getFeatById(l)) };
        });
});

/**
 * Letterali di talento che NON sono nei dati, in tutte le chiamate `hasEffectiveFeat(character, …)` dei quattro file:
 *  - `whodunnit`: forma senza punto interrogativo tenuta per le schede salvate in passato (lo slug del loader e' «whodunnit?»).
 * (`investigator-expertise` non c'e' piu': e' un privilegio di classe del 9°, la regola e' solo `level >= 9`.)
 */
const KNOWN_NOT_IN_DATA = ['whodunnit'];

const investigatorId = getClassIdByName('Investigator')!;
const base = (level = 20): Character => ({ ...createEmptyCharacter(), classId: investigatorId, level }) as Character;
const withFeat = (featId: string, level = 20, entryLevel = 1, extra: Partial<CharacterFeat> = {}): Character =>
    ({ ...base(level), feats: [{ featId, level: entryLevel, source: 'class' as const, ...extra }] }) as Character;
const rawIdOf = (slug: string) => getFeatById(slug)!.rawId!;
const call = (d: Detector, c: Character): boolean => (MODULES.find(([f]) => f === d.file)![1][d.name] as (c: Character) => boolean)(c);

describe('Investigatore: i rilevatori riconoscono slug e _id Foundry', () => {
    it('la tabella ricavata dai sorgenti copre i rilevatori esportati dei tre file', () => {
        const byFile = (f: string) => DETECTORS.filter(d => d.file === f).length;
        expect(byFile('investigatorSimpleFeats.ts')).toBe(45); // 38 casi dell'audit featSlugOnly + 7 che avevano gia' un _id scritto a mano
        expect(byFile('investigatorPursueALead.ts')).toBe(8);
        expect(byFile('investigatorDeviseStratagem.ts')).toBe(6); // 5 has* + detectivesReadinessApplies
        // ogni rilevatore esportato che controlla un talento e' stato trovato
        for (const [file, mod] of MODULES) {
            const found = new Set(DETECTORS.filter(d => d.file === file).map(d => d.name));
            const exportedFeatDetectors = Object.keys(mod).filter(n => found.has(n));
            expect(exportedFeatDetectors.sort()).toEqual([...found].sort());
        }
    });

    it('ogni rilevatore ha almeno un letterale che e\' un talento dei dati', () => {
        expect(DETECTORS.filter(d => !d.slug).map(d => `${d.file}:${d.name}`)).toEqual([]);
    });

    it('i letterali di talento che non sono nei dati sono solo quelli noti (whodunnit)', () => {
        const unknown = new Set<string>();
        for (const file of ['investigatorSimpleFeats.ts', 'investigatorPursueALead.ts', 'investigatorDeviseStratagem.ts', 'investigatorVials.ts']) {
            const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
            for (const call of source.matchAll(/hasEffectiveFeat\(character, ([^)]*)\)/g)) {
                for (const lit of literalsOf(call[1])) if (!getFeatById(lit)) unknown.add(lit);
            }
        }
        expect([...unknown].sort()).toEqual(KNOWN_NOT_IN_DATA);
    });

    it.each(DETECTORS.map(d => [`${d.file}:${d.name}`, d] as const))('%s: salvato per _id Foundry (dai dati) → true; per slug → true; assente / altro talento → false', (_n, d) => {
        const slug = d.slug!;
        expect(call(d, withFeat(rawIdOf(slug))), 'con l\'_id').toBe(true);
        expect(call(d, withFeat(slug)), 'con lo slug').toBe(true);
        expect(call(d, base()), 'senza il talento').toBe(false);
        expect(call(d, withFeat('altro-talento-inesistente')), 'con un altro talento').toBe(false);
    });

    it('Whodunnit?: riconosciuto anche con la forma legacy senza punto interrogativo (schede salvate in passato)', () => {
        expect(getFeatById('whodunnit?')).toBeTruthy();
        expect(simple.hasWhodunnit(withFeat('whodunnit?'))).toBe(true);
        expect(simple.hasWhodunnit(withFeat('whodunnit'))).toBe(true);
        expect(simple.hasWhodunnit(withFeat(rawIdOf('whodunnit?')))).toBe(true);
    });

    it('gli _id che le vecchie versioni scrivevano a mano: quelli veri dei dati (nessuna perdita) e quelli finti (nessun talento li ha)', () => {
        const real: Array<[string, string]> = [
            ['pIHjH1x0AVtiX5Tv', 'that\'s-odd'], ['5cYFHKQK6OZCwavI', 'detective\'s-readiness'], ['hYu6XxARNJYdf8Qe', 'scalpel\'s-point'],
            ['yTUIiE9LXBZaA7aG', 'whodunnit?'], ['iKUtl2RCemX9NXOu', 'empiricist\'s-eye'], ['SwkIcrtHO60FkhEH', 'make-\'em-sweat'],
            ['w4dijKncXx0ssBOQ', 'everyone\'s-a-suspect'], ['yPWNbTqOIKdkwaVq', 'takedown-expert'], ['3geVePXUZELDVQZG', 'strategic-repose'],
            ['gyrIwJN0CTPp08em', 'certain-stratagem'], ['CAk1NNG4aO0VuHnZ', 'ongoing-strategy'], ['0FNLI8APwj9NsBDa', 'alchemical-discoveries'],
            ['Tu1hOEr6Ko9Df54L', 'athletic-strategist'],
        ];
        const wrong = real.filter(([id, slug]) => getFeatById(id)?.id !== slug).map(([id, slug]) => `${id} (${slug}) → ${getFeatById(id)?.id ?? 'nessun talento'}`);
        expect(wrong).toEqual([]);
        // l'_id inventato per «Investigator Expertise»: non e' di nessun talento
        expect(getFeatById('PFvB79O2VFdiAeSj')).toBeUndefined();
    });

    it('un talento sopra il livello del PG non conta né con _id né con slug; slot archetype con Archetipo Gratuito spento no, con acceso sì', () => {
        expect(simple.hasKnownWeaknesses(withFeat('known-weaknesses', 1, 2))).toBe(false);
        expect(simple.hasKnownWeaknesses(withFeat(rawIdOf('known-weaknesses'), 1, 2))).toBe(false);
        expect(simple.hasKnownWeaknesses(withFeat('known-weaknesses', 2, 2))).toBe(true);
        const slotted = (featId: string, freeArchetype: boolean): Character => ({
            ...withFeat(featId, 20, 2, { slotType: 'archetype' }),
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        }) as Character;
        for (const id of ['read-the-dust', rawIdOf('read-the-dust')]) {
            expect(simple.hasReadTheDust(slotted(id, false))).toBe(false);
            expect(simple.hasReadTheDust(slotted(id, true))).toBe(true);
        }
    });

    describe('effetti che si accendono con il talento salvato per slug o per _id', () => {
        const investigator = (feats: CharacterFeat[], over: Partial<Character> = {}): Character => ({
            ...base(5), investigatorMethodology: 'alchemical-sciences',
            abilityScores: { str: 10, dex: 14, con: 10, int: 18, wis: 10, cha: 10 }, feats, ...over,
        }) as Character;
        const feat = (featId: string, level = 1): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class' });
        const forms = (slug: string): string[] => [slug, rawIdOf(slug)];

        it('Strategic Repose / Certain Stratagem / Ongoing Strategy: modificatori di Strike (Devise a Stratagem)', () => {
            const weapon = { traits: ['agile'], range: null };
            for (const [slug, id] of [
                ['strategic-repose', 'investigator:strategic-repose'],
                ['certain-stratagem', 'investigator:certain-stratagem:damage'],
                ['ongoing-strategy', 'investigator:ongoing-strategy:damage'],
            ] as const) {
                for (const form of forms(slug)) {
                    expect(devise.getStratagemStrikeModifiers(investigator([feat(form)]), weapon).map(m => m.id), `${slug} come ${form}`).toContain(id);
                }
                expect(devise.getStratagemStrikeModifiers(investigator([]), weapon).map(m => m.id)).not.toContain(id);
            }
        });

        it('Takedown Expert: un\'arma del gruppo clava a una mano usa Int; nodo situazionale «nonlethal»', () => {
            const club = { traits: [], range: null, group: 'club', hands: 1 };
            for (const form of forms('takedown-expert')) {
                expect(devise.getStratagemStrikeModifiers(investigator([feat(form)]), club).length, form).toBeGreaterThan(0);
                expect(vials.getInvestigatorSituationalModifiers(investigator([feat(form)])).map(m => m.id), form).toEqual(['investigator:takedown-expert:nonlethal']);
            }
            expect(devise.getStratagemStrikeModifiers(investigator([]), club)).toEqual([]);
        });

        it('Detective\'s Readiness: il bonus di Pursue a Lead vale anche per i tiri salvezza (1 con, 0 senza)', () => {
            for (const form of forms('detective\'s-readiness')) {
                expect(pursue.getInvestigationBonusWithReadiness(investigator([feat(form)]), 'save'), form).toBe(1);
                expect(devise.detectivesReadinessApplies(investigator([feat(form)])), form).toBe(true);
            }
            expect(pursue.getInvestigationBonusWithReadiness(investigator([]), 'save')).toBe(0);
        });

        it('Just One More Thing: bonus 1 sotto il 9° livello, 2 dal 9° (Investigator Expertise e\' un privilegio di classe del 9°)', () => {
            for (const form of forms('just-one-more-thing')) {
                const at = (level: number) => vials.getInvestigatorSituationalModifiers(investigator([feat(form)], { level })).find(m => m.id === 'investigator:just-one-more-thing');
                expect(at(5)?.bonus, form).toBe(1);
                expect(at(9)?.bonus, form).toBe(2);
            }
            expect(pursue.getPursueALeadBonus(investigator([], { level: 8 }))).toBe(1);
            expect(pursue.getPursueALeadBonus(investigator([], { level: 9 }))).toBe(2);
            expect(devise.getPursueALeadBonus(investigator([], { level: 9 }))).toBe(2);
        });

        it('Athletic Strategist: bonus Int al posto di Str; Alchemical Discoveries: formule extra (2 per livello invece di 1)', () => {
            for (const form of forms('athletic-strategist')) expect(vials.getAthleticStrategistBonus(investigator([feat(form)])), form).toBe(4);
            expect(vials.getAthleticStrategistBonus(investigator([]))).toBe(0);
            // livello 5: 2 + 4 * (1 senza, 2 con Alchemical Discoveries)
            expect(vials.getInvestigatorFormulaAllowance(investigator([]))).toBe(6);
            for (const form of forms('alchemical-discoveries')) {
                expect(vials.hasAlchemicalDiscoveries(investigator([feat(form)])), form).toBe(true);
                expect(vials.getInvestigatorFormulaAllowance(investigator([feat(form)])), form).toBe(10);
            }
        });
    });
});
