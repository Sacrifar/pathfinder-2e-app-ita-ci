// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';
import { getWeapons } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { createFamiliar } from '../../data/pets';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { setFeatDailyPick } from '../../utils/featDailyPicks';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from '../../utils/strikeData';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';
import { PetsPanel } from './PetsPanel';
import { SpellsPanel } from './SpellsPanel';

let box: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); });
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    box = document.createElement('div');
    document.body.appendChild(box);
    root = createRoot(box);
});
afterEach(() => {
    act(() => root.unmount());
    box.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.unstubAllGlobals();
});

function Dice() {
    const data = useDiceRoller().pendingSpellData;
    return <output>{data?.textRolls?.map(r => r.damage).join('/')}</output>;
}
async function mount(file: string, Panel: typeof PetsPanel | typeof SpellsPanel, setup?: (c: Character) => Character) {
    const path = join(process.cwd(), 'scripts/qa/fixtures', file + '.json');
    const state = { current: prepareStoredCharacter(JSON.parse(readFileSync(path, 'utf8'))) };
    if (setup) state.current = setup(state.current);
    function Sheet() {
        const [character, set] = useState(state.current);
        state.current = character;
        const props = { character, onCharacterUpdate: (c: Character) => set(recalculateCharacter(c)) };
        return <><SituationalEffectsPanel {...props} /><Panel {...props} />
            {Panel === SpellsPanel && <><PetsPanel {...props} /><Dice /></>}</>;
    }
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Sheet /></DiceRollerProvider></LanguageProvider>); });
    return state;
}
function choose(label: string, value: string) {
    const select = [...box.querySelectorAll('label.situational-toggle')].find(l => l.querySelector('span')?.textContent?.includes(label))?.querySelector('select');
    expect(select, label).toBeTruthy();
    act(() => {
        select!.value = value;
        select!.dispatchEvent(new Event('change', { bubbles: true }));
    });
}
const click = (node: Element | null | undefined) => {
    if (!(node instanceof HTMLElement)) throw new Error('Elemento HTML da cliccare assente o non valido');
    act(() => node.click());
};
const button = (label: string) => [...box.querySelectorAll('button')].find(b => b.textContent?.trim() === label || b.getAttribute('aria-label') === label);

