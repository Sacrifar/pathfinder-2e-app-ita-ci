import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { hasShownWeaponNote } from './weaponNotes';

/* Le note delle armi (regole `Note`) erano lette ma non comparivano da nessuna parte. */

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const sheet = (name: string, extra: Partial<EquippedItem>): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 20, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id,
    equipment: [{ id: weapon(name).id, instanceId: 'g', name, bulk: 0, ...extra } as EquippedItem],
} as Character);
const ticks = (character: Character, name: string) => getOptionalRollModifiers(character, 'skill-athletics').filter(m => m.source === name);

afterEach(() => clearArmedModifiers());

describe('Guanti d\'Arme Scottanti: la nota compare sul tiro di Atletica per Afferrare', () => {
    it.each([
        ['Scalding Gauntlets', 'Guanti d\'Arme Scottanti', 26, '2d6'],
        ['Scalding Gauntlets (Greater)', 'Guanti d\'Arme Scottanti (Superiori)', 28, '2d6'],
        ['Scalding Gauntlets (Major)', 'Guanti d\'Arme Scottanti (Maggiori)', 32, '3d6'],
        ['Scalding Gauntlets (True)', 'Guanti d\'Arme Scottanti (Supremi)', 36, '4d6'],
    ])('%s («%s»): spunta senza bonus con CD %i e %s, impugnati o indossati', (name, italian, dc, dice) => {
        for (const carry of [{ wielded: { hands: 1 as const } }, { worn: true }]) {
            const character = sheet(name, { invested: true, ...carry });
            const found = ticks(character, name);
            expect(found.map(m => [m.bonus, m.conditions, m.sourceIt])).toEqual([[0, ['action:grapple'], italian]]);
            expect(found[0].degreeNoteIt).toContain(`Tempra CD ${dc}`);
            expect(found[0].degreeNoteIt).toContain(`${dice} danni persistenti da fuoco`);
            expect(found[0].degreeNoteIt).toContain('Nauseato 1');
            expect(found[0].degreeNote).toContain(`DC ${dc}`);
            expect(found[0].degreeNote).toContain(`${dice} persistent fire damage`);
        }
    });

    it('il tiro che usa la spunta porta la nota nella sua descrizione', () => {
        const character = sheet('Scalding Gauntlets', { invested: true, worn: true });
        setArmedModifier(ticks(character, 'Scalding Gauntlets')[0], true);
        const roll = applyArmedModifiers('skill-athletics', 10, character.buffs);
        expect(roll.modifier).toBe(10);
        expect(roll.labelSuffix).toMatch(/DC 26|CD 26/);
    });

    it('non investiti o nello zaino: niente; nessuna riga nel pannello situazionale', () => {
        expect(ticks(sheet('Scalding Gauntlets', { worn: true }), 'Scalding Gauntlets')).toEqual([]);
        expect(ticks(sheet('Scalding Gauntlets', { containerId: 'zaino' }), 'Scalding Gauntlets')).toEqual([]);
        expect(collectSituationalEffects(sheet('Scalding Gauntlets', { invested: true, worn: true })).groups).toEqual([]);
    });
});

/* Cricchetto: le armi con una regola `Note` che la scheda non mostra ancora. I testi di Foundry sono chiavi di lingua senza testo nei
 * dati: vanno scritti a mano dalla descrizione dell'arma (lotto di testi). Un'arma nuova con una nota, o una a cui si scrive il testo
 * senza toglierla di qui, rende rosso il test. */
/** Le bombe con le quattro (o tre, o due) versioni, scritte una volta sola */
const versions = (name: string, ...ranks: string[]) => ranks.map(rank => (rank ? `${name} (${rank})` : name));
const FOUR = ['Greater', 'Lesser', 'Major', 'Moderate'];
const PENDING: string[] = [
    'Black Scorpion Stingmace', 'Bloodletting Kukri', 'Boastful Hunter', 'Cane of the Maelstrom', 'Dazzling Shortbow', 'Erraticannon', 'Fearcutter',
    'Flaying Knife', 'Gluttonous Spear', 'Golden Blade of Mzali', 'Holy Water', "Hyldarf's Fang", 'Jistkan Colossus Crusher', 'Kithrender', 'Little Love',
    'Serpent Dagger', 'Shard of Self-Destruction', 'Unholy Water',
    ...versions('Blasting Stone', ...FOUR), ...versions('Bottled Lightning', ...FOUR), ...versions('Boulder Seed', '', 'Greater'),
    ...versions('Carver-cutter', '', 'Greater', 'Major', 'True'), ...versions('Crystal Shards', 'Greater', 'Major', 'Moderate'),
    ...versions('Drake Rifle', 'Acid', 'Cold', 'Electricity', 'Fire', 'Poison'), ...versions('Dread Ampoule', ...FOUR),
    ...versions('Dwarven Daisy', 'Lesser', 'Moderate'), ...versions('Frost Vial', ...FOUR), ...versions('Ghost Charge', ...FOUR),
    ...versions('Glue Bomb', ...FOUR), ...versions('Goo Grenade', ...FOUR), ...versions('Mud Bomb', ...FOUR), ...versions('Necrotic Bomb', ...FOUR),
    ...versions('Peshpine Grenade', ...FOUR), ...versions('Pressure Bomb', ...FOUR), ...versions('Redpitch Bomb', ...FOUR),
    ...versions('Skunk Bomb', ...FOUR), ...versions('Spider Gun', '', 'Greater', 'Major'), ...versions('Sulfur Bomb', ...FOUR),
    ...versions('Tallow Bomb', ...FOUR), ...versions('Vexing Vapor', ...FOUR), ...versions('Water Bomb', ...FOUR),
].sort();

describe('note delle armi in attesa di un testo', () => {
    it('l’elenco è esatto', () => {
        const missing = getWeapons()
            .filter(w => (w.rules ?? []).some(r => (r as { key?: string }).key === 'Note') && !hasShownWeaponNote(w))
            .map(w => w.name)
            .sort();
        expect(missing).toEqual(PENDING);
        expect(PENDING.length).toBe(105);
    });
});
