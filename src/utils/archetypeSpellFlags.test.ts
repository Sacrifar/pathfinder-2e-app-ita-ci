import { describe, it, expect } from 'vitest';
import { archetypeCastingLabel, archetypeSpellcastingHeading, isClericArchetype, isTraditionMismatch } from './archetypeSpellFlags';
import { classTranslations } from '../data/translations';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { formatSelector, formatSelectors } from './selectorLabel';

describe('isTraditionMismatch', () => {
    it('flags a primal cantrip under a divine dedication', () => {
        expect(isTraditionMismatch(['primal'], 'divine')).toBe(true);
        expect(isTraditionMismatch(['arcane', 'primal'], 'primal')).toBe(false);
        expect(isTraditionMismatch(['Divine'], 'divine')).toBe(false);
    });
    it('never flags spells without traditions, an unknown tradition, or exempt casting', () => {
        expect(isTraditionMismatch([], 'divine')).toBe(false);
        expect(isTraditionMismatch(['primal'], undefined)).toBe(false);
        expect(isTraditionMismatch(['primal'], 'divine', true)).toBe(false);
        expect(isClericArchetype('Cleric Archetype')).toBe(true);
        expect(isClericArchetype('Oracle Archetype')).toBe(false);
    });
});

describe('archetypeSpellcastingHeading', () => {
    const localizeClass = (n: string) => classTranslations[n]?.nameIt;
    it('in italiano mostra il nome localizzato dopo il titolo, non "Cleric"', () => {
        const heading = archetypeSpellcastingHeading('Cleric', 'it', itDict['spells.archetypeSpellcasting'], localizeClass);
        expect(heading).toBe('Incantesimi di archetipo: Chierico');
        expect(heading).not.toContain('Cleric');
    });
    it('in inglese resta "<Nome> Archetype Spellcasting" come prima', () => {
        expect(archetypeSpellcastingHeading('Cleric', 'en', enDict['spells.archetypeSpellcasting'], localizeClass)).toBe('Cleric Archetype Spellcasting');
    });
    it('un nome non traducibile resta com\'è', () => {
        expect(archetypeSpellcastingHeading('Hedge Mage', 'it', 'Incantesimi di archetipo', localizeClass)).toBe('Incantesimi di archetipo: Hedge Mage');
    });
});

describe('archetypeCastingLabel', () => {
    const loc = (n: string) => ({ Oracle: 'Oracolo', Druid: 'Druido' } as Record<string, string>)[n];
    it('localizes word order and class name', () => {
        expect(archetypeCastingLabel('Oracle Archetype', 'it', 'Archetipo', loc)).toBe('Archetipo Oracolo');
        expect(archetypeCastingLabel('Oracle Archetype', 'en', 'Archetype', () => undefined)).toBe('Oracle Archetype');
        expect(archetypeCastingLabel('Witch Archetype', 'it', 'Archetipo', loc)).toBe('Archetipo Witch');
        expect(archetypeCastingLabel('Druid', 'it', 'Archetipo', loc)).toBe('Druido');
    });
});

describe('formatSelector', () => {
    const dict: Record<string, string> = { 'situational.selector.ac': 'CA', 'situational.selector.all': 'Tutti i tiri' };
    const ctx = {
        t: (k: string) => dict[k] ?? k,
        skillName: (s: string) => (s === 'stealth' ? 'Furtivita' : undefined),
    };
    it('maps known selectors, "*", skills and unknown slugs', () => {
        expect(formatSelector('ac', ctx)).toBe('CA');
        expect(formatSelector('*', ctx)).toBe('Tutti i tiri');
        expect(formatSelector('stealth', ctx)).toBe('Furtivita');
        expect(formatSelector('skill-stealth', ctx)).toBe('Furtivita');
        expect(formatSelector('some-thing', ctx)).toBe('Some Thing');
        expect(formatSelectors(['ac', 'stealth'], ctx)).toBe('CA, Furtivita');
    });
});
