import { iconCatalog, iconNames } from './names';
import type { IconName } from './names';
import { resolveIconAlias } from './aliases';

function normalizeSymbol(symbol: string): string {
  return symbol.replace(/[\uFE0E\uFE0F]/g, '');
}

const candidates = new Map<string, Set<IconName>>();
const entries: Array<[string, IconName]> = [];

for (const name of iconNames) {
  for (const symbol of iconCatalog[name].symbols) {
    const normalized = normalizeSymbol(symbol);
    const concepts = candidates.get(normalized) ?? new Set<IconName>();
    concepts.add(name);
    candidates.set(normalized, concepts);
    entries.push([`${name}:${symbol}`, name], [`${name}:${normalized}`, name]);
  }
}

/** Symbols with genuinely different drawings require a semantic IconName context. */
export const emojiContexts: Readonly<Record<string, readonly IconName[]>> = Object.fromEntries(
  [...candidates].filter(([, names]) =>
    new Set([...names].map(name => resolveIconAlias(name) ?? name)).size > 1,
  ).map(([symbol, names]) => [symbol, [...names]]),
);

for (const [symbol, names] of candidates) {
  const targets = new Set([...names].map(name => resolveIconAlias(name) ?? name));
  if (targets.size !== 1) continue;
  const target = [...targets][0];
  entries.push([symbol, target]);
  // Preserve exact source spellings as well as presentation-selector-free keys.
  for (const name of names) {
    for (const spelling of iconCatalog[name].symbols) {
      if (normalizeSymbol(spelling) === symbol) entries.push([spelling, target]);
    }
  }
}

/**
 * Migration map. Unique glyphs have bare keys. Every occurrence also has a key
 * in the form "<semantic-name>:<glyph>", e.g. "censer:🧯", "chalice:🏆",
 * "wreath:🏆", "crane-stance:🦩" and "seven-branched-sword:✡️".
 * Ambiguous glyphs deliberately have no bare key. No automatic replacement runs.
 */
export const emojiMap: Readonly<Record<string, IconName>> = Object.freeze(Object.fromEntries(entries));

export function resolveEmojiIcon(symbol: string, context?: IconName): IconName | undefined {
  const key = context ? `${context}:${normalizeSymbol(symbol)}` : normalizeSymbol(symbol);
  return Object.prototype.hasOwnProperty.call(emojiMap, key) ? emojiMap[key] : undefined;
}
