/**
 * Oggetti impugnati, indossati o portati che lanciano incantesimi (fix-oggetti-altri): le righe che il giocatore vede, a che rango,
 * con quali usi e numeri. Le attese sono scritte a mano dalla description di ogni oggetto, non rifatte con il registro.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { migrateCharacter } from '../types/character';
import { getArmor, getGear, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, restoreItemGrantedSpell, spendItemGrantedSpell } from './itemGrantedSpellList';
import { getFixedRankSpell } from './spellHeightening';
import { getSpellDamageRank } from './spellRollModifiers';
import { getItemRowStats } from './spellPanelStats';
import { buildArmorOptionsItem } from './armorOptionsItem';
import { getRuneSpellItems } from '../data/spellGrantingItems';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = catalog().find(i => i.name === name);
    expect(found, name).toBeDefined();
    return { id: found!.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const build = (className: string, level: number, equipment: EquippedItem[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, equipment, ...extra } as Character));
const wizard = (equipment: EquippedItem[], level = 20, extra: Partial<Character> = {}) => build('Wizard', level, equipment, extra);
const holding = (name: string) => wizard([item(name)]);

const nameOf = (e: { spellId: string }) => getSpellById(e.spellId)?.name;
const entries = (c: Character) => getItemGrantedSpellEntries(c);
/** [incantesimo, rango, frequenza, usi] di ogni riga */
const rows = (c: Character) => entries(c).map(e => [nameOf(e), e.rank, e.frequency, e.maxCasts === 999 ? '∞' : e.maxCasts]);
const row = (c: Character, spell: string, rank?: number) => entries(c).find(e => nameOf(e) === spell && (rank === undefined || e.rank === rank))!;
const left = (c: Character, spell: string, rank?: number) => row(c, spell, rank).castsLeft;
const cast = (c: Character, spell: string, rank?: number) => {
    const e = row(c, spell, rank);
    return spendItemGrantedSpell(c, e.castItemKey!, e.spellId, e.useKey ?? e.spellId);
};
const saved = (c: Character) => migrateCharacter(JSON.parse(JSON.stringify(c)));

