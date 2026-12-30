/**
 * Helpers for the archetype spell tabs: flag (never delete: builder invariant) spells whose tradition no longer
 * matches the dedication's tradition, and build the localized "<Class> Archetype" tab label.
 */

/**
 * True when the spell is not on the list of `tradition` (a spell picked under another dedication, e.g. a primal
 * cantrip kept after the Druid dedication became an Oracle one). Spells without traditions are never flagged.
 * `exempt` skips the check (Cleric archetype: deity spells join the list regardless of tradition).
 */
export function isTraditionMismatch(spellTraditions: readonly string[] | undefined, tradition: string | undefined, exempt = false): boolean {
    if (exempt || !tradition || !spellTraditions || spellTraditions.length === 0) return false;
    return !spellTraditions.some(t => t.toLowerCase() === tradition.toLowerCase());
}

/** Cleric archetype casting adds deity spells of any tradition: those are not flagged. */
export function isClericArchetype(archetypeName: string | undefined): boolean {
    return /^cleric( archetype)?$/i.test((archetypeName ?? '').trim());
}

/**
 * Heading of the archetype spellcasting section (Spells panel). `archetypeName` is the English class/archetype
 * name stored in the entry ("Cleric"); `localizeName` returns its Italian name (undefined if unknown). Italian puts
 * the name after the title ("Incantesimi di archetipo: Chierico"), English keeps "Cleric Archetype Spellcasting".
 */
export function archetypeSpellcastingHeading(
    archetypeName: string,
    language: string,
    title: string,
    localizeName: (name: string) => string | undefined
): string {
    const name = language === 'it' ? localizeName(archetypeName) ?? archetypeName : archetypeName;
    return language === 'it' ? `${title}: ${name}` : `${name} ${title}`;
}

/**
 * Label of an archetype spellcasting tab. `archetypeCasting` is stored as "<Class> Archetype"; the class part is
 * localized through `localizeClass` (returns undefined when it is not a class) and the word order follows the
 * language ("Oracle Archetype" / "Archetipo Oracolo").
 */
export function archetypeCastingLabel(
    archetypeCasting: string,
    language: string,
    archetypeWord: string,
    localizeClass: (name: string) => string | undefined
): string {
    const m = /^(.*?)\s+Archetype$/i.exec(archetypeCasting.trim());
    if (!m) return localizeClass(archetypeCasting) ?? archetypeCasting;
    const name = localizeClass(m[1]) ?? m[1];
    return language === 'it' ? `${archetypeWord} ${name}` : `${name} ${archetypeWord}`;
}
