/**
 * PG di riferimento (L5-8a): Alchimista (Alchemist), umano, Int chiave, campo di ricerca predefinito, armatura leggera per livello.
 *
 * Fonte dei passi di rango e dei PF: Player Core 2, cap. 2 "Alchemist" (INITIAL PROFICIENCIES, ALCHEMIST ADVANCEMENT, testo dei privilegi),
 * `01_PF2R - Player Core 2.txt` righe ~3620-3845. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armature: Player Core, cap. 6 "Equipment" (Leather ~21004, Studded leather ~21005, Chain shirt ~21008).
 *
 * Passi di rango (testo dei privilegi): Alchemical Weapon Expertise 7th (semplici, bombe, senz'armi → esperto) e Will Expertise 7th;
 * Alchemical Expertise 9th (CD di classe → esperto); Perception Expertise 9th; Chemical Hardiness 11th (Tempra → maestro);
 * Medium Armor Expertise 13th (leggera, media, senza armatura → esperto); Weapon Specialization 13th; Alchemical Weapon Mastery 15th
 * (semplici, bombe, senz'armi → maestro); Explosion Dodger 15th (Riflessi → maestro); Alchemical Mastery 17th (CD di classe → maestro);
 * Medium Armor Mastery 19th. Non esiste "Greater Weapon Specialization" nella tabella ALCHEMIST ADVANCEMENT: solo +2/+3 per grado.
 * Competenze iniziali: Percezione addestrata, Tempra e Riflessi esperti, Volontà addestrata, Artigianato + "3 plus your Intelligence
 * modifier" abilità, armi semplici/bombe alchemiche/senz'armi, armature leggere/medie/senza armatura, CD di classe addestrata.
 *
 * Armi: l'Alchimista non ha nel PG-tipo un'arma "da tabella" con dado fisso (le bombe sono oggetti consumabili con dadi per tipo, vedi
 * `alchemistExtras.test.ts`): `gear.weapon` manca e il test generico salta colpire/danno. I gradi per categoria si controllano comunque.
 * Non copre (non sono numeri della scheda): campo di ricerca (Bomber/Chirurgo/Mutagenista/Tossicologo), formulario, mutageni, Quick Alchemy.
 * Int +3 al 1° livello: 3 + Int = 6 abilità addestrate in più oltre ad Artigianato; gli aumenti di Int al 5° (+3→+4) e al 15° (+4→+5) ne
 * danno una a testa (al 10° e al 20° è solo un mezzo aumento).
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather (Player Core ~21004): +1 / tetto +4 / penalità -1 / Forza +0
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Studded leather (~21005): +2 / tetto +3 / penalità -1 / Forza +1
const studdedLeather = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Chain shirt (~21008): +2 / tetto +3 / penalità -1 / Forza +1, tratti Flexible e Noisy
const chainShirt = { name: 'Chain Shirt', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1, traits: ['flexible', 'noisy'] } as const;

const spec: ReferenceSpec = {
    id: 'alchemist',
    className: 'Alchemist',
    source: 'Player Core 2, Alchemist (ALCHEMIST ADVANCEMENT)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Alchemist: "8 plus your Constitution Modifier"
    boosts: {
        ancestry: ['int', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "Intelligence"
        free: ['int', 'dex', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [9, 'E']], // Initial: trained; Perception Expertise (9th)
        fortitude: [[1, 'E'], [11, 'M']], // Initial: expert; Chemical Hardiness (11th)
        reflex: [[1, 'E'], [15, 'M']], // Initial: expert; Explosion Dodger (15th)
        will: [[1, 'T'], [7, 'E']], // Initial: trained; Will Expertise (7th)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial; Alchemical Expertise (9th); Alchemical Mastery (17th)
        armor: {
            // Initial: armatura leggera, media e senza armatura addestrate; Medium Armor Expertise (13th); Medium Armor Mastery (19th)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [[1, 'T'], [13, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: armi semplici, bombe alchemiche e senz'armi addestrate (nessuna arma marziale); Alchemical Weapon Expertise (7th) e Mastery (15th)
            simple: [[1, 'T'], [7, 'E'], [15, 'M']],
            martial: [],
            unarmed: [[1, 'T'], [7, 'E'], [15, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (13th); nessuna versione maggiore nella tabella (greaterFrom oltre il 20° = mai)
    specialization: { from: 13, greaterFrom: 21 },
    skills: {
        // "Trained in Crafting" + "3 plus your Intelligence modifier" (Int +3: sei). Scelte del PG-tipo: nessuna abilità di For/Des (niente penalità di armatura)
        trained: ['Crafting', 'Arcana', 'Medicine', 'Nature', 'Society', 'Survival', 'Occultism'],
        manualTraining: ['Arcana', 'Medicine', 'Nature', 'Society', 'Survival', 'Occultism'],
        // Aumenti di Int: 5° livello (+3→+4) e 15° (+4→+5; al 10° e al 20° è solo mezzo aumento, nessuna abilità)
        intBonus: { 5: ['Religion'], 15: ['Deception'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": maestro dal 7, leggendario dal 15
        increases: { 3: 'Arcana', 5: 'Medicine', 7: 'Arcana', 9: 'Society', 11: 'Medicine', 13: 'Nature', 15: 'Arcana', 17: 'Society', 19: 'Occultism' },
    },
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 } },
        5: { armor: { ...studdedLeather, potency: 1, resilient: 0 } },
        10: { armor: { ...studdedLeather, potency: 1, resilient: 1 } },
        20: { armor: { ...chainShirt, potency: 3, resilient: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Car +0.
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2), // Des +2 (tetto +4), cuoio +1, addestrato 1+2
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 4), // Des +2, esperto
            will: 1 + (1 + 2), // Sag +1, addestrato
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // chiave Int +3
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +3 (tetto +3), cuoio borchiato +2, addestrato, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 3 + (5 + 4),
            will: 2 + (5 + 2), // ancora addestrato (esperto dal 7)
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 1, // armatura ancora addestrata (esperta dal 13), potenza +1
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto (maestro dall'11), resiliente +1
            reflex: 4 + (10 + 4) + 1,
            will: 3 + (10 + 4) + 1, // esperto dal 7
            perception: 3 + (10 + 4), // esperto dal 9
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 6) + 3, // tetto +3, camicia di maglia +2, armatura leggera maestra dal 19, potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 6) + 3, // maestro dall'11
            reflex: 5 + (20 + 6) + 3, // maestro dal 15
            will: 4 + (20 + 4) + 3, // resta esperto
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
        },
    },
    // Abilità non di For/Des: nessuna penalità di armatura. Artigianato resta addestrata (nessun aumento la alza). Le altre non elencate = non addestrate.
    skillAnchors: {
        1: { arcana: 3 + (1 + 2), medicine: 1 + (1 + 2), nature: 1 + (1 + 2), society: 3 + (1 + 2), survival: 1 + (1 + 2), occultism: 3 + (1 + 2), crafting: 3 + (1 + 2) },
        5: { arcana: 4 + (5 + 4), medicine: 2 + (5 + 4), nature: 2 + (5 + 2), society: 4 + (5 + 2), survival: 2 + (5 + 2), occultism: 4 + (5 + 2), crafting: 4 + (5 + 2), religion: 2 + (5 + 2) },
        10: { arcana: 4 + (10 + 6), medicine: 3 + (10 + 4), nature: 3 + (10 + 2), society: 4 + (10 + 4), survival: 3 + (10 + 2), occultism: 4 + (10 + 2), crafting: 4 + (10 + 2), religion: 3 + (10 + 2) },
        20: { arcana: 5 + (20 + 8), medicine: 4 + (20 + 6), nature: 4 + (20 + 4), society: 5 + (20 + 6), survival: 4 + (20 + 2), occultism: 5 + (20 + 4), crafting: 5 + (20 + 2), religion: 4 + (20 + 2), deception: 0 + (20 + 2) },
    },
};

export default spec;
