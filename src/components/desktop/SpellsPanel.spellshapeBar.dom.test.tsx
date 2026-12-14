// @vitest-environment happy-dom
/**
 * Barra «Plasmaggio» generica nel pannello incantesimi (lotto 1 di sf2-spellshape): compare per chi ha uno dei 42 plasmaggi (41 dell'audit + Ostentatious Arrival), si arma con un
 * clic (uno alla volta), mostra il testo italiano del talento, si consuma al Lancia in ogni punto di lancio del pannello e resta come chip con ✕.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { armBarSpellshape } from '../../utils/spellshapeBar';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;
const updates = vi.fn<(c: Character) => void>();

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };

/** Stregone spontaneo di livello 10 (tutti i ranghi aperti) con due plasmaggi, un trucchetto e un incantesimo di rango 3 */
const sorcerer = (over: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-barra-plasmaggi', level: 10, classId: getClassIdByName('Sorcerer')!,
        feats: [feat('quickened-casting', 10), feat('widen-spell', 2)],
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', tradition: 'arcane',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 3, used: 0 }, 4: { max: 2, used: 0 }, 5: { max: 2, used: 0 } },
            knownSpells: [spellId('Ray of Frost'), spellId('Fireball')],
        },
        ...over,
    } as Character);
};

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { updates(n); latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
const bar = () => container.querySelector('[data-testid="spellshape-bar"]') as HTMLElement | null;
const pill = (name: string) => Array.from(bar()?.querySelectorAll('button') ?? []).find(b => (b.textContent ?? '').includes(name)) as HTMLButtonElement | undefined;
const rowOf = (name: string) => Array.from(container.querySelectorAll('.spell-row')).find(r => (r.textContent ?? '').includes(name) && r.querySelector('.spell-cast-btn')) as HTMLElement | undefined;
const castBtn = (name: string) => rowOf(name)!.querySelector('.spell-cast-btn') as HTMLButtonElement;

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    updates.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('la barra «Plasmaggio»', () => {
    it('compare per chi ha un plasmaggio, con un pulsante per ciascuno; non compare senza', async () => {
        await mount(sorcerer());
        expect(bar()).toBeTruthy();
        expect(pill('Quickened Casting')).toBeTruthy();
        expect(pill('Widen Spell')).toBeTruthy();
        act(() => root.unmount());
        root = createRoot(container);
        await mount(sorcerer({ feats: [] }));
        expect(bar()).toBeNull();
    });
    it('un talento sopra il livello non compare (invariante del builder)', async () => {
        await mount(sorcerer({ level: 6, feats: [feat('quickened-casting', 10), feat('widen-spell', 2)] }));
        expect(pill('Quickened Casting')).toBeUndefined();
        expect(pill('Widen Spell')).toBeTruthy();
    });
    it('un clic arma, un secondo clic disarma; armarne un altro sostituisce il primo', async () => {
        await mount(sorcerer());
        await act(async () => { pill('Quickened Casting')!.click(); });
        expect(latest.armedSpellshape).toBe('quickened-casting');
        expect(pill('Quickened Casting')!.className).toContain('active');
        await act(async () => { pill('Widen Spell')!.click(); });
        expect(latest.armedSpellshape).toBe('widen-spell');
        await act(async () => { pill('Widen Spell')!.click(); });
        expect(latest.armedSpellshape).toBeUndefined();
    });
    it('armato: mostra il testo del talento (italiano in italiano) con «Mostra» per il resto', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(armBarSpellshape(sorcerer(), 'quickened-casting'));
        const text = container.querySelector('[data-testid="spellshape-armed-text"]') as HTMLElement;
        expect(text).toBeTruthy();
        expect(text.textContent ?? '').toContain('Lancio Accelerato');
        const full = getFeats().find(f => f.id === 'quickened-casting')!.descriptionIt!;
        const shown = (text.textContent ?? '');
        expect(shown.length).toBeLessThan(full.length); // la descrizione di 1200 caratteri è accorciata
        const more = text.querySelector('button.spellshape-more') as HTMLButtonElement;
        expect(more).toBeTruthy();
        await act(async () => { more.click(); });
        expect((container.querySelector('[data-testid="spellshape-armed-text"]')!.textContent ?? '')).toContain(full.slice(-40));
    });
});

