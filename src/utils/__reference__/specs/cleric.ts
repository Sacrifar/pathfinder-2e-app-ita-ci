/**
 * PG di riferimento: Chierico (Cleric), umano, Sag chiave, dottrina Chierico Clericato (cloistered cleric), Iomedae (Fonte curativa),
 * senza armatura, Mazza (arma semplice).
 *
 * Fonte dei passi di rango, dei PF, degli slot e della Fonte Divina: Player Core, cap. 3 "Cleric" (tabella CLERIC ADVANCEMENT,
 * "Doctrine", "Cleric Spellcasting", "Divine Font", tabella CLERIC SPELLS PER DAY), `PF 2e - Player Core.txt` righe ~8606-8900.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 *
 * Scelta di progetto: la dottrina è il Clericato (cloistered), la stessa che il motore usa di default (classProgressions: "defaults to
 * the Cloistered Cleric doctrine"); il Chierico Combattente (warpriest) ha gradi di armatura, Tempra, armi e incantesimi diversi e
 * resta come variante per un lotto successivo (analisi-fase5 §3, "varianti"). Gradi del Clericato (Player Core, righe ~8850-8863):
 *   1° dottrina (1°): talento Domain Initiate; 2° (3°): Tempra esperta; 3° (7°): attacco e CD degli incantesimi esperti;
 *   4° (11°): armi (favorita, semplici, senz'armi) esperte; 5° (15°): incantesimi maestri; ultima (19°): incantesimi leggendari.
 * Iniziali del Chierico: Percezione, Tempra, Riflessi addestrati, Volontà esperta, senza armatura addestrato, armature non addestrate,
 * armi semplici e senz'armi addestrate, attacco/CD degli incantesimi e CD di classe addestrati.
 * Privilegi di livello: Perception Expertise (5°), Resolute Faith (9°: Volontà maestra), Lightning Reflexes (11°: Riflessi esperti),
 * Divine Defense (13°: senza armatura esperto), Weapon Specialization (13°), Miraculous Spell (19°: slot di 10° rango).
 *
 * Divinità: Iomedae (Player Core, riga ~3290): Fonte divina "heal", santificazione "deve essere santa", abilità divina Intimidazione.
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-3).
 * Fonte Divina: gli slot extra di Guarigione stanno in `spellcasting.restrictedSlots` (non in `spellSlots`): la tabella della spec li
 * porta in `divineFont` e il test li controlla a parte (4 al 1° livello, 5 al 5°, 6 al 15°, al rango più alto che si può lanciare).
 */
