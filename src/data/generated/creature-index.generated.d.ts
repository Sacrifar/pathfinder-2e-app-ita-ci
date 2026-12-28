/** Generated at dev/build/test startup by scripts/generate-creature-index.mjs. */
/**
 * Row tuple: [id, name, level, traits, rarity, size, sourceIndex, packIndex, creatureType, perception, remaster (0|1), shardIndex].
 * Read through src/data/creatureIndex.ts, never directly.
 */
export type CreatureIndexRow = [
    string, string, number, string[], string, string, number, number, string, number, 0 | 1, number,
];

declare const index: { sources: string[]; packs: string[]; rows: CreatureIndexRow[] };
export default index;
