/**
 * Legge da un `Character` i numeri "come li mostra la scheda", con le stesse funzioni che la scheda usa
 * (DesktopCharacterLayout: `getAC`, `getPerceptionMod`, `getClassDC`, `calculateSkills`; WeaponsPanel / pf2e-math: colpire e danno;
 * `calculateSavingThrow`): non si imitano con formule locali, altrimenti il confronto con l'oracolo non proverebbe niente.
 *
 * CD e attacco degli incantesimi: `getSpellcastingStats` (spellStats.ts, lotto L5-0), la funzione pura che usa anche
 * la scheda; grado e caratteristica si leggono da `character.spellcasting`.
 */
import type { Character, EquippedItem, Proficiency } from '../../types';
import { classes, skills as skillData } from '../../data';
import { getArmor } from '../../data/pf2e-loader';
import { getAC, getPerceptionMod, getClassDC, calculateSkills } from '../sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { getEffectiveArmorPenalties } from '../inventorArmor';
import { getEquippedArmorEntry } from '../equippedDefense';
import { calculateSavingThrow, calculateWeaponAttack, calculateWeaponDamage } from '../pf2e-math';
import { getWeaponProficiencyRankForWeapon } from '../weaponFamiliarity';
import { getSpellcastingStats } from '../spellStats';
import { calculateSpellSlots, getCantripsKnown } from '../../data/spellSlotProgression';
// L5-4: pezzi puri del tetto del repertorio e dei trucchetti (SpellsPanel li compone in `useMemo` inline)
import { getBaseRepertoireLimits, getSorcererGiftSpells } from '../sorcererBloodlineSpells';
import { getGiftCantripLimitBonus } from '../sorcererEvolutions';
import { getBardMuseSpell } from '../../data/classGrantedSpells';
import { getClassNameById } from '../../data/classSpecializations';
import { getClassExtraCantrips, schoolGrantsCurriculum } from '../classSpellExtras';
import { getClassIdByName } from '../../data/classMetadata';
import { getSneakAttackDice } from '../rogueRacket';
import { getPreciseStrikeDamage, getPreciseStrikeFinisherDice } from '../swashbucklerPanache';
import { getStrategicStrikeDice } from '../investigatorDeviseStratagem'; // L5-6
import { getSlingerPrecision } from '../gunslingerPrecision'; // L5-6
import { getSpells } from '../../data'; // L5-7b
import { getMaxApparitions } from '../animistApparitions'; // L5-7b
import { getApparitionLoreProficiencies } from '../animistApparitionCasting'; // L5-7b
import { findWeaponData } from './buildReference';
import type { Ability, Rank, WeaponGear, ArmorCategory, WeaponCategory } from './referenceSpec';

const RANK_BY_PROFICIENCY: Record<Proficiency, Rank> = { untrained: 'U', trained: 'T', expert: 'E', master: 'M', legendary: 'L' };
const RANK_BY_VALUE: Record<number, Rank> = { 0: 'U', 2: 'T', 4: 'E', 6: 'M', 8: 'L' };

export const toRank = (p: Proficiency | undefined): Rank => RANK_BY_PROFICIENCY[p ?? 'untrained'];

