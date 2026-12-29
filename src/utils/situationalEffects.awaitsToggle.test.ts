/**
 * Revisione della PR #748: quando una regola dietro due interruttori «aspetta» (non è una spunta di un tiro). Le regole finte entrano
 * dalla lettura delle regole attive (spy su `getActiveRules`, la suite gira con isolate:false); la RollOption dipendente è quella vera
 * di Stalwart Song (richiede la Posizione Tenace).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import * as activeRulesModule from './activeRules';
import { listOptionalRollModifiers } from './situationalEffects';

const realGetActiveRules = activeRulesModule.getActiveRules;
let spy: { mockRestore: () => void } | undefined;
/** Regole finte lette al posto di nessuna: ogni prova le riempie */
let fake: { name: string; predicate: unknown[]; selections?: Record<string, unknown> }[] = [];

beforeAll(() => {
    spy = vi.spyOn(activeRulesModule, 'getActiveRules').mockImplementation((character: Character, keys?: string[]) => {
        const out = realGetActiveRules(character, keys);
        if (!keys) {
            for (const [i, f] of fake.entries()) out.push({
                rule: { key: 'FlatModifier', selector: 'skill-check', type: 'status', value: 1, slug: `finta-${i}`, predicate: f.predicate },
                source: { kind: 'heritage', id: `finta-${i}`, name: f.name, slug: 'finta', level: 1 },
                selections: f.selections ?? {},
            });
        }
        return out;
    });
});
afterAll(() => { spy?.mockRestore(); });

const A = 'self:effect:finta-a';
const B = 'self:effect:finta-b';
/** La condizione sul tiro: senza, il bonus sarebbe fisso e non una spunta */
const ROLL = 'action:recall-knowledge';
const human = (level: number, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level, classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
} as Character);
const ticks = (c: Character, source: string) => listOptionalRollModifiers(c).filter(m => m.source === source).map(m => m.bonus);

describe('regole dietro due interruttori', () => {
    it('il controllo legge le scelte del talento, non il riferimento grezzo', () => {
        // controllo: senza la condizione sulla scelta la spunta c'è
        fake = [{ name: 'Finta', predicate: [A, B, ROLL] }];
        expect(ticks(human(5, { activeToggles: [A, B] }), 'Finta')).toEqual([1]);
        fake = [{ name: 'Finta', predicate: [A, B, ROLL, { not: 'self:trait:{item|flags.system.rulesSelections.t}' }], selections: { t: 'human' } }];
        expect(ticks(human(5, { activeToggles: [A, B] }), 'Finta')).toEqual([]);
    });

    it('due regole uguali: quella che vale non è scartata a favore della gemella che aspetta', () => {
        fake = [{ name: 'Gemella', predicate: [A, B, ROLL] }, { name: 'Gemella', predicate: [A, ROLL] }];
        expect(ticks(human(5, { activeToggles: [A] }), 'Gemella')).toEqual([1]);
        fake = [];
    });

    // La spunta dipendente resta salvata se il prerequisito cade senza passare dal pannello (la posizione tolta in un altro modo)
    it('RollOption col prerequisito spento: nessuna spunta, anche con la sua ancora accesa', () => {
        fake = [];
        const feat = getFeats().find(f => f.name === 'Stalwart Song')!;
        const singer = (activeToggles: string[]) => human(8, { feats: [{ featId: 'stalwart-defender-dedication', level: 2, source: 'class' }, { featId: feat.rawId || feat.id, level: 4, source: 'class' }], activeToggles } as Partial<Character>);
        expect(ticks(singer(['self:effect:tenacious-stance', 'stalwart-song']), 'Stalwart Song')).toEqual([2]);
        expect(ticks(singer(['stalwart-song']), 'Stalwart Song')).toEqual([]);
    });

    // Il prerequisito può venire dallo stato della scheda (la posizione del Monaco), non da una spunta salvata: la spunta che ne dipende resta
    it('RollOption il cui prerequisito è la posizione scelta sulla scheda: la spunta resta', () => {
        fake = [];
        const own = (name: string, level: number) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'class' }; };
        const monk = (activeMonkStance?: { stanceId: string }) => human(10, {
            classId: classes.find(c => c.name === 'Monk')!.id,
            feats: [own('Twisting Petal Stance', 1), own('Scattering in Spring', 8)],
            activeToggles: ['scattering-in-spring'],
            activeMonkStance,
        } as unknown as Partial<Character>);
        const onFeint = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Scattering in Spring' && m.selectors.includes('skill-deception'));
        expect(onFeint(monk({ stanceId: 'twisting-petal-stance' }))).toHaveLength(1);
        expect(onFeint(monk())).toHaveLength(0);
    });
});
