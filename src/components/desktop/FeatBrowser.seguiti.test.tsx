import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type CharacterFeat } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { FeatBrowser } from './FeatBrowser';

afterEach(() => vi.unstubAllGlobals());

it('D1 esaurite le due magie Qi non offre una terza copia, ma permette la sostituzione', () => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    const first: CharacterFeat = { featId: 'qi-spells', source: 'class', level: 1, choices: ['Qi Rush'] };
    const second: CharacterFeat = { featId: 'yA9tsWT9uzL2REnw', source: 'class', level: 2, choiceMap: { qiSpell: 'Inner Upheaval' } };
    const offered = (feats: CharacterFeat[], openSlotFeatIndex?: number) => {
        const c = { ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 4, feats };
        return renderToStaticMarkup(<LanguageProvider><FeatBrowser onClose={vi.fn()} onSelect={vi.fn()} filterCategory="class"
            character={c} characterLevel={4} classId={c.classId} openSlotFeatIndex={openSlotFeatIndex} /></LanguageProvider>)
            .includes('data-testid="feat-qi-spells"');
    };
    expect(offered([first])).toBe(true);
    expect(offered([first, second])).toBe(false);
    expect(offered([first, second], 0)).toBe(true);
    expect(offered([first, { ...second, choiceMap: { qiSpell: 'Qi Rush' } }])).toBe(true);
});
