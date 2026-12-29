/**
 * PG di riferimento: Ranger, umano, Des chiave, arco lungo + armatura per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core, cap. 3 "Ranger" (INITIAL PROFICIENCIES, tabella RANGER ADVANCEMENT e testo dei
 * privilegi), `PF 2e - Player Core.txt` righe ~11925-12200. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Studded leather riga ~21005, Breastplate ~21016, Longbow ~21588).
 * PG-tipo senza background né talenti che cambiano i numeri (stessi limiti del Guerriero). Nessun incantesimo da guardiano (warden):
 * "when you first gain a warden spell, you become trained in spell attacks" → senza talenti di guardiano non c'è `ranks.spell`.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Studded leather (Player Core ~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Breastplate (Player Core ~21016): +4 / tetto +1 / penalità -2 / Forza +3
const breastplate = { name: 'Breastplate', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3 } as const;
// Longbow (Player Core ~21588): 1d8 perforante, 100 ft., gruppo Bow, martiale
const longbow = { name: 'Longbow', category: 'martial', group: 'bow', die: 8, kind: 'ranged' } as const;

const spec: ReferenceSpec = {
    id: 'ranger',
    className: 'Ranger',
    source: 'Player Core, Ranger (RANGER ADVANCEMENT)',
    ancestry: 'Human',
    key: 'dex',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Ranger: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['dex', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'dex', // "Strength or Dexterity"
        free: ['dex', 'con', 'wis', 'str'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['dex', 'con', 'wis', 'str'], 10: ['dex', 'con', 'wis', 'str'], 15: ['dex', 'con', 'wis', 'str'], 20: ['dex', 'con', 'wis', 'str'] },
    },
    ranks: {
        // Initial: Expert in Perception; Perception Mastery (7th); Perception Legend (15th)
        perception: [[1, 'E'], [7, 'M'], [15, 'L']],
        fortitude: [[1, 'E'], [11, 'M']], // Initial; Warden's Endurance (11th)
        reflex: [[1, 'E'], [7, 'M'], [15, 'L']], // Initial; Natural Reflexes (7th); Greater Natural Reflexes (15th)
        will: [[1, 'T'], [3, 'E']], // Initial; Will Expertise (3rd)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial; Ranger Expertise (9th); Masterful Hunter (17th)
        armor: {
            // Initial: light, medium, unarmored addestrati (heavy non elencata); Medium Armor Expertise (11th); Medium Armor Mastery (19th)
            unarmored: [[1, 'T'], [11, 'E'], [19, 'M']],
            light: [[1, 'T'], [11, 'E'], [19, 'M']],
            medium: [[1, 'T'], [11, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrati (avanzate non elencate); Ranger Weapon Expertise (5th); Martial Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        // "Trained in Nature, Trained in Survival, trained in a number of additional skills equal to 4 plus your Intelligence modifier" (Int +0)
        trained: ['Nature', 'Survival', 'Acrobatics', 'Athletics', 'Stealth', 'Crafting'],
        manualTraining: ['Acrobatics', 'Athletics', 'Stealth', 'Crafting'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"; master dal 7°, leggendario dal 15°
        increases: { 3: 'Stealth', 5: 'Survival', 7: 'Stealth', 9: 'Athletics', 11: 'Survival', 13: 'Acrobatics', 15: 'Stealth', 17: 'Nature', 19: 'Athletics' },
    },
    gear: {
        1: { armor: { ...studdedLeather, potency: 0, resilient: 0 }, weapon: { ...longbow, potency: 0, striking: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 }, weapon: { ...longbow, potency: 1, striking: 1 } },
        10: { armor: { ...breastplate, potency: 1, resilient: 1 }, weapon: { ...longbow, potency: 2, striking: 1 } },
        20: { armor: { ...breastplate, potency: 3, resilient: 3 }, weapon: { ...longbow, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Des+3 Cos+2 Sag+1 For+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 3 + 2 + (1 + 2), // Des +3 (tetto +3), cuoio borchiato +2, addestrato 1+2
            hp: 8 + (10 + 2) * 1,
            fortitude: 2 + (1 + 4), // Cos +2, esperto
            reflex: 3 + (1 + 4),
            will: 1 + (1 + 2), // addestrato
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // arco = distanza: Des +3, addestrato, nessuna potenza
            damage: '1d8', // a distanza senza proprietà thrown/propulsive: niente For
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +4 ma tetto +3, addestrato, potenza +1
            hp: 8 + (10 + 3) * 5,
            fortitude: 3 + (5 + 4),
            reflex: 4 + (5 + 4),
            will: 2 + (5 + 4), // esperto dal 3
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d8', // striking; specializzazione non ancora (dal 7)
        },
        10: {
            ac: 10 + 1 + 4 + (10 + 2) + 1, // Des +4 ma tetto +1 (corazza a piastre), addestrato (esperto dall'11), potenza +1
            hp: 8 + (10 + 4) * 10,
            fortitude: 4 + (10 + 4) + 1, // esperto (maestro dall'11), resiliente +1
            reflex: 4 + (10 + 6) + 1, // maestro dal 7
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 6), // maestro dal 7
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d8+2', // striking, specializzazione esperto +2 (maestro solo dal 13)
        },
        20: {
            ac: 10 + 1 + 4 + (20 + 6) + 3, // tetto +1, armatura media maestra dal 19, potenza +3
            hp: 8 + (10 + 5) * 20,
            fortitude: 5 + (20 + 6) + 3, // maestro dall'11
            reflex: 5 + (20 + 8) + 3, // leggendario dal 15
            will: 4 + (20 + 4) + 3, // resta esperto
            perception: 4 + (20 + 8), // leggendario dal 15
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d8+6', // major striking, specializzazione maggiore maestro 6
        },
    },
    // B377 corretto: Natura addestrata dalla regola di classe (nessuna known).
    known: [],
    skillAnchors: {
        1: { nature: 1 + (1 + 2), survival: 1 + (1 + 2), stealth: 3 + (1 + 2), athletics: 1 + (1 + 2), acrobatics: 3 + (1 + 2), crafting: 0 + (1 + 2), arcana: 0 },
        5: { nature: 2 + (5 + 2), survival: 2 + (5 + 4), stealth: 4 + (5 + 4), athletics: 2 + (5 + 2), acrobatics: 4 + (5 + 2), crafting: 0 + (5 + 2) },
        10: { nature: 3 + (10 + 2), survival: 3 + (10 + 4), stealth: 4 + (10 + 6), athletics: 3 + (10 + 4), acrobatics: 4 + (10 + 2), crafting: 0 + (10 + 2) },
        20: { nature: 4 + (20 + 4), survival: 4 + (20 + 6), stealth: 5 + (20 + 8), athletics: 4 + (20 + 6), acrobatics: 5 + (20 + 4), crafting: 0 + (20 + 2) },
    },
};

export default spec;
