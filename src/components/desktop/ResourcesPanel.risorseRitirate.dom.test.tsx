// @vitest-environment happy-dom
/**
 * QA n275 e revisione #653: il pannello Risorse non propone più le risorse fuori regola («Canale Energetico» del Chierico,
 * «Punti Ki» del Monaco, «Punti Focalizzazione» fissi a 3 dello Stregone, «Reazione» per incontro del Campione). Una scheda
 * salvata che le ha già caricate le tiene come risorse sue: si leggono, si usano e si eliminano.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { importCharacterFromJSON, withUsedCustomDefinitions } from '../../utils/characterExport';
import { ResourcesPanel } from './ResourcesPanel';
import panelSource from './ResourcesPanel.tsx?raw';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const sheet = (className: string, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: classes.find(x => x.name === className)!.id, level: 5, ...extra,
});
const render = async (character: Character, onCharacterUpdate: (c: Character) => void = () => undefined) => {
    await act(async () => { root.render(<ResourcesPanel character={character} onCharacterUpdate={onCharacterUpdate} />); });
};
const loadButton = () => Array.from(container.querySelectorAll('button')).find(b => b.textContent === (itDict as Record<string, string>)['resources.loadClassResourcesShort']);

describe('Risorse di classe fuori regola ritirate', () => {
    it.each(['Cleric', 'Monk', 'Sorcerer', 'Champion'])('%s: niente «Carica risorse di classe»', async (className) => {
        await render(sheet(className));
        expect(loadButton()).toBeUndefined();
    });

    it('l’Alchimista ha ancora il suo tasto (il controllo sopra vede il tasto quando c’è)', async () => {
        await render(sheet('Alchemist'));
        expect(loadButton()).toBeTruthy();
    });

    it.each([['Cleric', 'Canale Energetico'], ['Monk', 'Punti Ki'], ['Sorcerer', 'Punti Focalizzazione'], ['Champion', 'Reazione']])('%s con «%s» salvato: resta dopo il caricamento e si può eliminare', async (className, name) => {
        const saved = { id: 'old', name, max: 3, current: 1, frequency: 'daily' as const };
        const loaded = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(sheet(className, { customResources: [saved] })))));
        expect(loaded.customResources).toEqual([saved]);
        const updates: Character[] = [];
        await render(loaded, c => updates.push(c));
        expect(container.querySelector('.resource-name')?.textContent).toBe(name);
        expect(container.querySelector('.resource-value')?.textContent).toBe('1 / 3');
        const remove = container.querySelector(`.resource-card button[aria-label="${(itDict as Record<string, string>)['actions.delete']}"]`) as HTMLButtonElement;
        await act(async () => { remove.click(); });
        expect(updates.at(-1)?.customResources).toEqual([]);
    });

    it('«Carica risorse classe» premuto due volte non duplica le Fiale Versatili: stesso risultato, uso corrente conservato', async () => {
        const updates: Character[] = [];
        const press = async (c: Character) => {
            await render(c, u => updates.push(u));
            await act(async () => { loadButton()!.click(); });
            return updates.at(-1)!;
        };
        const first = await press(sheet('Alchemist'));
        const vials = (c: Character) => (c.customResources ?? []).filter(r => r.name === 'Fiale Versatili');
        expect(vials(first)).toHaveLength(1);
        const spent = { ...first, customResources: first.customResources!.map(r => ({ ...r, current: r.max - 1 })) };
        const second = await press(spent);
        expect(second.customResources).toHaveLength(first.customResources!.length);
        expect(vials(second)).toHaveLength(1);
        expect(vials(second)[0].id).toBe(vials(first)[0].id);
        expect(vials(second)[0].max).toBe(vials(first)[0].max);
        expect(vials(second)[0].current).toBe(vials(first)[0].max - 1);
        const third = await press(second);
        expect(third.customResources).toEqual(second.customResources);
    });

    it('l’esempio del campo nome non propone il Canale Energetico', () => {
        expect(itDict['resources.namePlaceholder']).not.toMatch(/Canale/);
        expect(en['resources.namePlaceholder']).not.toMatch(/Channel/);
    });

    it('anche il testo di ripiego del campo nome nel pannello non nomina il Canale Energetico', () => {
        expect(panelSource).not.toMatch(/Channel Energy|Canale Energetico|Ki Points|Punti Ki/);
    });

    it('scheda vecchia con «Punti Ki» salvati: esporta, reimporta da JSON e le risorse restano intatte, senza doppioni di Focalizzazione', async () => {
        const saved = { id: 'ki', name: 'Punti Ki', max: 4, current: 2, frequency: 'daily' as const };
        const old = sheet('Monk', { customResources: [saved] });
        const file = new File([JSON.stringify(withUsedCustomDefinitions(old))], 'vecchia.json', { type: 'application/json' });
        const imported = await importCharacterFromJSON(file);
        const loaded = recalculateCharacter(imported);
        expect(loaded.customResources).toEqual([saved]);
        // La Riserva di Focalizzazione è la stessa con e senza la risorsa vecchia: «Punti Ki» non la alimenta né la raddoppia.
        const senza = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(sheet('Monk')))));
        expect(loaded.spellcasting?.focusPool).toBeDefined();
        expect(loaded.spellcasting?.focusPool).toEqual(senza.spellcasting?.focusPool);
        expect(loaded.spellcasting?.focusPool?.max).not.toBe(saved.max);
        await render(loaded);
        expect(loadButton()).toBeUndefined();
        const names = Array.from(container.querySelectorAll('.resource-name')).map(n => n.textContent);
        expect(names).toEqual(['Punti Ki']);
    });
});
