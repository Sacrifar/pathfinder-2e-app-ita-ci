/**
 * PG di riferimento: Investigatore (Investigator), umano, Int chiave, metodologia Interrogation, stocco + armatura leggera per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core 2, cap. 1 "Investigator" (INITIAL PROFICIENCIES, tabella INVESTIGATOR ADVANCEMENT e testo
 * dei privilegi), `01_PF2R - Player Core 2.txt` righe ~6307-6600. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather ~21004, Studded leather ~21005, Chain shirt ~21008, Rapier ~21410).
 *
 * Metodologia Interrogation: "You are trained in Diplomacy" (nessuna scelta da fare; Alchemical Sciences = Artigianato, Forensic Medicine = Medicina).
 * Non copre: Devise a Stratagem (attacco con Int al posto di For/Des è situazionale: il tiro colpire della riga arma usa Des con la Finezza),
 * Pursue a Lead (+1/+2 circostanza situazionale), Keen Recollection (Ricordare Conoscenza senza addestramento), Dogged Will / Savvy Reflexes
 * (successo → critico: non è un numero della scheda).
 * Int +3 al 1° livello: 4 + Int = 7 abilità addestrate in più; gli aumenti di Int al 5° e al 15° livello (+3→+4, +4→+5) ne danno una a testa.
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
    id: 'investigator',
    className: 'Investigator',
    source: 'Player Core 2, Investigator (INVESTIGATOR ADVANCEMENT)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Investigator: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "Intelligence"
        free: ['int', 'dex', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] },
    },
    // Metodologia Interrogation (Foundry: classSpecializationId 'method_interrogation'): "You are trained in Diplomacy"
    classChoices: { classSpecializationId: 'method_interrogation' },
    ranks: {
        perception: [[1, 'E'], [7, 'M'], [13, 'L']], // Initial; Vigilant Senses (7th); Incredible Senses (13th)
        fortitude: [[1, 'T'], [9, 'E']], // Initial; Fortitude Expertise (9th)
        reflex: [[1, 'E'], [15, 'M']], // Initial; Savvy Reflexes (15th)
        will: [[1, 'E'], [11, 'M'], [17, 'L']], // Initial; Dogged Will (11th); Greater Dogged Will (17th)
        classDC: [[1, 'T'], [9, 'E'], [19, 'M']], // Initial; Investigator Expertise (9th); Master Detective (19th)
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
    // Strategic Strike: 1d6 precisione, +1 dado al 5°, 9°, 13°, 17° (tabella: 1d6, 2d6 al 5°, 3d6 al 9°, 4d6 al 13°, 5d6 al 17°)
    precision: { dice: [[1, 1], [5, 2], [9, 3], [13, 4], [17, 5]] },
    skills: {
        // "Trained in Society; one skill determined by your methodology (Diplomacy); 4 plus your Intelligence modifier" (Int +3 → 7)
        trained: ['Society', 'Diplomacy', 'Acrobatics', 'Arcana', 'Crafting', 'Medicine', 'Occultism', 'Stealth', 'Thievery'],
        manualTraining: ['Acrobatics', 'Arcana', 'Crafting', 'Medicine', 'Occultism', 'Stealth', 'Thievery'],
        // "At 2nd level and every level thereafter, you gain a skill increase"; maestro dal 7°, leggendario dal 15°
        increases: {
            2: 'Stealth', 3: 'Society', 4: 'Diplomacy', 5: 'Arcana', 6: 'Acrobatics', 7: 'Society', 8: 'Stealth', 9: 'Occultism', 10: 'Crafting',
            11: 'Medicine', 12: 'Thievery', 13: 'Diplomacy', 14: 'Acrobatics', 15: 'Society', 16: 'Stealth', 17: 'Arcana', 18: 'Occultism',
            19: 'Medicine', 20: 'Diplomacy',
        },
        // Aumenti di Int: 5° livello (+3→+4) e 15° (+4→+5; al 10° e al 20° è solo mezzo aumento, nessuna abilità)
        intBonus: { 5: ['Religion'], 15: ['Survival'] },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...rapier, potency: 0, striking: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 }, weapon: { ...rapier, potency: 1, striking: 1 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 }, weapon: { ...rapier, potency: 2, striking: 1 } },
        20: { armor: { ...chainShirt, potency: 3, resilient: 3 }, weapon: { ...rapier, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Car +0.
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2), // Des +2 (tetto +4), cuoio +1, addestrato 1+2
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 2 + (1 + 4),
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2), // chiave Int +3
            attack: 2 + (1 + 2) + 0, // stocco con Finezza: Des +2 > For +0, addestrato, nessuna potenza
            damage: '1d6', // For +0
            precisionDice: 1,
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +3 (tetto +3), cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 2),
            reflex: 3 + (5 + 4),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 3 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d6', // striking, For +0, specializzazione non ancora (dal 7)
            precisionDice: 2,
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // armatura ancora addestrata (esperta dal 13), potenza +1
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto dal 9, resiliente +1
            reflex: 4 + (10 + 4) + 1,
            will: 3 + (10 + 4) + 1, // maestro dall'11
            perception: 3 + (10 + 6), // maestro dal 7
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d6+2', // striking, For +0, specializzazione esperto +2
            precisionDice: 3,
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 6) + 3, // tetto +3, camicia di maglia +2, armatura leggera maestra dal 19, potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 4) + 3, // resta esperto
            reflex: 5 + (20 + 6) + 3, // maestro dal 15
            will: 4 + (20 + 8) + 3, // leggendario dal 17
            perception: 4 + (20 + 8), // leggendario dal 13
            classDC: 10 + 5 + (20 + 6), // maestro dal 19
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d6+6', // major striking, For +0, specializzazione maggiore maestro 6
            precisionDice: 5,
        },
    },
    // Penalità armatura (For +0): cuoio (For +0) nessuna; cuoio borchiato (For +1) -1 a For/Des; camicia di maglia (For +1, Flexible, Noisy):
    // niente penalità ad Acrobazia e Atletica, -1 a Furtività (e a Furto: For +0 < +1).
    skillAnchors: {
        1: { society: 3 + (1 + 2), stealth: 2 + (1 + 2), diplomacy: 0 + (1 + 2), acrobatics: 2 + (1 + 2), arcana: 3 + (1 + 2) },
        5: { society: 4 + (5 + 4), stealth: 3 + (5 + 4) - 1, diplomacy: 0 + (5 + 4), acrobatics: 3 + (5 + 2) - 1, arcana: 4 + (5 + 4), religion: 2 + (5 + 2) },
        10: { society: 4 + (10 + 6), stealth: 4 + (10 + 6) - 1, diplomacy: 0 + (10 + 4), acrobatics: 4 + (10 + 4) - 1, arcana: 4 + (10 + 4), religion: 3 + (10 + 2) },
        20: { society: 5 + (20 + 8), stealth: 5 + (20 + 8) - 1, diplomacy: 0 + (20 + 8), acrobatics: 5 + (20 + 6), arcana: 5 + (20 + 6), religion: 4 + (20 + 2) },
    },
};

export default spec;
