/**
 * PG di riferimento: Bardo (Bard), umano, Car chiave, musa Maestro (predefinita, dichiarata), armatura leggera (Studded leather) e spada lunga.
 *
 * Fonte dei passi di rango, dei PF, degli slot e del repertorio: Player Core, cap. 3 "Bard" (tabella BARD ADVANCEMENT, privilegi,
 * "Spell Repertoire", tabella BARD SPELLS PER DAY), `PF 2e - Player Core.txt` righe ~7595-8030.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Studded leather riga ~21005, Longsword ~21405).
 *
 * Scelte di progetto:
 * - Musa: Maestro (muse feat Lingering Composition, muse spell soothe). La musa non cambia nessun numero di scheda, ma il suo incantesimo
 *   "si aggiunge al repertorio" (oltre ai due di 1° rango scelti): il repertorio di 1° rango vale uno in più dei suoi slot (extraByRank).
 * - Repertorio: il manuale non ha una colonna "spells known" ("Each time you get a spell slot ... you add a spell to your spell repertoire of the
 *   same rank"), quindi gli attesi sono uno per slot (3 di 1°/2°.../uno di 10° con Magnum Opus: due incantesimi di 10° nel repertorio, uno slot).
 * - Punti Focus: la riserva parte da 1 ("you start with a focus pool of 1 Focus Point", composizioni); la musa del Maestro dà il talento
 *   Lingering Composition ("You learn the lingering composition focus spell") e la riserva vale quanti incantesimi di focalizzazione si
 *   conoscono, fino a 3 (p. 298): 2.
 * - Armatura: Studded leather (Forza +1) con Forza +0: la penalità -1 alle prove di For e Des si applica sempre.
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-4).
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Studded leather: Player Core riga ~21005 (leggera, +2, tetto +3, penalità -1, Forza +1)
const studded = { name: 'Studded Leather Armor', category: 'light', acBonus: 2, dexCap: 3, checkPenalty: -1, strengthMod: 1 } as const;
// Longsword: Player Core riga ~21405 (marziale, gruppo spada, 1d8 S)
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'bard',
    className: 'Bard',
    source: 'Player Core, Bard (BARD ADVANCEMENT, BARD SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'cha',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Bard: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['cha', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'cha', // "an attribute boost to Charisma"
        free: ['cha', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['cha', 'dex', 'con', 'wis'], 10: ['cha', 'dex', 'con', 'wis'], 15: ['cha', 'dex', 'con', 'wis'], 20: ['cha', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'E'], [11, 'M']], // Initial: expert in Perception; Perception Mastery (11th, "increases to master")
        fortitude: [[1, 'T'], [9, 'E']], // Initial: trained; Fortitude Expertise (9th)
        reflex: [[1, 'T'], [3, 'E']], // Initial: trained; Reflex Expertise (3rd)
        will: [[1, 'E'], [9, 'M'], [17, 'L']], // Initial: expert; Performer's Heart (9th, master); Greater Performer's Heart (17th, legendary)
        classDC: [[1, 'T']], // "Trained in bard class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: addestrato in armatura leggera e senza armatura; Light Armor Expertise (13th): entrambe a esperto
            unarmored: [[1, 'T'], [13, 'E']],
            light: [[1, 'T'], [13, 'E']],
            medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici, marziali e attacchi senz'armi addestrato; Bard Weapon Expertise (11th): tutti e tre a esperto, nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            martial: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Spellcaster (7th), Master Spellcaster (15th), Legendary Spellcaster (19th)
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'cha', // "Since your key attribute is Charisma, your spell attack modifiers and spell DCs use your Charisma modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per il Bardo (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Occultism", "Trained in Performance" + "a number of additional skills equal to 4 plus your Intelligence modifier" (Int +0: quattro)
        trained: ['Occultism', 'Performance', 'Acrobatics', 'Diplomacy', 'Deception', 'Society'],
        manualTraining: ['Acrobatics', 'Diplomacy', 'Deception', 'Society'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Performance', 5: 'Occultism', 7: 'Performance', 9: 'Diplomacy', 11: 'Deception', 13: 'Society', 15: 'Performance', 17: 'Occultism', 19: 'Diplomacy' },
    },
    // La musa si salva in `classSpecializationId` (muse_maestro): la musa del Maestro aggiunge soothe al repertorio
    classChoices: { classSpecializationId: 'muse_maestro' },
    // Studded leather con rune di potenza (+1/+2/+3) e resilienti (0/1/2); spada lunga con rune di potenza e colpitrice come per il Mago
    gear: {
        1: { armor: { ...studded, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...studded, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...studded, potency: 2, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...studded, potency: 3, resilient: 2 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Tabella "Bard Spells per Day" (Player Core, pag. 97), copiata riga per riga. Il 10° rango (19°-20° livello) è lo slot unico di Magnum Opus.
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [2], 2: [3], 3: [3, 2], 4: [3, 3], 5: [3, 3, 2], 6: [3, 3, 3], 7: [3, 3, 3, 2], 8: [3, 3, 3, 3],
            9: [3, 3, 3, 3, 2], 10: [3, 3, 3, 3, 3], 11: [3, 3, 3, 3, 3, 2], 12: [3, 3, 3, 3, 3, 3],
            13: [3, 3, 3, 3, 3, 3, 2], 14: [3, 3, 3, 3, 3, 3, 3], 15: [3, 3, 3, 3, 3, 3, 3, 2], 16: [3, 3, 3, 3, 3, 3, 3, 3],
            17: [3, 3, 3, 3, 3, 3, 3, 3, 2], 18: [3, 3, 3, 3, 3, 3, 3, 3, 3], 19: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1], 20: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
        },
        // Spell Repertoire: uno per slot; la musa aggiunge un incantesimo di 1° rango; Magnum Opus: "Add two common 10th-rank occult spells to your repertoire"
        repertoire: { extraByRank: { 1: 1 }, tenthRank: 2 },
    },
    focusPool: 2, // 1 delle composizioni + Lingering Composition della musa del Maestro
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Car+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Car: mezzo aumento); L20 +5/+5/+4/+4.
    // Armatura: Des al massimo +3 (tetto di Studded leather), competenza leggera T fino al 12, E dal 13.
    anchors: {
        1: {
            ac: 10 + 2 + 2 + (1 + 2) + 0, // Des +2, Studded leather +2, addestrato (livello+2), nessuna runa
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 4), // esperto dal 1°
            classDC: 10 + 3 + (1 + 2), // Car +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, spada lunga (marziale) addestrato, nessuna potenza
            damage: '1d8', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 2 + (5 + 2) + 1, // Des +3 (tetto +3), potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 2), // ancora addestrato (esperto dal 9)
            reflex: 3 + (5 + 4), // esperto dal 3
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d8', // colpitrice, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 3 + 2 + (10 + 2) + 2, // Des +4 ma tetto +3; leggera ancora addestrata (esperta dal 13); potenza +2
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto dal 9, resiliente +1
            reflex: 4 + (10 + 4) + 1,
            will: 3 + (10 + 6) + 1, // maestro dal 9
            perception: 3 + (10 + 4), // esperto (maestro dall'11)
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi marziali esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d8',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 3 + 2 + (20 + 4) + 3, // Des +5 ma tetto +3; Light Armor Expertise: esperto dal 13; potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 4) + 2, // resiliente +2
            reflex: 5 + (20 + 4) + 2,
            will: 4 + (20 + 8) + 2, // leggendario dal 17
            perception: 4 + (20 + 6), // maestro dall'11
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // martiali esperto dall'11, potenza +3
            damage: '4d8+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot, trucchetti, repertorio e focus: tabella del manuale; repertorio = slot + musa (1° rango); 10° rango: due incantesimi
    spellAnchors: {
        1: { cantrips: 5, slots: { 1: 2 }, repertoire: { 1: 2 + 1 }, focus: 2 },
        5: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 2 }, repertoire: { 1: 3 + 1, 2: 3, 3: 2 }, focus: 2 },
        10: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }, repertoire: { 1: 3 + 1, 2: 3, 3: 3, 4: 3, 5: 3 }, focus: 2 },
        20: {
            cantrips: 5,
            slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 1 },
            repertoire: { 1: 3 + 1, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 2 },
            focus: 2,
        },
    },
    // Abilità: la Studded leather (Forza +1) con For +0 dà -1 alle prove di For e Des (anche a chi non è addestrato).
    skillAnchors: {
        1: { occultism: 0 + (1 + 2), performance: 3 + (1 + 2), diplomacy: 3 + (1 + 2), deception: 3 + (1 + 2), society: 0 + (1 + 2), acrobatics: 2 + (1 + 2) - 1, athletics: 0 - 1, stealth: 2 - 1, medicine: 1 },
        5: { occultism: 0 + (5 + 4), performance: 4 + (5 + 4), diplomacy: 4 + (5 + 2), deception: 4 + (5 + 2), society: 0 + (5 + 2), acrobatics: 3 + (5 + 2) - 1, athletics: 0 - 1, stealth: 3 - 1, medicine: 2 },
        10: { occultism: 0 + (10 + 4), performance: 4 + (10 + 6), diplomacy: 4 + (10 + 4), deception: 4 + (10 + 2), society: 0 + (10 + 2), acrobatics: 4 + (10 + 2) - 1, athletics: 0 - 1, stealth: 4 - 1, medicine: 3 },
        20: { occultism: 0 + (20 + 6), performance: 5 + (20 + 8), diplomacy: 5 + (20 + 6), deception: 5 + (20 + 4), society: 0 + (20 + 4), acrobatics: 5 + (20 + 2) - 1, athletics: 0 - 1, stealth: 5 - 1, medicine: 4 },
    },
};

export default spec;
