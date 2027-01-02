// @vitest-environment happy-dom
/**
 * Creature L0c: il tracciato dell'iniziativa e il registro dei tiri dicono il nome della creatura nella lingua di chi legge, ma il nome
 * SALVATO in sessione resta quello scritto (inglese): rinomina, iniziativa e copie lo leggono ancora com'è.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import type { InitiativeEntry, SessionRoll } from '../../services/gmSessionLogic';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ui = vi.hoisted(() => ({ language: 'it' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => ((ui.language === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key, language: ui.language }),
}));

import { SessionPanel } from './SessionPanel';
import { getSessionCharacterStats } from '../../services/gmSessionCharacter';
import { createEmptyCharacter } from '../../types/character';
import { loadContentTranslations } from '../../data/i18n';

const entry = (id: string, name: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry =>
    ({ id, name, total: 15, isMonster: true, dex: 1, order: 1, monsterId: 'm-rat', ...extra }) as InitiativeEntry;
const roll = (extra: Partial<SessionRoll>): SessionRoll => ({
    id: 'r1', uid: 'gm', rollerName: 'GM', characterName: 'Giant Rat 2', kind: 'roll', visibility: 'public', perception: 0, formula: '1d20+6', total: 18,
    rolls: [], modifier: 6, isCritSuccess: false, isCritFailure: false, timestamp: 1000, label: 'Giant Rat 2: Jaws - Attack (1st)',
    labelParts: [{ s: 'Giant Rat 2: ' }, { s: 'Jaws' }, { s: ' - ' }, { k: 'gm.rollAttack' }, { s: ' (' }, { k: 'gm.attackNth1' }, { s: ')' }],
    monsterId: 'm-rat', monsterName: 'Giant Rat 2', ...extra,
}) as SessionRoll;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    ui.language = 'it';
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
});

interface Handlers { onRename: ReturnType<typeof vi.fn>; onTurn: ReturnType<typeof vi.fn> }
async function mount(options: { entries?: InitiativeEntry[]; rolls?: SessionRoll[]; gm?: boolean; handMadeMonsterIds?: ReadonlySet<string>; language?: string } = {}): Promise<Handlers> {
    ui.language = options.language ?? 'it';
    const handlers: Handlers = { onRename: vi.fn(), onTurn: vi.fn() };
    const entries = options.entries ?? [entry('e1', 'Giant Rat 2'), entry('e2', 'Quick Rat', { monsterId: undefined }), { id: 'p1', name: 'Seelah', total: 12, isMonster: false, dex: 2, order: 2 } as InitiativeEntry];
    await act(async () => {
        root.render(<SessionPanel entries={entries} currentTurn="e1" gm={options.gm ?? true} onTurn={handlers.onTurn} rolls={options.rolls ?? []} secretRollIds={[]}
            onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined}
            onRename={options.gm === false ? undefined : handlers.onRename} handMadeMonsterIds={options.handMadeMonsterIds} />);
    });
    return handlers;
}
/** QA n256 R5: nome e numero stanno nella loro riga, l'abilità sotto (fuori dal taglio). */
const nameLines = () => Array.from(container.querySelectorAll('.gm-combatant-name > .gm-combatant-name-line')).map(node => node.textContent);
const copyNumbers =() => Array.from(container.querySelectorAll('.gm-combatant-name-copy')).map(node => node.textContent);
const names = () =>Array.from(container.querySelectorAll('.gm-combatant-name')).map(node => node.textContent?.replace(/\s+/g, ' ').trim());

