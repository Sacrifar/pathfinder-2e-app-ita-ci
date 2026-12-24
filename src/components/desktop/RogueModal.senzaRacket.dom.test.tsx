// @vitest-environment happy-dom
/**
 * QA di ricontrollo N-4: la finestra del Ladro senza Racket scelto mostra comunque Attacco Furtivo e Colpo Debilitante
 * (privilegi del Ladro che non dipendono dal racket), più un avviso che porta alla scelta del Racket (nessun racket di partenza).
 * Vale anche con il Ladro come seconda classe (Classe Doppia): la finestra lavora sulla vista della seconda classe.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Props = { isOpen: boolean; onClose: () => void; character: Character; onCharacterUpdate: (c: Character) => void };
type Mod = {
    rogue: (level: number, extra?: Partial<Character>) => Character;
    fighterRogue: (level: number) => Character;
    view: (c: Character) => Character;
    writeBack: (c: Character, v: Character) => Character;
    RogueModal: React.FC<Props>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const meta = await import('../../data/classMetadata');
    const recalc = await import('../../utils/characterRecalculator');
    const second = await import('../../utils/secondaryClassView');
    const change = await import('../../utils/secondaryClassModalChange');
    const modal = await import('./RogueModal');
    const lang = await import('../../hooks/useLanguage');
    const rogueId = meta.getClassIdByName('Rogue')!;
    m = {
        rogue: (level, extra = {}) => recalc.recalculateCharacter({ ...types.createEmptyCharacter(), level, classId: rogueId, ...extra } as Character),
        fighterRogue: level => {
            const c = types.createEmptyCharacter();
            return recalc.recalculateCharacter({
                ...c, level, classId: meta.getClassIdByName('Fighter')!, secondaryClassId: rogueId,
                abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
                variantRules: { ...c.variantRules, dualClass: true },
            } as Character);
        },
        view: c => second.secondaryClassModalView(c)!,
        writeBack: change.applySecondaryClassModalChange,
        RogueModal: modal.RogueModal,
        LanguageProvider: lang.LanguageProvider,
    };
});
beforeEach(() => {
    try { localStorage.setItem('pf2e-language', 'it'); } catch { /* senza localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); document.body.innerHTML = ''; });

const render = async (character: Character, onUpdate: (c: Character) => void = () => { /* nulla */ }) => {
    await act(async () => {
        root.render(<m.LanguageProvider><m.RogueModal isOpen onClose={() => { /* nulla */ }} character={character} onCharacterUpdate={onUpdate} /></m.LanguageProvider>);
    });
};
const warning = () => document.querySelector('.rogue-racket-missing');
const openSneakTab = async () => {
    const tab = [...document.querySelectorAll('.rogue-tab')].find(b => b.className.includes('rogue-tab') && /\d+d6/.test(b.textContent ?? '')) as HTMLButtonElement;
    await act(async () => { tab.click(); });
};
const pickFirstRacketAndAccept = async () => {
    await act(async () => { (warning()!.querySelector('button') as HTMLButtonElement).click(); });
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    // nessun racket di partenza: niente di già scelto e conferma spenta
    expect(dialog.querySelector('.browser-item.selected')).toBeNull();
    expect((dialog.querySelector('.modal-btn-primary') as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { (dialog.querySelector('.browser-item') as HTMLButtonElement).click(); });
    await act(async () => { (dialog.querySelector('.modal-btn-primary') as HTMLButtonElement).click(); });
};

describe('Finestra del Ladro senza Racket', () => {
    it('prima classe: avviso con pulsante, Attacco Furtivo in panoramica, Colpo Debilitante nella linguetta Attacco Furtivo', async () => {
        await render(m.rogue(9, { rogueDebilitations: ['enfeebled'] }));
        expect(warning()).toBeTruthy();
        expect(warning()!.querySelector('button')).toBeTruthy();
        expect(document.querySelector('.sneak-attack-summary')).toBeTruthy();
        expect(document.querySelector('.quick-stats')).toBeTruthy();
        expect(document.querySelector('.racket-info')).toBeNull();
        await openSneakTab();
        const deb = document.querySelector('.debilitations');
        expect(deb).toBeTruthy();
        expect(deb!.querySelectorAll('input[type="checkbox"]').length).toBeGreaterThanOrEqual(2);
        expect((deb!.querySelector('input[type="checkbox"]') as HTMLInputElement).checked).toBe(true);
    });

    it('prima classe: il pulsante apre la scelta del Racket e la conferma lo salva', async () => {
        let updated: Character | undefined;
        await render(m.rogue(5), c => { updated = c; });
        await pickFirstRacketAndAccept();
        expect(updated?.classSpecializationId).toBeTruthy();
    });

    it('con il Racket scelto niente avviso e le informazioni del Racket ci sono', async () => {
        await render(m.rogue(9, { classSpecializationId: 'racket_thief' }));
        expect(warning()).toBeNull();
        expect(document.querySelector('.racket-info')).toBeTruthy();
        await openSneakTab();
        expect(document.querySelector('.debilitations')).toBeTruthy();
    });

    // QA finale FL-B3 e FL-B2: maiuscole del glossario nella finestra e una sola indicazione del «solo critico» nell'elenco
    it('italiano: «Attacco Furtivo» su linguetta e titolo, «Bonus Ladro», Debilitazione Critica con una sola indicazione', async () => {
        await render(m.rogue(12, {
            classSpecializationId: 'racket_thief',
            feats: [{ featId: 'critical-debilitation', level: 10, source: 'class', slotType: 'class' }],
        }));
        await openSneakTab();
        const tab = [...document.querySelectorAll('.rogue-tab')].find(b => /\d+d6/.test(b.textContent ?? ''));
        expect(tab?.textContent).toContain('Attacco Furtivo');
        const titoli = [...document.querySelectorAll('h3, h4')].map(h => h.textContent?.trim() ?? '');
        expect(titoli.some(t => t.startsWith('Attacco Furtivo'))).toBe(true);
        expect(titoli).toContain('Bonus Ladro');
        const critica = [...document.querySelectorAll('.debilitations label')].find(l => l.textContent?.includes('Paralizzato'));
        expect(critica?.textContent).toContain('[Solo sul colpo critico]');
        expect(critica?.textContent?.match(/critico/gi)).toHaveLength(1);
    });

    it('Ladro come seconda classe (Classe Doppia): stessa cosa sulla vista della seconda classe, e il racket va nella seconda classe', async () => {
        let updated: Character | undefined;
        const c = m.fighterRogue(9);
        await render(m.view(c), v => { updated = m.writeBack(c, v); });
        expect(warning()).toBeTruthy();
        expect(document.querySelector('.sneak-attack-summary')).toBeTruthy();
        await openSneakTab();
        expect(document.querySelector('.debilitations')).toBeTruthy();
        // torna in panoramica per l'avviso
        const overview = document.querySelector('.rogue-tab') as HTMLButtonElement;
        await act(async () => { overview.click(); });
        await pickFirstRacketAndAccept();
        expect(updated?.secondaryClassSpecializationId).toBeTruthy();
        expect(updated?.classSpecializationId).toBeFalsy();
    });
});
