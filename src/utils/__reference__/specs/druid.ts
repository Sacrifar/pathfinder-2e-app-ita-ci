/**
 * PG di riferimento: Druido (Druid), umano, Sag chiave, ordine della Foglia (Leaf), armatura di cuoio, Bastone.
 *
 * Fonte dei passi di rango, dei PF e degli slot: Player Core, cap. 3 "Druid" (tabella DRUID ADVANCEMENT, "Druid Spellcasting",
 * "Druidic Order", tabella DRUID SPELLS PER DAY), `PF 2e - Player Core.txt` righe ~9660-10030.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 *
 * Iniziali: Percezione, Tempra, Riflessi addestrati, Volontà esperta, armature leggere e medie e senza armatura addestrate,
 * armi semplici e senz'armi addestrate, attacco/CD degli incantesimi e CD di classe addestrati.
 * Privilegi: Fortitude Expertise e Perception Expertise (3°), Reflex Expertise (5°), Expert Spellcaster (7°), Weapon Expertise e
 * Wild Willpower (11°: Volontà maestra), Medium Armor Expertise (13°: leggere, medie e senza armatura esperte), Weapon Specialization (13°),
 * Master Spellcaster (15°), Legendary Spellcaster (19°), Primal Hierophant (19°: slot di 10° rango).
 *
 * Scelta di progetto: ordine della Foglia (Leaf Order): "Order Skill Diplomacy" (Player Core, riga ~9880). Nessun numero della scheda
 * dipende dall'ordine tranne l'abilità addestrata (Diplomazia), che sta in `skills.trained`. Il motore legge l'ordine da
 * `classSpecializationId` (`order_leaf`, vedi `getDruidOrder`).
 * Armatura: Cuoio (Leather) come armatura leggera "non metallica" ("Armor ... druids avoid metal"); Forza +0 richiesta, penalità -1 che con
 * Forza ≥ +1 non si applica. Il Druido non ha armature pesanti.
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-3).
 */
