/**
 * PG di riferimento: Strega (Witch), umana, Int chiave, patrono Spinner of Threads (tradizione occulta, abilità Occultismo),
 * senza armatura, Bastone.
 *
 * Fonte dei passi di rango, dei PF e degli slot: Player Core, cap. 3 "Witch" (tabella WITCH ADVANCEMENT, "Witch Spellcasting",
 * tabella WITCH SPELLS PER DAY), `PF 2e - Player Core.txt` righe ~13868-14100; patrono: righe ~14367-14380 ("Spell List occult; Patron Skill Occultism").
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 *
 * Iniziali: Percezione, Tempra, Riflessi addestrati, Volontà esperta, armature non addestrate e senza armatura addestrato,
 * armi semplici e senz'armi addestrate, attacco/CD degli incantesimi e CD di classe addestrati; PF 6 + Cos.
 * Privilegi: Magical Fortitude (5°: Tempra esperta), Expert Spellcaster (7°), Reflex Expertise (9°), Perception Expertise e
 * Weapon Expertise (11°), Defensive Robes (13°: senza armatura esperto), Weapon Specialization (13°), Master Spellcaster (15°),
 * Will of the Pupil (17°: Volontà maestra), Legendary Spellcaster (19°), Patron's Gift (19°: slot di 10° rango).
 *
 * Il patrono non cambia numeri tranne l'abilità addestrata (Occultismo). Il motore lo legge da `classSpecializationId`
 * (id = slug del patrono, `getWitchPatronOf`). Famiglio, hex e lezioni fuori portata (analisi-fase5 §3).
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-3).
 */
