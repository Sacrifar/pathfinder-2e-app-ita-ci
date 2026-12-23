/**
 * PG di riferimento: Ladro (Rogue), imbroglio Thief, umano, Des chiave, spada corta + armatura per livello.
 * Le altre scelte di imbroglio stanno in file a parte che partono da questo: `rogue-ruffian.ts`, `rogue-scoundrel.ts`.
 * Non coperti (limite dichiarato nel report f5-L5-5): Mastermind, Avenger, Eldritch Trickster e le caratteristiche chiave alternative.
 *
 * Fonte dei passi di rango, PF e dadi furtivi: Player Core, cap. 3 "Rogue" (INITIAL PROFICIENCIES, tabella ROGUE ADVANCEMENT, "Rogue's Racket" e
 * testo dei privilegi), `PF 2e - Player Core.txt` righe ~12811-13120. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather riga ~21004, Studded leather ~21005, Shortsword ~21417).
 * PG-tipo senza background né talenti che cambiano i numeri.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather (Player Core ~21004): +1 / tetto +4 / penalità -1 / Forza +0
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Studded leather (~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Shortsword (~21417): 1d6 perforante, gruppo Sword, tratti Agile, finesse, versatile S; marziale
const shortsword = { name: 'Shortsword', category: 'martial', group: 'sword', die: 6, kind: 'melee', finesse: true } as const;

/** Thief: Des ai danni (Player Core, Rogue's Racket) e Furtività + Furto come abilità fisse */
const spec: ReferenceSpec = {
    id: 'rogue',
    className: 'Rogue',
    source: 'Player Core, Rogue (ROGUE ADVANCEMENT), racket Thief',
    ancestry: 'Human',
    key: 'dex',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Rogue: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['dex', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'dex', // "Dexterity or an option from rogue's racket"
        free: ['dex', 'con', 'wis', 'cha'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['dex', 'con', 'wis', 'cha'], 10: ['dex', 'con', 'wis', 'cha'], 15: ['dex', 'con', 'wis', 'cha'], 20: ['dex', 'con', 'wis', 'cha'] },
    },
    classChoices: { classSpecializationId: 'racket_thief' },
    ranks: {
        // Initial: Expert in Perception; Perception Mastery (7th); Perception Legend (13th)
        perception: [[1, 'E'], [7, 'M'], [13, 'L']],
        fortitude: [[1, 'T'], [9, 'E']], // Initial; Rogue Resilience (9th)
        reflex: [[1, 'E'], [7, 'M'], [13, 'L']], // Initial; Evasive Reflexes (7th); Greater Rogue Reflexes (13th)
        will: [[1, 'E'], [17, 'M']], // Initial; Agile Mind (17th)
        classDC: [[1, 'T'], [11, 'E'], [19, 'M']], // Initial; Rogue Expertise (11th); Master Strike (19th)
        armor: {
            // Initial: armatura leggera e senza armatura addestrate; Light Armor Expertise (13th); Light Armor Mastery (19th)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrati; Weapon Tricks (5th); Master Tricks (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    thiefDexDamage: true,
    // Sneak Attack 1d6, 2d6 al 5°, 3d6 all'11°, 4d6 al 17° (tabella ROGUE ADVANCEMENT)
    precision: { dice: [[1, 1], [5, 2], [11, 3], [17, 4]] },
    skills: {
        // "Trained in Stealth; trained in one or more skills determined by your rogue's racket (Thief: Thievery); 7 plus your Intelligence modifier" (Int +0)
        trained: ['Stealth', 'Thievery', 'Acrobatics', 'Athletics', 'Deception', 'Diplomacy', 'Society', 'Intimidation', 'Crafting'],
        manualTraining: ['Acrobatics', 'Athletics', 'Deception', 'Diplomacy', 'Society', 'Intimidation', 'Crafting'],
        // "At 2nd level and every level thereafter, you gain a skill increase"; master dal 7°, leggendario dal 15°
        increases: {
            2: 'Stealth', 3: 'Thievery', 4: 'Acrobatics', 5: 'Athletics', 6: 'Deception', 7: 'Stealth', 8: 'Thievery', 9: 'Acrobatics', 10: 'Society',
            11: 'Diplomacy', 12: 'Intimidation', 13: 'Crafting', 14: 'Deception', 15: 'Stealth', 16: 'Thievery', 17: 'Acrobatics', 18: 'Athletics',
            19: 'Society', 20: 'Diplomacy',
        },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...shortsword, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...shortsword, potency: 1, striking: 1 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 }, weapon: { ...shortsword, potency: 2, striking: 1 } },
        20: { armor: { ...studdedLeather, potency: 3, resilient: 3 }, weapon: { ...shortsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Des+3 Cos+2 Sag+1 Car+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Int +0.
    anchors: {
        1: {
            ac: 10 + 3 + 1 + (1 + 2), // Des +3 (tetto +4), cuoio +1, addestrato 1+2
            hp: 8 + (8 + 2) * 1,
            fortitude: 2 + (1 + 2), // Cos +2, addestrato
            reflex: 3 + (1 + 4),
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // spada corta con Finezza: Des +3 > For +0, addestrato, nessuna potenza
            damage: '1d6+3', // Thief: Des +3 al posto di For +0
            precisionDice: 1,
        },
        5: {
            ac: 10 + 4 + 1 + (5 + 2) + 1, // Des +4 (tetto +4), cuoio +1, addestrato, potenza +1
            hp: 8 + (8 + 3) * 5,
            fortitude: 3 + (5 + 2), // addestrato (esperto dal 9)
            reflex: 4 + (5 + 4),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d6+4', // striking, Des +4, specializzazione non ancora (dal 7)
            precisionDice: 2,
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // Des +4 ma tetto +3, cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (8 + 4) * 10,
            fortitude: 4 + (10 + 4) + 1, // esperto dal 9, resiliente +1
            reflex: 4 + (10 + 6) + 1, // maestro dal 7
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 6), // maestro dal 7
            classDC: 10 + 4 + (10 + 2), // esperto solo dall'11
            attack: 4 + (10 + 4) + 2,
            damage: '2d6+6', // striking, Des +4, specializzazione esperto +2
            precisionDice: 2,
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 6) + 3, // tetto +3, cuoio borchiato +2, armatura leggera maestra dal 19, potenza +3
            hp: 8 + (8 + 5) * 20,
            fortitude: 5 + (20 + 4) + 3, // resta esperto
            reflex: 5 + (20 + 8) + 3, // leggendario dal 13
            will: 4 + (20 + 6) + 3, // maestro dal 17
            perception: 4 + (20 + 8), // leggendario dal 13
            classDC: 10 + 5 + (20 + 6), // maestro dal 19
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d6+11', // major striking, Des +5, specializzazione maggiore maestro 6
            precisionDice: 4,
        },
    },
    // Penalità armatura alle prove (For +0): cuoio (For +0) nessuna; cuoio borchiato (For +1) -1 a For/Des.
    skillAnchors: {
        1: { stealth: 3 + (1 + 2), thievery: 3 + (1 + 2), acrobatics: 3 + (1 + 2), athletics: 0 + (1 + 2), deception: 1 + (1 + 2), diplomacy: 1 + (1 + 2), society: 0 + (1 + 2), intimidation: 1 + (1 + 2), crafting: 0 + (1 + 2), arcana: 0 },
        5: { stealth: 4 + (5 + 4), thievery: 4 + (5 + 4), acrobatics: 4 + (5 + 4), athletics: 0 + (5 + 4), deception: 2 + (5 + 2), diplomacy: 2 + (5 + 2), society: 0 + (5 + 2), intimidation: 2 + (5 + 2), crafting: 0 + (5 + 2) },
        10: { stealth: 4 + (10 + 6) - 1, thievery: 4 + (10 + 6) - 1, acrobatics: 4 + (10 + 6) - 1, athletics: 0 + (10 + 4) - 1, deception: 3 + (10 + 4), diplomacy: 3 + (10 + 2), society: 0 + (10 + 4), intimidation: 3 + (10 + 2), crafting: 0 + (10 + 2) },
        20: { stealth: 5 + (20 + 8) - 1, thievery: 5 + (20 + 8) - 1, acrobatics: 5 + (20 + 8) - 1, athletics: 0 + (20 + 6) - 1, deception: 4 + (20 + 6), diplomacy: 4 + (20 + 6), society: 0 + (20 + 6), intimidation: 4 + (20 + 4), crafting: 0 + (20 + 4) },
    },
};

export default spec;
