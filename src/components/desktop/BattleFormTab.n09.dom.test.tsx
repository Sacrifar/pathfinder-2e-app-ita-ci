// @vitest-environment happy-dom
/**
 * N09 (fix 1G): cio' che il giocatore vede nella scheda Forma, in italiano: la spunta della CA del coro, le proprieta' dei Colpi, il tentacolo di
 * Devouring Dark Form e il bonus ai tiri salvezza (che e' una spunta sul tiro del personaggio, non qui). Pragma valido solo per questo file.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itStrings } from '../../i18n/it';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getBattleForms } from '../../data/battleForms';
import { activateBattleForm } from '../../utils/battleFormState';
import { BattleFormTab } from './BattleFormTab';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => itStrings[k] ?? k, language: 'it' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const inForm = (name: string, rank: number, choices: Record<string, string>): Character => {
    const wizard = {
        ...createEmptyCharacter(), level: 19,
        abilityScores: { str: 18, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        hitPoints: { current: 100, max: 100, temporary: 0 },
    } as Character;
    return activateBattleForm(wizard, { formId: getBattleForms().find(f => f.name === name)!.id, rank, choices });
};

const show = async (character: Character) => act(async () => { root.render(<BattleFormTab character={character} onCharacterUpdate={() => undefined} />); });
const text = () => container.textContent ?? '';

beforeAll(async () => { await loadContentTranslations(); }, 120_000);
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
});

describe('BattleFormTab: effetti N09', () => {
    it('coro: la spunta aggiunge 1 alla CA mostrata, e la toglie', async () => {
        await show(inForm('Angel Form', 7, { 'angel-form': 'choral' }));
        const ac = () => container.querySelector('[data-stat="ac"] .battle-form-stat-value')!.textContent;
        expect(ac()).toBe('41');
        const label = container.querySelector('[data-ac-switch="ac-0"]')!;
        expect(label.textContent).toContain('+1 CA, solo se:');
        expect(label.textContent).not.toMatch(/auditory|sonic|item:/i);
        const box = label.querySelector('input')!;
        await act(async () => { box.click(); });
        expect(ac()).toBe('42');
        await act(async () => { box.click(); });
        expect(ac()).toBe('41');
    });

    it('unicorno: danno spirituale nel tiro del corno e nota del Tocco Spettrale su ogni Colpo', async () => {
        await show(inForm('Fey Form', 4, { 'fey-form': 'unicorn' }));
        expect(container.querySelectorAll('[data-property="ghost-touch"]')).toHaveLength(2);
        expect(text()).toContain('Effetti della runa Tocco Spettrale');
        expect(container.querySelector('[data-strike="horn"]')!.textContent).toContain('1d10+8+1');
        expect(text()).not.toContain('battleForm.');
    });

    it('Devouring Dark Form: squalo dal 2° rango ed elementale d\'acqua dal 5°, come dice l\'incantesimo', async () => {
        const animist = (level: number) => ({
            ...createEmptyCharacter(), level, spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), focusSpells: ['wTldMJx0vyBAehrI'] },
        } as unknown as Character);
        const selects = () => Array.from(container.querySelectorAll<HTMLSelectElement>('.battle-form-picker select'));
        const formPick = () => selects().find(s => Array.from(s.options).some(o => o.value === 'tentacle'))!;
        const offered = () => Array.from(formPick().options).map(o => o.value).filter(v => ['tentacle', 'shark', 'water-elemental'].includes(v));
        const pickRank = async (rank: number) => {
            const label = Array.from(container.querySelectorAll('.battle-form-picker label')).find(l => l.firstElementChild?.textContent === itStrings['battleForm.rank'])!;
            const select = label.querySelector('select')!;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, String(rank));
                select.dispatchEvent(new Event('change', { bubbles: true }));
            });
        };

        await show(animist(1));
        expect(offered()).toEqual(['tentacle']);
        await show(animist(9));
        expect(offered()).toEqual(['tentacle']);
        await pickRank(2);
        expect(offered()).toEqual(['tentacle', 'shark']);
        await pickRank(5);
        expect(offered()).toEqual(['tentacle', 'shark', 'water-elemental']);
    });

    it('Deinonico: il sanguinamento persistente di 1 è scritto sull\'artiglio, senza un tasto che non tira niente', async () => {
        await show(inForm('Dinosaur Form (Deinonychus)', 4, {}));
        const extra = container.querySelector('[data-strike="talon"] [data-extra="persistent"]')!;
        expect(extra.textContent).toContain('+1');
        expect(extra.textContent).toContain('persistente');
        expect(extra.querySelector('button')).toBeNull();
    });

    // Il d6 è danno del Colpo: con un colpo critico raddoppia, per il bersaglio e per chi usa la forma
    it('Ceustodaemon: la riga del contraccolpo dice anche «×2 con un colpo critico», su fauci e artiglio', async () => {
        await show(inForm('Daemon Form (Ceustodaemon)', 6, {}));
        const rows = Array.from(container.querySelectorAll('[data-extra="recoil"]'));
        expect(rows).toHaveLength(2);
        for (const row of rows) {
            expect(row.textContent).toContain('subisci anche tu lo stesso danno (×2 con un colpo critico)');
            expect(row.querySelector('button')!.textContent).toBe('Tira 1d6');
        }
    });

    it('Luna: i danni da fuoco contano come d\'argento', async () => {
        await show(inForm('Cosmic Form', 7, { 'cosmic-form': 'moon' }));
        expect(text()).toContain('I danni da fuoco contano come d\'argento');
    });

    it('tentacolo: Colpo del personaggio, niente avvisi di forma da battaglia', async () => {
        await show(inForm('Devouring Dark Form', 1, { 'devouring-dark-form': 'tentacle' }));
        const tentacle = container.querySelector('[data-strike="tentacle"]')!;
        expect(tentacle.textContent).toContain('Tentacolo');
        expect(tentacle.textContent).toContain('1d8+4');
        expect(tentacle.textContent).toContain('Attacco senz\'armi del tuo personaggio');
        expect(text()).toContain(itStrings['battleForm.warn.morph']);
        expect(text()).not.toContain(itStrings['battleForm.warn.items']);
        expect(text()).not.toContain(itStrings['battleForm.warn.noCast']);
    });
});
