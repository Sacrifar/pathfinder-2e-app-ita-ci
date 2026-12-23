/**
 * PG di riferimento: Campione (Champion), umano, For chiave, armatura pesante + spada lunga (arma preferita di Iomedae) per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core 2, cap. "Champion" (tabella CHAMPION ADVANCEMENT e testo dei privilegi),
 * `01_PF2R - Player Core 2.txt` righe ~5420-5710. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Half plate riga ~21020, Full plate ~21021, Longsword ~21405).
 * Divinità: Iomedae (Player Core, riga ~3290): Fonte divina "heal", santificazione "deve essere santa", arma preferita spada lunga,
 * abilità divina Intimidazione, quindi Mani Salvifiche (Lay on Hands) come incantesimo di devozione.
 *
 * Scelte di progetto:
 * - Causa: Giustizia (Justice). Non cambia nessun numero (la reazione del Campione non è nei numeri di scheda).
 * - Caratteristica chiave = FORZA; l'incantesimo di devozione usa CARISMA ("Your spellcasting attribute is Charisma").
 * - Armatura pesante: Half plate (For +3, tetto +1) fino a L10, Full plate (For +4, tetto +0) a L20. For non scende mai sotto la
 *   soglia dell'armatura (+3 e +4), quindi nessuna penalità alle prove (quel caso è coperto dal Guerriero e da buildReference.test).
 * - Il Campione non sceglie la santificazione a mano: Iomedae è "must be holy".
 * - Spada lunga: è arma marziale (nessun ritocco di Arma devozionale: vale solo per armi semplici / senz'armi d4).
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-1a).
 */
import type { ReferenceSpec } from '../referenceSpec';
import type { Character } from '../../../types';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../../../data/classSpecializations';

