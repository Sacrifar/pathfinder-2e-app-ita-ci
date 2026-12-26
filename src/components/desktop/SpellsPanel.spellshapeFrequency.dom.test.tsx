// @vitest-environment happy-dom
/**
 * Frequenza dei plasmaggi nella barra «Plasmaggio» (lotto 3b di sf2-spellshape): il pulsante dice «Una volta al giorno / all'ora / ogni 10 minuti», il Lancia che consuma il
 * plasmaggio lo segna usato (un contatore, mai un blocco), la barra mostra «usato» e un pulsante «Disponibile di nuovo» accanto al pulsante del plasmaggio (non dentro:
 * il chip dell'ultimo lancio sparisce al lancio dopo), armare uno già usato è permesso e avvisa. Il riposo lungo azzera tutto (RestModal.spellshapeUses.dom.test.tsx).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { armBarSpellshape } from '../../utils/spellshapeBar';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };

/** Stregone spontaneo di livello 16: i 5 plasmaggi con frequenza più Widen Spell, un trucchetto e un incantesimo di rango 3 */
const sorcerer = (over: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-frequenza-plasmaggi', level: 16, classId: getClassIdByName('Sorcerer')!,
        // le due Dedizioni che i plasmaggi d'archetipo richiedono: senza, non hanno effetto
        feats: [feat('seneschal-witch-dedication', 2), feat('mortal-herald-dedication', 12), feat('quickened-casting', 10), feat('heraldic-proclamation', 16), feat('seneschal-spell', 4), feat('spiritual-secret', 6), feat('grasping-spirits-spell', 2), feat('widen-spell', 2)],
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
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
    // at level 16 only the highest rank is open: open the rank of the spell the tests cast (3)
    if (!container.querySelector('[id="spell-rank-rows-3"]')) {
        const toggle = Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => /\b3\b/.test(b.textContent ?? ''));
        if (toggle) await act(async () => { toggle.click(); });
    }
};
const bar = () => container.querySelector('[data-testid="spellshape-bar"]') as HTMLElement;
const pill = (name: string) => Array.from(bar().querySelectorAll('button.spell-action-btn:not(.spellshape-restore):not(.spellshape-more)')).find(b => (b.textContent ?? '').includes(name)) as HTMLButtonElement | undefined;
const restore = (slug: string) => container.querySelector(`[data-testid="spellshape-restore-${slug}"]`) as HTMLButtonElement | null;
const rowOf = (name: string) => Array.from(container.querySelectorAll('.spell-row')).find(r => (r.textContent ?? '').includes(name) && r.querySelector('.spell-cast-btn')) as HTMLElement | undefined;
const castBtn = (name: string) => rowOf(name)!.querySelector('.spell-cast-btn') as HTMLButtonElement;
const castWith = async (slug: string, spell = 'Fireball') => {
    await act(async () => { pill(NAMES[slug])!.click(); });
    await act(async () => { castBtn(spell).click(); });
};
const NAMES: Record<string, string> = {
    'quickened-casting': 'Quickened Casting', 'heraldic-proclamation': 'Heraldic Proclamation', 'seneschal-spell': 'Seneschal Spell',
    'spiritual-secret': 'Spiritual Secret', 'grasping-spirits-spell': 'Grasping Spirits Spell',
};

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

