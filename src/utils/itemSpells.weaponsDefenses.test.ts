/**
 * Armi, armature e scudi che lanciano incantesimi (lotto 4): le righe «Concessi da oggetti» ci sono solo con l'oggetto in uso
 * (GM Core, «Activating Items»: un oggetto impugnato si attiva impugnandolo, un oggetto indossato indossandolo), con i ranghi,
 * i numeri e le frequenze della description.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { getArmor, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { countSpentWeeklyItemUses, getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';
import { getItemRowStats } from './spellPanelStats';
import { getSpellDamageRank } from './spellRollModifiers';
import { getFixedRankSpell } from './spellHeightening';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const catalog = () => [...getWeapons(), ...getArmor(), ...getShields()];
function entry(name: string, extra: Partial<EquippedItem> = {}): EquippedItem {
    const item = catalog().find(i => i.name === name);
    if (!item) throw new Error(`oggetto non trovato: ${name}`);
    return { id: item.id, name: item.name, instanceId: `i-${name}`, quantity: 1, ...extra } as EquippedItem;
}
const held = (name: string, extra: Partial<EquippedItem> = {}) => entry(name, { wielded: { hands: 1 }, ...extra });
const build = (equipment: EquippedItem[], over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-oggetti', level: 16, classId: getClassIdByName('Fighter')!, equipment, ...over,
});
const rows = (c: Character) => getItemGrantedSpellEntries(c).map(e => `${e.itemName}: ${getSpellById(e.spellId)?.name} ${e.rank ?? 0}`);

describe('in uso: impugnata, imbracciato, indossata', () => {
    it('un\'arma lancia solo se impugnata e non riposta', () => {
        const name = 'Storm Flash';
        expect(rows(build([entry(name)]))).toEqual([]);
        expect(rows(build([held(name)]))).toEqual([`${name}: Lightning Bolt 6`]);
        expect(rows(build([held(name, { containerId: 'zaino' })]))).toEqual([]);
    });

    it('uno scudo lancia solo se è lo scudo imbracciato', () => {
        const shield = entry('Medusa\'s Scream');
        expect(rows(build([shield]))).toEqual([]);
        expect(rows(build([shield], { equippedShield: shield.id }))).toEqual(['Medusa\'s Scream: Petrify 6']);
    });

    it('un\'armatura lancia solo se è quella indossata', () => {
        const armor = entry('Hero\'s Plate (Greater)');
        expect(rows(build([armor]))).toEqual([]);
        expect(rows(build([armor], { equippedArmor: armor.id }))).toEqual(['Hero\'s Plate (Greater): Heroism 6']);
    });

    it('le Fiamme Rotanti Celesti chiedono due ruote impugnate, e l\'uso è uno per la coppia', () => {
        const one = held('Heavenly Rolling Flames', { instanceId: 'r1' });
        const two = held('Heavenly Rolling Flames', { instanceId: 'r2' });
        expect(rows(build([one]))).toEqual([]);
        const c = build([one, two]);
        expect(rows(c)).toEqual(['Heavenly Rolling Flames: Haste 3']);
        const [row] = getItemGrantedSpellEntries(c);
        const spent = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
        expect(getItemGrantedSpellEntries(spent).map(e => e.castsLeft)).toEqual([0]);
    });
});

describe('ranghi e usi', () => {
    it('un trucchetto lanciato da un\'arma ha il rango scritto sull\'arma, non quello del livello', () => {
        const c = build([held('Searing Blade')]);
        const [row] = getItemGrantedSpellEntries(c);
        const ignition = getSpellById(row.spellId)!;
        expect(row).toMatchObject({ rank: 7, frequency: 'unlimited' });
        const shown = getFixedRankSpell(ignition, row.rank!);
        expect(getSpellDamageRank({ level: 20 }, shown)).toBe(7);
        // Ignition: 2d4 al rango 1, +1d4 a rango: al 7° sono 8d4
        expect(shown.damage).toContain('8d4');
    });

    it('un solo uso per «uno o l\'altro» (Spark Dancer)', () => {
        const c = build([held('Spark Dancer')]);
        const [fire, bolt] = getItemGrantedSpellEntries(c);
        const spent = spendItemGrantedSpell(c, fire.castItemKey!, fire.spellId);
        expect(getItemGrantedSpellEntries(spent).map(e => e.castsLeft)).toEqual([0, 0]);
        expect(bolt.rank).toBe(7);
    });

    // La Raffica Dissolvente non è un incantesimo lanciato: il rango di controbilanciamento è metà del livello dell'oggetto (17), per eccesso (Player Core p. 431)
    it('la Spezzaincantesimi di Leydroth controbilancia al 9° rango, non al rango base di Dissolvi Magia', () => {
        expect(rows(build([held('Leydroth Spellbreaker')]))).toEqual(['Leydroth Spellbreaker: Dispel Magic 9']);
    });

    it('la Spada Canora: «una volta al minuto» è un uso che il giocatore rende disponibile', () => {
        const frequencies = getItemGrantedSpellEntries(build([held('Singing Sword')])).map(e => e.frequency);
        expect(frequencies).toEqual(['minute', 'minute', 'hour']);
    });

    it('l\'uso settimanale dell\'Ascia dei Signori Nanici non torna con una notte, solo se è passata una settimana', () => {
        const c = build([held('Axe of the Dwarven Lords'), held('Final Rest')]);
        const spent = getItemGrantedSpellEntries(c).reduce((acc, e) => spendItemGrantedSpell(acc, e.castItemKey!, e.spellId), c);
        const left = (after: Character) => getItemGrantedSpellEntries(after).map(e => e.castsLeft);
        expect(left(spent)).toEqual([0, 0]);
        expect(countSpentWeeklyItemUses(spent.equipment)).toBe(1);
        expect(left(resetItemGrantedSpellsOnRest(spent))).toEqual([0, 1]);
        expect(left(resetItemGrantedSpellsOnRest(spent, true))).toEqual([1, 1]);
    });

    it('Calmare del Riformatore Benedetto: solo il campione della redenzione, al rango dei suoi incantesimi di focalizzazione', () => {
        const hammer = held('Blessed Reformer');
        expect(rows(build([hammer], { level: 14 }))).toEqual(['Blessed Reformer: Protection 1']);
        const redeemer = build([hammer], { level: 15, classId: getClassIdByName('Champion')!, classSpecializationId: 'UyuwFp0jQqYL2AdF' });
        expect(rows(redeemer)).toEqual(['Blessed Reformer: Protection 1', 'Blessed Reformer: Calm 8']);
    });
});

describe('numeri dell\'oggetto', () => {
    const attackOf = (c: Character, name: string) => {
        const strike = getEquippedStrikeItems(c, getWeapons()).find(i => (i as unknown as { weaponData: { name: string } }).weaponData.name === name)!;
        return getStrikeLine(c, strike, { language: 'en', t: k => k }).baseAttackBonus;
    };
    const statsOf = (c: Character, index = 0) => {
        const row = getItemGrantedSpellEntries(c)[index];
        return getItemRowStats(c, row.itemId, row.spellId);
    };

    it('la CD stampata dall\'oggetto', () => {
        expect(statsOf(build([held('Final Rest')]))?.dc).toBe(38);
    });

    it('la Lama Ustionante tira l\'incantesimo con l\'attacco dell\'arma', () => {
        const c = build([held('Searing Blade')]);
        expect(statsOf(c)?.attack).toBe(attackOf(c, 'Searing Blade'));
    });

    it('la Lama del Sovrano Nero: CD 10 + l\'attacco dell\'arma', () => {
        const c = build([held('Blade of the Black Sovereign')]);
        expect(statsOf(c)?.dc).toBe(10 + attackOf(c, 'Blade of the Black Sovereign'));
    });
});
