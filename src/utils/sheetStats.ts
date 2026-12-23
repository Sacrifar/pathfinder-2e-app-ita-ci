import type { Character } from '../types';
import { getShieldDisplayStats, isHeldShieldBroken } from './shieldStats';
import { getEquippedShieldEntry } from './equippedDefense';
import type { TranslatedClass } from '../data';
import { skills as skillsData } from '../data';
import type { SkillDisplay } from '../types/skill';
import { getShields } from '../data/pf2e-loader';
import { hasSureFooted, hasRaiseHaft, hasGreatShieldMastery } from './guardianSimpleFeats';
import { getStanceAcEffects } from './grantedUnarmedStrikes';
import { getAnimalSkinAc } from './barbarianFeatEffects';
import { armorCheckPenaltyForSkill } from './armorPenalties';
import type { ArmorPenaltyResult } from './armorPenalties';
import {
    getSkillPenaltyParts,
    getACPenaltyParts,
    getPerceptionPenaltyParts,
    getDCPenalty,
    combineItemBonus,
    combineSelectedBuffs,
} from './conditionModifiers';
import { acItemBonus } from './acItemBonus';
import type { Buff } from '../types/character';
import type { ExistingBonuses } from './optionalRollStore';
import type { ConditionPenalties } from './conditionModifiers';
import { modifierPool, type BeforeCircumstanceAndStatus } from './modifierPool';
import {
    calculateACWithABP,
    getArmorBaseAcBonus,
    getAcDexCap,
    getACItemBonus,
    getSaveItemBonus,
    ProficiencyRank,
    calculateProficiencyBonusWithVariant,
    getABPBonuses,
    getAbilityModifier,
} from './pf2e-math';
import { hasEclecticSkill } from './bardSkills';
import { isEffectProficiencyBuff } from './recalcEffects';
import { getSuppressedAcBonusTypes, isArmorSuppressedByForm } from './acSuppression';
import { calculateClassDC, normalizeKeyAbilityOptions } from './classProficiency';
import { getCharacterAbpSkillPotency, getSheetLoreSkills } from './sheetSkillDefinitions';
import { getInitiativeCheck } from './initiativeSkill';
import { getEffectiveFeats } from './featSlotUsage';
import { getAlteredWornArmor } from './armorAlterations';
import { getShieldAcBonus, getShieldCoverBonus, TAKE_COVER_TOGGLE } from './itemToggleStats';

// Sheet statistics shown by DesktopCharacterLayout (pure; the layout memoizes them).

export function getPerceptionMod(character: Character, conditionPenalties: ConditionPenalties): number {
    const wisMod = Math.floor((character.abilityScores.wis - 10) / 2);
    // Perception rank comes from the class progression (untrained until a class is chosen)
    const perceptionProf = character.perception || 'untrained';

    // Calculate proficiency bonus with Variant Rules support
    const profRank = perceptionProf === 'trained' ? ProficiencyRank.Trained :
        perceptionProf === 'expert' ? ProficiencyRank.Expert :
            perceptionProf === 'master' ? ProficiencyRank.Master :
                perceptionProf === 'legendary' ? ProficiencyRank.Legendary :
                    ProficiencyRank.Untrained;

    const profBonus = calculateProficiencyBonusWithVariant(
        character.level || 1,
        profRank,
        character.variantRules?.proficiencyWithoutLevel
    );

    // ABP perception potency (+1 at 7, +2 at 13, +3 at 19); without ABP perception items are not modelled here
    const abpPotency = character.variantRules?.automaticBonusProgression ? getABPBonuses(character.level || 1).perception : 0;
    // Perception buffs (feats, items): ABP potency is an item bonus and competes with item buffs (highest only);
    // the condition penalty stacks with buff penalties by type (a status penalty from a condition and a buff never add up)
    return wisMod + profBonus + combineItemBonus(abpPotency, character.buffs, 'perception', undefined, getPerceptionPenaltyParts(conditionPenalties));
}

