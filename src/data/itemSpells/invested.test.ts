/**
 * Oggetti investiti che lanciano incantesimi (fix-oggetti-investiti): le righe che il giocatore vede in Incantesimi › Innati,
 * con rango, frequenza e usi della description, solo da investiti.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { getArmor, getGear, getSpellById } from '../pf2e-loader';
import { getClassIdByName } from '../classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from '../../utils/itemGrantedSpellList';
import { getSpellGrantingItem } from '../spellGrantingItems';

const gear = (name: string) => getGear().find(i => i.name === name)!;
const wearing = (names: string[], invested = true, className = 'Wizard', level = 12) => recalculateCharacter(initializeSpellcastingForClass({
    ...createEmptyCharacter(),
    classId: getClassIdByName(className)!,
    level,
    equipment: names.map((name, i) => ({ id: gear(name).id, instanceId: `i-${i}`, name, bulk: 0, quantity: 1, invested } as EquippedItem)),
} as Character));
const rows = (character: Character) => getItemGrantedSpellEntries(character)
    .map(e => [getSpellById(e.spellId)?.name, e.rank, e.frequency, e.castsLeft]);

describe('oggetti investiti che lanciano incantesimi', () => {
    it('le righe compaiono solo da investiti', () => {
        expect(rows(wearing(['Accompaniment Cloak'], false))).toEqual([]);
        expect(rows(wearing(['Accompaniment Cloak']))).toEqual([['Phantom Crowd', 4, 'daily', 1]]);
    });

    it('la CD stampata dalla description accompagna la riga', () => {
        expect(getSpellGrantingItem(gear('Accompaniment Cloak').id)?.printedStats).toEqual({ dc: 28 });
    });

    it('pietra dell\'eone: il trucchetto risonante è a volontà, l\'incantesimo risonante una volta al giorno (nel Navimagnete Birisonante, due posti)', () => {
        // fix-investiti-2: «An invested aeon stone slotted in a wayfinder also grants its resonant power» (Wayfinder): senza Navimagnete niente righe risonanti
        expect(rows(wearing(['Aeon Stone (Crescent)', 'Aeon Stone (Clear Quartz Octagon)']))).toEqual([]);
        const slotted = wearing(['Aeon Stone (Crescent)', 'Aeon Stone (Clear Quartz Octagon)', 'Bi-Resonant Wayfinder']);
        const inWayfinder = recalculateCharacter({ ...slotted, equipment: slotted.equipment.map(i => (i.name.startsWith('Aeon Stone') ? { ...i, affixedTo: 'i-2' } : i)) });
        expect(rows(inWayfinder).filter(r => r[0] !== 'Light')).toEqual([
            ['Forbidding Ward', 0, 'unlimited', 999],
            ['Mending', 1, 'daily', 1],
        ]);
    });

    it.each([
        ['Cape of Illumination (Lesser)', 'Light', 1],
        ['Cape of Illumination (Moderate)', 'Light', 4],
        ['Cape of Illumination (Greater)', 'Light', 7],
        ['Enveloping Light', 'Light', 1],
        ['Enveloping Light (Greater)', 'Light', 4],
        ["Merchant's Guile", 'Detect Magic', 1],
        ['Wayfinder', 'Light', 1],
        ['Message Mail', 'Message', 3],
    ])('%s: il trucchetto %s sta al rango scritto (%i) anche a livello 20', (name, spell, rank) => {
        const catalog = [...getGear(), ...getArmor()].find(i => i.name === name)!;
        const character = recalculateCharacter(initializeSpellcastingForClass({
            ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20,
            equippedArmor: name === 'Message Mail' ? catalog.id : undefined,
            equipment: [{ id: catalog.id, instanceId: 'i', name, bulk: 0, quantity: 1, invested: true } as EquippedItem],
        } as Character));
        expect(rows(character).filter(r => r[0] === spell).map(r => r[1])).toEqual([rank]);
    });

    it.each([5, 20])('Ruota Solare a livello %i: Scudo di 3°, la Durezza 10 che il testo dà («10 damage instead of 5»)', level => {
        expect(rows(wearing(['Sun Wheel'], true, 'Wizard', level))).toEqual([['Shield', 3, 'unlimited', 999]]);
    });

    it('«Calmare o Santuario»: un uso solo per i due', () => {
        const character = wearing(['Bewitching Bloom (White Poppy)']);
        const entries = getItemGrantedSpellEntries(character);
        expect(rows(character)).toEqual([['Calm', 2, 'daily', 1], ['Sanctuary', 1, 'daily', 1]]);
        const after = spendItemGrantedSpell(character, entries[0].castItemKey!, entries[0].spellId);
        expect(getItemGrantedSpellEntries(after).map(e => e.castsLeft)).toEqual([0, 0]);
    });

    it('Maschera di Razmiri: Purificare Afflizione a metà del livello (almeno 2), tre volte al giorno; Esplosione Solare resta di rango 8', () => {
        expect(rows(wearing(['Razmiri Mask (Silver)'], true, 'Wizard', 12))).toEqual([['Cleanse Affliction', 6, 'daily', 3]]);
        expect(rows(wearing(['Razmiri Mask (Silver)'], true, 'Wizard', 13))).toEqual([['Cleanse Affliction', 6, 'daily', 3]]);
        expect(rows(wearing(['Razmiri Mask (Silver)'], true, 'Wizard', 3))).toEqual([['Cleanse Affliction', 2, 'daily', 3]]);
        expect(rows(wearing(['Razmiri Mask (Gold)'], true, 'Wizard', 16))).toEqual([['Cleanse Affliction', 8, 'daily', 3], ['Sunburst', 8, 'daily', 1]]);
        // il livello che risale ripristina il rango (invariante del builder)
        expect(rows(wearing(['Razmiri Mask (Gold)'], true, 'Wizard', 20))[0]).toEqual(['Cleanse Affliction', 10, 'daily', 3]);
    });

    it('scelta con un uso solo: Simbolo del Conflitto (Maggiore)', () => {
        const character = wearing(['Symbol of Conflict (Major)']);
        const entries = getItemGrantedSpellEntries(character);
        expect(rows(character).map(r => [r[0], r[1]])).toEqual([
            ['Bane', 6], ['Bless', 6], ['Divine Wrath', 6], ['Cleanse Affliction', 6], ['Summon Celestial', 6], ['Summon Fiend', 6],
        ]);
        const after = spendItemGrantedSpell(character, entries[2].castItemKey!, entries[2].spellId);
        expect(getItemGrantedSpellEntries(after).map(e => e.castsLeft)).toEqual([0, 0, 0, 0, 0, 0]);
    });

    it('«gli effetti di»: Terzo Occhio con Visione del Vero e la riga costante di Individuazione (fix-investiti-2), Anello dei Congegni Maniacali superiore con un uso condiviso', () => {
        expect(rows(wearing(['Third Eye']))).toEqual([['Truesight', 8, 'daily', 1], ['Detect Magic', 9, 'constant', 999]]);
        const character = wearing(['Ring of Maniacal Devices (Greater)']);
        expect(rows(character)).toEqual([['Howling Blizzard', 7, 'daily', 1], ['Fireball', 7, 'daily', 1]]);
        const [blizzard] = getItemGrantedSpellEntries(character);
        const after = spendItemGrantedSpell(character, blizzard.castItemKey!, blizzard.spellId);
        expect(getItemGrantedSpellEntries(after).map(e => e.castsLeft)).toEqual([0, 0]);
        // la collana di palle di fuoco è esclusa: nessuna riga
        expect(rows(wearing(['Necklace of Fireballs III']))).toEqual([]);
    });

    it('incantesimi che richiedono un privilegio da incantatore: righe chiuse a chi non lancia incantesimi', () => {
        expect(getSpellGrantingItem(gear('Faith Tattoo').id)?.needsSpellcasting).toBe(true);
        expect(getSpellGrantingItem(gear('Telekinetic Converters').id)?.needsSpellcasting).toBe(true);
        expect(getSpellGrantingItem(gear('Accompaniment Cloak').id)?.needsSpellcasting).toBeUndefined();
        // al guerriero le righe restano, chiuse dietro l'accesso (Trick Magic Item); al mago si lanciano
        const fighter = getItemGrantedSpellEntries(wearing(['Faith Tattoo'], true, 'Fighter'));
        expect(fighter.map(e => [getSpellById(e.spellId)?.name, e.access?.canCast])).toEqual([['Harm', false], ['Heal', false]]);
        expect(getItemGrantedSpellEntries(wearing(['Faith Tattoo'])).map(e => [getSpellById(e.spellId)?.name, e.access?.canCast ?? true])).toEqual([['Harm', true], ['Heal', true]]);
    });

    // fix-investiti-2: «In addition to the effects of a Wayfinder» / «the usual functions of a Wayfinder»: anche la Luce del Navimagnete
    it.each([
        'Hummingbird Wayfinder', 'Vanishing Wayfinder', 'Wayfinder of Rescue',
        'Elemental Wayfinder (Air)', 'Elemental Wayfinder (Earth)', 'Elemental Wayfinder (Fire)', 'Elemental Wayfinder (Water)',
        'Bi-Resonant Wayfinder', 'Chronicler Wayfinder', 'Fashionable Wayfinder', 'Homeward Wayfinder',
    ])('%s: ha la riga Luce del Navimagnete base, allo stesso rango e senza limite', name => {
        const [baseLight] = rows(wearing(['Wayfinder']));
        expect(baseLight[0]).toBe('Light');
        expect(rows(wearing([name]))).toContainEqual(baseLight);
        // le righe proprie restano
        expect(rows(wearing([name])).length).toBe(getSpellGrantingItem(gear(name).id)!.choices[0].extraSpellIds!.length + 1);
    });

    it('Navimagnete Splendente («instead of an activation to cast light») e Navimagnete Arcaico (bussola e trucchetto riposto) non hanno la Luce', () => {
        expect(rows(wearing(['Shining Wayfinder'])).map(r => r[0])).toEqual(['Guidance', 'Bless']);
        expect(rows(wearing(['Archaic Wayfinder']))).toEqual([]);
    });

    it('una volta all\'ora e l\'effetto di un incantesimo senza «cast»', () => {
        expect(rows(wearing(['Bravery Baldric (Fleet)', 'Cloak of Social Graces']))).toEqual([
            ['Fleet Step', 1, 'hour', 1],
            ['Heroism', 3, 'daily', 1],
        ]);
    });
});
