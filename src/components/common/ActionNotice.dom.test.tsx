// @vitest-environment happy-dom
/**
 * SF2-UX L9 (S12, D2): ActionNotice. Le quattro azioni (livello con +/−, importazione dal menu della scheda, «Ripristina tutti gli slot»
 * (scheda mobile: test in MobileCharacterSheet.test.tsx), incantesimo lanciato con slot) producono un elemento role="status" col testo
 * localizzato (it ed en); dopo 3 s sparisce; due azioni ravvicinate → un solo avviso, col testo dell'ultima.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpells } from '../../data/pf2e-loader';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { useCharacterMenuActions } from '../../hooks/useCharacterMenuActions';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { _resetActionNoticeForTests, ACTION_NOTICE_MS, getActionNotice, showActionNotice } from '../../utils/actionNotice';
import type { BuildChoice } from '../desktop/LevelSidebar';
import { announceLevelChange } from '../desktop/levelSections';
import { SpellsPanel } from '../desktop/SpellsPanel';
import { ActionNotice } from './ActionNotice';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const statuses = (): HTMLElement[] => Array.from(container.querySelectorAll<HTMLElement>('[role="status"]'));
/** Text of the notice on screen ('' = none). The live region stays in the DOM, empty and hidden by CSS. */
const noticeText = (): string => statuses().map(el => el.textContent ?? '').join('');
const wait = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
    vi.useFakeTimers();
    _resetActionNoticeForTests();
    localStorage.clear();
    _resetCharacterStorageForTests();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
    _resetCharacterStorageForTests();
    _resetActionNoticeForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const setLanguage = (language: 'en' | 'it') => localStorage.setItem('pf2e-language', language);
const text = (language: 'en' | 'it', key: string): string => (language === 'it' ? italian : en)[key];

