/**
 * PG di riferimento: Schermidore (Swashbuckler), umano, Des chiave, stile Fencer, stocco + armatura leggera per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core 2, cap. 1 "Swashbuckler" (INITIAL PROFICIENCIES, tabella SWASHBUCKLER ADVANCEMENT e testo
 * dei privilegi), `01_PF2R - Player Core 2.txt` righe ~9690-9960. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather riga ~21004, Studded leather ~21005, Chain shirt ~21008, Rapier ~21410).
 * PG-tipo senza background né talenti che cambiano i numeri. Non copre: Stylish Tricks (aumenti di abilità extra al 3°/7°/15°, scelte
 * a parte nel motore), Panache e Vivacious Speed (bonus di velocità attivato dal gioco, non una statistica fissa della scheda).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather (Player Core ~21004): +1 / tetto +4 / penalità -1 / Forza +0
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Studded leather (~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Chain shirt (~21008): +2 / tetto +3 / penalità -1 / Forza +1, tratti Flexible e Noisy
const chainShirt = { name: 'Chain Shirt', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1, traits: ['flexible', 'noisy'] } as const;
// Rapier (~21410): 1d6 perforante, gruppo Sword, tratti Deadly d8, disarm, finesse; marziale
const rapier = { name: 'Rapier', category: 'martial', group: 'sword', die: 6, kind: 'melee', finesse: true } as const;

const spec: ReferenceSpec = {
    id: 'swashbuckler',
    className: 'Swashbuckler',
    source: 'Player Core 2, Swashbuckler (SWASHBUCKLER ADVANCEMENT)',
    ancestry: 'Human',
    key: 'dex',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Swashbuckler: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['dex', 'cha'], // Umano: due aumenti liberi
        background: [],
        class: 'dex', // "Dexterity"
        free: ['dex', 'con', 'wis', 'cha'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['dex', 'con', 'wis', 'cha'], 10: ['dex', 'con', 'wis', 'cha'], 15: ['dex', 'con', 'wis', 'cha'], 20: ['dex', 'con', 'wis', 'cha'] },
    },
    // Stile "Fencer" (Foundry feat Jgid6Ja6Y879COlN): "You are trained in Deception"
    classChoices: { classSpecializationId: 'Jgid6Ja6Y879COlN' },
    ranks: {
        perception: [[1, 'E'], [11, 'M']], // Initial; Perception Mastery (11th)
        fortitude: [[1, 'T'], [3, 'E']], // Initial; Fortitude Expertise (3rd)
        reflex: [[1, 'E'], [7, 'M'], [13, 'L']], // Initial; Confident Evasion (7th); Assured Evasion (13th)
        will: [[1, 'E'], [17, 'M']], // Initial; Reinforced Ego (17th)
        classDC: [[1, 'T'], [9, 'E'], [19, 'M']], // Initial; Swashbuckler Expertise (9th); Eternal Confidence (19th)
        armor: {
            // Initial: armatura leggera e senza armatura addestrate (media/pesante non elencate); Light Armor Expertise (13th); Light Armor Mastery (19th)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrati; Weapon Expertise (5th); Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    // Precise Strike (Player Core 2): +2 danno di precisione, finale 2d6; a 5°, 9°, 13°, 17° +1 e +1d6 (tabella: 3d6 al 5°, 4d6 al 9°, 5d6 al 13°, 6d6 al 17°)
    precision: {
        dice: [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]],
        flat: [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]],
    },
    skills: {
        // "Trained in Acrobatics; one skill determined by your style (Deception); 4 plus your Intelligence modifier" (Int +0)
        trained: ['Acrobatics', 'Deception', 'Athletics', 'Stealth', 'Intimidation', 'Society'],
        manualTraining: ['Athletics', 'Stealth', 'Intimidation', 'Society'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"; master dal 7°, leggendario dal 15°
        increases: { 3: 'Acrobatics', 5: 'Deception', 7: 'Acrobatics', 9: 'Athletics', 11: 'Deception', 13: 'Stealth', 15: 'Acrobatics', 17: 'Intimidation', 19: 'Athletics' },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...rapier, potency: 0, striking: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 }, weapon: { ...rapier, potency: 1, striking: 1 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 }, weapon: { ...rapier, potency: 2, striking: 1 } },
        20: { armor: { ...chainShirt, potency: 3, resilient: 3 }, weapon: { ...rapier, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Des+3 Car+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Int +0.
    anchors: {
        1: {
            ac: 10 + 3 + 1 + (1 + 2), // Des +3 (tetto +4), cuoio +1, addestrato 1+2
            hp: 8 + (10 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 3 + (1 + 4),
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // stocco con Finezza: Des +3 > For +0, addestrato, nessuna potenza
            damage: '1d6+2', // For +0 (lo Schermidore non somma la Des ai danni), Precise Strike +2
            precisionDice: 2,
            precisionFlat: 2,
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +4 ma tetto +3, cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (10 + 2) * 5,
            fortitude: 2 + (5 + 4), // esperto dal 3
            reflex: 4 + (5 + 4),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d6+3', // striking, For +0, specializzazione non ancora (dal 7), Precise Strike +3
            precisionDice: 3,
            precisionFlat: 3,
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // armatura ancora addestrata (esperta dal 13), potenza +1
            hp: 8 + (10 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // resiliente +1
            reflex: 4 + (10 + 6) + 1, // maestro dal 7
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 4), // maestro solo dall'11
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d6+6', // striking, For +0, specializzazione esperto +2, Precise Strike +4
            precisionDice: 4,
            precisionFlat: 4,
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 6) + 3, // tetto +3, camicia di maglia +2, armatura leggera maestra dal 19, potenza +3
            hp: 8 + (10 + 4) * 20,
            fortitude: 4 + (20 + 4) + 3, // resta esperto
            reflex: 5 + (20 + 8) + 3, // leggendario dal 13
            will: 4 + (20 + 6) + 3, // maestro dal 17
            perception: 4 + (20 + 6), // maestro dall'11
            classDC: 10 + 5 + (20 + 6), // maestro dal 19
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d6+12', // major striking, For +0, specializzazione maggiore maestro 6, Precise Strike +6
            precisionDice: 6,
            precisionFlat: 6,
        },
    },
    // Penalità armatura alle prove (For +0): cuoio (For +0) nessuna; cuoio borchiato (For +1) -1 a For/Des; camicia di maglia (For +1, Flexible, Noisy):
    // niente penalità ad Acrobazia e Atletica, -1 a Furtività.
    skillAnchors: {
        1: { acrobatics: 3 + (1 + 2), deception: 2 + (1 + 2), athletics: 0 + (1 + 2), stealth: 3 + (1 + 2), intimidation: 2 + (1 + 2), society: 0 + (1 + 2), diplomacy: 2 },
        5: { acrobatics: 4 + (5 + 4) - 1, deception: 3 + (5 + 4), athletics: 0 + (5 + 2) - 1, stealth: 4 + (5 + 2) - 1, intimidation: 3 + (5 + 2), society: 0 + (5 + 2) },
        10: { acrobatics: 4 + (10 + 6) - 1, deception: 4 + (10 + 4), athletics: 0 + (10 + 4) - 1, stealth: 4 + (10 + 2) - 1, intimidation: 4 + (10 + 2), society: 0 + (10 + 2) },
        20: { acrobatics: 5 + (20 + 8), deception: 5 + (20 + 6), athletics: 0 + (20 + 6), stealth: 5 + (20 + 4) - 1, intimidation: 5 + (20 + 4), society: 0 + (20 + 2) },
    },
};

export default spec;