describe('la frequenza sul pulsante del plasmaggio', () => {
    it('i 5 plasmaggi con frequenza dicono ogni quanto (al giorno, all\'ora, ogni 10 minuti); Widen Spell no', async () => {
        await mount(sorcerer());
        expect(pill('Quickened Casting')!.textContent).toContain('Once per day');
        expect(pill('Heraldic Proclamation')!.textContent).toContain('Once per day');
        expect(pill('Seneschal Spell')!.textContent).toContain('Once per hour');
        expect(pill('Spiritual Secret')!.textContent).toContain('Once per hour');
        expect(pill('Grasping Spirits Spell')!.textContent).toContain('Once per 10 minutes');
        expect(pill('Widen Spell')!.textContent).not.toMatch(/Once per/);
    });
    it('in italiano', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(sorcerer());
        const texts = Array.from(bar().querySelectorAll('button')).map(b => b.textContent ?? '').join('|');
        expect(texts).toContain('Una volta al giorno');
        expect(texts).toContain('all’ora');
        expect(texts).toContain('Una volta ogni 10 minuti');
    });
    it('le chiavi nuove esistono in inglese e in italiano', () => {
        for (const k of ['spells.shape.frequency.10min', 'spells.shape.spent', 'spells.shape.spentWarning', 'spells.shape.restore']) {
            expect((enDict as Record<string, string>)[k], `en ${k}`).toBeTruthy();
            expect((itDict as Record<string, string>)[k], `it ${k}`).toBeTruthy();
        }
    });
});

describe('l\'uso si segna al lancio', () => {
    it('Quickened Casting armato e lanciato: contato (1), il pulsante dice «usato» e compare «Disponibile di nuovo»', async () => {
        await mount(sorcerer());
        expect(restore('quickened-casting'), 'nessun ripristino prima dell\'uso').toBeNull();
        await castWith('quickened-casting');
        expect(latest.spellshapeUses).toEqual({ 'quickened-casting': 1 });
        expect(pill('Quickened Casting')!.className).toContain('spent');
        expect(pill('Quickened Casting')!.textContent).toMatch(/used/i);
        expect(restore('quickened-casting')!.textContent).toContain('Available again');
        expect(restore('heraldic-proclamation')).toBeNull();
    });
    it('armarlo solo (senza lanciare) non lo spende; un plasmaggio senza frequenza non segna nulla', async () => {
        await mount(sorcerer());
        await act(async () => { pill('Seneschal Spell')!.click(); });
        expect(latest.spellshapeUses).toBeUndefined();
        await act(async () => { pill('Widen Spell')!.click(); });
        await act(async () => { castBtn('Fireball').click(); });
        expect(latest.spellshapeUses).toBeUndefined();
        expect(latest.castSpellshape).toBe('widen-spell');
    });
    it('1 all\'ora e 1 ogni 10 minuti: contati allo stesso modo e ripristinabili a mano', async () => {
        await mount(sorcerer());
        await castWith('seneschal-spell');
        await castWith('grasping-spirits-spell', 'Ray of Frost');
        expect(latest.spellshapeUses).toEqual({ 'seneschal-spell': 1, 'grasping-spirits-spell': 1 });
        expect(restore('seneschal-spell')).toBeTruthy();
        expect(restore('grasping-spirits-spell')).toBeTruthy();
    });
});

describe('«Disponibile di nuovo»', () => {
    it('azzera l\'uso di quel solo plasmaggio; il pulsante sta accanto a quello del plasmaggio (non dentro) e sopravvive al chip dell\'ultimo lancio', async () => {
        await mount(sorcerer());
        await castWith('seneschal-spell');
        await castWith('spiritual-secret');
        // the chip now says Spiritual Secret: the restore of Seneschal Spell is still there
        const btn = restore('seneschal-spell')!;
        expect(btn).toBeTruthy();
        expect(btn.closest('button.spell-action-btn:not(.spellshape-restore)'), 'non annidato nel pulsante del plasmaggio').toBeNull();
        await act(async () => { btn.click(); });
        expect(latest.spellshapeUses).toEqual({ 'spiritual-secret': 1 });
        expect(restore('seneschal-spell')).toBeNull();
        expect(pill('Seneschal Spell')!.className).not.toContain('spent');
        await act(async () => { restore('spiritual-secret')!.click(); });
        expect(latest.spellshapeUses).toBeUndefined();
    });
    it('con più plasmaggi spesi ogni «Disponibile di nuovo» ha un nome accessibile diverso (con il nome del plasmaggio)', async () => {
        await mount(sorcerer({ spellshapeUses: { 'seneschal-spell': 1, 'spiritual-secret': 1 } }));
        const names = ['seneschal-spell', 'spiritual-secret'].map(s => restore(s)!.getAttribute('aria-label'));
        expect(names[0]).toContain('Available again');
        expect(names[0]).toContain('Seneschal Spell');
        expect(names[1]).toContain('Spiritual Secret');
        expect(names[0]).not.toBe(names[1]);
    });
    it('dopo «Disponibile di nuovo» il focus passa al pulsante di quel plasmaggio (il ripristino sparisce: il focus non finisce sul body)', async () => {
        await mount(sorcerer({ spellshapeUses: { 'seneschal-spell': 1 } }));
        const btn = restore('seneschal-spell')!;
        btn.focus();
        expect(document.activeElement, 'il focus parte sul ripristino').toBe(btn);
        await act(async () => { btn.click(); });
        expect(restore('seneschal-spell')).toBeNull();
        expect(document.activeElement, 'focus sul pulsante del plasmaggio').toBe(pill('Seneschal Spell'));
        expect(document.activeElement).not.toBe(document.body);
    });
    it('usarlo non arma né disarma il plasmaggio', async () => {
        await mount(sorcerer());
        await castWith('quickened-casting');
        await act(async () => { pill('Heraldic Proclamation')!.click(); });
        await act(async () => { restore('quickened-casting')!.click(); });
        expect(latest.armedSpellshape).toBe('heraldic-proclamation');
    });
});

