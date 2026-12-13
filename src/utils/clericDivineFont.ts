/**
 * Cleric Divine Font System
 *
 * Clerics choose between Healing Font or Harmful Font based on their deity.
 * This choice affects which spell they can use as a focus spell and the damage/healing dice.
 *
 * Key Features:
 * - Healing Font - Heal spell with d8 dice (or d10 with Healing Hands feat)
 * - Harmful Font - Harm spell with d8 dice (or d10 with Harming Hands feat)
 * - The font is determined by the character's chosen deity
 */

import type { Character } from '../types/character';
import { getDeityById } from '../data/deities';
import { getActiveFeats } from './featSlotUsage';

// ============================================
// DIVINE FONT TYPES
// ============================================

/** Foundry _id of Versatile Font (slug versatile-font); the selector stores the _id, older sheets the slug. */
export const VERSATILE_FONT_ID = 'yZ7EcM9CLddZz8Hl';

export type DivineFontType ='healing' | 'harmful' | null;

export interface DivineFontInfo {
    fontType: DivineFontType;
    healWithD10: boolean;  // Healing Hands feat
    harmWithD10: boolean;  // Harming Hands feat
    versatileFont: boolean; // Versatile Font feat - can use both Heal and Harm
}

// ============================================
// DIVINE FONT DETECTION
// ============================================

/**
 * Get the divine font type from the character's deity
 * This is determined by the character's selected deity
 * For now, we'll check the character's deity configuration
 */
export function getDivineFontType(character: Character): DivineFontType {
    // Check if character has Versatile Font feat
    if (hasVersatileFont(character)) {
        return 'healing'; // Default to healing for versatile
    }

    // Deity font decides; when the deity allows both, the cleric's divineFontChoice applies (default heal)
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    if (deity?.font === 'heal') return 'healing';
    if (deity?.font === 'harm') return 'harmful';
    if (deity?.font === 'both') return (character.divineFontChoice ?? 'heal') === 'harm' ? 'harmful' : 'healing';

    // Fallback without a deity: check if character has Harmful Font prerequisite
    if (hasHarmingHands(character)) {
        return 'harmful';
    }

    return 'healing'; // Default to healing font
}

/**
 * Check if character has Healing Hands feat
 * Healing Hands makes Heal spell use d10 instead of d8
 */
export function hasHealingHands(character: Character): boolean {
    return getActiveFeats(character).some(feat =>
        (feat.featId === 'healing-hands' || feat.featId === 'zYhcEX4JnrZ08HfV')
        && (feat.level ?? 1) <= (character.level || 1) // builder: sopra il livello attuale nessun effetto
    );
}

/**
 * Check if character has Harming Hands feat
 * Harming Hands makes Harm spell use d10 instead of d8
 */
export function hasHarmingHands(character: Character): boolean {
    return getActiveFeats(character).some(feat =>
        (feat.featId === 'harming-hands' || feat.featId === '1W0a6YCyoYv8dm4e')
        && (feat.level ?? 1) <= (character.level || 1) // builder: sopra il livello attuale nessun effetto
    );
}

/**
 * The DamageDice rule of Healing Hands / Harming Hands (`override` `dieSize: d10` on `spell-damage` / `spell-healing`, predicate `item:slug:heal|harm`): read by
 * `applyFontHandsDice` (inside resolveSpellDamage, so the row, the detail, the roll and the Innate/browser rows) and not by the generic DamageDice reader. The audit asks here (lotto H3).
 */
export function fontHandsRuleRead(rule: { override?: { dieSize?: unknown } }, featSlug: string): boolean {
    return (featSlug === 'healing-hands' || featSlug === 'harming-hands') && rule.override?.dieSize === 'd10';
}

/**
 * Check if character has Versatile Font feat
 * Versatile Font allows using both Heal and Harm as font spells
 */
export function hasVersatileFont(character: Character): boolean {
    return getActiveFeats(character).some(feat =>
        (feat.featId === 'versatile-font' || feat.featId === 'versatileFont' || feat.featId === VERSATILE_FONT_ID)
        // Builder: una voce presa a un livello sopra quello attuale non ha effetto (resta in `feats`, torna salendo)
        && (feat.level ?? 1) <= (character.level || 1)
    );
}

/**
 * Get the heal dice size for font spells
 * Returns 'd10' if character has Healing Hands, otherwise 'd8'
 */
export function getHealDiceSize(character: Character): 'd8' | 'd10' {
    return hasHealingHands(character) ? 'd10' : 'd8';
}

/**
 * Get the harm dice size for font spells
 * Returns 'd10' if character has Harming Hands, otherwise 'd8'
 */
export function getHarmDiceSize(character: Character): 'd8' | 'd10' {
    return hasHarmingHands(character) ? 'd10' : 'd8';
}

/**
 * Get the appropriate dice size for a font spell based on spell type
 */
export function getFontSpellDiceSize(character: Character, spellType: 'heal' | 'harm'): 'd8' | 'd10' {
    if (spellType === 'heal') {
        return getHealDiceSize(character);
    } else {
        return getHarmDiceSize(character);
    }
}

// ============================================
// DIVINE FONT INFO
// ============================================

/**
 * Get complete divine font information for a character
 */
export function getDivineFontInfo(character: Character): DivineFontInfo {
    const fontType = getDivineFontType(character);

    return {
        fontType,
        healWithD10: hasHealingHands(character),
        harmWithD10: hasHarmingHands(character),
        versatileFont: hasVersatileFont(character),
    };
}

