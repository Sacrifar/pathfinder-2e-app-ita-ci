// @vitest-environment happy-dom
/**
 * Bastoni nella scheda (GM Core, «Staves»): ciò che vede il giocatore nel pannello Incantesimi, tab Innati: il gruppo «Bastoni», le cariche, «Prepara», il tasto Lancia
 * che toglie le cariche e apre la finestra dei dadi al rango giusto, il trucchetto gratis, l'incantatore spontaneo con «1 + slot», il riposo.
 */
import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getClassIdByName } from '../../../data/classMetadata';
import { getWeapons } from '../../../data/pf2e-loader';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../../types/character';
import { readFileSync } from 'node:fs';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../../../utils/spellcastingInitializer';
import { resetItemGrantedSpellsOnRest } from '../../../utils/itemGrantedSpellList';
import { SpellsPanel } from '../SpellsPanel';
import { showSpellsTab } from '../../../utils/spellsTabVisibility';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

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

const STAFF = 'Staff of Fire (Greater)';
function build(className: string, level: number, tweak: (c: Character) => Character = c => c): Character {
    const staff = getWeapons().find(w => w.name === STAFF)!;
    return tweak(recalculateCharacter(initializeSpellcastingForClass({
        ...createEmptyCharacter(), id: 'pg-staff', level, classId: getClassIdByName(className)!,
        equipment: [{ id: staff.id, instanceId: 'staff-1', name: STAFF, bulk: 1, quantity: 1 }],
    } as Character)));
}

const Probe: React.FC = () => {
    const { pendingSpellData } = useDiceRoller();
    return <div data-testid="pending">{pendingSpellData ? JSON.stringify({ name: pendingSpellData.spellName, rank: pendingSpellData.rank, heightened: pendingSpellData.heightenedLevel, damage: pendingSpellData.damage, atk: pendingSpellData.spellAttack, dc: pendingSpellData.spellDC }) : ''}</div>;
};
const Harness: React.FC<{ initial: Character }> = ({ initial }) => {
    const [c, setC] = useState(initial);
    latest = c;
    return <DiceRollerProvider><SpellsPanel character={c} onCharacterUpdate={next => { latest = next; setC(next); }} /><Probe /></DiceRollerProvider>;
};

async function open(initial: Character, lang: 'en' | 'it') {
    localStorage.setItem('pf2e-language', lang);
    await act(async () => { root.render(<LanguageProvider><Harness initial={initial} /></LanguageProvider>); });
    const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat|innate/i.test(b.textContent ?? '')) as HTMLElement;
    await act(async () => { tab.click(); });
}
const q = (sel: string) => container.querySelector(sel) as HTMLElement | null;
const strip = () => q('[data-testid="staff-charges"]')!.textContent ?? '';
const rowAt = (rank: number, nameRe: RegExp) => {
    const re = new RegExp(nameRe.source, 'i');
    const found = Array.from(container.querySelectorAll(`[data-testid="staff-spell-row"][data-rank="${rank}"]`)).find(r => re.test(r.textContent ?? '')) as HTMLElement | undefined;
    if (!found) throw new Error(`nessuna riga di rango ${rank} per ${nameRe}: ${Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]')).map(r => `${r.getAttribute('data-rank')}:${(r.querySelector('.spell-name-text')?.textContent ?? '').slice(0, 30)}`).join(' | ')}`);
    return found;
};
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const pending = () => { const t = q('[data-testid="pending"]')!.textContent; return t ? JSON.parse(t) as { name: string; rank: number; heightened?: number; damage?: string; atk: number; dc: number } : undefined; };

