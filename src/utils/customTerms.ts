import { skills, FORMER_SKILL_NAMES_IT } from '../data/skills';
import { DAMAGE_TYPES } from '../data/damageTypes';
import { LANGUAGE_REGISTRY, getLanguageInfo } from '../data/languages';
import { CUSTOM_ID_PREFIX } from '../types/customPack';
import { TRAIT_IT, FORMER_TRAIT_IT, localizeTrait } from './traitLabel';

// Keep the registries independent of the loader: it reads the custom libraries itself.
const key = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');
const skillNames = new Map<string, string>();
for (const skill of skills) {
    if (skill.id === 'lore') continue; // the free Lore field has its own reader
    for (const name of [skill.id, skill.name, skill.nameIt]) skillNames.set(key(name), skill.id);
}
for (const [name, id] of Object.entries(FORMER_SKILL_NAMES_IT)) if (id !== 'lore') skillNames.set(key(name), id);

export const customSkillId = (name: string) => skillNames.get(key(name));
export const customSkillProblem = (names: string[]) => names.some(name => !customSkillId(name)) ? 'customPackUi.unknownSkill' : null;
export const customSkillIds = (names: string[]) => [...new Set(names.map(customSkillId).filter((id): id is string => !!id))];

// Both UI dictionaries are lazy. Keep the input aliases available when reading an old pack in either language.
const senseNames = new Map<string, string>();
for (const [slug, names] of Object.entries({
    darkvision: ['Scurovisione'], 'low-light-vision': ['Low-Light Vision', 'Visione crepuscolare'],
    scent: ['Fiuto', 'Olfatto'], 'no-vision': ['Nessuna vista'], wavesense: ['Percezione delle Onde'],
    magicsense: ['Percezione della Magia'], 'greater-darkvision': ['Scurovisione Superiore'],
    tremorsense: ['Percezione Tellurica'], echolocation: ['Ecolocalizzazione'],
    holiness: ['Sense Holiness', 'Percepire la Santità'], unholiness: ['Sense Unholiness', "Percepire l'Empietà"],
    lifesense: ['Senso Vitale'], thoughtsense: ['Percezione dei Pensieri'], bloodsense: ['Percezione del Sangue'],
    spiritsense: ['Percezione degli Spiriti'], 'motion-sense': ['Percezione del Movimento'],
    truesight: ['Visione del Vero'], 'see-invisibility': ["Vedere l'Invisibile"],
})) {
    for (const name of [slug, slug.replace(/-/g, ' '), ...names]) senseNames.set(key(name), slug);
}
export const customSenseId = (name: string) => senseNames.get(key(name));

// Do not rename a legacy language such as Sylvan on a saved character.
export const customLanguageName = (name: string) => getLanguageInfo(name)?.name
    ?? LANGUAGE_REGISTRY.find(entry => key(entry.nameIt) === key(name))?.name ?? name;

export function customDamageId(name: string) {
    const value = key(name);
    if (value === 'physical' || value === 'fisico') return 'physical';
    if (value === 'all' || value === 'tutto') return 'all';
    return DAMAGE_TYPES.find(d => d.slug === value || d.it === value || d.en === value)?.slug;
}

const traitNames = new Map(Object.entries(FORMER_TRAIT_IT));
for (const name of ['range', 'range-increment', 'range increment', 'incremento di gittata', 'gittata']) {
    traitNames.set(name, name === 'range' || name === 'gittata' ? 'range' : 'range-increment');
}
for (const [slug, label] of Object.entries(TRAIT_IT)) {
    traitNames.set(key(label), slug);
}
for (const slug of Object.keys(TRAIT_IT)) {
    traitNames.set(slug, slug);
    traitNames.set(slug.replace(/-/g, ' '), slug);
}

/** Preserve parameters such as deadly-d8 and thrown-20. */
export function customTraitId(name: string): string | undefined {
    const value = key(name);
    const direct = traitNames.get(value);
    if (direct) return direct;
    const match = /^(.+)[ -](\d*d\d+|\d+|[bcpst])$/.exec(value);
    const base = match && traitNames.get(match[1]);
    if (!match || !base) return undefined;
    const param = match[2];
    if (['versatile', 'modular'].includes(base) && /^[bcpst]$/.test(param)) {
        return `${base}-${param === 'c' ? 'b' : param === 't' ? 's' : param}`;
    }
    if (['deadly', 'fatal', 'fatal-aim', 'jousting', 'two-hand'].includes(base) && /^\d*d(?:4|6|8|10|12)$/.test(param)) return `${base}-${param}`;
    if (['thrown', 'volley', 'scatter', 'range', 'range-increment', 'reach', 'capacity', 'reload'].includes(base) && /^\d+$/.test(param)) return `${base}-${param}`;
    return undefined;
}

/** Only normalize recognized names. The original spelling is also the display label for homebrew traits. */
export const customTrait = (name: string) => customTraitId(name) ?? name.trim();

/** Custom-only views omit the source id. Mixed lists keep the usual formatting for official entries. */
export function customTraitLabel(name: string, language: string, t: (key: string) => string, sourceId?: string) {
    if (sourceId && !sourceId.startsWith(CUSTOM_ID_PREFIX)) return localizeTrait(name, language, t);
    const id = customTraitId(name);
    return id ? localizeTrait(id, language, t) : name;
}
