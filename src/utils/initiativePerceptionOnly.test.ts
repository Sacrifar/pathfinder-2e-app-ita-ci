/**
 * Bonus all'iniziativa legati alla Percezione: non valgono se l'iniziativa si tira con un'abilità.
 * Proximity Alert / Elven Instincts / Ambush Awareness: «+2 circumstance bonus to Perception checks made as initiative rolls»; Eye of Ozem: «to
 * initiative rolls when using Perception»; Overwatch Dedication: «When you roll Perception for initiative, you and allies within your overwatch
 * field receive a +2 circumstance bonus on your initiative rolls».
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { getInitiativeCheck } from './initiativeSkill';
import { getArmorPenalties } from './armorPenalties';
import { describeActiveEffect } from './effectDescribe';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const none = calculateConditionPenalties([]);
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
} as unknown as Character);
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' } as CharacterFeat);

const check = (c: Character, skill: string) => getInitiativeCheck(c, getPerceptionMod(c, none), calculateSkills(c, none, getArmorPenalties(0, null)), skill);
/** Il numero che si tira, con le spunte del talento (o dell'oggetto) accese: la stessa strada di useInitiativeRoll */
const rolled = (c: Character, skill: string, ticked?: string) => {
    clearArmedModifiers();
    listOptionalRollModifiers(c).filter(m => m.name === ticked).forEach(m => setArmedModifier(m, true));
    const { modifier, selectors, existingBonuses } = check(c, skill);
    return applyArmedModifiers(selectors, modifier, existingBonuses).modifier;
};
/** Quanto la scheda guadagna rispetto a quella senza la fonte, tirando con quella statistica */
const gain = (c: Character, skill: string, ticked?: string) => rolled(c, skill, ticked) - rolled(build({ level: c.level }), skill);

afterEach(() => clearArmedModifiers());

// Prima erano spunte da accendere a ogni tiro: il testo non mette condizioni oltre alla Percezione, quindi ora il +2 si applica da solo (nessuna spunta)
describe('talenti sempre validi con la Percezione', () => {
    it.each(['Proximity Alert', 'Elven Instincts', 'Ambush Awareness', 'Eye of Ozem'])('%s: +2 con la Percezione, niente con Furtività, senza spunte (slug e _id)', name => {
        for (const featId of [feat(name).id, feat(name).rawId!]) {
            // Eye of Ozem è un talento d'archetipo: vale solo con la sua Dedizione
            const dedication = name === 'Eye of Ozem' ? [entry('lastwall-sentry-dedication', 2)] : [];
            const c = build({ feats: [...dedication, entry(featId, 5)] });
            expect(listOptionalRollModifiers(c).some(m => m.name === name), featId).toBe(false);
            expect(gain(c, 'perception'), featId).toBe(2);
            expect(gain(c, 'stealth'), featId).toBe(0);
        }
    });

    it.each(['Elven Instincts', 'Ambush Awareness'])('%s (talento di 5°): sotto il livello non c\'è, risalendo torna', name => {
        const low = build({ level: 4, feats: [entry(feat(name).id, 5)] });
        expect(gain(low, 'perception')).toBe(0);
        expect(gain(build({ level: 5, feats: low.feats }), 'perception')).toBe(2);
    });
});

describe('Campo di sorveglianza (Overwatch Dedication)', () => {
    const field = (...names: string[]) => (ids: 'id' | 'rawId') => recalculateCharacter(setSituationToggle(
        build({ level: 12, feats: names.map(n => entry(feat(n)[ids]!, 8)) }), 'self:effect:overwatch-field', true));

    it.each([[['Overwatch Dedication']], [['Overwatch Dedication', 'Wide Overwatch']]])('%s con la spunta del pannello: +2 solo con la Percezione', names => {
        for (const ids of ['id', 'rawId'] as const) {
            const c = field(...names)(ids);
            expect(gain(c, 'perception'), ids).toBe(2);
            expect(gain(c, 'stealth'), ids).toBe(0);
        }
    });

    it('l\'effetto di libreria: +2 solo con la Percezione', () => {
        const def = getEffectByName('Overwatch Field')!;
        const c = build({ activeEffects: [createActiveEffect(def, 'inst-field', { choices: defaultEffectChoices(def) })] });
        expect(gain(c, 'perception')).toBe(2);
        expect(gain(c, 'stealth')).toBe(0);
    });

    it('la carta dell\'effetto dice che vale con la Percezione, in italiano e in inglese', async () => {
        await loadContentTranslations();
        const def = getEffectByName('Overwatch Field')!;
        const c = build({ activeEffects: [createActiveEffect(def, 'inst-field', { choices: defaultEffectChoices(def) })] });
        const lines = (dict: object, language: string) => describeActiveEffect(c, c.activeEffects![0], key => (dict as Record<string, string>)[key] ?? key, language).join(' | ');
        expect(lines(itDict, 'it')).toContain('Solo se tiri l\'iniziativa con la Percezione');
        expect(lines(en, 'en')).toContain('Only when you roll Perception for initiative');
    });

    it('un +2 di circostanza a ogni iniziativa (Incredible Initiative) resta anche con Furtività', () => {
        const both = field('Overwatch Dedication', 'Incredible Initiative')('id');
        expect(gain(both, 'perception')).toBe(2);
        expect(gain(both, 'stealth')).toBe(2);
    });
});

describe('oggetti legati alla Percezione', () => {
    const held = (name: string): EquippedItem => {
        const item = getGear().find(g => g.name === name) ?? getWeapons().find(w => w.name === name)!;
        return { id: item.id, instanceId: 'i-item', name: item.name, bulk: 0, quantity: 1, worn: true, invested: true, wielded: { hands: 2 } } as unknown as EquippedItem;
    };

    it.each(['The Trumpet', 'The Winged Serpent', 'Whispering Veil', 'Staff of the Unblinking Eye'])('%s: la spunta non tocca l\'iniziativa con Furtività', name => {
        const c = build({ level: 6, equipment: [held(name)] });
        expect(gain(c, 'perception', name)).toBeGreaterThan(0);
        expect(gain(c, 'stealth', name)).toBe(0);
    });
});
