/**
 * L5-C2 (fase 5): dediche multiple e multiclasse con incantatori, sulla SCHEDA INTERA.
 *
 * I valori attesi vengono dalle regole scritte nei manuali, mai dal motore: i gradi sono lettere scritte a mano nelle tabelle di
 * questo file (con la riga del manuale), i numeri sono le formule dell'oracolo (`oracle.ts`: livello + 2/4/6/8, modificatori dalle
 * regole degli aumenti). Il motore si interroga solo con le funzioni che usa la scheda (`readSheet`, `getClassDC`,
 * `isFeatAvailableForCharacter`, `canSelectFeatWithDedicationConstraint`, `findIrregularDedications`).
 *
 * Regole (cartella "Manuali txt"):
 *  - Player Core 2 (`01_PF2R - Player Core 2.txt`) riga ~10660, "Dedication Details": "Once you take a dedication feat, you can't select
 *    a different dedication feat until you complete your dedication by taking two other feats from your current archetype".
 *    Riga ~10666 (sui talenti che concedono talenti): "These always count as only one feat for the purposes of your dedication".
 *  - Player Core 2 riga ~10663, "Multiclass Dedications": "You can't select a multiclass archetype's dedication feat if you are
 *    already a member of that class".
 *  - Player Core 2 righe ~10673-10675, "Spellcasting Archetypes": Basic = slot di 1° rango (talento di 4° livello), di 2° al 6° livello,
 *    di 3° all'8°; Expert = esperto in attacco e CD degli incantesimi + slot di 4° rango (talento di 12°), 5° al 14°, 6° al 16°;
 *    Master = maestro + slot di 7° rango (talento di 18°), 8° al 20°. La riga 10675 del .txt si interrompe a "At 20th level, they":
 *    l'8° rango al 20° livello è la lettura del manuale a stampa.
 *  - Player Core (`PF 2e - Player Core.txt`) righe ~17323-17375, Wizard Dedication: "You can prepare two cantrips each day from your
 *    spellbook. You're trained in the spell attack modifier and spell DC statistics. Your key spellcasting attribute for wizard
 *    archetype spells is Intelligence"; Expert Wizard Spellcasting "Prerequisites Basic Wizard Spellcasting, master in Arcana",
 *    Master Wizard Spellcasting "Prerequisites Expert Wizard Spellcasting, legendary in Arcana". Cleric Dedication (riga ~16859):
 *    "Your key spellcasting attribute for cleric archetype spells is Wisdom, and they are divine cleric spells".
 *  - Player Core 2, Monk Dedication (riga ~11015): "You become trained in unarmed attacks ... trained in your choice of Acrobatics or
 *    Athletics ... trained in monk class DC". Champion Dedication (riga ~10891): "You become trained in Religion and your deity's
 *    associated skill ... trained in champion class DC. You become trained in light armor and medium armor. If you already were
 *    trained in light armor and medium armor, you gain training in heavy armor as well. ... If you have a class feature that grants
 *    you expert proficiency in unarmored defense and you're 13th level or higher, you also become an expert in the armor types
 *    granted to you by this feat."
 *  - Player Core, Fighter: Armor Expertise (11th) e Armor Mastery (17th) a tutte le armature; Wizard: Defensive Robes (13th, esperto
 *    senza armatura), nessuna armatura addestrata di partenza.
 *
 * Un caso in cui il motore sbaglia NON si corregge qui: `it.fails` con la nota (bug candidato nel report f5-L5-C2.md).
 * Le prove sulle caratteristiche minime delle dediche (For +2, Car +2...) non sono oggetto del test: gli aumenti dei PG-tipo le
 * soddisfano (vedi `boosts`), ma gli slot di talento a disposizione (classe / Archetipo Gratuito) non si verificano qui.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { classes } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { applyFeatSelection } from '../featSelection';
import { parseFeatChoices, parseGrantedItems } from '../featChoiceParsing';
import { getChoiceOptions } from '../featChoiceOptions';
import { recalculateCharacter } from '../characterRecalculator';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from '../classFeatureGrantedFeats';
import { getClassDC } from '../sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { isFeatAvailableForCharacter } from '../featAvailability';
import { findIrregularDedications, canSelectFeatWithDedicationConstraint, recalculateDedicationTracking } from '../archetypeDedication';
import { checkPrerequisites } from '../prereqValidator';
import { getDedicationSpellcastingList } from '../dedicationSpellcasting';
import { getSpellcastingStats } from '../spellStats';
import fighter from './specs/fighter';
import wizard from './specs/wizard';
import { buildReference } from './buildReference';
import { readSheet } from './readSheet';
import { attributeModifiers, classDC, rankAt, skillModifier, skillRank, spellAttack, spellDC, spellsPerDay, armorClass } from './oracle';
import type { ArmorGear, Rank, ReferenceSpec } from './referenceSpec';

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`talento non trovato: ${name}`);
    return f;
};

// ---------------------------------------------------------------------------------------------------------------
// Costruzione: PG-tipo di livello 20 + talenti scelti come fa la UI (`applyFeatSelection` con le scelte del talento)
// ---------------------------------------------------------------------------------------------------------------

interface Pick { name: string; level: number; choices?: Record<string, string> }

/** Prende ogni talento nello slot di archetipo; le scelte di talento non indicate prendono la prima opzione valida (es. il talento concesso). */
function takeAll(start: Character, picks: Pick[]): Character {
    // Archetype slots exist only with Free Archetype on (a hand-picked archetype-slot feat is otherwise "Inactive" and ignored)
    let ch: Character = { ...start, variantRules: { ...start.variantRules, freeArchetype: true } };
    for (const p of picks) {
        const f = feat(p.name);
        const choices: Record<string, string> = {};
        for (const c of parseFeatChoices(f)) {
            if (p.choices?.[c.flag]) choices[c.flag] = p.choices[c.flag];
            else if (c.type === 'feat') choices[c.flag] = getChoiceOptions(c, ch)[0];
        }
        const next = applyFeatSelection(ch, {
            feat: f, source: 'class', slotType: 'archetype', level: p.level,
            choices: Object.keys(choices).length ? choices : undefined, grantedItems: parseGrantedItems(f),
        }, 0);
        if (!next) throw new Error(`talento rifiutato: ${p.name}`);
        ch = next;
    }
    return ch;
}

