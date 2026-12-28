/** La riga d'avviso sulle carte delle tattiche dice perché lo stendardo non le permette, per la classe e per la Dedizione */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { getTactics } from '../../data/tactics';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setBannerPosition, type BannerPosition } from '../../utils/bannerPosition';
import { TacticsPanel } from './TacticsPanel';
import { WeaponsPanel } from './WeaponsPanel';

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' };
};
const id = () => getTactics().find(t => t.name === 'Strike Hard!')!.id;
const sheet = (className: string, feats: CharacterFeat[], position: BannerPosition): Character => recalculateCharacter(setBannerPosition(
    recalculateCharacter({ ...createEmptyCharacter(), id: 'n', level: 4, classId: getClassIdByName(className)!, feats, tactics: { known: [id()], prepared: [id()] } }),
    position));
const noop = () => undefined;
const text = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>)
    .replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'");

describe.each([
    ['Comandante', 'Commander', () => []],
    ['Dedizione', 'Fighter', () => [feat('Commander Dedication', 2)]],
] as const)('%s', (_who, className, feats) => {
    it.each([
        ['held', null],
        ['pack', 'Brandire: serve lo stendardo in mano'],
        ['gone', 'Stendardo riposto o perso: nessuna aura'],
    ] as const)('%s: stessa riga nel pannello delle tattiche e accanto alle armi', (position, line) => {
        const c = sheet(className, feats(), position);
        for (const shown of [text(<TacticsPanel character={c} />), text(<WeaponsPanel character={c} onCharacterUpdate={noop} />)]) {
            expect(shown).toContain('Colpire Forte!');
            if (line) expect(shown).toContain(line);
            else expect(shown).not.toContain('stendardo in mano');
        }
    });
});