export function getClassDC(character: Character, selectedClass: TranslatedClass | undefined, conditionPenalties: ConditionPenalties): { classType: string; value: number }[] {
    console.log(`[getClassDC] START - character.level=${character.level}, character.classDCs=`, character.classDCs);
    const result: { classType: string; value: number }[] = [];

    // Automatic Bonus Progression (GM Core) grants no bonus to class DCs, so there is no item/potency bonus here.
    const itemBonus = 0;

    // Base class DC: rank from the class progression and key attribute from the player's class key boost
    // (both computed by recalculateCharacter / classProficiency.ts). No class => no class DC.
    const ownDC = calculateClassDC(character, normalizeKeyAbilityOptions(selectedClass?.keyAbility), { itemBonus });
    if (ownDC) {
        result.push({
            classType: selectedClass?.name || 'Class',
            value: ownDC.value + getDCPenalty(ownDC.keyAbility, conditionPenalties)
        });
    }

    // Add class DCs from archetype dedications
    if (character.classDCs && Array.isArray(character.classDCs)) {
        for (const dc of character.classDCs) {
            // Only show class DCs at or below current level
            // Note: classDCs array is populated by applySubfeaturesProficiencies which already filters by level

            // Get ability modifier for this class DC
            const dcAbilityScore = character.abilityScores[dc.ability] || 10;
            const dcMod = Math.floor((dcAbilityScore - 10) / 2);

            // Calculate proficiency bonus
            const dcProfRank = dc.proficiency === 'trained' ? ProficiencyRank.Trained :
                dc.proficiency === 'expert' ? ProficiencyRank.Expert :
                    dc.proficiency === 'master' ? ProficiencyRank.Master :
                        dc.proficiency === 'legendary' ? ProficiencyRank.Legendary :
                            ProficiencyRank.Untrained;

            // Archetype dedication class DCs use the same formula as base class DC
            // Proficiency bonus = Level + Rank (e.g., Level 10 + Trained 2 = 12)
            const dcProfBonus = calculateProficiencyBonusWithVariant(
                character.level || 1,
                dcProfRank,
                character.variantRules?.proficiencyWithoutLevel
            );

            // Use the same itemBonus calculated earlier for base class DC
            const calculatedDC = 10 + dcMod + dcProfBonus + itemBonus + getDCPenalty(dc.ability, conditionPenalties);
            console.log(`[getClassDC] ${dc.classType}: mod=${dcMod}, profBonus=${dcProfBonus}, itemBonus=${itemBonus}, total=${calculatedDC}`);

            result.push({
                classType: dc.classType.charAt(0).toUpperCase() + dc.classType.slice(1),
                value: calculatedDC
            });
        }
    }

    console.log(`[getClassDC] END - result:`, result);
    return result;
}

/**
 * Max HP of the equipped shield: base HP, raised by its reinforcing rune or a manual override
 * (the same numbers the gear panel and the shield options modal show).
 */
export function getEquippedShieldMaxHp(character: Character): number {
    const baseShield = character.equippedShield ? getShields().find(sh => sh.id === character.equippedShield) : undefined;
    if (!baseShield) return 0;
    // Single source for the shield's maximum HP (also used by the Defense panel): material, reinforcing rune (built-in too), override
    return getShieldDisplayStats(character, baseShield, getEquippedShieldEntry(character)).maxHp;
}

/**
 * Bonus oggetto alla CA mostrato sulla card dell'armatura nel pannello Difesa: bonus base dell'armatura piu' runa di potenza
 * (o potenza ABP della difesa), cioe' la parte "armatura + oggetto" che entra nella CA (senza buff, scudo, bonus manuale).
 */
export function getArmorCardAcBonus(character: Character, armor: { acBonus: number }): number {
    // Vapor Form / Body of Air: both the armor's bonus and the potency are item bonuses and are lost while the effect is on
    if (getSuppressedAcBonusTypes(character).has('item')) return 0;
    return (armor.acBonus || 0) + getACItemBonus(character);
}

/**
 * Elegant Buckler (Swashbuckler feat) is taken and effective. The feat text («When you Raise a Shield to gain a circumstance bonus to AC from a buckler,
 * increase the bonus from +1 to +2») has no choice to make: it always applies to a raised buckler. Foundry's `elegant-buckler` roll option is only the
 * switch of the AdjustModifier rule, so no sheet toggle is needed.
 */
function hasElegantBucklerOn(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.featId === 'elegant-buckler' || f.featId === 'C5tSxOwDILefw4zq');
}

export { getSuppressedAcBonusTypes };

/**
 * Bonus di circostanza alla CA che lo scudo dà quando è alzato (e integro): quello che `getAC` somma e che pannello Difesa e «Opzioni armatura»
 * scrivono. Comprende l'interruttore dell'oggetto, Andare in Copertura (spunta o Great Shield Mastery) e la Fibbia Elegante.
 */