const buildWith = (spec: ReferenceSpec, picks: Pick[]): Character => quietly(() => recalculateCharacter(takeAll(buildReference(spec, 20), picks)));
/** Stesso PG a un altro livello: solo `level` cambia (invariante del builder: i talenti restano, gli effetti sopra il livello no). */
const atLevel = (ch: Character, level: number): Character => quietly(() => recalculateCharacter({ ...ch, level }));

/** Le CD di classe mostrate dalla scheda (prima la classe, poi una per ogni dedica): `getClassDC` come in DesktopCharacterLayout. */
function classDCList(ch: Character): { classType: string; value: number }[] {
    return quietly(() => getClassDC(ch, classes.find(c => c.id === ch.classId) as never, calculateConditionPenalties(getEffectiveConditions(ch))));
}

// ---------------------------------------------------------------------------------------------------------------
// PG-tipo: Guerriero umano (spec del lotto L5-1) con gli aumenti che soddisfano le dediche, senza equipaggiamento.
// L1: For +2 (classe, libero), Des +2 (ascendenza, libero), Int +2 (ascendenza, libero), Car +1; al 5° Car +2.
// ---------------------------------------------------------------------------------------------------------------

const fighterBoosts = {
    ancestry: ['dex', 'int'] as const, background: [], class: 'str' as const, free: ['str', 'dex', 'cha', 'int'] as const,
    levelUp: { 5: ['str', 'dex', 'cha', 'con'], 10: ['str', 'dex', 'con', 'wis'], 15: ['str', 'dex', 'con', 'wis'], 20: ['str', 'dex', 'con', 'wis'] },
};