describe('Bastone nel pannello Incantesimi (Mago preparato, livello 5, slot fino al 3°)', () => {
    it('gruppo «Bastoni»: non preparato, nessun lancio; Prepara dà 3 cariche; Palla di Fuoco (3°) le spende e apre i dadi al 3° rango', async () => {
        await open(build('Wizard', 5), 'it');
        expect(q('[data-testid="staff-section"] h4')!.textContent).toBe('Bastoni');
        expect(strip()).toContain('non preparato');
        expect((rowAt(3, /Fireball|Palla di Fuoco/).querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(true);

        await click(q('[data-testid="staff-prepare"]')!);
        expect(strip()).toBe('Cariche 3/3');
        expect(latest.equipment[0].staff).toEqual({ prepared: true, spent: 0 });

        await click(rowAt(3, /Fireball|Palla di Fuoco/).querySelector('[data-testid="staff-cast"]') as HTMLElement);
        expect(strip()).toBe('Cariche 0/3');
        expect(latest.equipment[0].staff).toEqual({ prepared: true, spent: 3 });
        const rolled = pending()!;
        expect(rolled.name).toMatch(/Fireball|Palla di Fuoco/);
        expect(rolled.heightened).toBe(3);
        expect(rolled.damage).toMatch(/6d6/);
        // i numeri della finestra dei dadi sono quelli della striscia del bastone
        expect(q('[data-testid="staff-block"] .innate-stats-strip')!.textContent).toContain(`${rolled.dc}`);

        // senza cariche i tasti dei ranghi 1-3 si spengono; il trucchetto resta gratis
        expect((rowAt(1, /Breathe Fire|Soffiare Fuoco/).querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(true);
        const cantrip = rowAt(0, /Ignition|Accensione/);
        expect((cantrip.querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(false);
        await click(cantrip.querySelector('[data-testid="staff-cast"]') as HTMLElement);
        expect(strip()).toBe('Cariche 0/3');
    });

    it('lo stesso incantesimo a due ranghi ha due righe (Breathe Fire al 1° e al 2°), con costi 1 e 2 cariche', async () => {
        await open(build('Wizard', 5), 'en');
        const rows = Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]')).filter(r => /Breathe Fire/.test(r.textContent ?? ''));
        expect(rows.map(r => r.getAttribute('data-rank'))).toEqual(['1', '2']);
        expect(rows.map(r => r.querySelector('.spell-row-uses')!.textContent)).toEqual(['1 charge', '2 charges']);
        expect(q('[data-testid="staff-section"] h4')!.textContent).toBe('Staves');
    });

    it('Prepara con uno slot in più: +3 cariche per un incantesimo preparato di 3° rango (6/6); Annulla le toglie', async () => {
        await open(build('Wizard', 5, c => ({ ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { 3: [{ spellId: 'x' }] } } })), 'it');
        const select = q('[data-testid="staff-bonus"]') as HTMLSelectElement;
        expect(select).toBeTruthy();
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
            setter.call(select, '3');
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await click(q('[data-testid="staff-prepare"]')!);
        expect(strip()).toBe('Cariche 6/6');
        expect(latest.spellcasting!.spellSlots[3].used).toBe(1);
        await click(q('[data-testid="staff-unprepare"]')!);
        expect(strip()).toContain('non preparato');
        expect(latest.spellcasting!.spellSlots[3].used).toBe(0);
    });

    it('il riposo lungo azzera le cariche: la scheda torna «non preparato»', async () => {
        await open(build('Wizard', 5), 'it');
        await click(q('[data-testid="staff-prepare"]')!);
        const rested = resetItemGrantedSpellsOnRest(latest);
        await act(async () => { root.render(<LanguageProvider><Harness key="after-rest" initial={rested} /></LanguageProvider>); });
        const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat|innate/i.test(b.textContent ?? '')) as HTMLElement;
        await click(tab);
        expect(strip()).toContain('non preparato');
    });
});

describe('Bastone per un incantatore spontaneo (Stregone arcano, livello 5)', () => {
    const sorcerer = () => build('Sorcerer', 5, c => ({ ...c, spellcasting: { ...c.spellcasting!, tradition: 'arcane' } }));
    it('«1 + slot 3»: toglie 1 carica e 1 slot di 3° rango e lancia Fireball al 3° rango', async () => {
        await open(sorcerer(), 'it');
        await click(q('[data-testid="staff-prepare"]')!);
        expect(strip()).toBe('Cariche 3/3');
        const row = rowAt(3, /Fireball|Palla di Fuoco/);
        const slotBtn = row.querySelector('[data-testid="staff-cast-slot"]') as HTMLButtonElement;
        expect(slotBtn.textContent).toBe('1 carica + slot 3');
        const usedBefore = latest.spellcasting!.spellSlots[3].used;
        await click(slotBtn);
        expect(strip()).toBe('Cariche 2/3');
        expect(latest.spellcasting!.spellSlots[3].used).toBe(usedBefore + 1);
        expect(pending()!.heightened).toBe(3);
    });
    it('il Mago (preparato) non ha il tasto «1 + slot»', async () => {
        await open(build('Wizard', 5), 'it');
        expect(container.querySelector('[data-testid="staff-cast-slot"]')).toBeNull();
    });
});

describe('Trick Magic Item sul bastone (Mago Q23: Phantom Pain è occulto, il Mago è arcano)', () => {
    const q23 = () => migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/Q23-mago-ingannare-oggetto-magico-L5.json', 'utf8')));
    const painRow = () => rowAt(1, /Phantom Pain|Dolore Fantasma/);
    it('prepara → riga con «Ingannare un Oggetto Magico: Occultismo +11 contro CD 19»; la prova riuscita sblocca il lancio con attacco 9 e CD 19 (livello come bonus), non +11 / 21', async () => {
        await open(q23(), 'it');
        await click(q('[data-testid="staff-prepare"]')!);
        expect(painRow().querySelector('[data-testid="staff-trick-line"]')!.textContent).toContain('Ingannare un Oggetto Magico: Occultismo +11 contro CD 19');
        expect((painRow().querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(true);
        await click(painRow().querySelector('[data-testid="staff-trick-roll"]') as HTMLElement);
        expect(painRow().querySelector('[data-testid="staff-trick-success"]')).toBeTruthy();
        await click(painRow().querySelector('[data-testid="staff-trick-success"]') as HTMLElement);
        expect(latest.equipment[0].trick?.ready).toBe(true);
        expect(q('[data-testid="staff-end-turn"]')).toBeTruthy();
        const cast = painRow().querySelector('[data-testid="staff-cast"]') as HTMLButtonElement;
        expect(cast.disabled).toBe(false);
        await click(cast);
        expect(strip()).toBe('Cariche 2/3');
        expect(pending()).toMatchObject({ atk: 9, dc: 19 });
        // «Fine turno»: serve di nuovo la prova
        await click(q('[data-testid="staff-end-turn"]')!);
        expect(painRow().querySelector('[data-testid="staff-trick-roll"]')).toBeTruthy();
    });
    it('fallimento critico: «non fino alla prossima preparazione giornaliera», nessun tasto di prova', async () => {
        await open(q23(), 'it');
        await click(q('[data-testid="staff-prepare"]')!);
        await click(painRow().querySelector('[data-testid="staff-trick-roll"]') as HTMLElement);
        await click(painRow().querySelector('[data-testid="staff-trick-critfail"]') as HTMLElement);
        expect(painRow().textContent).toContain('fallimento critico');
        expect(painRow().querySelector('[data-testid="staff-trick-roll"]')).toBeNull();
    });
    it('il Ladro (non incantatore) vede il motivo con Ingannare un Oggetto Magico: la preparazione non si inganna', async () => {
        await open(migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/Q24-ladro-ingannare-oggetto-magico-L5.json', 'utf8'))), 'it');
        expect(q('[data-testid="staff-blocked"]')!.textContent).toContain('non la preparazione');
        // ogni riga ha il motivo scritto (prima: spenta senza testo)
        for (const r of Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]'))) expect(r.querySelector('.spell-name-text')!.textContent).toContain('nessuna carica');
    });
    it('Q24 senza clic sulle sottoschede: il pannello si apre su «Incantesimi innati» con il gruppo «Bastoni» (DIF-1)', async () => {
        localStorage.setItem('pf2e-language', 'it');
        const q24 = migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/Q24-ladro-ingannare-oggetto-magico-L5.json', 'utf8')));
        await act(async () => { root.render(<LanguageProvider><Harness initial={q24} /></LanguageProvider>); });
        expect(q('.subtab-btn.active')!.textContent).toBe('Incantesimi innati');
        expect(q('[data-testid="staff-section"]')).toBeTruthy();
    });
    it('Q23 prima di «Prepara»: Dolore Fantasma «non è nella tua lista», le altre righe «Prepara prima il bastone.»', async () => {
        await open(q23(), 'it');
        expect(painRow().querySelector('.spell-name-text')!.textContent).toContain('non è nella tua lista di incantesimi');
        const others = Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]')).filter(r => !/Dolore Fantasma/.test(r.textContent ?? ''));
        expect(others.length).toBeGreaterThan(0);
        for (const r of others) expect(r.querySelector('.spell-name-text')!.textContent).toContain('Prepara prima il bastone.');
    });
});

describe('Chi non incanta', () => {
    it('un Guerriero con il bastone vede il gruppo con il motivo e Prepara spento; nessun lancio', async () => {
        await open(build('Fighter', 5), 'it');
        expect(q('[data-testid="staff-section"]')).toBeTruthy();
        expect((q('[data-testid="staff-prepare"]') as HTMLButtonElement).disabled).toBe(true);
        expect(q('[data-testid="staff-blocked"]')!.textContent).toContain('Non hai slot incantesimi');
        expect(Array.from(container.querySelectorAll('[data-testid="staff-cast"]')).every(b => (b as HTMLButtonElement).disabled)).toBe(true);
    });

    it('BP3: il campo delle cariche si svuota e si riscrive (\'\' poi \'4\'): striscia 4/4, «Fine turno» resta', async () => {
        await open(migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json', 'utf8'))), 'it');
        const fire = () => rowAt(3, /Palla di Fuoco/);
        await click(fire().querySelector('[data-testid="staff-trick-roll"]') as HTMLElement);
        await click(fire().querySelector('[data-testid="staff-trick-success"]') as HTMLElement);
        const type = async (value: string) => {
            const input = q('[data-testid="staff-external"]') as HTMLInputElement;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        };
        await type('');
        expect((q('[data-testid="staff-external"]') as HTMLInputElement).value).toBe('');
        await type('4');
        expect((q('[data-testid="staff-external"]') as HTMLInputElement).value).toBe('4');
        expect(strip()).toContain('4/4');
        expect(q('[data-testid="staff-end-turn"]')).toBeTruthy();
    });

    it('BP3: campo svuotato e lasciato: al blur torna il valore salvato', async () => {
        await open(migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json', 'utf8'))), 'it');
        const input = q('[data-testid="staff-external"]') as HTMLInputElement;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '');
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await act(async () => { input.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
        expect((q('[data-testid="staff-external"]') as HTMLInputElement).value).toBe('3');
        expect(strip()).toContain('3/3');
    });

    it('BP3: cariche di un altro, prova riuscita, poi il campo a 0: niente «Fine turno» e ogni riga dice «nessuna carica»', async () => {
        await open(migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json', 'utf8'))), 'it');
        const fire = () => rowAt(3, /Palla di Fuoco/);
        await click(fire().querySelector('[data-testid="staff-trick-roll"]') as HTMLElement);
        await click(fire().querySelector('[data-testid="staff-trick-success"]') as HTMLElement);
        expect(q('[data-testid="staff-end-turn"]')).toBeTruthy();
        const input = q('[data-testid="staff-external"]') as HTMLInputElement;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '0');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(strip()).toContain('non preparato');
        expect(q('[data-testid="staff-end-turn"]')).toBeNull();
        const rows = Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]'));
        expect(rows.length).toBe(6);
        for (const r of rows) expect(r.querySelector('.spell-name-text')!.textContent).toContain('nessuna carica');
    });
});

// Casi mai coperti (2026-12-03), caso 3: invariante del costruttore. Scendere sotto il livello del talento (BP3: Trick Magic Item al 2°) toglie le prove
// e i lanci con l'inganno, ma non cancella nulla: talento, cariche di un altro e stato del turno restano salvati e tornano risalendo
describe('Trick Magic Item sotto il livello del talento (BP3 Ladro, talento al 2°)', () => {
    const bp3 = () => migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json', 'utf8')));
    const atLevel = (c: Character, level: number) => recalculateCharacter({ ...c, level });
    const withStaffReady = (c: Character): Character => ({ ...c, equipment: c.equipment.map(i => (i.staff ? { ...i, trick: { ready: true } } : i)) });

    it('al 1°: nessuna prova né lancio con l\'inganno su bastone e bacchetta; la linguetta resta (DIF-1, righe spente col motivo); i dati restano', async () => {
        const low = atLevel(withStaffReady(bp3()), 1);
        expect(showSpellsTab(low, 'desktop')).toBe(true);
        expect(showSpellsTab(low, 'mobile')).toBe(true);
        await open(low, 'it');
        expect(container.querySelector('[data-testid="staff-trick-roll"]')).toBeNull();
        expect(container.querySelector('[data-testid="item-trick-roll"]')).toBeNull();
        expect(Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]')).filter(r => !(r.querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).map(r => r.textContent)).toEqual([]);
        // il successo salvato non vale senza il talento: nessuna riga del bastone si lancia
        expect(Array.from(container.querySelectorAll('[data-testid="staff-spell-row"]')).length).toBe(6);
        // dati conservati: talento, cariche messe da un altro, stato del turno
        expect(latest.feats.some(f => f.featId === 'trick-magic-item' && f.level === 2)).toBe(true);
        const staff = latest.equipment.find(i => i.staff)!;
        expect(staff.staff?.external).toEqual({ max: 3 });
        expect(staff.trick).toEqual({ ready: true });
    });

    it('risalendo al 5° tutto torna: il successo salvato sblocca di nuovo il bastone, la bacchetta chiede di nuovo la prova', async () => {
        const back = atLevel(atLevel(withStaffReady(bp3()), 1), 5);
        await open(back, 'it');
        const fire = rowAt(3, /Palla di Fuoco/);
        expect((fire.querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(false);
        expect(container.querySelector('[data-testid="item-trick-roll"]')).toBeTruthy();
        expect(strip()).toContain('3/3');
    });
});
