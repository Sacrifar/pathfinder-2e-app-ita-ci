import { describe, expect, it } from 'vitest';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { localizeDefenseType } from './defenseTypeLabel';
import { situationalTypeText } from './situationalTypeText';

const tIt = (k: string): string => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string): string => (enDict as Record<string, string>)[k] ?? k;

describe('tipi di resistenza/debolezza in italiano (QA2: «All Damage», «water»)', () => {
    it('pannello situazionale: all-damage → Tutti i danni', () => {
        expect(situationalTypeText('all-damage', tIt, 'it')).toBe('Tutti i danni');
        expect(situationalTypeText('all-damage', tEn, 'en')).not.toBe('All Damage');
    });

    it('effetti: un tratto usato come tipo (water) è tradotto', () => {
        expect(localizeDefenseType('water', tIt, 'it')).toBe('Acqua');
    });

    it('in inglese il tipo resta com\'era', () => {
        expect(localizeDefenseType('water', tEn, 'en')).toBe('water');
    });
});