/** `increases`: livello → abilità; il Guerriero parte addestrato in Atletica (scelta di classe) e in cinque altre (3 + Int +2). */
function fighterSpec(id: string, increases: Record<number, string>): ReferenceSpec {
    return {
        ...fighter, id, gear: { 1: {} }, anchors: {}, skillAnchors: undefined, known: undefined,
        boosts: { ...fighterBoosts, ancestry: [...fighterBoosts.ancestry], free: [...fighterBoosts.free] } as ReferenceSpec['boosts'],
        skills: {
            trained: ['Athletics', 'Intimidation', 'Survival', 'Crafting', 'Medicine', 'Society'], classChoice: 'Athletics',
            manualTraining: ['Intimidation', 'Survival', 'Crafting', 'Medicine', 'Society'], increases,
        },
    };
}

const modsOf = (spec: ReferenceSpec, level: number) => attributeModifiers(spec.boosts, level);

// ---------------------------------------------------------------------------------------------------------------
// C2 — Guerriero con Dedica Monaco (2°), Campione (10°) e Mago (16°), ciascuna dopo due altri talenti della precedente
// ---------------------------------------------------------------------------------------------------------------

describe('C2: Guerriero con tre dediche (Monaco, Campione, Mago)', () => {
    const spec = fighterSpec('fighter-three-dedications', { 3: 'Athletics', 9: 'Survival' });
    // Monaco: Dedica + Basic Kata (che concede un talento di monaco: conta come uno solo) + Monk Moves = Dedica più due altri talenti.
    // Campione: Dedica + Basic Devotion (concede un talento) + Champion's Reaction. Mago: Dedica al 16° e Basic Wizard Spellcasting al 18°.
    const picks: Pick[] = [
        { name: 'Monk Dedication', level: 2, choices: { attribute: 'dex', skill: 'acrobatics' } },
        { name: 'Basic Kata', level: 4 },
        { name: 'Monk Moves', level: 8 },
        // Il Guerriero è già addestrato in tutte le armature: la dedica gli dà la scelta "heavy" (già addestrato)
        { name: 'Champion Dedication', level: 10, choices: { championDedication: 'heavy', attribute: 'str', cause: 'peEXunfbSD8WcMFk' } },
        { name: 'Basic Devotion', level: 12 },
        { name: "Champion's Reaction", level: 14 },
        { name: 'Wizard Dedication', level: 16, choices: { school: 'E4GZDMn4DYk6qSEV' } },
        { name: 'Basic Wizard Spellcasting', level: 18 },
    ];
    let ch: Character;
    beforeAll(() => { ch = buildWith(spec, picks); });

    it('rispetta la regola dei due talenti: nessuna dedica irregolare, e i talenti concessi contano come uno solo', () => {
        expect(findIrregularDedications(ch)).toEqual([]);
        // Monaco: Dedica + Basic Kata + Monk Moves = 3 (Crane Stance, concesso da Basic Kata, non conta); Campione 3 (Agile Shield Grip idem); Mago 2
        expect(ch.archetypeDedications).toEqual({
            monk: { dedicationLevel: 2, featsCount: 3 },
            champion: { dedicationLevel: 10, featsCount: 3 },
            wizard: { dedicationLevel: 16, featsCount: 2 },
        });
        // i due talenti concessi dalle dediche esistono davvero come talenti "bonus"; in piu' c'e' solo il Parare con lo Scudo che il
        // Guerriero riceve dal privilegio di classe (Player Core: «You gain the Shield Block general feat»)
        const bonus = ch.feats.filter(f => f.source === 'bonus');
        const fromClass = bonus.filter(f => f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX));
        expect(fromClass.map(f => f.featId)).toEqual(['shield-block']);
        expect(bonus.length - fromClass.length).toBe(2);
    });

    it('CD di classe: una per dedica, addestrata, con la caratteristica scelta; mai oltre "addestrato" (la CD del Guerriero non si trasferisce)', () => {
        for (const level of [2, 9, 10, 11, 19, 20]) {
            const sheet = atLevel(ch, level);
            const m = modsOf(spec, level);
            const list = classDCList(sheet);
            const expected: { classType: string; value: number }[] = [
                { classType: 'Fighter', value: classDC({ keyMod: m.str, rank: rankAt(fighter.ranks.classDC, level), level }).value },
                { classType: 'Monk', value: classDC({ keyMod: m.dex, rank: 'T', level }).value },
            ];
            if (level >= 10) expected.push({ classType: 'Champion', value: classDC({ keyMod: m.str, rank: 'T', level }).value });
            expect(list, `livello ${level}`).toEqual(expected);
        }
    });

    it('nessun grado oltre a quello che concedono le dediche: armature, armi, TS, Percezione restano quelli del Guerriero', () => {
        for (const level of [2, 10, 11, 12, 13, 17, 19, 20]) {
            const s = readSheet(atLevel(ch, level));
            for (const cat of ['unarmored', 'light', 'medium', 'heavy'] as const) {
                expect(s.ranks.armorByCategory[cat], `armatura ${cat} al livello ${level}`).toBe(rankAt(fighter.ranks.armor[cat], level));
            }
            for (const cat of ['simple', 'martial', 'advanced', 'unarmed'] as const) {
                expect(s.ranks.weaponByCategory[cat], `arma ${cat} al livello ${level}`).toBe(rankAt(fighter.ranks.weapon[cat], level));
            }
            expect(s.ranks.perception, `Percezione ${level}`).toBe(rankAt(fighter.ranks.perception, level));
            expect(s.ranks.fortitude, `Tempra ${level}`).toBe(rankAt(fighter.ranks.fortitude, level));
            expect(s.ranks.reflex, `Riflessi ${level}`).toBe(rankAt(fighter.ranks.reflex, level));
            expect(s.ranks.will, `Volontà ${level}`).toBe(rankAt(fighter.ranks.will, level));
        }
    });

    it('abilità: Acrobazia addestrata dal 2° (Monaco), Religione dal 10° (Campione), Arcana dal 16° (Mago); non prima', () => {
        // Atletica: addestrata dalla scelta di classe, aumento al 3° (esperto). Le altre dal solo grado delle dediche.
        const rankOf: Record<string, (level: number) => Rank> = {
            acrobatics: level => (level >= 2 ? 'T' : 'U'),
            religion: level => (level >= 10 ? 'T' : 'U'),
            arcana: level => (level >= 16 ? 'T' : 'U'),
            athletics: level => skillRank(spec.skills.trained, spec.skills.increases, 'Athletics', level),
        };
        for (const level of [1, 2, 9, 10, 15, 16, 20]) {
            const sheet = readSheet(atLevel(ch, level));
            const abilityMods = modsOf(spec, level);
            for (const [skill, rank] of Object.entries(rankOf)) {
                const expected = skillModifier({ skill, abilityMods, rank: rank(level), level }).value;
                expect(sheet.skills[skill], `${skill} al livello ${level} (grado ${rank(level)})`).toBe(expected);
            }
        }
    });

    it('incantesimi della Dedica Mago: voce propria dal 16° (Int, arcana, preparata, due trucchetti, addestrata), slot di 1°-3° rango dal talento Basic', () => {
        for (const level of [15, 16, 17, 18, 20]) {
            const sheet = atLevel(ch, level);
            const list = getDedicationSpellcastingList(sheet);
            if (level < 16) { expect(list, `livello ${level}`).toEqual([]); continue; }
            expect(list.length).toBe(1);
            const [entry] = list;
            expect(entry).toMatchObject({ archetype: 'Wizard', tradition: 'arcane', type: 'prepared', keyAbility: 'int', proficiency: 'trained', cantrips: 2 });
            // il Basic è del 18°: prima nessuno slot; poi uno di 1°, 2° e 3° rango (nessun 4°: serve l'Expert)
            expect(entry.slots, `slot al livello ${level}`).toEqual(level >= 18 ? { 1: 1, 2: 1, 3: 1 } : {});
            const read = readSheet(sheet);
            expect(read.spell!.ability).toBe('int');
            expect(read.spell!.rank).toBe('T');
            expect(read.spell!.dc, `CD incantesimi ${level}`).toBe(spellDC({ abilityMod: modsOf(spec, level).int, rank: 'T', level }).value);
            expect(read.spell!.attack, `attacco incantesimi ${level}`).toBe(spellAttack({ abilityMod: modsOf(spec, level).int, rank: 'T', level }).value);
            expect(read.spellSlots!.slots, `slot mostrati ${level}`).toEqual(level >= 18 ? { 1: 1, 2: 1, 3: 1 } : {});
        }
    });
});

