/**
 * PG di riferimento: Evocatore (Summoner, versione Remaster), umano, Car chiave, eidolon Angelo (chiave Forza), senza armatura, bastone.
 *
 * Fonte dei passi di rango, dei PF, degli slot e del repertorio: Pathfinder Impossible Magic (Remastered), cap. "Summoner":
 * `PF 2e - Impossible Magic.txt` righe ~4170-4224 (proprietà iniziali), ~4241-4296 (tabella SUMMONER ADVANCEMENT),
 * ~4436-4496 (Spell Repertoire e tabella SUMMONER SPELLS PER DAY), ~4498-4533 (Link Spells, focus), ~4538-4645 (privilegi di classe),
 * ~4647-4680 (competenze e caratteristiche dell'eidolon), ~4770-4800 (Angel Eidolon).
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / eidolonTemplates / JSON Foundry.
 * Arma: Staff (arma semplice, Player Core, cap. 6 "Weapons"). Il vecchio testo di Secrets of Magic (tabella "2-4", slot che si perdono
 * dal 5°) NON è usato: la versione Remaster ha 2 slot per rango, 1 nel rango appena sbloccato, fino al 9°.
 *
 * Scelte di progetto:
 * - Caratteristica chiave Car ("Your key attribute is Charisma": attacco e CD degli incantesimi usano la Carisma); stessi aumenti dello Psichico.
 * - Eidolon: Angelo (tradizione divina; abilità Diplomazia e Religione), chiave Forza (+4 Forza, +2 Destrezza, Con +1 Int -1 Sag +1 Car +2).
 *   I numeri dell'eidolon (CA, salvezze, Percezione, Colpo, danno, PF condivisi) stanno in `summonerExtras.test.ts`.
 * - Competenze: Percezione addestrata, Shared Vigilance (3°) esperto; Tempra esperta, Twin Juggernauts (11°) maestra; Riflessi addestrati,
 *   Shared Reflexes (9°) esperti; Volontà esperta, Shared Resolve (15°) maestra; armi semplici e senz'armi addestrate, Simple Weapon Expertise
 *   (11°) esperto; difesa senza armatura addestrata, Defensive Robes (13°) esperta; CD di classe addestrata (nessun avanzamento);
 *   incantesimi addestrati, Expert Spellcaster (9°), Master Spellcaster (17°).
 * - Weapon Specialization (13°): +2/+3/+4 con armi e attacchi senz'armi esperti/maestri/leggendari; l'Evocatore non ha versione maggiore
 *   (Greater Eidolon Specialization è dell'eidolon).
 * - Slot: tabella SUMMONER SPELLS PER DAY (5 trucchetti; 1 slot di 1° rango al 1°, poi due per rango e uno solo nel rango appena sbloccato); niente 10° rango.
 *   Repertorio: "Each time you get a spell slot ... you add a spell to your spell repertoire of the same rank": uno per slot.
 * - Punti Focus: "you start with a focus pool of 1 Focus Point" (evolution surge); senza talenti non cresce.
 * - Abilità: "trained in one or more skills determined by your eidolon" (Angelo: Diplomacy, Religion) + "3 plus your Intelligence modifier" (Int +0: tre).
 * Il PG-tipo non ha background né talenti che cambino i numeri.
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 B)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'summoner',
    className: 'Summoner',
    source: 'Impossible Magic (Remastered), Summoner (SUMMONER ADVANCEMENT, SUMMONER SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'cha',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Summoner: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['cha', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'cha', // "an attribute boost to Charisma"
        free: ['cha', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['cha', 'dex', 'con', 'wis'], 10: ['cha', 'dex', 'con', 'wis'], 15: ['cha', 'dex', 'con', 'wis'], 20: ['cha', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [3, 'E']], // Initial: trained; Shared Vigilance (3rd): expert
        fortitude: [[1, 'E'], [11, 'M']], // Initial: expert; Twin Juggernauts (11th): master
        reflex: [[1, 'T'], [9, 'E']], // Initial: trained; Shared Reflexes (9th): expert
        will: [[1, 'E'], [15, 'M']], // Initial: expert; Shared Resolve (15th): master
        classDC: [[1, 'T']], // "Trained in summoner class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: addestrato senza armatura (nessuna armatura); Defensive Robes (13th): esperto
            unarmored: [[1, 'T'], [13, 'E']],
            light: [], medium: [], heavy: [],
        },
        weapon: {
            // Initial: armi semplici e attacchi senz'armi addestrato; Simple Weapon Expertise (11th); nessuna padronanza oltre
            simple: [[1, 'T'], [11, 'E']],
            unarmed: [[1, 'T'], [11, 'E']],
            martial: [], advanced: [],
        },
        // Initial: attacco e CD degli incantesimi addestrati; Expert Spellcaster (9th), Master Spellcaster (17th)
        spell: [[1, 'T'], [9, 'E'], [17, 'M']],
    },
    spellAbility: 'cha', // "your spell attack modifier and spell DC use your Charisma modifier"
    // Weapon Specialization (13th); nessuna versione maggiore per l'Evocatore (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // Angelo: Diplomacy e Religion + "3 plus your Intelligence modifier" (Int +0: tre)
        trained: ['Diplomacy', 'Religion', 'Deception', 'Intimidation', 'Occultism'],
        // Diplomazia e Religione le addestra il tipo di eidolon (classSpecializationId): a mano solo le tre libere, come la UI
        manualTraining: ['Deception', 'Intimidation', 'Occultism'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Diplomacy', 5: 'Religion', 7: 'Diplomacy', 9: 'Deception', 11: 'Religion', 13: 'Intimidation', 15: 'Diplomacy', 17: 'Occultism', 19: 'Religion' },
    },
    // Tipo di eidolon: Angel Eidolon (class-features/summoner/angel-eidolon.json), salvato in `classSpecializationId`
    classChoices: { classSpecializationId: 'hippAZGFRtFd26dd' },
    // Nessuna armatura; Staff con rune per livello (stesso schema dello Psichico)
    gear: {
        1: { weapon: { ...staff, potency: 0, striking: 0 } },
        5: { weapon: { ...staff, potency: 1, striking: 1 } },
        10: { weapon: { ...staff, potency: 2, striking: 1 } },
        20: { weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Summoner Spells per Day" (Impossible Magic, righe ~4465-4496), copiata riga per riga: nessun 10° rango.
    spellTable: {
        cantrips: 5, // colonna "Cantrips" = 5
        perDay: {
            1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 2, 1], 8: [2, 2, 2, 2],
            9: [2, 2, 2, 2, 1], 10: [2, 2, 2, 2, 2], 11: [2, 2, 2, 2, 2, 1], 12: [2, 2, 2, 2, 2, 2],
            13: [2, 2, 2, 2, 2, 2, 1], 14: [2, 2, 2, 2, 2, 2, 2], 15: [2, 2, 2, 2, 2, 2, 2, 1], 16: [2, 2, 2, 2, 2, 2, 2, 2],
            17: [2, 2, 2, 2, 2, 2, 2, 2, 1], 18: [2, 2, 2, 2, 2, 2, 2, 2, 2], 19: [2, 2, 2, 2, 2, 2, 2, 2, 2], 20: [2, 2, 2, 2, 2, 2, 2, 2, 2],
        },
        noTenthRank: true, // la tabella si ferma al 9° rango anche a 19-20
        // Un incantesimo di repertorio per slot ("Each time you get a spell slot ... you add a spell to your spell repertoire of the same rank")
        repertoire: {},
    },
    // "you start with a focus pool of 1 Focus Point"; senza talenti resta 1
    focusPool: 1,
    // Come la UI: scegliere la classe inizializza il blocco `spellcasting` (slot, tradizione, competenza) prima del ricalcolo
    prepare: character => initializeSpellcastingForClass(character),
    // Àncore scritte a mano, con la derivazione. Modificatori (stessi aumenti dello Psichico): L1 Car+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 2 + 0 + (1 + 2), // Des +2, senza armatura (addestrato), nessuna runa
            hp: 8 + (10 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2), // addestrato (esperto dal 3)
            classDC: 10 + 3 + (1 + 2), // Car +3, addestrato
            attack: 0 + (1 + 2) + 0, // For +0, bastone (arma semplice) addestrato, nessuna potenza
            damage: '1d4', // For +0
            spellDC: 10 + 3 + (1 + 2),
            spellAttack: 3 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 0 + (5 + 2),
            hp: 8 + (10 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 3 + (5 + 2), // ancora addestrato (esperto dal 9)
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4), // esperto dal 3 (Shared Vigilance)
            classDC: 10 + 4 + (5 + 2),
            attack: 0 + (5 + 2) + 1, // potenza +1
            damage: '2d4', // colpitrice, For +0, specializzazione dal 13
            spellDC: 10 + 4 + (5 + 2), // ancora addestrato (esperto dal 9)
            spellAttack: 4 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 0 + (10 + 2), // senza armatura ancora addestrato (esperto dal 13)
            hp: 8 + (10 + 3) * 10,
            fortitude: 3 + (10 + 4), // ancora esperto (maestro dall'11)
            reflex: 4 + (10 + 4), // esperto dal 9
            will: 3 + (10 + 4), // esperto (maestro dal 15)
            perception: 3 + (10 + 4),
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi semplici esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 9
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 5 + 0 + (20 + 4), // Defensive Robes: esperto senza armatura dal 13
            hp: 8 + (10 + 4) * 20,
            fortitude: 4 + (20 + 6), // maestro dall'11 (Twin Juggernauts)
            reflex: 5 + (20 + 4),
            will: 4 + (20 + 6), // maestro dal 15 (Shared Resolve)
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 6), // maestro dal 17
            spellAttack: 5 + (20 + 6),
        },
    },
    // Àncore a mano di slot, trucchetti, repertorio e focus.
    spellAnchors: {
        1: { cantrips: 5, slots: { 1: 1 }, repertoire: { 1: 1 }, focus: 1 },
        5: { cantrips: 5, slots: { 1: 2, 2: 2, 3: 1 }, repertoire: { 1: 2, 2: 2, 3: 1 }, focus: 1 },
        10: { cantrips: 5, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, repertoire: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, focus: 1 },
        20: {
            cantrips: 5,
            slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2 },
            repertoire: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2 },
            focus: 1,
        },
    },
    known: [],
    skillAnchors: {
        // Nessuna armatura: nessuna penalità. Angelo: Diplomazia e Religione; Inganno, Intimidazione e Occultismo dalle tre abilità libere.
        1: { diplomacy: 3 + (1 + 2), religion: 1 + (1 + 2), deception: 3 + (1 + 2), intimidation: 3 + (1 + 2), occultism: 0 + (1 + 2), arcana: 0, medicine: 1, stealth: 2 },
        5: { diplomacy: 4 + (5 + 4), religion: 2 + (5 + 4), deception: 4 + (5 + 2), intimidation: 4 + (5 + 2), occultism: 0 + (5 + 2), arcana: 0, medicine: 2, stealth: 3 },
        10: { diplomacy: 4 + (10 + 6), religion: 3 + (10 + 4), deception: 4 + (10 + 4), intimidation: 4 + (10 + 2), occultism: 0 + (10 + 2), arcana: 0, medicine: 3, stealth: 4 },
        20: { diplomacy: 5 + (20 + 8), religion: 4 + (20 + 8), deception: 5 + (20 + 4), intimidation: 5 + (20 + 4), occultism: 0 + (20 + 4), arcana: 0, medicine: 4, stealth: 5 },
    },
};

export default spec;