describe('oggetti impugnati o portati', () => {
    it.each([
        ['Anchor of Aquatic Exploration', [['Cozy Cabin', 3, 'daily', 1]]],
        ['Cloud Pouch', [['Mist', 2, 'hour', 1]]],
        ['Decanter of Endless Water', [['Hydraulic Push', 1, 'unlimited', '∞']]],
        ['Hungry Lantern', [['Darkness', 4, 'week', 1]]],
        ['Whispering Wire', [['Message', 0, '10min', 1]]],
        ['Warcaller\'s Chime of Refuge', [['Sanctuary', 1, 'daily', 5]]],
        ['Crystal Ball (Clear Quartz)', [['Clairvoyance', 4, 'hour', 1], ['Scrying', 6, 'daily', 2]]],
        ['Verdant Leaves (Major)', [['Oaken Resilience', 6, 'daily', 1]]],
    ])('%s: le righe che la description dà', (name, expected) => {
        expect(rows(holding(name))).toEqual(expected);
    });

    it('Ventaglio dei Venti Lenitivi: Guarigione ai ranghi 4, 3 e 2, due volte al giorno ciascuno, con usi separati', () => {
        const fan = holding('Fan of Soothing Winds');
        expect(rows(fan)).toEqual([['Heal', 4, 'daily', 2], ['Heal', 3, 'daily', 2], ['Heal', 2, 'daily', 2]]);
        const spent = cast(fan, 'Heal', 3);
        expect([left(spent, 'Heal', 4), left(spent, 'Heal', 3), left(spent, 'Heal', 2)]).toEqual([2, 1, 2]);
        expect(left(saved(spent), 'Heal', 3)).toBe(1);
        expect(left(resetItemGrantedSpellsOnRest(spent), 'Heal', 3)).toBe(2);
    });

    it('Dadi di Jabali: i quattro incantesimi della tabella condividono un solo uso al giorno', () => {
        const dice = holding('Jabali\'s Dice');
        expect(rows(dice).map(r => [r[0], r[1]])).toEqual([['Mountain Resilience', 4], ['Grasping Earth', 4], ['Wall of Stone', 5], ['Petrify', 6]]);
        const spent = cast(dice, 'Wall of Stone');
        expect(entries(spent).map(e => e.castsLeft)).toEqual([0, 0, 0, 0]);
    });

    it('Pietra Eonica (prisma rosa polvere): Scudo resta di 1° anche a livello 20, col suo rango nella finestra dei dadi', () => {
        const stone = wizard([item('Aeon Stone (Dusty Rose Prism)', { invested: true })]);
        expect(rows(stone)).toEqual([['Shield', 1, 'unlimited', '∞']]);
        const shield = getSpellById(row(stone, 'Shield').spellId)!;
        expect(getSpellDamageRank(stone, getFixedRankSpell(shield, 1))).toBe(1);
    });

    it('Verga della Negazione: Dissolvi Magia di 6°, torna a mano dopo la ricarica', () => {
        const rod = holding('Rod of Negation');
        expect(rows(rod)).toEqual([['Dispel Magic', 6, 'recharge', 1]]);
        const spent = cast(rod, 'Dispel Magic');
        expect(left(spent, 'Dispel Magic')).toBe(0);
        const e = row(spent, 'Dispel Magic');
        expect(left(restoreItemGrantedSpell(spent, e.castItemKey!, e.spellId, e.useKey ?? e.spellId), 'Dispel Magic')).toBe(1);
    });

    it("Luce dell'Alba: ogni versione al suo rango, e il trucchetto non segue il livello", () => {
        expect(rows(holding('Dawnlight')).map(r => [r[0], r[1]])).toEqual([['Vitality Lash', 1], ['Light', 1]]);
        expect(rows(holding('Dawnlight (Major)'))).toEqual([['Vitality Lash', 5, 'daily', 1], ['Light', 5, 'daily', 1], ['Holy Light', 4, 'daily', 1], ['Vital Beacon', 4, 'daily', 1]]);
        const greater = holding('Dawnlight (Greater)');
        const e = row(greater, 'Vitality Lash', 3);
        const lash = getFixedRankSpell(getSpellById(e.spellId)!, 3);
        // 2d6 al rango 1, +1d6 per rango: al rango 3 sono 4d6, anche per un personaggio di 20°
        expect(lash.damage).toContain('4d6');
        expect(getSpellDamageRank({ level: 20 }, lash)).toBe(3);
        expect(getItemRowStats(greater, e.itemId, e.spellId)?.attack).toBe(13);
    });

    it('Luce dell\'Alba senza una classe da incantatore: serve Ingannare Oggetti Magici', () => {
        const fighter = build('Fighter', 10, [item('Dawnlight')]);
        expect(entries(fighter).every(e => e.access && !e.access.canCast)).toBe(true);
    });

    it('Artifex Telluria (Minore): Evoca Elementale solo di terra, con un uso diviso con Muro di Pietra', () => {
        const telluria = holding('Artifex Telluria (Lesser)');
        expect(row(telluria, 'Summon Elemental').summonElement).toBe('earth');
        expect(left(cast(telluria, 'Wall of Stone'), 'Summon Elemental')).toBe(0);
        expect(left(cast(telluria, 'Wall of Stone'), 'Shape Stone')).toBe(999);
    });

    it('i numeri stampati: la CD della Sfera di Cristallo e l\'attacco della Lanterna del Mezzogiorno', () => {
        const ball = holding('Crystal Ball (Obsidian)');
        const scry = row(ball, 'Scrying');
        expect(getItemRowStats(ball, scry.itemId, scry.spellId)?.dc).toBe(41);
        const lantern = holding('Midday Lantern (Greater)');
        const bolt = row(lantern, 'Blazing Bolt');
        expect([bolt.rank, getItemRowStats(lantern, bolt.itemId, bolt.spellId)?.attack]).toEqual([6, 26]);
    });

    it('due copie dello stesso oggetto danno le righe una volta sola per copia', () => {
        const two = wizard([item('Cloud Pouch'), item('Cloud Pouch', { instanceId: 'i-second' })]);
        expect(rows(two)).toEqual([['Mist', 2, 'hour', 1]]);
    });

    it('le esclusioni non danno righe', () => {
        expect(rows(holding('Cube of Force'))).toEqual([]);
        expect(rows(holding('Floorbell'))).toEqual([]);
        expect(rows(holding("Sweet Hag's Eye"))).toEqual([]);
    });
});

