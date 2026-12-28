/**
 * PG di riferimento: Mago (Wizard), umano, Int chiave, scuola di Magia di Battaglia (curriculum), senza armatura, bastone.
 *
 * Fonte dei passi di rango, dei PF e degli slot: Player Core, cap. 3 "Wizard" (tabella WIZARD ADVANCEMENT, privilegi,
 * "Arcane School", tabella WIZARD SPELLS PER DAY), `PF 2e - Player Core.txt` righe ~14905-15360.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 * Arma: Staff (arma semplice, Player Core cap. 6 "Weapons"). Il PG-tipo non porta armatura (niente CA oltre a Des + competenza),
 * né background, né talenti che cambino i numeri (limite dichiarato nel report f5-L5-1b).
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'wizard',
    className: 'Wizard',
    source: 'Player Core, Wizard (WIZARD ADVANCEMENT, WIZARD SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 6, // Wizard: "6 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "an attribute boost to Intelligence"
        free: ['int', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [11, 'E']], // Initial: trained; Perception Expertise (11th)
        fortitude: [[1, 'T'], [9, 'E']], // Initial: trained; Magical Fortitude (9th)
        reflex: [[1, 'T'], [5, 'E']], // Initial: trained; Reflex Expertise (5th)
        will: [[1, 'E'], [17, 'M']], // Initial: expert; Prodigious Will (17th)
        classDC: [[1, 'T']], // "Trained in wizard class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: non addestrato in tutte le armature, addestrato senza armatura; Defensive Robes (13th)
            unarmored: [[1, 'T'], [13, 'E']],
            light: [], medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici e attacchi senz'armi addestrato; Weapon Expertise (11th); nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Spellcaster (7th), Master Spellcaster (15th), Legendary Spellcaster (19th)
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'int', // "Since your key attribute is Intelligence, your spell attack modifier and spell DC use your Intelligence modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per il Mago (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Arcana" + "a number of additional skills equal to 2 plus your Intelligence modifier" (Int +3 al livello 1: cinque)
        trained: ['Arcana', 'Crafting', 'Society', 'Occultism', 'Medicine', 'Stealth'],
        manualTraining: ['Crafting', 'Society', 'Occultism', 'Medicine', 'Stealth'],
        // Gli aumenti di Int del 5° e del 15° livello (+3→+4, +4→+5) danno un'abilità addestrata ciascuno; quelli del 10° e del 20° sono mezzi aumenti
        intBonus: { 5: ['Nature'], 15: ['Religion'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Arcana', 5: 'Society', 7: 'Arcana', 9: 'Occultism', 11: 'Crafting', 13: 'Society', 15: 'Arcana', 17: 'Medicine', 19: 'Stealth' },
    },
    // La scuola si salva in `classSpecializationId` (id Foundry di "School of Battle Magic"): dà curriculum (slot e trucchetto extra)
    classChoices: { classSpecializationId: 'E4GZDMn4DYk6qSEV' },
    // Nessuna armatura; Staff con rune per livello (stesso schema del Guerriero: potenza +1/+2/+3, colpitrice normale/maggiore)
    gear: {
        1: { weapon: { ...staff, potency: 0, striking: 0 } },
        5: { weapon: { ...staff, potency: 1, striking: 1 } },
        10: { weapon: { ...staff, potency: 2, striking: 1 } },
        20: { weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Wizard Spells per Day" (Player Core, pag. 195), copiata riga per riga. Il 10° rango è lo slot unico di Archwizard's Spellcraft (19th).
    // Arcane School: "one extra curriculum cantrip and one extra curriculum spell of each rank you can cast" = un trucchetto e uno slot in più per rango (1°-9°).
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [2], 2: [3], 3: [3, 2], 4: [3, 3], 5: [3, 3, 2], 6: [3, 3, 3], 7: [3, 3, 3, 2], 8: [3, 3, 3, 3],
            9: [3, 3, 3, 3, 2], 10: [3, 3, 3, 3, 3], 11: [3, 3, 3, 3, 3, 2], 12: [3, 3, 3, 3, 3, 3],
            13: [3, 3, 3, 3, 3, 3, 2], 14: [3, 3, 3, 3, 3, 3, 3], 15: [3, 3, 3, 3, 3, 3, 3, 2], 16: [3, 3, 3, 3, 3, 3, 3, 3],
            17: [3, 3, 3, 3, 3, 3, 3, 3, 2], 18: [3, 3, 3, 3, 3, 3, 3, 3, 3], 19: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1], 20: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
        },
        curriculum: { slotsPerRank: 1, cantrips: 1 },
    },
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Int: mezzo aumento); L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 2 + 0 + (1 + 2), // Des +2, senza armatura (addestrato), nessuna runa
            hp: 8 + (6 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // Int +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato, nessuna potenza
            damage: '1d4', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 0 + (5 + 2),
            hp: 8 + (6 + 2) * 5,
            fortitude: 2 + (5 + 2),
            reflex: 3 + (5 + 4), // esperto dal 5
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // striking, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 0 + (10 + 2), // senza armatura ancora addestrato (esperto dal 13)
            hp: 8 + (6 + 3) * 10,
            fortitude: 3 + (10 + 4), // esperto dal 9
            reflex: 4 + (10 + 4),
            will: 3 + (10 + 4),
            perception: 3 + (10 + 2), // esperto dall'11
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 5 + 0 + (20 + 4), // Defensive Robes: esperto senza armatura dal 13
            hp: 8 + (6 + 4) * 20,
            fortitude: 4 + (20 + 4),
            reflex: 5 + (20 + 4),
            will: 4 + (20 + 6), // maestro dal 17
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot e trucchetti: tabella del manuale + uno slot di curriculum per rango (1°-9°); trucchetti 5 + 1.
    spellAnchors: {
        1: { cantrips: 6, slots: { 1: 2 + 1 } },
        5: { cantrips: 6, slots: { 1: 3 + 1, 2: 3 + 1, 3: 2 + 1 } },
        10: { cantrips: 6, slots: { 1: 3 + 1, 2: 3 + 1, 3: 3 + 1, 4: 3 + 1, 5: 3 + 1 } },
        20: { cantrips: 6, slots: { 1: 3 + 1, 2: 3 + 1, 3: 3 + 1, 4: 3 + 1, 5: 3 + 1, 6: 3 + 1, 7: 3 + 1, 8: 3 + 1, 9: 3 + 1, 10: 1 } },
    },
    skillAnchors: {
        // Nessuna armatura: nessuna penalità. Abilità non elencate = non addestrate (Des/For/Sag/Car puri).
        1: { arcana: 3 + (1 + 2), crafting: 3 + (1 + 2), society: 3 + (1 + 2), occultism: 3 + (1 + 2), medicine: 1 + (1 + 2), stealth: 2 + (1 + 2), nature: 1, acrobatics: 2, athletics: 0 },
        5: { arcana: 4 + (5 + 4), society: 4 + (5 + 4), crafting: 4 + (5 + 2), occultism: 4 + (5 + 2), medicine: 2 + (5 + 2), stealth: 3 + (5 + 2), nature: 2 + (5 + 2), acrobatics: 3 },
        10: { arcana: 4 + (10 + 6), society: 4 + (10 + 4), occultism: 4 + (10 + 4), crafting: 4 + (10 + 2), medicine: 3 + (10 + 2), stealth: 4 + (10 + 2), nature: 3 + (10 + 2), religion: 3, acrobatics: 4 },
        20: { arcana: 5 + (20 + 8), society: 5 + (20 + 6), occultism: 5 + (20 + 4), crafting: 5 + (20 + 4), medicine: 4 + (20 + 4), stealth: 5 + (20 + 4), nature: 4 + (20 + 2), religion: 4 + (20 + 2), acrobatics: 5 },
    },
};

export default spec;
