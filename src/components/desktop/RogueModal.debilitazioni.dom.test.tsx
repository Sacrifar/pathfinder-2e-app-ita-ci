// @vitest-environment happy-dom
/**
 * Le spunte di Colpo Debilitante nella finestra del Ladro non cancellano la scelta di un livello più alto (invariante del builder): abbassare il
 * livello, cambiare la spunta e rialzare deve ritrovare quello che c'era.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';
import { backToCloseCore } from '../../hooks/useBackToClose';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Props = { isOpen: boolean; onClose: () => void; character: Character; onCharacterUpdate: (c: Character) => void };
type Mod = {
    rogue: (level: number, saved?: string[]) => Character;
    fighterRogue: (level: number, saved?: string[]) => Character;
    view: (c: Character) => Character;
    writeBack: (c: Character, v: Character) => Character;
    active: (c: Character) => string[];
    label: (id: string) => string;
    RogueModal: React.FC<Props>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

/** Metodiche al 10°, Sanguinante al 12° */
const FEATS = [
    { featId: 'methodical-debilitations', level: 10, source: 'class', slotType: 'class' },
    { featId: 'bloody-debilitation', level: 12, source: 'class', slotType: 'class' },
] as Character['feats'];

beforeAll(async () => {
    const types = await import('../../types');
    const meta = await import('../../data/classMetadata');
    const recalc = await import('../../utils/characterRecalculator');
    const second = await import('../../utils/secondaryClassView');
    const change = await import('../../utils/secondaryClassModalChange');
    const debilitations = await import('../../utils/rogueDebilitations');
    const modal = await import('./RogueModal');
    const lang = await import('../../hooks/useLanguage');
    const rogueId = meta.getClassIdByName('Rogue')!;
    m = {
        rogue: (level, saved) => recalc.recalculateCharacter({
            ...types.createEmptyCharacter(), level, classId: rogueId, feats: FEATS, rogueDebilitations: saved,
        } as Character),
        fighterRogue: (level, saved) => {
            const c = types.createEmptyCharacter();
            return recalc.recalculateCharacter({
                ...c, level, classId: meta.getClassIdByName('Fighter')!, secondaryClassId: rogueId, feats: FEATS, rogueDebilitations: saved,
                variantRules: { ...c.variantRules, dualClass: true },
            } as Character);
        },
        view: c => second.secondaryClassModalView(c)!,
        writeBack: change.applySecondaryClassModalChange,
        active: c => debilitations.getActiveDebilitations(c).map(d => d.id),
        label: id => debilitations.ROGUE_DEBILITATIONS.find(d => d.id === id)!.it,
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
afterEach(async () => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    if (backToCloseCore.depth() > 0) await new Promise(resolve => setTimeout(resolve, 50));
    backToCloseCore.reset();
});

const render = async (character: Character, onUpdate: (c: Character) => void) => {
    await act(async () => {
        root.render(<m.LanguageProvider><m.RogueModal isOpen onClose={() => { /* nulla */ }} character={character} onCharacterUpdate={onUpdate} /></m.LanguageProvider>);
    });
};
const openSneakTab = async () => {
    const tab = [...document.querySelectorAll<HTMLButtonElement>('.rogue-tab')].find(b => /\d+d6/.test(b.textContent ?? ''))!;
    await act(async () => { tab.click(); });
};
const checkbox = (id: string) => [...document.querySelectorAll('.debilitations label')]
    .find(l => l.textContent!.trim().startsWith(m.label(id)))!.querySelector('input')!;

/** Un clic vero sulla spunta, con la finestra al livello chiesto; torna la scheda scritta, allo stesso livello */
const tick = async (character: Character, id: string): Promise<Character> => {
    let written: Character | undefined;
    await render(character, c => { written = c; });
    if (!document.querySelector('.debilitations')) await openSneakTab();
    expect(checkbox(id).disabled, `spunta «${id}» abilitata`).toBe(false);
    await act(async () => { checkbox(id).click(); });
    expect(written, `spunta «${id}»: la finestra scrive`).toBeDefined();
    return written!;
};

interface Row {
    name: string;
    saved?: string[];
    level: number;
    clicks: string[];
    /** livello -> debilitazioni attive dopo i clic */
    after: Record<number, string[]>;
}

const ROWS: Row[] = [
    { name: '10° abbassato al 9°: la scelta del 10° torna', saved: ['prevent-flanking'], level: 9, clicks: ['enfeebled'],
        after: { 9: ['enfeebled'], 10: ['prevent-flanking'] } },
    { name: '9°: spunta e rispunta, la scelta del 10° resta', saved: ['prevent-flanking'], level: 9, clicks: ['enfeebled', 'enfeebled'],
        after: { 9: [], 10: ['prevent-flanking'] } },
    { name: '15° abbassato al 14°: tolta la prima, la seconda resta del 15°', saved: ['enfeebled', 'speed-penalty'], level: 14, clicks: ['enfeebled'],
        after: { 14: [], 15: ['speed-penalty'] } },
    { name: '14°: tolta la prima e scelta un\'altra, quella del 15° resta', saved: ['enfeebled', 'speed-penalty'], level: 14, clicks: ['enfeebled', 'reduce-cover'],
        after: { 14: ['reduce-cover'], 15: ['reduce-cover', 'speed-penalty'] } },
    { name: '14°: si può scegliere quella che era del 15°', saved: ['enfeebled', 'speed-penalty'], level: 14, clicks: ['enfeebled', 'speed-penalty'],
        after: { 14: ['speed-penalty'], 15: ['speed-penalty'] } },
    { name: '15°: il posto lasciato libero si riempie', saved: ['enfeebled', 'speed-penalty'], level: 15, clicks: ['enfeebled', 'reduce-cover'],
        after: { 14: ['reduce-cover'], 15: ['reduce-cover', 'speed-penalty'] } },
    { name: '15°: tolte tutte e due', saved: ['enfeebled', 'speed-penalty'], level: 15, clicks: ['enfeebled', 'speed-penalty'],
        after: { 14: [], 15: [] } },
    { name: '10°: tolta la scelta e spuntata quella fatta al 9°', saved: ['prevent-flanking', 'enfeebled'], level: 10, clicks: ['prevent-flanking', 'enfeebled'],
        after: { 9: ['enfeebled'], 10: ['enfeebled'] } },
    { name: 'scheda vecchia senza il campo', saved: undefined, level: 10, clicks: ['enfeebled'],
        after: { 10: ['enfeebled'] } },
    { name: 'scheda vecchia con la Sanguinante del 12° salvata e il livello a 10', saved: ['bloody'], level: 10, clicks: ['enfeebled'],
        after: { 10: ['enfeebled'], 12: ['bloody'] } },
];

describe('RogueModal: le spunte di Colpo Debilitante e il livello', () => {
    it.each(ROWS)('$name', async ({ saved, level, clicks, after }) => {
        let character = m.rogue(level, saved);
        for (const id of clicks) character = await tick(character, id);
        for (const [at, expected] of Object.entries(after)) {
            expect(m.active({ ...character, level: Number(at) }), `al ${at}°`).toEqual(expected);
        }
    });

    it('Doppia Classe (Ladro seconda): la scelta del 10° torna dopo il passaggio dalla vista', async () => {
        const full = m.fighterRogue(9, ['prevent-flanking']);
        const view = await tick(m.view(full), 'enfeebled');
        const written = m.writeBack(full, view);
        expect(m.active(written), 'al 9°').toEqual(['enfeebled']);
        expect(m.active({ ...written, level: 10 }), 'al 10°').toEqual(['prevent-flanking']);
    });
});
