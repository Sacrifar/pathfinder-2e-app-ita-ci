/**
 * PG di riferimento (L5-7a): Taumaturgo (Thaumaturge), umano, Car chiave, primo strumento (implemento) Amuleto, spada lunga + armatura leggera
 * per livello.
 *
 * Fonte dei passi di rango e dei PF: Remaster, `PF 2e - Dark Archive (Remastered).txt` cap. "Thaumaturge": INITIAL PROFICIENCIES (~2085-2130),
 * tabella THAUMATURGE ADVANCEMENT (~2160-2200) e testo dei privilegi (~2290-2480). Nessun valore viene da classProgressions /
 * classAbilityProgressions / JSON Foundry. Armature e arma: Player Core, cap. 6 "Equipment" (come lo spec Investigatore; Longsword ~21405).
 *
 * Passi di rango (testo dei privilegi): Reflex Expertise 3rd; Weapon Expertise 5th (semplici, marziali, senz'armi → esperto);
 * Disciplined Mind 7th (Will → maestro); Weapon Specialization 7th; Intensify Vulnerability / Perception Expertise 9th (Percezione → maestro);
 * Thaumaturgic Expertise 9th (CD di classe → esperto, più un aumento di abilità extra solo in Arcano, Natura, Occultismo o Religione);
 * Medium Armor Expertise 11th (leggera, media, senza armatura → esperto); Perfected Mind 13th (Will → leggendario); Weapon Mastery 13th;
 * Earned Resilience 15th (Tempra → maestro); Greater Weapon Specialization 15th; Thaumaturgic Mastery 17th (CD di classe → maestro, più un secondo
 * aumento extra); Medium Armor Mastery 19th (leggera, media, senza armatura → maestro). Esoteric Lore (Car): addestrata al 1°, esperta al 3°, maestra al 7°,
 * leggendaria al 15°. Nessun incantesimo: nessun grado leggendario né maestro negli incantesimi (la scheda non li usa).
 * Numeri propri della classe: antitesi personale (Exploit Vulnerability) = 2 + metà del livello.
 *
 * Non copre (non sono numeri della scheda base): Implement's Empowerment (+2 per dado di danno dell'arma, solo impugnando lo strumento con
 * una mano e senza altro in mano), Exploit Vulnerability (prova di Esoteric Lore, debolezza), benefici dell'implemento (es. Amuleto: +2 di stato
 * a CA e tiri salvezza contro il bersaglio, solo situazionale), secondo e terzo strumento (5° e 15° livello: nessun numero fisso sulla scheda).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather (Player Core ~21004): +1 / tetto +4 / penalità -1 / Forza +0
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Studded leather (~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Chain shirt (~21008): +2 / tetto +3 / penalità -1 / Forza +1, tratti Flexible e Noisy
const chainShirt = { name: 'Chain Shirt', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1, traits: ['flexible', 'noisy'] } as const;
// Longsword (~21405): 1d8 tagliente, gruppo Sword, marziale
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'thaumaturge',
    className: 'Thaumaturge',
    source: 'Dark Archive (Remastered), Thaumaturge (THAUMATURGE ADVANCEMENT)',
    ancestry: 'Human',
    key: 'cha',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Thaumaturge: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['cha', 'str'], // Umano: due aumenti liberi
        background: [],
        class: 'cha', // "an attribute boost to Charisma"
        free: ['cha', 'con', 'dex', 'int'], // "four free boosts to different attribute modifiers"
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"; Car +4 poi mezzi aumenti
        levelUp: { 5: ['cha', 'con', 'dex', 'wis'], 10: ['cha', 'con', 'dex', 'wis'], 15: ['cha', 'con', 'dex', 'wis'], 20: ['cha', 'con', 'dex', 'wis'] },
    },
    // Primo strumento: Amuleto (id Foundry di class-features/thaumaturge/amulet.json). Aumenti di abilità extra di Thaumaturgic Expertise (9°) e Mastery (17°)
    classChoices: {
        classSpecializationId: 'PoclGJ7BCEyIuqJe',
        thaumaturgeImplements: { implements: [], extraSkillIncreases: ['Nature', 'Arcana'] },
    },
    ranks: {
        perception: [[1, 'E'], [9, 'M']], // Initial: expert; Perception Expertise (9th)
        fortitude: [[1, 'E'], [15, 'M']], // Initial: expert; Earned Resilience (15th)
        reflex: [[1, 'T'], [3, 'E']], // Initial: trained; Reflex Expertise (3rd)
        will: [[1, 'E'], [7, 'M'], [13, 'L']], // Initial: expert; Disciplined Mind (7th); Perfected Mind (13th)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial: trained; Thaumaturgic Expertise (9th); Thaumaturgic Mastery (17th)
        armor: {
            // Initial: armatura leggera, media e senza armatura addestrate; Medium Armor Expertise (11th); Medium Armor Mastery (19th)
            unarmored: [[1, 'T'], [11, 'E'], [19, 'M']],
            light: [[1, 'T'], [11, 'E'], [19, 'M']],
            medium: [[1, 'T'], [11, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrate; Weapon Expertise (5th); Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        // "Trained in Arcana, Nature, Occultism, and Religion" + "3 plus your Intelligence modifier" (Int +1: quattro). Scelte del PG-tipo: Inganno, Diplomazia, Intimidazione, Medicina
        trained: ['Arcana', 'Nature', 'Occultism', 'Religion', 'Deception', 'Diplomacy', 'Intimidation', 'Medicine'],
        manualTraining: ['Deception', 'Diplomacy', 'Intimidation', 'Medicine'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": maestro dal 7, leggendario dal 15
        increases: { 3: 'Occultism', 5: 'Diplomacy', 7: 'Occultism', 9: 'Arcana', 11: 'Religion', 13: 'Diplomacy', 15: 'Occultism', 17: 'Deception', 19: 'Intimidation' },
        // L5-7a: aumenti di abilità extra di Thaumaturgic Expertise (9°: Natura) e Thaumaturgic Mastery (17°: Arcano), solo Arcano/Natura/Occultismo/Religione
        extraIncreases: { 9: 'Nature', 17: 'Arcana' },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...chainShirt, potency: 3, resilient: 3 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Car+3 For+1 Des+1 Cos+1 Int+1 Sag+0; L5 Car+4 Cos+2 Des+2 Sag+1;
    // L10 Car+4 (mezzo aumento) Cos+3 Des+3 Sag+2; L20 Car+5 Cos+4 Des+4 Sag+4 (For e Int restano +1).
    anchors: {
        1: {
            ac: 10 + 1 + 1 + (1 + 2), // Des +1, cuoio +1, addestrato
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 1 + (1 + 2), // Des +1, addestrato
            will: 0 + (1 + 4), // Sag +0, esperto
            perception: 0 + (1 + 4), // esperto
            classDC: 10 + 3 + (1 + 2), // chiave Car +3
            attack: 1 + (1 + 2) + 0, // For +1, addestrato, nessuna potenza
            damage: '1d8+1', // For +1
        },
        5: {
            ac: 10 + 2 + 2 + (5 + 2) + 1, // Des +2 (tetto +3), cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 2 + (5 + 4), // esperto dal 3
            will: 1 + (5 + 4),
            perception: 1 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 1 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d8+1', // striking, For +1, specializzazione non ancora (dal 7)
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // Des +3 (tetto +3), armatura ancora addestrata (esperta dall'11), potenza +1
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // resiliente +1
            reflex: 3 + (10 + 4) + 1,
            will: 2 + (10 + 6) + 1, // maestro dal 7
            perception: 2 + (10 + 6), // maestro dal 9
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 1 + (10 + 4) + 2,
            damage: '2d8+3', // striking, For +1, specializzazione esperto +2
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 6) + 3, // tetto +3, camicia di maglia +2, armatura leggera maestra dal 19, potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 6) + 3, // maestro dal 15
            reflex: 4 + (20 + 4) + 3, // resta esperto
            will: 4 + (20 + 8) + 3, // leggendario dal 13
            perception: 4 + (20 + 6), // maestro dal 9
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
            attack: 1 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d8+7', // major striking (4 dadi), For +1, specializzazione maggiore maestro 6
        },
    },
    // Penalità armatura: For +1 ≥ requisito di cuoio e cuoio borchiato (+0, +1): nessuna; camicia di maglia (For +1, Flexible, Noisy): niente penalità ad Acrobazia
    // e Atletica, -1 a Furtività (Noisy), nessuna a Furto (For +1 ≥ +1).
    skillAnchors: {
        1: { arcana: 1 + (1 + 2), nature: 0 + (1 + 2), occultism: 1 + (1 + 2), religion: 0 + (1 + 2), deception: 3 + (1 + 2), diplomacy: 3 + (1 + 2), intimidation: 3 + (1 + 2), medicine: 0 + (1 + 2), stealth: 1, acrobatics: 1, athletics: 1, society: 1, performance: 3 },
        5: { arcana: 1 + (5 + 2), nature: 1 + (5 + 2), occultism: 1 + (5 + 4), religion: 1 + (5 + 2), deception: 4 + (5 + 2), diplomacy: 4 + (5 + 4), intimidation: 4 + (5 + 2), medicine: 1 + (5 + 2), stealth: 2, acrobatics: 2 },
        10: { arcana: 1 + (10 + 4), nature: 2 + (10 + 4), occultism: 1 + (10 + 6), religion: 2 + (10 + 2), deception: 4 + (10 + 2), diplomacy: 4 + (10 + 4), intimidation: 4 + (10 + 2), medicine: 2 + (10 + 2), stealth: 3, acrobatics: 3 },
        20: { arcana: 1 + (20 + 6), nature: 4 + (20 + 4), occultism: 1 + (20 + 8), religion: 4 + (20 + 4), deception: 5 + (20 + 4), diplomacy: 5 + (20 + 6), intimidation: 5 + (20 + 4), medicine: 4 + (20 + 2), stealth: 4 - 1, acrobatics: 4 },
    },
};

export default spec;
