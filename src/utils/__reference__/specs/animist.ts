/**
 * PG di riferimento: Animista (Animist), umano, Sag chiave, armatura leggera (Leather) e bastone, quattro apparizioni a 15° (qui due, tre, quattro
 * secondo il livello), prima apparizione primaria.
 *
 * Fonte dei passi di rango, dei PF, degli slot e dei trucchetti: Pathfinder War of Immortals (OEF), cap. "Animist":
 * `Pathfinder 2e - War of Immortals - (OEF, 2024-10-30).txt` righe ~440-790 (proprietà iniziali, tabella ANIMIST ADVANCEMENT, "Animist & Apparition
 * Spellcasting", "Vessel Spells", privilegi di classe) e la tabella ANIMIST SPELLS PER DAY, che nel `.txt` manca perché è un'immagine: letta dal PDF
 * `Pathfinder 2e - War of Immortals - (OEF, 2024-10-30).pdf` pagina 14 (13 stampata) con pypdf. Nella tabella "il numero prima del + sono gli slot da
 * animist spellcasting (preparati), il numero dopo il + gli slot da apparition spellcasting (spontanei)", anche nella colonna Cantrips.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / animistApparitionCasting / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather riga ~21004, Staff ~21330).
 *
 * Scelte di progetto:
 * - Slot preparati (primo numero): 1 slot di 1° rango al 1° livello, poi due per rango, uno solo nel rango appena sbloccato nei livelli dispari fino al 17°;
 *   nessun 10° rango preparato (`noTenthRank`: il 10° rango è solo lo slot da apparizione di Supreme Incarnation; True Channel Spell è un talento di
 *   livello 20 e il PG-tipo non ha talenti). Trucchetti preparati: "prepare one 1st-rank spell and 2 cantrips": 2.
 * - Apparizioni: "choose two apparitions" (2); Third Apparition (7°): tre; Fourth Apparition (15°): quattro. Trucchetti da apparizione = numero dopo
 *   il + della colonna Cantrips (2, 3 al 7°, 4 al 15°). Slot da apparizione: numero dopo il + di ogni rango (1 per rango fino al 9° livello, poi due nei
 *   ranghi bassi, 10° rango 1 a 19-20). "All your apparition spells are signature spells".
 * - Sapienze delle apparizioni (apparition skills): "you are trained in these Lore skills ... At 8th level ... expert ... at 16th level ... master".
 * - Punti Focus: "you start with a focus pool of 1 Focus Point"; Third Apparition (7°) e Fourth Apparition (15°) aggiungono 1 ciascuno (massimo 3).
 * - Pratica animistica (liturgist/medium/seer/shaman) non impostata: i numeri della scheda non dipendono da lei (limite dichiarato).
 * Il PG-tipo non ha background né talenti che cambino i numeri.
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Leather: Player Core riga ~21004 (leggera, +1, tetto +4, penalità -1, Forza +0)
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 B)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

// Apparizioni attuate dal PG-tipo (id come in animistApparitions.ts; sono input, non valori attesi): la prima è la primaria
const APPARITIONS = ['crafter-in-the-vault', 'custodian-of-groves', 'echo-of-lost-moments', 'impostor-in-hidden-places'];

const spec: ReferenceSpec = {
    id: 'animist',
    className: 'Animist',
    source: 'War of Immortals, Animist (ANIMIST ADVANCEMENT, ANIMIST SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'wis',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Animist: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['wis', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'wis', // "an attribute boost to Wisdom"
        free: ['wis', 'dex', 'con', 'cha'], // quattro aumenti liberi, tutti diversi (non Int: cambierebbe le abilità addestrate)
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['wis', 'dex', 'con', 'cha'], 10: ['wis', 'dex', 'con', 'cha'], 15: ['wis', 'dex', 'con', 'cha'], 20: ['wis', 'dex', 'con', 'cha'] },
    },
    ranks: {
        perception: [[1, 'T'], [9, 'E']], // Initial: trained; Perception Expertise (9th)
        fortitude: [[1, 'T'], [3, 'E']], // Initial: trained; Fortitude Expertise (3rd)
        reflex: [[1, 'T'], [11, 'E']], // Initial: trained; Expert Protections (11th)
        will: [[1, 'E'], [13, 'M']], // Initial: expert; Master of Mind and Spirit (13th, master); nessun leggendario
        classDC: [[1, 'T']], // "Trained in animist class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: addestrato in armatura leggera, media e senza armatura; Expert Protections (11th): leggera, media, senza armatura a esperto
            unarmored: [[1, 'T'], [11, 'E']],
            light: [[1, 'T'], [11, 'E']],
            medium: [[1, 'T'], [11, 'E']],
            heavy: [],
        },
        weapon: {
            // Initial: armi semplici e attacchi senz'armi addestrato; Simple Weapon Expertise (11th); nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Spellcaster (7th), Master Spellcaster (15th), Legendary Spellcaster (19th)
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'wis', // "Since your key attribute is Wisdom, your spell attack modifiers and spell DCs use your Wisdom modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per l'Animista (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Religion and either Nature or Occultism" (scelta: Natura) + "2 plus your Intelligence modifier" (Int +0: due)
        trained: ['Religion', 'Nature', 'Medicine', 'Diplomacy'],
        classChoice: 'Nature',
        manualTraining: ['Medicine', 'Diplomacy'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Religion', 5: 'Nature', 7: 'Religion', 9: 'Medicine', 11: 'Diplomacy', 13: 'Nature', 15: 'Religion', 17: 'Medicine', 19: 'Diplomacy' },
    },
    // Leather con rune di potenza (+1/+2/+3) e resilienti (0/1/2); bastone con rune per livello (come l'Oracolo)
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...staff, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...staff, potency: 1, striking: 1 } },
        10: { armor: { ...leather, potency: 2, resilient: 1 }, weapon: { ...staff, potency: 2, striking: 1 } },
        20: { armor: { ...leather, potency: 3, resilient: 2 }, weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Animist Spells per Day" (War of Immortals, PDF pag. 14): primo numero di ogni cella = slot preparati. Nessun 10° rango preparato.
    spellTable: {
        cantrips: 2, // "prepare one 1st-rank spell and 2 cantrips": il numero prima del + della colonna Cantrips
        noTenthRank: true,
        perDay: {
            1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 2, 1], 8: [2, 2, 2, 2],
            9: [2, 2, 2, 2, 1], 10: [2, 2, 2, 2, 2], 11: [2, 2, 2, 2, 2, 1], 12: [2, 2, 2, 2, 2, 2],
            13: [2, 2, 2, 2, 2, 2, 1], 14: [2, 2, 2, 2, 2, 2, 2], 15: [2, 2, 2, 2, 2, 2, 2, 1], 16: [2, 2, 2, 2, 2, 2, 2, 2],
            17: [2, 2, 2, 2, 2, 2, 2, 2, 1], 18: [2, 2, 2, 2, 2, 2, 2, 2, 2], 19: [2, 2, 2, 2, 2, 2, 2, 2, 2], 20: [2, 2, 2, 2, 2, 2, 2, 2, 2],
        },
    },
    // Punti Focus: "start with a focus pool of 1"; Third Apparition (7th) +1; Fourth Apparition (15th) +1 (massimo 3)
    focusSteps: [[1, 1], [7, 2], [15, 3]],
    apparitions: {
        // "choose two apparitions" ... Third Apparition (7th): three; Fourth Apparition (15th): four
        count: [[1, 2], [7, 3], [15, 4]],
        // Tabella "Animist Spells per Day": numero dopo il + di ogni rango; 10° rango (ultimo elemento a 19-20): slot di Supreme Incarnation
        slots: {
            1: [1], 2: [1], 3: [1, 1], 4: [1, 1], 5: [1, 1, 1], 6: [1, 1, 1], 7: [1, 1, 1, 1], 8: [1, 1, 1, 1],
            9: [1, 1, 1, 1, 1], 10: [2, 2, 2, 1, 1], 11: [2, 2, 2, 2, 1, 1], 12: [2, 2, 2, 2, 1, 1],
            13: [2, 2, 2, 2, 2, 1, 1], 14: [2, 2, 2, 2, 2, 1, 1], 15: [2, 2, 2, 2, 2, 2, 1, 1], 16: [2, 2, 2, 2, 2, 2, 1, 1],
            17: [2, 2, 2, 2, 2, 2, 2, 1, 1], 18: [2, 2, 2, 2, 2, 2, 2, 1, 1], 19: [2, 2, 2, 2, 2, 2, 2, 2, 1, 1], 20: [2, 2, 2, 2, 2, 2, 2, 2, 1, 1],
        },
        // Colonna Cantrips, numero dopo il +: 2; 3 dal 7°; 4 dal 15°
        cantrips: [[1, 2], [7, 3], [15, 4]],
        // Apparition Skills: addestrato; "At 8th level and beyond ... expert proficiency in their apparition skills; at 16th level ... master"
        loreRank: [[1, 'T'], [8, 'E'], [16, 'M']],
    },
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting`; le apparizioni sintonizzate (2/3/4 per livello) e la primaria si scelgono a parte
    prepare: (character, level) => {
        const count = level >= 15 ? 4 : level >= 7 ? 3 : 2;
        return initializeSpellcastingForClass({
            ...character,
            animistApparitions: { boundApparitions: APPARITIONS.slice(0, count), primaryApparition: APPARITIONS[0] },
        });
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Sag+3 Des+2 Cos+1 Car+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Sag: mezzo aumento); L20 +5/+5/+4/+4.
    // Armatura: Leather +1, tetto Des +4; competenza leggera T fino al 10, E dall'11 (Expert Protections).
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2) + 0, // Des +2, Leather +1, addestrato, nessuna runa
            hp: 8 + (8 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 3 + (1 + 4), // Sag +3, esperto
            perception: 3 + (1 + 2), // Sag +3
            classDC: 10 + 3 + (1 + 2), // Sag +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato, nessuna potenza
            damage: '1d4', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 1 + (5 + 2) + 1, // Des +3, potenza +1
            hp: 8 + (8 + 2) * 5,
            fortitude: 2 + (5 + 4), // esperto dal 3
            reflex: 3 + (5 + 2), // esperto dall'11
            will: 4 + (5 + 4),
            perception: 4 + (5 + 2), // esperto dal 9
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // colpitrice, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 1 + (10 + 2) + 2, // Des +4 (tetto +4), leggera ancora addestrata (esperta dall'11), potenza +2
            hp: 8 + (8 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // esperto dal 3, resiliente +1
            reflex: 4 + (10 + 2) + 1, // addestrato (esperto dall'11)
            will: 4 + (10 + 4) + 1, // esperto (maestro dal 13)
            perception: 4 + (10 + 4), // esperto dal 9
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi semplici esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 4 + 1 + (20 + 4) + 3, // Des +5 ma tetto +4; Expert Protections: esperto dall'11; potenza +3
            hp: 8 + (8 + 4) * 20,
            fortitude: 4 + (20 + 4) + 2, // resiliente +2
            reflex: 5 + (20 + 4) + 2, // esperto dall'11
            will: 5 + (20 + 6) + 2, // maestro dal 13
            perception: 5 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot preparati, trucchetti preparati, focus, apparizioni sintonizzate, slot e trucchetti da apparizione (dalla tabella del manuale)
    spellAnchors: {
        1: { cantrips: 2, slots: { 1: 1 }, focus: 1, apparitions: 2, apparitionSlots: { 1: 1 }, apparitionCantrips: 2 },
        5: { cantrips: 2, slots: { 1: 2, 2: 2, 3: 1 }, focus: 1, apparitions: 2, apparitionSlots: { 1: 1, 2: 1, 3: 1 }, apparitionCantrips: 2 },
        10: {
            cantrips: 2, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, focus: 2, apparitions: 3,
            apparitionSlots: { 1: 2, 2: 2, 3: 2, 4: 1, 5: 1 }, apparitionCantrips: 3,
        },
        20: {
            cantrips: 2,
            slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2 },
            focus: 3,
            apparitions: 4,
            apparitionSlots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 1, 10: 1 },
            apparitionCantrips: 4,
        },
    },
    // Divergenze trovate dal confronto con il manuale (NON corrette qui: bug candidati, vedi docs/report-fix/f5-L5-7b.md)
    known: [
        // (B389, B390, B391, B392 corretti: tutte le known di L5-7b sono state tolte)
    ],
    // Abilità: Leather con For +0 (Forza richiesta +0): nessuna penalità. Religione e Natura (scelta di classe) addestrate dalla classe; Medicina e Diplomazia libere.
    skillAnchors: {
        1: { religion: 3 + (1 + 2), nature: 3 + (1 + 2), medicine: 3 + (1 + 2), diplomacy: 1 + (1 + 2), arcana: 0, stealth: 2, athletics: 0 },
        5: { religion: 4 + (5 + 4), nature: 4 + (5 + 4), medicine: 4 + (5 + 2), diplomacy: 2 + (5 + 2), arcana: 0, stealth: 3, athletics: 0 },
        10: { religion: 4 + (10 + 6), nature: 4 + (10 + 4), medicine: 4 + (10 + 4), diplomacy: 3 + (10 + 2), arcana: 0, stealth: 4, athletics: 0 },
        20: { religion: 5 + (20 + 8), nature: 5 + (20 + 6), medicine: 5 + (20 + 6), diplomacy: 4 + (20 + 6), arcana: 0, stealth: 5, athletics: 0 },
    },
};

export default spec;
