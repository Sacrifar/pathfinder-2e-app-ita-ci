/**
 * Frequenze degli incantesimi degli oggetti che non sono «una al giorno» (fix-oggetti-incantesimi): ogni ora, ogni 10 minuti,
 * due al giorno. Attese scritte a mano dalla description di ogni oggetto (Vischio: GM Core; Berretto: Treasure Vault).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { migrateCharacter } from '../types/character';
import { getGear, getSpellById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { countSpentWeeklyItemUses, getItemGrantedSpellEntries, resetItemGrantedSpellsOnRest, restoreItemGrantedSpell, spendItemGrantedSpell } from './itemGrantedSpellList';

const wearing = (name: string): Character => {
    const found = getGear().find(i => i.name === name)!;
    const item = { id: found.id, instanceId: 'i-item', name, bulk: 0, quantity: 1, invested: true } as EquippedItem;
    return recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment: [item] } as Character));
};
const entry = (c: Character, spell: string) => getItemGrantedSpellEntries(c).find(e => getSpellById(e.spellId)?.name === spell)!;
/** [frequenza, usi rimasti, massimo] */
const uses = (c: Character, spell: string) => [entry(c, spell).frequency, entry(c, spell).castsLeft, entry(c, spell).maxCasts];
const cast = (c: Character, spell: string) => spendItemGrantedSpell(c, entry(c, spell).castItemKey!, entry(c, spell).spellId);
const restore = (c: Character, spell: string) => restoreItemGrantedSpell(c, entry(c, spell).castItemKey!, entry(c, spell).spellId);

describe('frequenze degli oggetti', () => {
    it("Berretto del Trovatore: Ipnotizzare una volta all'ora (torna a mano), Spruzzo Prismatico una volta al giorno", () => {
        const cap = wearing("Troubadour's Cap");
        expect(uses(cap, 'Hypnotize')).toEqual(['hour', 1, 1]);
        expect(uses(cap, 'Prismatic Spray')).toEqual(['daily', 1, 1]);
        const spent = cast(cast(cap, 'Hypnotize'), 'Prismatic Spray');
        expect(uses(spent, 'Hypnotize')).toEqual(['hour', 0, 1]);
        const back = restore(spent, 'Hypnotize');
        expect(uses(back, 'Hypnotize')).toEqual(['hour', 1, 1]);
        // l'incantesimo giornaliero non torna a mano
        expect(uses(restore(back, 'Prismatic Spray'), 'Prismatic Spray')).toEqual(['daily', 0, 1]);
    });

    it.each(['Primeval Mistletoe', 'Primeval Mistletoe (Greater)'])('%s: Arma Runica o Corpo Runico, un solo uso ogni 10 minuti', name => {
        const sprig = wearing(name);
        expect(uses(sprig, 'Runic Weapon')).toEqual(['10min', 1, 1]);
        const spent = cast(sprig, 'Runic Weapon');
        expect(uses(spent, 'Runic Body')).toEqual(['10min', 0, 1]);
        expect(uses(spent, 'One with Plants')).toEqual(['daily', 1, 1]);
        expect(uses(restore(spent, 'Runic Body'), 'Runic Weapon')).toEqual(['10min', 1, 1]);
    });

    it('Amuleto del Passaggio: Oscurità due volte al giorno, e il conto resta salvato', () => {
        const charm = wearing('Passage Charm');
        expect(uses(charm, 'Darkness')).toEqual(['daily', 2, 2]);
        const once = cast(charm, 'Darkness');
        expect(uses(once, 'Darkness')).toEqual(['daily', 1, 2]);
        const twice = cast(once, 'Darkness');
        expect(uses(cast(twice, 'Darkness'), 'Darkness')).toEqual(['daily', 0, 2]);
        expect(uses(migrateCharacter(JSON.parse(JSON.stringify(twice))), 'Darkness')).toEqual(['daily', 0, 2]);
        expect(uses(resetItemGrantedSpellsOnRest(twice), 'Darkness')).toEqual(['daily', 2, 2]);
        expect(uses(twice, 'Wall of Stone')).toEqual(['daily', 1, 1]);
    });

    it("Anello del Messaggero (Superiore): Inviare una volta all'ora, come il Berretto", () => {
        expect(uses(wearing("Messenger's Ring (Greater)"), 'Sending')).toEqual(['hour', 1, 1]);
    });

    it('Vischio Primevo (Superiore): «Cultivate» dà Campo di Vita di rango 6, una volta al giorno', () => {
        const sprig = wearing('Primeval Mistletoe (Greater)');
        expect(uses(sprig, 'Field of Life')).toEqual(['daily', 1, 1]);
        expect(entry(sprig, 'Field of Life').rank).toBe(6);
        expect(sprig.spellcasting?.knownSpells).not.toContain(entry(sprig, 'Field of Life').spellId);
    });

    it.each([
        ['Cloak of Elvenkind', 2],
        ['Cloak of Elvenkind (Greater)', 4],
        ['Cloak of Illusions', 2],
        ['Cloak of Illusions (Greater)', 4],
    ])('%s: Invisibilità di rango %i una volta al giorno, che non entra fra gli incantesimi conosciuti', (name, rank) => {
        const cloak = wearing(name);
        expect(uses(cloak, 'Invisibility')).toEqual(['daily', 1, 1]);
        expect(entry(cloak, 'Invisibility').rank).toBe(rank);
        expect(cloak.spellcasting?.knownSpells).not.toContain(entry(cloak, 'Invisibility').spellId);
    });

    it('Mantello Elfico con gli Stivali Elfici investiti: Invisibilità due volte al giorno', () => {
        const cloak = wearing('Cloak of Elvenkind');
        const boots = getGear().find(i => i.name === 'Boots of Elvenkind (Greater)')!;
        const withBoots = (invested: boolean): Character => ({ ...cloak, equipment: [...cloak.equipment, { id: boots.id, instanceId: 'i-boots', name: boots.name, bulk: 0, quantity: 1, invested } as EquippedItem] });
        expect(uses(withBoots(true), 'Invisibility')).toEqual(['daily', 2, 2]);
        expect(uses(cast(withBoots(true), 'Invisibility'), 'Invisibility')).toEqual(['daily', 1, 2]);
        // non investiti non contano
        expect(uses(withBoots(false), 'Invisibility')).toEqual(['daily', 1, 1]);
        // il Mantello delle Illusioni non ha la clausola
        const other = wearing('Cloak of Illusions');
        expect(uses({ ...other, equipment: [...other.equipment, ...withBoots(true).equipment.slice(1)] }, 'Invisibility')).toEqual(['daily', 1, 1]);
    });
});

