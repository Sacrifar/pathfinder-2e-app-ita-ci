// @vitest-environment happy-dom
/**
 * FL-2: i riti sul telefono passano da Incantesimi → Rituali. Un non incantatore addestrato in Occultismo (nessun `spellcasting`) apre il pannello
 * direttamente sui Rituali, impara un rito dal browser e lo toglie, senza errori; la riga mostra prove e costo.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpells } from '../../data/pf2e-loader';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const fighterTrainedInOccultism = (): Character => ({
    ...createEmptyCharacter(), id: 'fl2', level: 5, classId: getClassIdByName('Fighter')!,
    spellcasting: undefined,
    skills: [{ name: 'Occultism', proficiency: 'trained' }],
} as unknown as Character);

async function mount(character: Character, onUpdate: (c: Character) => void = () => undefined): Promise<void> {
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={onUpdate} /></DiceRollerProvider></LanguageProvider>);
    });
}

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('SpellsPanel: Rituali per chi non incanta (FL-2)', () => {
    it('senza classe incantatrice, innati né focus il pannello si apre sui Rituali, non su una scheda vuota', async () => {
        await mount(fighterTrainedInOccultism());
        const active = container.querySelector('.subtab-btn.active');
        expect(active?.textContent).toBe('Rituals');
        expect(container.querySelector('.empty-rituals-state')).not.toBeNull();
    });

    it('impara un rito dal browser (spellcasting nato dal nulla) e poi lo toglie; la riga ha prove e costo', async () => {
        let latest = fighterTrainedInOccultism();
        const onUpdate = (c: Character) => { latest = c; };
        await mount(latest, onUpdate);

        const ritual = getSpells().find(s => s.isRitual && s.ritualInfo?.primaryCheck && s.ritualInfo.cost)!;
        await act(async () => { (container.querySelector('.rituals-header .spell-action-btn') as HTMLButtonElement).click(); });
        expect(document.body.querySelector('.spell-browser-modal h3')?.textContent).toBe('Ritual Browser');
        const item = Array.from(document.body.querySelectorAll<HTMLElement>('.spell-list-item'))
            .find(i => i.querySelector('.spell-item-name')?.textContent === ritual.name)!;
        await act(async () => { item.click(); });
        expect(document.body.querySelector('.spell-detail [data-fact="primary"]')).not.toBeNull();
        await act(async () => { (document.body.querySelector('.add-spell-btn') as HTMLButtonElement).click(); });
        expect(latest.spellcasting?.rituals).toEqual([ritual.id]);

        await mount(latest, onUpdate);
        const row = container.querySelector('.spell-row')!;
        expect(row.querySelector('[data-fact="primary"]')?.textContent).toContain(ritual.ritualInfo!.primaryCheck);
        expect(row.querySelector('[data-fact="cost"]')).not.toBeNull();

        await act(async () => { (row.querySelector('.spell-remove-btn') as HTMLButtonElement).click(); });
        expect(latest.spellcasting?.rituals).toEqual([]);
    });
});
