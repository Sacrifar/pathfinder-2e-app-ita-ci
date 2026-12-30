/** Piccoli formattatori del pannello Incantesimi (lotto C5): puri, senza stato. */

/** «+3» / «-1» */
export function formatModifier(value: number): string {
    return value >= 0 ? `+${value}` : `${value}`;
}

/** Sigla dell'attributo dalla traduzione `abilityAbbr.<attributo>`, altrimenti le prime tre lettere (Int, Wis...) */
export function abilityAbbrev(ability: string, t: (key: string) => string): string {
    const key = `abilityAbbr.${ability}`;
    const label = t(key);
    return label && label !== key ? label : ability.charAt(0).toUpperCase() + ability.slice(1, 3);
}
