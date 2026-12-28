/**
 * PG di riferimento: Necromante (Necromancer), umano, Int chiave, metodo letale Burattinaio (puppeteer), fascinazione macabra Ossa (bone),
 * armatura leggera (Leather) e bastone.
 *
 * Fonte dei passi di rango, dei PF, degli slot e dei trucchetti: Pathfinder Impossible Magic, cap. "Necromancer":
 * `PF 2e - Impossible Magic.txt` righe ~1579-2030 (proprietà iniziali, tabella NECROMANCER ADVANCEMENT, "Necromancer Spellcasting", "Dirge",
 * tabella NECROMANCER SPELLS PER DAY ~1732-1766, "Grave Spells", "Fatal Method", "Grim Fascination", privilegi di classe e di livello).
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / necromancerData / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather riga ~21004, Staff ~21330).
 *
 * Scelte di progetto:
 * - Iniziali: Percezione addestrata, Tempra ESPERTA, Riflessi e Volontà addestrati; Volontà esperta al 3° (Mental Wards), Riflessi esperti al 5° (Reflex
 *   Expertise), Percezione esperta al 7° (Perception Expertise), Tempra maestra all'11° (Unnatural Fortitude) e leggendaria al 17° (Undying Resilience).
 *   CD di classe addestrata senza avanzamenti ("Trained in necromancer class DC").
 * - Incantesimi (occulti, preparati, Int): addestrato; Expert Necromancy (7°), Master Necromancy (15°), Legendary Necromancy (19°).
 * - Armi: semplici e senz'armi addestrati, Weapon Expertise (11°, esperto), Weapon Specialization (13°, +2); nessuna padronanza. Armature: leggera e
 *   senza armatura addestrate, Light Armor Expertise (13°, esperto); media e pesante no (la media arriva solo con il metodo Mietitore).
 * - Slot: tabella "Necromancer Spells per Day" (5 trucchetti da preparare; 1 slot di 1° rango al 1°, poi due per rango, uno solo nel rango appena
 *   sbloccato nei livelli dispari; 10° rango = 1 slot da 19° grazie a Epitaph, "†").
 * - Punti Focus: "necrotic bomb grave spell and an additional grave spell from your grim fascination ... you start with a focus pool of 2 Focus Points".
 *   I trucchetti da tomba (create thrall, thrall charge) non costano punti focus.
 * - Il PG-tipo non ha background né talenti che cambino i numeri. Undead Lore (Sapienza speciale) e i numeri dei servitori stanno in necromancerExtras.test.ts.
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Leather: Player Core riga ~21004 (leggera, +1, tetto +4, penalità -1, Forza +0)
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 B)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

// Metodo letale Burattinaio e fascinazione Ossa: id Foundry delle caratteristiche di classe (input della scelta, non valori attesi)
const PUPPETEER = 'vt0idZAV9EDD1UN1';
const BONE = '4Y2Bt7bvuOeptAqS';

const spec: ReferenceSpec = {
    id: 'necromancer',
    className: 'Necromancer',
    source: 'Impossible Magic, Necromancer (NECROMANCER ADVANCEMENT, NECROMANCER SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'int',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Necromancer: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['int', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'int', // "an attribute boost to Intelligence"
        free: ['int', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [7, 'E']], // Initial: trained; Perception Expertise (7th)
        fortitude: [[1, 'E'], [11, 'M'], [17, 'L']], // Initial: expert; Unnatural Fortitude (11th, master); Undying Resilience (17th, legendary)
        reflex: [[1, 'T'], [5, 'E']], // Initial: trained; Reflex Expertise (5th)
        will: [[1, 'T'], [3, 'E']], // Initial: trained; Mental Wards (3rd, expert)
        classDC: [[1, 'T']], // "Trained in necromancer class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: addestrato in armatura leggera e senza armatura; Light Armor Expertise (13th): leggera e senza armatura a esperto
            unarmored: [[1, 'T'], [13, 'E']],
            light: [[1, 'T'], [13, 'E']],
            medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici e attacchi senz'armi addestrato; Weapon Expertise (11th); nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Necromancy (7th), Master Necromancy (15th), Legendary Necromancy (19th)
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'int', // "Since your key attribute is Intelligence, your spell attack modifier and spell DC use your Intelligence modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per il Necromante (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Occultism" + "a number of additional skills equal to 2 plus your Intelligence modifier" (Int +3 al livello 1: cinque)
        trained: ['Occultism', 'Arcana', 'Society', 'Medicine', 'Crafting', 'Stealth'],
        manualTraining: ['Arcana', 'Society', 'Medicine', 'Crafting', 'Stealth'],
        // Gli aumenti di Int del 5° e del 15° livello (+3→+4, +4→+5) danno un'abilità addestrata ciascuno; quelli del 10° e del 20° sono mezzi aumenti
        intBonus: { 5: ['Nature'], 15: ['Religion'] },
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Occultism', 5: 'Medicine', 7: 'Occultism', 9: 'Arcana', 11: 'Society', 13: 'Medicine', 15: 'Occultism', 17: 'Arcana', 19: 'Society' },
    },
    // Metodo letale (Burattinaio) e fascinazione macabra (Ossa): entrambi in `classSpecializationId`, come li salva la UI (`mergeNecromancerSelection`)
    classChoices: { classSpecializationId: [PUPPETEER, BONE] },
    // Leather con rune di potenza (+1/+2/+3) e resilienti (0/1/2); bastone con rune per livello (come il Mago)
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...staff, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...staff, potency: 1, striking: 1 } },
        10: { armor: { ...leather, potency: 2, resilient: 1 }, weapon: { ...staff, potency: 2, striking: 1 } },
        20: { armor: { ...leather, potency: 3, resilient: 2 }, weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Necromancer Spells per Day" (Impossible Magic, pag. 29), copiata riga per riga. Il 10° rango (†) è lo slot unico di Epitaph (19°).
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 2, 1], 8: [2, 2, 2, 2],
            9: [2, 2, 2, 2, 1], 10: [2, 2, 2, 2, 2], 11: [2, 2, 2, 2, 2, 1], 12: [2, 2, 2, 2, 2, 2],
            13: [2, 2, 2, 2, 2, 2, 1], 14: [2, 2, 2, 2, 2, 2, 2], 15: [2, 2, 2, 2, 2, 2, 2, 1], 16: [2, 2, 2, 2, 2, 2, 2, 2],
            17: [2, 2, 2, 2, 2, 2, 2, 2, 1], 18: [2, 2, 2, 2, 2, 2, 2, 2, 2], 19: [2, 2, 2, 2, 2, 2, 2, 2, 2, 1], 20: [2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
        },
    },
    // Punti Focus: necrotic bomb + il grave spell della fascinazione = 2 (massimo 3, solo con talenti)
    focusPool: 2,
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Int+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Int: mezzo aumento); L20 +5/+5/+4/+4.
    // Armatura: Leather +1, tetto Des +4; competenza leggera T fino al 12, E dal 13 (Light Armor Expertise).
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2) + 0, // Des +2, Leather +1, addestrato, nessuna runa
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 2), // Sag +1, addestrato (esperto dal 3)
            perception: 1 + (1 + 2), // Sag +1
            classDC: 10 + 3 + (1 + 2), // Int +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato, nessuna potenza
            damage: '1d4', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 1 + (5 + 2) + 1, // Des +3, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4), // esperto (maestro dall'11)
            reflex: 3 + (5 + 4), // esperto dal 5
            will: 2 + (5 + 4), // esperto dal 3
            perception: 2 + (5 + 2), // addestrato (esperto dal 7)
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // colpitrice, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 1 + (10 + 2) + 2, // Des +4 (tetto +4), leggera ancora addestrata (esperta dal 13), potenza +2
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto (maestro dall'11), resiliente +1
            reflex: 4 + (10 + 4) + 1,
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 4), // esperto dal 7
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi semplici esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 4 + 1 + (20 + 4) + 3, // Des +5 ma tetto +4; Light Armor Expertise: esperto dal 13; potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 8) + 2, // leggendario dal 17, resiliente +2
            reflex: 5 + (20 + 4) + 2,
            will: 4 + (20 + 4) + 2,
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot, trucchetti da preparare e Punti Focus (dalla tabella del manuale)
    spellAnchors: {
        1: { cantrips: 5, slots: { 1: 1 }, focus: 2 },
        5: { cantrips: 5, slots: { 1: 2, 2: 2, 3: 1 }, focus: 2 },
        10: { cantrips: 5, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, focus: 2 },
        20: { cantrips: 5, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 1 }, focus: 2 },
    },
    // Divergenze trovate dal confronto con il manuale (NON corrette qui: bug candidati, vedi docs/report-fix/f5-L5-8b.md)
    known: [],
    // Abilità: Leather con For +0 (Forza richiesta +0): nessuna penalità. Occultismo (classe) e cinque libere addestrate.
    skillAnchors: {
        // Occultismo: esperto 3, maestro 7, leggendario 15. Medicina (Sag): esperta 5, maestra 13. Arcano: esperto 9, maestro 17. Società: esperta 11, maestra 19.
        // Natura (Sag) addestrata dall'aumento di Int del 5°, Religione (Sag) da quello del 15°.
        1: { occultism: 3 + (1 + 2), arcana: 3 + (1 + 2), society: 3 + (1 + 2), medicine: 1 + (1 + 2), crafting: 3 + (1 + 2), stealth: 2 + (1 + 2), nature: 1, athletics: 0 },
        5: { occultism: 4 + (5 + 4), arcana: 4 + (5 + 2), society: 4 + (5 + 2), medicine: 2 + (5 + 4), crafting: 4 + (5 + 2), stealth: 3 + (5 + 2), nature: 2 + (5 + 2) },
        10: { occultism: 4 + (10 + 6), arcana: 4 + (10 + 4), society: 4 + (10 + 2), medicine: 3 + (10 + 4), crafting: 4 + (10 + 2), stealth: 4 + (10 + 2), nature: 3 + (10 + 2) },
        20: { occultism: 5 + (20 + 8), arcana: 5 + (20 + 6), society: 5 + (20 + 6), medicine: 4 + (20 + 6), crafting: 5 + (20 + 2), stealth: 5 + (20 + 2), nature: 4 + (20 + 2), religion: 4 + (20 + 2) },
    },
};

export default spec;
