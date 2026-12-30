import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character, Pet } from '../../types';
import { en } from '../../i18n/en';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RestModal } from './RestModal';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

const noop = () => {};

const withMedicine = (proficiency: string): Character => {
    const base = createEmptyCharacter() as Character;
    return {
        ...base,
        skills: [...base.skills.filter(s => s.name.toLowerCase() !== 'medicine'), { name: 'Medicine', proficiency } as never],
    };
};

const renderRest = (character: Character) => renderToStaticMarkup(
    <LanguageProvider><RestModal character={character} onClose={noop} onCharacterUpdate={noop} /></LanguageProvider>);

/** Markup of the DC select (the first select of the Treat Wounds section). */
const dcSelect = (markup: string) => markup.match(/<select class="rest-select"[^>]*>.*?<\/select>/)?.[0] ?? '';

const summonPet = (name: string, id: string): Pet => ({
    id, name, type: 'summon', data: { creatureId: 'x', sourceKind: 'spell', castRank: 1 },
} as unknown as Pet);
const familiar = { id: 'fam', name: 'Tiny Familiar', type: 'familiar' } as unknown as Pet;

const renderLongRest = (character: Character) => renderToStaticMarkup(
    <LanguageProvider><RestModal character={character} onClose={noop} onCharacterUpdate={noop} initialTab="long" /></LanguageProvider>);

describe('RestModal - long rest preview: summons end', () => {
    it('with summons: lists "Summoned creatures end (N)" with the names', () => {
        const base = createEmptyCharacter() as Character;
        const markup = renderLongRest({ ...base, pets: [summonPet('Giant Rat', 's1'), summonPet('Wolf', 's2')] });
        expect(markup).toContain('Summoned creatures end (2): Giant Rat, Wolf');
    });

    it('without summons the line is absent, and a familiar never appears in it', () => {
        const base = createEmptyCharacter() as Character;
        expect(renderLongRest(base)).not.toContain('rest-summons-end');
        const withFamiliar = renderLongRest({ ...base, pets: [familiar] });
        expect(withFamiliar).not.toContain('rest-summons-end');
        const mixed = renderLongRest({ ...base, pets: [familiar, summonPet('Giant Rat', 's1')] });
        expect(mixed).toContain('Summoned creatures end (1): Giant Rat');
        expect(mixed).not.toContain('Tiny Familiar');
    });
});

describe('RestModal - Treat Wounds DC select', () => {
    it('shows a placeholder option and the requirement note when Medicine is untrained (never an empty select)', () => {
        const markup = renderRest(withMedicine('untrained'));
        const select = dcSelect(markup);
        expect(select).toContain('disabled');
        expect(select).toMatch(/<option value=""[^>]*>—<\/option>/);
        expect(markup).toContain(en['rest.medicineRequired']);
    });

    it('lists only the DCs allowed by the Medicine rank when trained', () => {
        const select = dcSelect(renderRest(withMedicine('trained')));
        expect(select).toContain('value="15"');
        expect(select).not.toContain('value="20"');
        expect(select).not.toContain('value=""');
    });

    it('offers DC 15/20/30 for a master in Medicine', () => {
        const select = dcSelect(renderRest(withMedicine('master')));
        for (const dc of ['15', '20', '30']) expect(select).toContain(`value="${dc}"`);
        expect(select).not.toContain('value="40"');
    });
});
