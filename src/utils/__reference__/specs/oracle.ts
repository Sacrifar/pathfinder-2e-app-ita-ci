/**
 * PG di riferimento: Oracolo (Oracle), umano, Car chiave, mistero delle Fiamme (predefinito, dichiarato), armatura leggera (Leather) e bastone.
 *
 * Fonte dei passi di rango, dei PF, degli slot e del repertorio: Player Core 2, cap. 3 "Oracle" (tabella ORACLE ADVANCEMENT, privilegi,
 * "Spell Repertoire", "Flames", tabella ORACLE SPELLS PER DAY a pag. 131, che nel `.txt` manca perché è un'immagine: letta dal PDF
 * `01_PF2R - Player Core 2.pdf` pagina 132 con pypdf), `01_PF2R - Player Core 2.txt` righe ~8030-8460.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather riga ~21004, Staff ~21330).
 *
 * Scelte di progetto:
 * - Mistero: Fiamme (Flames; abilità Acrobazia; Doni: trucchetto ignition, 1° breathe fire, 2° blazing bolt, 3° fireball: solo fino al 3° rango).
 *   Non cambia nessun numero di slot, ma decide quali ranghi hanno un Dono e il trucchetto in più.
 * - Slot: la tabella stampata dà 3 slot di 1° rango a livello 1 (come lo Stregone); il testo del privilegio dice "up to two 1st-rank spells":
 *   incoerenza del manuale, vince la tabella (il motore ha 3).
 * - Repertorio: "Each time you get a spell slot ... you add a spell to your spell repertoire of the same rank": un incantesimo per slot,
 *   con o senza Dono di mistero in quel rango. A livello 1: due di 1° rango a scelta + il dono di 1° = 3; cinque trucchetti a scelta + il trucchetto
 *   del mistero = 6. "Oracular Clarity": due incantesimi di 10° rango nel repertorio e uno slot di 10°.
 * - Punti Focus: "You learn a revelation spell at 1st level and start with a focus pool of 1 Focus Point" e senza talenti non cresce.
 * - Armatura: Leather (leggera, Forza +0): nessuna penalità con For +0.
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-4).
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Leather: Player Core riga ~21004 (leggera, +1, tetto +4, penalità -1, Forza +0)
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 B)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'oracle',
    className: 'Oracle',
    source: 'Player Core 2, Oracle (ORACLE ADVANCEMENT, ORACLE SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'cha',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Oracle: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['cha', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'cha', // "an attribute boost to Charisma"
        free: ['cha', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['cha', 'dex', 'con', 'wis'], 10: ['cha', 'dex', 'con', 'wis'], 15: ['cha', 'dex', 'con', 'wis'], 20: ['cha', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [11, 'E']], // Initial: trained; Oracular Senses (11th)
        fortitude: [[1, 'T'], [9, 'E']], // Initial: trained; Magical Fortitude (9th)
        reflex: [[1, 'T'], [13, 'E']], // Initial: trained; Premonition's Reflexes (13th)
        will: [[1, 'E'], [7, 'M'], [17, 'L']], // Initial: expert; Mysterious Resolve (7th, master); Greater Mysterious Resolve (17th, legendary)
        classDC: [[1, 'T']], // "Trained in oracle class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: addestrato in armatura leggera e senza armatura; Light Armor Expertise (13th): entrambe a esperto
            unarmored: [[1, 'T'], [13, 'E']],
            light: [[1, 'T'], [13, 'E']],
            medium: [], heavy: [],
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
    spellAbility: 'cha', // "Since your key attribute is Charisma, your spell attack modifiers and spell DCs use your Charisma modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per l'Oracolo (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Religion", "one or more skills determined by your mystery" (Flames: Acrobatics), "3 plus your Intelligence modifier" (Int +0: tre)
        trained: ['Religion', 'Acrobatics', 'Diplomacy', 'Medicine', 'Society'],
        manualTraining: ['Diplomacy', 'Medicine', 'Society'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Religion', 5: 'Diplomacy', 7: 'Religion', 9: 'Acrobatics', 11: 'Medicine', 13: 'Society', 15: 'Religion', 17: 'Diplomacy', 19: 'Acrobatics' },
    },
    // Il mistero si salva in `classSpecializationId` (mystery_flames)
    classChoices: { classSpecializationId: 'mystery_flames' },
    // Leather con rune di potenza (+1/+2/+3) e resilienti (0/1/2); bastone con rune per livello (come lo Stregone)
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...staff, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...staff, potency: 1, striking: 1 } },
        10: { armor: { ...leather, potency: 2, resilient: 1 }, weapon: { ...staff, potency: 2, striking: 1 } },
        20: { armor: { ...leather, potency: 3, resilient: 2 }, weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Oracle Spells per Day" (Player Core 2, pag. 131), copiata riga per riga. Il 10° rango è lo slot unico di Oracular Clarity (19°).
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [3], 2: [4], 3: [4, 3], 4: [4, 4], 5: [4, 4, 3], 6: [4, 4, 4], 7: [4, 4, 4, 3], 8: [4, 4, 4, 4],
            9: [4, 4, 4, 4, 3], 10: [4, 4, 4, 4, 4], 11: [4, 4, 4, 4, 4, 3], 12: [4, 4, 4, 4, 4, 4],
            13: [4, 4, 4, 4, 4, 4, 3], 14: [4, 4, 4, 4, 4, 4, 4], 15: [4, 4, 4, 4, 4, 4, 4, 3], 16: [4, 4, 4, 4, 4, 4, 4, 4],
            17: [4, 4, 4, 4, 4, 4, 4, 4, 3], 18: [4, 4, 4, 4, 4, 4, 4, 4, 4], 19: [4, 4, 4, 4, 4, 4, 4, 4, 4, 1], 20: [4, 4, 4, 4, 4, 4, 4, 4, 4, 1],
        },
        // Un incantesimo di repertorio per slot (con o senza Dono di mistero); Oracular Clarity: "Add two common 10th-rank divine spells to your repertoire";
        // il trucchetto del mistero si somma ai cinque trucchetti a scelta
        repertoire: { tenthRank: 2, extraCantrips: 1 },
    },
    focusPool: 1, // "You learn a revelation spell at 1st level and start with a focus pool of 1 Focus Point"
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Car+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Car: mezzo aumento); L20 +5/+5/+4/+4.
    // Armatura: Leather +1, tetto Des +4; competenza leggera T fino al 12, E dal 13.
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2) + 0, // Des +2, Leather +1, addestrato, nessuna runa
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // Car +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato, nessuna potenza
            damage: '1d4', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 1 + (5 + 2) + 1, // Des +3, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 2), // ancora addestrato (esperto dal 9)
            reflex: 3 + (5 + 2), // esperto dal 13
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // colpitrice, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 1 + (10 + 2) + 2, // Des +4 (tetto +4), leggera ancora addestrata (esperta dal 13), potenza +2
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto dal 9, resiliente +1
            reflex: 4 + (10 + 2) + 1, // addestrato (esperto dal 13)
            will: 3 + (10 + 6) + 1, // maestro dal 7
            perception: 3 + (10 + 2), // esperto dall'11
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi semplici esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 4 + 1 + (20 + 4) + 3, // Des +5 ma tetto +4; Light Armor Expertise: esperto dal 13; potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 4) + 2, // resiliente +2
            reflex: 5 + (20 + 4) + 2, // esperto dal 13
            will: 4 + (20 + 8) + 2, // leggendario dal 17
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot, trucchetti, repertorio e focus: tabella del manuale; repertorio = slot; trucchetti 5 + 1 del mistero; 10° rango: due incantesimi
    spellAnchors: {
        1: { cantrips: 5 + 1, slots: { 1: 3 }, repertoire: { 1: 2 + 1 }, focus: 1 },
        5: { cantrips: 5 + 1, slots: { 1: 4, 2: 4, 3: 3 }, repertoire: { 1: 4, 2: 4, 3: 3 }, focus: 1 },
        10: { cantrips: 5 + 1, slots: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }, repertoire: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }, focus: 1 },
        20: {
            cantrips: 5 + 1,
            slots: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 1 },
            repertoire: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 2 },
            focus: 1,
        },
    },
    // Abilità: Leather con For +0 (Forza richiesta +0): nessuna penalità. Il mistero delle Fiamme addestra Acrobazia.
    skillAnchors: {
        1: { religion: 1 + (1 + 2), acrobatics: 2 + (1 + 2), diplomacy: 3 + (1 + 2), medicine: 1 + (1 + 2), society: 0 + (1 + 2), athletics: 0, arcana: 0 },
        5: { religion: 2 + (5 + 4), acrobatics: 3 + (5 + 2), diplomacy: 4 + (5 + 4), medicine: 2 + (5 + 2), society: 0 + (5 + 2), athletics: 0 },
        10: { religion: 3 + (10 + 6), acrobatics: 4 + (10 + 4), diplomacy: 4 + (10 + 4), medicine: 3 + (10 + 2), society: 0 + (10 + 2), athletics: 0 },
        20: { religion: 4 + (20 + 8), acrobatics: 5 + (20 + 6), diplomacy: 5 + (20 + 6), medicine: 4 + (20 + 4), society: 0 + (20 + 4), athletics: 0 },
    },
};

export default spec;
