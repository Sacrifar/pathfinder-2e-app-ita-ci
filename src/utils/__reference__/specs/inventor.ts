/**
 * PG di riferimento (L5-8a): Inventore (Inventor), umano, Int chiave, innovazione armatura (Subterfuge Suit), stocco per livello.
 *
 * Fonte dei passi di rango e dei PF: Guns & Gears (Remastered), cap. 1 "Inventor" (INITIAL PROFICIENCIES, INVENTOR ADVANCEMENT e testo dei
 * privilegi), `PF 2e - Guns & Gears (Remastered).txt` righe ~725-1500. Nessun valore viene da classProgressions / classAbilityProgressions / Foundry.
 * Innovazione armatura: tabella "Innovation Armor Statistics" (~770): Subterfuge suit = armatura media, +2 CA, tetto Des +4, penalità -1,
 * Forza 0, nessuna penalità di velocità; Power suit = +5 / +1 / -2 / -5 ft / Forza +3. Stocco: Player Core, cap. 6 (Rapier ~21410).
 *
 * Passi di rango (testo dei privilegi): Inventor Weapon Expertise 5th (semplici, marziali, senz'armi → esperto); Expert Overdrive 3rd
 * (Artigianato → esperto), Master Overdrive 7th (Artigianato → maestro), Legendary Overdrive 15th (Artigianato → leggendario);
 * Reflex Expertise 7th; Weapon Specialization 7th; Inventive Expertise 9th (CD di classe → esperto); Churning Mind 11th (Volontà → maestro);
 * Medium Armor Expertise 11th (leggera, media, senza armatura → esperto); Inventor Weapon Mastery 13th; Perception Expertise 13th;
 * Greater Weapon Specialization 15th; Anvil's Hardness 17th (Tempra → maestro); Inventive Mastery 17th (CD di classe → maestro);
 * Medium Armor Mastery 19th. Competenze iniziali: Percezione addestrata, Tempra esperta, Riflessi addestrati, Volontà esperta,
 * Artigianato + "3 plus your Intelligence modifier" abilità, armi semplici/marziali/senz'armi, armature leggere/medie/senza armatura, CD addestrata.
 *
 * I gradi di Artigianato dati dalla classe (3°, 7°, 15°) sono `extraIncreases`: lo stesso modo del Taumaturgo; nessun aumento di abilità
 * del PG-tipo cade su Artigianato. Non copre: Overdrive (tiro di Artigianato, danno extra: vedi `inventorExtras.test.ts`), modifiche
 * dell'innovazione, gadget, Offensive Boost (1d6, 9°), Explode.
 * Int +3 al 1° livello: 3 + Int = 6 abilità addestrate in più; gli aumenti di Int al 5° (+3→+4) e al 15° (+4→+5) ne danno una a testa.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Subterfuge suit (Guns & Gears ~770): armatura media, +2 / tetto +4 / penalità -1 / Forza 0, gruppo composito
const subterfugeSuit = { name: 'Subterfuge Suit', category: 'medium', acBonus: 2, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Rapier (Player Core ~21410): 1d6 perforante, gruppo Sword, tratti Deadly d8, disarm, finesse; marziale
const rapier = { name: 'Rapier', category: 'martial', group: 'sword', die: 6, kind: 'melee', finesse: true } as const;

const spec: ReferenceSpec = {
    id: 'inventor',
    className: 'Inventor',
    source: 'Guns & Gears (Remastered), Inventor (INVENTOR ADVANCEMENT)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Inventor: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "Intelligence"
        free: ['int', 'dex', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] },
    },
    // Innovazione: armatura (Foundry: class feature `armor-innovation`, _id fpwtpm8pdwO1I6MO, scelta in `classSpecializationId`); la tuta è la Subterfuge Suit del gear
    classChoices: { classSpecializationId: 'fpwtpm8pdwO1I6MO' },
    ranks: {
        perception: [[1, 'T'], [13, 'E']], // Initial: trained; Perception Expertise (13th)
        fortitude: [[1, 'E'], [17, 'M']], // Initial: expert; Anvil's Hardness (17th)
        reflex: [[1, 'T'], [7, 'E']], // Initial: trained; Reflex Expertise (7th)
        will: [[1, 'E'], [11, 'M']], // Initial: expert; Churning Mind (11th)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial; Inventive Expertise (9th); Inventive Mastery (17th)
        armor: {
            // Initial: armatura leggera, media e senza armatura addestrate; Medium Armor Expertise (11th); Medium Armor Mastery (19th)
            unarmored: [[1, 'T'], [11, 'E'], [19, 'M']],
            light: [[1, 'T'], [11, 'E'], [19, 'M']],
            medium: [[1, 'T'], [11, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: semplici, marziali, senz'armi addestrati; Inventor Weapon Expertise (5th); Inventor Weapon Mastery (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        // "Trained in Crafting" + "3 plus your Intelligence modifier" (Int +3: sei). Scelte del PG-tipo: nessuna abilità di For/Des
        trained: ['Crafting', 'Arcana', 'Medicine', 'Nature', 'Society', 'Survival', 'Occultism'],
        manualTraining: ['Arcana', 'Medicine', 'Nature', 'Society', 'Survival', 'Occultism'],
        // Aumenti di Int: 5° livello (+3→+4) e 15° (+4→+5; al 10° e al 20° è solo mezzo aumento, nessuna abilità)
        intBonus: { 5: ['Religion'], 15: ['Deception'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": maestro dal 7, leggendario dal 15. Mai su Artigianato.
        increases: { 3: 'Arcana', 5: 'Medicine', 7: 'Arcana', 9: 'Society', 11: 'Medicine', 13: 'Nature', 15: 'Arcana', 17: 'Society', 19: 'Occultism' },
        // Artigianato dalla classe: Expert Overdrive (3°), Master Overdrive (7°), Legendary Overdrive (15°): "You become an expert/master/legendary in Crafting"
        extraIncreases: { 3: 'Crafting', 7: 'Crafting', 15: 'Crafting' },
    },
    gear: {
        1: { armor: { ...subterfugeSuit, potency: 0, resilient: 0 }, weapon: { ...rapier, potency: 0, striking: 0 } },
        5: { armor: { ...subterfugeSuit, potency: 1, resilient: 0 }, weapon: { ...rapier, potency: 1, striking: 1 } },
        10: { armor: { ...subterfugeSuit, potency: 1, resilient: 1 }, weapon: { ...rapier, potency: 2, striking: 1 } },
        20: { armor: { ...subterfugeSuit, potency: 3, resilient: 3 }, weapon: { ...rapier, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4. For e Car +0.
    anchors: {
        1: {
            ac: 10 + 2 + 2 + (1 + 2), // Des +2 (tetto +4), Subterfuge Suit +2, addestrato 1+2
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // chiave Int +3
            attack: 2 + (1 + 2) + 0, // stocco con Finezza: Des +2 > For +0, addestrato, nessuna potenza
            damage: '1d6', // For +0
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +3 (tetto +4), +2, addestrato, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 3 + (5 + 2), // ancora addestrato (esperto dal 7)
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 3 + (5 + 4) + 1, // esperto dal 5, potenza +1
            damage: '2d6', // striking, For +0, specializzazione non ancora (dal 7)
        },
        10: {
            ac: 10 + 4 + 2 + (10 + 2) + 1, // Des +4 (tetto +4), armatura ancora addestrata (esperta dall'11), potenza +1
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto, resiliente +1
            reflex: 4 + (10 + 4) + 1, // esperto dal 7
            will: 3 + (10 + 4) + 1, // esperto (maestro dall'11)
            perception: 3 + (10 + 2), // ancora addestrata (esperta dal 13)
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d6+2', // striking, For +0, specializzazione esperto +2
        },
        20: {
            ac: 10 + 4 + 2 + (20 + 6) + 3, // tetto +4, +2, armatura media maestra dal 19, potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 6) + 3, // maestro dal 17
            reflex: 5 + (20 + 4) + 3, // esperto
            will: 4 + (20 + 6) + 3, // maestro dall'11
            perception: 4 + (20 + 4), // esperto dal 13
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
            attack: 5 + (20 + 6) + 3, // maestro dal 13, potenza +3
            damage: '4d6+6', // major striking, For +0, specializzazione maggiore maestro 6
        },
    },
    // Subterfuge Suit con For +0 = Forza richiesta 0: nessuna penalità alle prove. Artigianato: addestrata al 1°, esperta dal 3°, maestra dal 7°, leggendaria dal 15°.
    skillAnchors: {
        1: { arcana: 3 + (1 + 2), medicine: 1 + (1 + 2), nature: 1 + (1 + 2), society: 3 + (1 + 2), survival: 1 + (1 + 2), occultism: 3 + (1 + 2), crafting: 3 + (1 + 2) },
        5: { arcana: 4 + (5 + 4), medicine: 2 + (5 + 4), nature: 2 + (5 + 2), society: 4 + (5 + 2), survival: 2 + (5 + 2), occultism: 4 + (5 + 2), crafting: 4 + (5 + 4), religion: 2 + (5 + 2) },
        10: { arcana: 4 + (10 + 6), medicine: 3 + (10 + 4), nature: 3 + (10 + 2), society: 4 + (10 + 4), survival: 3 + (10 + 2), occultism: 4 + (10 + 2), crafting: 4 + (10 + 6), religion: 3 + (10 + 2) },
        20: { arcana: 5 + (20 + 8), medicine: 4 + (20 + 6), nature: 4 + (20 + 4), society: 5 + (20 + 6), survival: 4 + (20 + 2), occultism: 5 + (20 + 4), crafting: 5 + (20 + 8), religion: 4 + (20 + 2), deception: 0 + (20 + 2) },
    },
};

export default spec;