import type { ReferenceSpec } from '../referenceSpec';
import type { Character } from '../../../types';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Staff: Player Core, tabella "Simple Melee Weapons" (riga ~21330): 1d4 B, gruppo Club
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'witch',
    className: 'Witch',
    source: 'Player Core, Witch (WITCH ADVANCEMENT, WITCH SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 6, // Witch: "6 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "an attribute boost to Intelligence"
        free: ['int', 'con', 'dex', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'con', 'dex', 'wis'], 10: ['int', 'con', 'dex', 'wis'], 15: ['int', 'con', 'dex', 'wis'], 20: ['int', 'con', 'dex', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [11, 'E']], // Initial: trained; Perception Expertise (11th)
        fortitude: [[1, 'T'], [5, 'E']], // Initial: trained; Magical Fortitude (5th)
        reflex: [[1, 'T'], [9, 'E']], // Initial: trained; Reflex Expertise (9th)
        will: [[1, 'E'], [17, 'M']], // Initial: expert; Will of the Pupil (17th)
        classDC: [[1, 'T']], // "Trained in witch class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: armature non addestrate, addestrato senza armatura; Defensive Robes (13th)
            unarmored: [[1, 'T'], [13, 'E']],
            light: [], medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici e senz'armi addestrate; Weapon Expertise (11th); nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: trained; Expert Spellcaster (7th), Master Spellcaster (15th), Legendary Spellcaster (19th)
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'int', // "Since your key attribute is Intelligence, your spell attack modifier and spell DC use your Intelligence modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per la Strega
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // Abilità del patrono (Occultismo) + "3 plus your Intelligence modifier" (Int +3 al livello 1: sei)
        trained: ['Occultism', 'Arcana', 'Crafting', 'Medicine', 'Society', 'Stealth', 'Diplomacy'],
        manualTraining: ['Arcana', 'Crafting', 'Medicine', 'Society', 'Stealth', 'Diplomacy'],
        // Gli aumenti di Int del 5° e del 15° livello (+3→+4, +4→+5) danno un'abilità addestrata ciascuno; quelli del 10° e del 20° sono mezzi aumenti
        intBonus: { 5: ['Nature'], 15: ['Religion'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Occultism', 5: 'Arcana', 7: 'Occultism', 9: 'Crafting', 11: 'Arcana', 13: 'Medicine', 15: 'Occultism', 17: 'Society', 19: 'Stealth' },
    },
    // Il patrono si salva in `classSpecializationId` (id = slug del patrono)
    classChoices: { classSpecializationId: 'spinner-of-threads' },
    // Nessuna armatura; Bastone con rune per livello
    gear: {
        1: { weapon: { ...staff, potency: 0, striking: 0 } },
        5: { weapon: { ...staff, potency: 1, striking: 1 } },
        10: { weapon: { ...staff, potency: 2, striking: 1 } },
        20: { weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Witch Spells per Day" (Player Core, riga ~14030), copiata riga per riga. Il 10° rango è lo slot unico di Patron's Gift (19th).
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [2], 2: [3], 3: [3, 2], 4: [3, 3], 5: [3, 3, 2], 6: [3, 3, 3], 7: [3, 3, 3, 2], 8: [3, 3, 3, 3],
            9: [3, 3, 3, 3, 2], 10: [3, 3, 3, 3, 3], 11: [3, 3, 3, 3, 3, 2], 12: [3, 3, 3, 3, 3, 3],
            13: [3, 3, 3, 3, 3, 3, 2], 14: [3, 3, 3, 3, 3, 3, 3], 15: [3, 3, 3, 3, 3, 3, 3, 2], 16: [3, 3, 3, 3, 3, 3, 3, 3],
            17: [3, 3, 3, 3, 3, 3, 3, 3, 2], 18: [3, 3, 3, 3, 3, 3, 3, 3, 3], 19: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1], 20: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
        },
    },
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: (character: Character): Character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Cos+2 Des+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Int: mezzo aumento); L20 +5/+5/+4/+4 (For e Car +0).
    anchors: {
        1: {
            ac: 10 + 1 + 0 + (1 + 2), // Des +1, senza armatura (addestrato)
            hp: 8 + (6 + 2) * 1,
            fortitude: 2 + (1 + 2), // Cos +2, addestrato (esperto dal 5)
            reflex: 1 + (1 + 2),
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // Int +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato
            damage: '1d4',
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 2 + 0 + (5 + 2),
            hp: 8 + (6 + 3) * 5,
            fortitude: 3 + (5 + 4), // esperto dal 5
            reflex: 2 + (5 + 2), // esperto dal 9
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2), // esperto dall'11
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // striking, For +0
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 3 + 0 + (10 + 2), // senza armatura ancora addestrato (esperto dal 13)
            hp: 8 + (6 + 4) * 10,
            fortitude: 4 + (10 + 4),
            reflex: 3 + (10 + 4), // esperto dal 9
            will: 3 + (10 + 4),
            perception: 3 + (10 + 2), // esperto dall'11
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 4 + 0 + (20 + 4), // Defensive Robes: esperto senza armatura dal 13
            hp: 8 + (6 + 5) * 20,
            fortitude: 5 + (20 + 4),
            reflex: 4 + (20 + 4),
            will: 4 + (20 + 6), // maestro dal 17
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2),
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot e trucchetti: tabella del manuale (nessuno slot extra di classe).
    spellAnchors: {
        1: { cantrips: 5, slots: { 1: 2 } },
        5: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 2 } },
        10: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 } },
        20: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 1 } },
    },
    skillAnchors: {
        // Nessuna armatura: nessuna penalità. Abilità non elencate = non addestrate (caratteristica pura).
        1: { occultism: 3 + (1 + 2), arcana: 3 + (1 + 2), crafting: 3 + (1 + 2), medicine: 1 + (1 + 2), society: 3 + (1 + 2), stealth: 1 + (1 + 2), diplomacy: 0 + (1 + 2), nature: 1, religion: 1, athletics: 0 },
        5: { occultism: 4 + (5 + 4), arcana: 4 + (5 + 4), crafting: 4 + (5 + 2), medicine: 2 + (5 + 2), society: 4 + (5 + 2), stealth: 2 + (5 + 2), diplomacy: 0 + (5 + 2), nature: 2 + (5 + 2), religion: 2 },
        10: { occultism: 4 + (10 + 6), arcana: 4 + (10 + 4), crafting: 4 + (10 + 4), medicine: 3 + (10 + 2), society: 4 + (10 + 2), stealth: 3 + (10 + 2), diplomacy: 0 + (10 + 2), nature: 3 + (10 + 2), religion: 3 },
        20: { occultism: 5 + (20 + 8), arcana: 5 + (20 + 6), crafting: 5 + (20 + 4), medicine: 4 + (20 + 4), society: 5 + (20 + 4), stealth: 4 + (20 + 4), diplomacy: 0 + (20 + 2), nature: 4 + (20 + 2), religion: 4 + (20 + 2) },
    },
};

export default spec;
