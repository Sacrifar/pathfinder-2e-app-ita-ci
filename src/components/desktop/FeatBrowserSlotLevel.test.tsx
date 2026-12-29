import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { FeatBrowser } from './FeatBrowser';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules (FeatBrowser, DetailModal) already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const renderToStaticMarkup = (element: React.ReactElement) => renderStatic(<LanguageProvider>{element}</LanguageProvider>);

// The prerequisites of a feat are judged at the level of the slot being filled, not at the level set on the sheet.
const rogue = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level } as Character);
const rowOf = (markup: string, name: string) => markup.split(/<div\b[^>]*\sclass="browser-item(?=[ "])/).find(part => part.includes(`>${name}<`)) ?? '';
const renderSlot = (character: Character, slotLevel: number) => renderToStaticMarkup(
    <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={character} characterLevel={slotLevel}
        filterCategory="class" archetypeOnly />);

describe('FeatBrowser judges prerequisites at the slot level', () => {
    it('sheet at level 5, level 6 slot: Eldritch Archer Dedication (expert in bows, level 6) is selectable', () => {
        const row = rowOf(renderSlot(rogue(5), 6), 'Eldritch Archer Dedication');
        expect(row).toContain('Eldritch Archer Dedication');
        expect(row).not.toContain('prereq-unmet');
    });
    it('sheet at level 20, level 6 slot: still selectable', () => {
        const row = rowOf(renderSlot(rogue(20), 6), 'Eldritch Archer Dedication');
        expect(row).toContain('Eldritch Archer Dedication');
        expect(row).not.toContain('prereq-unmet');
    });
});
