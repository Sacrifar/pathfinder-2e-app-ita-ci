// @vitest-environment happy-dom
/** Scheda «Stendardo»: «Dov'è lo stendardo» nelle due lingue; il tasto che chiede lo stendardo in mano si spegne */
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { CommanderModal } from './CommanderModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ui = { language: 'it' as 'en' | 'it' };
let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    ui.language = 'it';
    vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
});

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' };
};
const sheet = (className: string, level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), id: 'banner-pos', level, classId: getClassIdByName(className)!, feats });

const Host: React.FC<{ start: Character }> = ({ start }) => {
    const [character, setCharacter] = useState(start);
    return (
        <LanguageProvider>
            <DiceRollerProvider>
                <CommanderModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={setCharacter} initialTab="banner" />
            </DiceRollerProvider>
        </LanguageProvider>
    );
};
const open = (c: Character) => act(() => root.render(<Host key={`${ui.language}-${c.feats.length}-${c.level}`} start={c} />));
const select = () => document.querySelector<HTMLSelectElement>('.banner-position select')!;
const options = () => Array.from(select().options).map(o => o.textContent);
const choose = (value: string) => act(() => {
    select().value = value;
    select().dispatchEvent(new Event('change', { bubbles: true }));
});

describe('«Dov\'è lo stendardo»', () => {
    it('di partenza «In mano»; piantato e compagno solo col talento', () => {
        open(sheet('Commander', 4, []));
        expect(select().value).toBe('held');
        expect(options()).toEqual(['In mano (asta, o arma impugnata)', 'Allo zaino o sullo scudo (in vista)', 'Riposto o perso']);
        ui.language = 'en';
        open(sheet('Commander', 4, [feat('Plant Banner', 1), feat("Commander's Companion", 1)]));
        expect(options()).toEqual(['In hand (pole, or wielded weapon)', 'On your pack or shield (visible)', 'Planted', 'On your companion', 'Stowed or lost']);
    });

    it('con la sola Dedizione c\'è anche senza Pianta Stendardo, e la scelta resta', () => {
        open(sheet('Fighter', 4, [feat('Commander Dedication', 2)]));
        choose('gone');
        expect(select().value).toBe('gone');
    });

    it('Stendardo della Vittoria: il tasto si spegne fuori dalla mano', () => {
        open(sheet('Commander', 20, [feat('Pennant of Victory', 20)]));
        const button = () => Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Ottieni i PF temporanei per te')!;
        expect(button().disabled).toBe(false);
        choose('pack');
        expect(button().disabled).toBe(true);
        expect(document.body.textContent).toContain('Brandire: serve lo stendardo in mano');
    });
});
