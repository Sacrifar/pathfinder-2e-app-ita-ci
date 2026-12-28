/**
 * Terrain Lore skills ("Forest Lore", "Cavern Lore"...): the examples the Scout background names ("a Lore skill related
 * to one terrain you scouted in") and the usual way to name a terrain Lore. Hand-written suggestion list, not game rules:
 * any other name can still be typed. English names as stored on the character; Italian labels come from getLoreNameIt.
 */
export const TERRAIN_LORES = [
    'Arctic Lore', 'Cavern Lore', 'Desert Lore', 'Forest Lore', 'Hills Lore',
    'Jungle Lore', 'Mountain Lore', 'Ocean Lore', 'Plains Lore', 'Swamp Lore',
] as const;

/**
 * Words that make a Lore a terrain Lore ("Plains Lore", "Lore: Underground", "Lore (Sewers)"): the suggestion list above plus the
 * terrains of the Ranger's favored terrain (aquatic, sky, underground...) and the usual hexploration ones. Matched on whole words
 * ; a Lore with none of them ("Warfare Lore") is not a terrain Lore.
 */
const TERRAIN_WORDS = [
    'terrain', 'aquatic', 'arctic', 'tundra', 'glacier', 'ice', 'cave', 'caves', 'cavern', 'caverns', 'underground', 'subterranean',
    'desert', 'forest', 'woods', 'woodland', 'hills', 'hill', 'jungle', 'mountain', 'mountains', 'ocean', 'sea', 'plains', 'plain',
    'grassland', 'grasslands', 'swamp', 'marsh', 'wetland', 'wetlands', 'sky', 'underwater', 'river', 'lake', 'coast', 'coastal',
    'island', 'urban', 'city', 'sewer', 'sewers', 'steppe', 'savanna', 'canyon', 'taiga', 'badlands',
];
const TERRAIN_WORD_PATTERN = new RegExp(String.raw`\b(?:${TERRAIN_WORDS.join('|')})\b`);

/** True for a Lore skill name tied to a terrain ("Plains Lore", "Lore: Forest", "One Terrain Lore"), in any of the stored spellings. */
export function isTerrainLoreName(name: string): boolean {
    const n = name.trim().toLowerCase();
    if (!(/\blore$/.test(n) || /^lore\s*[:(]/.test(n))) return false;
    return TERRAIN_WORD_PATTERN.test(n.replace(/\blore\b/g, ' '));
}
