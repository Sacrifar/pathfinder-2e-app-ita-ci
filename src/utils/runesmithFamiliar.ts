/**
 * Glyph Familiar / Enhanced Glyph Familiar (Runesmith): the familiar is a living rune.
 *  - Glyph Familiar: one familiar or master ability per day instead of two, plus the fixed abilities
 *    construct, flier (fly Speed 25 ft) and tough (+2 max HP per level).
 *  - Enhanced Glyph Familiar: two abilities per day again (the Trace Rune range extension is a table matter: text only).
 * featId may be the slug or the Foundry _id: both are checked.
 */
import type { Character, PetAbility } from '../types/character';
import { getFamiliarCatalog } from '../data/familiarCatalog';
import { hasAlchemicalFamiliar } from './alchemicalFamiliar';
import { getFamiliarBonusAbilities } from './wizardArcaneThesis';
import { getEffectiveFeats } from './featSlotUsage';
import { hasClassFeatureOf } from './classFeatureOf';

const GLYPH_FAMILIAR = ['glyph-familiar', 'jabzOhd6ltoiQLpz'];
const ENHANCED_GLYPH_FAMILIAR = ['enhanced-glyph-familiar', '5NqVe7QureZyf6Yq'];

export const BASE_FAMILIAR_ABILITY_LIMIT = 2;

function hasAny(character: Character, ids: readonly string[]): boolean {
    return getEffectiveFeats({ ...character, level: character.level ?? 20 }).some(f => ids.includes(f.featId) && (f.level ?? 0) <= (character.level ?? 20));
}

export const hasGlyphFamiliar = (c: Character) => hasAny(c, GLYPH_FAMILIAR);
export const hasEnhancedGlyphFamiliar = (c: Character) => hasAny(c, ENHANCED_GLYPH_FAMILIAR);

interface FamiliarCountFeat { slug: string; id: string; value: number }

/**
 * Feats that replace the base number of abilities («You can select four … each day, instead of two»; Foundry `upgrade` on
 * `system.attributes.familiarAbilities.value`): the highest one the character has counts. The «instead of one» feats (glyph and undead
 * familiar) lower the base, so the 2 of Pet is not listed: it is the default.
 */
export const FAMILIAR_BASE_FEATS: readonly FamiliarCountFeat[] = [
    { slug: 'glyph-familiar', id: 'jabzOhd6ltoiQLpz', value: 1 },
    { slug: 'undead-familiar', id: 'IrR9DjX72s5RVCBs', value: 1 },
    { slug: 'enhanced-glyph-familiar', id: '5NqVe7QureZyf6Yq', value: 2 },
    { slug: 'enhanced-undead-familiar', id: '4aPFOrmMivmwyLUj', value: 3 },
    { slug: 'psychopomp-familiar', id: 'GkPbsX5RZWyI0qFj', value: 3 },
    { slug: 'enhanced-psychopomp-familiar', id: '4HqPkJeSDpqYeGNn', value: 4 },
    { slug: 'draconic-familiar', id: '9fTmP4NuLwSoNl8f', value: 4 },
    { slug: 'basic-witchcraft', id: 'geESDWQVvwScyPph', value: 3 },
    { slug: 'enhanced-familiar', id: 'N7dTFxpjXGn4ddq8', value: 4 },
    { slug: 'adaptive-mask-familiar', id: 'FkOtiB52wIOi7SP7', value: 4 },
    { slug: 'incredible-familiar', id: 'Joy1e6pdqx6fN9mH', value: 6 },
    { slug: 'incredible-familiar-animist', id: 'OnlmhRfHvtwgY2Z4', value: 6 },
    { slug: 'incredible-familiar-familiar-master', id: 'KcNXoSvULnuQjC9a', value: 6 },
];

/**
 * Feats that add abilities on top of the base. Reincarnated Companion has no Foundry rule: its description grants two.
 * The choices that psychopomp, draconic, emissary and elemental familiar reserve to certain abilities are in familiarAbilitySlots.ts.
 */
export const FAMILIAR_EXTRA_FEATS: readonly FamiliarCountFeat[] = [
    { slug: 'reincarnated-companion', id: 'z74e0oQxRSiviC91', value: 2 },
    { slug: 'emissary-familiar', id: 'GIMHF8VV1KKjuQRE', value: 2 },
    { slug: 'divine-emissary', id: 'PiBXXCeDNQGfQVoJ', value: 1 },
    { slug: 'elemental-familiar', id: 'KZJJ0WxcRd4RZKJR', value: 1 },
];

/**
 * Witch (class only, not the Witch Dedication): two more abilities, one unique to the patron and always on, one selectable; one more at
 * 6th, 12th and 18th level. Only the selectable ones count here.
 */
function getWitchSelectableAbilities(character: Character): number {
    if (!hasClassFeatureOf(character, 'Witch')) return 0;
    return 1 + [6, 12, 18].filter(level => (character.level || 1) >= level).length;
}

/** Familiar or master abilities selectable per day */
export function getFamiliarAbilityLimit(character: Character): number {
    const owned = new Set(getEffectiveFeats(character).map(f => f.featId));
    const has = (feat: FamiliarCountFeat) => owned.has(feat.slug) || owned.has(feat.id);
    const bases = FAMILIAR_BASE_FEATS.filter(has).map(f => f.value);
    const extras = FAMILIAR_EXTRA_FEATS.filter(has).reduce((sum, f) => sum + f.value, 0);
    // Wizard: Improved Familiar Attunement (1 extra ability, +1 at levels 6, 12, 18)
    return (bases.length > 0 ? Math.max(...bases) : BASE_FAMILIAR_ABILITY_LIMIT)
        + extras + getWitchSelectableAbilities(character) + getFamiliarBonusAbilities(character);
}


/** Catalogue ids of the abilities the familiar always has: Glyph Familiar (all three) and Alchemical Familiar (a permanent construct, without tough) */
function fixedFamiliarAbilityIds(character: Character): string[] {
    if (hasGlyphFamiliar(character)) return ['fam-construct', 'fam-flier', 'fam-tough'];
    return hasAlchemicalFamiliar(character) ? ['fam-construct'] : [];
}

/** Abilities the familiar always has, on top of the ones chosen each day */
export function getFixedFamiliarAbilities(character: Character): PetAbility[] {
    const ids = fixedFamiliarAbilityIds(character);
    if (ids.length === 0) return [];
    const catalogue = getFamiliarCatalog();
    return ids.flatMap(id => catalogue.find(a => a.id === id) ?? []);
}
