/**
 * Un modificatore solo che nomina Percezione (o un'abilità) e iniziativa («–1 penalty to Perception checks and initiative rolls») diventa un buff
 * per selettore: sull'iniziativa vale una volta, qualunque sia la fonte (talento, privilegio, oggetto, talento fatto in casa). Gli effetti di
 * libreria sono in tranceEffects.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { processFeatFlatModifiers } from './recalcModifiers';
import type { ActiveRule } from './activeRules';
import { calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills, getInitiativeMod, getPerceptionMod } from './sheetStats';
import { getInitiativeCheck } from './initiativeSkill';
import { getArmorPenalties } from './armorPenalties';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';

const none = calculateConditionPenalties([]);
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
} as unknown as Character);

/** La scheda con le FlatModifier date, come se le scrivesse un talento vero (il lettore dei talenti ne fa i buff) */
const withFeatRules = (...rules: Array<Record<string, unknown>>): Character => {
    const feat = getFeats().find(f => f.name === 'Toughness')!;
    return processFeatFlatModifiers(build(), rules.map(rule => ({
        rule: { key: 'FlatModifier', ...rule }, source: { kind: 'feat', id: feat.id, name: feat.name, slug: 'toughness' }, selections: {},
    }) as unknown as ActiveRule));
};
const initiative = (c: Character) => getInitiativeMod(c, none) - getInitiativeMod(build(), none);
const stealthInitiative = (c: Character) => {
    const of = (sheet: Character) => getInitiativeCheck(sheet, getPerceptionMod(sheet, none), calculateSkills(sheet, none, getArmorPenalties(0, null)), 'stealth').modifier;
    return of(c) - of(build());
};

describe('talento che nomina Percezione e iniziativa', () => {
    it.each([['penalità', -1], ['bonus senza tipo', 1]])('%s: sull\'iniziativa conta una volta', (_label, value) => {
        const c = withFeatRules({ selector: ['perception', 'initiative'], value });
        expect(getPerceptionMod(c, none) - getPerceptionMod(build(), none)).toBe(value);
        expect(initiative(c)).toBe(value);
    });

    it('con un\'abilità per l\'iniziativa resta, una volta sola', () => {
        expect(stealthInitiative(withFeatRules({ selector: ['perception', 'initiative'], value: -1 }))).toBe(-1);
    });

    it('«tutte le prove di abilità e iniziativa»: con un\'abilità per l\'iniziativa conta una volta', () => {
        const c = withFeatRules({ selector: ['skill-check', 'initiative'], value: -1 });
        expect(stealthInitiative(c)).toBe(-1);
        expect(initiative(c)).toBe(-1);
    });

    it('due modificatori diversi della stessa fonte si sommano', () => {
        // Clockwork Cloak nella forma di un talento: -4 a Percezione, +2 all'iniziativa
        expect(initiative(withFeatRules({ selector: 'perception', value: -4 }, { selector: 'initiative', value: 2 }))).toBe(-2);
    });
});

describe('talento fatto in casa con lo stesso numero su Percezione e iniziativa', () => {
    const feat = (effects: CustomEffect[]): CustomFeat => ({ id: 'custom:twin-feat', name: 'Twin Feat', description: '', traits: ['general'], effects, actionType: 'passive', level: 1, timesTakable: 1, requirements: [] });
    const withCustom = (effects: CustomEffect[]) => {
        setCustomPack({ ...emptyCustomPack(), feats: [feat(effects)] });
        return build({ feats: [{ featId: 'custom:twin-feat', level: 1, source: 'general' }] as Character['feats'] });
    };

    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
        resetCustomPackCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

    it('-1 senza tipo scritto sulle due voci: sull\'iniziativa conta una volta', () => {
        const c = withCustom([{ kind: 'bonus', target: 'perception', bonusType: 'untyped', value: -1 }, { kind: 'bonus', target: 'initiative', bonusType: 'untyped', value: -1 }]);
        expect(initiative(c)).toBe(-1);
    });

    it('solo iniziativa: si applica come prima', () => {
        expect(initiative(withCustom([{ kind: 'bonus', target: 'initiative', bonusType: 'untyped', value: 1 }]))).toBe(1);
    });
});