describe('ActionNotice: comportamento del componente', () => {
    it('alla scadenza conserva lo spazio solo sulle finestre già aperte', async () => {
        await act(async () => { root.render(<><ActionNotice /><div className="modal-overlay" /></>); });
        await act(async () => { showActionNotice('Livello 5'); });
        await wait(ACTION_NOTICE_MS);
        expect(noticeText()).toBe('');
        expect(container.querySelector('.modal-overlay')?.hasAttribute('data-notice-space')).toBe(true);
        await act(async () => { root.render(<><ActionNotice /><div key="next" className="modal-overlay" /></>); });
        expect(container.querySelector('.modal-overlay')?.hasAttribute('data-notice-space')).toBe(false);
    });

    it('role="status" aria-live="polite", vuoto senza avvisi; il testo compare, dopo 3 s sparisce', async () => {
        await act(async () => { root.render(<ActionNotice />); });
        expect(statuses()).toHaveLength(1);
        expect(statuses()[0].getAttribute('aria-live')).toBe('polite');
        expect(noticeText()).toBe('');
        await act(async () => { showActionNotice('Slot ripristinati'); });
        expect(noticeText()).toBe('Slot ripristinati');
        await wait(ACTION_NOTICE_MS - 1);
        expect(noticeText()).toBe('Slot ripristinati');
        await wait(1);
        expect(noticeText()).toBe('');
        expect(statuses()[0].hasChildNodes()).toBe(false); // :empty → hidden by CSS
    });

    it('due avvisi ravvicinati: un solo elemento, il testo dell\'ultimo, e la durata riparte dal nuovo', async () => {
        await act(async () => { root.render(<ActionNotice />); });
        await act(async () => { showActionNotice('Primo'); });
        await wait(2000);
        await act(async () => { showActionNotice('Secondo'); });
        expect(statuses()).toHaveLength(1);
        expect(noticeText()).toBe('Secondo');
        await wait(2000); // 4 s dal primo, 2 s dal secondo: il timer del primo non lo cancella
        expect(noticeText()).toBe('Secondo');
        await wait(1000);
        expect(noticeText()).toBe('');
    });

    it('la regione viva sta sempre nell\'albero (vuota, nascosta solo alla vista): niente display:none; lo stesso testo due volte di fila = due aggiornamenti', async () => {
        await act(async () => { root.render(<ActionNotice />); });
        const region = statuses()[0];
        expect(region.hasChildNodes()).toBe(false);
        const css = readFileSync(resolve(process.cwd(), 'src/styles/action-notice.css'), 'utf8');
        const emptyRule = css.match(/\.action-notice:empty\s*\{([^}]*)\}/)?.[1] ?? '';
        expect(emptyRule).toContain('clip-path');
        expect(emptyRule).not.toMatch(/display\s*:\s*none/);
        const added: string[] = [];
        const observer = new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(n => added.push(n.textContent ?? ''))));
        observer.observe(region, { childList: true, subtree: true });
        await act(async () => { showActionNotice('Slot ripristinati'); });
        const first = region.firstElementChild;
        await act(async () => { showActionNotice('Slot ripristinati'); });
        await Promise.resolve(); // MutationObserver callbacks are microtasks
        observer.disconnect();
        expect(statuses()[0]).toBe(region); // the region itself is never replaced
        expect(region.firstElementChild).not.toBe(first); // new node → announced again
        expect(region.childNodes).toHaveLength(1);
        expect(noticeText()).toBe('Slot ripristinati');
        expect(added).toEqual(['Slot ripristinati', 'Slot ripristinati']); // two updates
    });

    it('_resetActionNoticeForTests azzera l\'avviso ma non gli ascoltatori: un ActionNotice montato mostra il nuovo avviso', async () => {
        await act(async () => { root.render(<ActionNotice />); });
        await act(async () => { showActionNotice('Vecchio'); });
        expect(noticeText()).toBe('Vecchio');
        const oldId = getActionNotice()!.id;
        await act(async () => { _resetActionNoticeForTests(); });
        expect(getActionNotice()).toBeNull();
        expect(noticeText()).toBe('');
        await act(async () => { showActionNotice('Nuovo'); });
        expect(noticeText()).toBe('Nuovo');
        expect(getActionNotice()?.id).toBe(oldId + 1); // il contatore non riparte da zero dopo il reset: gli id restano crescenti
    });

    it('timer ripulito allo smontaggio', async () => {
        await act(async () => { root.render(<ActionNotice />); });
        await act(async () => { showActionNotice('Ciao'); });
        expect(vi.getTimerCount()).toBe(1);
        await act(async () => { root.unmount(); });
        expect(vi.getTimerCount()).toBe(0);
        root = createRoot(container);
    });

    it('un avviso lanciato poco prima del rimontaggio (importazione → altra scheda) resta per il tempo che gli rimane', async () => {
        await act(async () => { showActionNotice('Importato'); });
        await wait(1000);
        await act(async () => { root.render(<ActionNotice />); });
        expect(noticeText()).toBe('Importato');
        await wait(1999);
        expect(noticeText()).toBe('Importato');
        await wait(1);
        expect(noticeText()).toBe('');
    });
});

