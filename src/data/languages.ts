/**
 * Pathfinder 2e language registry: every language of the game with its rarity and an (unofficial) Italian name.
 *
 * Source of the list: the FoundryVTT pf2e system (`LANGUAGES_BY_RARITY`, also used by the ancestry / heritage / bestiary
 * data bundled in `src/data/pf2e`) plus `tripkee` (Tripkee ancestry, missing from that list). The Player Core
 * "common" and "uncommon" tables are the first entries of their group; the rest of the uncommon group are the
 * regional languages (Lost Omens, Tian Xia, Mwangi Expanse, ...). Rare languages are listed too: the GM decides
 * whether a character may pick them.
 *
 * Languages are stored on the character by their English display name ("Iruxi", "Ancient Osiriani"), which is
 * what `canonicalLanguageName` returns for any slug/name spelling. Pure data: no imports (usable from any module).
 */

export type LanguageRarity = 'common' | 'uncommon' | 'rare' | 'secret';

export interface LanguageInfo {
    /** Foundry slug, e.g. `ancient-osiriani` */
    slug: string;
    /** English display name, also the value stored on `Character.languages` / `chosenLanguages` */
    name: string;
    /** Unofficial Italian name (no official Italian Remaster translation exists) */
    nameIt: string;
    rarity: LanguageRarity;
}

// [slug, nameIt]; the English name is derived from the slug unless overridden below
const COMMON: Array<[string, string]> = [
    ['common', 'Comune'], ['draconic', 'Draconico'], ['dwarven', 'Nanico'], ['elven', 'Elfico'], ['fey', 'Fatato'],
    ['gnomish', 'Gnomesco'], ['goblin', 'Goblin'], ['halfling', 'Halfling'], ['jotun', 'Jotun'], ['orcish', 'Orchesco'],
    ['sakvroth', 'Sakvroth'],
];

const UNCOMMON: Array<[string, string]> = [
    // Player Core uncommon languages
    ['aklo', 'Aklo'], ['chthonian', 'Ctonio'], ['diabolic', 'Diabolico'], ['empyrean', 'Empireo'], ['kholo', 'Kholo'],
    ['necril', 'Necril'], ['petran', 'Petran'], ['pyric', 'Pirico'], ['shadowtongue', "Lingua d'Ombra"],
    ['sussuran', 'Sussurrante'], ['thalassic', 'Talassico'],
    // Regional and other uncommon languages
    ['adlet', 'Adlet'], ['alghollthu', 'Alghollthu'], ['amurrun', 'Amurrun'], ['arboreal', 'Arboreo'],
    ['boggard', 'Boggard'], ['calda', 'Calda'], ['caligni', 'Caligni'], ['cyclops', 'Ciclopico'],
    ['daemonic', 'Daimonico'], ['ekujae', 'Ekujae'], ['grippli', 'Grippli'], ['hallit', 'Hallit'],
    ['iruxi', 'Iruxi'], ['kelish', 'Kelish'], ['kibwani', 'Kibwani'], ['kitsune', 'Kitsune'], ['lirgeni', 'Lirgeni'],
    ['muan', 'Muan'], ['mwangi', 'Mwangi'], ['mzunu', 'Mzunu'], ['nagaji', 'Nagaji'], ['ocotan', 'Ocotan'],
    ['osiriani', 'Osiriano'], ['protean', 'Proteano'], ['requian', 'Requian'], ['shoanti', 'Shoanti'],
    ['skald', 'Skald'], ['sphinx', 'Sfingeo'], ['tang', 'Tang'], ['tengu', 'Tengu'], ['tien', 'Tien'],
    ['tripkee', 'Tripkee'], ['utopian', 'Utopico'], ['vanara', 'Vanara'], ['varisian', 'Varisiano'],
    ['vudrani', 'Vudrani'], ['xanmba', 'Xanmba'], ['wayang', 'Wayang'], ['ysoki', 'Ysoki'],
];

const RARE: Array<[string, string]> = [
    ['akitonian', 'Akitoniano'], ['anadi', 'Anadi'], ['ancient-osiriani', 'Osiriano Antico'], ['androffan', 'Androffan'],
    ['anugobu', 'Anugobu'], ['arcadian', 'Arcadiano'], ['azlanti', 'Azlanti'], ['destrachan', 'Destrachan'],
    ['drooni', 'Drooni'], ['dziriak', 'Dziriak'], ['elder-thing', 'Cosa Antica'], ['erutaki', 'Erutaki'],
    ['formian', 'Formian'], ['garundi', 'Garundi'], ['girtablilu', 'Girtablilu'], ['goloma', 'Goloma'],
    ['grioth', 'Grioth'], ['hwan', 'Hwan'], ['iblydan', 'Iblydan'], ['ikeshti', 'Ikeshti'], ['immolis', 'Immolis'],
    ['jistkan', 'Jistkan'], ['jyoti', 'Jyoti'], ['kaava', 'Kaava'], ['kashrishi', 'Kashrishi'], ['kovintal', 'Kovintal'],
    ['lashunta', 'Lashunta'], ['mahwek', 'Mahwek'], ['migo', 'Migo'], ['minaten', 'Minaten'], ['minkaian', 'Minkaiano'],
    ['munavri', 'Munavri'], ['okaiyan', 'Okaiyan'], ['orvian', 'Orviano'], ['rasu', 'Rasu'], ['ratajin', 'Ratajin'],
    ['razatlani', 'Razatlani'], ['russian', 'Russo'], ['samsaran', 'Samsarano'], ['sasquatch', 'Sasquatch'],
    ['senzar', 'Senzar'], ['shae', 'Shae'], ['shisk', 'Shisk'], ['shobhad', 'Shobhad'], ['shoony', 'Shoony'],
    ['shory', 'Shory'], ['strix', 'Strix'], ['surki', 'Surki'], ['talican', 'Talican'], ['tanuki', 'Tanuki'],
    ['tekritanin', 'Tekritanin'], ['thassilonian', 'Thassiloniano'], ['varki', 'Varki'], ['vishkanyan', 'Vishkanyan'],
    ['wyrwood', 'Wyrwood'], ['yaksha', 'Yaksha'], ['yithian', 'Yithiano'],
];

