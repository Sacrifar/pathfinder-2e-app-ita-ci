// @vitest-environment happy-dom
/**
 * Prova 2 del banco: riproduzioni scritte per le voci senza un test nato con la correzione. Verdi sul codice di oggi, rosse con la
 * patch `../Bxxx.patch` della stessa voce. Non fanno parte della suite né del banco.
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../../../src/hooks/useDiceRoller';
import { LanguageProvider } from '../../../../src/hooks/useLanguage';
import { getClassIdByName } from '../../../../src/data/classMetadata';
import { getDeityData } from '../../../../src/data/deities';
import { DEITY_BLOCKS } from '../../../../src/data/deityTranslations';
import { getFeats, getSpells, type LoadedSpell } from '../../../../src/data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../../../src/types/character';
import { recalculateCharacter } from '../../../../src/utils/characterRecalculator';
import { ActionDetailContent } from '../../../../src/components/desktop/DetailModal';
import { FeatsPanel } from '../../../../src/components/desktop/FeatsPanel';
import { SpellsPanel } from '../../../../src/components/desktop/SpellsPanel';
import { MobileProfileStats } from '../../../../src/components/mobile/MobileSheetControls';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('niente 3D')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeAll(() => { getFeats(); getSpells(); }, 60_000);
beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); document.body.innerHTML = ''; localStorage.clear(); });

const monta = async (el: ReactElement) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{el}</DiceRollerProvider></LanguageProvider>); });
};
const niente = () => undefined;
const incantesimo = (name: string): LoadedSpell => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`manca ${name}`);
    return s;
};
const pg = (classe: string, level: number, over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level, ...over } as Character);

describe('B014', () => {
    it('Raffica di Forza innata: il numero di azioni si sceglie nella riga e cambia il danno', async () => {
        const base = pg('Bard', 1);
        const innato = { spellId: incantesimo('Force Barrage').id, uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' };
        const character = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [innato] } } as Character;
        await monta(<SpellsPanel character={character} onCharacterUpdate={niente} />);
        await act(async () => { [...container.querySelectorAll<HTMLElement>('.subtab-btn')].find(b => /innat/i.test(b.textContent ?? ''))!.click(); });
        const cella = () => container.querySelector<HTMLElement>('.spell-row .spell-row-damage')!;
        const danno = () => { const c = cella().cloneNode(true) as HTMLElement; c.querySelectorAll('select').forEach(s => s.remove()); return c.textContent; };
        expect(cella(), 'riga innata').toBeTruthy();
        const una = danno();
        const select = cella().querySelector('select');
        expect(select, 'selettore delle azioni').toBeTruthy();
        await act(async () => { select!.value = '3'; select!.dispatchEvent(new Event('change', { bubbles: true })); });
        expect(danno()).not.toBe(una);
    });
});

describe('B100', () => {
    it('lo stesso termine inglese ha una sola resa in tutti i blocchi delle divinità', () => {
        const testi = Object.assign({}, ...DEITY_BLOCKS.map(b => b.data)) as Record<string, Record<string, string>>;
        const rese = new Map<string, Set<string>>();
        for (const d of getDeityData()) for (const campo of ['areasOfConcern', 'sacredAnimal', 'sacredColors'] as const) {
            const en = d[campo]?.split(',').map(x => x.trim().toLowerCase());
            const ita = testi[d.id]?.[campo]?.split(',').map(x => x.trim().toLowerCase());
            if (!en || !ita || en.length !== ita.length) continue;
            en.forEach((termine, i) => { rese.set(termine, (rese.get(termine) ?? new Set()).add(ita[i])); });
        }
        for (const termine of ['weather', 'fate', 'tan']) expect([...rese.get(termine)!], termine).toHaveLength(1);
    });
});

describe('B126', () => {
    it('la taglia si legge nel profilo del telefono anche quando non c’è niente da scegliere', async () => {
        const nano = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 1 } as Character);
        await monta(<MobileProfileStats character={nano} onCharacterUpdate={niente} />);
        expect([...container.querySelectorAll('dt')].map(x => x.textContent)).toContain('Taglia');
    });
});

describe('B251', () => {
    it('il dettaglio di un trucchetto di un Bardo di 5° mostra il danno intensificato', async () => {
        const spell = incantesimo('Telekinetic Projectile');
        const base = pg('Bard', 5);
        const character = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: [...(base.spellcasting?.knownSpells ?? []), spell.id] } } as Character;
        await monta(<SpellsPanel character={character} onCharacterUpdate={niente} />);
        const riga = [...container.querySelectorAll<HTMLElement>('.spell-row')].find(r => r.textContent!.includes(spell.nameIt ?? spell.name));
        expect(riga, 'riga del trucchetto').toBeTruthy();
        await act(async () => { riga!.querySelector<HTMLElement>('.spell-row-name.clickable')!.click(); });
        const testo = [...document.querySelectorAll('.damage-text')].map(e => e.textContent).join('|');
        expect(testo).toContain('4d6');
    });
});

describe('B262', () => {
    it('la descrizione di un’azione tiene elenchi e grassetti', async () => {
        await monta(<ActionDetailContent name="Prova" cost="1" description="" traits={[]} rawDescription="<p>Scegli:</p><ul><li><strong>Primo</strong> uno</li><li>due</li></ul>" />);
        expect(container.querySelectorAll('.action-full-description li')).toHaveLength(2);
    });
});

describe('B291', () => {
    it('«Sfoglia talenti» della scheda: la categoria di ogni talento è in italiano', async () => {
        await monta(<FeatsPanel character={pg('Rogue', 1)} onFeatClick={niente} onAddFeat={niente} />);
        await act(async () => { container.querySelector<HTMLButtonElement>('.header-btn')!.click(); });
        const categorie = new Set([...document.querySelectorAll('.feat-item-category')].map(e => e.textContent!.trim()));
        expect(categorie.size).toBeGreaterThan(0);
        for (const inglese of ['skill', 'class', 'general', 'ancestry']) expect([...categorie]).not.toContain(inglese);
    });
});

describe('B340', () => {
    it('il livello del talento è abbreviato «Liv.», non «Lv.»', async () => {
        const talento = getFeats().find(f => f.name === 'Toughness')!;
        const character = pg('Rogue', 3, { feats: [{ featId: talento.rawId || talento.id, level: 3, source: 'general', slotType: 'general' }] } as Partial<Character>);
        await monta(<FeatsPanel character={character} onFeatClick={niente} />);
        const livelli = [...container.querySelectorAll('.feat-item-level, .feat-level')].map(e => e.textContent!.trim());
        expect(livelli.length).toBeGreaterThan(0);
        for (const l of livelli) expect(l).toMatch(/^Liv\. /);
    });
});
