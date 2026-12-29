import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import {
    computeDependentToggleAtoms, computeRequiredToggleAtoms, dependentToggleAtoms, requiredToggleAtoms, type FoundryRuleElement,
} from './activeRules';
import { getEffectiveToggles, registerDependentToggleResolver, registerRequiredToggleResolver, setSituationToggle } from './situationalToggles';

// SF2 basse J1. Rilievo 1: più regole RollOption con la stessa `option` (sorgenti diverse) sono un «oppure», non un «e»:
// i requisiti e la cascata di spegnimento ragionano sul gruppo. Rilievo 2: rage, stati di classe e condizioni passano
// dallo stesso blocco finale (dipendenti se si spegne, requisiti se si accende).

const toggle = (option: string, predicate?: unknown): FoundryRuleElement => ({ key: 'RollOption', option, toggleable: true, ...(predicate === undefined ? {} : { predicate }) });
// Atomi di tipo «toggle» per classifyAtom (self:…): servono anche senza una regola che li dichiari come option
const A = 'self:toggle-a', B = 'self:toggle-b', C = 'self:toggle-c', D = 'self:toggle-d';

describe('requisiti con più regole per la stessa option (oppure)', () => {
    it('gruppo con una regola senza predicato: nessun requisito', () => {
        const rules = [toggle('x', [A]), toggle('x')];
        expect(computeRequiredToggleAtoms(rules, new Set(), 'x')).toEqual([]);
    });
    it('una sola regola con predicato: i suoi atomi toggle mancanti (comportamento di prima)', () => {
        expect(computeRequiredToggleAtoms([toggle('x', [A, B])], new Set(), 'x')).toEqual([A, B]);
        expect(computeRequiredToggleAtoms([toggle('x', [A, B])], new Set([A]), 'x')).toEqual([B]);
    });
    it('regole alternative: solo gli atomi mancanti della regola con meno mancanti', () => {
        const rules = [toggle('x', [A, D]), toggle('x', [B, C])];
        expect(computeRequiredToggleAtoms(rules, new Set([B]), 'x')).toEqual([C]);
    });
    it('alternative ugualmente vicine (stesso numero di mancanti, atomi diversi): non si accende nulla d\'ufficio, sceglie il giocatore', () => {
        expect(computeRequiredToggleAtoms([toggle('x', [A]), toggle('x', [B])], new Set(), 'x')).toEqual([]);
        expect(computeRequiredToggleAtoms([toggle('x', [A, B]), toggle('x', [C, D])], new Set(), 'x')).toEqual([]);
        // una alternativa più vicina vince, anche se un\'altra è appena più lontana
        expect(computeRequiredToggleAtoms([toggle('x', [A, B]), toggle('x', [C])], new Set(), 'x')).toEqual([C]);
        // alternative con gli stessi mancanti non sono ambigue
        expect(computeRequiredToggleAtoms([toggle('x', [A]), toggle('x', [A, 'target:enemy'])], new Set(), 'x')).toEqual([A]);
    });
    it('una regola già soddisfatta (tutti i toggle accesi) annulla ogni requisito', () => {
        const rules = [toggle('x', [A]), toggle('x', [B, C])];
        expect(computeRequiredToggleAtoms(rules, new Set([A]), 'x')).toEqual([]);
    });
    it('option senza predicato in nessuna regola, o senza regole: nessun requisito', () => {
        expect(computeRequiredToggleAtoms([toggle('x')], new Set(), 'x')).toEqual([]);
        expect(computeRequiredToggleAtoms([toggle('y', [A])], new Set(), 'x')).toEqual([]);
    });
});

describe('cascata di spegnimento con più regole per la stessa option (oppure)', () => {
    it('una sola regola che cita l\'atomo: il dipendente acceso si spegne (comportamento di prima)', () => {
        expect(computeDependentToggleAtoms([toggle('x', [A])], new Set(['x', A]), A)).toEqual(['x']);
        expect(computeDependentToggleAtoms([toggle('x', [A])], new Set([A]), A)).toEqual([]);   // x spento: niente da spegnere
        expect(computeDependentToggleAtoms([toggle('x', [A])], new Set(['x', B]), B)).toEqual([]);   // non cita B
    });
    it('regole alternative: resta acceso finché un\'altra regola è soddisfatta; si spegne quando cadono tutte', () => {
        const rules = [toggle('x', [A]), toggle('x', [B])];
        expect(computeDependentToggleAtoms(rules, new Set(['x', B]), A)).toEqual([]);
        expect(computeDependentToggleAtoms(rules, new Set(['x']), A)).toEqual(['x']);
    });
    it('l\'atomo appena spento conta come non soddisfatto anche se ancora presente tra i toggle', () => {
        expect(computeDependentToggleAtoms([toggle('x', [A, B])], new Set(['x', A, B]), A)).toEqual(['x']);
    });
    it('una regola senza predicato nel gruppo: il toggle non dipende da nessun atomo', () => {
        expect(computeDependentToggleAtoms([toggle('x'), toggle('x', [A])], new Set(['x', A]), A)).toEqual([]);
    });
    it('regola con più atomi: ne basta uno spento per farla cadere', () => {
        expect(computeDependentToggleAtoms([toggle('x', [A, B])], new Set(['x', A, B]), B)).toEqual(['x']);
    });
});

// Caso reale: Ostentatious Arrival (Summoner) e Explosive Arrival (Wizard) danno entrambi l'opzione `arrival-damage`,
// ciascuna col proprio predicato spellshape:*-arrival.
const fighter = classes.find(c => c.name === 'Fighter')!;
const barbarian = classes.find(c => c.name === 'Barbarian')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const OST = 'spellshape:ostentatious-arrival', EXP = 'spellshape:explosive-arrival', DAMAGE = 'arrival-damage';