import type { ReferenceSpec } from '../referenceSpec';
import type { Character } from '../../../types';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Mace: Player Core, tabella "Simple Melee Weapons" (riga ~21322): 1d6 B, gruppo Club
const mace = { name: 'Mace', category: 'simple', group: 'club', die: 6, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'cleric',
    className: 'Cleric',
    source: 'Player Core, Cleric (CLERIC ADVANCEMENT, CLERIC SPELLS PER DAY, Divine Font)',
    ancestry: 'Human',
    key: 'wis',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 8, // Cleric: "8 plus your Constitution modifier"
    boosts: {
        ancestry: ['wis', 'con'], // Umano: due aumenti liberi
        background: [],
        class: 'wis', // "an attribute boost to Wisdom"
        free: ['wis', 'con', 'dex', 'str'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['wis', 'con', 'dex', 'str'], 10: ['wis', 'con', 'dex', 'str'], 15: ['wis', 'con', 'dex', 'str'], 20: ['wis', 'con', 'dex', 'str'] },
    },
    ranks: {
        perception: [[1, 'T'], [5, 'E']], // Initial: trained; Perception Expertise (5th)
        fortitude: [[1, 'T'], [3, 'E']], // Initial: trained; Clericato, seconda dottrina (3°): esperta
        reflex: [[1, 'T'], [11, 'E']], // Initial: trained; Lightning Reflexes (11th)
        will: [[1, 'E'], [9, 'M']], // Initial: expert; Resolute Faith (9th)
        classDC: [[1, 'T']], // "Trained in cleric class DC": nessun avanzamento nel Clericato
        armor: {
            // Initial: armature non addestrate, addestrato senza armatura; Divine Defense (13th). Il Clericato non ha armature.
            unarmored: [[1, 'T'], [13, 'E']],
            light: [], medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici e senz'armi addestrate; Clericato quarta dottrina (11°): esperte (semplici e senz'armi)
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: trained; Clericato: Third Doctrine (7th) expert, Fifth Doctrine (15th) master, Final Doctrine (19th) legendary
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'wis', // "Since your key attribute is Wisdom, your spell attack modifier and spell DC use your Wisdom modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per il Chierico
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Religion" + abilità della divinità (Iomedae: Intimidazione) + "2 plus your Intelligence modifier" (Int +0: due)
        trained: ['Religion', 'Intimidation', 'Diplomacy', 'Medicine'],
        manualTraining: ['Diplomacy', 'Medicine'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Religion', 5: 'Medicine', 7: 'Religion', 9: 'Diplomacy', 11: 'Intimidation', 13: 'Medicine', 15: 'Religion', 17: 'Diplomacy', 19: 'Intimidation' },
    },
    // Nessuna armatura; Mazza con rune per livello (stesso schema degli altri PG: potenza +1/+2/+3, colpitrice normale/maggiore)
    gear: {
        1: { weapon: { ...mace, potency: 0, striking: 0 } },
        5: { weapon: { ...mace, potency: 1, striking: 1 } },
        10: { weapon: { ...mace, potency: 2, striking: 1 } },
        20: { weapon: { ...mace, potency: 3, striking: 3 } },
    },
    // Tabella "Cleric Spells per Day" (Player Core, riga ~8765), copiata riga per riga. L'asterisco della tabella è la Fonte Divina,
    // che si aggiunge agli slot indicati (non è inclusa nei numeri). Il 10° rango è lo slot unico di Miraculous Spell (19th).
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [2], 2: [3], 3: [3, 2], 4: [3, 3], 5: [3, 3, 2], 6: [3, 3, 3], 7: [3, 3, 3, 2], 8: [3, 3, 3, 3],
            9: [3, 3, 3, 3, 2], 10: [3, 3, 3, 3, 3], 11: [3, 3, 3, 3, 3, 2], 12: [3, 3, 3, 3, 3, 3],
            13: [3, 3, 3, 3, 3, 3, 2], 14: [3, 3, 3, 3, 3, 3, 3], 15: [3, 3, 3, 3, 3, 3, 3, 2], 16: [3, 3, 3, 3, 3, 3, 3, 3],
            17: [3, 3, 3, 3, 3, 3, 3, 3, 2], 18: [3, 3, 3, 3, 3, 3, 3, 3, 3], 19: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1], 20: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
        },
        // Divine Font (Healing Font): "4 additional spell slots ... 5 at 5th level, 6 at 15th level"
        divineFont: [[1, 4], [5, 5], [15, 6]],
    },
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting`; divinità e santificazione come il Campione
    prepare: (character: Character): Character => initializeSpellcastingForClass({ ...character, deityId: 'deity-iomedae', sanctification: 'holy' }),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+1 Des+1 Cos+2 Sag+3; L5 +2/+2/+3/+4; L10 +3/+3/+4/+4; L20 +4/+4/+5/+5 (Int e Car restano +0).
    anchors: {
        1: {
            ac: 10 + 1 + 0 + (1 + 2), // Des +1, senza armatura (addestrato)
            hp: 8 + (8 + 2) * 1,
            fortitude: 2 + (1 + 2), // Cos +2, addestrato (esperto dal 3)
            reflex: 1 + (1 + 2),
            will: 3 + (1 + 4), // Sag +3, esperto
            perception: 3 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // Sag +3, addestrato
            attack: 1 + (1 + 2) + 0, // For +1, mazza (arma semplice) addestrato, nessuna potenza
            damage: '1d6+1',
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 2 + 0 + (5 + 2),
            hp: 8 + (8 + 3) * 5,
            fortitude: 3 + (5 + 4), // esperto dal 3
            reflex: 2 + (5 + 2),
            will: 4 + (5 + 4),
            perception: 4 + (5 + 4), // esperto dal 5
            classDC: 10 + 4 + (5 + 2),
            attack: 2 + (5 + 2) + 1, // potenza +1
            damage: '2d6+2', // striking, For +2, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 3 + 0 + (10 + 2), // senza armatura ancora addestrato (esperto dal 13)
            hp: 8 + (8 + 4) * 10,
            fortitude: 4 + (10 + 4),
            reflex: 3 + (10 + 2), // esperto dall'11
            will: 4 + (10 + 6), // maestro dal 9
            perception: 4 + (10 + 4),
            classDC: 10 + 4 + (10 + 2),
            attack: 3 + (10 + 2) + 2, // semplici esperte dall'11; potenza +2
            damage: '2d6+3',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 4 + 0 + (20 + 4), // Divine Defense: esperto senza armatura dal 13
            hp: 8 + (8 + 5) * 20,
            fortitude: 5 + (20 + 4), // resta esperto (maestro solo per il Chierico Combattente)
            reflex: 4 + (20 + 4),
            will: 5 + (20 + 6),
            perception: 5 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 4 + (20 + 4) + 3, // semplici esperte dall'11, potenza +3
            damage: '4d6+6', // major striking (4 dadi), For +4, Weapon Specialization esperto +2
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot e trucchetti: tabella del manuale (nessuno slot di scuola); la Fonte Divina è nelle àncore `divineFont`.
    spellAnchors: {
        1: { cantrips: 5, slots: { 1: 2 }, divineFont: { rank: 1, slots: 4 } },
        5: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 2 }, divineFont: { rank: 3, slots: 5 } },
        10: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }, divineFont: { rank: 5, slots: 5 } },
        20: { cantrips: 5, slots: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 1 }, divineFont: { rank: 9, slots: 6 } }, // il 10° rango non riceve slot di Fonte
    },
    skillAnchors: {
        // Nessuna armatura: nessuna penalità. Abilità non elencate = non addestrate (caratteristica pura).
        1: { religion: 3 + (1 + 2), intimidation: 0 + (1 + 2), diplomacy: 0 + (1 + 2), medicine: 3 + (1 + 2), stealth: 1, acrobatics: 1, athletics: 1, nature: 3, arcana: 0 },
        5: { religion: 4 + (5 + 4), medicine: 4 + (5 + 4), diplomacy: 0 + (5 + 2), intimidation: 0 + (5 + 2), stealth: 2, athletics: 2, nature: 4 },
        10: { religion: 4 + (10 + 6), medicine: 4 + (10 + 4), diplomacy: 0 + (10 + 4), intimidation: 0 + (10 + 2), stealth: 3, athletics: 3 },
        20: { religion: 5 + (20 + 8), medicine: 5 + (20 + 6), diplomacy: 0 + (20 + 6), intimidation: 0 + (20 + 6), stealth: 4, athletics: 4 },
    },
};

export default spec;
