/**
 * PG di riferimento: Monaco (Monk), umano, For chiave, senza armatura (difesa senza armatura), clava per colpire e danno.
 *
 * Fonte dei passi di rango e dei PF: Player Core 2, cap. "Monk" (tabella MONK ADVANCEMENT e testo dei privilegi),
 * `01_PF2R - Player Core 2.txt` righe ~7130-7335. Nessun valore viene da classProgressions / classAbilityProgressions / JSON Foundry.
 * Arma: Player Core, cap. 6 "Equipment" (Club, riga ~21315).
 *
 * Scelte di progetto:
 * - SENZA ARMATURA: la CA è 10 + Des (senza tetto) + competenza "senza armatura" (esperto dal 1°, maestro 13°, leggendario 17°).
 * - Caratteristica chiave = FORZA (il manuale ammette For o Des): For resta >= Des a ogni livello di prova, così l'oracolo
 *   (che non modella Finezza) e la scheda scelgono la stessa caratteristica anche con armi "finesse".
 * - Percorso alla perfezione (Path to Perfection): scelta ['reflex','will','reflex'] = Riflessi maestro al 7°, Volontà maestro all'11°,
 *   Riflessi leggendario al 15° (la scelta predefinita del motore è un'altra: così si prova che la scelta viene letta).
 * - Colpire/danno: il PG usa una CLAVA (arma semplice, grado = "armi semplici" del Monaco). Il Pugno (Fist) NON è tra le armi di
 *   `getWeapons()` e `readSheet`/`buildReference` lavorano su quelle: i colpi senza armi sono coperti solo come grado
 *   (`rank:weapon:unarmed`), non nei numeri di attacco e danno (vedi report f5-L5-2, "Limiti").
 * - Incantesimi Qi: il PG prende il talento Incantesimi Qi (Qi Spells) con Inner Upheaval; "se hai incantesimi qi" il grado di
 *   attacco/CD è addestrato, esperto al 9° (Monk Expertise), maestro al 17° (Graceful Legend); caratteristica Saggezza.
 * Il PG-tipo non ha background né altri talenti che cambino i numeri (limite dichiarato nel report f5-L5-1a).
 */
import type { ReferenceSpec } from '../referenceSpec';
import type { Character } from '../../../types';
import { getFeats, getSpells } from '../../../data/pf2e-loader';
import { recalculateCharacter } from '../../characterRecalculator';

// Club: Player Core riga ~21315 (semplice, gruppo club, 1d6 B)
const club = { name: 'Club', category: 'simple', group: 'club', die: 6, kind: 'melee' } as const;

