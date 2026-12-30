// @vitest-environment happy-dom
/** Uso al tavolo sulle carte delle tattiche preparate: CD che il nemico affronta, numeri, uso limitato (segnato e restituito), IT ed EN */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { getTactics } from '../../data/tactics';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getTacticDC } from '../../utils/tacticDC';
import { setSituationToggle } from '../../utils/situationalToggles';
import { createEmptyCharacter, type Character } from '../../types/character';
import { TacticsPanel } from './TacticsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
let sheet: Character;
beforeEach(async () => { await loadContentTranslations(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const id = (name: string) => getTactics().find(x => x.name === name)!.id;
const commander = (prepared: string[], known = prepared, level = 15): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'use', level, classId: getClassIdByName('Commander')!,
    tactics: { known: known.map(id), prepared: prepared.map(id) },
});

function Host({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    sheet = character;
    return <TacticsPanel character={character} onCharacterUpdate={setCharacter} />;
}
const mount = async (language: 'en' | 'it', character: Character) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Host initial={character} /></DiceRollerProvider></LanguageProvider>); });
};
const blocks = () => Array.from(container.querySelectorAll('.tactic-use'));
const button = () => container.querySelector<HTMLButtonElement>('.tactic-use-button')!;
const click = async () => { await act(async () => { button().click(); }); };

describe('Pannello Tattiche: la carta di Cry Havoc si legge', () => {
    // La carta delle azioni ha il fondo scuro: dentro la tattica (testo #2c3e50) prende il chiaro della scheda
    it('tactics-panel.css dà a carta e scelta di Cry Havoc il testo chiaro', () => {
        const css = readFileSync('src/styles/tactics-panel.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const body = (selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(m => m[1].split(',').map(s => s.trim()).includes(selector)).map(m => m[2]).join(';');
        expect(body('.tactics-panel .tactic-use .cry-havoc-card')).toMatch(/(^|;)\s*color:\s*var\(--desktop-text\)/);
        const select = body('.tactics-panel .tactic-use .cry-havoc-card select');
        expect(select).toMatch(/(^|;)\s*color:\s*var\(--desktop-text\)/);
        expect(select).toMatch(/background:\s*var\(--desktop-card\)/);
        expect(select).toMatch(/min-height:\s*44px/);
    });
});

describe('Pannello Tattiche: uso al tavolo', () => {
    it('italiano: CD e TS, segno l’uso e lo restituisco senza aprire il dettaglio', async () => {
        await mount('it', commander(['Roaring Charge']));
        const dc = getTacticDC(sheet)!;
        expect(blocks()[0].textContent).toContain(`TS su Volontà contro CD ${dc}`);
        expect(blocks()[0].textContent).toContain('Una volta ogni 10 minuti');
        expect(button().textContent).toBe('Usa');
        await click();
        expect(sheet.usedTactics).toEqual([id('Roaring Charge')]);
        expect(blocks()[0].textContent).toContain('Usata · Una volta ogni 10 minuti');
        expect(button().textContent).toBe('Di nuovo disponibile');
        await click();
        expect(sheet.usedTactics).toBeUndefined();
        expect(document.querySelector('.tactic-detail')).toBeNull();
    });

    it('italiano: il TS base di Cry Havoc si scrive «TS base su»', async () => {
        await mount('it', commander(['Cry Havoc!'], undefined, 19));
        expect(blocks()[0].textContent).toContain(`TS base su Tempra contro CD ${getTacticDC(sheet)}`);
    });

    it('inglese: TS semplice di Cry Havoc al 19°', async () => {
        await mount('en', commander(['Cry Havoc!', 'Piranha Assault'], undefined, 19));
        const text = blocks().map(b => b.textContent).join(' | ');
        expect(text).toContain(`Basic Fortitude save vs. DC ${getTacticDC(sheet)}`);
    });

    it('inglese: al 15° solo la resistenza ignorata di Piranha', async () => {
        await mount('en', commander(['Cry Havoc!', 'Piranha Assault']));
        const text = blocks().map(b => b.textContent).join(' | ');
        expect(text).not.toContain('Basic Fortitude save');
        expect(text).toContain('Resistance ignored: 15');
    });

    it('una tattica solo conosciuta non ha righe d’uso; con lo stendardo spento «Usa» non si preme con la sola Dedizione', async () => {
        await mount('en', commander([], ['Roaring Charge']));
        expect(blocks()).toEqual([]);
        act(() => root.unmount());
        root = createRoot(container);
        // Cercare e Distruggere è esperta: con la Dedizione servono due Eccellenze Tattiche
        const taken = (name: string, level: number) => {
            const f = getFeats().find(x => x.name === name)!;
            return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const };
        };
        const dedication = recalculateCharacter({
            ...createEmptyCharacter(), id: 'ded', level: 8, classId: getClassIdByName('Fighter')!,
            feats: [taken('Commander Dedication', 2), taken('Tactical Excellence', 4), taken('Tactical Excellence', 8)],
            tactics: { known: [id('Seek and Destroy')], prepared: [id('Seek and Destroy')] },
        });
        await mount('en', setSituationToggle(dedication, 'commanders-banner', false));
        expect(button().disabled).toBe(true);
    });
});