/**
 * Get the description of the divine font for UI display
 */
export function getDivineFontDescription(character: Character): string {
    const fontInfo = getDivineFontInfo(character);

    if (fontInfo.versatileFont) {
        return 'You can use both Heal and Harm as font spells.';
    }

    if (fontInfo.fontType === 'healing') {
        return 'You can use Heal as a font spell.';
    } else {
        return 'You can use Harm as a font spell.';
    }
}

/**
 * Get Italian description of the divine font for UI display
 */
export function getDivineFontDescriptionIt(character: Character): string {
    const fontInfo = getDivineFontInfo(character);

    if (fontInfo.versatileFont) {
        return 'Puoi usare sia Guarigione che Danno come incantesimi del font.';
    }

    if (fontInfo.fontType === 'healing') {
        return 'Puoi usare Guarigione come incantesimo del font.';
    } else {
        return 'Puoi usare Danno come incantesimo del font.';
    }
}

/**
 * Get the effective dice size description for UI display
 */
export function getDiceSizeDescription(character: Character): string {
    const fontInfo = getDivineFontInfo(character);

    if (fontInfo.healWithD10) {
        return 'Your Heal spell uses d10 dice instead of d8.';
    }

    if (fontInfo.harmWithD10) {
        return 'Your Harm spell uses d10 dice instead of d8.';
    }

    return '';
}

/**
 * Get Italian dice size description for UI display
 */
export function getDiceSizeDescriptionIt(character: Character): string {
    const fontInfo = getDivineFontInfo(character);

    if (fontInfo.healWithD10) {
        return 'Il tuo incantesimo Guarigione usa d10 invece di d8.';
    }

    if (fontInfo.harmWithD10) {
        return 'Il tuo incantesimo Danno usa d10 invece di d8.';
    }

    return '';
}

// ============================================
// FONT SPELL VALIDATION
// ============================================

/**
 * Check if a character can use Heal as a font spell
 */
export function canUseHealFont(character: Character): boolean {
    const fontInfo = getDivineFontInfo(character);
    return fontInfo.fontType === 'healing' || fontInfo.versatileFont;
}

/**
 * Check if a character can use Harm as a font spell
 */
export function canUseHarmFont(character: Character): boolean {
    const fontInfo = getDivineFontInfo(character);
    return fontInfo.fontType === 'harmful' || fontInfo.versatileFont;
}

/**
 * Check if a spell is a font spell for this character
 */
export function isFontSpell(character: Character, spellId: string): boolean {
    // Check if spell is Heal or Harm
    const isHeal = spellId.toLowerCase().includes('heal');
    const isHarm = spellId.toLowerCase().includes('harm') || spellId.toLowerCase().includes('harming');

    if (isHeal) {
        return canUseHealFont(character);
    }

    if (isHarm) {
        return canUseHarmFont(character);
    }

    return false;
}

// ============================================
// FONT SPELL MODIFIERS
// ============================================

/**
 * Get the damage modifier for font spells
 * This can be used to apply bonuses/penalties to font spell damage
 */
export function getFontSpellDamageModifier(_character: Character, _spellType: 'heal' | 'harm'): number {
    // Base modifier is 0
    const modifier = 0;

    // Add any feat-based modifiers here
    // For example, if there's a feat that increases font spell damage

    return modifier;
}

/**
 * Get the healing modifier for font spells
 */
export function getFontSpellHealingModifier(_character: Character): number {
    // Base modifier is 0
    const modifier = 0;

    // Add any feat-based modifiers here
    // For example, if there's a feat that increases font spell healing

    return modifier;
}

// ============================================
// HEALING HANDS / HARMING HANDS (dice size on Heal / Harm)
// ============================================

const HEAL_SPELL_RAW_ID = 'rfZpqmj0AIIdkVIs'; // heal
const HARM_SPELL_RAW_ID = 'wdA52JJnsuQWeyqz'; // harm

/**
 * Healing Hands / Harming Hands: the d8s of Heal / Harm become d10s.
 * `damage` is the spell damage string ("2d8 vitality"); returns it unchanged for other spells or without the feat.
 */
export function applyFontHandsDice(character: Character, spellId: string | undefined, damage: string | null): string | null {
    if (!damage || !spellId) return damage;
    // LoadedSpell.id is the Foundry _id; the slug is accepted too (see "Feat / item identifiers" in AGENTS.md)
    const id = spellId.toLowerCase();
    const type = id === 'heal' || id === HEAL_SPELL_RAW_ID.toLowerCase() ? 'heal'
        : id === 'harm' || id === HARM_SPELL_RAW_ID.toLowerCase() ? 'harm' : null;
    if (!type || getFontSpellDiceSize(character, type) !== 'd10') return damage;
    return damage.replace(/(\d+)d8\b/g, '$1d10');
}

// ============================================
// DEITY (CLERIC): divine skill
// ============================================

/**
 * Cleric Deity: the deity grants trained proficiency in its divine skill.
 * Returns the skills list with that skill raised from untrained to trained (never lowers a higher rank).
 */
export function applyClericDivineSkill(character: Character, isCleric: boolean): Character['skills'] {
    const skills = character.skills || [];
    if (!isCleric || !character.deityId) return skills;
    const deity = getDeityById(character.deityId);
    const names = new Set((deity?.skills ?? []).map(s => s.name.toLowerCase()));
    if (names.size === 0) return skills;
    return skills.map(s => names.has(s.name.toLowerCase()) && s.proficiency === 'untrained'
        ? { ...s, proficiency: 'trained' as const }
        : s);
}
