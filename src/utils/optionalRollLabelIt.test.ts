import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { localizeSourceName } from './sourceNameLabel';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { formatRollAtom } from './rollAtomLabel';

const mod = {
    id: 'palatine:aegis', name: 'Palatine Detective Dedication', bonus: 1, bonusType: 'status',
    selectors: ['will'], conditions: ['item:trait:mental'], source: 'Palatine Detective Dedication',
};

describe('roll label of an armed modifier uses the feat name of the UI language', () => {
    let stored: Record<string, string>;
    beforeEach(() => {
        stored = {};
        vi.stubGlobal('localStorage', { getItem: (k: string) => stored[k] ?? null, setItem: (k: string, v: string) => { stored[k] = v; }, removeItem: (k: string) => { delete stored[k]; } });
        clearArmedModifiers();
    });
    afterEach(() => { clearArmedModifiers(); vi.unstubAllGlobals(); });

    it('keeps the English name in English', () => {
        setArmedModifier(mod, true);
        expect(applyArmedModifiers('will', 5).labelSuffix).toBe(' (+1 Palatine Detective Dedication)');
    });
    it('uses the Italian name when the language is Italian', () => {
        localStorage.setItem('pf2e-language', 'it');
        const itName = localizeSourceName('Palatine Detective Dedication', 'it');
        setArmedModifier(mod, true);
        const suffix = applyArmedModifiers('will', 5).labelSuffix;
        expect(suffix).toBe(` (+1 ${itName})`);
        if (itName !== 'Palatine Detective Dedication') expect(suffix).not.toContain('Palatine Detective Dedication');
    });
});

describe('disable-hazard atom label (Curse-Marked)', () => {
    it('uses the wording of the background description, in both languages', () => {
        expect(formatRollAtom('disable-hazard', { t: k => itDict[k] ?? k, language: 'it' })).toBe('Disattivare un pericolo');
        expect(formatRollAtom('disable-hazard', { t: k => enDict[k] ?? k, language: 'en' })).toBe('Disable Hazard');
    });
});

describe('item:trait atom label', () => {
    it('says the trait belongs to the effect, in both languages', () => {
        expect(itDict['situational.atom.itemTrait']).toBe('Effetto con tratto');
        expect(enDict['situational.atom.itemTrait']).toBe('Effect with trait');
        expect(formatRollAtom('item:trait:mental', { t: k => itDict[k] ?? k, language: 'it', entityName: () => 'Mentale' })).toBe('Effetto con tratto: Mentale');
    });
});