// ---------------------------------------------------------------------------------------------------------------
// C2: armature della Dedica Campione su un incantatore (il Guerriero ha già tutto: serve un PG senza armature addestrate)
// ---------------------------------------------------------------------------------------------------------------

describe('C2: Mago con Dedica Campione (armature)', () => {
    // Player Core, cap. 6 "Armor": Chain Mail Bonus +4, tetto Des +1; Full Plate Bonus +6, tetto Des +0 (stessi numeri di specs/fighter.ts)
    const chainMail: ArmorGear = { name: 'Chain Mail', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3, traits: ['flexible', 'noisy'], potency: 0, resilient: 0 };
    const fullPlate: ArmorGear = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4, potency: 0, resilient: 0 };
    // Campione: For +2 e Car +2 (ascendenza + libero); Int +2 (classe + libero) per il Mago
    const boosts = { ancestry: ['str', 'cha'], background: [], class: 'int', free: ['str', 'cha', 'int', 'dex'], levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] } } as ReferenceSpec['boosts'];
    const specWith = (armor: ArmorGear): ReferenceSpec => ({ ...wizard, id: `wizard-champion-${armor.name}`, anchors: {}, spellAnchors: undefined, skillAnchors: undefined, known: undefined, boosts, gear: { 1: { armor } } });
    const pick: Pick = { name: 'Champion Dedication', level: 2, choices: { championDedication: 'light-and-medium', attribute: 'str', cause: 'peEXunfbSD8WcMFk' } };

    // Gradi attesi per livello (Player Core 2 Champion Dedication + Player Core Wizard Defensive Robes 13°):
    // senza armatura T (E dal 13°); leggera e media T dal 2° (la dedica), E dal 13° (esperto senza armatura al 13°+); pesante mai.
    const expectedRanks = (level: number): Record<'unarmored' | 'light' | 'medium' | 'heavy', Rank> => ({
        unarmored: level >= 13 ? 'E' : 'T', light: level >= 13 ? 'E' : 'T', medium: level >= 13 ? 'E' : 'T', heavy: 'U',
    });

    it('addestrato in armatura leggera e media (esperto con Difese di Stoffa dal 13°), non in quella pesante', () => {
        const ch = buildWith(specWith(chainMail), [pick]);
        for (const level of [1, 2, 12, 13, 20]) {
            const s = readSheet(atLevel(ch, level));
            const expected = level >= 2 ? expectedRanks(level) : { unarmored: 'T', light: 'U', medium: 'U', heavy: 'U' };
            expect(s.ranks.armorByCategory, `livello ${level}`).toEqual(expected);
        }
    });

    // B385 (corretto): `syncArmorClassProficiency` riallinea `armorClass.proficiency` ai gradi concessi dalla dedica dopo `applySubfeaturesProficiencies`.
    it('CA con la cotta di maglia (media): competenza concessa dalla dedica (T dal 2°, E dal 13°)', () => {
        const mail = buildWith(specWith(chainMail), [pick]);
        for (const level of [2, 12, 13, 20]) {
            const dexMod = modsOf(specWith(chainMail), level).dex;
            expect(readSheet(atLevel(mail, level)).ac, `maglia, livello ${level}`)
                .toBe(armorClass({ dexMod, armor: chainMail, rank: expectedRanks(level).medium, level }).value);
        }
    });

    it('CA con la piena (pesante): non addestrato, senza livello, la dedica non dà l\'armatura pesante', () => {
        const plate = buildWith(specWith(fullPlate), [pick]);
        for (const level of [2, 12, 13, 20]) {
            const dexMod = modsOf(specWith(fullPlate), level).dex;
            expect(readSheet(atLevel(plate, level)).ac, `piena, livello ${level}`).toBe(armorClass({ dexMod, armor: fullPlate, rank: 'U', level }).value);
        }
    });
});

