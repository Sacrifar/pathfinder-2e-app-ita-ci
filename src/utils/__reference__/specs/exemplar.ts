/**
 * PG di riferimento: Esemplare (Exemplar), umano, For chiave, Leather Armor e Longsword per livello, senza ikon né epiteti nella spec base
 * (gli ikon e l'immanenza stanno in `exemplarExtras.test.ts`).
 *
 * Fonte dei passi di rango, dei PF e dei privilegi: Pathfinder War of Immortals, cap. "Exemplar":
 * `Pathfinder 2e - War of Immortals - (OEF, 2024-10-30).txt` righe ~1285-1355 (proprietà iniziali), ~1358-1366 (tabella EXEMPLAR ADVANCEMENT),
 * ~1377-1400 (Divine Spark and Ikons, Humble Strikes), ~1434-1500 (competenze, Spirit Striking, Unassailable Soul, Divine Premonition,
 * Godly Expertise, Burnished Armor, Divine Weapon Mastery, Mortality Reforged, Deific Mastery).
 * Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Armatura e arma: Player Core, cap. 6 "Equipment" (Leather riga ~21004, Longsword ~21405).
 *
 * Scelte di progetto:
 * - Caratteristica chiave For ("Strength or Dexterity"): CD di classe con la Forza; stessi aumenti dell'Animista ma Forza al posto della Sagezza.
 * - Competenze: Percezione addestrata, Perception Expertise (9°) esperta, Perception Mastery (17°) maestra; Tempra esperta, Mortality Reforged
 *   (15°) maestra; Riflessi addestrati, Divine Premonition (9°) esperti; Volontà esperta, Unassailable Soul (7°) maestra, Greater Unassailable
 *   Soul (13°) leggendaria; CD di classe addestrata, Godly Expertise (9°) esperta, Deific Mastery (17°) maestra; armi semplici, marziali e senz'armi
 *   addestrate, Weapon Expertise (5°) esperte, Divine Weapon Mastery (13°) maestre; armatura leggera, media e senza armatura addestrate,
 *   Burnished Armor Expertise (13°) esperte, Burnished Armor Mastery (19°) maestre; niente armature pesanti né armi avanzate.
 * - Spirit Striking (7°): +2/+3/+4 danni spirituali con armi e attacchi senz'armi in cui si è esperti/maestri/leggendari; Greater Spirit Striking
 *   (15°): 4/6/8. Numericamente uguale alla Weapon Specialization degli altri: l'oracolo la tratta come tale (`specialization`).
 * - Humble Strikes (1°): con un'arma semplice il dado di danno sale di un passo. La spec usa un'arma marziale (Longsword); il caso dell'arma semplice
 *   sta in `exemplarExtras.test.ts`.
 * - Abilità: Religione + "3 plus your Intelligence modifier" (Int +0: tre). Il PG-tipo non ha un epiteto (l'epiteto radice dà un'abilità ulteriore).
 * Il PG-tipo non ha background né talenti che cambino i numeri.
 */
import type { ReferenceSpec } from '../referenceSpec';