// fix-investiti-2: i periodi che la scheda prima non aveva (erano «a volontà» con il limite nella nota)
describe('frequenze brevi, una volta sola e riserva di ranghi', () => {
    it.each([
        ['Blast Foot (Greater)', 'Jump', 'minute'], // «once per minute»
        ['Aluum Charm', 'Dominate', 'round'], // «once per round»
        ['Phylactery of Faithfulness (Greater)', 'Augury', '30min'], // «once every 30 minutes»
    ])('%s: %s con il periodo %s, speso e ridato a mano («Disponibile di nuovo») o dal riposo', (name, spell, period) => {
        const worn = wearing(name);
        expect(uses(worn, spell)).toEqual([period, 1, 1]);
        const spent = cast(worn, spell);
        expect(uses(spent, spell)).toEqual([period, 0, 1]);
        expect(uses(restore(spent, spell), spell)).toEqual([period, 1, 1]);
        expect(uses(resetItemGrantedSpellsOnRest(spent), spell)).toEqual([period, 1, 1]);
    });

    it.each([
        ['Ring Of Recalcitrant Wishes', 'Wish'],
        ['Whisper of the First Lie', 'Fabricated Truth'],
    ])('%s: %s una volta sola, che il riposo (anche dopo una settimana) non ridà; resta salvato e si ridà solo a mano', (name, spell) => {
        const worn = wearing(name);
        expect(uses(worn, spell)).toEqual(['once', 1, 1]);
        const spent = cast(worn, spell);
        expect(uses(spent, spell)).toEqual(['once', 0, 1]);
        expect(uses(resetItemGrantedSpellsOnRest(spent), spell)).toEqual(['once', 0, 1]);
        expect(uses(resetItemGrantedSpellsOnRest(spent, true), spell)).toEqual(['once', 0, 1]);
        expect(uses(migrateCharacter(JSON.parse(JSON.stringify(spent))), spell)).toEqual(['once', 0, 1]);
        // non è un uso settimanale: la finestra del riposo non lo conta fra quelli che «una settimana» ridà
        expect(countSpentWeeklyItemUses(spent.equipment)).toBe(0);
        // un clic sbagliato non brucia il desiderio
        expect(uses(restore(spent, spell), spell)).toEqual(['once', 1, 1]);
        // l'oggetto non si consuma: resta nell'inventario
        expect(spent.equipment.map(i => i.name)).toEqual([name]);
    });

    it('Anello della Deviazione degli Incantesimi: 9 ranghi al giorno, spesi col rango dell\'incantesimo deviato; oltre il limite fallisce e non conta', () => {
        const ring = wearing('Ring of Spell Turning');
        const turning = entry(ring, 'Spell Turning');
        expect([turning.frequency, turning.castsLeft, turning.maxCasts, turning.rankPool]).toEqual(['daily', 9, 9, true]);
        const spend = (c: Character, ranks: number) => spendItemGrantedSpell(c, turning.castItemKey!, turning.spellId, undefined, ranks);
        const after4 = spend(ring, 4);
        expect(uses(after4, 'Spell Turning')).toEqual(['daily', 5, 9]);
        // un incantesimo di rango 6 con 5 ranghi rimasti: il tentativo fallisce e non conta
        expect(spend(after4, 6)).toBe(after4);
        const after9 = spend(after4, 5);
        expect(uses(after9, 'Spell Turning')).toEqual(['daily', 0, 9]);
        expect(spend(after9, 1)).toBe(after9);
        expect(uses(migrateCharacter(JSON.parse(JSON.stringify(after9))), 'Spell Turning')).toEqual(['daily', 0, 9]);
        expect(uses(resetItemGrantedSpellsOnRest(after9), 'Spell Turning')).toEqual(['daily', 9, 9]);
        // senza rango il lancio spende un rango solo (mai zero, mai di più)
        expect(uses(cast(ring, 'Spell Turning'), 'Spell Turning')).toEqual(['daily', 8, 9]);
    });
});

