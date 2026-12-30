/**
 * PG di riferimento: Runesmith, umano, Int chiave, armatura leggera (Leather) e spada lunga.
 *
 * Fonte dei passi di rango, dei PF e dei privilegi: Pathfinder Impossible Magic, cap. "Runesmith":
 * `PF 2e - Impossible Magic.txt` righe ~2720-3080 (proprietà iniziali, tabella RUNESMITH ADVANCEMENT ~2791, "Runic Repertoire" ~2914, privilegi
 * di classe e di livello: Weapon Expertise, Expert Runes, Reflex Expertise, Runic Optimization, Forged Endurance, Medium Armor Expertise,
 * Perception Expertise, Weapon Mastery, Greater Runic Optimization, Masterful Runes, Legendary Runes, Medium Armor Mastery).
 * Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry. Armatura e arma: Player Core, cap. 6 "Equipment"
 * (Leather riga ~21004, Longsword nella tabella delle armi marziali).
 *
 * Scelte di progetto:
 * - Iniziali: Percezione addestrata, Tempra ESPERTA, Riflessi addestrati, Volontà ESPERTA (nessun avanzamento della Volontà); CD di classe addestrata.
 *   Riflessi esperti al 7° (Reflex Expertise), Tempra maestra all'11° (Forged Endurance), Percezione esperta al 13° (Perception Expertise).
 * - CD di classe (CD delle rune): esperta al 7° (Expert Runes), maestra al 15° (Masterful Runes), leggendaria al 19° (Legendary Runes).
 * - Armi: semplici, marziali e senz'armi addestrate; Weapon Expertise (5°, esperto), Weapon Mastery (13°, maestro). NESSUNA Weapon Specialization:
 *   la classe non la ha, ha invece Runic Optimization (7°: +2/+3/+4 di danno con una runa colpitrice normale/maggiore/superiore; 15°: +4/+6/+8),
 *   che la spec dichiara in `strikingDamage`.
 * - Armature: leggera, media e senza armatura addestrate; Medium Armor Expertise (13°, esperto), Medium Armor Mastery (19°, maestro); pesante no.
 * - Abilità: "Trained in Crafting", "Trained in your choice of Arcana, Nature, Occultism, or Religion", più 2 + Int (con Int +3: cinque).
 *   La scelta fra le quattro sapienze è una `skillChoices` della classe nei dati caricati (flag `runesmithSkill`): qui `classChoice: 'Arcana'`.
 * - Il PG-tipo non ha background né talenti che cambino i numeri. Repertorio runico, rune incise, CD delle rune ecc. stanno in runesmithExtras.test.ts.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather: Player Core riga ~21004 (leggera, +1, tetto +4, penalità -1, Forza +0)
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Longsword: Player Core, tabella delle armi marziali (gruppo spada, 1d8 T)
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'runesmith',
    className: 'Runesmith',
    source: 'Impossible Magic, Runesmith (RUNESMITH ADVANCEMENT, RUNESMITH RUNIC REPERTOIRE)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Runesmith: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "an attribute boost to Intelligence"
        free: ['int', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [13, 'E']], // Initial: trained; Perception Expertise (13th)
        fortitude: [[1, 'E'], [11, 'M']], // Initial: expert; Forged Endurance (11th, master)
        reflex: [[1, 'T'], [7, 'E']], // Initial: trained; Reflex Expertise (7th)
        will: [[1, 'E']], // Initial: expert; nessun avanzamento
        classDC: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']], // Initial: trained; Expert Runes (7th), Masterful Runes (15th), Legendary Runes (19th)
        armor: {
            // Initial: leggera, media e senza armatura addestrate; Medium Armor Expertise (13th, esperto), Medium Armor Mastery (19th, maestro)
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [[1, 'T'], [13, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: armi semplici, marziali e senz'armi addestrate; Weapon Expertise (5th, esperto), Weapon Mastery (13th, maestro)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Runic Optimization (7°) e Greater Runic Optimization (15°): [striking, greater striking, major striking]
    strikingDamage: [[7, [2, 3, 4]], [15, [4, 6, 8]]],
    skills: {
        // "Trained in Crafting" + "your choice of Arcana, Nature, Occultism, or Religion" (Arcano) + "2 plus your Intelligence modifier" (Int +3: cinque)
        trained: ['Crafting', 'Arcana', 'Society', 'Occultism', 'Medicine', 'Stealth', 'Religion'],
        classChoice: 'Arcana', // la sapienza a scelta di classe (come la UI la imposta per Guerriero, Animista...)
        manualTraining: ['Society', 'Occultism', 'Medicine', 'Stealth', 'Religion'],
        // Gli aumenti di Int del 5° e del 15° livello (+3→+4, +4→+5) danno un'abilità addestrata ciascuno; quelli del 10° e del 20° sono mezzi aumenti
        intBonus: { 5: ['Nature'], 15: ['Diplomacy'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Crafting', 5: 'Arcana', 7: 'Crafting', 9: 'Society', 11: 'Occultism', 13: 'Arcana', 15: 'Crafting', 17: 'Medicine', 19: 'Society' },
    },
    // Leather con rune di potenza (+1/+2/+3) e resilienti (0/1/2); spada lunga con rune per livello (come il Guerriero)
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...leather, potency: 2, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...leather, potency: 3, resilient: 2 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Int: mezzo aumento); L20 +5/+5/+4/+4.
    // Armatura: Leather +1, tetto Des +4; leggera T fino al 12, E dal 13, M dal 19.
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2) + 0, // Des +2, Leather +1, addestrato, nessuna runa
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2), // Sag +1
            classDC: 10 + 3 + (1 + 2), // Int +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, spada lunga (marziale) addestrato, nessuna potenza
            damage: '1d8', // For +0
        },
        5: {
            ac: 10 + 3 + 1 + (5 + 2) + 1, // Des +3, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4), // esperto (maestro dall'11)
            reflex: 3 + (5 + 2), // addestrato (esperto dal 7)
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2), // addestrato (esperto dal 13)
            classDC: 10 + 4 + (5 + 2), // ancora addestrata (esperta dal 7)
            attack: 0 + (5 + 4) + 1, // Weapon Expertise (5°): esperto; potenza +1
            damage: '2d8', // colpitrice; Runic Optimization solo dal 7°
        },
        10: {
            ac: 10 + 4 + 1 + (10 + 2) + 2, // Des +4 (tetto +4), leggera ancora addestrata (esperta dal 13), potenza +2
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // maestro dall'11: a 10 ancora esperto (+4); resiliente +1
            reflex: 4 + (10 + 4) + 1, // esperto dal 7
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 2), // addestrato (esperto dal 13)
            classDC: 10 + 4 + (10 + 4), // esperta dal 7
            attack: 0 + (10 + 4) + 2, // esperto (maestro dal 13); potenza +2
            damage: '2d8+2', // colpitrice (2 dadi) + Runic Optimization +2 (striking); nessuna Weapon Specialization
        },
        20: {
            ac: 10 + 4 + 1 + (20 + 6) + 3, // Des +5 ma tetto +4; Medium Armor Mastery: maestro dal 19; potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 6) + 2, // maestro dall'11, resiliente +2
            reflex: 5 + (20 + 4) + 2,
            will: 4 + (20 + 4) + 2,
            perception: 4 + (20 + 4), // esperto dal 13
            classDC: 10 + 5 + (20 + 8), // leggendaria dal 19
            attack: 0 + (20 + 6) + 3, // Weapon Mastery (13°): maestro; potenza +3
            damage: '4d8+8', // major striking (4 dadi) + Greater Runic Optimization +8 (major striking); nessuna Weapon Specialization
        },
    },
    // Abilità: Leather con For +0 (Forza richiesta +0): nessuna penalità. Crafting (classe) e sei addestrate (una è la scelta di sapienza).
    // Crafting: esperto 3, maestro 7, leggendario 15. Arcano: esperto 5, maestro 13. Società: esperta 9, maestra 19. Occultismo: esperto 11.
    // Medicina (Sag): esperta 17. Natura (Sag) addestrata dall'aumento di Int del 5°, Diplomazia (Car) da quello del 15°.
    skillAnchors: {
        1: { crafting: 3 + (1 + 2), arcana: 3 + (1 + 2), society: 3 + (1 + 2), occultism: 3 + (1 + 2), medicine: 1 + (1 + 2), stealth: 2 + (1 + 2), religion: 1 + (1 + 2), nature: 1, athletics: 0 },
        5: { crafting: 4 + (5 + 4), arcana: 4 + (5 + 4), society: 4 + (5 + 2), occultism: 4 + (5 + 2), medicine: 2 + (5 + 2), stealth: 3 + (5 + 2), religion: 2 + (5 + 2), nature: 2 + (5 + 2) },
        10: { crafting: 4 + (10 + 6), arcana: 4 + (10 + 4), society: 4 + (10 + 4), occultism: 4 + (10 + 2), medicine: 3 + (10 + 2), stealth: 4 + (10 + 2), religion: 3 + (10 + 2), nature: 3 + (10 + 2) },
        20: { crafting: 5 + (20 + 8), arcana: 5 + (20 + 6), society: 5 + (20 + 6), occultism: 5 + (20 + 4), medicine: 4 + (20 + 4), stealth: 5 + (20 + 2), religion: 4 + (20 + 2), nature: 4 + (20 + 2), diplomacy: 0 + (20 + 2) },
    },
    // Divergenze trovate dal confronto con il manuale (NON corrette qui: bug candidati, vedi docs/report-fix/f5-L5-8b.md)
    known: [],
};

export default spec;
