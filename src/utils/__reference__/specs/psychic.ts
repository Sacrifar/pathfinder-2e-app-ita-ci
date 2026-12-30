/**
 * PG di riferimento: Psichico (Psychic), umano, Car chiave (mente subconscia Emotional Acceptance), mente cosciente The Distant Grasp,
 * senza armatura, bastone.
 *
 * Fonte dei passi di rango, dei PF, degli slot, del repertorio e della mente cosciente: Pathfinder Dark Archive (Remastered),
 * cap. "Psychic": `PF 2e - Dark Archive (Remastered).txt` righe ~360-433 (proprietà iniziali), ~454-520 (Psychic Spellcasting, Spell Repertoire,
 * Psi Cantrips and Amps), ~527-572 (tabella PSYCHIC ADVANCEMENT), ~574-597 (tabella PSYCHIC SPELLS PER DAY), ~751-860 (privilegi di classe),
 * ~813-860 (Emotional Acceptance), ~900-948 (Conscious Mind, The Distant Grasp).
 * Nessun valore viene da classProgressions / classAbilityProgressions / spellSlotProgression / JSON Foundry.
 * Arma: Staff (arma semplice, Player Core, cap. 6 "Weapons").
 *
 * Scelte di progetto:
 * - Mente subconscia: Emotional Acceptance (Car; "Your key attribute is Charisma"): attacco e CD degli incantesimi usano la Carisma.
 *   Con Int +0 le abilità addestrate in più sono tre ("3 plus your Intelligence modifier"); la variante Int (Gathered Lore, Precise Discipline)
 *   non è coperta (limite dichiarato).
 * - Mente cosciente: The Distant Grasp. "Granted Spells: 1st: kinetic ram; 2nd: telekinetic maneuver; 3rd: gravity well ... 9th: implosion",
 *   "you gain a 1st-rank spell, and you learn the other spells on the list as soon as you gain the ability to cast psychic spells of that rank";
 *   psi cantrip: due standard (telekinetic hand, telekinetic projectile) + il "surface" al 1°, il "deeper" al 6°, il "deepest" al 10°
 *   ("You automatically gain the surface psi cantrip at 1st level, automatically gain the deeper psi cantrip at 6th level, and
 *   automatically gain the deepest psi cantrip at 10th level"): 3 al 1°, 4 al 6°, 5 al 10°.
 * - Slot: tabella PSYCHIC SPELLS PER DAY (1 slot di 1° rango al 1° livello, poi due per rango, uno solo nel rango appena sbloccato nei livelli dispari;
 *   10° rango: slot unico di Infinite Mind a 19-20). Trucchetti: colonna "Cantrips" = 3; i tre della mente cosciente (asterisco della tabella) sono a parte.
 * - Repertorio: "Each time you get a spell slot, you add a spell to your spell repertoire of the same rank": uno per slot. Gli incantesimi della mente
 *   cosciente sono in aggiunta e non entrano nel tetto della scheda ("Though you gain them at the same rate, your spell slots and the spells in your
 *   spell repertoire are separate. If a feat or other ability adds a spell to your spell repertoire, such as the spells you gain from your conscious mind,
 *   it wouldn't give you another spell slot"). Infinite Mind: "Add two common 10th-rank occult spells to your repertoire": due di 10° rango.
 * - Punti Focus: "You start with a focus pool of 2 Focus Points"; Clarity of Focus (5°): +1 (massimo 3). I Punti Focus servono per le amp, non per incantesimi di focalizzazione.
 * Il PG-tipo non ha background né talenti che cambino i numeri.
 */
import type { ReferenceSpec } from '../referenceSpec';
import { initializeSpellcastingForClass } from '../../spellcastingInitializer';

