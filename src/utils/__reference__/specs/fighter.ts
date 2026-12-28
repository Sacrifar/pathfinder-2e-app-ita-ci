/**
 * PG di riferimento: Guerriero (Fighter), umano, For chiave, spada lunga + armatura per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core, cap. 3 "Fighter" (tabella FIGHTER ADVANCEMENT e testo dei privilegi),
 * `PF 2e - Player Core.txt` righe ~10700-11000. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Chain mail riga ~21015, Full plate ~21021, Longsword ~21405).
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-1a).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Chain mail: tratti "Flexible, noisy" (Player Core riga ~21015; definizioni ~20954-20960)
const chainMail = { name: 'Chain Mail', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3, traits: ['flexible', 'noisy'] } as const;
const fullPlate = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4 } as const;
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'fighter',
    className: 'Fighter',
    source: 'Player Core, Fighter (FIGHTER ADVANCEMENT)',
    ancestry: 'Human',
    key: 'str',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Fighter: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "Strength or Dexterity"
        free: ['str', 'dex', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'dex', 'con', 'wis'], 10: ['str', 'dex', 'con', 'wis'], 15: ['str', 'dex', 'con', 'wis'], 20: ['str', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'E'], [7, 'M']], // Initial proficiencies; Battlefield Surveyor (7th)
        fortitude: [[1, 'E'], [9, 'M']], // Initial; Battle Hardened (9th)
        reflex: [[1, 'E'], [15, 'M']], // Initial; Tempered Reflexes (15th)
        will: [[1, 'T'], [3, 'E']], // Initial; Bravery (3rd)
        classDC: [[1, 'T'], [11, 'E'], [19, 'M']], // Initial; Fighter Expertise (11th); Versatile Legend (19th)
        armor: {
            // Initial (tutte le armature + senza armatura addestrato); Armor Expertise (11th); Armor Mastery (17th)
            unarmored: [[1, 'T'], [11, 'E'], [17, 'M']],
            light: [[1, 'T'], [11, 'E'], [17, 'M']],
            medium: [[1, 'T'], [11, 'E'], [17, 'M']],
            heavy: [[1, 'T'], [11, 'E'], [17, 'M']],
        },
        weapon: {
            // Initial (semplici, marziali, senza armi esperto; avanzate addestrato); Weapon Legend (13th); Versatile Legend (19th)
            simple: [[1, 'E'], [13, 'M'], [19, 'L']],
            martial: [[1, 'E'], [13, 'M'], [19, 'L']],
            unarmed: [[1, 'E'], [13, 'M'], [19, 'L']],
            advanced: [[1, 'T'], [13, 'E'], [19, 'M']],
        },
        // Fighter Weapon Mastery (5th): maestro nel gruppo scelto (avanzate: esperto); Weapon Legend (13th): leggendario nel gruppo (avanzate: maestro)
        weaponGroup: {
            sword: {
                simple: [[5, 'M'], [13, 'L']], martial: [[5, 'M'], [13, 'L']], unarmed: [[5, 'M'], [13, 'L']],
                advanced: [[5, 'E'], [13, 'M']],
            },
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        trained: ['Athletics', 'Acrobatics', 'Intimidation', 'Survival'],
        classChoice: 'Athletics', // "Trained in your choice of Acrobatics or Athletics"
        manualTraining: ['Acrobatics', 'Intimidation', 'Survival'], // "3 plus your Intelligence modifier" (Int +0)
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"
        increases: { 3: 'Athletics', 5: 'Intimidation', 7: 'Athletics', 9: 'Acrobatics', 11: 'Intimidation', 13: 'Survival', 15: 'Athletics', 17: 'Acrobatics', 19: 'Intimidation' },
    },
    classChoices: { fighterWeaponGroup: 'sword' },
    gear: {
        1: { armor: { ...chainMail, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...chainMail, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...chainMail, potency: 1, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...fullPlate, potency: 3, resilient: 3 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 1 + 4 + (1 + 2), // Des +2 con tetto +1, maglia +4, addestrato 1+2
            hp: 8 + (10 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 4),
            will: 1 + (1 + 2), // addestrato
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 4) + 0, // For +3, esperto, nessuna potenza
            damage: '1d8+3',
        },
        5: {
            ac: 10 + 1 + 4 + (5 + 2) + 1, // tetto +1, addestrato, potenza +1
            hp: 8 + (10 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 3 + (5 + 4),
            will: 2 + (5 + 4), // esperto dal 3
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 6) + 1, // maestro con le spade (Padronanza), potenza +1
            damage: '2d8+4', // striking, For +4, specializzazione non ancora (dal 7)
        },
        10: {
            ac: 10 + 1 + 4 + (10 + 2) + 1, // armatura ancora addestrata (esperta dall'11)
            hp: 8 + (10 + 3) * 10,
            fortitude: 3 + (10 + 6) + 1, // maestro dal 9, resiliente +1
            reflex: 4 + (10 + 4) + 1,
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 6), // Sag +3, maestro dal 7
            classDC: 10 + 4 + (10 + 2),
            attack: 4 + (10 + 6) + 2,
            damage: '2d8+7', // striking, For +4, specializzazione maestro +3
        },
        20: {
            ac: 10 + 0 + 6 + (20 + 6) + 3, // tetto +0, piena +6, maestro dal 17, potenza +3
            hp: 8 + (10 + 4) * 20,
            fortitude: 4 + (20 + 6) + 3,
            reflex: 5 + (20 + 6) + 3,
            will: 4 + (20 + 4) + 3, // resta esperto
            perception: 4 + (20 + 6),
            classDC: 10 + 5 + (20 + 6), // maestro dal 19
            attack: 5 + (20 + 8) + 3, // leggendario con le spade dal 13
            damage: '4d8+13', // major striking (4 dadi), For +5, specializzazione maggiore leggendario 8
        },
    },
    skillAnchors: {
        // Furtività con la cotta di maglia (Noisy): penalità -2 anche con For +3 o più; la piena (L20) non è rumorosa e For +5 ≥ +4
        1: { athletics: 3 + 3, acrobatics: 2 + 3, intimidation: 0 + 3, survival: 1 + 3, stealth: 2 - 2, arcana: 0 },
        5: { athletics: 4 + (5 + 4), acrobatics: 3 + (5 + 2), intimidation: 0 + (5 + 4), survival: 2 + (5 + 2), stealth: 3 - 2 },
        10: { athletics: 4 + (10 + 6), acrobatics: 4 + (10 + 4), intimidation: 0 + (10 + 4), survival: 3 + (10 + 2), stealth: 4 - 2 },
        20: { athletics: 5 + (20 + 8), acrobatics: 5 + (20 + 6), intimidation: 0 + (20 + 8), survival: 4 + (20 + 4), stealth: 5 },
    },
};

export default spec;