export function getRaisedShieldAcBonus(character: Character, shield: ReturnType<typeof getShields>[number] | null | undefined): number {
    let bonus = getShieldAcBonus(character, shield);
    // Great Shield Mastery (Guardian): continuous Take Cover while the shield is raised; tower-type shields
    // state their Take Cover bonus in the text ("AC increases to +4 if you are using the Take Cover action")
    // Without the feat the player confirms the Take Cover action with the "take-cover" toggle of the situational panel
    if (hasGreatShieldMastery(character) || (character.activeToggles ?? []).includes(TAKE_COVER_TOGGLE)) {
        bonus = Math.max(bonus, getShieldCoverBonus(character, shield));
    }
    // Elegant Buckler: a raised buckler's circumstance bonus goes from +1 to +2
    return bonus === 1 && /^buckler$/i.test(shield?.name ?? '') && hasElegantBucklerOn(character) ? 2 : bonus;
}

export function getAC(character: Character, conditionPenalties: ConditionPenalties, options?: BeforeCircumstanceAndStatus): number {
    return calculateACDetails(character, conditionPenalties, options).ac;
}

/** The three sheet headers compare ticks with the same sources as the displayed defenses. */
export function getSheetDefenses(character: Character, penalties: ConditionPenalties) {
    const { ac, existing } = calculateACDetails(character, penalties);
    const defenseBonuses: ExistingBonuses = [...existing, { selector: 'all-saves', type: 'item', bonus: getSaveItemBonus(character) }];
    return { ac, defenseBonuses };
}

function calculateACDetails(character: Character, conditionPenalties: ConditionPenalties, options?: BeforeCircumstanceAndStatus): { ac: number; existing: ExistingBonuses } {
    if (conditionPenalties.fixedAC !== undefined) return { ac: conditionPenalties.fixedAC, existing: character.buffs ?? [] };
    const suppressed = getSuppressedAcBonusTypes(character);
    const noItem = suppressed.has('item');
    // Use calculateACWithABP which handles both Automatic Bonus Progression and Proficiency Without Level.
    // Its potency/ABP item bonus competes with item AC buffs (only the highest item bonus counts), so it is
    // taken out here and combined with the buffs below.
    // Vapor Form / Body of Air: "loses any item bonus to AC and all other effects and bonuses from armor, and uses its proficiency
    // modifier for unarmored defense": calculateACWithABP already leaves out the armor bonus, potency, armor Dex cap and manual bonus
    // and uses the Unarmored rank, so nothing is subtracted here. A raised shield (circumstance) and the condition penalties stay.
    const armorItemBonus = noItem ? 0 : getACItemBonus(character);
    const baseAC = calculateACWithABP(character) - armorItemBonus;

    // Add condition penalties
    // Sure-Footed (Guardian): no clumsy penalty to AC while wearing medium or heavy armor
    const sureFooted = hasSureFooted(character) && !!character.equippedArmor &&
        ['medium', 'heavy'].includes(String(getAlteredWornArmor(character)?.category));
    // (stacked with the AC buffs below: the status penalty of a condition and one of a buff never add up)
    const penalty = getACPenaltyParts(sureFooted ? { ...conditionPenalties, dexBased: 0 } : conditionPenalties);

    // Add shield bonus if shield is raised (handled by shieldState)
    let shieldBonus = 0;
    if (character.shieldState?.raised && character.equippedShield) {
        const shieldData = getShields().find(sh => sh.id === character.equippedShield);
        // A broken shield (HP <= break threshold) gives no AC bonus
        if (!isHeldShieldBroken(character)) shieldBonus = getRaisedShieldAcBonus(character, shieldData);
    } else if (character.shieldState?.raised && (character.shieldState?.currentHp ?? 0) > 0) {
        shieldBonus = 2;
    }

    // Raise Haft (Guardian): parry +2 circumstance while the player has it ticked; same type as the shield bonus, so no stacking
    if (hasRaiseHaft(character) && (character.activeToggles || []).includes('raise-haft')) {
        shieldBonus = Math.max(shieldBonus, 2);
    }

    // Stance on (Crane +1 circumstance; Mountain +4 item, cumulative with the potency rune, and Dexterity cap 0)
    const stance = getStanceAcEffects(character);
    let stanceDexLoss = 0;
    if (stance.dexCap !== undefined) {
        const currentDex = Math.min(getAbilityModifier(character.abilityScores.dex), getAcDexCap(character));
        stanceDexLoss = currentDex - Math.min(currentDex, stance.dexCap);
    }

    // Animal Skin (raging, unarmored): item bonus cumulative with the other item bonuses, Dexterity cap +3
    const animalSkin = getAnimalSkinAc(character);
    let animalSkinDexLoss = 0;
    if (animalSkin) {
        const currentDex = Math.min(getAbilityModifier(character.abilityScores.dex), getAcDexCap(character));
        animalSkinDexLoss = currentDex - Math.min(currentDex, animalSkin.dexCap);
    }

    // A raised shield and the Crane Stance are circumstance bonuses: they compete with the circumstance buffs
    // (Take Cover +2 with a +2 shield gives +2, not +4; Crane Stance +1 with a +2 shield gives +2, not +3)
    const circumstanceSources = [shieldBonus, stance.circumstance].filter(bonus => bonus > 0)
        .map(bonus => ({ type: 'circumstance' as const, selector: 'ac' as const, bonus }));
    const allBuffs = circumstanceSources.length > 0 ? [...(character.buffs || []), ...circumstanceSources] : character.buffs;
    const acBuffs = suppressed.size > 0 ? (allBuffs || []).filter(b => !(b.selector === 'ac' && suppressed.has(b.type) && b.bonus > 0)) : allBuffs;
    // Familiar / pet: shield, stance, buff and condition entries of the two types drop out together (see modifierPool.ts)
    const pool = modifierPool(acBuffs, penalty, options);
    // Item bonuses don't add up, the armor's own one included (acItemBonus.ts): baseAC already counts the armor's, so it is taken out
    // Conditional buffs are optional per-roll modifiers, never always-on (as in the other totals)
    const acModifiers = ((pool.buffs || []) as Buff[]).filter(b => b.selector === 'ac' && !b.condition && !b.weaponTraits?.length);
    const isItemUp = (b: Buff) => b.type === 'item' && b.bonus > 0;
    const armor = isArmorSuppressedByForm(character) ? 0 : getArmorBaseAcBonus(character);
    const natural = noItem ? 0 : Math.max(stance.item, animalSkin?.bonus ?? 0);
    const item = acItemBonus({ armor, potency: armorItemBonus, natural }, acModifiers.filter(isItemUp));
    const ac = baseAC - armor + item + combineSelectedBuffs(acModifiers.filter(b => !isItemUp(b)), 0, pool.penalty)
        + (options?.beforeCircumstanceAndStatus ? 0 : stance.status) - stanceDexLoss - animalSkinDexLoss;
    return { ac, existing: [...(acBuffs ?? []), { selector: 'ac', type: 'item', bonus: item },
        { selector: 'ac', type: 'status', bonus: stance.status }] };
}