// Staff: Player Core riga ~21330 (semplice, gruppo clava, 1d4 B)
const staff = { name: 'Staff', category: 'simple', group: 'club', die: 4, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'psychic',
    className: 'Psychic',
    source: 'Dark Archive (Remastered), Psychic (PSYCHIC ADVANCEMENT, PSYCHIC SPELLS PER DAY)',
    ancestry: 'Human',
    key: 'cha',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 6, // Psychic: "6 plus your Constitution modifier"
    boosts: {
        ancestry: ['cha', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'cha', // "an attribute boost to Intelligence or Charisma, as determined by your choice of subconscious mind" (Emotional Acceptance: Charisma)
        free: ['cha', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['cha', 'dex', 'con', 'wis'], 10: ['cha', 'dex', 'con', 'wis'], 15: ['cha', 'dex', 'con', 'wis'], 20: ['cha', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [11, 'E']], // Initial: trained; Extrasensory Perception (11th)
        fortitude: [[1, 'T'], [9, 'E']], // Initial: trained; Fortitude Expertise (9th)
        reflex: [[1, 'T'], [5, 'E']], // Initial: trained; Precognitive Reflexes (5th)
        will: [[1, 'E'], [11, 'M'], [17, 'L']], // Initial: expert; Walls of Will (11th, master); Fortress of Will (17th, legendary)
        classDC: [[1, 'T']], // "Trained in psychic class DC": nessun avanzamento nella tabella
        armor: {
            // Initial: non addestrato in tutte le armature, addestrato senza armatura; Personal Barrier (13th)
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
    spellAbility: 'cha', // "your spell attack rolls and spell DCs use the modifier for the attribute stated in your subconscious mind" (Emotional Acceptance: Charisma)
    // Weapon Specialization (13th) e nessuna versione maggiore per lo Psichico (greaterFrom oltre il livello 20)
    specialization: { from: 13, greaterFrom: 99 },
    skills: {
        // "Trained in Occultism" + "3 plus your Intelligence modifier" (Int +0: tre)
        trained: ['Occultism', 'Deception', 'Diplomacy', 'Intimidation'],
        manualTraining: ['Deception', 'Diplomacy', 'Intimidation'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Occultism', 5: 'Deception', 7: 'Occultism', 9: 'Diplomacy', 11: 'Intimidation', 13: 'Deception', 15: 'Occultism', 17: 'Diplomacy', 19: 'Intimidation' },
    },
    // La mente subconscia si salva in `psychicSubconsciousMind` (slug) e decide la caratteristica chiave; la mente cosciente in `psychicConsciousMind`
    classChoices: { psychicSubconsciousMind: 'emotional-acceptance', psychicConsciousMind: 'the-distant-grasp' },
    // Nessuna armatura; Staff con rune per livello (stesso schema dello Stregone)
    gear: {
        1: { weapon: { ...staff, potency: 0, striking: 0 } },
        5: { weapon: { ...staff, potency: 1, striking: 1 } },
        10: { weapon: { ...staff, potency: 2, striking: 1 } },
        20: { weapon: { ...staff, potency: 3, striking: 3 } },
    },
    // Tabella "Psychic Spells per Day" (Dark Archive, righe ~574-597), copiata riga per riga. Il 10° rango è lo slot unico di Infinite Mind (19°).
    spellTable: {
        cantrips: 3, // colonna "Cantrips" = 3*: i tre della mente cosciente (asterisco) sono a parte (psi cantrip)
        perDay: {
            1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 2, 1], 6: [2, 2, 2], 7: [2, 2, 2, 1], 8: [2, 2, 2, 2],
            9: [2, 2, 2, 2, 1], 10: [2, 2, 2, 2, 2], 11: [2, 2, 2, 2, 2, 1], 12: [2, 2, 2, 2, 2, 2],
            13: [2, 2, 2, 2, 2, 2, 1], 14: [2, 2, 2, 2, 2, 2, 2], 15: [2, 2, 2, 2, 2, 2, 2, 1], 16: [2, 2, 2, 2, 2, 2, 2, 2],
            17: [2, 2, 2, 2, 2, 2, 2, 2, 1], 18: [2, 2, 2, 2, 2, 2, 2, 2, 2], 19: [2, 2, 2, 2, 2, 2, 2, 2, 2, 1], 20: [2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
        },
        // Un incantesimo di repertorio per slot (gli incantesimi della mente cosciente sono a parte); Infinite Mind: "Add two common 10th-rank occult spells to your repertoire"
        repertoire: { tenthRank: 2 },
    },
    // "You start with a focus pool of 2 Focus Points"; Clarity of Focus (5th): "Increase the number of Focus Points in your focus pool by 1" (massimo 3)
    focusSteps: [[1, 2], [5, 3]],
    // Mente cosciente: 3 psi cantrip al 1°, deeper al 6°, deepest al 10°; un incantesimo concesso per rango fino al 9° (la lista della Distant Grasp si ferma al 9°)
    consciousMind: { psiCantrips: [[1, 3], [6, 4], [10, 5]], grantedMaxRank: 9 },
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
            fortitude: 2 + (5 + 2), // ancora addestrato (esperto dal 9)
            reflex: 3 + (5 + 4), // esperto dal 5 (Precognitive Reflexes)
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
            fortitude: 3 + (10 + 4), // esperto dal 9
            reflex: 4 + (10 + 4),
            will: 3 + (10 + 4), // maestro dall'11
            perception: 3 + (10 + 2), // esperto dall'11
            classDC: 10 + 4 + (10 + 2),
            attack: 0 + (10 + 2) + 2, // armi semplici esperto dall'11: a 10 ancora addestrato; potenza +2
            damage: '2d4',
            spellDC: 10 + 4 + (10 + 4), // esperto dal 7
            spellAttack: 4 + (10 + 4),
        },
        20: {
            ac: 10 + 5 + 0 + (20 + 4), // Personal Barrier: esperto senza armatura dal 13
            hp: 8 + (6 + 4) * 20,
            fortitude: 4 + (20 + 4),
            reflex: 5 + (20 + 4),
            will: 4 + (20 + 8), // leggendario dal 17 (Fortress of Will)
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 2), // resta addestrato
            attack: 0 + (20 + 4) + 3, // armi semplici esperto dall'11, potenza +3
            damage: '4d4+2', // major striking (4 dadi), For +0, Weapon Specialization esperto +2 (nessuna versione maggiore)
            spellDC: 10 + 5 + (20 + 8), // leggendario dal 19
            spellAttack: 5 + (20 + 8),
        },
    },
    // Àncore a mano di slot, trucchetti, repertorio, focus, psi cantrip e incantesimi concessi dalla mente cosciente.
    // Slot = tabella; repertorio = slot (10° rango: due incantesimi); psi cantrip 3 / 3 / 5 / 5; un incantesimo concesso per ogni rango lanciabile.
    spellAnchors: {
        1: { cantrips: 3, slots: { 1: 1 }, repertoire: { 1: 1 }, focus: 2, psiCantrips: 3, granted: { 1: 1 } },
        5: { cantrips: 3, slots: { 1: 2, 2: 2, 3: 1 }, repertoire: { 1: 2, 2: 2, 3: 1 }, focus: 3, psiCantrips: 3, granted: { 1: 1, 2: 1, 3: 1 } },
        10: {
            cantrips: 3, slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, repertoire: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, focus: 3, psiCantrips: 5,
            granted: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
        },
        20: {
            cantrips: 3,
            slots: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 1 },
            repertoire: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 2 },
            focus: 3,
            psiCantrips: 5,
            granted: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 },
        },
    },
    // (B387 e B388 corretti: tutte le known di L5-7b dello Psichico sono state tolte)
    known: [],
    skillAnchors: {
        // Nessuna armatura: nessuna penalità. Occultismo addestrato dalla classe; Inganno, Diplomazia e Intimidazione dalle tre abilità libere.
        1: { occultism: 0 + (1 + 2), deception: 3 + (1 + 2), diplomacy: 3 + (1 + 2), intimidation: 3 + (1 + 2), arcana: 0, medicine: 1, stealth: 2 },
        5: { occultism: 0 + (5 + 4), deception: 4 + (5 + 4), diplomacy: 4 + (5 + 2), intimidation: 4 + (5 + 2), arcana: 0, medicine: 2, stealth: 3 },
        10: { occultism: 0 + (10 + 6), deception: 4 + (10 + 4), diplomacy: 4 + (10 + 4), intimidation: 4 + (10 + 2), arcana: 0, medicine: 3, stealth: 4 },
        20: { occultism: 0 + (20 + 8), deception: 5 + (20 + 6), diplomacy: 5 + (20 + 6), intimidation: 5 + (20 + 6), arcana: 0, medicine: 4, stealth: 5 },
    },
};

export default spec;
