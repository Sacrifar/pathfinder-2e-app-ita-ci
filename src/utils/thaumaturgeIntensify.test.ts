/**
 * Intensificare la Vulnerabilità (Dark Archive, Taumaturgo 9°): «You gain the intensified vulnerability benefit from one of the
 * implements you're holding, which lasts until the beginning of your next turn». Il bersaglio non è modellato: una spunta per
 * implemento, solo dove cambia un numero della scheda (arma, amuleto, lanterna, incensiere).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle, isToggleOn } from './situationalToggles';
import { collectSituationalEffects, groupsForPanel, listOptionalRollModifiers } from './situationalEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';

const build = (level: number, implementIds: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    classId: classes.find(c => c.name === 'Thaumaturge')!.id,
    level,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    thaumaturgeImplements: { implements: implementIds },
} as unknown as Character);
const toggle = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));
const held = (level: number, implementIds: string[]) => toggle(build(level, implementIds), 'implement-held');
const on = (c: Character, id: string) => toggle(c, `self:effect:intensify-${id}`);
const buffs = (c: Character, selector: string) => (c.buffs || []).filter(b => b.selector === selector).reduce((n, b) => n + b.bonus, 0);
const attack = (c: Character) => buffs(c, 'attack');
const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
/** I pulsanti «Danno persistente» di un Colpo, come li legge la carta dell'arma */
const poison = (c: Character) => getWeaponOptionalModifiers(c, sword(), undefined, undefined, 'k')
    .filter(m => m.source === 'Intensify Vulnerability').map(m => m.persistentRoll);
/** La riga della spunta nel pannello situazionale */
const row = (c: Character, id: string) => groupsForPanel(collectSituationalEffects(c).groups).find(g => g.toggle === `self:effect:intensify-${id}`);