// ---------------------------------------------------------------------------------------------------------------
// C3 — Slot e gradi da "spellcasting dedication"
// ---------------------------------------------------------------------------------------------------------------

describe('C3: Guerriero con Dedica Mago e i tre talenti Spellcasting', () => {
    // Expert richiede "master in Arcana" e Master "legendary in Arcana": Arcana addestrata dalla dedica (2°), poi aumenti al 3° (esperto),
    // al 7° (maestro) e al 15° (leggendario); Expert al 12° e Master al 18° (livelli dei talenti)
    const spec = fighterSpec('fighter-wizard-spellcasting', { 3: 'Arcana', 7: 'Arcana', 15: 'Arcana' });
    const picks: Pick[] = [
        { name: 'Wizard Dedication', level: 2, choices: { school: 'E4GZDMn4DYk6qSEV' } },
        { name: 'Basic Wizard Spellcasting', level: 4 },
        { name: 'Expert Wizard Spellcasting', level: 12 },
        { name: 'Master Wizard Spellcasting', level: 18 },
    ];
    let ch: Character;
    beforeAll(() => { ch = buildWith(spec, picks); });

    // [livello, slot per rango, grado di incantesimi]: Basic (4°) 1°/2°/3° rango a 4/6/8; Expert (12°) 4°/5°/6° a 12/14/16 e grado esperto;
    // Master (18°) 7°/8° a 18/20 e grado maestro. Una sola casella per rango (Player Core 2, "Spellcasting Archetypes").
    const TABLE: Array<[number, Record<number, number>, Rank]> = [
        [2, {}, 'T'], [3, {}, 'T'], [4, { 1: 1 }, 'T'], [5, { 1: 1 }, 'T'], [6, { 1: 1, 2: 1 }, 'T'], [7, { 1: 1, 2: 1 }, 'T'],
        [8, { 1: 1, 2: 1, 3: 1 }, 'T'], [11, { 1: 1, 2: 1, 3: 1 }, 'T'],
        [12, { 1: 1, 2: 1, 3: 1, 4: 1 }, 'E'], [13, { 1: 1, 2: 1, 3: 1, 4: 1 }, 'E'],
        [14, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, 'E'], [15, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, 'E'],
        [16, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, 'E'], [17, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, 'E'],
        [18, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, 'M'], [19, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, 'M'],
        [20, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, 'M'],
    ];

    it.each(TABLE)('livello %i: slot %j, grado %s, CD e attacco con Intelligenza', (level, slots, rank) => {
        const sheet = atLevel(ch, level);
        const [entry] = getDedicationSpellcastingList(sheet);
        expect(entry).toMatchObject({ archetype: 'Wizard', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2 });
        expect(entry.slots, 'slot della dedica').toEqual(slots);
        const read = readSheet(sheet);
        // la scheda: slot della voce di incantatore (il blocco principale è quello della dedica: il Guerriero non lancia da classe)
        expect(read.spellSlots!.slots, 'slot mostrati').toEqual(slots);
        expect(read.spell!.rank, 'grado').toBe(rank);
        expect(read.spell!.ability).toBe('int');
        const int = modsOf(spec, level).int;
        expect(read.spell!.dc, 'CD').toBe(spellDC({ abilityMod: int, rank, level }).value);
        expect(read.spell!.attack, 'attacco').toBe(spellAttack({ abilityMod: int, rank, level }).value);
        // la voce usa la stessa funzione della scheda (SpellsPanel) e non si discosta
        expect(getSpellcastingStats(sheet).spellDC).toBe(read.spell!.dc);
    });

    it('Arcana: addestrata dalla dedica, maestra al 7° e leggendaria al 15° (i prerequisiti di Expert e Master)', () => {
        for (const level of [2, 3, 7, 12, 15, 18]) {
            const rank = skillRank(['Arcana'], spec.skills.increases, 'Arcana', level);
            expect(rank, `livello ${level}`).toBe(level >= 15 ? 'L' : level >= 7 ? 'M' : level >= 3 ? 'E' : 'T');
            const expected = skillModifier({ skill: 'arcana', abilityMods: modsOf(spec, level), rank, level }).value;
            expect(readSheet(atLevel(ch, level)).skills.arcana, `Arcana al livello ${level}`).toBe(expected);
        }
    });
});