const spec: ReferenceSpec = {
    id: 'monk',
    className: 'Monk',
    source: 'Player Core 2, Monk (MONK ADVANCEMENT)',
    ancestry: 'Human',
    key: 'str',
    ancestryHp: 8, // Player Core, Human: 8 Hit Points
    hpPerLevel: 10, // Monk: "10 plus your Constitution modifier"
    boosts: {
        ancestry: ['str', 'dex'], // Umano: due aumenti liberi
        background: [],
        class: 'str', // "Strength or Dexterity"
        free: ['str', 'dex', 'con', 'wis'],
        // "At 5th level and every 5 levels thereafter, you get four free boosts to different attribute modifiers"
        levelUp: { 5: ['str', 'dex', 'con', 'wis'], 10: ['str', 'dex', 'con', 'wis'], 15: ['str', 'dex', 'con', 'wis'], 20: ['str', 'dex', 'con', 'wis'] },
    },
    ranks: {
        perception: [[1, 'T'], [5, 'E']], // Initial: Trained; Perception Expertise (5th)
        fortitude: [[1, 'E']], // Initial: Expert (nessuna scelta di Percorso su Tempra)
        reflex: [[1, 'E'], [7, 'M'], [15, 'L']], // Initial: Expert; Path to Perfection (7th) maestro; Third Path (15th) leggendario
        will: [[1, 'E'], [11, 'M']], // Initial: Expert; Second Path to Perfection (11th) maestro
        classDC: [[1, 'T'], [9, 'E'], [17, 'M']], // Initial; Monk Expertise (9th); Graceful Legend (17th)
        armor: {
            // Initial: non addestrato in tutte le armature, ESPERTO senza armatura; Graceful Mastery (13th) maestro; Graceful Legend (17th) leggendario
            unarmored: [[1, 'E'], [13, 'M'], [17, 'L']],
            light: [],
            medium: [],
            heavy: [],
        },
        weapon: {
            // Initial: semplici e senz'armi addestrato (marziali e avanzate no); Expert Strikes (5th); Master Strikes (13th)
            simple: [[1, 'T'], [5, 'E'], [13, 'M']],
            martial: [],
            unarmed: [[1, 'T'], [5, 'E'], [13, 'M']],
            advanced: [],
        },
        // Monk Expertise (9th): attacco/CD degli incantesimi qi esperti; Graceful Legend (17th): maestri
        spell: [[1, 'T'], [9, 'E'], [17, 'M']],
    },
    spellAbility: 'wis', // "your key spellcasting attribute is Wisdom" (Qi Spells)
    // Weapon Specialization (7th), Greater Weapon Specialization (15th)
    specialization: { from: 7, greaterFrom: 15 },
    skills: {
        trained: ['Acrobatics', 'Athletics', 'Stealth', 'Survival'],
        manualTraining: ['Acrobatics', 'Athletics', 'Stealth', 'Survival'], // "4 plus your Intelligence modifier" (Int +0), nessuna abilità fissa
        // "At 3rd level and every 2 levels thereafter, you gain a skill increase"; maestro dal 7, leggendario dal 15
        increases: { 3: 'Acrobatics', 5: 'Athletics', 7: 'Acrobatics', 9: 'Stealth', 11: 'Athletics', 13: 'Survival', 15: 'Acrobatics', 17: 'Stealth', 19: 'Athletics' },
    },
    classChoices: { monkPathToPerfection: ['reflex', 'will', 'reflex'] },
    gear: {
        1: { weapon: { ...club, potency: 0, striking: 0 } },
        5: { weapon: { ...club, potency: 1, striking: 1 } },
        10: { weapon: { ...club, potency: 2, striking: 1 } },
        20: { weapon: { ...club, potency: 3, striking: 3 } },
    },
    // Incantesimi qi: il talento si aggiunge con la scelta del primo incantesimo qi
    prepare: (character: Character): Character => {
        const feat = getFeats().find(f => f.name === 'Qi Spells');
        const spell = getSpells().find(s => s.name === 'Inner Upheaval');
        if (!feat || !spell) throw new Error('Qi Spells / Inner Upheaval non trovati nei dati');
        // Il motore legge l'incantesimo da `choiceMap.qiSpell` per NOME (archetypeSpellFeats.ts, ChoiceKind qiSpell1), non da `choices`
        const prepared = { ...character, feats: [...character.feats, { featId: feat.id, level: 1, source: 'class', slotType: 'class', choiceMap: { qiSpell: spell.name } } as Character['feats'][number]] };
        // Àncora: dopo il ricalcolo il PG deve avere davvero Inner Upheaval tra gli incantesimi di focalizzazione (senza il talento, o con la scelta
        // data nel campo sbagliato, la lista è vuota e la spec si ferma qui invece di restare verde senza provare nulla)
        const focusNames = (recalculateCharacter(prepared).spellcasting?.focusSpells ?? []).map(id => getSpells().find(s => s.id === id)?.name);
        if (!focusNames.includes('Inner Upheaval')) throw new Error(`Il PG Monaco non ha Inner Upheaval tra i focus (trovati: ${focusNames.join(', ') || 'nessuno'})`);
        return prepared;
    },
    // Àncore scritte a mano, con la derivazione. Modificatori: L1 For+3 Des+2 Cos+1 Sag+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4.
    anchors: {
        1: {
            ac: 10 + 2 + 0 + (1 + 4), // Des +2, nessuna armatura, "senza armatura" esperto 1+4
            hp: 8 + (10 + 1) * 1,
            fortitude: 1 + (1 + 4), // Cos +1, esperto
            reflex: 2 + (1 + 4), // esperto
            will: 1 + (1 + 4), // esperto
            perception: 1 + (1 + 2), // addestrato
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // For +3, addestrato (arma semplice), nessuna potenza
            damage: '1d6+3',
            spellDC: 10 + 1 + (1 + 2), // Sag +1, addestrato
            spellAttack: 1 + (1 + 2),
        },
        5: {
            ac: 10 + 3 + 0 + (5 + 4),
            hp: 8 + (10 + 2) * 5,
            fortitude: 2 + (5 + 4),
            reflex: 3 + (5 + 4),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4), // esperto dal 5
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1, // esperto dal 5 (Expert Strikes), potenza +1
            damage: '2d6+4', // striking, For +4, specializzazione non ancora (dal 7)
            spellDC: 10 + 2 + (5 + 2), // ancora addestrato (esperto dal 9)
            spellAttack: 2 + (5 + 2),
        },
        10: {
            ac: 10 + 4 + 0 + (10 + 4), // Des +4, "senza armatura" ancora esperto (maestro dal 13)
            hp: 8 + (10 + 3) * 10,
            fortitude: 3 + (10 + 4),
            reflex: 4 + (10 + 6), // maestro dal 7 (Percorso alla perfezione)
            will: 3 + (10 + 4), // maestro solo dall'11
            perception: 3 + (10 + 4),
            classDC: 10 + 4 + (10 + 4), // esperto dal 9
            attack: 4 + (10 + 4) + 2,
            damage: '2d6+6', // striking, For +4, specializzazione esperto +2
            spellDC: 10 + 3 + (10 + 4), // esperto dal 9
            spellAttack: 3 + (10 + 4),
        },
        20: {
            ac: 10 + 5 + 0 + (20 + 8), // Des +5, "senza armatura" leggendario dal 17
            hp: 8 + (10 + 4) * 20,
            fortitude: 4 + (20 + 4),
            reflex: 5 + (20 + 8), // leggendario dal 15 (Terzo percorso)
            will: 4 + (20 + 6), // maestro dall'11
            perception: 4 + (20 + 4),
            classDC: 10 + 5 + (20 + 6), // maestro dal 17
            attack: 5 + (20 + 6) + 3, // maestro dal 13
            damage: '4d6+11', // major striking (4 dadi), For +5, specializzazione maggiore maestro 6
            spellDC: 10 + 4 + (20 + 6), // maestro dal 17
            spellAttack: 4 + (20 + 6),
        },
    },
    skillAnchors: {
        // Nessuna armatura: nessuna penalità alle abilità
        1: { acrobatics: 2 + (1 + 2), athletics: 3 + (1 + 2), stealth: 2 + (1 + 2), survival: 1 + (1 + 2), arcana: 0 },
        5: { acrobatics: 3 + (5 + 4), athletics: 4 + (5 + 4), stealth: 3 + (5 + 2), survival: 2 + (5 + 2) },
        10: { acrobatics: 4 + (10 + 6), athletics: 4 + (10 + 4), stealth: 4 + (10 + 4), survival: 3 + (10 + 2) },
        20: { acrobatics: 5 + (20 + 8), athletics: 5 + (20 + 8), stealth: 5 + (20 + 6), survival: 4 + (20 + 4) },
    },
};

export default spec;
