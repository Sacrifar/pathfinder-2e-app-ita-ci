/**
 * Zerk: gli stadi sono effetti della libreria, così restano sulla scheda anche quando l'ultima dose è finita.
 * «Saving Throw Fortitude DC 20, Maximum Duration 1 hour. Stage 1 +2 item bonus to Perception rolls for initiative, and if you have an addiction to
 * zerk, your melee weapon and unarmed attacks deal an extra 2 damage during the first round of a combat encounter (1 minute). Stage 2 Drained 1
 * (1 hour)». Player Core, «Damage and Conditions» (p. 430): le condizioni durano la loro durata normale («you remain drained after the affliction ends»).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getConditions, getGear } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { effectNameIt, getEffectByName, type EffectDef } from '../data/effectLibrary';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect } from './effectInstances';
import { activateLibraryEffect, libraryEffectCounter } from './compositionDuration';
import { deactivateEffect } from './effectActivation';
import { listOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { calculateConditionPenalties, getConditionSlug, getEffectiveConditions } from './conditionModifiers';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { getInitiativeCheck } from './initiativeSkill';
import { getArmorPenalties } from './armorPenalties';
import { localizeSourceName } from './sourceNameLabel';
import { applyEncounterEndEffects, tickTurnEffects } from './turnEffects';

const none = calculateConditionPenalties([]);
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
} as unknown as Character);
const stage = (n: 1 | 2): EffectDef => getEffectByName(`Zerk (Stage ${n})`)!;
const switchOn = (c: Character, n: 1 | 2): Character => recalculateCharacter(activateLibraryEffect(c, createActiveEffect(stage(n), `zerk-${n}`)));
const cards = (c: Character) => (c.activeEffects ?? []).map((e: ActiveEffect) => e.effectId);
/** L'iniziativa tirata con quella statistica, senza spunte: la strada di useInitiativeRoll */
const initiative = (c: Character, stat: string) => {
    clearArmedModifiers();
    const { modifier, selectors, existingBonuses } = getInitiativeCheck(c, getPerceptionMod(c, none), calculateSkills(c, none, getArmorPenalties(0, null)), stat);
    return applyArmedModifiers(selectors, modifier, existingBonuses).modifier;
};
const drained = (c: Character) => getEffectiveConditions(c).filter(x => getConditionSlug(x.id) === 'drained').map(x => x.value);
const drainedCondition = (value: number) => ({ id: getConditions().find(c => c.name === 'Drained')!.id, value });
const zerkTicks = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source.startsWith('Zerk'));
const zerkItem = (): EquippedItem => {
    const gear = getGear().find(g => g.name === 'Zerk')!;
    return { id: gear.id, instanceId: 'i-zerk', name: 'Zerk', bulk: 0, quantity: 1 } as unknown as EquippedItem;
};

afterEach(() => clearArmedModifiers());

describe('Zerk: effetti della libreria', () => {
    it('due stadi, suggeriti a chi ha lo Zerk, con il nome italiano; lo stadio 1 dura 10 round, lo stadio 2 resta scritto', () => {
        for (const n of [1, 2] as const) {
            expect(stage(n).sources).toEqual([{ kind: 'item', name: 'Zerk' }]);
            expect(effectNameIt(stage(n))).toBe(`Zerk (Stadio ${n})`);
        }
        expect([stage(1).duration, stage(2).duration]).toEqual(['1 minutes', '1 hours']);
        expect([libraryEffectCounter(stage(1)), libraryEffectCounter(stage(2))]).toEqual([{ rounds: 10 }, undefined]);
        expect(switchOn(build(), 1).activeEffects![0].roundsRemaining).toBe(10);
    });

    it('la dose nello zaino da sola non dà nessuna spunta: il bonus è dello stadio che si accende', () => {
        expect(zerkTicks(build({ equipment: [zerkItem()] }))).toEqual([]);
    });
});