export interface SheetReading {
    mods: Record<Ability, number>;
    hp: number;
    ac: number;
    fortitude: number;
    reflex: number;
    will: number;
    perception: number;
    /** CD della classe del PG (la prima voce di `getClassDC`), senza quelle da dediche */
    classDC?: number;
    /** Modificatore di ogni abilità base, per nome inglese in minuscolo */
    skills: Record<string, number>;
    attack?: number;
    damage?: string;
    ranks: {
        perception: Rank; fortitude: Rank; reflex: Rank; will: Rank; classDC?: Rank;
        /** Grado di competenza nell'armatura portata (`armorClass.proficiency`) */
        armor: Rank;
        armorByCategory: Partial<Record<ArmorCategory, Rank>>;
        weaponByCategory: Partial<Record<WeaponCategory, Rank>>;
        weapon?: Rank;
    };
    /** Dadi di precisione (furtivo del Ladro / finale dello Schermidore) e danno fisso di Precise Strike, solo per quelle classi */
    precisionDice?: number;
    precisionFlat?: number;
    /** L5-6: facce del dado di precisione del Pistolero (Slinger's Precision con l'arma da fuoco del PG-tipo) */
    precisionDie?: number;
    /** Incantesimi: grado e caratteristica da `character.spellcasting`; CD e attacco da `getSpellcastingStats` (la funzione pura della scheda) */
    spell?: { rank: Rank; ability: Ability; dc: number; attack: number };
    /**
     * Slot per rango e trucchetti. `slots` = `character.spellcasting.spellSlots[rango].max` (le icone dello SpellsPanel, scuola compresa);
     * `baseSlots` = `calculateSpellSlots` (tabella base, senza scuola); `cantrips` = il limite di SpellsPanel (`cantripsKnownLimit`),
     * ricomposto qui con gli stessi pezzi puri perché nel componente è un `useMemo` inline.
     */
    spellSlots?: { slots: Record<number, number>; baseSlots: Record<number, number>; cantrips: number; divineFont?: { rank: number; slots: number } };
    /**
     * L5-4: tetto del repertorio per rango (incantatori spontanei) e Punti Focus massimi. Il tetto in SpellsPanel è un `useMemo` inline
     * (`spellsKnownLimits`): qui si ricompone con gli stessi pezzi puri (`getSpellsKnown` + musa del Bardo + Doni di lignaggio/mistero).
     */
    repertoire?: Record<number, number>;
    focus?: number;
    /**
     * L5-7b: Psichico: psi cantrip e incantesimi concessi dalla mente cosciente per rango, come li tiene `spellcasting.grantedSpells`
     * (il rango si risolve dai dati degli incantesimi). Animista: apparizioni sintonizzabili al livello (`getMaxApparitions`) e, dalla voce
     * `apparitionEntry`, slot e trucchetti da apparizione più il grado delle Sapienze delle apparizioni.
     */
    psiCantrips?: number;
    granted?: Record<number, number>;
    apparitions?: { count: number; slots: Record<number, number>; cantrips: number; loreRank?: Rank };
}

