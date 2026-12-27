import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getBattleFormFamilyOptions, innateFormConditions } from './battleFormTab';

const withFeat = (featId: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 17,
    feats: [{ featId, level: 17, source: 'ancestry', slotType: 'ancestry', choices: [] }],
});

const variants = (c: Character, family: string) => getBattleFormFamilyOptions(c).families.find(f => f.family === family)?.forms.map(f => f.variant);

describe('forme limitate dagli innati', () => {
    it.each([
        ['ytgmam8COVq8B7Do', 'Canine'], // Ancestor's Rage
        ['iRpVW1DPKVxlzIzt', 'Canine'], // Night Magic (lupo)
        ['UWOSRX6FH6MZDlEw', 'Crocodile'], // Ancestral Form
    ])('%s: solo la forma %s', (featId, variant) => {
        expect(variants(withFeat(featId), 'Animal Form')).toEqual([variant]);
    });

    it('Trickster Tengu: Forma Volante solo da uccello', () => {
        expect(variants(withFeat('oItG5dqlPEi8wNnR'), 'Aerial Form')).toEqual(['Bird']);
    });

    it('Phoenix’s Flight: la condizione del famiglio arriva alla linguetta Forma', () => {
        const c = withFeat('l80R1OduACbaeKtR');
        expect(innateFormConditions(c, 'Monstrosity Form')).toEqual(['spells.innate.condition.phoenix']);
        expect(innateFormConditions(c, 'Animal Form')).toEqual([]);
    });
});
