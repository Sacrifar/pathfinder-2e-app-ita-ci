// @vitest-environment happy-dom
/**
 * QA-insieme F-15: Istinto Animale senza animale scelto. In Furia nessun attacco: la scheda lo dice e porta alla scelta
 * (la stessa del piano), senza scegliere un animale di partenza.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    build: (instinct: string, animal?: string, raging?: boolean) => Character;
    RageToggle: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    animalOf: (c: Character) => string | undefined;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const spec = await import('../../data/classSpecializations');
    const recalc = await import('../../utils/characterRecalculator');
    const rage = await import('../../utils/barbarianRage');
    const animal = await import('../../utils/barbarianAnimalInstinct');
    const toggle = await import('./RageToggle');
    const lang = await import('../../hooks/useLanguage');
    const barbarianId = data.classes.find(c => c.name === 'Barbarian')!.id;
    m = {
        build: (instinct, animalKey, raging = true) => {
            const specId = spec.getSpecializationsForClass(barbarianId).flatMap(s => s.options).find(o => o.name === instinct)!.id;
            const base = recalc.recalculateCharacter({
                ...types.createEmptyCharacter(), level: 3, classId: barbarianId, classSpecializationId: specId,
                ancestryId: data.ancestries.find(a => a.name === 'Human')!.id,
                ...(animalKey ? { barbarianInstinctChoice: { animal: animalKey } } : {}),
            } as Character);
            return raging ? rage.startRaging(base) : base;
        },
        RageToggle: toggle.RageToggle,
        LanguageProvider: lang.LanguageProvider,
        animalOf: animal.getAnimalChoice,
    };
});
beforeEach(() => {
    try { localStorage.setItem('pf2e-language', 'it'); } catch { /* sin localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); });

const render = async (character: Character, onUpdate: (c: Character) => void = () => { /* nulla */ }) => {
    await act(async () => {
        root.render(<m.LanguageProvider><m.RageToggle character={character} onCharacterUpdate={onUpdate} /></m.LanguageProvider>);
    });
};
const warning = () => container.querySelector('.rage-animal-missing');

it('B2014 Brutalità Ferina si sceglie una sola volta nella Furia corrente', async () => {
    let c: Character = { ...m.build('Animal Instinct', 'bear'), level: 8,
        feats: [{ featId: 'L1fnOLZQX68kTmHF', source: 'class', level: 8 }] };
    const update = (next: Character) => { c = next; };
    const select = () => container.querySelector<HTMLSelectElement>('select');
    await render(c, update);
    expect(select()).toBeTruthy();
    expect(Array.from(select()!.options).slice(1).map(o => o.textContent))
        .toEqual(['Recupero', 'Impeto', 'Parata', 'Demolitrice', 'Spazzare']);
    await act(async () => {
        select()!.value = 'sweep';
        select()!.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await render(c, update);
    expect(select()!.value).toBe('sweep');
    expect(select()!.disabled).toBe(true);
    await act(async () => container.querySelector('button')!.click());
    await render(c, update);
    expect(select()).toBeNull();
    await act(async () => container.querySelector('button')!.click());
    await render(c, update);
    expect(select()!.value).toBe('');
    expect(select()!.disabled).toBe(false);
});

describe('Furia con Istinto Animale senza animale', () => {
    it('in Furia mostra l\'avviso con il bottone che porta alla scelta', async () => {
        await render(m.build('Animal Instinct'));
        expect(warning()).toBeTruthy();
        expect(warning()!.textContent).toMatch(/animale/i);
        expect(warning()!.querySelector('button')).toBeTruthy();
    });

    it('il bottone apre la scelta dell\'animale; scegliendo, l\'animale viene salvato e non c\'è un animale di partenza', async () => {
        let updated: Character | undefined;
        const c = m.build('Animal Instinct');
        expect(m.animalOf(c)).toBeUndefined();
        await render(c, next => { updated = next; });
        await act(async () => { (warning()!.querySelector('button') as HTMLButtonElement).click(); });
        const dialog = container.querySelector('[role="dialog"]');
        expect(dialog).toBeTruthy();
        // Nessuna voce è già scelta: il bottone di conferma resta spento finché non si sceglie
        const accept = dialog!.querySelector('.modal-btn-primary') as HTMLButtonElement;
        expect(accept.disabled).toBe(true);
        expect(dialog!.querySelector('.browser-item.selected')).toBeNull();
        const bear = [...dialog!.querySelectorAll('.browser-item')].find(b => b.textContent?.trim() === 'Orso') as HTMLButtonElement;
        expect(bear).toBeTruthy();
        await act(async () => { bear.click(); });
        await act(async () => { (dialog!.querySelector('.modal-btn-primary') as HTMLButtonElement).click(); });
        expect(updated && m.animalOf(updated)).toBe('bear');
    });

    it('nessun avviso con l\'animale scelto, fuori Furia o con un altro istinto', async () => {
        await render(m.build('Animal Instinct', 'bear'));
        expect(warning()).toBeNull();
        await render(m.build('Animal Instinct', undefined, false));
        expect(warning()).toBeNull();
        await render(m.build('Fury Instinct'));
        expect(warning()).toBeNull();
    });
});
