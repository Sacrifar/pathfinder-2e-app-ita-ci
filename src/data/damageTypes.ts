/**
 * Unica tabella dei tipi di danno (slug Foundry). Etichette it/en in minuscolo (come nel testo corrente),
 * icona da `src/icons/damageTypes.ts`, gruppo. Le utility di testo (spellText, monsterTextIt, weaponOptionalModifiers,
 * customSpellDescription) e gli elenchi degli editor custom leggono da qui; le chiavi i18n `gm.damageType.*` e `damage.*`
 * devono coincidere (test damageTypes.test.ts). Glossario: cold «freddo», spirit «spirituale».
 */
import type { IconName } from '../icons/names';
import { DAMAGE_TYPE_ICON } from '../icons/damageTypes';

export type DamageGroup = 'physical' | 'energy' | 'other';

export interface DamageTypeInfo {
  slug: string;
  it: string;
  en: string;
  group: DamageGroup;
  icon?: IconName;
}

const row = (slug: string, it: string, en: string, group: DamageGroup): DamageTypeInfo => ({ slug, it, en, group, icon: DAMAGE_TYPE_ICON[slug] });

export const DAMAGE_TYPES: readonly DamageTypeInfo[] = [
  row('bludgeoning', 'contundente', 'bludgeoning', 'physical'),
  row('piercing', 'perforante', 'piercing', 'physical'),
  row('slashing', 'tagliente', 'slashing', 'physical'),
  row('bleed', 'sanguinamento', 'bleed', 'physical'),
  row('fire', 'fuoco', 'fire', 'energy'),
  row('cold', 'freddo', 'cold', 'energy'),
  row('electricity', 'elettricità', 'electricity', 'energy'),
  row('acid', 'acido', 'acid', 'energy'),
  row('sonic', 'sonoro', 'sonic', 'energy'),
  row('force', 'forza', 'force', 'energy'),
  row('vitality', 'vitalità', 'vitality', 'energy'),
  row('void', 'vuoto', 'void', 'energy'),
  row('spirit', 'spirituale', 'spirit', 'other'),
  row('mental', 'mentale', 'mental', 'other'),
  row('poison', 'veleno', 'poison', 'other'),
  row('untyped', 'senza tipo', 'untyped', 'other'),
  row('precision', 'precisione', 'precision', 'other'),
];

export const DAMAGE_TYPE_SLUGS: readonly string[] = DAMAGE_TYPES.map(d => d.slug);
/** Slug della tabella meno quelli indicati (es. un'arma non ha bleed/untyped/precision come tipo base). */
export function damageTypeSlugsExcept(...excluded: string[]): string[] {
  return DAMAGE_TYPE_SLUGS.filter(s => !excluded.includes(s));
}

/** Tipi che un'arma può avere come tipo di danno base (niente sanguinamento, senza tipo, precisione: sono modi, non tipi dell'arma). */
export const WEAPON_BASE_DAMAGE_SLUGS: readonly string[] = damageTypeSlugsExcept('bleed', 'untyped', 'precision');
/** Tipi del danno di un incantesimo (la precisione è un bonus al danno, non il tipo di un incantesimo). */
export const SPELL_DAMAGE_SLUGS: readonly string[] = damageTypeSlugsExcept('precision');

const BY_SLUG: Record<string, DamageTypeInfo> = Object.fromEntries(DAMAGE_TYPES.map(d => [d.slug, d]));

export function getDamageType(slug: string): DamageTypeInfo | undefined {
  return BY_SLUG[slug.toLowerCase()];
}

/** Parola italiana del tipo (minuscola), `undefined` se lo slug non è un tipo di danno. */
export function damageTypeIt(slug: string): string | undefined {
  return getDamageType(slug)?.it;
}

/** Mappa slug → parola italiana (per le utility che indicizzano per parola). */
export const DAMAGE_TYPE_IT_MAP: Readonly<Record<string, string>> = Object.fromEntries(DAMAGE_TYPES.map(d => [d.slug, d.it]));

/** Words that name a type besides the table's own: the parser's adjectives, and the slug itself when it had no translation. */
const PERSISTENT_WORD_SLUG: Readonly<Record<string, string>> = {
  ...Object.fromEntries(DAMAGE_TYPES.flatMap(d => [[d.slug, d.slug], [d.it, d.slug]])),
  sonico: 'sonic', vitale: 'vitality',
};

/**
 * Danno persistente in italiano, nella forma discorsiva del glossario. Gli aggettivi (contundente, perforante, tagliente, mentale,
 * spirituale, sonoro) precedono «persistente»: «2d6 danni spirituali persistenti», «1 danno mentale persistente». Gli altri seguono con «da»:
 * «1d6 danni persistenti da fuoco», «1 danno persistente da sanguinamento». Senza tipo: «danni persistenti senza tipo».
 * Unica forma per i testi del parser (`italianPersistentDamage`), i danni dei Colpi dei mostri (`monsterDamageTextIt`) e le note dei Colpi.
 * `types`: parole italiane del tipo o slug (vuoto = «danni persistenti»; più di uno: «da acido, fuoco»).
 */
