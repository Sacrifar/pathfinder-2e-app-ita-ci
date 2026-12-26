// @vitest-environment happy-dom
/**
 * Linguetta Forma e riga dell'incantesimo per gli oggetti che lanciano una forma di battaglia (fix-oggetti-forme): scelta
 * dell'oggetto, limiti nei menu, consumabili usati attivando, PF temporanei dell'oggetto, testi in italiano.
 */
import React, { act, useState } from 'react';
import { readFileSync } from 'node:fs';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../../types/character';
import { getGear, getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { BattleFormTab } from './BattleFormTab';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

beforeAll(async () => { await loadContentTranslations(); }, 90_000);
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = [...getGear(), ...getWeapons()].find(i => i.name === name)!;
    return { id: found.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const character = (...equipment: EquippedItem[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level: 12, equipment, hitPoints: { current: 100, max: 100, temporary: 0 } } as Character);
const water = { spellGrant: { selectedChoice: 'water' } } as Partial<EquippedItem>;

const Harness: React.FC<{ initial: Character; panel: 'form' | 'spells' }> = ({ initial, panel }) => {
    const [c, setC] = useState(initial);
    latest = c;
    const update = (next: Character) => { latest = next; setC(next); };
    return <DiceRollerProvider>{panel === 'form' ? <BattleFormTab character={c} onCharacterUpdate={update} /> : <SpellsPanel character={c} onCharacterUpdate={update} />}</DiceRollerProvider>;
};
async function open(initial: Character, lang: 'en' | 'it', panel: 'form' | 'spells' = 'form') {
    localStorage.setItem('pf2e-language', lang);
    await act(async () => { root.render(<LanguageProvider><Harness initial={initial} panel={panel} /></LanguageProvider>); });
    if (panel === 'spells') {
        const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat|innate/i.test(b.textContent ?? '')) as HTMLElement;
        await act(async () => { tab.click(); });
    }
}
/** Il menu della scheda con questa etichetta */
const select = (label: string) => Array.from(container.querySelectorAll('.battle-form-picker label'))
    .find(l => l.querySelector('span')?.textContent === label)?.querySelector('select') as HTMLSelectElement | undefined;
const options = (label: string) => Array.from(select(label)?.options ?? []).map(o => o.textContent);
const activate = async () => { await act(async () => { (container.querySelector('.battle-form-picker .btn-primary') as HTMLElement).click(); }); };

describe('Linguetta Forma con un oggetto', () => {
    it('Sacco di Gatti: oggetto, solo gatto, grado 3; attivando non si consuma', async () => {
        await open(character(item('Bag of Cats')), 'it');
        expect(options('Quale oggetto')).toEqual(['Sacco di Gatti']);
        expect(options('Forma')).toEqual(['Forma di Animale']);
        expect(container.textContent).toContain('solo la forma da gatto');
        expect(container.textContent).toContain('Segna l\'uso con «Lancia»');
        expect(select('Grado')!.value).toBe('3');
        await activate();
        expect(latest.battleForm).toMatchObject({ rank: 3, source: 'item' });
        expect(latest.equipment).toHaveLength(1);
        expect(container.querySelector('.battle-form-meta')!.textContent).toContain('Oggetto');
    });

    it('Frammento Elementale (acqua): solo l\'acqua tra gli elementi; attivando se ne consuma uno', async () => {
        await open(character(item('Elemental Fragment', { ...water, quantity: 2 })), 'en');
        expect(options('Element')).toEqual(['Water']);
        expect(container.textContent).toContain('Switching the form on uses the item up.');
        await activate();
        expect(latest.battleForm).toMatchObject({ rank: 5, source: 'item', choices: { spellEffectElementalForm: 'water' } });
        expect(latest.equipment[0].quantity).toBe(1);
    });

    it('Riserva di Bloodhammer Select: 10 PF temporanei in anteprima e attivando; l\'ultima lascia l\'inventario e la forma resta', async () => {
        await open(character(item('Bloodhammer Reserve Select')), 'en');
        const tempHp = () => container.querySelector('[data-stat="temp-hp"] .battle-form-stat-value')!.textContent;
        expect(tempHp()).toBe('10');
        await activate();
        expect(latest.equipment).toEqual([]);
        expect(latest.hitPoints.temporary).toBe(10);
        expect(latest.battleForm).toBeDefined();
        expect(tempHp()).toBe('10');
    });

    it('Riserva di Bloodhammer: il tasto del d10', async () => {
        await open(character(item('Bloodhammer Reserve')), 'it');
        expect(container.querySelector('[data-testid="battle-form-item-roll"]')!.textContent).toBe('Tira 1d10');
    });
});

describe('Le schede del QA (le ricette del report dicono esattamente questo)', () => {
    const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));
    const pick = async (label: string, text: string) => {
        const el = select(label)!;
        el.value = Array.from(el.options).find(o => o.textContent === text)!.value;
        await act(async () => { el.dispatchEvent(new Event('change', { bubbles: true })); });
    };
    const snapshot = () => ({ oggetti: options('Quale oggetto'), rango: options('Grado') });

    it('OF1: le due famiglie; col gatto si sceglie tra Sacco e le due Riserve', async () => {
        await open(fixture('OF1-guerriero-oggetti-forme-L12'), 'it');
        expect(options('Forma')).toEqual(['Forma di Animale', 'Forma Elementale']);
        await pick('Variante', 'Forma di Animale (Gatto)');
        expect(snapshot()).toEqual({ oggetti: ['Sacco di Gatti', 'Riserva Martellosangue', 'Riserva Martellosangue Selezione'], rango: ['3'] });
        await pick('Quale oggetto', 'Riserva Martellosangue Selezione');
        expect(snapshot().rango).toEqual(['2']);
        await pick('Forma', 'Forma Elementale');
        expect(snapshot()).toEqual({ oggetti: ['Frammento Elementale (Acqua)'], rango: ['5'] });
        expect(options('Elemento')).toEqual(['Acqua']);
    });

    it('OF2: bastoni e cuore di incantesimo', async () => {
        await open(fixture('OF2-druido-bastoni-forme-L12'), 'it');
        const seen: Record<string, unknown> = {};
        for (const family of options('Forma')) {
            await pick('Forma', family!);
            seen[family!] = { ...snapshot(), ...(select('Elemento') ? { elemento: options('Elemento') } : {}) };
        }
        expect(seen).toEqual({
            'Forma di Animale': { oggetti: ['Bastone degli Animali (Maggiore)'], rango: ['3', '5'] },
            'Forma Elementale': { oggetti: ['Bastone Atmosferico (Superiore)'], rango: ['5'], elemento: ['Aria'] },
            'Forma di Dinosauro': { oggetti: ['Punta Saurica (Superiore)'], rango: ['5'] },
        });
    });
});

describe('Riga dell\'incantesimo dell\'oggetto (Incantesimi › Innati)', () => {
    it('un oggetto monouso con una forma non ha «Lancia»: si usa dalla linguetta Forma', async () => {
        await open(character(item('Spirit Bulb')), 'it', 'spells');
        const row = container.querySelector('.item-granted-spells .spell-row')!;
        expect(row.textContent).toContain('si usa dalla linguetta Forma');
        expect(row.querySelector('[data-testid="item-spell-cast"]')).toBeNull();
    });

    it('un oggetto che resta (Sacco di Gatti) ha «Lancia» e segna l\'uso del giorno', async () => {
        await open(character(item('Bag of Cats')), 'it', 'spells');
        const button = container.querySelector('.item-granted-spells [data-testid="item-spell-cast"]') as HTMLElement;
        await act(async () => { button.click(); });
        expect(Object.values(latest.equipment[0].grantedSpellCasts ?? {})).toEqual([1]);
    });
});
