// @vitest-environment happy-dom
/**
 * Un oggetto che lancia un trucchetto a un rango scritto (Luce dell'Alba, Superiore: rango 3): la riga e la finestra dei dadi usano quel rango,
 * non quello che il trucchetto avrebbe col livello del personaggio. Un incantesimo di focalizzazione al suo rango base (Ali di Drago
 * dell'Apertura Alare del Wyrm) non guadagna il «(5)» accanto al nome.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getGear } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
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
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };
const Sheet = ({ initial }: { initial: Character }) => {
    const [character, setCharacter] = useState(initial);
    return <SpellsPanel character={character} onCharacterUpdate={setCharacter} />;
};

async function open(character: Character): Promise<void> {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><DiceRollerProvider><Probe /><Sheet initial={character} /></DiceRollerProvider></LanguageProvider>); });
    const innate = Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''));
    if (innate) await act(async () => { innate.click(); });
}
const nameIt = (spell: string) => getContentNameIt('spell', spell)!;
const row = (spell: string) => Array.from(container.querySelectorAll<HTMLElement>('.item-granted-spells .spell-row'))
    .find(r => r.querySelector('.spell-name-text')?.textContent?.startsWith(nameIt(spell)))!;
/** Il nome com'è scritto nella riga, con l'eventuale rango, senza il nome dell'oggetto */
const title = (spell: string) => row(spell).querySelector('.spell-name-text')!.textContent!.split(' · ')[0];

beforeAll(async () => { await loadContentTranslations(); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
});

describe('righe degli oggetti: trucchetti e incantesimi di focalizzazione a un rango proprio', () => {
    it('Luce dell\'Alba (Superiore) su un mago di 20°: Sferzata Vitale (3) con 4d6, nella riga e nella finestra dei dadi', async () => {
        await open(wearing('Dawnlight (Greater)'));
        expect(title('Vitality Lash')).toBe(`${nameIt('Vitality Lash')} (3)`);
        expect(row('Vitality Lash').querySelector('.spell-row-damage')!.textContent).toContain('4d6');
        await act(async () => { row('Vitality Lash').querySelector<HTMLButtonElement>('[data-testid="item-spell-cast"]')!.click(); });
        expect(api.pendingSpellData!.damage).toContain('4d6');
        expect(api.pendingSpellData!.heightenedLevel).toBe(3);
    });

    it('Apertura Alare del Wyrm: Ali di Drago è al suo rango base, senza «(5)»', async () => {
        await open(wearing("Wyrm's Wingspan"));
        expect(title('Dragon Wings')).toBe(nameIt('Dragon Wings'));
    });
});