export function persistentDamageIt(dice: string, types: readonly string[]): string {
  const one = dice.trim() === '1';
  const noun = one ? 'danno' : 'danni';
  const persistent = one ? 'persistente' : 'persistenti';
  const slugs = types.map(type => PERSISTENT_WORD_SLUG[type.toLowerCase()]);
  const words = types.map((type, i) => (slugs[i] ? DAMAGE_TYPE_IT_MAP[slugs[i]] : type));
  const only = types.length === 1 ? slugs[0] : undefined;
  const adjective = only ? DAMAGE_ADJECTIVE_IT[only] : undefined;
  if (adjective) return `${dice} ${noun} ${adjective[one ? 0 : 1]} ${persistent}`;
  if (only === 'untyped') return `${dice} ${noun} ${persistent} senza tipo`;
  return `${dice} ${noun} ${persistent}${words.length ? ` da ${words.join(', ')}` : ''}`;
}

const DAMAGE_ADJECTIVE_IT: Readonly<Record<string, readonly [string, string]>> = {
  bludgeoning: ['contundente', 'contundenti'], piercing: ['perforante', 'perforanti'], slashing: ['tagliente', 'taglienti'],
  mental: ['mentale', 'mentali'], spirit: ['spirituale', 'spirituali'], sonic: ['sonoro', 'sonori'],
};

/**
 * Danno non persistente in italiano, forma del glossario e dei testi: aggettivo plurale per contundente, perforante, tagliente, mentale,
 * spirituale e sonoro («1d8 danni contundenti», «2d6 danni mentali», «danni sonori»); «da <tipo>» per fuoco, freddo, acido, elettricità, forza,
 * veleno, vitalità, vuoto e sanguinamento («6d6 danni da fuoco»); «danni senza tipo». Con 1 il singolare («1 danno da fuoco», «1 danno contundente»).
 * `slug` è lo slug del tipo; uno slug sconosciuto o vuoto lascia i soli dadi più «danni».
 */
export function damageIt(dice: string, slug: string): string {
  const one = dice.trim() === '1';
  const noun = one ? 'danno' : 'danni';
  const adjective = DAMAGE_ADJECTIVE_IT[slug];
  if (adjective) return `${dice} ${noun} ${adjective[one ? 0 : 1]}`;
  if (slug === 'untyped') return `${dice} ${noun} senza tipo`;
  const word = DAMAGE_TYPE_IT_MAP[slug];
  return word ? `${dice} ${noun} da ${word}` : `${dice} ${noun}`;
}

/** Tipi che possono essere danno persistente (regole: nessun danno fisico perforante/contundente/tagliente). */
export const PERSISTENT_DAMAGE_SLUGS: readonly string[] = ['acid', 'bleed', 'cold', 'electricity', 'fire', 'force', 'mental', 'poison', 'sonic', 'vitality', 'void', 'spirit', 'untyped'];

/** Words outside the table that a weapon's extra or custom damage can name (typed by hand, or saved by older versions of the extra damage select): slug → Italian word */
export const OTHER_DAMAGE_TYPE_IT: Readonly<Record<string, string>> = {
  positive: 'positivo', negative: 'negativo', good: 'buono', evil: 'malvagio', physical: 'fisico', holy: 'sacro', unholy: 'sacrilego', nonlethal: 'non letale',
};

type TypedWord = [word: string, slug: string];

/** Every word a player may type for a damage type, with the slug it names: table words and parser adjectives, the plurals, the types outside the table */
export const TYPED_DAMAGE_WORDS: ReadonlyArray<TypedWord> = [
  ...Object.entries(PERSISTENT_WORD_SLUG),
  ...Object.entries(DAMAGE_ADJECTIVE_IT).flatMap(([slug, forms]) => forms.map((form): TypedWord => [form, slug])),
  ['sonici', 'sonic'], ['vitali', 'vitality'],
  ...Object.entries(OTHER_DAMAGE_TYPE_IT).flatMap(([slug, word]): TypedWord[] => [[slug, slug], [word, slug]]),
];
const SLUG_BY_TYPED_WORD = new Map<string, string>(TYPED_DAMAGE_WORDS);

/** The canonical slug a typed word names, in either language and whatever the case; undefined for any other text */
export function damageTypeSlugOfWord(word: string): string | undefined {
  return SLUG_BY_TYPED_WORD.get(word.trim().toLowerCase());
}

/**
 * The damage type of a Strike with the weapon's «Custom damage type» (free text, in older saves stored as typed, e.g. «tagliente»):
 * the canonical slug when the text names a type, any other text as stored, `fallback` when there is none. Every reader of that field goes through here.
 */
export function strikeDamageType(custom: string | undefined, fallback: string): string {
  if (!custom?.trim()) return fallback;
  return damageTypeSlugOfWord(custom) ?? custom;
}

/**
 * The damage type of a weapon's Strike: its own, changed by the weapon's «Custom damage type»; a type an active effect sets (`damageTypeFromEffect`:
 * One with the Spirits with its switch on) wins over the custom one, since the player chose it for the Strikes dealt now.
 */
export function weaponStrikeDamageType(weapon: { damageType: string; damageTypeFromEffect?: boolean }, custom: string | undefined): string {
  return strikeDamageType(weapon.damageTypeFromEffect ? undefined : custom, weapon.damageType);
}