describe.each(['it', 'en'] as const)('le quattro azioni (%s)', language => {
    beforeEach(() => { setLanguage(language); });

    it('announceLevelChange: «Livello N: M scelte da fare» (una sola: «1 scelta da fare») o «Livello N»; due avvisi → un solo elemento', async () => {
        const pending = (id: string): BuildChoice => ({ id, type: 'generalFeat', label: id, value: '', required: true, onClick: vi.fn() });
        const sections = [
            { level: 3, choices: [] },
            { level: 4, choices: [pending('a'), pending('b')] },
            { level: 5, choices: [pending('c')] },
        ];
        const t = (key: string) => text(language, key);
        await act(async () => { root.render(<ActionNotice />); });
        await act(async () => { announceLevelChange(sections, 4, t); });
        expect(noticeText()).toBe(`${text(language, 'builder.level')} 4: ${text(language, 'builder.choicesToMakeMany').replace('{count}', '2')}`);
        expect(noticeText()).toBe(language === 'it' ? 'Livello 4: 2 scelte da fare' : 'Level 4: 2 choices to make');
        await act(async () => { announceLevelChange(sections, 5, t); });
        expect(noticeText()).toBe(`${text(language, 'builder.level')} 5: ${text(language, 'builder.choicesToMakeMany').replace('{count}', '3')}`);
        await act(async () => { announceLevelChange(sections, 3, t); }); // nothing pending up to level 3
        expect(statuses()).toHaveLength(1);
        expect(noticeText()).toBe(`${text(language, 'builder.level')} 3`);
        await act(async () => { announceLevelChange([{ level: 5, choices: [pending('c')] }], 5, t); });
        expect(noticeText()).toBe(`${text(language, 'builder.level')} 5: ${text(language, 'builder.choicesToMakeOne')}`);
        await wait(ACTION_NOTICE_MS);
        expect(noticeText()).toBe('');
    });

    it('importazione riuscita dal menu della scheda: avviso «importato» al posto dell\'alert, che sparisce dopo 3 s', async () => {
        const alertSpy = vi.fn();
        vi.stubGlobal('alert', alertSpy);
        vi.stubGlobal('FileReader', class {
            onload?: (event: { target: { result: string } }) => void;
            readAsText(file: Blob) { void file.text().then(result => this.onload?.({ target: { result } })); }
        });
        let actions: ReturnType<typeof useCharacterMenuActions>;
        function Probe() {
            actions = useCharacterMenuActions({ ...createEmptyCharacter(), id: 'corrente' } as Character);
            return <ActionNotice />;
        }
        await act(async () => { root.render(<MemoryRouter><LanguageProvider><Probe /></LanguageProvider></MemoryRouter>); });
        const file = new Blob([JSON.stringify({ ...createEmptyCharacter(), id: 'dal-file', name: 'Ok' })]) as File;
        await act(async () => { await actions!.handleImportJSON(file); });
        expect(alertSpy).not.toHaveBeenCalled();
        expect(noticeText()).toBe(text(language, 'menu.importedAsNew'));
        await wait(ACTION_NOTICE_MS);
        expect(noticeText()).toBe('');
    });

    it('incantesimo lanciato con slot in SpellsPanel: «Grado 1: 2 slot rimasti»; poi «1 slot rimasto»; un solo avviso', async () => {
        const spell = getSpells().find(s => s.rank === 1 && s.name === 'Fear');
        expect(spell, 'Fear (rank 1) is in the dataset').toBeDefined();
        const base = createEmptyCharacter();
        let character: Character = {
            ...base, id: 'pg-cast', level: 3, classId: getClassIdByName('Bard')!,
            spellcasting: {
                ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
                spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [spell!.id],
            },
        };
        const onCharacterUpdate = vi.fn((next: Character) => { character = next; });
        const render = () => act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider>
                <SpellsPanel character={character} onCharacterUpdate={onCharacterUpdate} /><ActionNotice />
            </DiceRollerProvider></LanguageProvider>);
        });
        await render();
        const castButton = () => container.querySelector<HTMLButtonElement>('.spell-row-cast .spell-cast-btn')!;
        await act(async () => { castButton().click(); });
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(character.spellcasting!.spellSlots[1].used).toBe(1);
        expect(noticeText()).toBe(language === 'it' ? 'Grado 1: 2 slot rimasti' : 'Rank 1: 2 slots left');
        await render();
        await act(async () => { castButton().click(); });
        expect(statuses()).toHaveLength(1);
        expect(noticeText()).toBe(language === 'it' ? 'Grado 1: 1 slot rimasto' : 'Rank 1: 1 slot left');
        await wait(ACTION_NOTICE_MS);
        expect(noticeText()).toBe('');
    });
});