// Half plate: Player Core riga ~21020 (pesante, +5, tetto +1, penalità -3, Forza +3)
const halfPlate = { name: 'Half Plate', category: 'heavy', acBonus: 5, dexCap: 1, checkPenalty: -3, strengthMod: 3 } as const;
// Full plate: Player Core riga ~21021 (pesante, +6, tetto +0, penalità -3, Forza +4)
const fullPlate = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4 } as const;
// Longsword: Player Core riga ~21405 (marziale, gruppo spada, 1d8 S)
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'champion',
    className: 'Champion',
    source: 'Player Core 2, Champion (CHAMPION ADVANCEMENT)',
    ancestry: 'Human',
    key: 'str',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Champion: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "Strength or Dexterity"
        free: ['str', 'dex', 'wis', 'cha'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'con', 'wis', 'cha'], 10: ['str', 'con', 'wis', 'cha'], 15: ['str', 'con', 'wis', 'cha'], 20: ['str', 'con', 'wis', 'cha'] },
    },
    ranks: {
        perception: [[1, 'T'], [11, 'E']], // Initial: Trained; Perception Expertise (11th)
        fortitude: [[1, 'E'], [9, 'M']], // Initial: Expert; Sacred Body (9th)
        reflex: [[1, 'T'], [9, 'E']], // Initial: Trained; Reflex Expertise (9th)
        will: [[1, 'E'], [11, 'M']], // Initial: Expert; Divine Will (11th)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial; Champion Expertise (9th); Champion Mastery (17th)
        armor: {
            // Initial: addestrato in tutte le armature e senza armatura; Armor Expertise (7th); Armor Mastery (13th); Legendary Armor (17th)
            unarmored: [[1, 'T'], [7, 'E'], [13, 'M'], [17, 'L']],
            light: [[1, 'T'], [7, 'E'], [13, 'M'], [17, 'L']],
            medium: [[1, 'T'], [7, 'E'], [13, 'M'], [17, 'L']],
            heavy: [[1, 'T'], [7, 'E'], [13, 'M'], [17, 'L']],
        },
        weapon: {
            // Initial: semplici, marziali e senz'armi addestrato (avanzate no); Weapon Expertise (5th); Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
        // Initial: spell attack e spell DC addestrati; Champion Expertise (9th): esperti; Champion Mastery (17th): maestri
        spell: [[1, 'T'], [9, 'E'], [17, 'M']],
    },
    spellAbility: 'cha', // "Your spellcasting attribute is Charisma"
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        // Religione fissa + abilità divina di Iomedae (Intimidazione) + "2 plus your Intelligence modifier" (Int +0)
        trained: ['Religion', 'Intimidation', 'Athletics', 'Diplomacy'],
        manualTraining: ['Athletics', 'Diplomacy'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"; maestro dal 7, leggendario dal 15
        increases: { 3: 'Athletics', 5: 'Religion', 7: 'Athletics', 9: 'Diplomacy', 11: 'Intimidation', 13: 'Religion', 15: 'Athletics', 17: 'Diplomacy', 19: 'Religion' },
    },
    gear: {
        1: { armor: { ...halfPlate, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...halfPlate, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...halfPlate, potency: 1, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...fullPlate, potency: 3, resilient: 3 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Divinità e causa: gli id si cercano per nome nei dati (come la UI); "deity-iomedae" è l'id del catalogo divinità
    prepare: (character: Character): Character => {
        const cause = CLASS_SPECIALIZATIONS_BY_NAME['Champion']?.flatMap(t => t.options).find(s => s.name === 'Justice');
        if (!cause) throw new Error('Causa "Justice" non trovata nei dati');
        return { ...character, deityId: 'deity-iomedae', classSpecializationId: cause.id, sanctification: 'holy' };
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Des+1 Cos+1 Sag+1 Car+1; L5 +4/+1/+2/+2/+2; L10 +4/+1/+3/+3/+3; L20 +5/+1/+4/+4/+4.
    anchors: {
        1: {
            ac: 10 + 1 + 5 + (1 + 2), // Des +1 = tetto +1, mezza armatura +5, addestrato 1+2
            hp: 8 + (10 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 1 + (1 + 2), // addestrato
            will: 1 + (1 + 4), // esperto
            perception: 1 + (1 + 2), // addestrato
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // For +3, addestrato, nessuna potenza
            damage: '1d8+3',
            spellDC: 10 + 1 + (1 + 2), // Car +1, addestrato
            spellAttack: 1 + (1 + 2),
        },
        5: {
            ac: 10 + 1 + 5 + (5 + 2) + 1, // armatura ancora addestrata (esperta dal 7), potenza +1
            hp: 8 + (10 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 1 + (5 + 2),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5 (Weapon Expertise), potenza +1
            damage: '2d8+4', // striking, For +4, specializzazione non ancora (dal 7)
            spellDC: 10 + 2 + (5 + 2), // ancora addestrato (esperto dal 9)
            spellAttack: 2 + (5 + 2),
        },
        10: {
            ac: 10 + 1 + 5 + (10 + 4) + 1, // armatura esperta dal 7
            hp: 8 + (10 + 3) * 10,
            fortitude: 3 + (10 + 6) + 1, // maestro dal 9 (Sacred Body), resiliente +1
            reflex: 1 + (10 + 4) + 1, // esperto dal 9
            will: 3 + (10 + 4) + 1, // maestro solo dall'11
            perception: 3 + (10 + 2), // esperto solo dall'11
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d8+6', // striking, For +4, specializzazione esperto +2
            spellDC: 10 + 3 + (10 + 4), // esperto dal 9
            spellAttack: 3 + (10 + 4),
        },
        20: {
            ac: 10 + 0 + 6 + (20 + 8) + 3, // tetto +0, piena +6, leggendario dal 17, potenza +3
            hp: 8 + (10 + 4) * 20,
            fortitude: 4 + (20 + 6) + 3, // maestro
            reflex: 1 + (20 + 4) + 3, // esperto
            will: 4 + (20 + 6) + 3, // maestro dall'11
            perception: 4 + (20 + 4), // esperto dall'11
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
            attack: 5 + (20 + 6) + 3, // maestro dal 13
            damage: '4d8+11', // major striking (4 dadi), For +5, specializzazione maggiore maestro 6
            spellDC: 10 + 4 + (20 + 6), // maestro dal 17
            spellAttack: 4 + (20 + 6),
        },
    },
    skillAnchors: {
        // Mezza armatura (For +3) e piena (For +4) con For >= soglia a ogni livello: nessuna penalità alle prove di For/Des
        1: { athletics: 3 + (1 + 2), religion: 1 + (1 + 2), intimidation: 1 + (1 + 2), diplomacy: 1 + (1 + 2), stealth: 1, acrobatics: 1 },
        5: { athletics: 4 + (5 + 4), religion: 2 + (5 + 4), intimidation: 2 + (5 + 2), diplomacy: 2 + (5 + 2), stealth: 1 },
        10: { athletics: 4 + (10 + 6), religion: 3 + (10 + 4), intimidation: 3 + (10 + 2), diplomacy: 3 + (10 + 4), stealth: 1 },
        20: { athletics: 5 + (20 + 8), religion: 4 + (20 + 8), intimidation: 4 + (20 + 4), diplomacy: 4 + (20 + 6), stealth: 1 },
    },
};

export default spec;