export function readSheet(character: Character, weapon?: { gear: WeaponGear; entry: EquippedItem }): SheetReading {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const armorData = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    const armorEntry = getEquippedArmorEntry(character);
    const custom = armorEntry?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
    const armorPenalties = getEffectiveArmorPenalties(character, armorData, custom);
    const selectedClass = classes.find(c => c.id === character.classId);

    const skills: Record<string, number> = {};
    for (const s of calculateSkills(character, penalties, armorPenalties)) {
        if (skillData.some(d => d.id === s.id)) skills[s.name.toLowerCase()] = s.modifier;
    }

    const proficiencyOf = (category: string) => character.weaponProficiencies.find(p => p.category === category)?.proficiency;
    const reading: SheetReading = {
        mods: Object.fromEntries((['str', 'dex', 'con', 'int', 'wis', 'cha'] as Ability[])
            .map(a => [a, Math.floor((character.abilityScores[a] - 10) / 2)])) as Record<Ability, number>,
        hp: character.hitPoints.max,
        ac: getAC(character, penalties),
        fortitude: calculateSavingThrow(character, 'fortitude'),
        reflex: calculateSavingThrow(character, 'reflex'),
        will: calculateSavingThrow(character, 'will'),
        perception: getPerceptionMod(character, penalties),
        classDC: getClassDC(character, selectedClass, penalties)[0]?.value,
        skills,
        ranks: {
            perception: toRank(character.perception),
            fortitude: toRank(character.saves.fortitude),
            reflex: toRank(character.saves.reflex),
            will: toRank(character.saves.will),
            classDC: character.classDCProficiency ? toRank(character.classDCProficiency) : undefined,
            armor: toRank(character.armorClass.proficiency),
            armorByCategory: Object.fromEntries((['unarmored', 'light', 'medium', 'heavy'] as ArmorCategory[])
                .map(c => [c, toRank(character.armorProficiencies.find(p => p.category === c)?.proficiency)])),
            weaponByCategory: Object.fromEntries((['simple', 'martial', 'advanced', 'unarmed'] as WeaponCategory[])
                .map(c => [c, toRank(proficiencyOf(c))])),
        },
    };
    if (weapon) {
        const data = findWeaponData(weapon.gear);
        reading.attack = calculateWeaponAttack(character, data, weapon.entry as Parameters<typeof calculateWeaponAttack>[2])[0];
        reading.damage = calculateWeaponDamage(character, data, false, weapon.entry as Parameters<typeof calculateWeaponDamage>[3]).replace(/\s/g, '');
        reading.ranks.weapon = RANK_BY_VALUE[getWeaponProficiencyRankForWeapon(character, data)];
    }
    // Danno di precisione: attacco furtivo del Ladro (dadi) e Precise Strike dello Schermidore (dadi del finale e danno fisso)
    if (character.classId === getClassIdByName('Rogue')) reading.precisionDice = getSneakAttackDice(character);
    if (character.classId === getClassIdByName('Swashbuckler')) {
        reading.precisionDice = getPreciseStrikeFinisherDice(character);
        reading.precisionFlat = getPreciseStrikeDamage(character);
    }
    // L5-6: Strategic Strike dell'Investigatore (dadi) e Slinger's Precision del Pistolero (dadi e facce, con l'arma da fuoco del PG-tipo)
    if (character.classId === getClassIdByName('Investigator')) reading.precisionDice = getStrategicStrikeDice(character);
    if (character.classId === getClassIdByName('Gunslinger') && weapon) {
        const data = findWeaponData(weapon.gear);
        const precision = getSlingerPrecision(character, { group: data.group, traits: (data.traits ?? []).map(String) });
        const match = precision?.dice ? /^(\d+)d(\d+)$/.exec(precision.dice) : null;
        if (match) { reading.precisionDice = Number(match[1]); reading.precisionDie = Number(match[2]); }
    }
    if (character.spellcasting) {
        const stats = getSpellcastingStats(character);
        reading.spell = {
            rank: toRank(stats.proficiency), // the rank the numbers use (the one base statistic), not the stored block field
            ability: character.spellcasting.keyAbility,
            dc: stats.spellDC,
            attack: stats.spellAttack,
        };
        const slots: Record<number, number> = {};
        for (const [rank, slot] of Object.entries(character.spellcasting.spellSlots ?? {})) slots[Number(rank)] = slot.max;
        const baseSlots: Record<number, number> = {};
        for (const [rank, slot] of Object.entries(calculateSpellSlots(character.classId, character.level))) baseSlots[Number(rank)] = slot.max;
        reading.spellSlots = {
            slots, baseSlots,
            cantrips: getCantripsKnown(character.classId, character.level || 1)
                + getClassExtraCantrips(getClassNameById(character.classId) ?? undefined, schoolGrantsCurriculum(character))
                // L5-4: il trucchetto concesso dal mistero dell'Oracolo si somma ai cinque (per lo Stregone il bonus è 0: è già nei cinque)
                + getGiftCantripLimitBonus(character, getSorcererGiftSpells(character).filter(g => g.rank === 0).length),
        };
        // L5-4: repertorio e focus
        if (character.spellcasting.spellcastingType === 'spontaneous' && !character.spellcasting.archetypeCasting) {
            const limits: Record<number, number> = getBaseRepertoireLimits(character);
            if (getClassNameById(character.classId) === 'Bard' && getBardMuseSpell(character)) limits[1] = (limits[1] || 0) + 1;
            for (const g of getSorcererGiftSpells(character)) if (g.rank >= 1) limits[g.rank] = (limits[g.rank] || 0) + 1;
            reading.repertoire = limits;
        }
        reading.focus = character.spellcasting.focusPool?.max;
        // L5-7b: Psichico, mente cosciente
        if (getClassNameById(character.classId) === 'Psychic') {
            const rankById = new Map(getSpells().map(s => [s.id, s.rank]));
            reading.psiCantrips = 0;
            reading.granted = {};
            for (const id of character.spellcasting.grantedSpells ?? []) {
                const rank = rankById.get(id) ?? 0;
                if (rank === 0) reading.psiCantrips += 1;
                else reading.granted[rank] = (reading.granted[rank] ?? 0) + 1;
            }
        }
        // L5-7b: Animista, apparizioni
        if (getClassNameById(character.classId) === 'Animist') {
            const entry = character.spellcasting.apparitionEntry;
            const appSlots: Record<number, number> = {};
            for (const [rank, slot] of Object.entries(entry?.spellSlots ?? {})) appSlots[Number(rank)] = slot.max;
            const lore = getApparitionLoreProficiencies(character)[0];
            reading.apparitions = { count: getMaxApparitions(character.level || 1), slots: appSlots, cantrips: entry?.cantrips ?? 0, loreRank: lore ? toRank(lore.proficiency) : undefined };
        }
        // L5-3: Fonte Divina = slot ristretto 'divine-font' (rango e numero come li mostra SpellsPanel)
        const font = (character.spellcasting.restrictedSlots ?? []).find(s => s.source === 'divine-font');
        if (font) reading.spellSlots.divineFont = { rank: font.rank, slots: font.max };
    }
    return reading;
}
