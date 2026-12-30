// @vitest-environment happy-dom
/** QA n253: «Sfoglia talenti» aggiunge davvero il talento; CD e testi della finestra Archetipo Taumaturgo. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getClassDC } from '../../utils/sheetStats';
import { calculateConditionPenalties } from '../../utils/conditionModifiers';
import { SheetTabContent } from './SheetTabContent';
import { settleSheetPanels, unmountSheet } from './sheetPanelTestUtils';
import { FeatsPanel } from './FeatsPanel';
import { getFeats } from '../../data/pf2e-loader';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { ThaumaturgeArchetypeModal } from './ThaumaturgeArchetypeModal';
import { getThaumaturgeArchetype } from '../../utils/thaumaturgeArchetype';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await unmountSheet(root);
    document.body.innerHTML = '';
    localStorage.clear();
});

const render = async (el: ReactElement) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{el}</DiceRollerProvider></LanguageProvider>); });
};
const nuovo = (extra: Partial<Character>): Character => recalculateCharacter({ ...createEmptyCharacter(), ...extra } as Character);
const click = async (selector: string) => {
    const el = document.body.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`manca ${selector}`);
    await act(async () => { el.click(); });
};

describe('Sfoglia talenti (scheda desktop)', () => {
    it('«Aggiungi al personaggio» aggiunge il talento, e il secondo non sostituisce il primo', async () => {
        let character = nuovo({ level: 3 });
        const mostra = () => render(
            <SheetTabContent activeTab="feats" activeDetailsTab="biography" onDetailsTabChange={vi.fn()} character={character}
                onCharacterUpdate={c => { character = c; }} ac={10} formTabVisible={false} isBarbarian={false}
                onAddGear={vi.fn()} onActionClick={vi.fn()} onTogglePreparedTactic={vi.fn()} onDeitySelect={vi.fn()} />,
        );
        await mostra();
        await settleSheetPanels();
        const aggiungi = async (n: number) => {
            await click('.feats-panel .header-btn');
            await act(async () => { document.body.querySelectorAll<HTMLElement>('.feat-browser-list > *')[n].click(); });
            await click('.feat-browser-modal .add-feat-btn');
            await mostra();
        };
        await aggiungi(0);
        expect(character.feats).toHaveLength(1);
        // il primo, riaperto, non si può aggiungere di nuovo
        await click('.feats-panel .header-btn');
        await act(async () => { document.body.querySelectorAll<HTMLElement>('.feat-browser-list > *')[0].click(); });
        expect(document.body.querySelector<HTMLButtonElement>('.add-feat-btn')!.disabled).toBe(true);
        expect(document.body.querySelector('.add-feat-btn')!.textContent).toBe('Già nel personaggio');
        await click('.feat-browser-modal .modal-header button');
        await aggiungi(1);
        expect(character.feats).toHaveLength(2);
        expect(document.body.querySelector('.feat-count')!.textContent).toContain('2');
        expect(character.feats.every(f => f.level === 3 && !f.slotType)).toBe(true);
    }, 60000);
});

describe('Sfoglia talenti: talenti ripetibili', () => {
    it('un talento ripetibile per descrizione, già preso, si può aggiungere ancora', async () => {
        const feat = getFeats().find(f => (f.maxTakable ?? 1) === 1 && f.maxTakable !== null && isRepeatableFeat(f))!;
        const c = nuovo({ level: 20, feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'bonus' }] as Character['feats'] });
        await render(<FeatsPanel character={c} onFeatClick={vi.fn()} />);
        await click('.feats-panel .header-btn');
        const campo = document.body.querySelector<HTMLInputElement>('.feat-browser-modal .search-input')!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(campo, feat.name);
            campo.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const voce = Array.from(document.body.querySelectorAll<HTMLElement>('.feat-browser-list > *'))
            .find(e => e.textContent!.includes(feat.nameIt || feat.name))!;
        await act(async () => { voce.click(); });
        expect(document.body.querySelector<HTMLButtonElement>('.add-feat-btn')!.disabled).toBe(false);
    }, 60000);
});

describe('Finestra Archetipo Taumaturgo', () => {
    const taumaturgo = () => nuovo({ level: 8, feats: [{ featId: 'thaumaturge-dedication', level: 2, source: 'class' }] as Character['feats'] });

    it('la CD è quella della scheda (addestrato compreso)', async () => {
        const c = taumaturgo();
        const scheda = getClassDC(c, undefined, calculateConditionPenalties([])).find(d => d.classType === 'Thaumaturge')!.value;
        await render(<ThaumaturgeArchetypeModal isOpen onClose={vi.fn()} character={c} onCharacterUpdate={vi.fn()} />);
        expect(scheda).toBe(20); // 10 + livello 8 + addestrato 2 + Car 0
        expect(document.body.querySelector('.dc-value')?.textContent).toBe(String(scheda));
    });

    it('con il talento salvato per `_id` e Car +2 la CD è 22; senza Iniziato niente beneficio iniziato', async () => {
        const c = nuovo({
            level: 8,
            abilityBoosts: { ...createEmptyCharacter().abilityBoosts, free: ['cha', 'str', 'dex', 'con'], levelUp: { 5: ['cha', 'str', 'dex', 'con'] } },
            feats: [{ featId: 'gQAQRHxpFKEkNQFs', level: 2, source: 'class' }] as Character['feats'],
            thaumaturgeArchetype: { ...getThaumaturgeArchetype(taumaturgo()), selectedImplement: 'mirror' },
        });
        expect(c.abilityScores.cha).toBe(14);
        await render(<ThaumaturgeArchetypeModal isOpen onClose={vi.fn()} character={c} onCharacterUpdate={vi.fn()} />);
        expect(document.body.querySelector('.dc-value')?.textContent).toBe('22');
        await act(async () => { document.body.querySelectorAll<HTMLElement>('.thaumaturge-archetype-tab')[2].click(); });
        expect(document.body.textContent).not.toContain('Beneficio Iniziato');
    });

    it('niente riserva di esoterica né Rifocalizza: l’esoterica è una raccolta di oggetti', async () => {
        await render(<ThaumaturgeArchetypeModal isOpen onClose={vi.fn()} character={taumaturgo()} onCharacterUpdate={vi.fn()} />);
        expect(document.body.textContent).not.toMatch(/Riserva di Esoterica|Rifocalizza|Dedizione Presa/);
        await act(async () => { document.body.querySelectorAll<HTMLElement>('.thaumaturge-archetype-tab')[2].click(); });
        expect(document.body.textContent).toContain('raccolta di piccoli oggetti');
        expect(document.body.textContent).not.toMatch(/Riserva di Esoterica|Rifocalizza|Spendi/);
    });
});
