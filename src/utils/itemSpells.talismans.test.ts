/**
 * Talismani applicati (fix-oggetti-consumabili): GM Core p. 262-263: si applicano a un'armatura, uno scudo o un'arma, si attivano solo
 * indossando o impugnando quell'oggetto, e attivati si consumano; un solo cuore incantato o talismano per oggetto.
 * Le attese sono scritte a mano dalla description e dal campo «Usage» di ogni talismano.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getArmor, getGear, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from './itemGrantedSpellList';
import { affixRuleOf, consumeTalisman, getAffix, getAffixHosts, setSpellheartAffix } from './spellheartAffix';
import { getItemRowStats } from './spellPanelStats';

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = catalog().find(i => i.name === name);
    expect(found, name).toBeDefined();
    return { id: found!.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const wielded = (name: string, extra: Partial<EquippedItem> = {}) => item(name, { wielded: { hands: 1 }, ...extra });
const on = (name: string, host: string, extra: Partial<EquippedItem> = {}) => item(name, { affixedTo: `i-${host}`, ...extra });

const fighter = (equipment: EquippedItem[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 16, equipment, ...extra } as Character);
/** Indossa l'armatura `name` (già in inventario) */
const wearing = (name: string) => ({ equippedArmor: item(name).id, equippedArmorInstanceId: `i-${name}` }) as Partial<Character>;
const shielded = (name: string) => ({ equippedShield: item(name).id, equippedShieldInstanceId: `i-${name}` }) as Partial<Character>;

const rows = (c: Character) => getItemGrantedSpellEntries(c).map(e => [getSpellById(e.spellId)?.name, e.rank, `${e.castsLeft}/${e.maxCasts}`]);
const hostsOf = (c: Character, talisman: string) => getAffixHosts(c, c.equipment.find(e => e.name === talisman)!).map(h => h.name);

const HOSTS = ['Leather Armor', "Explorer's Clothing", 'Full Plate', 'Steel Shield', 'Longsword', 'Longbow', 'Heavy Crossbow', "Alchemist's Fire (Lesser)"];
const withHosts = (talisman: string) => fighter([...HOSTS.map(n => item(n)), item(talisman)]);

describe('talismani: a cosa si applicano (dal loro «Usage»)', () => {
    it.each([
        ['Fade Band', ['Leather Armor', "Explorer's Clothing", 'Full Plate']],
        ['Dragonclaw Scutcheon', ['Steel Shield']],
        ['False Death Vial', ["Explorer's Clothing"]],
        ['Dispelling Sliver', ['Longsword', 'Longbow', 'Heavy Crossbow']],
        ['Iron Cudgel', ['Longsword']],
        ['Ghostshot Wrapping', ['Longbow', 'Heavy Crossbow']],
        ["Sniper's Bead", ['Heavy Crossbow']],
        ['Ferrofluid Urchin (Lesser)', ['Full Plate']],
        ['Fortifying Pebble', ['Leather Armor', "Explorer's Clothing", 'Full Plate', 'Steel Shield', 'Longsword', 'Longbow', 'Heavy Crossbow']],
    ])('%s', (talisman, expected) => {
        // Le bombe non ricevono talismani (GM Core, «Alchemical Bombs»)
        expect(hostsOf(withHosts(talisman), talisman)).toEqual(expected);
    });

    it('ogni talismano che si applica ha un ospite possibile nel catalogo; quello che si tiene in mano non si applica', () => {
        const everything = [...getArmor(), ...getShields(), ...getWeapons(), ...getGear().filter(g => /worn|staff/.test(g.usage ?? '') || g.traits.includes('staff'))]
            .map((i, n) => ({ id: i.id, instanceId: `h${n}`, name: i.name, bulk: 0, quantity: 1 }) as EquippedItem);
        const talismans = getGear().filter(g => g.traits.includes('talisman'));
        expect(talismans.length).toBeGreaterThanOrEqual(190);
        const homeless = talismans.filter(t => {
            if (!affixRuleOf(t.id)) return false;
            return getAffixHosts({ equipment: [...everything, item(t.name)] }, item(t.name)).length === 0;
        }).map(t => t.name);
        expect(homeless).toEqual([]);
        expect(talismans.filter(t => !affixRuleOf(t.id)).map(t => t.name)).toEqual(['Three Bird Pinion']);
    });
});