const SECRET: Array<[string, string]> = [['wildsong', 'Selvocanto']];

/** English display name from a slug: "ancient-osiriani" -> "Ancient Osiriani". */
function nameFromSlug(slug: string): string {
    return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function build(rows: Array<[string, string]>, rarity: LanguageRarity): LanguageInfo[] {
    return rows.map(([slug, nameIt]) => ({ slug, name: nameFromSlug(slug), nameIt, rarity }));
}

/** Every language, grouped common -> uncommon -> rare -> secret (Player Core order first inside each group). */
export const LANGUAGE_REGISTRY: LanguageInfo[] = [
    ...build(COMMON, 'common'),
    ...build(UNCOMMON, 'uncommon'),
    ...build(RARE, 'rare'),
    ...build(SECRET, 'secret'),
];

const BY_SLUG = new Map(LANGUAGE_REGISTRY.map(l => [l.slug, l]));

/** Lower-case slug for any spelling: "Ancient Osiriani", "ancient_osiriani" and "ancient-osiriani" are the same. */
export function languageSlug(nameOrSlug: string): string {
    return nameOrSlug.trim().toLowerCase().replace(/[\s_]+/g, '-');
}

export function getLanguageInfo(nameOrSlug: string): LanguageInfo | undefined {
    return BY_SLUG.get(languageSlug(nameOrSlug));
}

/** Stored form of a language: its English display name when known, otherwise the input with a capital letter. */
export function canonicalLanguageName(nameOrSlug: string): string {
    const t = nameOrSlug.trim();
    return getLanguageInfo(t)?.name ?? (t.charAt(0).toUpperCase() + t.slice(1));
}

export function languageNamesByRarity(rarity: LanguageRarity): string[] {
    return LANGUAGE_REGISTRY.filter(l => l.rarity === rarity).map(l => l.name);
}

/** Italian names keyed by the stored English name (unknown languages fall back to the name itself in the UI). */
export const LANGUAGE_NAMES_BY_ENGLISH_IT: Record<string, string> = Object.fromEntries(LANGUAGE_REGISTRY.map(l => [l.name, l.nameIt]));

const RARITY_SUFFIX: Record<'en' | 'it', Partial<Record<LanguageRarity, string>>> = {
    en: { rare: 'rare', secret: 'secret' },
    it: { rare: 'rara', secret: 'segreta' },
};

/** Display name for a stored language, optionally tagged with its rarity when it is rare/secret. */
export function languageLabel(name: string, lang: string, withRarity = false): string {
    const info = getLanguageInfo(name);
    const base = lang === 'it' ? (info?.nameIt ?? name) : (info?.name ?? name);
    const suffix = withRarity && info ? RARITY_SUFFIX[lang === 'it' ? 'it' : 'en'][info.rarity] : undefined;
    return suffix ? `${base} (${suffix})` : base;
}

/** Slugs of every spoken language that can be learned (everything but the secret druid tongue). */
export const SPOKEN_LANGUAGE_SLUGS: string[] = LANGUAGE_REGISTRY.filter(l => l.rarity !== 'secret').map(l => l.slug);

/**
 * Names under which an external tool (Pathbuilder 2e export, older books, Italian UI) can spell a language,
 * mapped to the registry slug. Pre-Remaster / in-world names follow the Player Core renames
 * (Abyssal->Chthonian, Infernal->Diabolic, Celestial->Empyrean, Sylvan->Fey, Terran->Petran, Aquan->Thalassic,
 * Auran->Sussuran, Ignan->Pyric, Undercommon->Shadowtongue, Gnoll->Kholo, Giant->Jotun); `Taldane` is the in-world
 * name of Common; `demoniaco` was the Italian name of Daemonic until 2026-12-23. Keys are lower-case with single spaces.
 */
export const LANGUAGE_ALIASES: Record<string, string> = {
    demoniaco: 'daemonic',
    taldane: 'common', abyssal: 'chthonian', infernal: 'diabolic', celestial: 'empyrean', sylvan: 'fey', terran: 'petran',
    aquan: 'thalassic', auran: 'sussuran', ignan: 'pyric', undercommon: 'shadowtongue', gnoll: 'kholo', giant: 'jotun',
    orc: 'orcish', gnome: 'gnomish', elf: 'elven', dwarf: 'dwarven', 'common (taldane)': 'common',
};

const BY_NAME_IT = new Map(LANGUAGE_REGISTRY.map(l => [l.nameIt.toLowerCase(), l]));

/**
 * Registry entry for a language name coming from outside the app: the English name or slug, a known alias
 * (e.g. Pathbuilder's `Taldane` for Common) or the unofficial Italian name. undefined when it matches nothing.
 */
export function resolveExternalLanguage(name: string): LanguageInfo | undefined {
    const key = name.trim().toLowerCase().replace(/[\s_]+/g, ' ');
    if (!key) return undefined;
    return getLanguageInfo(key) ?? getLanguageInfo(LANGUAGE_ALIASES[key] ?? '') ?? BY_NAME_IT.get(key);
}
