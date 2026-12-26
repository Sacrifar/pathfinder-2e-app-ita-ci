/**
 * PG di riferimento: Comandante (Commander), umano, Int chiave, spada lunga + armatura per livello (cotta di maglia → armatura piena).
 *
 * Fonte dei passi di rango e dei PF: Battlecry!, "Commander" (INITIAL PROFICIENCIES, tabella COMMANDER ADVANCEMENT e testo dei privilegi),
 * `PF 2e - Battlecry!.txt` righe ~1125-1420. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Chain mail ~21015, Breastplate ~21016, Half plate ~21019, Full plate ~21020, Longsword ~21405).
 * Le tattiche (cinque nel folio al 1° livello, tre preparate; se ne aggiungono con Expert / Master / Legendary Tactician) sono scelte che non
 * cambiano nessun numero della scheda: il PG-tipo non ne sceglie. Non coperti: Warfare Lore (è un Lore, non una delle 16 abilità base; Warfare
 * Expertise lo porta a esperto al 3°, maestro al 7°, leggendario al 15°), Commander's Banner (+1 stato ai TS Volontà contro la paura: situazionale),
 * Commanding Will / Battlefield Intuition (successo → critico).
 * Int +3 al 1° livello: 2 + Int = 5 abilità addestrate in più; gli aumenti di Int al 5° e al 15° livello ne danno una a testa.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Chain mail (Player Core ~21015): +4 / tetto +1 / penalità -2 / Forza +3, tratti Flexible e Noisy
const chainMail = { name: 'Chain Mail', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3, traits: ['flexible', 'noisy'] } as const;
// Breastplate (~21016): +4 / tetto +1 / penalità -2 / Forza +3
const breastplate = { name: 'Breastplate', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3 } as const;
// Half plate (~21019): +5 / tetto +1 / penalità -3 / Forza +3
const halfPlate = { name: 'Half Plate', category: 'heavy', acBonus: 5, dexCap: 1, checkPenalty: -3, strengthMod: 3 } as const;
// Full plate (~21020): +6 / tetto +0 / penalità -3 / Forza +4
const fullPlate = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4 } as const;
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'commander',
    className: 'Commander',
    source: 'Battlecry!, Commander (COMMANDER ADVANCEMENT)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Commander: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'str'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "Intelligence"
        free: ['int', 'str', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'str', 'con', 'wis'], 10: ['int', 'str', 'con', 'wis'], 15: ['int', 'str', 'con', 'wis'], 20: ['int', 'str', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'E'], [13, 'M']], // Initial; Perception Mastery (13th)
        fortitude: [[1, 'T'], [9, 'E']], // Initial; Fortitude Expertise (9th)
        reflex: [[1, 'E'], [15, 'M']], // Initial; Battlefield Intuition (15th)
        will: [[1, 'E'], [11, 'M']], // Initial; Commanding Will (11th)
        classDC: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']], // Initial; Expert Tactician (7th); Master Tactician (15th); Legendary Tactician (19th)
        armor: {
            // Initial: tutte le armature e senza armatura addestrate; Armor Expertise (11th); Armor Mastery (17th)
            unarmored: [[1, 'T'], [11, 'E'], [17, 'M']],
            light: [[1, 'T'], [11, 'E'], [17, 'M']],
            medium: [[1, 'T'], [11, 'E'], [17, 'M']],
            heavy: [[1, 'T'], [11, 'E'], [17, 'M']],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrati; Military Expertise (5th); Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        // "Trained in Society and Warfare Lore; 2 plus your Intelligence modifier" (Int +3 → 5)
        trained: ['Society', 'Diplomacy', 'Intimidation', 'Athletics', 'Survival', 'Medicine'],
        manualTraining: ['Diplomacy', 'Intimidation', 'Athletics', 'Survival', 'Medicine'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"
        increases: { 3: 'Society', 5: 'Athletics', 7: 'Society', 9: 'Diplomacy', 11: 'Athletics', 13: 'Diplomacy', 15: 'Society', 17: 'Intimidation', 19: 'Athletics' },
        // Aumenti di Int: 5° livello (+3→+4) e 15° (+4→+5; al 10° e al 20° è solo mezzo aumento, nessuna abilità)
        intBonus: { 5: ['Acrobatics'], 15: ['Nature'] },
    },
    gear: {
        1: { armor: { ...chainMail, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...breastplate, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...halfPlate, potency: 1, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...fullPlate, potency: 3, resilient: 3 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 For+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. Des e Car +0.
    anchors: {
        1: {
            ac: 10 + 0 + 4 + (1 + 2), // Des +0, cotta di maglia +4, addestrato 1+2
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 0 + (1 + 4), // esperto
            will: 1 + (1 + 4),
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2), // chiave Int +3
            attack: 2 + (1 + 2) + 0, // For +2, addestrato, nessuna potenza
            damage: '1d8+2',
        },
        5: {
            ac: 10 + 0 + 4 + (5 + 2) + 1, // corsaletto +4, addestrato, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 2),
            reflex: 0 + (5 + 4),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 3 + (5 + 4) + 1, // For +3, esperto dal 5, potenza +1
            damage: '2d8+3', // striking, For +3, specializzazione non ancora (dal 7)
        },
        10: {
            ac: 10 + 0 + 5 + (10 + 2) + 1, // mezza armatura +5, armatura ancora addestrata (esperta dall'11)
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto dal 9, resiliente +1
            reflex: 0 + (10 + 4) + 1,
            will: 3 + (10 + 4) + 1, // maestro dall'11
            perception: 3 + (10 + 4), // maestro dal 13
            classDC: 10 + 4 + (10 + 4), // esperto dal 7
            attack: 4 + (10 + 4) + 2,
            damage: '2d8+6', // striking, For +4, specializzazione esperto +2
        },
        20: {
            ac: 10 + 0 + 6 + (20 + 6) + 3, // piena +6, armatura maestra dal 17, potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 4) + 3, // resta esperto
            reflex: 0 + (20 + 6) + 3, // maestro dal 15
            will: 4 + (20 + 6) + 3, // maestro dall'11
            perception: 4 + (20 + 6), // maestro dal 13
            classDC: 10 + 5 + (20 + 8), // leggendario dal 19
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d8+11', // major striking, For +5, specializzazione maggiore maestro 6
        },
    },
    // Penalità armatura: cotta di maglia (For +3, Flexible, Noisy) con For +2: niente penalità ad Acrobazia e Atletica, -2 a Furtività e a Furto
    // (For +2 < +3); corsaletto (For +3) con For +3 e armature pesanti con For +4/+5: nessuna penalità.
    skillAnchors: {
        1: { society: 3 + (1 + 2), athletics: 2 + (1 + 2), diplomacy: 0 + (1 + 2) },
        5: { society: 4 + (5 + 4), athletics: 3 + (5 + 4), diplomacy: 0 + (5 + 2), acrobatics: 0 + (5 + 2) },
        10: { society: 4 + (10 + 6), athletics: 4 + (10 + 4), diplomacy: 0 + (10 + 4), acrobatics: 0 + (10 + 2) },
        20: { society: 5 + (20 + 8), athletics: 5 + (20 + 8), diplomacy: 0 + (20 + 6), acrobatics: 0 + (20 + 2), nature: 4 + (20 + 2) },
    },
};

export default spec;
