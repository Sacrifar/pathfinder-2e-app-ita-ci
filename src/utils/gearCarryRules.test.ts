import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import type { BonusSelector } from '../types/character';
import { ancestries, classes } from '../data';
import { getFeats, getGear } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { movedToSection } from './inventoryData';
import { getActiveRules } from './activeRules';
import { listOptionalRollModifiers } from './situationalEffects';

/* Oggetti da tenere in mano senza lo stato «in mano»: nella scheda «Indossato» vuol dire «in uso» (grantedConditions.ts). Quelli il cui
 * testo chiede solo di averli con sé davano il bonus solo se segnati «Indossato». */

const gear = (name: string) => getGear().find(g => g.name === name)!;
const entry = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id: gear(name).id, instanceId: `g-${name}`, name, bulk: 0, ...extra } as EquippedItem);
const sheet = (equipment: EquippedItem[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 20, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id, equipment, ...extra,
} as Character);
/** Nello zaino con la stessa funzione del pannello Equipaggiamento */
const stowed = (name: string) => movedToSection(entry(name), 'stowed', 'zaino');
const ready = (name: string) => entry(name, { worn: false });
const ticks = (character: Character, name: string) => listOptionalRollModifiers(character).filter(m => m.source === name);
const bonus = (character: Character, selector: string) => getBuffBonus(character.buffs, selector as BonusSelector);

describe('«mentre lo porti»: vale anche trasportato e non indossato', () => {
    it.each([
        ['Dreamstone', 2, 'sleep'],
        ['Fortune Cord', 2, 'action:earn-income'],
        ['Nostalgic Pot', 1, 'item:trait:emotion'],
    ])('%s: spunta di %i pronto e nello zaino', (name, value, condition) => {
        for (const where of [ready(name), stowed(name)]) {
            expect(ticks(sheet([where]), name).map(m => [m.bonus, m.conditions])).toEqual([[value, [condition]]]);
        }
    });

    it('Lucky Keepsake (uso «carried»): la spunta c’è anche nello zaino', () => {
        const feat = getFeats().find(f => f.name === 'Lucky Keepsake')!;
        const feats = [{ id: 'f1', featId: feat.rawId || feat.id, level: 9, source: 'ancestry' }] as unknown as Character['feats'];
        // talento della stirpe Leshy: con un'altra stirpe non conta
        const leshy = { feats, ancestryId: ancestries.find(a => a.name === 'Leshy')!.id };
        expect(ticks(sheet([stowed('Lucky Keepsake')], leshy), 'Lucky Keepsake').map(m => m.bonus)).toEqual([1]);
    });

    it('Standard of the Primeval Howl: +1 a Intimidazione e all’iniziativa anche solo trasportato, una volta sola', () => {
        for (const where of [ready('Standard of the Primeval Howl'), stowed('Standard of the Primeval Howl'), entry('Standard of the Primeval Howl', { worn: true })]) {
            const character = sheet([where]);
            expect(bonus(character, 'skill-intimidation')).toBe(1);
            expect(bonus(character, 'initiative')).toBe(1);
        }
    });

    it('Redsand Hourglass: le immunità compaiono nelle difese anche nello zaino; il +4 del ritiro resta di chi la usa', () => {
        const character = sheet([stowed('Redsand Hourglass')]);
        expect(character.immunities.map(i => i.type.toLowerCase()).sort()).toEqual(['paralyzed', 'slowed', 'stunned']);
        expect(ticks(character, 'Redsand Hourglass')).toEqual([]);
        expect(ticks(sheet([entry('Redsand Hourglass', { worn: true })]), 'Redsand Hourglass').map(m => m.bonus)).toEqual([4]);
        expect(sheet([]).immunities).toEqual([]);
    });

    it('un oggetto concesso inattivo non conta', () => {
        expect(bonus(sheet([entry('Standard of the Primeval Howl', { grantedInactive: true })]), 'skill-intimidation')).toBe(0);
    });
});

describe('«mentre lo tieni in mano»: si segna «Indossato», l’unico stato «in uso» degli oggetti', () => {
    it('Magnifying Glass: niente da pronta, c’è da indossata', () => {
        const name = 'Magnifying Glass';
        expect(getActiveRules(sheet([ready(name)])).filter(r => r.source.name === name)).toEqual([]);
        const used = sheet([movedToSection(ready(name), 'worn')]);
        expect(getActiveRules(used).filter(r => r.source.name === name).length).toBeGreaterThan(0);
    });
});
