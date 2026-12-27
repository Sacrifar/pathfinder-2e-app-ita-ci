/**
 * PG di riferimento: Guardiano (Guardian), umano, For chiave, spada lunga + armatura pesante per livello.
 *
 * Fonte dei passi di rango e dei PF: Battlecry!, "Guardian" (INITIAL PROFICIENCIES, tabella GUARDIAN ADVANCEMENT e testo dei privilegi),
 * `PF 2e - Battlecry!.txt` righe ~2243-2480. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Half plate e Full plate ~21017-21019, Longsword ~21405).
 * Attenzione: la Specializzazione nelle armi del Guardiano è all'11° livello (non al 7°) e la maggiore al 17° (non al 15°); i gradi
 * dell'armatura media e pesante crescono col Guardiano (E 5°, M 11°, L 15°), quelli di armatura leggera/senza armatura più tardi (E 11°, M 15°).
 * Non copre: Guardian's Armor (resistenza ai danni fisici = 1 + metà livello, non è una statistica della scheda), Sure-Footed (10°: niente
 * penalità alla CA da Maldestro con armatura media/pesante; con Maldestro 0 non cambia nessun numero), Guardian Mastery (19°, bonus oggetto
 * dell'armatura alla CA al posto della Des nei TS Riflessi contro effetti ad area: situazionale), Tough to Kill / Ever Ready (reazioni).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Half plate (Player Core ~21019): +5 / tetto +1 / penalità -3 / Forza +3
const halfPlate = { name: 'Half Plate', category: 'heavy', acBonus: 5, dexCap: 1, checkPenalty: -3, strengthMod: 3 } as const;
// Full plate (~21020): +6 / tetto +0 / penalità -3 / Forza +4, tratto Bulwark
const fullPlate = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4 } as const;
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'guardian',
    className: 'Guardian',
    source: 'Battlecry!, Guardian (GUARDIAN ADVANCEMENT)',
    ancestry: 'Human',
    key: 'str',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 12, // Guardian: "12 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "Strength"
        free: ['str', 'con', 'dex', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'con', 'dex', 'wis'], 10: ['str', 'con', 'dex', 'wis'], 15: ['str', 'con', 'dex', 'wis'], 20: ['str', 'con', 'dex', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [7, 'E']], // Initial; Reaction Time (7th)
        fortitude: [[1, 'E'], [9, 'M']], // Initial; Battle Hardened (9th)
        reflex: [[1, 'T'], [7, 'E']], // Initial; Reflex Expertise (7th)
        will: [[1, 'E'], [17, 'M']], // Initial; Unyielding Resolve (17th)
        classDC: [[1, 'T'], [9, 'E'], [19, 'M']], // Initial; Guardian Expertise (9th); Guardian Mastery (19th)
        armor: {
            // Initial: tutte le armature e senza armatura addestrate. Medio/pesante: Unbreakable Expertise (5th), Unbreakable Mastery (11th),
            // Unbreakable Legend (15th). Leggero/senza armatura: Unbreakable Mastery (11th) esperto, Unbreakable Legend (15th) maestro
            unarmored: [[1, 'T'], [11, 'E'], [15, 'M']],
            light: [[1, 'T'], [11, 'E'], [15, 'M']],
            medium: [[1, 'T'], [5, 'E'], [11, 'M'], [15, 'L']],
            heavy: [[1, 'T'], [5, 'E'], [11, 'M'], [15, 'L']],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrati; Weapon Expertise (5th); Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (11th), Greater Weapon Specialization (17th)
    specialization: { from: 11, greaterFrom: 17 },
    skills: {
        // "Trained in Athletics; 3 plus your Intelligence modifier" (Int +0)
        trained: ['Athletics', 'Intimidation', 'Survival', 'Acrobatics'],
        manualTraining: ['Intimidation', 'Survival', 'Acrobatics'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"
        increases: { 3: 'Athletics', 5: 'Intimidation', 7: 'Athletics', 9: 'Survival', 11: 'Intimidation', 13: 'Survival', 15: 'Athletics', 17: 'Acrobatics', 19: 'Intimidation' },
    },
    gear: {
        1: { armor: { ...halfPlate, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...halfPlate, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...halfPlate, potency: 1, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...fullPlate, potency: 3, resilient: 3 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Cos+2 Des+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. Int e Car +0.
    anchors: {
        1: {
            ac: 10 + 1 + 5 + (1 + 2), // Des +1 (tetto +1), mezza armatura +5, addestrato 1+2
            hp: 8 + (12 + 2) * 1,
            fortitude: 2 + (1 + 4), // Cos +2, esperto
            reflex: 1 + (1 + 2), // addestrato
            will: 1 + (1 + 4),
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // For +3, addestrato, nessuna potenza
            damage: '1d8+3',
        },
        5: {
            ac: 10 + 1 + 5 + (5 + 4) + 1, // tetto +1, armatura pesante esperta dal 5, potenza +1
            hp: 8 + (12 + 3) * 5,
            fortitude: 3 + (5 + 4),
            reflex: 2 + (5 + 2),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d8+4', // striking, For +4; specializzazione non ancora (dall'11)
        },
        10: {
            ac: 10 + 1 + 5 + (10 + 4) + 1, // armatura pesante ancora esperta (maestra dall'11)
            hp: 8 + (12 + 4) * 10,
            fortitude: 4 + (10 + 6) + 1, // maestro dal 9, resiliente +1
            reflex: 3 + (10 + 4) + 1, // esperto dal 7
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 4), // esperto dal 7
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d8+4', // striking, For +4, specializzazione non ancora (dall'11)
        },
        20: {
            ac: 10 + 0 + 6 + (20 + 8) + 3, // tetto +0, piena +6, armatura pesante leggendaria dal 15, potenza +3
            hp: 8 + (12 + 5) * 20,
            fortitude: 5 + (20 + 6) + 3,
            reflex: 4 + (20 + 4) + 3, // resta esperto
            will: 4 + (20 + 6) + 3, // maestro dal 17
            perception: 4 + (20 + 4), // resta esperto
            classDC: 10 + 5 + (20 + 6), // maestro dal 19
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d8+11', // major striking, For +5, specializzazione maggiore maestro 6
        },
    },
    // Penalità armatura: mezza armatura (For +3) e armatura piena (For +4): For +3 e +4/+5 della scheda raggiungono la soglia in ogni livello di prova,
    // nessuna penalità alle prove.
    skillAnchors: {
        1: { athletics: 3 + (1 + 2), intimidation: 0 + (1 + 2), survival: 1 + (1 + 2), acrobatics: 1 + (1 + 2) },
        5: { athletics: 4 + (5 + 4), intimidation: 0 + (5 + 4), survival: 2 + (5 + 2), acrobatics: 2 + (5 + 2) },
        10: { athletics: 4 + (10 + 6), intimidation: 0 + (10 + 4), survival: 3 + (10 + 4), acrobatics: 3 + (10 + 2) },
        20: { athletics: 5 + (20 + 8), intimidation: 0 + (20 + 8), survival: 4 + (20 + 6), acrobatics: 4 + (20 + 4) },
    },
};

export default spec;