describe('con la barra del Mago: una sola scelta, Widen Spell in una sola riga', () => {
    const wizard = (): Character => {
        const base = createEmptyCharacter();
        return recalculateCharacter({
            ...base, id: 'pg-barra-mago', level: 8, classId: getClassIdByName('Wizard')!,
            feats: [feat('widen-spell', 1), feat('elemental-defense', 2)],
            spellcasting: { ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', tradition: 'arcane', knownSpells: [] },
        } as Character);
    };
    it('le due barre hanno titoli diversi e Widen Spell compare una volta sola (nella generica)', async () => {
        await mount(wizard());
        const wizardBar = container.querySelector('[data-testid="wizard-spellshape-bar"]') as HTMLElement;
        expect(wizardBar).toBeTruthy();
        expect(bar()!.textContent ?? '').toContain('Other spellshapes');
        expect(wizardBar.textContent ?? '').not.toContain('Widen Spell');
        const widenButtons = Array.from(container.querySelectorAll('button')).filter(b => (b.textContent ?? '').trim() === 'Widen Spell');
        expect(widenButtons).toHaveLength(1);
    });
    it('armare un plasmaggio nella barra del Mago disarma quello generico, e viceversa', async () => {
        await mount(armBarSpellshape(wizard(), 'widen-spell'));
        const wizardPill = Array.from(container.querySelectorAll('[data-testid="wizard-spellshape-bar"] button')).find(b => (b.textContent ?? '').includes('Elemental Defense')) as HTMLButtonElement;
        await act(async () => { wizardPill.click(); });
        expect(latest.wizardArmedSpellshape).toBe('elemental-defense');
        expect(latest.armedSpellshape).toBeUndefined();
        await act(async () => { pill('Widen Spell')!.click(); });
        expect(latest.armedSpellshape).toBe('widen-spell');
        expect(latest.wizardArmedSpellshape).toBeUndefined();
    });
    it('la barra del Mago compare anche con Irresistible Magic (nessun plasmaggio): la generica prende il titolo «Altri plasmaggi», non uno uguale', async () => {
        const w = wizard();
        // Irresistible Magic (liv. 6) e Widen Spell (liv. 1), senza plasmaggi del Mago
        await mount({ ...w, feats: [feat('widen-spell', 1), feat('irresistible-magic', 6)] });
        const wizardBar = container.querySelector('[data-testid="wizard-spellshape-bar"]') as HTMLElement;
        expect(wizardBar, 'la barra del Mago c\'è per Irresistible Magic').toBeTruthy();
        expect(wizardBar.textContent ?? '').toContain('Spellshape (next spell)');
        expect(bar()!.textContent ?? '').toContain('Other spellshapes');
        expect(bar()!.textContent ?? '').not.toContain('Spellshape (next spell)');
    });
    it('la barra del Mago compare anche con una resistenza attiva o un promemoria: stessa regola per il titolo', async () => {
        const w = wizard();
        const withReminder = { ...w, feats: [feat('widen-spell', 1)], wizardSpellshapeReminder: { kind: 'dizzying-spell', en: 'x', it: 'x' } } as Character;
        await mount(withReminder);
        expect(container.querySelector('[data-testid="wizard-spellshape-bar"]')).toBeTruthy();
        expect(bar()!.textContent ?? '').toContain('Other spellshapes');
        act(() => root.unmount());
        root = createRoot(container);
        const withResistance = { ...w, feats: [feat('widen-spell', 1)], resistances: [{ id: 'wizard:spellshape:energy-ablation', type: 'cold', value: 3, origin: 'manual', source: { kind: 'feat', name: 'Energy Ablation' } }] } as unknown as Character;
        await mount(withResistance);
        expect(container.querySelector('[data-testid="wizard-spellshape-bar"]')).toBeTruthy();
        expect(bar()!.textContent ?? '').toContain('Other spellshapes');
    });
    it('senza plasmaggi generici la barra del Mago non cambia titolo', async () => {
        const c = wizard();
        await mount({ ...c, feats: c.feats.filter(f => f.featId !== (getFeats().find(x => x.id === 'widen-spell')!.rawId || 'widen-spell')) });
        expect(bar()).toBeNull();
        expect(container.querySelector('[data-testid="wizard-spellshape-bar"]')!.textContent ?? '').toContain('Spellshape (next spell)');
    });
});

describe('consumo al Lancia e chip', () => {
    it('slot di uno stregone: il Lancia consuma lo slot e il plasmaggio armato, che resta come chip con ✕', async () => {
        await mount(armBarSpellshape(sorcerer(), 'quickened-casting'));
        await act(async () => { castBtn('Fireball').click(); });
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe('quickened-casting');
        expect(latest.spellcasting!.spellSlots[3].used).toBe(1);
        const chip = container.querySelector('[data-testid="spellshape-chip"]') as HTMLElement;
        expect(chip).toBeTruthy();
        expect(chip.textContent ?? '').toContain('Quickened Casting');
        await act(async () => { (chip.querySelector('button.spell-remove-btn') as HTMLButtonElement).click(); });
        expect(latest.castSpellshape).toBeUndefined();
        expect(container.querySelector('[data-testid="spellshape-chip"]')).toBeNull();
    });
    it('trucchetto: il Lancia consuma il plasmaggio armato (nessuno slot)', async () => {
        await mount(armBarSpellshape(sorcerer(), 'widen-spell'));
        await act(async () => { castBtn('Ray of Frost').click(); });
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe('widen-spell');
    });
    it('senza plasmaggio armato il Lancia non crea nessun chip', async () => {
        await mount(sorcerer());
        await act(async () => { castBtn('Fireball').click(); });
        expect(latest.castSpellshape).toBeUndefined();
        expect(container.querySelector('[data-testid="spellshape-chip"]')).toBeNull();
    });
    it('un lancio rifiutato (nessuno slot) non consuma il plasmaggio', async () => {
        // tutti gli slot finiti (impostati DOPO il ricalcolo, che li rifa dalla classe)
        const full = sorcerer();
        const spellSlots = Object.fromEntries(Object.entries(full.spellcasting!.spellSlots).map(([r, s]) => [r, { ...s, used: s.max }]));
        const noSlots = { ...full, spellcasting: { ...full.spellcasting!, spellSlots } } as Character;
        await mount(armBarSpellshape(noSlots, 'quickened-casting'));
        expect(castBtn('Fireball').disabled).toBe(true);
        await act(async () => { castBtn('Fireball').click(); });
        expect(latest.armedSpellshape).toBe('quickened-casting');
        expect(latest.castSpellshape).toBeUndefined();
    });
});