describe('Ostentatious Arrival + Explosive Arrival: arrival-damage', () => {
    const build = (): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 6, ancestryId: human,
        feats: [feat('Ostentatious Arrival', 6), feat('Explosive Arrival', 6)],
        activeToggles: [OST, EXP, DAMAGE],
    } as Character);

    it('spegnere solo un\'origine lascia arrival-damage acceso; spegnere anche l\'altra lo spegne', () => {
        const first = setSituationToggle(build(), OST, false);
        expect(first.activeToggles).toEqual(expect.arrayContaining([EXP, DAMAGE]));
        expect(first.activeToggles).not.toContain(OST);
        const second = setSituationToggle(first, EXP, false);
        expect(second.activeToggles ?? []).toEqual([]);
    });
    it('vale anche nell\'altro ordine', () => {
        const first = setSituationToggle(build(), EXP, false);
        expect(first.activeToggles).toEqual(expect.arrayContaining([OST, DAMAGE]));
        expect(setSituationToggle(first, OST, false).activeToggles ?? []).toEqual([]);
    });
    it('accendere arrival-damage con le origini spente non accende nessuna origine (alternative ambigue: la sceglie il giocatore)', () => {
        const ch = setSituationToggle({ ...build(), activeToggles: [] }, DAMAGE, true);
        expect((ch.activeToggles ?? []).filter(t => t.startsWith('spellshape:'))).toEqual([]);
        // senza un'origine il toggle non ha effetto: il ricalcolo lo riconcilia e lo toglie
        expect(recalculateCharacter(ch).activeToggles ?? []).toEqual([]);
    });
    it('con un\'origine già accesa accendere arrival-damage non tocca le altre', () => {
        const ch = setSituationToggle({ ...build(), activeToggles: [EXP] }, DAMAGE, true);
        expect(ch.activeToggles).toEqual([EXP, DAMAGE]);
        expect(recalculateCharacter(ch).activeToggles).toEqual([EXP, DAMAGE]);
    });
});

// Rilievo 2: i rami rage / stati di classe / condizioni di setSituationToggle ritornavano prima del blocco finale.
describe('cascata e requisiti anche per rage, stati di classe e condizioni', () => {
    afterEach(() => {
        // ripristina i resolver veri dopo i test che li sostituiscono
        registerDependentToggleResolver(dependentToggleAtoms);
        registerRequiredToggleResolver(requiredToggleAtoms);
    });

    it('rage (caso reale, Guard\'s Fury): `guards-fury-adjacent` richiede self:effect:rage; spegnere l\'ira lo spegne', () => {
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: barbarian.id, level: 6, ancestryId: human,
            feats: [feat('Ulfen Guard Dedication', 2), feat('Guard\'s Fury', 4)],
        } as Character);
        const raging = setSituationToggle(base, 'self:effect:rage', true);
        expect(getEffectiveToggles(raging).has('self:effect:rage')).toBe(true);
        const withToggle = setSituationToggle(raging, 'guards-fury-adjacent', true);
        expect(withToggle.activeToggles).toContain('guards-fury-adjacent');
        const calm = setSituationToggle(withToggle, 'self:effect:rage', false);
        expect(getEffectiveToggles(calm).has('self:effect:rage')).toBe(false);
        expect(calm.activeToggles ?? []).not.toContain('guards-fury-adjacent');
    });

    it('condizione: togliere Frightened spegne il toggle che la richiede; accendere la condizione applica i requisiti', () => {
        const withCondition = setSituationToggle(createEmptyCharacter() as Character, 'self:condition:frightened', true);
        expect(withCondition.conditions?.length).toBe(1);
        const rules = [toggle('toggle-on-fright', ['self:condition:frightened']), toggle('self:condition:frightened', [A])];
        registerDependentToggleResolver((c, atom) => computeDependentToggleAtoms(rules, getEffectiveToggles(c), atom));
        registerRequiredToggleResolver((c, atom) => computeRequiredToggleAtoms(rules, getEffectiveToggles(c), atom));
        const armed = { ...withCondition, activeToggles: ['toggle-on-fright'] };
        const off = setSituationToggle(armed, 'self:condition:frightened', false);
        expect(off.conditions ?? []).toEqual([]);
        expect(off.activeToggles ?? []).not.toContain('toggle-on-fright');
        // accendere la condizione accende i toggle che la sua regola richiede (A)
        const on = setSituationToggle(createEmptyCharacter() as Character, 'self:condition:frightened', true);
        expect(on.activeToggles).toContain(A);
    });

    it('stato di classe (Panache): spegnerlo spegne i toggle che lo richiedono; accenderlo applica i requisiti', () => {
        const swash = classes.find(c => c.name === 'Swashbuckler')!;
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: swash.id, level: 3, ancestryId: human } as Character);
        const rules = [toggle('needs-panache', ['self:effect:panache']), toggle('self:effect:panache', [A])];
        registerDependentToggleResolver((c, atom) => computeDependentToggleAtoms(rules, getEffectiveToggles(c), atom));
        registerRequiredToggleResolver((c, atom) => computeRequiredToggleAtoms(rules, getEffectiveToggles(c), atom));
        const on = setSituationToggle(base, 'self:effect:panache', true);
        expect(getEffectiveToggles(on).has('self:effect:panache')).toBe(true);
        expect(on.activeToggles).toContain(A);
        const armed = { ...on, activeToggles: [...(on.activeToggles ?? []), 'needs-panache'] };
        const off = setSituationToggle(armed, 'self:effect:panache', false);
        expect(getEffectiveToggles(off).has('self:effect:panache')).toBe(false);
        expect(off.activeToggles ?? []).not.toContain('needs-panache');
    });
});