describe('Intensificare la Vulnerabilità: le spunte', () => {
    it('arma: +2 di status ai tiri per colpire', () => {
        const c = held(9, ['weapon']);
        expect(attack(c)).toBe(0);
        expect(attack(on(c, 'weapon'))).toBe(2);
    });

    it('amuleto: +2 di status a CA e tiri salvezza', () => {
        const c = held(9, ['amulet']);
        const lit = on(c, 'amulet');
        for (const selector of ['ac', 'all-saves']) {
            expect(buffs(lit, selector) - buffs(c, selector), selector).toBe(2);
        }
    });

    // «the status bonuses from the lantern's initiate benefit increase to +2»: senza l'aura non c'è un bonus da far salire
    it('lanterna: con l\'aura accesa il +1 di status a Percezione sale a +2; spenta, niente', () => {
        const perception = (c: Character) => listOptionalRollModifiers(c)
            .find(m => m.selectors.includes('perception') && m.conditions.includes('item:trait:visual'))?.bonus ?? 0;
        const c = held(9, ['lantern']);
        expect(perception(c)).toBe(0);
        expect(perception(on(c, 'lantern'))).toBe(0);
        const lit = toggle(c, 'self:effect:lantern-aura');
        expect(perception(lit)).toBe(1);
        expect(perception(on(lit, 'lantern'))).toBe(2);
    });

    it('incensiere: un pulsante da 1d6 persistenti da veleno sui Colpi, raddoppiato sul critico', () => {
        const c = held(9, ['censer']);
        expect(poison(c)).toEqual([]);
        expect(poison(on(c, 'censer'))).toEqual([{ base: '1d6', multiplies: true, damageType: 'poison', criticalOnly: false, nonCriticalOnly: false }]);
    });

    it('la riga del pannello c\'è per gli implementi posseduti con un numero da cambiare, e solo per loro', () => {
        for (const id of ['amulet', 'censer', 'weapon']) expect(row(held(9, [id]), id), id).toBeDefined();
        expect(row(toggle(held(9, ['lantern']), 'self:effect:lantern-aura'), 'lantern')).toBeDefined();
        for (const id of ['amulet', 'censer', 'lantern']) expect(row(held(9, ['weapon']), id), id).toBeUndefined();
        for (const id of ['bell', 'mirror', 'tome', 'wand']) expect(row(held(9, [id]), id), id).toBeUndefined();
    });

    it('lanterna: la sua riga c\'è solo ad aura accesa, col +2; quella dell\'aura non ne guadagna una seconda', () => {
        const values = (c: Character, toggleAtom: string) => groupsForPanel(collectSituationalEffects(c).groups)
            .filter(g => g.toggle === toggleAtom).map(g => g.effects.map(e => (e as { value?: number }).value));
        const dark = held(9, ['lantern']);
        expect(values(dark, 'self:effect:intensify-lantern')).toEqual([]);
        const lit = toggle(dark, 'self:effect:lantern-aura');
        expect(values(lit, 'self:effect:intensify-lantern')).toEqual([[2, 2]]);
        expect(values(lit, 'self:effect:lantern-aura')).toEqual([[1, 1]]);
    });

    // QA n264 FL-3: una riga «per un tiro» di una regola con due spunte (implemento impugnato + Intensificare / aura) c'è solo con entrambe accese
    const rollTicks = (c: Character) => listOptionalRollModifiers(c).filter(m => m.selectors.includes('skill-*')).map(m => `${m.source} ${m.bonus}`);

    it('lanterna: nei modificatori per un tiro il +2 c\'è solo con Intensificare accesa, il +1 solo ad aura accesa', () => {
        const dark = held(9, ['lantern']);
        expect(rollTicks(dark)).toEqual([]);
        const lit = toggle(dark, 'self:effect:lantern-aura');
        expect(rollTicks(lit)).toEqual(['Initiate Benefit (Lantern) 1']);
        expect(rollTicks(on(lit, 'lantern'))).toEqual(['Intensify Vulnerability 2']);
        // Intensificare accesa senza aura: non c'è un bonus da far salire
        expect(rollTicks(on(dark, 'lantern'))).toEqual([]);
        // Implemento riposto: nessuna delle due
        expect(rollTicks(setSituationToggle(on(lit, 'lantern'), 'implement-held', false))).toEqual([]);
    });

    it('regalia: il +1 contro gli effetti mentali per un tiro c\'è solo nell\'aura', () => {
        const mental = (c: Character) => listOptionalRollModifiers(c).filter(m => m.conditions.includes('item:trait:mental')).map(m => m.bonus);
        const c = held(9, ['regalia']);
        expect(mental(c)).toEqual([]);
        expect(mental(toggle(c, 'self:effect:regalia-aura'))).toEqual([1]);
    });

    it('sotto il 9° livello, o senza quell\'implemento, niente; risalendo torna', () => {
        expect(attack(on(held(8, ['weapon']), 'weapon'))).toBe(0);
        expect(poison(on(held(8, ['censer']), 'censer'))).toEqual([]);
        expect(attack(on(held(9, ['lantern']), 'weapon'))).toBe(0);
        const low = recalculateCharacter({ ...on(held(9, ['weapon']), 'weapon'), level: 8 });
        expect(attack(low)).toBe(0);
        expect(attack(recalculateCharacter({ ...low, level: 9 }))).toBe(2);
    });

    // «from one of the implements you're holding»
    it('un implemento alla volta: accendere il secondo spegne il primo', () => {
        const lit = on(on(held(9, ['weapon', 'amulet']), 'weapon'), 'amulet');
        expect(isToggleOn(lit, 'self:effect:intensify-weapon')).toBe(false);
        expect(isToggleOn(lit, 'self:effect:intensify-amulet')).toBe(true);
        expect(attack(lit)).toBe(0);
        expect(isToggleOn(lit, 'implement-held')).toBe(true);
    });

    it('dura fino all\'inizio del tuo turno successivo', () => {
        const lit = on(held(9, ['weapon']), 'weapon');
        expect(isToggleOn(tickTurnEffects(lit), 'self:effect:intensify-weapon')).toBe(true);
        for (const after of [applyTurnStartEffects(lit), applyCombatResetEffects(lit)]) {
            expect(isToggleOn(after, 'self:effect:intensify-weapon')).toBe(false);
            expect(isToggleOn(after, 'implement-held')).toBe(true);
        }
    });
});