describe('effetti costanti degli oggetti investiti (fix-investiti-2)', () => {
    /** Per id: l'armatura (Guscio Dimenticato) non sta fra l'equipaggiamento di getGear */
    const wearingId = (id: string, name: string, invested = true, className = 'Wizard'): Character => {
        const item = { id, instanceId: 'i-item', name, bulk: 0, quantity: 1, invested } as EquippedItem;
        return recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 20, equipment: [item] } as Character));
    };
    const sense = (c: Character, type: string) => c.senseDetails?.find(d => d.type === type);

    it.each([
        ['KFfM3Y8SbhdxpbQI', 'Robe of Eyes', 'see-invisibility'],
        ['BSIdE57Zuvv5iX93', 'Perfected Robes', 'truesight'],
    ])('%s %s: il senso costante sta fra i sensi, con la fonte; senza investitura no', (id, name, type) => {
        const worn = wearingId(id, name);
        expect(sense(worn, type)).toEqual({ type, source: name });
        expect(worn.senses).toContain(type);
        expect(sense(wearingId(id, name, false), type)).toBeUndefined();
    });

    it.each([
        ['7MTjAlCVVLsNFo7w', 'Third Eye', 'Detect Magic'],
        ['QZliTmapMRrEJ6q8', 'Elemental Wayfinder (Water)', 'Water Breathing'],
        ['zPSImy0ENQjnRJNs', 'Forgotten Shell', 'Veil of Privacy'],
        ['nYrOmi22AN0XDtCO', 'Soulfeeding Mask', 'See the Unseen'],
        ['nYrOmi22AN0XDtCO', 'Soulfeeding Mask', 'Truesight'],
    ])('%s %s: riga «Costante» di %s, senza usi da spendere', (id, name, spell) => {
        const worn = wearingId(id, name);
        expect(uses(worn, spell)).toEqual(['constant', 999, 999]);
        // anche per chi non lancia incantesimi
        expect(uses(wearingId(id, name, true, 'Fighter'), spell)).toEqual(['constant', 999, 999]);
        expect(getItemGrantedSpellEntries(wearingId(id, name, false)).some(e => getSpellById(e.spellId)?.name === spell)).toBe(false);
    });

    it('Stivali Elfici superiori: Tracce Nascoste costante solo con un Mantello Elfico investito («If you\'re wearing a cloak of elvenkind»)', () => {
        const boots = { id: '8NgA4PFFXZPZ9SSg', instanceId: 'i-boots', name: 'Boots of Elvenkind (Greater)', bulk: 0, quantity: 1, invested: true } as EquippedItem;
        const cloak = (invested: boolean) => ({ id: 'MNBnZn0b80Q7yHJM', instanceId: 'i-cloak', name: 'Cloak of Elvenkind', bulk: 0, quantity: 1, invested } as EquippedItem);
        const withGear = (equipment: EquippedItem[]) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, equipment } as Character);
        const tracks = (c: Character) => getItemGrantedSpellEntries(c).find(e => getSpellById(e.spellId)?.name === 'Vanishing Tracks');
        expect(tracks(withGear([boots]))).toBeUndefined();
        expect(tracks(withGear([boots, cloak(false)]))).toBeUndefined();
        expect([tracks(withGear([boots, cloak(true)]))?.frequency, tracks(withGear([boots, cloak(true)]))?.maxCasts]).toEqual(['constant', 999]);
    });

    it('Terzo Occhio: Visione del Vero resta una volta al giorno accanto alla riga costante', () => {
        expect(uses(wearingId('7MTjAlCVVLsNFo7w', 'Third Eye'), 'Truesight')).toEqual(['daily', 1, 1]);
    });
});
