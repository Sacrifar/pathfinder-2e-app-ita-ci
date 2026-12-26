/**
 * Italian of the hand-written English questions of the spell picks of a feat (`innateSpellSources*`, `archetypeSpellFeats`):
 * «Choose 2nd-rank or lower arcane innate spell», «1st-rank divine spell»… Undefined for any other question.
 * Translations are unofficial: «Giuramento Cremisi», «Benedizione Vigile» and «potenziamento» as in the Italian texts of the feats.
 */
const TRADITION_IT: Record<string, string> = { arcane: 'arcano', divine: 'divino', occult: 'occulto', 'occult or divine': 'occulto o divino' };
const SCHOOL_IT: Record<string, string> = { enchantment: 'ammaliamento', illusion: 'illusione', divination: 'divinazione', necromancy: 'necromanzia', enhancement: 'potenziamento' };
const FIXED_IT: Record<string, string> = {
    'Choose an arcane cantrip': 'Scegli un trucchetto arcano',
    'Choose first occult cantrip (divination/enchantment/necromancy)': 'Scegli il primo trucchetto occulto (divinazione, ammaliamento o necromanzia)',
    'Choose second occult cantrip (divination/enchantment/necromancy)': 'Scegli il secondo trucchetto occulto (divinazione, ammaliamento o necromanzia)',
    'Choose first cantrip (occult, Illusion/Mental)': 'Scegli il primo trucchetto (occulto, illusione o mentale)',
    'Choose second cantrip (occult, Illusion/Mental)': 'Scegli il secondo trucchetto (occulto, illusione o mentale)',
    'Divine cantrip': 'Trucchetto divino',
    'Pick a lineage feat': 'Scegli un talento di retaggio',
    'Crimson Oath spell': 'Incantesimo del Giuramento Cremisi',
    'Vigilant spell': 'Incantesimo della Benedizione Vigile',
};

export function spellQuestionIt(prompt: string): string | undefined {
    if (FIXED_IT[prompt]) return FIXED_IT[prompt];
    const m = /^(Choose )?(\d+)(?:st|nd|rd|th)?-rank( or lower)? (arcane|divine|occult or divine|occult)( innate)? spell(?: \(([a-z/]+)\))?$/.exec(prompt);
    if (!m) return undefined;
    const [, choose, rank, orLower, tradition, innate, schools] = m;
    const names = schools?.split('/').map(s => SCHOOL_IT[s] ?? s).join(' o ');
    return `${choose ? 'Scegli un incantesimo' : 'Incantesimo'} ${TRADITION_IT[tradition]}${innate ? ' innato' : ''} di ${rank}° grado${orLower ? ' o inferiore' : ''}${names ? ` (${names})` : ''}`;
}
