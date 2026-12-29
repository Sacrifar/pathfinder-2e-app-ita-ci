import { describe, it, expect } from 'vitest';
import { optionalModifierValueText } from './optionalModifierLabel';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import type { OptionalRollModifier } from './situationalEffects';

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (enDict as Record<string, string>)[k] ?? k;
const mod = (over: Partial<OptionalRollModifier>) => ({ id: 'm', source: 'X', bonus: 2, selectors: [], conditions: [], ...over }) as OptionalRollModifier;

describe('optionalModifierValueText', () => {
    it('localizza il tipo di danno (non "fire" grezzo in italiano)', () => {
        expect(optionalModifierValueText(mod({ damageType: 'fire' }), tIt, 'it')).toBe('+2 Fuoco');
        expect(optionalModifierValueText(mod({ damageType: 'fire' }), tEn, 'en')).toBe('+2 Fire');
    });
    it('dadi extra con tipo di danno: tipo localizzato dopo i dadi (Red Mantis: sanguinamento)', () => {
        expect(optionalModifierValueText(mod({ dice: '2d6', bonus: 0, diceType: 'bleed' }), tIt, 'it')).toBe('+2d6 Sanguinamento');
        expect(optionalModifierValueText(mod({ dice: '2d6', bonus: 0, diceType: 'bleed' }), tEn, 'en')).toBe('+2d6 Bleed');
    });
    it('PAM in italiano, MAP in inglese, dadi e mezzi danni invariati', () => {
        expect(optionalModifierValueText(mod({ mapPenalty: 2 }), tIt, 'it')).toBe('PAM -2');
        expect(optionalModifierValueText(mod({ mapPenalty: 2 }), tEn, 'en')).toBe('MAP -2');
        expect(optionalModifierValueText(mod({ dice: '2d6', bonus: 0 }), tIt, 'it')).toBe('+2d6');
        expect(optionalModifierValueText(mod({ dice: '2d6', halfOnMiss: true }), tIt, 'it')).toBe('½ 2d6');
        expect(optionalModifierValueText(mod({ bonus: 0 }), tIt, 'it')).toBe('');
    });
});