// Leather: Player Core riga ~21004 (leggera, +1, tetto +4, penalità -1, Forza +0)
const leather = { name: 'Leather Armor', category: 'light', acBonus: 1, dexCap: 4, checkPenalty: -1, strengthMod: 0 } as const;
// Longsword: Player Core riga ~21405 (marziale, gruppo spada, 1d8 T)
const longsword = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'exemplar',
    className: 'Exemplar',
    source: 'War of Immortals, Exemplar (EXEMPLAR ADVANCEMENT)',
    ancestry: 'Human',
    key: 'str',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Exemplar: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "Strength or Dexterity"
        free: ['str', 'dex', 'con', 'wis'], // quattro aumenti liberi, tutti diversi
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'dex', 'con', 'wis'], 10: ['str', 'dex', 'con', 'wis'], 15: ['str', 'dex', 'con', 'wis'], 20: ['str', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial: trained; Perception Expertise (9th); Perception Mastery (17th)
        fortitude: [[1, 'E'], [15, 'M']], // Initial: expert; Mortality Reforged (15th)
        reflex: [[1, 'T'], [9, 'E']], // Initial: trained; Divine Premonition (9th)
        will: [[1, 'E'], [7, 'M'], [13, 'L']], // Initial: expert; Unassailable Soul (7th); Greater Unassailable Soul (13th)
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial: trained; Godly Expertise (9th); Deific Mastery (17th)
        armor: {
            // Initial: armatura leggera, media e senza armatura addestrate; Burnished Armor Expertise (13th); Burnished Armor Mastery (19th); niente pesanti
            unarmored: [[1, 'T'], [13, 'E'], [19, 'M']],
            light: [[1, 'T'], [13, 'E'], [19, 'M']],
            medium: [[1, 'T'], [13, 'E'], [19, 'M']],
            heavy: [],
        },
        weapon: {
            // Initial: armi semplici, marziali e senz'armi addestrate; Weapon Expertise (5th); Divine Weapon Mastery (13th); niente avanzate
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [[1, 'T'], [5, 'E'], [13, 'M']],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
    },
    // Spirit Striking (7th), Greater Spirit Striking (15th): +2/+3/+4 poi 4/6/8, numericamente uguale alla specializzazione nelle armi, ma danno SPIRITUALE: a parte dal totale (apartType)
    specialization: { from: 7, greaterFrom: 15, apartType: 'spirit' },
    skills: {
        // "Trained in Religion" + "3 plus your Intelligence modifier" (Int +0: tre)
        trained: ['Religion', 'Athletics', 'Intimidation', 'Acrobatics'],
        manualTraining: ['Athletics', 'Intimidation', 'Acrobatics'],
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase": esperto subito, maestro dal 7, leggendario dal 15
        increases: { 3: 'Religion', 5: 'Athletics', 7: 'Religion', 9: 'Intimidation', 11: 'Athletics', 13: 'Acrobatics', 15: 'Religion', 17: 'Intimidation', 19: 'Athletics' },
    },
    // Leather con rune di potenza (+1/+2/+3) e resilienti (0/1/2); Longsword con rune per livello
    gear: {
        1: { armor: { ...leather, potency: 0, resilient: 0 }, weapon: { ...longsword, potency: 0, striking: 0 } },
        5: { armor: { ...leather, potency: 1, resilient: 0 }, weapon: { ...longsword, potency: 1, striking: 1 } },
        10: { armor: { ...leather, potency: 2, resilient: 1 }, weapon: { ...longsword, potency: 2, striking: 1 } },
        20: { armor: { ...leather, potency: 3, resilient: 2 }, weapon: { ...longsword, potency: 3, striking: 3 } },
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3 (For: mezzo aumento); L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 2 + 1 + (1 + 2), // Des +2 (tetto +4), Leather +1, addestrato
            hp: 8 + (10 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 2), // Des +2, addestrato
            will: 1 + (1 + 4), // Sag +1, esperto
            perception: 1 + (1 + 2), // Sag +1, addestrato
            classDC: 10 + 3 + (1 + 2), // For +3, addestrato
            attack: 3 + (1 + 2) + 0, // For +3, spada lunga (marziale) addestrato, nessuna potenza
            damage: '1d8+3', // For +3
        },
        5: {
            ac: 10 + 3 + (1 + 1) + (5 + 2), // Leather +1 e potenza +1
            hp: 8 + (10 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 3 + (5 + 2), // ancora addestrato (esperto dal 9)
            will: 2 + (5 + 4),
            perception: 2 + (5 + 2),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // armi marziali esperto dal 5, potenza +1
            damage: '2d8+4', // colpitrice, For +4, Spirit Striking dal 7
        },
        10: {
            ac: 10 + 4 + (1 + 2) + (10 + 2), // Des +4 (tetto +4), Leather +1 e potenza +2, ancora addestrato (esperto dal 13)
            hp: 8 + (10 + 3) * 10,
            fortitude: 3 + (10 + 4) + 1, // resiliente +1
            reflex: 4 + (10 + 4) + 1, // esperto dal 9
            will: 3 + (10 + 6) + 1, // maestro dal 7
            perception: 3 + (10 + 4), // esperta dal 9
            classDC: 10 + 4 + (10 + 4), // esperta dal 9 (Godly Expertise)
            attack: 4 + (10 + 4) + 2, // esperto, potenza +2
            // Lotto H1 (old anchor: '2d8+6', Spirit Striking summed into the total): Player Core, «Damage Rolls» (p. 406-408): immunities, weaknesses and resistances work per damage type,
            // so the +2 SPIRIT of Spirit Striking (esperto) is a value of its own, not part of the slashing total: the formula is Strength +4 only (weaponStrikeView.altroTipo.test.ts reads the +2)
            damage: '2d8+4',
        },
        20: {
            ac: 10 + 4 + (1 + 3) + (20 + 6), // Des +5 limitata dal tetto +4, Leather +1 e potenza +3, armatura leggera maestra dal 19
            hp: 8 + (10 + 4) * 20,
            fortitude: 4 + (20 + 6) + 2, // maestra dal 15, resiliente +2
            reflex: 5 + (20 + 4) + 2,
            will: 4 + (20 + 8) + 2, // leggendaria dal 13
            perception: 4 + (20 + 6), // maestra dal 17
            classDC: 10 + 5 + (20 + 6), // maestra dal 17 (Deific Mastery)
            attack: 5 + (20 + 6) + 3, // armi marziali maestro dal 13, potenza +3
            // Lotto H1 (old anchor: '4d8+11'): as at level 10, the +6 spirit of Greater Spirit Striking (maestro) is apart; major striking (4 dadi), For +5
            damage: '4d8+5',
        },
    },
    known: [],
    skillAnchors: {
        // Leather: penalità alle prove ignorata (Forza +3 ≥ requisito +0). Religione dalla classe; Atletica, Intimidazione e Acrobazia dalle tre abilità libere.
        1: { religion: 1 + (1 + 2), athletics: 3 + (1 + 2), intimidation: 0 + (1 + 2), acrobatics: 2 + (1 + 2), arcana: 0, medicine: 1, stealth: 2 },
        5: { religion: 2 + (5 + 4), athletics: 4 + (5 + 4), intimidation: 0 + (5 + 2), acrobatics: 3 + (5 + 2), arcana: 0, medicine: 2, stealth: 3 },
        10: { religion: 3 + (10 + 6), athletics: 4 + (10 + 4), intimidation: 0 + (10 + 4), acrobatics: 4 + (10 + 2), arcana: 0, medicine: 3, stealth: 4 },
        20: { religion: 4 + (20 + 8), athletics: 5 + (20 + 8), intimidation: 0 + (20 + 6), acrobatics: 5 + (20 + 4), arcana: 0, medicine: 4, stealth: 5 },
    },
};

export default spec;
