// @vitest-environment happy-dom
/**
 * La riga di un incantesimo da oggetto con una frequenza sotto il giorno (Berretto del Trovatore, Ipnotizzare una volta all'ora):
 * la frequenza è scritta accanto al nome, e speso l'uso compare «Disponibile di nuovo». Due al giorno: contatore 2/2 (Amuleto del Passaggio).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getGear, getSpells } from '../../../data/pf2e-loader';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../../utils/customItems';
import { getClassIdByName } from '../../../data/classMetadata';
import { it as dictionary } from '../../../i18n/it';
import { loadContentTranslations } from '../../../data/i18n';
import { getContentNameIt } from '../../../data/translations';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { SpellsPanel } from '../SpellsPanel';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const wearing = (name: string): Character => {
    const item = { id: getGear().find(i => i.name === name)!.id, instanceId: 'i-item', name, bulk: 0, quantity: 1, invested: true } as EquippedItem;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment: [item] } as Character);
};

let container: HTMLDivElement;
let root: Root | undefined;
const Sheet = ({ initial }: { initial: Character }) => {
    const [character, setCharacter] = useState(initial);
    return <SpellsPanel character={character} onCharacterUpdate={setCharacter} />;
};

async function open(character: Character): Promise<void> {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><DiceRollerProvider><Sheet initial={character} /></DiceRollerProvider></LanguageProvider>); });
    const innate = Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''));
    if (innate) await act(async () => { innate.click(); });
}
const row = (spell: string) => Array.from(container.querySelectorAll<HTMLElement>('.item-granted-spells .spell-row'))
    .find(r => r.querySelector('.spell-name-text')?.textContent?.startsWith(spell))!;
const left = (spell: string) => row(spell).querySelector('.spell-row-uses')!.textContent;
const click = async (spell: string, testId: string) => { await act(async () => { row(spell).querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click(); }); };

beforeAll(async () => { await loadContentTranslations(); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
});

describe('righe degli oggetti: frequenze che non sono «una al giorno»', () => {
    it('ogni ora: scritta accanto al nome, e l\'uso speso torna con «Disponibile di nuovo»', async () => {
        await open(wearing("Troubadour's Cap"));
        expect(row('Ipnotizzare').querySelector('[data-testid="item-spell-frequency"]')!.textContent).toContain(dictionary['customItem.spellFrequency.once-per-hour']);
        expect(row('Spruzzo Prismatico').querySelector('[data-testid="item-spell-frequency"]')).toBeNull();
        expect(row('Ipnotizzare').querySelector('[data-testid="item-spell-restore"]')).toBeNull();

        await click('Ipnotizzare', 'item-spell-cast');
        expect(left('Ipnotizzare')).toBe('0/1');
        expect(row('Ipnotizzare').querySelector('[data-testid="item-spell-restore"]')!.textContent).toBe(dictionary['spells.shape.restore']);

        await click('Ipnotizzare', 'item-spell-restore');
        expect(left('Ipnotizzare')).toBe('1/1');
    });

    it('oggetto creato dal giocatore, ogni ora: stessa scritta e stesso «Disponibile di nuovo», sulla riga innata', async () => {
        const heal = getSpells().find(s => s.name === 'Heal')!;
        const ring = {
            ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Anello orario', grantedSpells: [{ spellId: heal.id, rank: 3, frequency: 'once-per-hour', tradition: 'divine' }] }),
            worn: true,
        };
        await open(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, equipment: [ring] } as Character));
        const innateRow = () => Array.from(container.querySelectorAll<HTMLElement>('.spell-row')).find(r => r.textContent?.includes('Anello orario'))!;
        const press = async (selector: string) => { await act(async () => { innateRow().querySelector<HTMLButtonElement>(selector)!.click(); }); };
        const usesLeft = () => innateRow().querySelector('.spell-row-uses')!.textContent;

        expect(innateRow().querySelector('[data-testid="innate-spell-frequency"]')?.textContent).toContain(dictionary['customItem.spellFrequency.once-per-hour']);
        expect(innateRow().querySelector('[data-testid="innate-spell-restore"]')).toBeNull();

        await press('.spell-cast-btn.innate-spell');
        expect(usesLeft()).toBe('0/1');
        expect(innateRow().querySelector('[data-testid="innate-spell-restore"]')?.textContent).toBe(dictionary['spells.shape.restore']);

        await press('[data-testid="innate-spell-restore"]');
        expect(usesLeft()).toBe('1/1');
    });

    it('Verga della Negazione: «Si ricarica dopo l\'uso», non «una volta all\'ora», con «Disponibile di nuovo»', async () => {
        await open(wearing('Rod of Negation'));
        expect(row('Dissolvi Magia').querySelector('[data-testid="item-spell-frequency"]')!.textContent).toBe(` · ${dictionary['customItem.spellFrequency.recharge']}`);
        await click('Dissolvi Magia', 'item-spell-cast');
        expect(left('Dissolvi Magia')).toBe('0/1');
        await click('Dissolvi Magia', 'item-spell-restore');
        expect(left('Dissolvi Magia')).toBe('1/1');
    });

    it('due al giorno: 2/2, poi 1/2, senza pulsante di ripristino', async () => {
        await open(wearing('Passage Charm'));
        expect(left('Oscurità')).toBe('2/2');
        await click('Oscurità', 'item-spell-cast');
        expect(left('Oscurità')).toBe('1/2');
        await click('Oscurità', 'item-spell-cast');
        expect(left('Oscurità')).toBe('0/2');
        expect(row('Oscurità').querySelector('[data-testid="item-spell-restore"]')).toBeNull();
    });
});

// fix-investiti-2: i periodi nuovi, «una volta sola» e la riserva di ranghi dell'Anello della Deviazione degli Incantesimi
describe('righe degli oggetti: periodi brevi, una volta sola, riserva di ranghi', () => {
    /** La riga dell'oggetto (nome italiano dell'oggetto nella riga) */
    const itemRow = (item: string) => Array.from(container.querySelectorAll<HTMLElement>('.item-granted-spells .spell-row'))
        .find(r => r.querySelector('.spell-name-text')?.textContent?.includes(getContentNameIt('equipment', item) ?? item))!;
    const tap = async (item: string, testId: string) => { await act(async () => { itemRow(item).querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click(); }); };
    const usesOf = (item: string) => itemRow(item).querySelector('.spell-row-uses')!.textContent;

    it.each([
        ['Blast Foot (Greater)', 'customItem.spellFrequency.once-per-minute'],
        ['Aluum Charm', 'itemSpell.frequency.round'],
        ['Phylactery of Faithfulness (Greater)', 'itemSpell.frequency.30min'],
    ])('%s: il periodo scritto accanto al nome, speso torna con «Disponibile di nuovo»', async (item, key) => {
        await open(wearing(item));
        expect(itemRow(item).querySelector('[data-testid="item-spell-frequency"]')!.textContent).toContain(dictionary[key as keyof typeof dictionary]);
        expect(usesOf(item)).toBe('1/1');
        await tap(item, 'item-spell-cast');
        expect(usesOf(item)).toBe('0/1');
        await tap(item, 'item-spell-restore');
        expect(usesOf(item)).toBe('1/1');
    });

    it('Anello dei Desideri Recalcitranti: «Una volta sola», e un clic sbagliato si annulla a mano', async () => {
        await open(wearing('Ring Of Recalcitrant Wishes'));
        const item = 'Ring Of Recalcitrant Wishes';
        expect(itemRow(item).querySelector('[data-testid="item-spell-frequency"]')!.textContent).toContain(dictionary['itemSpell.frequency.once']);
        await tap(item, 'item-spell-cast');
        expect(usesOf(item)).toBe('0/1');
        await tap(item, 'item-spell-restore');
        expect(usesOf(item)).toBe('1/1');
    });

    it('Anello della Deviazione degli Incantesimi: 9/9 ranghi, «Lancia» col rango scelto ne spende altrettanti, il menu arriva solo a quelli rimasti', async () => {
        await open(wearing('Ring of Spell Turning'));
        const item = 'Ring of Spell Turning';
        expect(itemRow(item).querySelector('[data-testid="item-spell-frequency"]')!.textContent).toContain(dictionary['itemSpell.frequency.rankPool'].replace('{n}', '9'));
        expect(usesOf(item)).toBe('9/9');
        const select = () => itemRow(item).querySelector<HTMLSelectElement>('[data-testid="item-rank-pool"]')!;
        expect(Array.from(select().options).map(o => o.value)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
        await act(async () => {
            const s = select();
            Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(s, '4');
            s.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await tap(item, 'item-spell-cast');
        expect(usesOf(item)).toBe('5/9');
        expect(Array.from(select().options).map(o => o.value)).toEqual(['1', '2', '3', '4', '5']);
        // il riposo, non un pulsante: la riserva è giornaliera
        expect(itemRow(item).querySelector('[data-testid="item-spell-restore"]')).toBeNull();
    });

    it('Terzo Occhio: Individuazione del Magico è una riga «Costante», senza «Lancia» né contatore; Vista Verace resta 1/1', async () => {
        await open(wearing('Third Eye'));
        const detect = row('Individuazione del Magico');
        expect(detect.querySelector('.spell-row-uses')!.textContent).toBe(dictionary['customItem.spellFrequency.constant']);
        expect(detect.querySelector('[data-testid="item-spell-cast"]')).toBeNull();
        expect(detect.querySelector('[data-testid="item-spell-restore"]')).toBeNull();
        expect(left('Vista Verace')).toBe('1/1');
    });

    it('Mago col solo Guscio Dimenticato: riga «Costante» di Velo di Riservatezza, senza la striscia di attacco e CD degli oggetti (non si lancia)', async () => {
        const shell = { id: 'zPSImy0ENQjnRJNs', instanceId: 'i-shell', name: 'Forgotten Shell', bulk: 0, quantity: 1, invested: true } as EquippedItem;
        await open(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 13, equipment: [shell] } as Character));
        expect(row('Velo di Riservatezza').querySelector('.spell-row-uses')!.textContent).toBe(dictionary['customItem.spellFrequency.constant']);
        expect(container.querySelector('.item-granted-spells > .item-stats-strip')).toBeNull();
    });
});
