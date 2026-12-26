import { describe, it, expect } from 'vitest';
import { it as itDict } from '../i18n/it';
import { en } from '../i18n/en';
import { resolveAtomEntityName } from './useRollAtomFormatter';
import { formatRollAtoms } from '../utils/rollAtomLabel';

// BF8 punto 1: la condizione «solo se: Courageous Anthem» della Voce Discordante (atomo nudo `courageous-anthem`,
// un incantesimo-composizione, non un talento) restava in inglese in italiano.
const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;
const label = (lang: 'it' | 'en') => {
    const t = lang === 'it' ? tIt : tEn;
    return formatRollAtoms(['courageous-anthem'], { t, language: lang, entityName: (kind, slug) => resolveAtomEntityName(kind, slug, lang, t) }, 'Discordant Voice');
};

describe('atomo nudo che nomina un incantesimo (Courageous Anthem)', () => {
    it('in italiano mostra il nome IT (Inno di Coraggio), non quello inglese', () => {
        const text = label('it');
        expect(text).toBe('Inno di Coraggio');
        expect(text).not.toContain('Courageous Anthem');
    });
    it('in inglese resta Courageous Anthem', () => {
        expect(label('en')).toBe('Courageous Anthem');
    });
});
