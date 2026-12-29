/**
 * PG di riferimento: Barbaro (Barbarian), umano, For chiave, armatura media (pelle) + ascia bipenne per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core 2, cap. "Barbarian" (tabella BARBARIAN ADVANCEMENT e testo dei privilegi),
 * `01_PF2R - Player Core 2.txt` righe ~4450-4650. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Hide riga ~21012, Greataxe ~21395).
 *
 * Scelta di progetto: ARMATURA MEDIA (pelle, Hide), non "senza armatura": copre il grado `medium` (esperto 13, maestro 19) e il
 * tetto alla Destrezza (+2) quando Des supera il tetto (L10, L20). Il grado "senza armatura" è comunque confrontato con l'oracolo.
 *
 * Furia (Rage) NON è nella spec: l'infrastruttura non la sa esprimere (vedi report f5-L5-2). Nota sul testo del manuale:
 * la Furia Remaster (Player Core 2, riga ~4552) dà PF temporanei (livello + Cos) e +2 ai danni in mischia (dimezzati se l'arma è agile);
 * NON impone nessuna penalità alla CA (il -1 alla CA era della Furia pre-Remaster).
 * Nessun istinto scelto: i suoi effetti (danni di furia, resistenze) valgono solo mentre si è in furia.
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-1a).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Hide: Player Core riga ~21012 (medio, +3, tetto +2, penalità -2, Forza +2, nessun tratto)
const hide = { name: 'Hide Armor', category: 'medium', acBonus: 3, dexCap: 2, checkPenalty: -2, strengthMod: 2 } as const;
const greataxe = { name: 'Greataxe', category: 'martial', group: 'axe', die: 12, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'barbarian',
    className: 'Barbarian',
    source: 'Player Core 2, Barbarian (BARBARIAN ADVANCEMENT)',
    ancestry: 'Human',
    key: 'str',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 12, // Barbarian: "12 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "Strength" (unica scelta)
        free: ['str', 'dex', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'dex', 'con', 'wis'], 10: ['str', 'dex', 'con', 'wis'], 15: ['str', 'dex', 'con', 'wis'], 20: ['str', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'E'], [17, 'M']], // Initial: Expert; Perception Mastery (17th)
        fortitude: [[1, 'E'], [7, 'M'], [13, 'L']], // Initial: Expert; Juggernaut (7th); Greater Juggernaut (13th)
        reflex: [[1, 'T'], [9, 'E']], // Initial: Trained; Reflex Expertise (9th)
        will: [[1, 'E'], [15, 'M']], // Initial: Expert; Indomitable Will (15th)
        classDC: [[1, 'T'], [11, 'E'], [19, 'M']], // Initial; Mighty Rage (11th); Devastator (19th)
        armor: {
            // Initial: addestrato in leggera, media e senza armatura (la pesante no); Medium Armor Expertise (13th); Armor Mastery (19th)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [[1, 'T'], [13, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali e senz'armi addestrato (avanzate no); Brutality (5th) esperto; Weapon Mastery (13th) maestro
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        trained: ['Athletics', 'Acrobatics', 'Intimidation', 'Survival'],
        manualTraining: ['Acrobatics', 'Intimidation', 'Survival'], // "Athletics" fisso + "3 plus your Intelligence modifier" (Int +0)
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"; maestro dal 7, leggendario dal 15
        increases: { 3: 'Athletics', 5: 'Intimidation', 7: 'Athletics', 9: 'Acrobatics', 11: 'Intimidation', 13: 'Survival', 15: 'Athletics', 17: 'Acrobatics', 19: 'Intimidation' },
    },
    gear: {
        1: { armor: { ...hide, potency: 0, resilient: 0 }, weapon: { ...greataxe, potency: 0, striking: 0 } },
        5: { armor: { ...hide, potency: 1, resilient: 0 }, weapon: { ...greataxe, potency: 1, striking: 1 } },
        10: { armor: { ...hide, potency: 1, resilient: 1 }, weapon: { ...greataxe, potency: 2, striking: 1 } },
        20: { armor: { ...hide, potency: 3, resilient: 3 }, weapon: { ...greataxe, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Des+1 Cos+2 Sag+1; L5 +4/+2/+3/+2; L10 +4/+3/+4/+3; L20 +5/+4/+5/+4.
    anchors: {
        1: {
            ac: 10 + 1 + 3 + (1 + 2), // Des +1 sotto il tetto +2, pelle +3, addestrato 1+2
            hp: 8 + (12 + 2) * 1,
            fortitude: 2 + (1 + 4), // Cos +2, esperto
            reflex: 1 + (1 + 2), // addestrato
            will: 1 + (1 + 4), // esperto
            perception: 1 + (1 + 4), // esperto
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // For +3, addestrato, nessuna potenza
            damage: '1d12+3',
        },
        5: {
            ac: 10 + 2 + 3 + (5 + 2) + 1, // Des +2 = tetto, addestrato, potenza +1
            hp: 8 + (12 + 3) * 5,
            fortitude: 3 + (5 + 4),
            reflex: 2 + (5 + 2),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5 (Brutality), potenza +1
            damage: '2d12+4', // striking, For +4, specializzazione non ancora (dal 7)
        },
        10: {
            ac: 10 + 2 + 3 + (10 + 2) + 1, // Des +3 ma tetto +2; armatura ancora addestrata (esperta dal 13)
            hp: 8 + (12 + 4) * 10,
            fortitude: 4 + (10 + 6) + 1, // maestro dal 7, resiliente +1
            reflex: 3 + (10 + 4) + 1, // esperto dal 9
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 4),
            classDC: 10 + 4 + (10 + 2), // esperto solo dall'11
            attack: 4 + (10 + 4) + 2,
            damage: '2d12+6', // striking, For +4, specializzazione esperto +2
        },
        20: {
            ac: 10 + 2 + 3 + (20 + 6) + 3, // tetto +2, maestro dal 19, potenza +3
            hp: 8 + (12 + 5) * 20,
            fortitude: 5 + (20 + 8) + 3, // leggendario dal 13
            reflex: 4 + (20 + 4) + 3, // esperto
            will: 4 + (20 + 6) + 3, // maestro dal 15
            perception: 4 + (20 + 6), // maestro dal 17
            classDC: 10 + 5 + (20 + 6), // maestro dal 19
            attack: 5 + (20 + 6) + 3, // maestro dal 13
            damage: '4d12+11', // major striking (4 dadi), For +5, specializzazione maggiore maestro 6
        },
    },
    skillAnchors: {
        // Pelle: Forza richiesta +2, For >= +3 in ogni livello, nessuna penalità
        1: { athletics: 3 + (1 + 2), acrobatics: 1 + (1 + 2), intimidation: 0 + (1 + 2), survival: 1 + (1 + 2), stealth: 1, arcana: 0 },
        5: { athletics: 4 + (5 + 4), acrobatics: 2 + (5 + 2), intimidation: 0 + (5 + 4), survival: 2 + (5 + 2), stealth: 2 },
        10: { athletics: 4 + (10 + 6), acrobatics: 3 + (10 + 4), intimidation: 0 + (10 + 4), survival: 3 + (10 + 2), stealth: 3 },
        20: { athletics: 5 + (20 + 8), acrobatics: 4 + (20 + 6), intimidation: 0 + (20 + 8), survival: 4 + (20 + 4), stealth: 4 },
    },
};

export default spec;
