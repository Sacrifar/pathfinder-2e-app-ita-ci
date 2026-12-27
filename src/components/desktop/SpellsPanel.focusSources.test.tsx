import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getFeats } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getSpellPrintData } from '../../utils/printSpells';
import { SpellsPanel } from './SpellsPanel';

/**
 * Un Guerriero senza incantesimi di classe con due fonti focus di tradizione e caratteristica diverse: il pannello (una striscia per fonte, nessuna
 * intestazione col blocco neutro arcano / Carisma) e la stampa mostrano per ogni fonte la SUA tradizione e la SUA caratteristica (Saggezza 18, Carisma 10).
 */
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { vi.unstubAllGlobals(); });

const byName = new Map(getFeats().map(f => [f.name, f]));
const fighter = (names: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
    abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
    feats: names.map(n => ({ featId: byName.get(n)!.rawId!, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] })),
} as unknown as Character);

describe('Incantesimi di focalizzazione di fonti diverse: pannello e stampa', () => {
    const c = fighter(['Cultivator Dedication', 'Immortal Lightness', 'Blessed One Dedication']);

    it('pannello: una striscia per fonte, con la sua tradizione e caratteristica; nessuna intestazione del blocco neutro', () => {
        const html = render(<SpellsPanel character={c} onCharacterUpdate={() => undefined} />);
        const strips = [...html.matchAll(/focus-stats-strip[^>]*>(.*?)<\/div>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        expect(strips).toHaveLength(2);
        expect(strips.some(s => /Occult/i.test(s) && /WIS \+4/i.test(s))).toBe(true);
        expect(strips.some(s => /Divine/i.test(s) && /CHA \+0/i.test(s))).toBe(true);
        expect(html).not.toContain('spell-stats-header');
    });

    it('stampa: due gruppi focus, ognuno con la sua tradizione e caratteristica (l\'intestazione del blocco neutro esce solo con gli innati: printSpellPage.ts, e qui non ce ne sono)', () => {
        const data = getSpellPrintData(c);
        expect(data.focus.groups.map(g => `${g.tradition}/${g.stats.keyAbility}`).sort()).toEqual(['divine/cha', 'occult/wis']);
        expect(data.innate.rows).toHaveLength(0); // headerStats e' stampato solo con righe innate
    });
});
