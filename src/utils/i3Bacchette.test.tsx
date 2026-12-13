/**
 * Lotto I3: bacchette nominate con incantesimo fisso (Foundry `system.spell`, GM Core «Wands») e pergamene (GM Core «Scrolls»).
 * La bacchetta nominata ha lo stesso flusso della Magic Wand (riga negli Innati, un uso al giorno, sovraccarico) ma incantesimo e rango decisi dall'oggetto, senza stato salvato;
 * la pergamena contiene un incantesimo scelto sull'oggetto, si lancia dalla stessa riga e si consuma (toglie 1 alla quantità).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getItemGrantedSpellEntries, getBrokenWandActions, overchargeWand, recordWandFlatCheck, resetItemGrantedSpellsOnRest, restoreWand, spendItemGrantedSpell } from './itemGrantedSpellList';
import { namedWandSpell, wandOwnRolls, wandActionRolls } from './namedWands';
import { scrollInfo, scrollSpellOptions } from './scrolls';

const gear = (name: string) => getGear().find(g => g.name === name)!;
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: gear(name).id, instanceId: 'i-1', name, bulk: 0, quantity: 1, ...extra } as EquippedItem);
const withItems = (...items: EquippedItem[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 10, equipment: items } as Character);
// Una bacchetta si lancia solo con l'incantesimo nella propria lista (GM Core, «Casting Spells from a Wand»): Execute (Wand of Slaughter) è divino e primordiale, non arcano
const withItemsAsCleric = (...items: EquippedItem[]): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 10, equipment: items } as Character));

describe('Bacchette nominate: l\'incantesimo e il rango li decide l\'oggetto', () => {
    it('Wand of Slaughter (7°) → Execute a rango 7; Wand of Hawthorn (2°) → Oaken Resilience a rango 2', () => {
        expect(namedWandSpell(gear('Wand of Slaughter (7th-Rank Spell)').id)).toMatchObject({ spellId: spell('Execute').id, rank: 7 });
        expect(namedWandSpell(gear('Wand of Hawthorn (2nd-rank)').id)).toMatchObject({ spellId: spell('Oaken Resilience').id, rank: 2 });
    });
    it('la Magic Wand e la Wand of Widening non sono nominate (l\'incantesimo lo sceglie il giocatore)', () => {
        expect(namedWandSpell(gear('Magic Wand (3rd-Rank Spell)').id)).toBeUndefined();
        expect(namedWandSpell(gear('Wand of Widening (3rd-Rank Spell)').id)).toBeUndefined();
    });
    it('tutte le bacchette a incantesimo fisso risolvono a un incantesimo esistente, con rango non sotto il suo rango base', () => {
        const fixed = getGear().filter(g => g.fixedSpell);
        expect(fixed.length).toBeGreaterThan(90);
        for (const g of fixed) {
            const r = namedWandSpell(g.id);
            expect(r, g.name).toBeDefined();
            expect(r!.rank, g.name).toBeGreaterThanOrEqual(getSpells().find(s => s.id === r!.spellId)!.rank);
        }
    });
    it('la riga negli Innati: spell e rango fissi, un uso al giorno, senza alcuno stato salvato sull\'oggetto', () => {
        const c = withItemsAsCleric(item('Wand of Slaughter (7th-Rank Spell)'));
        const [entry] = getItemGrantedSpellEntries(c);
        expect(entry).toMatchObject({ spellId: spell('Execute').id, rank: 7, frequency: 'daily', maxCasts: 1, castsLeft: 1, wand: { kind: 'named', overcharged: false } });
        expect(c.equipment[0].wand).toBeUndefined();
        const spent = spendItemGrantedSpell(c, entry.castItemKey!, entry.spellId);
        expect(getItemGrantedSpellEntries(spent)[0].castsLeft).toBe(0);
        expect(getItemGrantedSpellEntries(resetItemGrantedSpellsOnRest(spent))[0].castsLeft).toBe(1);
    });
    it('Chromatic Burst rotta o distrutta: la riga dell\'incantesimo sparisce ma l\'azione Esplosione (di chi porta l\'armatura) resta, ridotta e senza Lancia (lotto R1)', () => {
        const name = 'Wand of Chromatic Burst (4th-rank)';
        const c = withItems(item(name));
        expect(getBrokenWandActions(c)).toEqual([]); // la bacchetta integra ha la sua riga completa
        const key = getItemGrantedSpellEntries(c)[0].castItemKey!;
        const first = overchargeWand(c, key);
        const broken = recordWandFlatCheck(first.character, key, 'success');
        expect(getItemGrantedSpellEntries(broken)).toEqual([]);
        const reduced = getBrokenWandActions(broken);
        expect(reduced).toHaveLength(1);
        expect(reduced[0].itemName).toBe(name);
        expect(reduced[0].action.rolls.map(r => r.type)).toEqual(['fire', 'acid', 'electricity', 'poison', 'sonic', 'mental', 'force']);
        // ripristinata torna la riga completa e la riga ridotta sparisce
        const repaired = restoreWand(broken, key);
        expect(getBrokenWandActions(repaired)).toEqual([]);
        expect(getItemGrantedSpellEntries(repaired)).toHaveLength(1);
        // una bacchetta senza azione propria non ha riga ridotta
        const slaughter = withItems(item('Wand of Slaughter (7th-Rank Spell)'));
        const sKey = getItemGrantedSpellEntries(slaughter)[0].castItemKey!;
        expect(getBrokenWandActions(recordWandFlatCheck(overchargeWand(slaughter, sKey).character, sKey, 'success'))).toEqual([]);
    });
    it('sovraccarico di una bacchetta nominata: lancia ancora, prova semplice, rotta, ripristina; la seconda volta nel giorno la distrugge senza lancio', () => {
        const c = withItemsAsCleric(item('Wand of Slaughter (7th-Rank Spell)'));
        const key = getItemGrantedSpellEntries(c)[0].castItemKey!;
        const first = overchargeWand(c, key);
        expect(first.cast).toBe(true);
        const broken = recordWandFlatCheck(first.character, key, 'success');
        expect(getItemGrantedSpellEntries(broken)).toEqual([]);
        const repaired = restoreWand(broken, key);
        expect(getItemGrantedSpellEntries(repaired)).toHaveLength(1);
        const again = overchargeWand(repaired, key);
        expect(again.cast).toBe(false);
        expect(getItemGrantedSpellEntries(again.character)).toEqual([]);
        // il riposo azzera il sovraccarico del giorno
        const fresh = overchargeWand(resetItemGrantedSpellsOnRest(repaired), key);
        expect(fresh.cast).toBe(true);
    });
    it('una bacchetta distrutta non ha riga', () => {
        const c = withItems(item('Wand of Slaughter (7th-Rank Spell)', { wand: { destroyed: true } }));
        expect(getItemGrantedSpellEntries(c)).toEqual([]);
    });
});

describe('Bacchette nominate: i tiri propri della description', () => {
    it('Smoldering Fireballs: 1d6 fuoco persistente; Slaughter: 14 vuoto fisso; Hawthorn: 1d4 perforante; nessun tiro per la Wand of Hopeless Night', () => {
        expect(wandOwnRolls(gear('Wand of Smoldering Fireballs (3rd-Rank Spell)').id)).toEqual([{ formula: '1d6', type: 'fire', persistent: true }]);
        expect(wandOwnRolls(gear('Wand of Slaughter (7th-Rank Spell)').id)).toEqual([{ formula: '14', type: 'void', persistent: false }]);
        expect(wandOwnRolls(gear('Wand of Hawthorn (2nd-rank)').id)).toEqual([{ formula: '1d4', type: 'piercing', persistent: false }]);
        expect(wandOwnRolls(gear('Wand of Hopeless Night (2nd-Rank Spell)').id)).toEqual([]);
        // lotto R1: Chromatic Armor Burst è un'azione a parte (4d6 al 4° rango, 8d6 al 7°), un tiro per colore, mai applicato da solo
        const burst4 = wandActionRolls(gear('Wand of Chromatic Burst (4th-rank)').id);
        expect(burst4?.rolls.map(r => r.type)).toEqual(['fire', 'acid', 'electricity', 'poison', 'sonic', 'mental', 'force']);
        expect(burst4?.rolls.every(r => r.formula === '4d6' && !r.persistent)).toBe(true);
        expect(wandActionRolls(gear('Wand of Chromatic Burst (7th-rank)').id)?.rolls[0].formula).toBe('8d6');
        expect(wandActionRolls(gear('Wand of Hawthorn (2nd-rank)').id)).toBeUndefined();
    });
    it('la riga porta i tiri propri della bacchetta', () => {
        const [entry] = getItemGrantedSpellEntries(withItems(item('Wand of Smoldering Fireballs (3rd-Rank Spell)')));
        expect(entry.wandRolls).toEqual([{ formula: '1d6', type: 'fire', persistent: true }]);
    });
});

describe('Pergamene: l\'incantesimo è scelto sull\'oggetto, si lancia e si consuma', () => {
    it('il nome dà il rango; gli altri oggetti no', () => {
        expect(scrollInfo('Scroll of 3rd-rank Spell')).toEqual({ rank: 3 });
        expect(scrollInfo('Scroll of 10th-rank Spell')).toEqual({ rank: 10 });
        expect(scrollInfo('Magic Wand (3rd-Rank Spell)')).toBeUndefined();
    });
    it('incantesimi ammessi (GM Core): non trucchetti, incantesimi di focalizzazione o rituali; rango base non oltre quello della pergamena', () => {
        const opts = scrollSpellOptions({ rank: 3 });
        const names = opts.map(o => o.name);
        expect(names).toContain('Fireball');
        expect(opts.every(o => o.rank >= 1 && o.rank <= 3)).toBe(true);
        expect(names).not.toContain('Telekinetic Projectile'); // trucchetto
        expect(scrollSpellOptions({ rank: 10 }).length).toBeGreaterThan(opts.length);
    });
    it('senza incantesimo scelto: nessuna riga; con Fireball: riga a rango 3, tanti lanci quante le pergamene', () => {
        expect(getItemGrantedSpellEntries(withItems(item('Scroll of 3rd-rank Spell')))).toEqual([]);
        const c = withItems(item('Scroll of 3rd-rank Spell', { quantity: 2, scroll: { spellId: spell('Fireball').id } }));
        const [entry] = getItemGrantedSpellEntries(c);
        expect(entry).toMatchObject({ spellId: spell('Fireball').id, rank: 3, castsLeft: 2, maxCasts: 2, scroll: true });
        expect(entry.frequency).toBeUndefined();
    });
    it('il lancio consuma: da 2 a 1; l\'ultima toglie l\'oggetto dall\'inventario', () => {
        const c = withItems(item('Scroll of 3rd-rank Spell', { quantity: 2, scroll: { spellId: spell('Fireball').id } }));
        const e1 = getItemGrantedSpellEntries(c)[0];
        const one = spendItemGrantedSpell(c, e1.castItemKey!, e1.spellId);
        expect(one.equipment[0].quantity).toBe(1);
        const e2 = getItemGrantedSpellEntries(one)[0];
        const none = spendItemGrantedSpell(one, e2.castItemKey!, e2.spellId);
        expect(none.equipment).toEqual([]);
    });
    it('il riposo non restituisce la pergamena', () => {
        const c = withItems(item('Scroll of 3rd-rank Spell', { quantity: 1, scroll: { spellId: spell('Fireball').id } }));
        const e = getItemGrantedSpellEntries(c)[0];
        const used = spendItemGrantedSpell(c, e.castItemKey!, e.spellId);
        expect(resetItemGrantedSpellsOnRest(used).equipment).toEqual([]);
    });
});