const etched = (host: string, runes: string[], extra: Partial<EquippedItem> = {}) =>
    item(host, { runes: { potencyRune: 3, strikingRune: 'striking', propertyRunes: runes } as EquippedItem['runes'], ...extra });
/** L'armatura incisa dalla stessa funzione che usa la finestra «Opzioni armatura» */
const inArmor = (host: string, propertyRunes: string[]) => {
    const armor = buildArmorOptionsItem(item(host), getArmor().find(a => a.name === host)!, { potencyRune: 3, resilientRune: 1, propertyRunes });
    return wizard([armor], 20, { equippedArmor: armor.id, equippedArmorInstanceId: armor.instanceId });
};

describe('rune che lanciano incantesimi', () => {
    it('ogni runa registrata ha l\'id che le finestre delle armi e delle armature salvano in `runes.propertyRunes`', () => {
        const unknown = getRuneSpellItems().filter(def => !(def.rune!.host === 'weapon' ? PROPERTY_RUNES : ARMOR_PROPERTY_RUNES)[def.rune!.id]);
        expect(unknown.map(def => def.name)).toEqual([]);
        expect(getRuneSpellItems().length).toBe(13);
    });

    it("incisa su un'arma impugnata: la riga dice rune e arma, l'uso resta salvato sull'arma", () => {
        const c = wizard([etched('Longsword', ['flickering'], { wielded: { hands: 1 } })]);
        expect(rows(c)).toEqual([['Blur', 2, 'daily', 1]]);
        expect(entries(c)[0].itemName).toBe('Flickering (Longsword)');
        const spent = cast(c, 'Blur');
        expect(left(spent, 'Blur')).toBe(0);
        expect(left(saved(spent), 'Blur')).toBe(0);
        expect(left(resetItemGrantedSpellsOnRest(spent), 'Blur')).toBe(1);
    });

    it("su un'arma non impugnata, o la pietra runica nello zaino: niente righe", () => {
        expect(rows(wizard([etched('Longsword', ['flickering'])]))).toEqual([]);
        expect(rows(holding('Flickering'))).toEqual([]);
    });

    it('sulle Fasce dei Colpi Possenti: la riga c\'è se sono investite, con l\'uso salvato sulle fasce', () => {
        const wraps = (invested: boolean) => wizard([etched('Handwraps of Mighty Blows', ['flickering'], { invested })]);
        expect(rows(wraps(false))).toEqual([]);
        expect(rows(wraps(true))).toEqual([['Blur', 2, 'daily', 1]]);
        expect(entries(wraps(true))[0].itemName).toBe('Flickering (Handwraps of Mighty Blows)');
        expect(left(saved(cast(wraps(true), 'Blur')), 'Blur')).toBe(0);
    });

    it("sull'armatura indossata: Invisibilità tre volte al giorno con la runa superiore", () => {
        expect(rows(inArmor('Leather Armor', ['greaterInvisibility']))).toEqual([['Invisibility', 2, 'daily', 3]]);
        expect(rows(inArmor('Leather Armor', ['sizeChanging'])).map(r => r[0])).toEqual(['Enlarge', 'Shrink']);
    });

    it('Ancoraggio (Superiore): Legame Planare di 8° a ogni critico, senza usi', () => {
        const c = wizard([etched('Longsword', ['anchoringGreater'], { wielded: { hands: 1 } })]);
        expect(rows(c)).toEqual([['Planar Tether', 8, 'unlimited', '∞']]);
        expect(getItemRowStats(c, entries(c)[0].itemId, entries(c)[0].spellId)?.dc).toBe(38);
    });
});