describe('armare un plasmaggio già usato: avviso, mai blocco', () => {
    it('si arma lo stesso e il testo armato avvisa che è già usato e ogni quanto torna', async () => {
        await mount(sorcerer());
        await castWith('seneschal-spell');
        await act(async () => { pill('Seneschal Spell')!.click(); });
        expect(latest.armedSpellshape).toBe('seneschal-spell');
        const warning = container.querySelector('[data-testid="spellshape-spent-warning"]')!.textContent ?? '';
        expect(warning).toContain('Already used: it becomes available again once per hour.');
        expect(warning).toContain('You can still use it, the app counts it again.');
        expect(container.querySelector('[data-testid="spellshape-armed-text"]'), 'il testo del talento resta').toBeTruthy();
    });
    it('senza uso: nessun avviso; usato ma non armato: nessun avviso', async () => {
        await mount(armBarSpellshape(sorcerer(), 'seneschal-spell'));
        expect(container.querySelector('[data-testid="spellshape-spent-warning"]')).toBeNull();
        act(() => root.unmount());
        root = createRoot(container);
        await mount(sorcerer({ spellshapeUses: { 'quickened-casting': 1 } }));
        expect(container.querySelector('[data-testid="spellshape-spent-warning"]')).toBeNull();
    });
    it('il lancio successivo conta ancora (2), senza bloccare', async () => {
        await mount(sorcerer());
        await castWith('quickened-casting');
        await castWith('quickened-casting');
        expect(latest.spellshapeUses).toEqual({ 'quickened-casting': 2 });
    });
    it('in italiano l\'avviso e il ripristino sono tradotti', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(sorcerer({ spellshapeUses: { 'seneschal-spell': 1 }, armedSpellshape: 'seneschal-spell' }));
        const warning = container.querySelector('[data-testid="spellshape-spent-warning"]')!.textContent ?? '';
        expect(warning).toContain('Già usato: torna disponibile una volta all’ora.');
        expect(warning).toContain('Puoi usarlo lo stesso, l’app lo conta di nuovo.');
        expect(restore('seneschal-spell')!.textContent).toContain('Disponibile di nuovo');
    });
});

describe('invariante del builder', () => {
    it('un talento sopra il livello non compare, e il suo uso resta salvato', async () => {
        await mount(sorcerer({ level: 10, spellshapeUses: { 'heraldic-proclamation': 1 } }));
        expect(pill('Heraldic Proclamation')).toBeUndefined();
        expect(restore('heraldic-proclamation')).toBeNull();
        expect(latest.spellshapeUses).toEqual({ 'heraldic-proclamation': 1 });
    });
});
