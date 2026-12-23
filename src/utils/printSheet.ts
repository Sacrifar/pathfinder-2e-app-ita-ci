// Dati della pagina 1 della scheda stampabile (/sheet/:id/print). Nessuna formula propria: ogni valore viene dalle
// stesse funzioni pure che usa la scheda viva (sheetStats, pf2e-math, strikeData via printStrikes), quindi carta e
// schermo non possono divergere. Dove la scheda ufficiale ha una scomposizione («Car · Prof · Obj») la parte
// «oggetto/altro» e' il resto (totale - caratteristica - competenza), cosi' la somma torna sempre al totale mostrato.
import type { Character, Proficiency } from '../types';
import { ancestries, classes, heritages } from '../data';
import { getBoostBackground } from './backgroundBoosts';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { foundrySlug } from './foundrySlug';
import { getContentNameIt } from '../data/translations';
import { en } from '../i18n/en';
import { it as itDictionary } from '../i18n/it';
import { calculateSkills, getAC, getClassDC, getPerceptionMod } from './sheetStats';
import { getCharacterSize } from './recalcMovementSenses';
import { calculateSavingThrow, getAbilityModifier, calculateProficiencyBonusWithVariant, getAcDexCap, ProficiencyRank } from './pf2e-math';
import { calculateConditionPenalties, getACPenalty, getEffectiveConditions, getPerceptionPenalty, getSavePenalty } from './conditionModifiers';
import { localizedClassDcName } from './classDcName';
import { getConditionNameIt, getSkillNameEn } from '../data/translations';
import type { ConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';
import type { ArmorPenaltyResult } from './armorPenalties';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { getShieldDisplayStats } from './shieldStats';
import { getShieldBlockNotes } from './emblazonShield';
import { getEquippedArmorDisplayName } from './armorName';
import { getEquippedShieldDisplayName } from './shieldName';
import { doubleVsText, localizeDefenseType, regenerationDeactivatedText } from './defenseTypeLabel';
import { listArmorItemProficiencies } from './armorItemProficiency';
import { formatDistance } from './formatDistance';
import { getStrikeRows } from './printStrikes';
import type { PrintStrikeRow } from './printStrikes';
import { getConditions } from '../data';
import { getConditionSlug } from './conditionModifiers';
import { LANGUAGE_NAMES_IT, weaponGroupLabel } from './characterChoices';
import { isMythicCharacter } from './mythic';

export type PrintLanguage = 'en' | 'it';
export type PrintTranslate = (key: string) => string;

/** Traduttore puro (stessa regola di `t` di useLanguage: la chiave stessa se manca la voce). */
export function makePrintTranslator(language: PrintLanguage): PrintTranslate {
    const dictionary = language === 'it' ? itDictionary : en;
    return (key: string) => dictionary[key] || key;
}

/** Nome localizzato (stessa regola di `useLocalizedName`). */
export function localizedName(entity: { name: string; nameIt?: string } | undefined | null, language: PrintLanguage): string {
    if (!entity) return '';
    return language === 'it' && entity.nameIt ? entity.nameIt : entity.name;
}

/** Penalita' delle condizioni e dell'armatura: gli stessi input che la scheda viva calcola nel layout. */
export function getSheetContext(character: Character): { conditionPenalties: ConditionPenalties; armorPenaltyInfo: ArmorPenaltyResult } {
    const conditionPenalties = calculateConditionPenalties(getEffectiveConditions(character));
    let armorPenaltyInfo: ArmorPenaltyResult;
    try {
        const armorData = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : null;
        const armorItem = getEquippedArmorEntry(character);
        const custom = armorItem?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
        armorPenaltyInfo = getEffectiveArmorPenalties(character, armorData ?? undefined, custom);
    } catch {
        armorPenaltyInfo = getArmorPenalties(0, null);
    }
    return { conditionPenalties, armorPenaltyInfo };
}

const RANKS: Record<string, ProficiencyRank> = {
    trained: ProficiencyRank.Trained,
    expert: ProficiencyRank.Expert,
    master: ProficiencyRank.Master,
    legendary: ProficiencyRank.Legendary,
};

function proficiencyBonus(character: Character, rank: Proficiency | string | undefined): number {
    return calculateProficiencyBonusWithVariant(
        character.level || 1,
        RANKS[rank || 'untrained'] ?? ProficiencyRank.Untrained,
        character.variantRules?.proficiencyWithoutLevel,
    );
}

/** Scomposizione di un totale: caratteristica + competenza + penalita' di condizione + altro (= il resto). */
export interface PrintBreakdown {
    total: number;
    rank: Proficiency | string;
    ability: number;
    proficiency: number;
    /** Penalita' delle condizioni attive (Spaventato, Infermo...): 0 o negativa, dalle stesse funzioni della scheda. */
    condition: number;
    /** Oggetto, rune, bonus e il resto: quanto manca per tornare al totale. */
    other: number;
}

export interface PrintAbility {
    key: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
    label: string;
    score: number;
    modifier: number;
}

export interface PrintSkillRow {
    key: string;
    name: string;
    abilityLabel: string;
    total: number;
    rank: Proficiency | string;
    ability: number;
    proficiency: number;
    item: number;
    armor: number;
    isLore: boolean;
}

export interface PrintSaveRow extends PrintBreakdown {
    key: 'fortitude' | 'reflex' | 'will';
    label: string;
}

export interface PrintPage1 {
    header: {
        name: string;
        player: string;
        level: number;
        xp: number | null;
        heroPoints: number;
        /** The counter above holds Mythic Points (utils/mythic.ts) */
        mythic: boolean;
        ancestry: string;
        heritage: string;
        size: string;
        background: string;
        className: string;
    };
    abilities: PrintAbility[];
    ac: PrintBreakdown & {
        armorName: string;
        armorCategory: string;
        /** `blockNotes`: the Shield Block lines of the on-screen shield box (emblazons, Spellguard Shield, Sparkling Targe) */
        shield: { name: string; hardness: number; maxHp: number; breakThreshold: number; blockNotes: string[] } | null;
    };
    saves: PrintSaveRow[];
    perception: PrintBreakdown;
    hitPoints: { max: number };
    dying: number;
    wounded: number;
    skills: PrintSkillRow[];
    strikes: { melee: PrintStrikeRow[]; ranged: PrintStrikeRow[] };
    classDCs: { name: string; value: number }[];
    languages: string[];
    senses: string[];
    speed: { land: string; special: string[] };
    weaponProficiencies: { category: string; rank: Proficiency | string }[];
    armorProficiencies: { category: string; rank: Proficiency | string }[];
    defenses: { resistances: string[]; weaknesses: string[]; immunities: string[]; fastHealing: string[]; regeneration: string[]; conditions: string[] };
}

const ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;

const SIZE_KEY: Record<string, string> = {
    tiny: 'Tiny', small: 'Small', medium: 'Medium', large: 'Large', huge: 'Huge', gargantuan: 'Gargantuan',
};

/** Etichetta di un'etichetta di dizionario con ripiego sul testo di partenza. */
function labelOr(t: PrintTranslate, key: string, fallback: string): string {
    const v = t(key);
    return v === key ? fallback : v;
}

function signed(n: number): string {
    return n >= 0 ? `+${n}` : String(n);
}

export function buildPrintPage1(character: Character, language: PrintLanguage): PrintPage1 {
    const t = makePrintTranslator(language);
    const { conditionPenalties, armorPenaltyInfo } = getSheetContext(character);
    const abilityScores = character.abilityScores;

    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const heritage = heritages.find(h => h.id === character.heritageId);
    const background = getBoostBackground(character.backgroundId);
    const selectedClass = classes.find(c => c.id === character.classId);
    const secondaryClass = character.secondaryClassId ? classes.find(c => c.id === character.secondaryClassId) : undefined;
    const className = localizedName(selectedClass, language);
    const secondaryName = secondaryClass ? localizedName(secondaryClass, language) : '';
    const sizeKey = getCharacterSize(character);
    const sizeLabel = labelOr(t, `pets.size.${sizeKey}`, SIZE_KEY[sizeKey] ?? sizeKey);

    const abilities: PrintAbility[] = ABILITY_KEYS.map(key => ({
        key,
        label: t(`ability.short.${key}`),
        score: abilityScores[key],
        modifier: getAbilityModifier(abilityScores[key]),
    }));

    // Classe Armatura: totale della scheda (con condizioni, scudo alzato, posture); caratteristica = Des limitata dal massimale
    const acTotal = getAC(character, conditionPenalties);
    const dexCap = getAcDexCap(character);
    const fixed = conditionPenalties.fixedAC !== undefined;
    const acDex = fixed ? 0 : Math.min(getAbilityModifier(abilityScores.dex), dexCap);
    const acProf = fixed ? 0 : proficiencyBonus(character, character.armorClass.proficiency);
    const acCondition = fixed ? acTotal - 10 : getACPenalty(conditionPenalties);
    const armorEntry = getEquippedArmorEntry(character);
    const armorBase = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    const armorName = armorBase && armorEntry
        ? getEquippedArmorDisplayName(armorEntry, localizedName(armorBase, language), { language })
        : localizedName(armorBase, language);
    const shieldBase = character.equippedShield ? getShields().find(s => s.id === character.equippedShield) : undefined;
    const shieldEntry = getEquippedShieldEntry(character);
    let shield: PrintPage1['ac']['shield'] = null;
    if (shieldBase) {
        const stats = getShieldDisplayStats(character, shieldBase, shieldEntry);
        shield = {
            name: shieldEntry ? getEquippedShieldDisplayName(shieldEntry, localizedName(shieldBase, language), { language }) : localizedName(shieldBase, language),
            hardness: stats.hardness,
            maxHp: stats.maxHp,
            breakThreshold: stats.brokenThreshold,
            blockNotes: getShieldBlockNotes(character).map(note => t(note.key)
                .replace('{type}', note.damageType ? localizeDefenseType(note.damageType, t, language) : '')
                .replace('{value}', String(note.value ?? ''))),
        };
    }

    // Tiri salvezza: stesso calcolo della scheda (rune, ABP, buff, condizioni); la parte oggetto/altro e' il resto
    const saveAbilityKey = { fortitude: 'con', reflex: 'dex', will: 'wis' } as const;
    const saves: PrintSaveRow[] = (['fortitude', 'reflex', 'will'] as const).map(key => {
        const total = calculateSavingThrow(character, key);
        const rank = character.saves?.[key] || 'untrained';
        const proficiency = proficiencyBonus(character, rank);
        // Mighty Bulwark azzera la Des del Riflessi: il resto lo assorbe, il totale e' quello della scheda
        const ability = getAbilityModifier(abilityScores[saveAbilityKey[key]]);
        const condition = getSavePenalty(saveAbilityKey[key], conditionPenalties);
        return { key, label: t(`saves.${key}`), total, rank, ability, proficiency, condition, other: total - ability - proficiency - condition };
    });

    const perceptionTotal = getPerceptionMod(character, conditionPenalties);
    const perceptionRank = character.perception || 'untrained';
    const perceptionAbility = getAbilityModifier(abilityScores.wis);
    const perceptionProf = proficiencyBonus(character, perceptionRank);
    const perceptionCondition = getPerceptionPenalty(conditionPenalties);

    const calculated = calculateSkills(character, conditionPenalties, armorPenaltyInfo);
    const skills: PrintSkillRow[] = calculated.map(s => ({
        key: s.id,
        name: localizedName({ name: getSkillNameEn(s.name), nameIt: s.nameIt }, language),
        abilityLabel: t(`ability.short.${s.ability}`),
        total: s.modifier,
        rank: s.proficiency,
        ability: s.breakdown?.ability ?? 0,
        proficiency: s.breakdown?.proficiency ?? 0,
        item: (s.breakdown?.item ?? 0) + (s.breakdown?.other ?? 0),
        armor: s.breakdown?.armor ?? 0,
        isLore: /\blore$/i.test(s.name),
    })).sort((a, b) => Number(a.isLore) - Number(b.isLore) || a.name.localeCompare(b.name, language));

    const strikeRows = getStrikeRows(character, { language });

    // Condizioni: nome localizzato + valore; Morente e Ferito vanno nelle caselle dedicate
    const effective = getEffectiveConditions(character);
    const valueOf = (slug: string) => effective.filter(c => getConditionSlug(c.id) === slug).reduce((m, c) => Math.max(m, c.value ?? 1), 0);
    const conditionData = getConditions();
    const conditionLines = effective
        .filter(c => !['dying', 'wounded'].includes(getConditionSlug(c.id)))
        .map(c => {
            // salvata come _id Foundry o come slug ("frightened"): si cerca per id e per nome normalizzato (come il pannello situazionale)
            const slug = getConditionSlug(c.id);
            const def = conditionData.find(d => d.id === c.id || d.id === slug || d.name.toLowerCase().replace(/\s+/g, '-') === slug);
            const name = (language === 'it' && getConditionNameIt(slug)) || (def ? localizedName(def, language) : c.id);
            // A granted condition carries value 1 even when it has none (Concealed): only valued ones print it. Persistent damage is not
            // «valued» in the data, but the Oracle's curse of flames puts the amount of damage there
            const showValue = c.value && ((def?.isValued ?? true) || slug === 'persistent-damage');
            return showValue ? `${name} ${c.value}` : name;
        });

    const resistLine = (r: { type: string; value: number; exceptions?: string[]; doubleVs?: string[]; conditional?: boolean }) => {
        const exc = r.exceptions?.length ? ` (${r.exceptions.join(', ')})` : '';
        const double = doubleVsText(r, t, language);
        // Only in a situation (rage, stance, a sealed armor): on paper it must not read as always there
        const situational = r.conditional ? ` (${t('defense.situational')})` : '';
        return `${localizeDefenseType(r.type, t, language)} ${r.value}${exc}${double ? ` ${double}` : ''}${situational}`;
    };

    const senseSource = character.senseDetails?.length
        ? character.senseDetails.filter(s => !s.conditional).map(s => {
            const base = labelOr(t, `senses.${s.type}`, s.type);
            const acuity = s.acuity ? ` (${labelOr(t, `senses.acuity.${s.acuity}`, s.acuity)})` : '';
            const range = s.range ? ` ${formatDistance(s.range, language)}` : '';
            return `${base}${acuity}${range}`;
        })
        : (character.senses ?? []).map(s => labelOr(t, `senses.${s}`, s));

    const speedKinds = ['swim', 'climb', 'fly', 'burrow'] as const;
    const specialSpeeds = speedKinds
        .filter(k => (character.speed?.[k] ?? 0) > 0)
        .map(k => `${labelOr(t, `customItem.move.${k}`, k)} ${formatDistance(character.speed![k]!, language)}`);

    const classDCs = getClassDC(character, selectedClass, conditionPenalties);

    return {
        header: {
            name: character.name || '',
            player: character.player || '',
            level: character.level || 1,
            xp: character.xp ?? null,
            heroPoints: character.heroPoints ?? 0,
            mythic: isMythicCharacter(character),
            ancestry: localizedName(ancestry, language),
            heritage: localizedName(heritage, language),
            size: sizeLabel,
            background: localizedName(background, language),
            className: character.variantRules?.dualClass && secondaryName ? `${className} / ${secondaryName}` : className,
        },
        abilities,
        ac: {
            total: acTotal,
            rank: character.armorClass.proficiency || 'untrained',
            ability: acDex,
            proficiency: acProf,
            condition: acCondition,
            other: acTotal - 10 - acDex - acProf - acCondition,
            armorName,
            armorCategory: armorBase?.category ?? 'unarmored',
            shield,
        },
        saves,
        perception: {
            total: perceptionTotal, rank: perceptionRank, ability: perceptionAbility, proficiency: perceptionProf,
            condition: perceptionCondition, other: perceptionTotal - perceptionAbility - perceptionProf - perceptionCondition,
        },
        hitPoints: { max: character.hitPoints?.max ?? 0 },
        dying: valueOf('dying'),
        wounded: valueOf('wounded'),
        skills,
        strikes: { melee: strikeRows.filter(r => r.kind === 'melee'), ranged: strikeRows.filter(r => r.kind === 'ranged') },
        classDCs: classDCs.map(d => ({ name: localizedClassDcName(d.classType, language), value: d.value })),
        languages: (character.languages ?? []).map(l => language === 'it' ? LANGUAGE_NAMES_IT[l] ?? l : l),
        senses: senseSource,
        speed: { land: formatDistance(character.speed?.land ?? 0, language), special: specialSpeeds },
        weaponProficiencies: (character.weaponProficiencies ?? []).map(p => {
            const group = /^group:([^:]+)(:advanced)?$/.exec(p.category);
            if (group) {
                const label = weaponGroupLabel(group[1], language);
                const category = group[2] ? t('print.advancedWeaponGroup').replace('{group}', label) : label;
                return { category, rank: p.proficiency };
            }
            const slug = p.category.startsWith('weapon:') ? p.category.slice(7) : '';
            const weapon = slug && getWeapons().find(w => foundrySlug(w.name) === slug);
            const name = weapon && language === 'it' ? getContentNameIt('equipment', weapon.name) ?? weapon.nameIt : undefined;
            const fallback = weapon ? name ?? weapon.name : p.category;
            return { category: labelOr(t, `weaponProficiency.${p.category}`, fallback), rank: p.proficiency };
        }),
        armorProficiencies: [
            ...(character.armorProficiencies ?? []).map(p => ({ category: labelOr(t, `armorProficiency.${p.category}`, p.category), rank: p.proficiency as Proficiency })),
            // The armors with a rank of their own above their category (Armiger's Protection: the Hellknight armors). The worn one comes first:
            // the printed box is small and hides what does not fit
            ...listArmorItemProficiencies(character)
                .sort((a, b) => Number(b.armor.id === character.equippedArmor) - Number(a.armor.id === character.equippedArmor))
                .map(({ armor, proficiency }) => ({ category: localizedName(armor, language), rank: proficiency })),
        ],
        defenses: {
            resistances: (character.resistances ?? []).map(resistLine),
            weaknesses: (character.weaknesses ?? []).map(resistLine),
            immunities: (character.immunities ?? []).map(i => localizeDefenseType(i.type, t, language)),
            fastHealing: (character.fastHealing ?? []).map(f => String(f.value)),
            regeneration: (character.regeneration ?? []).map(r => [String(r.value), regenerationDeactivatedText(r.deactivatedBy, t, language)].filter(Boolean).join(' ')),
            conditions: conditionLines,
        },
    };
}

export { signed as formatPrintBonus };
