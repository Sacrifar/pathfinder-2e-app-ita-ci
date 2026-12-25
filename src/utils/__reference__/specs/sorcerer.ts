/**
 * PG di riferimento: Stregone (Sorcerer), umano, Car chiave, lignaggio Aberrante (predefinito, dichiarato), senza armatura, bastone.
 *
 * Fonte dei passi di rango, dei PF, degli slot e del repertorio: Player Core 2, cap. 3 "Sorcerer" (tabella SORCERER ADVANCEMENT, privilegi,
 * "Spell Repertoire", "Aberrant", tabella SORCERER SPELLS PER DAY a pag. 147, che nel `.txt` manca perché è un'immagine: letta dal PDF
 * `01_PF2R - Player Core 2.pdf` pagina 148 con pypdf), `01_PF2R - Player Core 2.txt` righe ~8970-9140.
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 * Arma: Staff (arma semplice, Player Core cap. 6 "Weapons", riga ~21330).
 *
 * Scelte di progetto:
 * - Lignaggio: Aberrante (occulto; abilità Intimidazione e Occultismo; Doni: trucchetto daze, 1° phantom pain, 2° stupefy, ... 9° unfathomable song).
 *   Le abilità del lignaggio sono addestrate dal lignaggio stesso (non dai "2 + Int" liberi).
 * - Repertorio: "Each time you get a spell slot ... you add a spell to your spell repertoire of the same rank. When you gain a new rank of
 *   spells, your first new spell is always the sorcerous gift spell": un incantesimo per slot (i Doni sono dentro il numero). A livello 1:
 *   due di 1° rango a scelta + il dono di 1° = 3 incantesimi (3 slot), quattro trucchetti + il dono = 5. "Bloodline Paragon": due incantesimi
 *   di 10° rango nel repertorio e uno slot di 10°.
 * - Punti Focus: "you start with a focus pool of 1 Focus Point" (incantesimo del lignaggio iniziale) e senza talenti non cresce.
 * Il PG-tipo non ha background né talenti che cambino i numeri (limite dichiarato nel report f5-L5-4).
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 B)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'sorcerer',
    className: 'Sorcerer',
    source: 'Player Core 2, Sorcerer (SORCERER ADVANCEMENT, SORCERER SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'cha',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 6, // Sorcerer: "6 plus your Constitution modifier"
    boosts: {
        ancestry: ['cha', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'cha', // "an attribute boost to Charisma"
        free: ['cha', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['cha', 'dex', 'con', 'wis'], 10: ['cha', 'dex', 'con', 'wis'], 15: ['cha', 'dex', 'con', 'wis'], 20: ['cha', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [11, 'E']], // Initial: trained; Perception Expertise (11th)
        fortitude: [[1, 'T'], [5, 'E']], // Initial: trained; Magical Fortitude (5th)
        reflex: [[1, 'T'], [9, 'E']], // Initial: trained; Reflex Expertise (9th)
        will: [[1, 'E'], [17, 'M']], // Initial: expert; Majestic Will (17th, master); nessun leggendario
        classDC: [[1, 'T']], // "Trained in sorcerer class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: non addestrato in tutte le armature, addestrato senza armatura; Defensive Robes (13th)
            unarmored: [[1, 'T'], [13, 'E']],
            light: [], medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici e attacchi senz'armi addestrato; Weapon Expertise (11th); nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Spellcaster (7th), Master Spellcaster (15th), Legendary Spellcaster (19th)
        spell: [[1, 'T'], [7, 'E'], [15, 'M'], [19, 'L']],
    },
    spellAbility: 'cha', // "Since your key attribute is Charisma, your spell attack modifier and spell DC use your Charisma modifier"
    // Weapon Specialization (13th) e nessuna versione maggiore per lo Stregone (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in two skills determined by your bloodline" (Aberrant: Intimidation, Occultism) + "2 plus your Intelligence modifier" (Int +0: due)
        trained: ['Intimidation', 'Occultism', 'Deception', 'Diplomacy'],
        manualTraining: ['Deception', 'Diplomacy'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Occultism', 5: 'Intimidation', 7: 'Occultism', 9: 'Deception', 11: 'Diplomacy', 13: 'Intimidation', 15: 'Occultism', 17: 'Deception', 19: 'Diplomacy' },
    },
    // Il lignaggio si salva in `classSpecializationId` (bloodline_aberrant)
    classChoices: { classSpecializationId: 'bloodline_aberrant' },
    // Nessuna armatura; Staff con rune per livello (stesso schema del Mago)
    gear: {
        1: { weapon: { ...staff, potency: 0, striking: 0 } },
        5: { weapon: { ...staff, potency: 1, striking: 1 } },
        10: { weapon: { ...staff, potency: 2, striking: 1 } },
        20: { weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Sorcerer Spells per Day" (Player Core 2, pag. 147), copiata riga per riga. Il 10° rango è lo slot unico di Bloodline Paragon (19°).
    spellTable: {
        cantrips: 5,
        perDay: {
            1: [3], 2: [4], 3: [4, 3], 4: [4, 4], 5: [4, 4, 3], 6: [4, 4, 4], 7: [4, 4, 4, 3], 8: [4, 4, 4, 4],
            9: [4, 4, 4, 4, 3], 10: [4, 4, 4, 4, 4], 11: [4, 4, 4, 4, 4, 3], 12: [4, 4, 4, 4, 4, 4],
            13: [4, 4, 4, 4, 4, 4, 3], 14: [4, 4, 4, 4, 4, 4, 4], 15: [4, 4, 4, 4, 4, 4, 4, 3], 16: [4, 4, 4, 4, 4, 4, 4, 4],
            17: [4, 4, 4, 4, 4, 4, 4, 4, 3], 18: [4, 4, 4, 4, 4, 4, 4, 4, 4], 19: [4, 4, 4, 4, 4, 4, 4, 4, 4, 1], 20: [4, 4, 4, 4, 4, 4, 4, 4, 4, 1],
        },
        // Un incantesimo di repertorio per slot (Doni del lignaggio compresi); Bloodline Paragon: "Add two common 10th-rank spells of your tradition to your repertoire"
        repertoire: { tenthRank: 2 },
    },
    focusPool: 1, // "you start with a focus pool of 1 Focus Point"
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 Car+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (Car: mezzo aumento); L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 2 + 0 + (1 + 2), // Des +2, senza armatura (addestrato), nessuna runa
            hp: 8 + (6 + 1) * 1,
            fortitude: 1 + (1 + 2), // Cos +1, addestrato
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2),
            classDC: 10 + 3 + (1 + 2), // Car +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato, nessuna potenza
            damage: '1d4', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 0 + (5 + 2),
            hp: 8 + (6 + 2) * 5,
            fortitude: 2 + (5 + 4), // esperto dal 5 (Magical Fortitude)
            reflex: 3 + (5 + 2), // esperto dal 9
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // colpitrice, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 7)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 0 + (10 + 2), // senza armatura ancora addestrato (esperto dal 13)
            hp: 8 + (6 + 3) * 10,
            fortitude: 3 + (10 + 4),
            reflex: 4 + (10 + 4), // esperto dal 9
            will: 3 + (10 + 4), // maestro dal 17
            perception: 3 + (10 + 2), // esperto dall'11
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi semplici esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 5 + 0 + (20 + 4), // Defensive Robes: esperto senza armatura dal 13
            hp: 8 + (6 + 4) * 20,
            fortitude: 4 + (20 + 4),
            reflex: 5 + (20 + 4),
            will: 4 + (20 + 6), // maestro dal 17
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot, trucchetti, repertorio e focus: tabella del manuale; repertorio = slot (i Doni sono dentro); 10° rango: due incantesimi
    spellAnchors: {
        1: { cantrips: 4 + 1, slots: { 1: 3 }, repertoire: { 1: 2 + 1 }, focus: 1 },
        5: { cantrips: 4 + 1, slots: { 1: 4, 2: 4, 3: 3 }, repertoire: { 1: 4, 2: 4, 3: 3 }, focus: 1 },
        10: { cantrips: 4 + 1, slots: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }, repertoire: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 }, focus: 1 },
        20: {
            cantrips: 4 + 1,
            slots: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 1 },
            repertoire: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 2 },
            focus: 1,
        },
    },
    skillAnchors: {
        // Nessuna armatura: nessuna penalità. Il lignaggio addestra Intimidazione e Occultismo; abilità non elencate = non addestrate.
        1: { occultism: 0 + (1 + 2), intimidation: 3 + (1 + 2), deception: 3 + (1 + 2), diplomacy: 3 + (1 + 2), arcana: 0, medicine: 1, stealth: 2 },
        5: { occultism: 0 + (5 + 4), intimidation: 4 + (5 + 4), deception: 4 + (5 + 2), diplomacy: 4 + (5 + 2), arcana: 0, medicine: 2, stealth: 3 },
        10: { occultism: 0 + (10 + 6), intimidation: 4 + (10 + 4), deception: 4 + (10 + 4), diplomacy: 4 + (10 + 2), arcana: 0, medicine: 3, stealth: 4 },
        20: { occultism: 0 + (20 + 8), intimidation: 5 + (20 + 6), deception: 5 + (20 + 6), diplomacy: 5 + (20 + 6), arcana: 0, medicine: 4, stealth: 5 },
    },
};

export default spec;
