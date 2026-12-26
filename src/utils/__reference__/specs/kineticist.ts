/**
 * PG di riferimento (L5-8a): Cineticista (Kineticist), umano, Cos chiave, porta singola (Fuoco), armatura leggera per livello.
 *
 * Fonte dei passi di rango e dei PF: Rage of Elements, cap. 1 "Kineticist" (INITIAL PROFICIENCIES, KINETICIST ADVANCEMENT e testo dei
 * privilegi), `pdfcoffee.com_rage-of-elements-pdf-free.txt` righe ~660-1240. Nessun valore viene da classProgressions / classAbilityProgressions / Foundry.
 * Armature: Player Core, cap. 6 "Equipment" (Leather ~21004, Studded leather ~21005, Chain shirt ~21008).
 *
 * Passi di rango (testo dei privilegi): Will Expertise 3rd; Kinetic Durability 7th (Tempra → maestro); Kinetic Expertise 7th (CD di classe → esperto);
 * Perception Expertise 9th; Kinetic Quickness 11th (Riflessi → maestro); Weapon Expertise 11th (semplici, senz'armi → esperto);
 * Light Armor Expertise 13th (leggera, senza armatura → esperto); Weapon Specialization 13th; Greater Kinetic Durability 15th (Tempra → leggendaria);
 * Kinetic Mastery 15th (CD → maestro); Light Armor Mastery 19th; Kinetic Legend 19th (CD → leggendaria). Competenze iniziali: Percezione addestrata,
 * Tempra e Riflessi esperti, Volontà addestrata, Natura + "3 plus your Intelligence modifier" abilità, armi semplici e senz'armi (nessuna marziale),
 * armature leggere e senza armatura (nessuna media), CD di classe addestrata. Nessuna "Greater Weapon Specialization" nella tabella.
 * Non copre: porte (Single Gate: giunzione d'impulso, resistenza elementale), impulsi e Base Kinesis. L'attacco d'impulso (stesso grado e stessa
 * caratteristica della CD) e i dadi dell'Esplosione Elementale sono in `kineticistExtras.test.ts`.
 * Int +1 al 1° livello: 3 + Int = 4 abilità addestrate in più oltre a Natura; gli aumenti di Int al 5° (+1→+2), 10° (+2→+3) e 15° (+3→+4) ne
 * danno una a testa (al 20° è un mezzo aumento: Int 18→19).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather (Player Core ~21004): +1 / tetto +4 / penalità -1 / Forza +0
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Studded leather (~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Chain shirt (~21008): +2 / tetto +3 / penalità -1 / Forza +1, tratti Flexible e Noisy
const chainShirt = { name: 'Chain Shirt', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1, traits: ['flexible', 'noisy'] } as const;

const spec: ReferenceSpec = {
    id: 'kineticist',
    className: 'Kineticist',
    source: 'Rage of Elements, Kineticist (KINETICIST ADVANCEMENT)',
    ancestry: 'Human',
    key: 'con',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Kineticist: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['con', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'con', // "Constitution"
        free: ['con', 'dex', 'wis', 'int'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['con', 'dex', 'wis', 'int'], 10: ['con', 'dex', 'wis', 'int'], 15: ['con', 'dex', 'wis', 'int'], 20: ['con', 'dex', 'wis', 'int'] },
    },
    // Porta singola, elemento Fuoco (Foundry: `fire-gate`, _id PfeDtJBJdUun0THS): non cambia nessun numero della scheda
    classChoices: { classSpecializationId: 'PfeDtJBJdUun0THS', kineticistGateMode: 'single' },
    ranks: {
        perception: [[1, 'T'], [9, 'E']], // Initial: trained; Perception Expertise (9th)
        fortitude: [[1, 'E'], [7, 'M'], [15, 'L']], // Initial: expert; Kinetic Durability (7th); Greater Kinetic Durability (15th)
        reflex: [[1, 'E'], [11, 'M']], // Initial: expert; Kinetic Quickness (11th)
        will: [[1, 'T'], [3, 'E']], // Initial: trained; Will Expertise (3rd)
        classDC: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']], // Initial; Kinetic Expertise (7th); Kinetic Mastery (15th); Kinetic Legend (19th)
        armor: {
            // Initial: armatura leggera e senza armatura addestrate (media e pesante non elencate); Light Armor Expertise (13th); Light Armor Mastery (19th)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [],
            heavy: [],
        },
        weapon: {
            // Initial: armi semplici e senz'armi addestrate (nessuna marziale); Weapon Expertise (11th); nessuna padronanza
            simple: [[1, 'T'], [11, 'E']],
            martial: [],
            unarmed: [[1, 'T'], [11, 'E']],
            advanced: [],
        },
    },
    // Weapon Specialization (13th); nessuna versione maggiore nella tabella (greaterFrom oltre il 20° = mai)
    specialization: { from: 13, greaterFrom: 21 },
    skills: {
        // "Trained in Nature" + "3 plus your Intelligence modifier" (Int +1: quattro). Scelte del PG-tipo: nessuna abilità di For/Des
        trained: ['Nature', 'Arcana', 'Medicine', 'Survival', 'Occultism'],
        manualTraining: ['Arcana', 'Medicine', 'Survival', 'Occultism'],
        // Aumenti di Int (12 → 14 → 16 → 18 → 19): 5° (+1→+2), 10° (+2→+3) e 15° (+3→+4) un'abilità ciascuno; il 20° (18→19) è un mezzo aumento
        intBonus: { 5: ['Religion'], 10: ['Society'], 15: ['Diplomacy'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": maestro dal 7, leggendario dal 15
        increases: { 3: 'Nature', 5: 'Survival', 7: 'Nature', 9: 'Arcana', 11: 'Survival', 13: 'Medicine', 15: 'Nature', 17: 'Arcana', 19: 'Occultism' },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 } },
        20: { armor: { ...chainShirt, potency: 3, resilient: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Cos+3 Des+2 Sag+1 Int+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Car +0.
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2), // Des +2 (tetto +4), cuoio +1, addestrato 1+2
            hp: 8 + (8 + 3) * 1,
            fortitude: 3 + (1 + 4), // Cos +3, esperto
            reflex: 2 + (1 + 4), // Des +2, esperto
            will: 1 + (1 + 2), // Sag +1, addestrato
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // chiave Cos +3
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +3 (tetto +3), cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (8 + 4) * 5,
            fortitude: 4 + (5 + 4),
            reflex: 3 + (5 + 4),
            will: 2 + (5 + 4), // esperto dal 3
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // armatura ancora addestrata (esperta dal 13), potenza +1
            hp: 8 + (8 + 4) * 10,
            fortitude: 4 + (10 + 6) + 1, // maestro dal 7, resiliente +1
            reflex: 4 + (10 + 4) + 1, // esperto (maestro dall'11)
            will: 3 + (10 + 4) + 1, // esperto dal 3
            perception: 3 + (10 + 4), // esperto dal 9
            classDC: 10 + 4 + (10 + 4), // esperto dal 7
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 6) + 3, // tetto +3, camicia di maglia +2, armatura leggera maestra dal 19, potenza +3
            hp: 8 + (8 + 5) * 20,
            fortitude: 5 + (20 + 8) + 3, // leggendaria dal 15
            reflex: 5 + (20 + 6) + 3, // maestro dall'11
            will: 4 + (20 + 4) + 3, // resta esperto
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 8), // leggendaria dal 19
        },
    },
    // Abilità non di For/Des: nessuna penalità di armatura. Le altre non elencate = non addestrate.
    skillAnchors: {
        1: { nature: 1 + (1 + 2), arcana: 1 + (1 + 2), medicine: 1 + (1 + 2), survival: 1 + (1 + 2), occultism: 1 + (1 + 2) },
        5: { nature: 2 + (5 + 4), survival: 2 + (5 + 4), arcana: 2 + (5 + 2), medicine: 2 + (5 + 2), occultism: 2 + (5 + 2), religion: 2 + (5 + 2) },
        10: { nature: 3 + (10 + 6), survival: 3 + (10 + 4), arcana: 3 + (10 + 4), medicine: 3 + (10 + 2), occultism: 3 + (10 + 2), religion: 3 + (10 + 2), society: 3 + (10 + 2) },
        20: { nature: 4 + (20 + 8), survival: 4 + (20 + 6), arcana: 4 + (20 + 6), medicine: 4 + (20 + 4), occultism: 4 + (20 + 4), religion: 4 + (20 + 2), society: 4 + (20 + 2), diplomacy: 0 + (20 + 2) },
    },
};

export default spec;