describe('Zerk, stadio 1', () => {
    it('+2 di oggetto all\'iniziativa con la Percezione, senza spunte; niente con la Furtività', () => {
        const [plain, on] = [build(), switchOn(build(), 1)];
        expect([initiative(on, 'perception') - initiative(plain, 'perception'), initiative(on, 'stealth') - initiative(plain, 'stealth')]).toEqual([2, 0]);
        expect(zerkTicks(on).filter(m => m.selectors.some(s => s.startsWith('initiative')))).toEqual([]);
    });

    it('resta acceso quando l\'ultima dose esce dall\'inventario', () => {
        const on = switchOn(build({ equipment: [zerkItem()] }), 1);
        const without = recalculateCharacter({ ...on, equipment: [] });
        expect(initiative(without, 'perception') - initiative(build(), 'perception')).toBe(2);
        expect(zerkTicks(without).some(m => m.conditions.includes('zerk:addicted-first-round'))).toBe(true);
    });

    it('la dipendenza è una spunta sui danni in mischia, +2, con il testo in EN e IT', () => {
        const [tick] = zerkTicks(switchOn(build(), 1));
        expect([tick.bonus, tick.selectors, tick.conditions]).toEqual([2, ['melee-damage'], ['zerk:addicted-first-round']]);
        expect(localizeSourceName(tick.source, 'it')).toBe('Zerk (Stadio 1)');
        for (const dict of [en, itDict]) expect((dict as Record<string, string>)['situational.situation.zerk:addicted-first-round']).toBeTruthy();
        setArmedModifier(tick, true);
        expect(applyArmedModifiers('damage', 10, []).modifier).toBe(12);
    });

    it('spento, il bonus se ne va', () => {
        const off = recalculateCharacter(deactivateEffect(switchOn(build(), 1), 'zerk-1'));
        expect(initiative(off, 'perception')).toBe(initiative(build(), 'perception'));
    });
});

describe('Zerk e «Svuota iniziativa»', () => {
    it('acceso per prepararsi allo scontro resta, col suo +2; dopo un tuo turno finisce con lo scontro', () => {
        const on = switchOn(build(), 1);
        const prepared = recalculateCharacter(applyEncounterEndEffects(on));
        expect(initiative(prepared, 'perception') - initiative(build(), 'perception')).toBe(2);
        expect(cards(recalculateCharacter(applyEncounterEndEffects(tickTurnEffects(on))))).toEqual([]);
    });
});

describe('Zerk, stadio 2: Prosciugato 1', () => {
    it('sostituisce lo stadio 1, mette Prosciugato 1 tra le condizioni e toglie i PF massimi (livello × 1)', () => {
        const first = switchOn(build(), 1);
        const second = switchOn(first, 2);
        expect(cards(second)).toEqual([stage(2).id]);
        expect(drained(second)).toEqual([1]);
        expect(second.conditions).toEqual([drainedCondition(1)]);
        expect(second.hitPoints.max).toBe(build().hitPoints.max - 8);
        expect(initiative(second, 'perception')).toBe(initiative(build(), 'perception'));
        expect(zerkTicks(second)).toEqual([]);
    });

    it('Prosciugato resta quando l\'effetto finisce, e tolto a mano non torna anche se l\'effetto è ancora acceso', () => {
        const second = switchOn(build(), 2);
        expect(drained(recalculateCharacter(deactivateEffect(second, 'zerk-2')))).toEqual([1]);
        expect(drained(recalculateCharacter({ ...second, conditions: [] }))).toEqual([]);
    });

    it('chi è già Prosciugato 2 resta a 2 (vale il più alto), senza una seconda condizione', () => {
        const second = switchOn(build({ conditions: [drainedCondition(2)] }), 2);
        expect(second.conditions).toEqual([drainedCondition(2)]);
    });

    it('riacceso lo stadio 1, lo stadio 2 lascia il posto', () => {
        expect(cards(switchOn(switchOn(build(), 2), 1))).toEqual([stage(1).id]);
    });
});
