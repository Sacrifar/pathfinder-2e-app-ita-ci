import { describe, it, expect } from 'vitest';
import { INVENTOR_INNOVATIONS } from './inventorInnovation';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { getFeatDisplayName } from './featDisplayName';
import { DRAGON_INSTINCT_DAMAGE } from './barbarianRage';
import { DRAGON_TYPES } from './dragonDisciple';
import { LIGHT_MORTAR_MODIFICATIONS } from './inventorLightMortar';
import { SUPERSTITION_TRADITION_PAIRS } from './barbarianRagingResistance';
import { dragonInstinctName, superstitionPairLabel } from './barbarianInstinctLabels';
import { RUNESMITH_RUNES } from '../data/runesmithRunes';
import { RUNE_INVOCATION_IT, getRuneInvocation, runeDamageTypeLabel } from '../data/runesmithRunesIt';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

/** B212 (LOW voices of the 2026-11-07 QA): English text left in the Inventor, Barbarian, Runesmith and Investigator modals. */
describe('Inventor modal texts (B212)', () => {
    it('the initial modifications of the weapon and armor innovations have an Italian name', () => {
        for (const kind of ['weapon', 'armor'] as const) {
            for (const mod of INVENTOR_INNOVATIONS[kind].modifications) {
                const it = getClassFeatureNameIt(mod);
                expect(it, mod).toBeTruthy();
                expect(it, mod).not.toBe(mod);
            }
        }
    });

    it('the Light Mortar modifications are named in Italian by their own table', () => {
        for (const mod of INVENTOR_INNOVATIONS['light-mortar'].modifications) {
            const entry = LIGHT_MORTAR_MODIFICATIONS.find(m => m.name === mod);
            expect(entry?.nameIt, mod).toBeTruthy();
        }
    });

    // The Feats tab and the Construct modification names are covered by the render test InventorInvestigatorModals.test.tsx
    it('getFeatDisplayName turns a slug into the feat name', () => {
        expect(getFeatDisplayName('shield-block', 'en')).toBe('Shield Block');
    });
});

describe('Barbarian Rage tab (B212)', () => {
    it('Cinder and every dragon instinct type is named in Italian', () => {
        expect(dragonInstinctName('cinder', 'it')).toBe('Cenere');
        expect(dragonInstinctName('cinder', 'en')).toBe('Cinder');
        // Magma, Requiem and Vorpal are the same word in Italian
        const sameWord = new Set(['magma', 'requiem', 'vorpal']);
        for (const dragon of Object.keys(DRAGON_INSTINCT_DAMAGE)) {
            expect(DRAGON_TYPES[dragon]?.nameIt, dragon).toBeTruthy();
            if (!sameWord.has(dragon)) expect(dragonInstinctName(dragon, 'it'), dragon).not.toBe(dragonInstinctName(dragon, 'en'));
        }
    });

    it('Superstition tradition pairs use the Italian tradition names', () => {
        const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
        const tEn = (k: string) => (enDict as Record<string, string>)[k] ?? k;
        expect(superstitionPairLabel(SUPERSTITION_TRADITION_PAIRS['arcane-occult'], tIt)).toBe('Arcano + Occulto');
        expect(superstitionPairLabel(SUPERSTITION_TRADITION_PAIRS['divine-primal'], tEn)).toBe('Divine + Primal');
    });
});

describe('Runesmith rune invocations (B212)', () => {
    it('the translated runes read in Italian and keep the English catalogue text in English', () => {
        for (const [id, text] of Object.entries(RUNE_INVOCATION_IT)) {
            const rune = RUNESMITH_RUNES.find(r => r.id === id)!;
            expect(rune, id).toBeDefined();
            expect(getRuneInvocation(rune, 'it')).toBe(text);
            expect(text).not.toMatch(/\b(basic|damage|dazzled|crit fail|Fortitude|Reflex|difficult)\b/);
            expect(getRuneInvocation(rune, 'en')).toBe(rune.invocation);
        }
    });

    it('a rune without an Italian text falls back to English instead of showing nothing', () => {
        // B422: il catalogo è ora tradotto per intero, quindi il ripiego si prova con una runa futura non ancora tradotta.
        const rune = { id: 'runa-futura-senza-traduzione', invocation: 'Future rune invocation.' };
        expect(getRuneInvocation(rune, 'it')).toBe(rune.invocation);
    });
});

describe('Rune invocation damage type (CR4b)', () => {
    it('the invoked rune result names the damage type in Italian, not the id', () => {
        const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
        expect(runeDamageTypeLabel('fire', tIt)).toBe('Fuoco');
        expect(runeDamageTypeLabel('mental', tIt)).toBe('Mentale');
        expect(runeDamageTypeLabel('unknown-type', tIt)).toBe('unknown-type');
    });
});
