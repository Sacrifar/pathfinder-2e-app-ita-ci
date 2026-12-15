/** L2 del banco: le scelte di CharacterChoiceModal come funzioni (caselle, valori offerti, applicazione) */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    applyCharacterChoice, canConfirmChoice, getChoiceSlots, getVisibleChoiceFlags, narrowChoiceOptions,
} from './choiceActions';
import type { Character } from '../types';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const sheet = () => fixture('DC2-guerriero-mago-L5');

function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

describe('scelte in finestra', () => {
    it('lingue: ogni casella esclude quelle delle altre', () => {
        const character = fixture('Q19b-investigatore-L9');
        const slots = getChoiceSlots(character, 'languages');
        const values = slots.map(s => s.value);
        expect(values.length).toBeGreaterThan(1);
        expect(narrowChoiceOptions(character, 'languages', undefined, values, 0, slots[0].options)).not.toContain(values[1]);
        expect(narrowChoiceOptions(character, 'languages', undefined, values, 0, slots[0].options)).toContain(values[0]);
    });

    it('potenziamento di abilità (ABP): la casella del 9° offre le abilità scelte prima', () => {
        const character = { ...sheet(), abpSkillChoices: { 3: ['acrobatics'], 6: ['athletics'] } };
        const [slot] = getChoiceSlots(character, 'abpSkill', 9);
        expect(narrowChoiceOptions(character, 'abpSkill', 9, [''], 0, slot.options)).toEqual(['acrobatics', 'athletics']);
        const result = applyCharacterChoice(frozen(character), 'abpSkill', 9, ['athletics']);
        expect(result.abpSkillChoices?.[9]).toEqual(['athletics']);
    });

    it('cammino del monaco: al 15° solo le due salvezze già scelte', () => {
        const character = { ...sheet(), monkPathToPerfection: ['reflex', 'will'] } as Character;
        expect(getChoiceSlots(character, 'monkPath', 15)[0].options).toEqual(['reflex', 'will']);
        expect(applyCharacterChoice(frozen(character), 'monkPath', 15, ['reflex']).monkPathToPerfection).toEqual(['reflex', 'will', 'reflex']);
    });

    it('psichico: la mente porta con sé l\'aumento di classe', () => {
        const result = applyCharacterChoice(frozen(fixture('Q21d-psichico-L14')), 'psychicSubconscious', undefined, ['gathered-lore']);
        expect(result.psychicSubconsciousMind).toBe('gathered-lore');
        expect(result.abilityBoosts.class).toBe('int');
    });

    it('scelte del retaggio: si salvano solo quelle mostrate, niente chiave se vuote', () => {
        const character = frozen(fixture('I4e-sangue-di-drago-forma-L18'));
        const slots = getChoiceSlots(character, 'heritageChoices');
        const keys = slots.map(s => s.key);
        const values = slots.map(s => s.options[0]);
        const visible = getVisibleChoiceFlags(character, 'heritageChoices', keys, values)!;
        const result = applyCharacterChoice(character, 'heritageChoices', undefined, values);
        expect(Object.keys(result.heritageChoices ?? {}).sort()).toEqual(keys.filter(k => visible.has(k)).sort());
        expect(applyCharacterChoice(character, 'heritageChoices', undefined, slots.map(() => '')).heritageChoices).toBeUndefined();
        expect(getVisibleChoiceFlags(character, 'languages', [], [])).toBeUndefined();
    });

    it('quando si può confermare', () => {
        expect(canConfirmChoice('abpSkill', ['a', ''])).toBe(false);
        expect(canConfirmChoice('abpSkill', ['a', ''], 0)).toBe(true);
        expect(canConfirmChoice('abpSkill', ['a', ''], 1)).toBe(false);
        expect(canConfirmChoice('languages', [''])).toBe(true);
        expect(canConfirmChoice('heritageChoices', [''])).toBe(true);
    });
});
