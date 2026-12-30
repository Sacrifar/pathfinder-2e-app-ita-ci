/**
 * Lettura del testo degli incantesimi di forma di battaglia, senza dipendenze dall'app: la usano l'audit «compagni» (compagniFormeLib)
 * e la guardia sui danni dei Colpi (utils/battleFormDanniTesto.test.ts).
 */
import fs from 'node:fs';
import path from 'node:path';

const SPELLS = path.resolve(__dirname, '../data/pf2e/spells');

export function findSpellFiles(): Map<string, string> {
    const out = new Map<string, string>();
    const walk = (dir: string) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name.endsWith('.json')) out.set(e.name.replace(/\.json$/, ''), p);
        }
    };
    walk(SPELLS);
    return out;
}

export const slugify = (name: string) => name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export function spellText(file: string): string {
    const json = JSON.parse(fs.readFileSync(file, 'utf8')) as { system: { description: { value: string } } };
    return json.system.description.value
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/@UUID\[[^\]]*\.([^.\]]*)\]/g, '$1')
        .replace(/@\w+\[[^\]]*\](?:\{([^}]*)\})?/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[–−]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
}

const VARIANT_HEADER = (name: string) => new RegExp(`(?:^|[ .;:])${name}(?: Elemental)? (?=(?:Speed|fly Speed|fly \\d+|swim Speed|swim \\d+|climb|burrow)\\b)`);

/** Un titolo di variante qualunque: parola con la maiuscola (non «Speed», «Melee», «Size») seguita dal blocco delle Velocita' */
const ANY_HEADER = /[.;] (?!Speed|Melee|Ranged|Size)[A-Z][A-Za-z’' -]{2,30}? (?=(?:Speed \d|fly Speed \d|fly \d+ feet|swim Speed \d|swim \d+ feet))/;

/** Il pezzo di testo di base che descrive una variante (dal suo titolo al titolo successivo) */
export function variantChunk(text: string, variant: string, variants: string[]): string | undefined {
    const base = text.split(/Heightened \(\d/)[0];
    const start = VARIANT_HEADER(variant).exec(base);
    if (!start) return undefined;
    const from = start.index + start[0].length;
    const rest = base.slice(from);
    const ends = variants.filter(v => v !== variant).map(v => VARIANT_HEADER(v).exec(rest)?.index).filter((i): i is number => i !== undefined);
    // Anche un titolo di variante che l'app non offre chiude il pezzo
    const next = ANY_HEADER.exec(rest)?.index;
    if (next !== undefined) ends.push(next);
    return rest.slice(0, ends.length ? Math.min(...ends) : undefined);
}