describe('Difetti anteriori · comandi nella scheda italiana', () => {
    it('DA1 · arma, protezione del padrone e terzo posto del famiglio', async () => {
        const state = await mount('DA1-conrasu-emissario-L13', PetsPanel);
        const item = getEquippedStrikeItems(state.current, getWeapons()).find(i => i.name === 'Glaive')!;
        expect(getStrikeLine(state.current, item, { language: 'it', t: k => k }).baseAttackBonus).toBe(17);
        choose("Protezione dall'Energia (energia", 'fire');
        choose("Protezione dall'Energia (grado", '3');
        expect(state.current.resistances).toContainEqual(expect.objectContaining({ type: 'fire', value: 7 }));
        click(button('Modifica'));
        click([...box.querySelectorAll('div')].find(d => d.textContent === 'Radioso'));
        click(button('Applica'));
        expect(box.textContent).toContain('vuoto 6');
    });

    it('DA1 · una vecchia doppia scelta divina segnala Radioso inattivo fino alla rimozione di Luminoso', async () => {
        await mount('DA1-conrasu-emissario-L13', PetsPanel, c => ({
            ...c, pets: [createFamiliar('Pip', ['fam-luminous', 'fam-radiant'])],
        }));
        expect(box.textContent).toContain('Radioso, non attiva');
        expect(box.textContent).not.toContain('vuoto 6');
        click(button('Modifica'));
        click([...box.querySelectorAll('div')].find(d => d.textContent === 'Luminoso'));
        click(button('Applica'));
        expect(box.textContent).not.toContain('Radioso, non attiva');
        expect(box.textContent).toContain('vuoto 6');
    });

    it('DA2 · Evoca sulla riga e Aggiungi evocazione in Compagni seguono il prestito', async () => {
        await mount('DA2-furiasangue-L8', SpellsPanel);
        click(box.querySelector('[data-testid="bloodrager-harvest"]'));
        choose('Bevitore di Incantesimi', 'animal-3');
        const row = [...box.querySelectorAll('.spell-row')].find(r => r.textContent?.includes('Evoca Animale'));
        expect(row).toBeTruthy();
        expect(row?.querySelector('.spell-summon-btn')?.textContent).toContain('Evoca');
        for (const trigger of [row?.querySelector<HTMLButtonElement>('.spell-summon-btn'), button('+ Aggiungi evocazione')]) {
            click(trigger);
            expect(document.querySelector<HTMLOptionElement>('.summon-picker-modal option[value="3"]')?.selected).toBe(true);
            click(document.querySelector('.summon-picker-modal .modal-close'));
        }
        choose('Bevitore di Incantesimi', '');
        expect(box.querySelector('.spell-summon-btn')).toBeNull();
        expect(button('+ Aggiungi evocazione')).toBeUndefined();
    });

    it('DA2 · Evoca anche quando il Furiasangue ha una voce di archetipo separata', async () => {
        await mount('DA2-furiasangue-L8', SpellsPanel, c => {
            const sc = c.spellcasting!;
            const entry = { ...sc, archetypeSlug: 'bloodrager', archetype: 'Bloodrager', cantrips: 2 };
            const picked = setFeatDailyPick(c, 'spelldrinker', 'spelldrinker', 'animal-3');
            return { ...picked, spellcasting: { ...sc, archetypeCasting: 'Sorcerer Archetype', archetypeEntry: entry } };
        });
        const row = box.querySelector('.archetype-spellcasting-section .spell-row');
        expect(row?.textContent).toContain('Evoca Animale');
        click(row?.querySelector('.spell-summon-btn'));
        expect(document.querySelector<HTMLOptionElement>('.summon-picker-modal option[value="3"]')?.selected).toBe(true);
    });

    it('DA2 · i dadi del Dardo appreso e del soffio al 3° restano distinti', async () => {
        const id = 'ZxHC7V7HtjUsB8zH';
        const state = await mount('DA2-furiasangue-L8', SpellsPanel, c => ({
            ...c, spellcasting: { ...c.spellcasting!, knownSpells: [id], spellRanks: { [id]: 3 } },
        }));
        click(box.querySelector('[data-testid="bloodrager-harvest"]'));
        choose('Bevitore di Incantesimi', 'dragon-3');
        choose('danno del soffio', 'cold');
        const rows = () => [...box.querySelectorAll('#spell-rank-rows-3 .spell-row')].filter(r => r.textContent?.includes('Dardo Ardente'));
        expect(rows()).toHaveLength(2);
        for (const [i, type] of ['fire', 'cold'].entries()) {
            click(rows()[i].querySelector('.spell-row-actions.clickable'));
            expect(box.querySelector('output')?.textContent).toBe('3d6 ' + type + '/6d6 ' + type);
        }
        expect(state.current.spellcasting?.spellSlots[3].used).toBe(0);
        click(rows()[0].querySelector('.spell-cast-btn'));
        expect(state.current.spellcasting?.spellSlots[3].used).toBe(1);
        choose('Bevitore di Incantesimi', '');
        expect(rows()).toHaveLength(1);
        expect(rows()[0].querySelector('.locked-icon')).toBeNull();
        expect(state.current.spellcasting?.spellRanks?.[id]).toBe(3);
    });

    it('DA2 · Raccogliere il Sangue, scelta, lancio e fine del prestito', async () => {
        const state = await mount('DA2-furiasangue-L8', SpellsPanel);
        click(box.querySelector('[data-testid="bloodrager-harvest"]'));
        const pick = 'Bevitore di Incantesimi';
        const row = () => [...box.querySelectorAll('.spell-row')].find(r => r.textContent?.includes('Crisi Mistica'));
        choose(pick, 'humanoid-3');
        expect(row()?.querySelector('.locked-icon')?.getAttribute('title')).toContain(pick);
        expect(row()?.querySelector('.spell-remove-btn')).toBeNull();
        click(row()?.querySelector('.spell-cast-btn'));
        expect(state.current.spellcasting?.spellSlots[3].used).toBe(1);
        expect(box.querySelector('[data-testid="bloodrager-drained"]')?.textContent).toContain('Risucchiato 1');
        choose(pick, '');
        expect(row()).toBeUndefined();
    });
});
