/**
 * Aure che raggiungono anche chi le emana con un modificatore numerico:
 *  - La Stella Cava (+1 oggetto a Occultismo) e Nodo del Demone (-1 status ai TS su Volontà): il portatore è sempre dentro la propria emanazione,
 *    senza attivazione né scelta né condizione -> sempre accesi finché l'oggetto è indossato e investito (nessuna spunta);
 *  - Overwatch Dedication (talento): +2 circostanza all'iniziativa con la spunta «campo di sorveglianza»;
 *  - l'aura è un buff a parte (`:aura`): si cumula per tipo con le FlatModifier dell'oggetto stesso.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, getGear } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { calculateSavingThrow } from './pf2e-math';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';
import { getInitiativeCheck } from './initiativeSkill';
import { ALWAYS_ON_SELF_AURAS } from './auraSelfEffects';

const fighter = classes.find(c => c.name === 'Fighter')!;
const wear = (name: string, extra: Record<string, unknown> = {}, base: Partial<Character> = {}): Character => {
    const g = getGear().find(e => e.name === name)!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 10, ...base, equipment: [{ id: g.id, name, bulk: 1, worn: true, invested: true, ...extra }] } as Character);
};
const occultism = (c: Character) => {
    const penalties = calculateConditionPenalties(getEffectiveConditions(c));
    return calculateSkills(c, penalties, getArmorPenalties(0, null)).find(s => s.id === 'occultism')!.modifier;
};
const naked = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 10 } as Character);

describe('aure sempre accese del portatore', () => {
    it('elenco rivisto: Nodo del Demone e La Stella Cava', () => {
        expect([...ALWAYS_ON_SELF_AURAS].sort()).toEqual(['demons-knot', 'the-hollow-star']);
    });

    it('La Stella Cava: +1 oggetto a Occultismo finché è indossata e investita, nessuna spunta', () => {
        const on = wear('The Hollow Star');
        expect(occultism(on) - occultism(naked)).toBe(1);
        expect(collectSituationalEffects(on).groups.some(g => g.toggle === 'self:effect:the-hollow-star')).toBe(false);
        const stowed = wear('The Hollow Star', { worn: false, invested: false });
        expect(occultism(stowed)).toBe(occultism(naked));
    });

    it("Nodo del Demone: -1 status al TS su Volontà del portatore sempre, altri TS invariati, nessuna spunta", () => {
        const on = wear("Demon's Knot");
        expect(calculateSavingThrow(on, 'will') - calculateSavingThrow(naked, 'will')).toBe(-1);
        expect(calculateSavingThrow(on, 'fortitude')).toBe(calculateSavingThrow(naked, 'fortitude'));
        expect(collectSituationalEffects(on).groups.some(g => g.toggle === 'self:effect:demons-knot')).toBe(false);
        // non indossato/investito: nulla
        expect(calculateSavingThrow(wear("Demon's Knot", { worn: false, invested: false }), 'will')).toBe(calculateSavingThrow(naked, 'will'));
    });

    it("l'aura è un buff a parte (suffisso :aura), distinto dai buff propri dell'oggetto", () => {
        const on = wear('The Hollow Star');
        const mine = (on.buffs ?? []).filter(b => b.source === 'equipment:The Hollow Star');
        expect(mine.length).toBeGreaterThan(0);
        expect(mine.every(b => b.id.endsWith(':aura'))).toBe(true);
    });
});

describe('aura di un talento: Overwatch Dedication', () => {
    const feat = getFeats().find(f => f.name === 'Overwatch Dedication')!;
    const entry = { featId: feat.rawId || feat.id, level: 2, source: 'class' } as CharacterFeat;
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 6, feats: [entry] } as Character);
    const initiative = (c: Character) => getInitiativeCheck(c, getPerceptionMod(c, calculateConditionPenalties(getEffectiveConditions(c))), []).modifier;

    it('con la spunta accesa +2 circostanza all\'iniziativa, spenta torna com\'era', () => {
        const off = base;
        const on = recalculateCharacter(setSituationToggle(base, 'self:effect:overwatch-field', true));
        expect(initiative(on) - initiative(off)).toBe(2);
        expect((on.buffs ?? []).filter(b => b.selector === 'initiative' && b.type === 'circumstance' && b.bonus === 2)).toHaveLength(1);
        expect(initiative(recalculateCharacter(setSituationToggle(on, 'self:effect:overwatch-field', false)))).toBe(initiative(off));
    });
});
