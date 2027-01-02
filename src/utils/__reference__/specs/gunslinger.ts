/**
 * PG di riferimento: Pistolero (Gunslinger), umano, Des chiave, via del Vagabondo (Way of the Drifter), pistola a pietra focaia + armatura per livello.
 *
 * Fonte dei passi di rango e dei PF: Guns & Gears (Remastered), "Gunslinger" (INITIAL PROFICIENCIES, tabella GUNSLINGER ADVANCEMENT e testo dei
 * privilegi), `PF 2e - Guns & Gears (Remastered).txt` righe ~7016-7290. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armi (tabella Ranged Weapons ~10540-10561): Flintlock pistol (semplice, 1d4, gruppo Firearm), Arquebus (marziale, 1d8). Armature: Player Core,
 * cap. 6 (Leather ~21004, Studded leather ~21005, Breastplate ~21016).
 *
 * Armi da fuoco e balestre hanno gradi propri, più alti delle altre armi: esperto con semplici/marziali già al 1° (Initial Proficiencies),
 * maestro al 5° (Gunslinger Weapon Mastery), leggendario al 13° (Gunslinging Legend); avanzate T/E/M. Le altre armi (semplici, marziali, senz'armi)
 * T → E (5°) → M (13°). Nella spec: categoria = gradi generali, `weaponGroup.firearm` e `weaponGroup.crossbow` = gradi di armi da fuoco/balestre.
 * Una via (Way of the Drifter) dà l'abilità addestrata Acrobatics; niente scelta (il Pistolero dei dati sceglie tra Inganno e Intimidazione).
 * Slinger's Precision: +1d4 di precisione con le armi da fuoco non ripetitive (+1d6 dal 13°, Gunslinging Legend), +2 (+3) con le balestre.
 * Non copre: Initial Deed / Advanced / Greater Deed della via (azioni), Stubborn, Blast Dodger, Lead Constitution, Shootist's Edge (successo → critico
 * o CD maggiore), Gunslinging Legend (ignora la penalità di distanza oltre il primo incremento), talenti di classe.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather (Player Core ~21004): +1 / tetto +4 / penalità -1 / Forza +0
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Studded leather (~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Breastplate (~21016): +4 / tetto +1 / penalità -2 / Forza +3
const breastplate = { name: 'Breastplate', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3 } as const;
// Flintlock pistol (G&G ~10550): 1d4 perforante, gruppo Firearm, semplice, a distanza
const flintlockPistol = { name: 'Flintlock Pistol', category: 'simple', group: 'firearm', die: 4, kind: 'ranged' } as const;
// Arquebus (G&G ~10561), Kickback (~10491): +1 al danno e, con For inferiore a +2 senza supporto, −2 al tiro per colpire.
const arquebus = { name: 'Arquebus', category: 'martial', group: 'firearm', die: 8, kind: 'ranged', traits: ['kickback'] } as const;

// Gradi di armi da fuoco e balestre: semplici e marziali E (1°) → M (5°) → L (13°); avanzate T (1°) → E (5°) → M (13°)
const firearmRanks = {
    simple: [[1, 'E'], [5, 'M'], [13, 'L']],
    martial: [[1, 'E'], [5, 'M'], [13, 'L']],
    advanced: [[1, 'T'], [5, 'E'], [13, 'M']],
} as const;

const spec: ReferenceSpec = {
    id: 'gunslinger',
    className: 'Gunslinger',
    source: 'Guns & Gears (Remastered), Gunslinger (GUNSLINGER ADVANCEMENT)',
    ancestry: 'Human',
    key: 'dex',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Gunslinger: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['dex', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'dex', // "Dexterity"
        free: ['dex', 'con', 'wis', 'cha'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['dex', 'con', 'wis', 'cha'], 10: ['dex', 'con', 'wis', 'cha'], 15: ['dex', 'con', 'wis', 'cha'], 20: ['dex', 'con', 'wis', 'cha'] },
    },
    // Via del Vagabondo (dati: classSpecializationId 'way_drifter'): "Way Skill Acrobatics"
    classChoices: { classSpecializationId: 'way_drifter' },
    ranks: {
        perception: [[1, 'E'], [7, 'M'], [19, 'L']], // Initial; Perception Mastery (7th); Perception Legend (19th)
        fortitude: [[1, 'E'], [17, 'M']], // Initial; Lead Constitution (17th)
        reflex: [[1, 'E'], [11, 'M']], // Initial; Blast Dodger (11th)
        will: [[1, 'T'], [3, 'E']], // Initial; Stubborn (3rd)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial; Gunslinger Expertise (9th); Shootist's Edge (17th)
        armor: {
            // Initial: armatura leggera, media e senza armatura addestrate (pesante non elencata); Medium Armor Expertise (13th); Medium Armor Mastery (19th)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [[1, 'T'], [13, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Armi che NON sono da fuoco/balestre: semplici, marziali, senz'armi addestrate; Gunslinger Weapon Mastery (5th) esperto; Gunslinging Legend (13th) maestro
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
        weaponGroup: { firearm: firearmRanks, crossbow: firearmRanks },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    // Slinger's Precision con le armi da fuoco: un dado di precisione dal 1° livello (d4, d6 dal 13°)
    precision: { dice: [[1, 1]], die: [[1, 4], [13, 6]] },
    skills: {
        // "Trained in one or more skills determined by your gunslinger's way (Acrobatics); 3 plus your Intelligence modifier" (Int +0)
        trained: ['Acrobatics', 'Stealth', 'Athletics', 'Survival'],
        manualTraining: ['Stealth', 'Athletics', 'Survival'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"
        increases: { 3: 'Acrobatics', 5: 'Stealth', 7: 'Acrobatics', 9: 'Athletics', 11: 'Stealth', 13: 'Survival', 15: 'Acrobatics', 17: 'Athletics', 19: 'Stealth' },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...flintlockPistol, potency: 0, striking: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 }, weapon: { ...flintlockPistol, potency: 1, striking: 1 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 }, weapon: { ...flintlockPistol, potency: 2, striking: 1 } },
        20: { armor: { ...breastplate, potency: 3, resilient: 3 }, weapon: { ...arquebus, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Des+3 Cos+2 Sag+1 Car+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Int +0.
    // Colpire: arma a distanza = Des + competenza di armi da fuoco (E al 1°, M al 5°, L al 13°) + potenza. Danno: nessuna For a distanza.
    anchors: {
        1: {
            ac: 10 + 3 + 1 + (1 + 2), // Des +3 (tetto +4), cuoio +1, addestrato 1+2
            hp: 8 + (8 + 2) * 1,
            fortitude: 2 + (1 + 4), // Cos +2, esperto
            reflex: 3 + (1 + 4),
            will: 1 + (1 + 2), // Sag +1, addestrato
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 4) + 0, // pistola: esperto con le armi da fuoco, nessuna potenza
            damage: '1d4',
            precisionDice: 1,
            precisionDie: 4, // d4 con le armi da fuoco
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +4 ma tetto +3, cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (8 + 3) * 5,
            fortitude: 3 + (5 + 4),
            reflex: 4 + (5 + 4),
            will: 2 + (5 + 4), // esperto dal 3
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 6) + 1, // maestro con le armi da fuoco dal 5, potenza +1
            damage: '2d4', // striking; specializzazione non ancora (dal 7)
            precisionDice: 1,
            precisionDie: 4,
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // armatura ancora addestrata (esperta dal 13)
            hp: 8 + (8 + 4) * 10,
            fortitude: 4 + (10 + 4) + 1, // resiliente +1
            reflex: 4 + (10 + 4) + 1, // maestro solo dall'11
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 6), // maestro dal 7
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 6) + 2,
            damage: '2d4+3', // striking, specializzazione maestro +3
            precisionDice: 1,
            precisionDie: 4,
        },
        20: {
            ac: 10 + 1 + 4 + (20 + 6) + 3, // tetto +1, corsaletto +4, armatura media maestra dal 19, potenza +3
            hp: 8 + (8 + 5) * 20,
            fortitude: 5 + (20 + 6) + 3, // maestro dal 17
            reflex: 5 + (20 + 6) + 3, // maestro dall'11
            will: 4 + (20 + 4) + 3, // resta esperto
            perception: 4 + (20 + 8), // leggendario dal 19
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
            attack: 5 + (20 + 8) + 3 - 2, // Des +5, leggendario, potenza +3, Contraccolpo con For +0
            damage: '4d8+9', // major striking, specializzazione maggiore leggendario 8 e Contraccolpo 1
            precisionDice: 1,
            precisionDie: 6, // d6 dal 13° (Gunslinging Legend)
        },
    },
    // Penalità armatura (For +0): cuoio (For +0) nessuna; cuoio borchiato (For +1) -1 a For/Des; corsaletto (For +3): -2.
    skillAnchors: {
        1: { acrobatics: 3 + (1 + 2), stealth: 3 + (1 + 2), athletics: 0 + (1 + 2) },
        5: { acrobatics: 4 + (5 + 4) - 1, stealth: 4 + (5 + 4) - 1, athletics: 0 + (5 + 2) - 1, survival: 2 + (5 + 2) },
        10: { acrobatics: 4 + (10 + 6) - 1, stealth: 4 + (10 + 4) - 1, athletics: 0 + (10 + 4) - 1, survival: 3 + (10 + 2) }, // Sopravvivenza esperta dal 13°
        20: { acrobatics: 5 + (20 + 8) - 2, stealth: 5 + (20 + 8) - 2, athletics: 0 + (20 + 6) - 2, survival: 4 + (20 + 4) },
    },
};

export default spec;