describe('talismani: stato «applicato»', () => {
    it('la riga c\'è solo applicato a un oggetto indossato: Polvere Spettrale, Invisibilità di 4°', () => {
        const kit = [item('Leather Armor'), item('Ghost Dust')];
        expect(rows(fighter(kit, wearing('Leather Armor')))).toEqual([]);
        const affixed = [item('Leather Armor'), on('Ghost Dust', 'Leather Armor')];
        expect(rows(fighter(affixed))).toEqual([]);
        expect(getAffix(fighter(affixed), affixed[1]).status).toBe('host-idle');
        expect(rows(fighter(affixed, wearing('Leather Armor')))).toEqual([['Invisibility', 4, '1/1']]);
    });

    it('uno scudo conta solo imbracciato; la CD è quella stampata', () => {
        const kit = [item('Steel Shield'), on('Dragonclaw Scutcheon', 'Steel Shield'), item('Leather Armor'), on('Dragonscale Cameo', 'Leather Armor'), wielded('Longsword'), on('Dragontooth Trophy', 'Longsword')];
        expect(rows(fighter(kit, wearing('Leather Armor')))).toEqual([]);
        const c = fighter(kit, { ...wearing('Leather Armor'), ...shielded('Steel Shield') });
        expect(rows(c)).toEqual([['Dragon Breath', 8, '1/1']]);
        const row = getItemGrantedSpellEntries(c)[0];
        expect(getItemRowStats(c, row.itemId, row.spellId)?.dc).toBe(35);
    });

    it('Soffio di Drago solo con tutti e tre i talismani del drago applicati', () => {
        const c = fighter([item('Steel Shield'), on('Dragonclaw Scutcheon', 'Steel Shield'), item('Leather Armor'), on('Dragonscale Cameo', 'Leather Armor'), wielded('Longsword'), item('Dragontooth Trophy')], { ...wearing('Leather Armor'), ...shielded('Steel Shield') });
        expect(rows(c)).toEqual([]);
    });

    it('«Lancia» consuma il talismano: della pila ne resta uno, non applicato', () => {
        const c = fighter([item('Leather Armor'), on('Fade Band', 'Leather Armor', { quantity: 2 })], wearing('Leather Armor'));
        expect(rows(c)).toEqual([['Invisibility', 2, '1/1']]);
        const row = getItemGrantedSpellEntries(c)[0];
        const after = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
        expect(after.equipment[1]).toMatchObject({ quantity: 1 });
        expect(after.equipment[1].affixedTo).toBeUndefined();
        expect(rows(after)).toEqual([]);
        // l'ultimo esce dall'inventario
        const last = spendItemGrantedSpell(fighter([item('Leather Armor'), on('Fade Band', 'Leather Armor')], wearing('Leather Armor')), 'i-Fade Band', row.spellId);
        expect(last.equipment.map(e => e.name)).toEqual(['Leather Armor']);
    });

    it('un talismano senza incantesimi si consuma con «Usa», solo se applicato e in uso', () => {
        const idle = fighter([item('Leather Armor'), on('Jade Cat', 'Leather Armor', { quantity: 3 })]);
        expect(consumeTalisman(idle, 'i-Jade Cat')).toBe(idle);
        const used = consumeTalisman({ ...idle, ...wearing('Leather Armor') }, 'i-Jade Cat');
        expect(used.equipment[1]).toMatchObject({ name: 'Jade Cat', quantity: 2 });
        expect(used.equipment[1].affixedTo).toBeUndefined();
    });

    it('un solo cuore incantato o talismano per oggetto', () => {
        const c = fighter([wielded('Longsword'), on('Flaming Star', 'Longsword'), item('Dispelling Sliver')]);
        expect(getAffixHosts(c, c.equipment[2])[0].takenBy).toBe('i-Flaming Star');
        const moved = setSpellheartAffix(c, 'i-Dispelling Sliver', 'i-Longsword');
        expect(moved.equipment[1].affixedTo).toBeUndefined();
        expect(moved.equipment[2].affixedTo).toBe('i-Longsword');
        expect(rows(moved)).toEqual([['Dispel Magic', 8, '1/1']]);
    });

    it('Pacificatore si attiva con l\'arma appena riposta', () => {
        const c = fighter([item('Heavy Crossbow'), on('Peacemaker', 'Heavy Crossbow')]);
        expect(getAffix(c, c.equipment[1]).status).toBe('active');
        expect(rows(c)).toEqual([['Sanctuary', 1, '1/1']]);
    });
});
