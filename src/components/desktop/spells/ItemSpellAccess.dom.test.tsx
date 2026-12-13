// @vitest-environment happy-dom
/**
 * Bacchette, pergamene e bastoni preparati da un altro nel pannello Incantesimi → Innati (GM Core «Wands», «Scrolls», «Staves»; Player Core «Trick Magic Item»):
 * ciò che vede il giocatore. Fuori lista e senza il talento: tasto spento col motivo scritto; con il talento: la prova (successo / fallimento / fallimento critico),
 * «Fine turno», attacco e CD del talento nella finestra dei dadi; la pergamena in pila; le cariche del bastone scritte a mano.
 * Fixture: BP1 (Mago, due bacchette), BP2 (Mago, pergamene), BP3 (Ladro con Trick Magic Item, bacchetta, pergamena e bastone con 3 cariche di un altro).
 */
import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { DiceRollerProvider, useDiceRoller } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { migrateCharacter, type Character } from '../../../types/character';
import { SpellsPanel } from '../SpellsPanel';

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

const fixture = (name: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${name}.json`, 'utf8')));
const Probe: React.FC = () => {
    const { pendingSpellData } = useDiceRoller();
    return <div data-testid="pending">{pendingSpellData ? JSON.stringify({ name: pendingSpellData.spellName, rank: pendingSpellData.rank, atk: pendingSpellData.spellAttack, dc: pendingSpellData.spellDC }) : ''}</div>;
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
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
/** La riga della sezione «Concessi da oggetti» il cui testo corrisponde (nome dell'incantesimo in italiano o in inglese) */
const itemRow = (nameRe: RegExp): HTMLElement => {
    const rows = Array.from(container.querySelectorAll('.item-granted-spells .spell-row')) as HTMLElement[];
    const found = rows.find(r => nameRe.test(r.querySelector('.spell-name-text')?.textContent ?? ''));
    if (!found) throw new Error(`nessuna riga per ${nameRe}: ${rows.map(r => (r.querySelector('.spell-name-text')?.textContent ?? '').slice(0, 60)).join(' | ')}`);
    return found;
};
const castBtn = (row: HTMLElement) => row.querySelector('[data-testid="item-spell-cast"]') as HTMLButtonElement;
const pending = () => { const t = q('[data-testid="pending"]')!.textContent; return t ? JSON.parse(t) as { name: string; rank: number; atk: number; dc: number } : undefined; };
const BARRAGE = /Force Barrage|Sbarramento di Forza/i;
const PAIN = /Phantom Pain|Dolore Fantasma/i;
const FEAR = /Breathe Fire|Soffiare Fuoco/i;

describe('Bacchette del Mago (BP1): la lista di chi lancia', () => {
    it('Force Barrage è nella lista arcana: «Lancia» attivo; Phantom Pain (solo occulta): «Lancia» spento, il motivo è scritto accanto al nome e il sovraccarico non c\'è', async () => {
        await open(fixture('BP1-mago-bacchette-lista-L5'), 'it');
        const ok = itemRow(BARRAGE);
        expect(castBtn(ok).disabled).toBe(false);
        expect(ok.querySelector('[data-testid="item-spell-reason"]')).toBeNull();
        const blocked = itemRow(PAIN);
        expect(castBtn(blocked).disabled).toBe(true);
        expect(blocked.querySelector('[data-testid="item-spell-reason"]')!.textContent).toContain('non è nella tua lista di incantesimi');
        expect(castBtn(blocked).title).toContain('non è nella tua lista di incantesimi');
        expect(blocked.querySelector('[data-testid="item-trick-roll"]')).toBeNull();
        // il lancio dalla bacchetta della lista spende l'uso giornaliero e, con l'uso finito, offre il sovraccarico; quella fuori lista no
        await click(castBtn(ok));
        expect(latest.equipment[0].grantedSpellCasts).toBeDefined();
        expect(itemRow(BARRAGE).querySelector('[data-testid="wand-overcharge-button"]')).toBeTruthy();
        expect(itemRow(PAIN).querySelector('[data-testid="wand-overcharge-button"]')).toBeNull();
    });
    it('in inglese il motivo è «not on your spell list»', async () => {
        await open(fixture('BP1-mago-bacchette-lista-L5'), 'en');
        expect(itemRow(PAIN).querySelector('[data-testid="item-spell-reason"]')!.textContent).toContain('not on your spell list');
    });
});

describe('Pergamene del Mago (BP2)', () => {
    it('due pergamene uguali della lista: «Lancia e consuma» ne toglie una (2 → 1 → nessuna); quella della lista sbagliata è spenta col motivo e non si consuma', async () => {
        const start = fixture('BP2-mago-pergamene-L5');
        const barrageId = start.equipment[0].scroll!.spellId;
        const painId = start.equipment[1].scroll!.spellId;
        await open(start, 'it');
        const scrollMissile = () => latest.equipment.find(i => i.scroll?.spellId === barrageId);
        expect(scrollMissile()?.quantity).toBe(2);
        await click(castBtn(itemRow(BARRAGE)));
        expect(scrollMissile()?.quantity).toBe(1);
        expect(pending()?.rank).toBe(1);
        await click(castBtn(itemRow(BARRAGE)));
        expect(scrollMissile()).toBeUndefined();
        const blocked = itemRow(PAIN);
        expect(castBtn(blocked).disabled).toBe(true);
        expect(blocked.querySelector('[data-testid="item-spell-reason"]')!.textContent).toContain('non è nella tua lista di incantesimi');
        expect(latest.equipment.some(i => i.scroll?.spellId === painId)).toBe(true);
    });
});

describe('Trick Magic Item su bacchetta e pergamena (Ladro BP3)', () => {
    const rogueMod = () => {
        const c = fixture('BP3-ladro-ingannare-oggetti-L5');
        return Math.floor((c.abilityScores.int - 10) / 2) + 5 + 2;
    };
    const best = () => { const c = fixture('BP3-ladro-ingannare-oggetti-L5'); return Math.max(...(['int', 'wis', 'cha'] as const).map(a => Math.floor((c.abilityScores[a] - 10) / 2))); };
    it('i numeri del Ladro (Int 18) sono quelli attesi dalla ricetta: prova Arcano +11, attacco +9 e CD 19', () => {
        expect([rogueMod(), best() + 5, 10 + best() + 5]).toEqual([11, 9, 19]);
    });
    it('la riga scrive la prova («Arcano +11 contro CD 18»), «Lancia» è spento; il successo lo accende, scrive attacco e CD del talento e la finestra dei dadi li usa; «Fine turno» richiede la prova', async () => {
        await open(fixture('BP3-ladro-ingannare-oggetti-L5'), 'it');
        const row = () => itemRow(BARRAGE);
        expect(row().querySelector('[data-testid="item-trick-line"]')!.textContent).toContain(`Ingannare un Oggetto Magico: Arcano +${rogueMod()} contro CD 18`);
        expect(castBtn(row()).disabled).toBe(true);
        // niente numeri propri finché la prova non è riuscita; e la striscia dei numeri dell'incantatore non c'è (il Ladro non ha una lista)
        expect(row().querySelector('[data-testid="item-trick-numbers"]')).toBeNull();
        expect(q('.item-granted-spells > .item-stats-strip')).toBeNull();
        await click(row().querySelector('[data-testid="item-trick-roll"]') as HTMLElement);
        await click(row().querySelector('[data-testid="item-trick-success"]') as HTMLElement);
        expect(latest.equipment.find(i => i.wand)?.trick?.ready).toBe(true);
        expect(castBtn(row()).disabled).toBe(false);
        expect(row().querySelector('[data-testid="item-trick-numbers"]')!.textContent).toContain(`${best() + 5 >= 0 ? '+' : ''}${best() + 5}`);
        await click(castBtn(row()));
        expect(pending()).toMatchObject({ rank: 1, atk: best() + 5, dc: 10 + best() + 5 });
        await click(row().querySelector('[data-testid="item-trick-end-turn"]') as HTMLElement);
        expect(row().querySelector('[data-testid="item-trick-roll"]')).toBeTruthy();
        expect(castBtn(row()).disabled).toBe(true);
    });
    it('fallimento: «non di nuovo in questo turno», nessun pulsante di prova; fallimento critico: «non fino alla prossima preparazione giornaliera» e «Fine turno» non lo toglie', async () => {
        await open(fixture('BP3-ladro-ingannare-oggetti-L5'), 'it');
        await click(itemRow(BARRAGE).querySelector('[data-testid="item-trick-roll"]') as HTMLElement);
        await click(itemRow(BARRAGE).querySelector('[data-testid="item-trick-failure"]') as HTMLElement);
        expect(itemRow(BARRAGE).querySelector('[data-testid="item-spell-reason"]')!.textContent).toContain('non di nuovo in questo turno');
        expect(itemRow(BARRAGE).querySelector('[data-testid="item-trick-roll"]')).toBeNull();
        await click(itemRow(BARRAGE).querySelector('[data-testid="item-trick-end-turn"]') as HTMLElement);
        expect(itemRow(BARRAGE).querySelector('[data-testid="item-trick-roll"]')).toBeTruthy();
        // la pergamena ha una prova sua (CD 15) e il fallimento critico la blocca fino al riposo
        expect(itemRow(FEAR).querySelector('[data-testid="item-trick-line"]')!.textContent).toContain('contro CD 15');
        await click(itemRow(FEAR).querySelector('[data-testid="item-trick-roll"]') as HTMLElement);
        await click(itemRow(FEAR).querySelector('[data-testid="item-trick-critfail"]') as HTMLElement);
        expect(itemRow(FEAR).querySelector('[data-testid="item-spell-reason"]')!.textContent).toContain('fallimento critico');
        expect(itemRow(FEAR).querySelector('[data-testid="item-trick-roll"]')).toBeNull();
        expect(castBtn(itemRow(FEAR)).disabled).toBe(true);
        expect(latest.equipment.some(i => i.scroll)).toBe(true);
    });
    it('la pergamena con la prova riuscita si lancia e si consuma', async () => {
        await open(fixture('BP3-ladro-ingannare-oggetti-L5'), 'it');
        await click(itemRow(FEAR).querySelector('[data-testid="item-trick-roll"]') as HTMLElement);
        await click(itemRow(FEAR).querySelector('[data-testid="item-trick-success"]') as HTMLElement);
        expect(castBtn(itemRow(FEAR)).disabled).toBe(false);
        await click(castBtn(itemRow(FEAR)));
        expect(latest.equipment.some(i => i.scroll)).toBe(false);
        // Soffiare Fuoco ha un tiro salvezza: la finestra dei dadi mostra la CD del talento (livello 5 + Int +4 → 10 + 9 = 19), non quella del blocco principale
        expect(pending()).toMatchObject({ rank: 1, dc: 10 + best() + 5 });
    });
});

describe('Bastone preparato da un altro (Ladro BP3: 3 cariche inserite a mano)', () => {
    const staffRow = (nameRe: RegExp, rank: number) => {
        const rows = Array.from(container.querySelectorAll(`[data-testid="staff-spell-row"][data-rank="${rank}"]`)) as HTMLElement[];
        const found = rows.find(r => nameRe.test(r.textContent ?? ''));
        if (!found) throw new Error(`nessuna riga di rango ${rank} per ${nameRe}`);
        return found;
    };
    const strip = () => q('[data-testid="staff-charges"]')!.textContent ?? '';
    it('la striscia dice «Cariche (preparato da un altro) 3/3», «Prepara» è spento; Palla di Fuoco (3 cariche, CD 24 la prova) si lancia dopo la prova e toglie le 3 cariche', async () => {
        await open(fixture('BP3-ladro-ingannare-oggetti-L5'), 'it');
        expect(strip()).toContain('Cariche (preparato da un altro) 3/3');
        expect((q('[data-testid="staff-prepare"]') as HTMLButtonElement).disabled).toBe(true);
        const row = () => staffRow(/Fireball|Palla di Fuoco/, 3);
        expect(row().querySelector('[data-testid="staff-trick-line"]')!.textContent).toContain('contro CD 24');
        expect((row().querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(true);
        await click(row().querySelector('[data-testid="staff-trick-roll"]') as HTMLElement);
        await click(row().querySelector('[data-testid="staff-trick-success"]') as HTMLElement);
        // il successo vale per tutto il bastone nel turno: «Accensione» (trucchetto) non chiede un'altra prova e si può lanciare
        const cantrip = staffRow(/Ignition|Accensione/, 0);
        expect(cantrip.querySelector('[data-testid="staff-trick-roll"]')).toBeNull();
        expect((cantrip.querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(false);
        // a prova riuscita la riga scrive i numeri del talento (livello 5 + Int +4: +9 / CD 19), gli stessi della finestra dei dadi
        expect(row().querySelector('[data-testid="staff-trick-numbers"]')!.textContent).toContain('+9');
        expect(row().querySelector('[data-testid="staff-trick-numbers"]')!.textContent).toContain('CD incantesimo 19');
        await click(row().querySelector('[data-testid="staff-cast"]') as HTMLElement);
        expect(strip()).toContain('0/3');
        expect(latest.equipment.find(i => i.staff)?.staff).toEqual({ spent: 3, external: { max: 3 } });
        expect(pending()).toMatchObject({ rank: 3, atk: 9, dc: 19 });
    });
    it('scrivere il numero di cariche le cambia (5 → 5/5), 0 le toglie e la striscia torna «non preparato»', async () => {
        await open(fixture('BP3-ladro-ingannare-oggetti-L5'), 'it');
        const input = q('[data-testid="staff-external"]') as HTMLInputElement;
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
            setter.call(input, '5');
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        expect(strip()).toContain('5/5');
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
            setter.call(q('[data-testid="staff-external"]'), '0');
            q('[data-testid="staff-external"]')!.dispatchEvent(new Event('input', { bubbles: true }));
        });
        expect(strip()).toContain('non preparato');
        expect(latest.equipment.find(i => i.name === 'Staff of Fire (Greater)')?.staff).toBeUndefined();
    });
    it('senza il talento (Guerriero BP4) il bastone preparato da un altro non si usa: ogni riga è spenta col motivo; bacchetta e pergamena dicono «non hai una lista di incantesimi»', async () => {
        await open(fixture('BP4-guerriero-senza-talento-L5'), 'it');
        const row = staffRow(/Fireball|Palla di Fuoco/, 3);
        expect((row.querySelector('[data-testid="staff-cast"]') as HTMLButtonElement).disabled).toBe(true);
        expect(row.textContent).toContain('preparato da un altro: senza Ingannare un Oggetto Magico (e un\'abilità addestrata) non puoi usarlo');
        expect(row.querySelector('[data-testid="staff-trick-roll"]')).toBeNull();
        expect(strip()).toContain('Cariche (preparato da un altro) 3/3');
        for (const re of [BARRAGE, FEAR]) {
            const r = itemRow(re);
            expect(castBtn(r).disabled).toBe(true);
            expect(r.querySelector('[data-testid="item-spell-reason"]')!.textContent).toContain('non hai una lista di incantesimi');
            expect(r.querySelector('[data-testid="item-trick-roll"]')).toBeNull();
        }
    });
});