// Calculate all skills
export function calculateSkills(character: Character, conditionPenalties: ConditionPenalties, armorPenaltyInfo: ArmorPenaltyResult): SkillDisplay[] {
    const loreSkillDefs = getSheetLoreSkills(character);
    const abpSkillPotency = getCharacterAbpSkillPotency(character, loreSkillDefs);
    // Keep the generic Lore label available to choice UIs, but never render it as a skill.
    return [...skillsData.filter(s => s.id !== 'lore'), ...loreSkillDefs].map(skill => {
        // 1. Get Ability Modifier
        const abilityScore = character.abilityScores[skill.ability];
        const abilityMod = Math.floor((abilityScore - 10) / 2);

        // 2. Get Proficiency
        // Find in character skills or default to untrained
        const charSkill = character.skills.find(s => s.name.toLowerCase() === skill.id.toLowerCase());
        const proficiency = charSkill?.proficiency || 'untrained';

        // 3. Calculate Proficiency Bonus with Variant Rules support
        const profRank = proficiency === 'trained' ? ProficiencyRank.Trained :
            proficiency === 'expert' ? ProficiencyRank.Expert :
                proficiency === 'master' ? ProficiencyRank.Master :
                    proficiency === 'legendary' ? ProficiencyRank.Legendary :
                        ProficiencyRank.Untrained;

        let profBonus = calculateProficiencyBonusWithVariant(
            character.level || 1,
            profRank,
            character.variantRules?.proficiencyWithoutLevel
        );

        // Eclectic Skill: Your proficiency bonus to untrained skill checks is equal to your level
        // It does not stack with Untrained Improvisation (also a proficiency bonus to untrained skills, never above the level):
        // the highest applies, so the Improvisation buff is dropped below.
        const eclecticApplies = hasEclecticSkill(character) && proficiency === 'untrained';
        if (eclecticApplies) {
            profBonus = character.level || 1;
        }

        // 4. Apply buffs from feats (e.g., Untrained Improvisation)
        const skillId = skill.id.toLowerCase();
        const skillSlug = skillId.replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const isLore = !skillsData.some(d => d.id.toLowerCase() === skillId);
        // Proficiency bonuses of the active effects (Theatrical Mutagen: level for untrained skills) are never added to the other
        // proficiency bonuses to untrained skills (Eclectic Skill, Untrained Improvisation): the highest one applies.
        const ownProficiencyBuffs = (character.buffs || [])
            .filter(b => isEffectProficiencyBuff(b) && (b.selector === `skill-${skillId}` || b.selector === `skill-${skillSlug}`));
        const effectProficiency = Math.max(0, ...ownProficiencyBuffs.map(b => b.bonus));
        // An effect that makes you trained (Cognitive Mutagen): the shown rank follows, only on this computed row, never on character.skills
        const shownRank = proficiency === 'untrained' && ownProficiencyBuffs.some(b => b.grantsTrained) ? 'trained' : proficiency;
        const improvisationBonus = proficiency === 'untrained' && !eclecticApplies
            ? Math.max(0, ...(character.buffs || []).filter(b => b.source === 'feat:Untrained Improvisation' && b.selector === 'skill-*').map(b => b.bonus))
            : 0;
        // The Improvisation buff stays only when it beats the effect (it is added to the untrained 0 below), else the effect replaces it
        const effectWins = effectProficiency > 0 && effectProficiency >= Math.max(profBonus, improvisationBonus);
        if (effectWins) profBonus = effectProficiency;
        const skillBuffs = (character.buffs || []).filter(b => {
            if (isEffectProficiencyBuff(b)) return false;
            if (effectWins && b.source === 'feat:Untrained Improvisation') return false;
            if (eclecticApplies && b.source === 'feat:Untrained Improvisation') return false;
            // 'skill-check' (Crown of Intellect...) is every skill check; 'lore-skill-check' only Lore skills
            if (b.selector === 'skill-check') return true;
            if (b.selector === 'lore-skill-check') return isLore;
            // Check for buffs that apply to this specific skill or all skills
            // Only Untrained Improvisation's "skill-*" buff is for untrained skills alone; any other "skill-*" buff
            // (Heroism's Foundry `skill-check`, a custom "all skills" bonus) applies to every skill, trained or not
            if (b.selector === 'skill-*' && b.source === 'feat:Untrained Improvisation' && proficiency !== 'untrained') {
                return false;
            }
            // A specific Lore skill also matches its slug (`skill-warfare-lore` for "Warfare Lore")
            return b.selector === `skill-${skillId}` || b.selector === `skill-${skillSlug}` || b.selector === 'skill-*';
        });

        // Bonuses: only the highest of each type applies. Penalties: the worst of each type applies, and the condition's
        // status penalty (Frightened, Clumsy...) is in the same status pool as the buffs' (they never add up); untyped stack.
        const itemBonuses = skillBuffs.filter(b => b.type === 'item' && b.bonus > 0).map(b => b.bonus);
        // Automatic Bonus Progression: skill potency (item bonus) from the chosen skills
        const abpBonus = abpSkillPotency[skillId] ?? 0;
        if (abpBonus) itemBonuses.push(abpBonus);
        const conditionParts = getSkillPenaltyParts(skill.ability, conditionPenalties);
        const buffTotal = combineSelectedBuffs(skillBuffs, abpBonus || 0, conditionParts);

        // 5. Calculate Total Modifier including condition penalties
        const conditionPenalty = conditionParts.status + conditionParts.other + (conditionParts.untyped ?? 0);
        // Armor check penalty (Str/Dex skills, unless the armor's Str requirement is met); flexible/noisy traits adjust it per skill
        const armorCheck = armorCheckPenaltyForSkill(skill.ability, armorPenaltyInfo, skill.id);
        const totalMod = abilityMod + profBonus + buffTotal + armorCheck;

        return {
            ...skill,
            modifier: totalMod,
            ...((charSkill?.assuranceRanks ?? 0) > 0 ? { assurance: 10 + profBonus } : {}),
            breakdown: {
                ability: abilityMod,
                proficiency: profBonus,
                item: Math.max(0, ...itemBonuses),
                armor: armorCheck,
                other: buffTotal - Math.max(0, ...itemBonuses),
            },
            proficiency: shownRank,
            hasPenalty: conditionPenalty + armorCheck < 0
        };
    });
}

/** Default Perception initiative. Alternative skills use getInitiativeCheck with the sheet's calculated skills. */
export function getInitiativeMod(character: Character, conditionPenalties: ConditionPenalties): number {
    return getInitiativeCheck(character, getPerceptionMod(character, conditionPenalties), [], 'perception').modifier;
}
