import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { FEAT_GRAVE_SPELLS } from '../../data/necromancerData';
import { getKnownGraveSpellEffects } from '../../utils/graveSpellEffects';

import { GraveSpellCard, NecromancerModal } from './NecromancerModal';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules (DetailModal, Icon...) already cached by an earlier test file in the same worker.
// The real `t` returns the key itself for a missing string, so a missing translation shows up as a raw key in the markup.
const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const RAW_KEY = /\b(?:necromancer|situational\.situation)\.[\w.-]+/;
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);

describe('Necromancer modal without choices (B308)', () => {
    for (const language of ['en', 'it'] as const) {
        it(`shows "not chosen" at most once, no generic "Choice:" rows (${language})`, () => {
            ui.language = language;
            const c = { ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level: 5 } as unknown as Character;
            const html = render(<NecromancerModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />);
            const notChosen = language === 'it' ? 'Non scelto' : 'Not chosen';
            expect(html.split(notChosen).length - 1).toBeLessThanOrEqual(1);
            expect(html).not.toContain(language === 'it' ? 'Scelta: ' : 'Choice: ');
            expect(html).not.toMatch(RAW_KEY);
        });

        it(`points to the plan once and guides the unchosen fascination (${language})`, () => {
            ui.language = language;
            const dict = language === 'it' ? italian : en;
            const c = { ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level: 5 } as unknown as Character;
            const html = render(<NecromancerModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />);
            const count = (text: string) => html.split(text).length - 1;
            expect(count(dict['builder.choicesInPlan'])).toBe(1);
            expect(count(dict['necromancer.chooseMethod'])).toBe(1);
            expect(count(dict['necromancer.chooseFascination'])).toBe(1);
            expect(count(language === 'it' ? 'Non scelto' : 'Not chosen')).toBeLessThanOrEqual(1);
        });
    }
});

describe('Necromancer grave spell cards', () => {
    const feats = Object.keys(FEAT_GRAVE_SPELLS).map(featId => ({ featId, level: 2 }));
    const character = { ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level: 20, feats, abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } } as unknown as Character;

    for (const language of ['en', 'it'] as const) {
        it(`renders every known grave spell with all strings translated (${language})`, () => {
            ui.language = language;
            const effects = getKnownGraveSpellEffects(character);
            expect(effects.length).toBeGreaterThan(15);
            const html = effects.map(e => render(<GraveSpellCard effect={e} character={character} onCharacterUpdate={() => undefined} />)).join('');
            expect(html).not.toMatch(RAW_KEY);
            expect(html).toContain(language === 'it' ? 'Tempra' : 'Fortitude');
            expect(html).toContain('10d12'); // Necrotic Bomb at level 20
        });
    }
});
