/**
 * PG di riferimento (L5-7a): Magus, umano, For chiave (Arcane Scrapper), Int per gli incantesimi, studio ibrido Inexorable Iron,
 * spadone + armatura media per livello.
 *
 * Fonte dei passi di rango, dei PF e degli slot: Remaster, `PF 2e - Impossible Magic.txt` cap. "Magus": INITIAL PROFICIENCIES (~296-332),
 * tabella MAGUS ADVANCEMENT (~367-410), MAGUS SPELLS PER DAY (~443-472), testo dei privilegi (~700-820). Nessun valore viene da
 * classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 * Armature e arma: Player Core, cap. 6 "Equipment" (Hide ~21009, Scale mail ~21010, Breastplate ~21013, Greatsword ~21398).
 *
 * Passi di rango (testo dei privilegi): Weapon Expertise 5th (semplici, marziali, senz'armi → esperto); Reflex Expertise 5th;
 * Weapon Specialization 7th (+2/+3/+4); Expert Spellcaster 9th; Perception Expertise 9th; Twofold Will 9th (Will → maestro);
 * Medium Armor Expertise 11th (leggera, media, senza armatura → esperto); Weapon Mastery 13th; Greater Weapon Specialization 15th;
 * Spell-Tempered Body 15th (Tempra → maestro); Master Spellcaster 17th; Medium Armor Mastery 17th (leggera, media, senza armatura → maestro);
 * Double Spellstrike 19th. Nessun grado leggendario negli incantesimi (Master Spellcaster è l'ultimo) e nessun avanzamento della CD di classe
 * ("Trained in magus class DC").
 * Slot: tabella "Magus Spells per Day": 5 trucchetti, al massimo due slot per rango, il rango più alto parte da 1 slot e passa a 2 al livello
 * successivo; niente slot di 10° rango (nessun privilegio lo concede).
 *
 * Non copre (non sono numeri della scheda): Spellstrike (colpo + incantesimo, azione a due azioni), Arcane Cascade (+1/+2/+3 danni e resistenza,
 * stance situazionale), studio ibrido (PF temporanei), incantesimi di confluenza. Gli incantesimi sono preparati: nessun repertorio.
 * Aumenti di Int: 5° (+2→+3), 10° (+3→+4) e 20° (+4→+5, secondo mezzo aumento) danno un'abilità addestrata in più; il 15° è un mezzo aumento.
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Player Core ~21009 / ~21010 / ~21013 (tabella armature): +3/+2/-2/Str +2; +3/+2/-2/Str +2; +4/+1/-2/Str +3
const hide = { name: 'Hide Armor', category: 'medium', acBonus: 3, dexCap: 2, checkPenalty: -2, strengthMod: 2 } as const;
const scaleMail = { name: 'Scale Mail', category: 'medium', acBonus: 3, dexCap: 2, checkPenalty: -2, strengthMod: 2 } as const;
const breastplate = { name: 'Breastplate', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3 } as const;
// Greatsword (~21398): 1d12 tagliente, gruppo Sword, marziale
const greatsword = { name: 'Greatsword', category: 'martial', group: 'sword', die: 12, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'magus',
    className: 'Magus',
    source: 'Impossible Magic (Remaster), Magus (MAGUS ADVANCEMENT, MAGUS SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'str', // "Strength or Dexterity": il PG-tipo sceglie Forza (Arcane Scrapper)
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Magus: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'int'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "an attribute boost to your choice of Strength or Dexterity"
        free: ['str', 'int', 'dex', 'con'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'int', 'dex', 'con'], 10: ['str', 'int', 'dex', 'con'], 15: ['str', 'int', 'dex', 'con'], 20: ['str', 'int', 'dex', 'con'] },
    },
    // Hybrid Study: Inexorable Iron (Foundry/dati: classSpecializationId 'study_inexorable_iron'); non cambia nessun numero della scheda
    classChoices: { classSpecializationId: 'study_inexorable_iron' },
    ranks: {
        perception: [[1, 'T'], [9, 'E']], // Initial: trained; Perception Expertise (9th)
        fortitude: [[1, 'E'], [15, 'M']], // Initial: expert; Spell-Tempered Body (15th)
        reflex: [[1, 'T'], [5, 'E']], // Initial: trained; Reflex Expertise (5th)
        will: [[1, 'E'], [9, 'M']], // Initial: expert; Twofold Will (9th)
        classDC: [[1, 'T']], // "Trained in magus class DC": nessun avanzamento
        armor: {
            // Initial: armatura leggera, media e senza armatura addestrate; Medium Armor Expertise (11th); Medium Armor Mastery (17th)
            unarmored: [[1, 'T'], [11, 'E'], [17, 'M']],
            light: [[1, 'T'], [11, 'E'], [17, 'M']],
            medium: [[1, 'T'], [11, 'E'], [17, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrate; Weapon Expertise (5th); Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Spellcaster (9th), Master Spellcaster (17th): nessun grado leggendario
        spell: [[1, 'T'], [9, 'E'], [17, 'M']],
    },
    spellAbility: 'int', // "Your spell attack modifier and spell DC are calculated using your Intelligence modifier"
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        // "Trained in Arcana" + "2 plus your Intelligence modifier" (Int +2 al livello 1: quattro). Scelte del PG-tipo (Arcane Scrapper): Atletica, Artigianato, Intimidazione, Medicina
        trained: ['Arcana', 'Athletics', 'Crafting', 'Intimidation', 'Medicine'],
        manualTraining: ['Athletics', 'Crafting', 'Intimidation', 'Medicine'],
        // Aumenti di Int (vedi sopra): 5° (+3), 10° (+4) e 20° (+5) danno un'abilità addestrata ciascuno; il 15° è un mezzo aumento
        intBonus: { 5: ['Nature'], 10: ['Religion'], 20: ['Survival'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": maestro dal 7, leggendario dal 15
        increases: { 3: 'Athletics', 5: 'Arcana', 7: 'Athletics', 9: 'Intimidation', 11: 'Crafting', 13: 'Arcana', 15: 'Athletics', 17: 'Medicine', 19: 'Intimidation' },
    },
    // Tabella "Magus Spells per Day" (Impossible Magic ~443-472), copiata riga per riga. Un solo tipo di slot: nessuna scuola, nessun 10° rango.
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 2, 1], 8: [2, 2, 2, 2],
            9: [2, 2, 2, 2, 1], 10: [2, 2, 2, 2, 2], 11: [2, 2, 2, 2, 2, 1], 12: [2, 2, 2, 2, 2, 2],
            13: [2, 2, 2, 2, 2, 2, 1], 14: [2, 2, 2, 2, 2, 2, 2], 15: [2, 2, 2, 2, 2, 2, 2, 1], 16: [2, 2, 2, 2, 2, 2, 2, 2],
            17: [2, 2, 2, 2, 2, 2, 2, 2, 1], 18: [2, 2, 2, 2, 2, 2, 2, 2, 2], 19: [2, 2, 2, 2, 2, 2, 2, 2, 2], 20: [2, 2, 2, 2, 2, 2, 2, 2, 2],
        },
        noTenthRank: true, // L5-7a: nessuno slot di 10° rango
    },
    // Conflux spell dello studio ibrido: "you start with a focus pool of 1 Focus Point" (Impossible Magic ~710-737); senza talenti che aggiungono focus spell resta 1
    focusPool: 1,
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Equipaggiamento: spadone con rune per livello (stesso schema del Mago); armatura media (Str +4 ≥ requisito: nessuna penalità alle prove)
    gear: {
        1: { armor: { ...hide, potency: 0, resilient: 0 }, weapon: { ...greatsword, potency: 0, striking: 0 } },
        5: { armor: { ...scaleMail, potency: 1, resilient: 0 }, weapon: { ...greatsword, potency: 1, striking: 1 } },
        10: { armor: { ...breastplate, potency: 1, resilient: 1 }, weapon: { ...greatsword, potency: 2, striking: 1 } },
        20: { armor: { ...breastplate, potency: 3, resilient: 3 }, weapon: { ...greatsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Int+2 Des+1 Cos+1 Sag+0; L5 +4/+3/+2/+2; L10 +4 (mezzo aumento)/+4/+3/+3; L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 1 + 3 + (1 + 2), // Des +1 (tetto +2), pelle +3, addestrato
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 1 + (1 + 2), // Des +1, addestrato
            will: 0 + (1 + 4), // Sag +0, esperto
            perception: 0 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // chiave For +3
            attack: 3 + (1 + 2) + 0, // For +3, addestrato, nessuna potenza
            damage: '1d12+3', // For +3
            spellDC: 10 + 2 + (1 + 2), // Int +2, addestrato
            spellAttack: 2 + (1 + 2),
        },
        5: {
            ac: 10 + 2 + 3 + (5 + 2) + 1, // Des +2 (tetto +2), maglia a scaglie +3, addestrato, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 2 + (5 + 4), // esperto dal 5
            will: 0 + (5 + 4),
            perception: 0 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d12+4', // striking, For +4, specializzazione non ancora (dal 7)
            spellDC: 10 + 3 + (5 + 2), // ancora addestrato (esperto dal 9)
            spellAttack: 3 + (5 + 2),
        },
        10: {
            ac: 10 + 1 + 4 + (10 + 2) + 1, // Des +3 con tetto +1, pettorale +4, addestrato (esperto dall'11), potenza +1
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // resiliente +1
            reflex: 3 + (10 + 4) + 1,
            will: 0 + (10 + 6) + 1, // maestro dal 9
            perception: 0 + (10 + 4), // esperto dal 9
            classDC: 10 + 4 + (10 + 2), // resta addestrato
            attack: 4 + (10 + 4) + 2,
            damage: '2d12+6', // striking, For +4, specializzazione esperto +2
            spellDC: 10 + 4 + (10 + 4), // esperto dal 9
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 1 + 4 + (20 + 6) + 3, // tetto +1, pettorale +4, maestro dal 17, potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 6) + 3, // maestro dal 15
            reflex: 4 + (20 + 4) + 3,
            will: 0 + (20 + 6) + 3,
            perception: 0 + (20 + 4),
            classDC: 10 + 5 + (20 + 2),
            attack: 5 + (20 + 6) + 3, // maestro dal 13
            damage: '4d12+11', // major striking (4 dadi), For +5, specializzazione maggiore maestro 6
            spellDC: 10 + 5 + (20 + 6), // maestro dal 17 (nessun leggendario)
            spellAttack: 5 + (20 + 6),
        },
    },
    // Àncore a mano di slot e trucchetti: tabella del manuale (nessuna scuola, nessun 10° rango); trucchetti 5.
    spellAnchors: {
        1: { cantrips: 5, focus: 1, slots: { 1: 1 } },
        5: { cantrips: 5, focus: 1, slots: { 1: 2, 2: 2, 3: 1 } },
        10: { cantrips: 5, focus: 1, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 } },
        20: { cantrips: 5, focus: 1, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2 } },
    },
    skillAnchors: {
        // Armatura media con Forza sopra il requisito: nessuna penalità. Abilità non elencate = non addestrate.
        1: { arcana: 2 + (1 + 2), athletics: 3 + (1 + 2), crafting: 2 + (1 + 2), intimidation: 0 + (1 + 2), medicine: 0 + (1 + 2), stealth: 1, acrobatics: 1, nature: 0 },
        5: { arcana: 3 + (5 + 4), athletics: 4 + (5 + 4), crafting: 3 + (5 + 2), intimidation: 0 + (5 + 2), medicine: 0 + (5 + 2), nature: 0 + (5 + 2), stealth: 2, acrobatics: 2 },
        10: { arcana: 4 + (10 + 4), athletics: 4 + (10 + 6), crafting: 4 + (10 + 2), intimidation: 0 + (10 + 4), medicine: 0 + (10 + 2), nature: 0 + (10 + 2), religion: 0 + (10 + 2), stealth: 3, acrobatics: 3 },
        20: { arcana: 5 + (20 + 6), athletics: 5 + (20 + 8), crafting: 5 + (20 + 4), intimidation: 0 + (20 + 6), medicine: 0 + (20 + 4), nature: 0 + (20 + 2), religion: 0 + (20 + 2), survival: 0 + (20 + 2), stealth: 4, acrobatics: 4 },
    },
};

export default spec;