describe('SessionPanel: nomi dei mostri nella lingua di chi legge', () => {
    it('in italiano il mostro del bestiario è tradotto (anche numerato), il combattente veloce e il giocatore no', async () => {
        await mount();
        expect(names()[0]).toContain('Ratto Gigante 2');
        expect(names()[1]).toContain('Quick Rat');
        expect(names()[2]).toContain('Seelah');
        expect(container.querySelector('.gm-combatant-name')?.getAttribute('title')).toBe('Ratto Gigante 2');
        expect(container.querySelector('.gm-next-turn-name')?.textContent).toContain('Quick Rat');
    });

    it('FL-A3: un giocatore inglese senza nome pubblica "" e il GM italiano legge «Giocatore» nel tracciato e nel registro', async () => {
        // ciò che il dispositivo del giocatore pubblica non dipende dalla sua lingua
        const published = getSessionCharacterStats({ ...createEmptyCharacter(), name: '' }).characterName;
        expect(published).toBe('');
        const player = { id: 'p1', name: published, total: 12, isMonster: false, dex: 2, order: 2 } as InitiativeEntry;
        const playerRoll = roll({ id: 'r2', uid: 'p1', rollerName: 'account-del-giocatore', characterName: published, monsterId: undefined, monsterName: undefined, label: 'Stealth Check', labelParts: undefined });
        await mount({ entries: [entry('e1', 'Giant Rat 2'), player], rolls: [playerRoll] });
        expect(names()[1]).toContain('Giocatore');
        // «Prossimo:» (il turno è del ratto, il prossimo è il giocatore)
        expect(container.querySelector('.gm-next-turn-name')?.textContent).toContain('Giocatore');
        expect(container.querySelector('.gm-roll-who')?.textContent).toBe('Giocatore');
        expect(container.querySelector('[title=""]')).toBeNull();
        expect(container.textContent).not.toContain('Unknown Adventurer');
        expect(container.textContent).not.toContain('account-del-giocatore');
    });

    it('QA n255: il numero della copia è un elemento a parte (l’ellissi taglia solo il nome)', async () => {
        await mount();
        expect(copyNumbers()).toEqual([' 2']);
        expect(container.querySelector('.gm-combatant-name-base')?.textContent).toBe('Ratto Gigante');
    });

    it('QA n257: al tavolo del giocatore il numero sta dentro il nome, subito dopo l’ultima parola (niente spazio quando va a capo)', async () => {
        await mount({ gm: false });
        expect(container.querySelector('.gm-combatant-name-base > .gm-combatant-name-copy')?.textContent).toBe(' 2');
        expect(nameLines()[0]).toBe('Ratto Gigante 2');
    });

    it('QA n257 (rev. #592 B1): su un tiro Solo GM di iniziativa l’avviso è scritto a schermo, non solo nel title', async () => {
        await mount({ entries: [], rolls: [roll({ id: 'r9', kind: 'initiative', visibility: 'gm' })] });
        // il registro dei tiri può essere chiuso: l'intestazione lo apre
        if (!container.querySelector('.gm-roll-choice')) await act(async () => { container.querySelector<HTMLElement>('.gm-rolls-toggle, [aria-expanded="false"]')?.click(); });
        expect(container.querySelector('.gm-roll-choice-note')?.textContent).toBe('Aggiungendola, i giocatori vedranno nome e iniziativa.');
    });

    it('QA n257 (rev. #592 B2): la lista del giocatore ha la sua classe, quella del GM no', async () => {
        await mount({ gm: false });
        expect(container.querySelector('.gm-combatant-list.gm-combatant-list--player')).not.toBeNull();
        await mount();
        expect(container.querySelector('.gm-combatant-list--player')).toBeNull();
    });

    it('QA n256 R5: «· Furtività» sta sotto la riga del nome, anche su un mostro senza numero', async () => {
        await mount({ entries: [entry('e1', 'Giant Rat 2', { initiativeSkill: 'stealth' }), entry('e2', 'Quick Rat', { monsterId: undefined, initiativeSkill: 'stealth' })] });
        expect(nameLines()).toEqual(['Ratto Gigante 2', 'Quick Rat']);
        expect(container.querySelector('.gm-combatant-name > small')?.textContent).toContain('Furtività');
    });

    it('in inglese nulla cambia', async () => {
        await mount({ language: 'en' });
        expect(names()[0]).toContain('Giant Rat 2');
        expect(container.textContent).not.toContain('Ratto Gigante');
    });

    it('sul dispositivo del GM un mostro creato a mano resta com\'è scritto', async () => {
        await mount({ handMadeMonsterIds: new Set(['m-rat']) });
        expect(names()[0]).toContain('Giant Rat 2');
    });

    it('la rinomina parte dal nome salvato, non da quello tradotto, e salva ciò che il GM scrive', async () => {
        const handlers = await mount();
        const rename = container.querySelector<HTMLButtonElement>('.gm-rename-btn')!;
        await act(async () => { rename.click(); });
        const input = container.querySelector<HTMLInputElement>('.gm-rename-input')!;
        expect(input.value).toBe('Giant Rat 2');
        expect(rename.getAttribute('aria-label')).toContain('Ratto Gigante 2');
        expect(handlers.onRename).not.toHaveBeenCalled();
    });

    it('i pulsanti del tracciato nominano il mostro tradotto (aria-label), le azioni passano gli id', async () => {
        const handlers = await mount();
        const remove = Array.from(container.querySelectorAll('[aria-label]')).map(node => node.getAttribute('aria-label') ?? '');
        expect(remove.some(label => label.includes('Ratto Gigante 2'))).toBe(true);
        expect(remove.some(label => label.includes('Giant Rat 2'))).toBe(false);
        const setTurn = container.querySelector<HTMLButtonElement>('.gm-set-turn-btn')!;
        await act(async () => { setTurn.click(); });
        expect(handlers.onTurn).toHaveBeenCalledWith('e2', 1);
    });
});

describe('SessionPanel: registro dei tiri', () => {
    const rollsText = () => container.querySelector('.gm-rolls-feed')?.textContent ?? '';
    const open = async (extra: Parameters<typeof mount>[0] = {}) => {
        localStorage.setItem('pf2e-gm-rolls-open', 'true');
        return mount({ rolls: [roll({})], ...extra });
    };

    it('il nome della creatura e il Colpo della tabella sono nella lingua di chi legge', async () => {
        await open();
        expect(rollsText()).toContain('Ratto Gigante 2');
        expect(rollsText()).toContain('Fauci');
        expect(rollsText()).not.toContain('Giant Rat');
    });

    it('in inglese, o per un mostro a mano, resta com\'è scritto', async () => {
        await open({ language: 'en' });
        expect(rollsText()).toContain('Giant Rat 2');
        root.unmount();
        root = createRoot(container);
        await open({ handMadeMonsterIds: new Set(['m-rat']) });
        expect(rollsText()).toContain('Giant Rat 2');
    });

    it('QA n258: l’arma di un giocatore in inglese è detta in italiano dal GM', async () => {
        await loadContentTranslations();
        await open({ rolls: [roll({ uid: 'p1', monsterId: undefined, monsterName: undefined, characterName: 'Horatio', label: 'Attack: Shortbow', labelParts: [{ k: 'weapons.attack' }, { s: ': ' }, { en: 'Shortbow', it: 'Shortbow' }] })] });
        expect(rollsText()).toContain('Attacco: Arco Corto');
    });

    it('un tiro di un giocatore, o senza monsterId, non cambia', async () => {
        await open({ rolls: [roll({ monsterId: undefined, monsterName: undefined, characterName: 'Giant Rat 2' })] });
        expect(rollsText()).toContain('Giant Rat 2');
    });
});
