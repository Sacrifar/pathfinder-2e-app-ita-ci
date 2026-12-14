/** Leaf module (no imports): the flag of a Foundry ChoiceSet that declares none. featChoiceParsing.ts re-exports it. */
export function defaultChoiceFlag(name: string): string {
    const parts = name.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
    return parts.map((p, i) => (i === 0 ? p : p[0].toUpperCase() + p.slice(1))).join('') || 'choice';
}