import type { ReferenceSpec } from '../referenceSpec';
import type { Character } from '../../../types';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Leather: Player Core, tabella "Light Armor" (riga ~21004): +1, tetto +4, penalità -1, Forza +0, gruppo Leather
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Staff: Player Core, tabella "Simple Melee Weapons" (riga ~21330): 1d4 B, gruppo Club
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'druid',
    className: 'Druid',
    source: 'Player Core, Druid (DRUID ADVANCEMENT, DRUID SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'wis',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Druid: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['wis', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'wis', // "an attribute boost to Wisdom"
        free: ['wis', 'con', 'dex', 'str'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['wis', 'con', 'dex', 'str'], 10: ['wis', 'con', 'dex', 'str'], 15: ['wis', 'con', 'dex', 'str'], 20: ['wis', 'con', 'dex', 'str'] },
    },
    ranks: {
        perception: [[1, 'T'], [3, 'E']], // Initial: trained; Perception Expertise (3rd)
        fortitude: [[1, 'T'], [3, 'E']], // Initial: trained; Fortitude Expertise (3rd)
        reflex: [[1, 'T'], [5, 'E']], // Initial: trained; Reflex Expertise (5th)
        will: [[1, 'E'], [11, 'M']], // Initial: expert; Wild Willpower (11th)
        classDC: [[1, 'T']], // "Trained in druid class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: armature leggere e medie e senza armatura addestrate; Medium Armor Expertise (13th); nessuna armatura pesante
            unarmored: [[1, 'T'], [13, 'E']],
            light: [[1, 'T'], [13, 'E']],
            medium: [[1, 'T'], [13, 'E']],
            heavy: [],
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
    spellAbility: 'wis', // "Since your key attribute is Wisdom, your spell attack modifier and spell DC use your Wisdom modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per il Druido
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Nature" + abilità dell'ordine (Foglia: Diplomazia) + "2 plus your Intelligence modifier" (Int +0: due)
        trained: ['Nature', 'Diplomacy', 'Survival', 'Medicine'],
        manualTraining: ['Survival', 'Medicine'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Nature', 5: 'Survival', 7: 'Nature', 9: 'Diplomacy', 11: 'Medicine', 13: 'Survival', 15: 'Nature', 17: 'Diplomacy', 19: 'Medicine' },
    },
    // L'ordine si salva in `classSpecializationId` (id `order_leaf`, come la UI)
    classChoices: { classSpecializationId: 'order_leaf' },
    // Cuoio con rune per livello (potenza +1 dal 5°, resiliente +1 dal 10°, +3/+3 al 20°); Bastone come il Mago
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...staff, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...staff, potency: 1, striking: 1 } },
        10: { armor: { ...leather, potency: 1, resilient: 1 }, weapon: { ...staff, potency: 2, striking: 1 } },
        20: { armor: { ...leather, potency: 3, resilient: 3 }, weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Druid Spells per Day" (Player Core, riga ~9818), copiata riga per riga. Il 10° rango è lo slot unico di Primal Hierophant (19th).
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
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+1 Des+1 Cos+2 Sag+3; L5 +2/+2/+3/+4; L10 +3/+3/+4/+4; L20 +4/+4/+5/+5 (Int e Car +0).
    anchors: {
        1: {
            ac: 10 + 1 + 1 + (1 + 2), // Des +1 (tetto +4), cuoio +1, addestrato
            hp: 8 + (8 + 2) * 1,
            fortitude: 2 + (1 + 2), // Cos +2, addestrato (esperto dal 3)
            reflex: 1 + (1 + 2),
            will: 3 + (1 + 4), // Sag +3, esperto
            perception: 3 + (1 + 2),
            classDC: 10 + 3 + (1 + 2),
            attack: 1 + (1 + 2) + 0, // For +1, bastone (arma semplice) addestrato
            damage: '1d4+1',
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 2 + 1 + (5 + 2) + 1, // potenza +1
            hp: 8 + (8 + 3) * 5,
            fortitude: 3 + (5 + 4), // esperto dal 3
            reflex: 2 + (5 + 4), // esperto dal 5
            will: 4 + (5 + 4),
            perception: 4 + (5 + 4), // esperto dal 3
            classDC: 10 + 4 + (5 + 2),
            attack: 2 + (5 + 2) + 1, // potenza +1
            damage: '2d4+2', // striking, For +2
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 3 + 1 + (10 + 2) + 1, // armatura ancora addestrata (esperta dal 13), potenza +1
            hp: 8 + (8 + 4) * 10,
            fortitude: 4 + (10 + 4) + 1, // resiliente +1
            reflex: 3 + (10 + 4) + 1,
            will: 4 + (10 + 4) + 1, // maestro solo dall'11
            perception: 4 + (10 + 4),
            classDC: 10 + 4 + (10 + 2),
            attack: 3 + (10 + 2) + 2, // semplici esperte dall'11; potenza +2
            damage: '2d4+3',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 4 + 1 + (20 + 4) + 3, // Des +4 = tetto +4, armatura esperta dal 13, potenza +3
            hp: 8 + (8 + 5) * 20,
            fortitude: 5 + (20 + 4) + 3,
            reflex: 4 + (20 + 4) + 3,
            will: 5 + (20 + 6) + 3, // maestro dall'11
            perception: 5 + (20 + 4),
            classDC: 10 + 5 + (20 + 2),
            attack: 4 + (20 + 4) + 3,
            damage: '4d4+6', // major striking (4 dadi), For +4, Weapon Specialization esperto +2
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot e trucchetti: tabella del manuale (il Druido non ha slot extra di classe).
    spellAnchors: {
        1: { cantrips: 5, slots: { 1: 2 } },
        5: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 2 } },
        10: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 } },
        20: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 1 } },
    },
    skillAnchors: {
        // Cuoio: Forza +0 richiesta e For ≥ +1 a ogni livello, nessuna penalità alle prove. Abilità non elencate = caratteristica pura.
        1: { nature: 3 + (1 + 2), diplomacy: 0 + (1 + 2), survival: 3 + (1 + 2), medicine: 3 + (1 + 2), athletics: 1, stealth: 1, acrobatics: 1 },
        5: { nature: 4 + (5 + 4), survival: 4 + (5 + 4), diplomacy: 0 + (5 + 2), medicine: 4 + (5 + 2), athletics: 2, stealth: 2 },
        10: { nature: 4 + (10 + 6), survival: 4 + (10 + 4), diplomacy: 0 + (10 + 4), medicine: 4 + (10 + 2), athletics: 3, stealth: 3 },
        20: { nature: 5 + (20 + 8), survival: 5 + (20 + 6), diplomacy: 0 + (20 + 6), medicine: 5 + (20 + 6), athletics: 4, stealth: 4 },
    },
};

export default spec;