describe('C3: Mago con Dedica Chierico (voce separata, Saggezza)', () => {
    // Cleric Dedication: Sag +2; Basic Cleric Spellcasting (4°). Il Mago ha già la sua tabella: i due elenchi non si mescolano.
    const spec: ReferenceSpec = {
        ...wizard, id: 'wizard-cleric-dedication', anchors: {}, spellAnchors: undefined, skillAnchors: undefined, known: undefined,
        boosts: { ancestry: ['int', 'wis'], background: [], class: 'int', free: ['int', 'dex', 'con', 'wis'], levelUp: { 5: ['int', 'dex', 'con', 'wis'], 10: ['int', 'dex', 'con', 'wis'], 15: ['int', 'dex', 'con', 'wis'], 20: ['int', 'dex', 'con', 'wis'] } },
        gear: { 1: {} },
    };
    const picks: Pick[] = [
        { name: 'Cleric Dedication', level: 2 },
        { name: 'Basic Cleric Spellcasting', level: 4 },
    ];
    let ch: Character;
    beforeAll(() => { ch = buildWith(spec, picks); });

    it.each([[2, {}], [4, { 1: 1 }], [6, { 1: 1, 2: 1 }], [8, { 1: 1, 2: 1, 3: 1 }], [20, { 1: 1, 2: 1, 3: 1 }]] as Array<[number, Record<number, number>]>)(
        'livello %i: la voce del Chierico ha gli slot %j (Sag, divina; voce salvata addestrata, CD con il grado del Mago: statistica base) e il Mago i suoi della tabella',
        (level, slots) => {
            const sheet = atLevel(ch, level);
            const entry = sheet.spellcasting!.archetypeEntry;
            expect(entry, 'seconda voce').toBeDefined();
            expect(entry).toMatchObject({ archetype: 'Cleric', tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained' });
            expect(Object.fromEntries(Object.entries(entry!.spellSlots).map(([r, s]) => [r, s.max]))).toEqual(slots);
            // CD e attacco della voce: Sag + il grado della statistica base = il grado del Mago (modello «una statistica base unica», coordinatore
            // 2026-11-19, Foundry spellcasting-entry/document.ts:167-171: la voce prende il massimo tra il proprio grado addestrato e la base; prima: sempre addestrata)
            const wis = modsOf(spec, level).wis;
            const stats = getSpellcastingStats(sheet, { kind: 'archetype', entry: entry! });
            const baseRank = rankAt(wizard.ranks.spell, level);
            expect(stats.spellDC, 'CD voce Chierico').toBe(spellDC({ abilityMod: wis, rank: baseRank, level }).value);
            expect(stats.spellAttack, 'attacco voce Chierico').toBe(spellAttack({ abilityMod: wis, rank: baseRank, level }).value);
            // la voce di classe resta quella del Mago (Int, tabella "Wizard Spells per Day" con la scuola), senza slot del Chierico
            const read = readSheet(sheet);
            expect(read.spell!.ability).toBe('int');
            const table = spellsPerDay(wizard.spellTable!, level, true);
            expect(read.spellSlots!.slots).toEqual(table.slots);
            const int = modsOf(spec, level).int;
            expect(read.spell!.dc, 'CD di classe').toBe(spellDC({ abilityMod: int, rank: rankAt(wizard.ranks.spell, level), level }).value);
        });
});

// ---------------------------------------------------------------------------------------------------------------
// Rifiuti
// ---------------------------------------------------------------------------------------------------------------

describe('rifiuti: dedica della propria classe, seconda dedica prima dei due talenti', () => {
    const fighterRef = quietly(() => buildReference(fighter, 5));
    const wizardRef = quietly(() => buildReference(wizard, 5));

    // La UI decide con `isFeatAvailableForCharacter` (selettore talenti) e mostra i prerequisiti con `checkPrerequisites`: la regola dice
    // che una dedica multiclasse della propria classe non si può prendere (B386, corretto).
    it('Player Core 2 ~10663: un Guerriero non può prendere la Dedica Guerriero, un Mago non può prendere la Dedica Mago', () => {
        for (const [ref, name] of [[fighterRef, 'Fighter Dedication'], [wizardRef, 'Wizard Dedication']] as const) {
            const f = feat(name);
            const refused = !isFeatAvailableForCharacter(ref, f, 2).available || !checkPrerequisites(f as never, { ...ref, level: 5 }).met;
            expect(refused, `${name} per la propria classe`).toBe(true);
        }
    });

    it('controllo: una dedica di un\'altra classe è offerta a chi ne soddisfa i prerequisiti', () => {
        const available = isFeatAvailableForCharacter(wizardRef, feat('Fighter Dedication'), 2);
        expect(available).toEqual({ available: true });
    });

    it('Player Core 2 ~10660: la seconda dedica prima dei due altri talenti è segnalata (la scelta resta possibile, come in dedicationRule.test.ts)', () => {
        const base = quietly(() => buildReference(fighterSpec('fighter-second-dedication', {}), 20));
        const one = (n: number): Character => {
            // Monaco: Dedica + n altri talenti dello stesso archetipo (Monk Moves ha livello 8 e nessuna scelta)
            const picks: Pick[] = [{ name: 'Monk Dedication', level: 2, choices: { attribute: 'dex', skill: 'acrobatics' } }];
            if (n >= 1) picks.push({ name: 'Monk Moves', level: 8 });
            if (n >= 2) picks.push({ name: "Monk's Flurry", level: 10 });
            return recalculateDedicationTracking(quietly(() => takeAll(base, picks)));
        };
        const champion = feat('Champion Dedication');
        const open = [2, 1] as const;
        for (const needed of open) {
            const ch = one(2 - needed);
            const check = canSelectFeatWithDedicationConstraint(ch, champion, 12);
            expect(check, `con ${2 - needed} altri talenti`).toMatchObject({ allowed: true, irregular: true });
            expect(check.constraints).toEqual([expect.objectContaining({ archetypeName: 'monk', remainingFeatsNeeded: needed })]);
            expect(isFeatAvailableForCharacter(ch, champion, 12)).toEqual({ available: true, warning: 'dedication-constraint' });
        }
        // con due altri talenti la dedica è regolare
        const done = one(2);
        expect(canSelectFeatWithDedicationConstraint(done, champion, 12)).toEqual({ allowed: true, irregular: false });
        expect(isFeatAvailableForCharacter(done, champion, 12)).toEqual({ available: true });
    });

    it('la scheda con la Dedica Campione subito dopo la Dedica Monaco la segnala nell\'elenco delle dediche irregolari', () => {
        const base = quietly(() => buildReference(fighterSpec('fighter-second-dedication-list', {}), 20));
        const irregular = quietly(() => takeAll(base, [
            { name: 'Monk Dedication', level: 2, choices: { attribute: 'dex', skill: 'acrobatics' } },
            { name: 'Champion Dedication', level: 4, choices: { championDedication: 'heavy', attribute: 'str', cause: 'peEXunfbSD8WcMFk' } },
        ]));
        expect(findIrregularDedications(irregular).map(x => x.featName)).toEqual(['Champion Dedication']);
    });
});
