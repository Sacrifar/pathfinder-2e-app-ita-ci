import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAllInnateSpellsForCharacter } from '../../data/innateSpellSources';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { SpellsPanel } from './SpellsPanel';

const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { vi.unstubAllGlobals(); });

/** Silfo (Taren-like) level 13: innate rows as the recalculation builds them from the ancestry feat. */
function silfo(featId?: string): Character {
    const feats: Character['feats'] = featId ? [{ featId, level: 13, source: 'ancestry' }] : [];
    const base = createEmptyCharacter();
    const probe = { ...base, level: 13, feats };
    return { ...probe, spellcasting: { ...base.spellcasting!, innateSpells: getAllInnateSpellsForCharacter(probe) } };
}

describe('SpellsPanel: «Evoca…» sulle righe innate', () => {
    it('Summon Air Elemental (Silfo): la riga innata di Summon Elemental ha «Cast» e «Summon…»', () => {
        const html = render(<SpellsPanel character={silfo('569SxRBvTCDiHlbW')} onCharacterUpdate={() => undefined} />);
        expect(html).toContain('Summon Elemental');
        expect(html.match(/spell-summon-btn/g)).toHaveLength(1);
        expect(html).toContain('spell-cast-btn innate-spell');
    });

    it('un innato che non evoca creature non ha «Summon…»', () => {
        // Studious Adept grants unrelated innate spells: no summon button on any row
        const html = render(<SpellsPanel character={silfo('C2PmqTxQgWGTHluf')} onCharacterUpdate={() => undefined} />);
        expect(html).not.toContain('spell-summon-btn');
    });
});
