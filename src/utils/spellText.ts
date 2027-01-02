import { skills as skillDefs } from '../data/skills';
import { getWeapons, getFeats } from '../data/pf2e-loader';
import { feetToMeters, formatDistance, metersToFeet, parseMetersInput } from './formatDistance';
import { hasFixedPrerequisitePhrase, localizePrerequisitePhrase, subclassPhrase } from './prerequisitePhrasesIt';
import { DAMAGE_TYPE_IT_MAP, OTHER_DAMAGE_TYPE_IT } from '../data/damageTypes';
import { classFeatureNamesIt } from '../data/classFeatureNamesIt';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { getContentNameIt, heritageTranslations, ancestryTranslations, loreSubtypeTranslations } from '../data/translations';

/**
 * Pure helpers that localize the structured spell/feat strings produced by pf2e-loader
 * (range "120 feet", area "20-foot burst", save "basic reflex", damage "6d6 fire",
 * prerequisites "Charisma +3"). English input is returned unchanged.
 * Distances are converted to metres in Italian (5 ft = 1,5 m; see formatDistance.ts), user decision 2026-11-15.
 */

// I tipi di danno vengono da data/damageTypes.ts (tabella e tipi fuori tabella); qui restano solo le altre parole del testo di danno
const DAMAGE_IT: Record<string, string> = {
    ...DAMAGE_TYPE_IT_MAP,
    ...OTHER_DAMAGE_TYPE_IT,
    persistent: 'persistente', splash: 'spargimento', healing: 'guarigione', chaotic: 'caotico', lawful: 'legale',
};

const SAVE_IT: Record<string, string> = { reflex: 'Riflessi', fortitude: 'Tempra', will: 'Volontà' };

const AREA_IT: Record<string, string> = {
    burst: 'esplosione', cone: 'cono', line: 'linea', emanation: 'emanazione', cube: 'cubo',
    cylinder: 'cilindro', wall: 'muro', square: 'quadrato', sphere: 'sfera', circle: 'cerchio',
};

const RANGE_WORDS_IT: Record<string, string> = { touch: 'contatto', self: 'personale', unlimited: 'illimitata', planetary: 'planetaria' };

const ABILITY_IT: Record<string, string> = {
    Strength: 'Forza', Dexterity: 'Destrezza', Constitution: 'Costituzione',
    Intelligence: 'Intelligenza', Wisdom: 'Saggezza', Charisma: 'Carisma',
    // Abbreviations used by some Dedications ("Wis +2 or ability to cast divine spells")
    Str: 'Forza', Dex: 'Destrezza', Con: 'Costituzione', Int: 'Intelligenza', Wis: 'Saggezza', Cha: 'Carisma',
};

const PROFICIENCY_IT: Record<string, string> = {
    trained: 'addestrato', expert: 'esperto', master: 'maestro', legendary: 'leggendario',
};

const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function localizeSpellRange(range: string | null | undefined, language: string): string {
    if (!range) return '';
    if (language !== 'it') return range;
    const word = RANGE_WORDS_IT[range.trim().toLowerCase()];
    if (word) return word;
    // Some spells (Lament) store their shape in range instead of area.
    const shape = /\s([a-z]+)$/i.exec(range.trim())?.[1].toLowerCase();
    if (shape && AREA_IT[shape]) return localizeSpellArea(range, language);
    if (range.trim().toLowerCase() === 'varies') return 'variabile';
    return localizeDistanceUnits(range)
        .replace(/\bsee text\b/gi, 'vedi testo')
        .replace(/\binterplanar\b/gi, 'interplanare')
        .replace(/\bburst only\b/gi, 'solo esplosione')
        .replace(/\bhalf your Speed\b/gi, 'metà della tua Velocità')
        .replace(/\byour Speed\b/gi, 'la tua Velocità')
        .replace(/\bcentered on you\b/gi, 'centrato su di te')
        .replace(/\btouch\b/gi, 'contatto')
        .replace(/\bor\b/g, 'o');
}

/**
 * Miglia in unità metriche con 1 miglio = 1,5 km (glossario, come 5 ft = 1,5 m): "15" -> "22,5 km",
 * "1,000" -> "1.500 km", 0,5 -> "750 m". Virgola decimale e punto delle migliaia all'italiana.
 */
export function milesToMetricIt(miles: number): string {
    const km = miles * 1.5;
    if (km < 1) return `${Math.round(km * 1000)} m`;
    const [int, dec] = (Math.round(km * 100) / 100).toString().split('.');
    const intIt = int.length > 3 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : int;
    return `${dec ? `${intIt},${dec}` : intIt} km`;
}

/** Una misura in miglia o piedi in metrico: «8», «mile» -> «12 km»; «10», «foot» -> «3 m» */
function measureIt(n: string, unit: string): string {
    const value = Number(n.replace(/,/g, ''));
    return /^mile/i.test(unit) ? milesToMetricIt(value) : formatDistance(value, 'it');
}

const MEASURE = String.raw`(\d[\d,]*(?:\.\d+)?)[- ](miles?|foot|feet)`;

/**
 * "15 miles" -> "22,5 km", "1 mile" -> "1,5 km", "half a mile" -> "750 m", "120 feet" -> "36 m";
 * gittate dei rituali: "1-mile radius circle" -> "cerchio di 1,5 km di raggio",
 * "10-foot radius, 60-foot tall cylinder" -> "cilindro di 3 m di raggio e 18 m di altezza".
 */
function localizeDistanceUnits(text: string): string {
    return text
        .replace(new RegExp(`${MEASURE}[- ]radius circle`, 'gi'), (_m, n: string, u: string) => `cerchio di ${measureIt(n, u)} di raggio`)
        .replace(new RegExp(`${MEASURE} radius, ${MEASURE} tall cylinder`, 'gi'),
            (_m, r: string, ru: string, h: string, hu: string) => `cilindro di ${measureIt(r, ru)} di raggio e ${measureIt(h, hu)} di altezza`)
        .replace(/\bhalf a mile\b/gi, () => milesToMetricIt(0.5))
        .replace(/(\d[\d,]*(?:\.\d+)?)[- ]?miles?\b/gi, (_m, n: string) => milesToMetricIt(Number(n.replace(/,/g, ''))))
        .replace(/(\d[\d,]*)[-\s]*(?:feet|foot|ft\.?)/gi, (_m, n: string) => formatDistance(Number(n.replace(/,/g, '')), 'it'));
}

export function localizeSpellArea(area: string | null | undefined, language: string): string {
    if (!area) return '';
    if (language !== 'it') return area;
    if (area.trim().toLowerCase() === 'varies') return 'variabile';
    const m = /^(\d+)[- ](?:foot|feet|ft\.?)\s+([a-z]+)$/i.exec(area.trim());
    if (m) return `${AREA_IT[m[2].toLowerCase()] ?? m[2]} di ${formatDistance(Number(m[1]), 'it')}`;
    const mm = /^(\d+)-mile[- ]([a-z]+)$/i.exec(area.trim());
    if (mm) return `${AREA_IT[mm[2].toLowerCase()] ?? mm[2]} di ${milesToMetricIt(Number(mm[1]))}`;
    return localizeDistanceUnits(area);
}

// Campi dell'editor degli incantesimi scritti in italiano: righe, aree a spunta e plasmaggi leggono la forma inglese in piedi
const METERS_PATTERN = String.raw`(\d+(?:[.,]\d+)?)\s*(?:m|metri|metro)`;

/** Piedi di una misura in metri, solo se tornano gli stessi metri (multipli di 1,5 m): nessun arrotondamento silenzioso */
function exactFeet(meters: string): number | undefined {
    const value = parseMetersInput(meters);
    if (value === undefined) return undefined;
    const feet = metersToFeet(value);
    return feetToMeters(feet) === value ? feet : undefined;
}

/** «9 m» -> «30 feet»; ogni altro testo resta com'è */
export function spellRangeFromItalian(range: string): string {
    const m = new RegExp(`^${METERS_PATTERN}$`, 'i').exec(range.trim());
    const feet = m ? exactFeet(m[1]) : undefined;
    return feet === undefined ? range : `${feet} feet`;
}

/** «esplosione di 6 m» -> «20-foot burst» (le forme di AREA_IT); ogni altro testo resta com'è */
export function spellAreaFromItalian(area: string): string {
    const m = new RegExp(`^([a-z]+) di ${METERS_PATTERN}$`, 'i').exec(area.trim());
    if (!m) return area;
    const shape = Object.keys(AREA_IT).find(key => AREA_IT[key] === m[1].toLowerCase());
    const feet = exactFeet(m[2]);
    return shape && feet !== undefined ? `${feet}-foot ${shape}` : area;
}

export function localizeSpellSave(save: string | null | undefined, language: string): string {
    if (!save) return '';
    if (language !== 'it') return save;
    const m = /^(basic\s+)?([a-z]+)$/i.exec(save.trim());
    if (!m) return save;
    const name = SAVE_IT[m[2].toLowerCase()] ?? cap1(m[2]);
    return m[1] ? `${name} (base)` : name;
}

/** "6d6 fire + 1d4 persistent bleed" -> "6d6 fuoco + 1d4 sanguinamento persistente" (in italiano «persistente» segue il tipo) */
export function localizeSpellDamage(damage: string | null | undefined, language: string): string {
    if (!damage) return '';
    if (language !== 'it') return damage;
    // «2 persistent fire» → «2 fuoco persistente»: in italiano l'aggettivo segue il tipo (come nei titoli degli impulsi)
    return damage.replace(/\b(persistent)\s+([A-Za-z]+)\b/gi, '$2 $1')
        .replace(/\bsplash\s+([A-Za-z]+)\b/gi, '$1 da splash')
        .replace(/[A-Za-z]+/g, w => (/^\d*d\d+$/i.test(w) ? w : (DAMAGE_IT[w.toLowerCase()] ?? w)));
}

/**
 * Initial damage partial "0" = damage equal to the spellcasting modifier (Foundry `applyMod`, e.g. Ancient Dust:
 * "0 void + 1 persistent void"). Replaces it with the modifier (never below 0) wherever the damage is shown or rolled;
 * persistent partials ("0 persistent void" would not match: the word after the 0 is not a damage type of the initial hit).
 */
export function applySpellcastingModifier(damage: string | null | undefined, modifier: number): string | null | undefined {
    if (!damage) return damage;
    return damage
        .replace(/(^|\+ )0(?=\s+(?!persistent\b))/g, (_, lead: string) => `${lead}${Math.max(0, modifier)}`)
        // Heightened initial partial: "1d6+0" placeholder (heightenDamageString) = dice + spellcasting modifier
        .replace(/(\d+d\d+)\+0(?=\s+(?!persistent\b)|$)/g, (_, dice: string) => (modifier === 0 ? dice : `${dice}${modifier > 0 ? '+' : ''}${modifier}`));
}

/** "Rank 3" / "Cantrip" badge */
export function localizeRankBadge(rank: number, language: string): string {
    if (language !== 'it') return rank === 0 ? 'Cantrip' : `Rank ${rank}`;
    return rank === 0 ? 'Trucchetto' : `Grado ${rank}`;
}

let featNamesByLower: Map<string, string> | null = null;

/** Italian name of a feat given in a prerequisite by its English name ("Vicious Swing"); undefined when unknown or untranslated. */
function featNameIt(name: string): string | undefined {
    if (!featNamesByLower) {
        featNamesByLower = new Map();
        for (const f of getFeats()) if (!featNamesByLower.has(f.name.toLowerCase())) featNamesByLower.set(f.name.toLowerCase(), f.name);
    }
    const english = featNamesByLower.get(name.trim().toLowerCase().replace(/^feat:\s*/, ''));
    if (!english) return undefined;
    const it = getContentNameIt('feat', english);
    return it && it !== english ? it : undefined;
}

/** Hellknight Orders (Hellknight / Signifer archetype feats): Italian names, same as classFeatureNamesIt */
const HELLKNIGHT_ORDER_IT: Record<string, string> = {
    chain: 'Ordine della Catena',
    gate: 'Ordine del Cancello',
    godclaw: "Ordine dell'Artiglio Divino",
    nail: 'Ordine del Chiodo',
    pike: 'Ordine della Picca',
    pyre: 'Ordine della Pira',
    rack: 'Ordine del Cavalletto',
    scourge: 'Ordine del Flagello',
    torrent: 'Ordine del Torrente',
};

/** "member of the X": Italian "della/dei ..." phrase, names consistent with the Dedication feats and translations.ts */
const MEMBER_ORG_IT: Record<string, string> = {
    'the ulfen guard': 'della Guardia Ulfen',
    'the zephyr guard': 'della Guardia dello Zefiro',
    'the pathfinder society': 'della Società dei Pathfinder',
    'the knights of lastwall': 'dei Cavalieri di Lastwall',
    'the lion blades': 'delle Lame del Leone',
    'the bellflower network': 'della Rete Campanula',
    'the bright lions': 'dei Leoni Splendenti',
    'the grey gardeners': 'dei Giardinieri Grigi',
    'the magaambya': 'del Magaambya',
    'the pure legion': 'della Legione Pura',
    'the wylderhearts': 'dei Cuori Selvaggi',
    'the firebrands': 'dei Tizzoni',
    'a house of perfection': 'di una Casa della Perfezione',
};

/** Rank suffixes ("of attendant rank") and Pathfinder Society schools ("affiliated with the School of Scrolls") */
const ORG_RANK_IT: Record<string, string> = { attendant: 'assistente', conversant: 'conversante', knight: 'cavaliere' };
const PATHFINDER_SCHOOL_IT: Record<string, string> = {
    'school of scrolls': 'Scuola delle Pergamene',
    'school of spells': 'Scuola degli Incantesimi',
    'school of swords': 'Scuola delle Spade',
};

/** Fixed-text prerequisites (lowercase key, no final period) -> Italian (unofficial) */
const FIXED_PREREQUISITES_IT: Record<string, string> = {
    'not a worshipper of walkena': 'non adori Walkena',
    'not already a member of this class': 'non appartieni già a questa classe',
    "you're from kyonin": 'provieni da Kyonin',
    'you’re from kyonin': 'provieni da Kyonin',
    'powerful fist or expert in unarmed attacks': "Pugno Possente o esperto negli attacchi senz'armi",
    'ability to cast focus spells': 'capacità di lanciare incantesimi di focalizzazione',
    'focus pool': 'riserva di focalizzazione',
    'a familiar': 'un famiglio',
    'an animal companion': 'un compagno animale',
    'low-light vision': 'visione crepuscolare',
    'you have a spellcasting class feature': 'Hai un privilegio di classe da incantatore.',
    'any good alignment': 'qualsiasi allineamento buono',
    'any non-evil alignment': 'qualsiasi allineamento non malvagio',
    // Pre-Remaster name of Summon Undead (remasterAliases): the sheet shows the new one
    'able to cast animate dead with a spell slot': 'capacità di lanciare Evoca Non Morto con uno slot incantesimo',
    'good alignment': 'allineamento buono',
    'evil alignment': 'allineamento malvagio',
    'you have a familiar': 'Hai un famiglio.',
    'trained in at least one skill': "addestrato in almeno un'abilità",
    'trained in at least one skill to decipher writing': "addestrato in almeno un'abilità per Decifrare Scritti",
    'trained in nature, charisma +1': 'addestrato in Natura, Carisma +1',
    'trained in diplomacy as well as either arcana, nature occultism, or religion': 'addestrato in Diplomazia e in Arcano, Natura, Occultismo o Religione',
    'trained in arcana, nature, occultism, or religion': 'addestrato in Arcano, Natura, Occultismo o Religione',
    'trained in deception and at least one firearm': "addestrato in Inganno e in almeno un'arma da fuoco",
    'at least one firearm': "addestrato in almeno un'arma da fuoco",
    'trained in at least one type of one-handed firearm': 'addestrato in almeno un tipo di arma da fuoco a una mano',
    'trained in at least one type of weapon in the bow or firearm groups': 'addestrato in almeno un tipo di arma dei gruppi archi o armi da fuoco',
    'expert in at least one weapon from the bow or crossbow weapon group': "esperto in almeno un'arma del gruppo archi o balestre",
    'expert with at least one type of firearm': 'esperto in almeno un tipo di arma da fuoco',
    'at least one spell with the air, cold, earth, fire, plant, or water trait': 'almeno un incantesimo con il tratto aria, freddo, terra, fuoco, vegetale o acqua',
    // Feybound (8.7.0)
    'trained in either nature or fey lore': `addestrato in Natura o in Sapienza (${loreSubtypeTranslations.Fey})`,
    'trained in legal lore or religion': `addestrato in Sapienza (${loreSubtypeTranslations.Legal}) o in Religione`,
    'expert in one of nature, stealth, or survival': 'esperto in una tra Natura, Furtività o Sopravvivenza',
    "can't be an aberration, undead, or unholy": "non puoi essere un'aberrazione, un non morto o sacrilego",
    'can’t be an aberration, undead, or unholy': "non puoi essere un'aberrazione, un non morto o sacrilego",
    'trained in light or medium armor': 'addestrato nelle armature leggere o medie',
    'tiny size': 'taglia Minuscola',
    'ability to communicate with some type of animals (such as bats or arthropods)': 'capacità di comunicare con alcuni tipi di animali (come pipistrelli o artropodi)',
    'precise strike 6d6': 'Colpo Preciso 6d6',
};

/** Bard muses ("trickster muse"): same Italian names as classSpecializations */
const MUSE_IT: Record<string, string> = {
    enigma: 'Enigmatica', maestro: 'Virtuosismo', polymath: 'Eclettismo', warrior: 'Combattente', zoophonia: 'Zoofonia', trickster: 'Truffatore',
};

let heritageNamesByLower: Map<string, string> | null = null;
let ancestryNamesByLower: Map<string, string> | null = null;

function heritageIndex(): Map<string, string> {
    if (!heritageNamesByLower) heritageNamesByLower = new Map(Object.entries(heritageTranslations).map(([en, v]) => [en.toLowerCase(), v.nameIt]));
    return heritageNamesByLower;
}

function ancestryIndex(): Map<string, string> {
    if (!ancestryNamesByLower) ancestryNamesByLower = new Map(Object.entries(ancestryTranslations).map(([en, v]) => [en.toLowerCase(), v.nameIt]));
    return ancestryNamesByLower;
}

/** "grimple" + lineage "gremlin" -> Italian name of the heritage "Grimple Gremlin"; a full name ("naiad nymph") works without lineage. */
function heritageNameIt(name: string, lineage?: string): string | undefined {
    const n = name.trim().toLowerCase();
    return heritageIndex().get(n) ?? (lineage ? heritageIndex().get(`${n} ${lineage}`) : undefined);
}

/** "X or Y <ancestry>" names with a shared lineage word ("grimple or haniver gremlin"): Italian heritage names, or undefined when any is unknown */
function heritageListIt(core: string): string[] | undefined {
    const parts = core.split(/\s*,\s*(?:or\s+)?|\s+or\s+/i).map(p => p.trim()).filter(Boolean);
    if (parts.length === 0) return undefined;
    const lastWord = parts[parts.length - 1].split(/\s+/).pop()!.toLowerCase();
    const lineage = ancestryIndex().has(lastWord) ? lastWord : undefined;
    const names = parts.map(p => heritageNameIt(p, lineage));
    return names.every(Boolean) ? (names as string[]) : undefined;
}

/**
 * "X or Y <lineage> heritage", "<lineage> heritage", "any heritage except X" (Feybound / ancestry feats), display only:
 * the English text is what the prerequisite validator parses, this just renders it in Italian.
 */
function localizeHeritagePrerequisite(t: string): string | undefined {
    const except = /^any heritage except (.+?)\.?$/i.exec(t);
    if (except) {
        const names = except[1].split(/\s*,\s*(?:or\s+)?|\s+or\s+/i).map(p => p.trim()).filter(Boolean).map(p => {
            const key = [...heritageIndex().keys()].filter(k => k.startsWith(`${p.toLowerCase()} `));
            return heritageNameIt(p) ?? (key.length === 1 ? heritageIndex().get(key[0])! : cap1(p));
        });
        return `qualsiasi lignaggio tranne ${names.join(' o ')}`;
    }
    const m = /^(.+?) heritage$/i.exec(t);
    if (m) {
        const alone = ancestryIndex().get(m[1].trim().toLowerCase());
        if (alone) return `lignaggio di ${alone}`;
        const names = heritageListIt(m[1]);
        return names ? `lignaggio ${names.join(' o ')}` : undefined;
    }
    // Fragment without the word "heritage" ("dryad or lampad" + "nymph heritage" as two list items): a list of lineage names of one ancestry
    if (/^[a-z'-]+(?:\s+or\s+[a-z'-]+)+$/i.test(t)) {
        const parts = t.split(/\s+or\s+/i);
        for (const lineage of ancestryIndex().keys()) {
            const names = parts.map(p => heritageNameIt(p, lineage));
            if (names.every(Boolean)) return names.join(' o ');
        }
    }
    return undefined;
}

/** Armor / weapon / defense proficiency subjects of "trained in medium armor and martial weapons" (preposition included) */
const PROFICIENCY_SUBJECT_IT: Record<string, string> = {
    'unarmored defense': 'nella difesa senza armatura',
    'light armor': 'nelle armature leggere',
    'medium armor': 'nelle armature medie',
    'heavy armor': 'nelle armature pesanti',
    'simple weapons': 'nelle armi semplici',
    'martial weapons': 'nelle armi marziali',
    'advanced weapons': 'nelle armi avanzate',
    'all martial weapons': 'in tutte le armi marziali',
    'unarmed attacks': "negli attacchi senz'armi",
    perception: 'in Percezione',
};

const SPELL_TRADITION_IT: Record<string, string> = { arcane: 'arcani', divine: 'divini', occult: 'occulti', primal: 'primevi' };
const SPELL_SCHOOL_IT: Record<string, string> = {
    abjuration: 'abiurazione', conjuration: 'evocazione', divination: 'divinazione', enchantment: 'ammaliamento',
    evocation: 'invocazione', illusion: 'illusione', necromancy: 'necromanzia', transmutation: 'trasmutazione',
};

/** "ability to cast spells from spell slots", "able to cast divine spells", "ability to cast summon undead" -> Italian, or undefined */
function localizeCastingPrerequisite(t: string): string | undefined {
    const m = /^(?:you(?:['’]re| are) )?(?:ability to cast|able to cast)\s+(.+?)\.?$/i.exec(t);
    if (!m) return undefined;
    const body = m[1].trim().toLowerCase();
    const base = 'capacità di lanciare';
    if (body === 'spells') return `${base} incantesimi`;
    if (/^spells (?:from|using) spell slots$/.test(body)) return `${base} incantesimi con slot incantesimo`;
    const ranked = /^(\d+)(?:st|nd|rd|th)-rank or higher spells from spell slots$/.exec(body);
    if (ranked) return `${base} incantesimi di grado ${ranked[1]} o superiore con slot incantesimo`;
    const tradition = /^(arcane|divine|occult|primal) spells$/.exec(body);
    if (tradition) return `${base} incantesimi ${SPELL_TRADITION_IT[tradition[1]]}`;
    const school = /^at least one (\w+) spell$/.exec(body);
    if (school && SPELL_SCHOOL_IT[school[1]]) return `${base} almeno un incantesimo di ${SPELL_SCHOOL_IT[school[1]]}`;
    // A named spell ("summon undead", "animate dead with a spell slot")
    const named = /^(.+?)( with a spell slot)?$/.exec(body);
    if (named) {
        const spellName = named[1].replace(/\b[a-z]/g, c => c.toUpperCase());
        const spellIt = getContentNameIt('spell', spellName);
        if (spellIt && spellIt !== spellName) return `${base} ${spellIt}${named[2] ? ' con uno slot incantesimo' : ''}`;
    }
    return undefined;
}

/** Localizes structured prerequisites ("Charisma +3", "trained in Acrobatics"); free text is left untouched. */
export function localizePrerequisite(text: string, language: string): string {
    if (language !== 'it') return text;
    if (text === '[Bard] enigma muse') return '[Bardo] ' + localizePrerequisite('enigma muse', language);
    const t = text.trim().replace(/\s+/g, ' ');
    // un testo con resa fissata a mano (frase fissa, tabella approvata) non passa dai nomi dei privilegi né dalla divisione in alternative (lotto N2)
    if (hasFixedPrerequisitePhrase(t)) {
        const fixed = localizePrerequisitePhrase(t);
        if (fixed) return fixed;
    }
    const ability = /^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|Str|Dex|Con|Int|Wis|Cha)(\s+[+-]?\d+)$/.exec(t);
    if (ability) return `${ABILITY_IT[ability[1]]}${ability[2]}`;
    // "Intelligence, Wisdom or Charisma +2" / "Strength, Dexterity, or Constitution +2" (Oxford comma included)
    const abilityList = /^((?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)(?:\s*(?:,\s*(?:or|and)?|or|and)\s*(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma))+)(\s+[+-]?\d+)$/.exec(t);
    if (abilityList) {
        const names = [...abilityList[1].matchAll(/Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma/g)].map(m => ABILITY_IT[m[0]]);
        const joiner = /\band\b/.test(abilityList[1]) ? 'e' : 'o';
        return `${names.slice(0, -1).join(', ')} ${joiner} ${names[names.length - 1]}${abilityList[2]}`;
    }
    // Narrative / special prerequisites seen in archetype Dedications (alignment wording is plain text, not a model field)
    const fixed = FIXED_PREREQUISITES_IT[t.toLowerCase().replace(/\.$/, '')];
    if (fixed) return fixed;
    const casting = localizeCastingPrerequisite(t);
    if (casting) return casting;
    const worshipper = /^worshipper of (.+?)\.?$/i.exec(t);
    if (worshipper) return /^a specific deity$/i.test(worshipper[1]) ? 'adoratore di una divinità specifica' : `adoratore di ${worshipper[1]}`;
    if (/^(?:expert|trained|master|legendary) in any lore skill$/i.test(t)) {
        return `${PROFICIENCY_IT[t.split(' ')[0].toLowerCase()]} in una qualsiasi abilità di Sapienza`;
    }
    const muse = /^(\w+) muse$/i.exec(t);
    if (muse && MUSE_IT[muse[1].toLowerCase()]) return `musa ${MUSE_IT[muse[1].toLowerCase()]}`;
    const heritage = localizeHeritagePrerequisite(t);
    if (heritage) return heritage;
    const backgroundPrereq = /^(.+?) background$/i.exec(t);
    if (backgroundPrereq) {
        const bgName = getContentNameIt('background', backgroundPrereq[1]);
        if (bgName && bgName !== backgroundPrereq[1]) return `background ${bgName}`;
    }
    const NUMBER_IT: Record<string, string> = { one: 'uno', two: 'due', three: 'tre', four: 'quattro', five: 'cinque' };
    const speak = /^you speak at least (\w+) languages?\.?$/i.exec(t);
    if (speak) return `Parli almeno ${NUMBER_IT[speak[1].toLowerCase()] ?? speak[1]} lingue.`;
    if (/^you don['’]t have an animal companion, construct companion, or other companion that functions similarly\.?$/i.test(t)) {
        return 'Non hai un compagno animale, un compagno costrutto o un altro compagno che funzioni in modo simile.';
    }
    const deity = /^(?:your )?deity is (.+?)\.?$/i.exec(t);
    if (deity) return `La tua divinità è ${deity[1]}.`;
    // Class-archetype Dedications: the Rogue racket / Ranger hunter's edge they belong to
    if (/^avenger$/i.test(t)) return 'Vendicatore (Canaglia)';
    if (/^vindicator$/i.test(t)) return 'Giustiziere (Cacciatore)';
    if (/^esoterica methodology$/i.test(t)) return 'Metodologia Esoterica (Investigatore)';
    if (/^member of the Red Mantis assassins\.?$/i.test(t)) return 'Membro degli assassini della Mantide Rossa';
    // Organizations whose Italian name is already fixed elsewhere (Dedication names, translations.ts); the others stay in English
    const org = /^(second mark )?member of (the [a-z' ]+?|a house of perfection)(?: of (attendant|conversant|knight) rank| affiliated with the (school of (?:scrolls|spells|swords)))?\.?$/i.exec(t);
    if (org && MEMBER_ORG_IT[org[2].toLowerCase()]) {
        let result = `Membro ${MEMBER_ORG_IT[org[2].toLowerCase()]}`;
        if (org[3]) result += ` di grado ${ORG_RANK_IT[org[3].toLowerCase()]}`;
        if (org[4]) result += ` affiliato alla ${PATHFINDER_SCHOOL_IT[org[4].toLowerCase()]}`;
        if (org[1]) result += ' (secondo marchio)';
        return result;
    }
    const hellknightOrder = /^order of the (chain|gate|godclaw|nail|pike|pyre|rack|scourge|torrent)\.?$/i.exec(t);
    if (hellknightOrder) return HELLKNIGHT_ORDER_IT[hellknightOrder[1].toLowerCase()];
    if (/^trained by a Hellknight Order\.?$/i.test(t)) return 'addestrato da un Ordine dei Cavalieri Infernali';
    // Jalmeri Heavenseeker Dedication: "Student of Perfection Dedication, or you've trained with a champion of the Challenge of Sky and Heaven"
    const trainedChampion = /^(.+? Dedication), or you['’]ve trained with a champion of the Challenge of Sky and Heaven\.?$/i.exec(t);
    if (trainedChampion) {
        const dedicationIt = featNameIt(trainedChampion[1]);
        if (dedicationIt) return `${dedicationIt}, oppure hai seguito l'addestramento di un campione della Sfida del Cielo e del Paradiso`;
    }
    // Magical Knowledge: "trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other"
    const atLeastOne = /^(trained|expert|master|legendary) in at least one of (.+?) and (trained|expert|master|legendary) in at least one other\.?$/i.exec(t);
    if (atLeastOne) {
        const skillList = atLeastOne[2].split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(p => p.trim()).filter(Boolean);
        const skillListIt = skillList.map(p => skillDefs.find(s => s.name.toLowerCase() === p.toLowerCase())?.nameIt);
        if (skillListIt.every(Boolean)) {
            const second = PROFICIENCY_IT[atLeastOne[3].toLowerCase()];
            const joined = skillListIt.length > 1 ? `${skillListIt.slice(0, -1).join(', ')} o ${skillListIt[skillListIt.length - 1]}` : skillListIt[0];
            return `${PROFICIENCY_IT[atLeastOne[1].toLowerCase()]} in almeno una tra ${joined} ${/^e/i.test(second) ? 'ed' : 'e'} ${second} in almeno un'altra`;
        }
    }
    // Compound ("member of the Ulfen Guard, trained in Athletics and Intimidation"): each clause is localized on its own
    const clauses = t.split(/\s*,\s*(?=(?:trained|expert|master|legendary) in\b|member of\b)/i);
    if (clauses.length > 1) {
        const localized = clauses.map(c => localizePrerequisite(c, language));
        if (localized.some((c, i) => c !== clauses[i])) return localized.join(', ');
    }
    const prof = /^(trained|expert|master|legendary) in (.+)$/i.exec(t);
    if (prof) {
        // Armor / weapon categories, alone or mixed with skills ("medium armor and martial weapons", "martial weapons and either Diplomacy or Intimidation")
        const either = /^(.+?) and either (.+)$/i.exec(prof[2]);
        const subjectText = either ? either[1] : prof[2];
        const subjectParts = subjectText.split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(and|or)\s+/).filter((p): p is string => !!p && p !== 'and' && p !== 'or');
        const skillIt = (name: string) => skillDefs.find(s => s.name.toLowerCase() === name.trim().toLowerCase())?.nameIt;
        const rendered = subjectParts.map(p => PROFICIENCY_SUBJECT_IT[p.trim().toLowerCase()] ?? (skillIt(p) ? `in ${skillIt(p)}` : undefined));
        if (subjectParts.some(p => PROFICIENCY_SUBJECT_IT[p.trim().toLowerCase()]) && rendered.every(Boolean)) {
            let result = `${PROFICIENCY_IT[prof[1].toLowerCase()]} ${rendered.join(/\s+or\s+/.test(subjectText) ? ' o ' : ' e ')}`;
            if (either) {
                const alternatives = either[2].split(/\s*,\s*(?:or\s+)?|\s+or\s+/).map(skillIt);
                if (!alternatives.every(Boolean)) return text;
                result += ` e in ${alternatives.join(' o ')}`;
            }
            return result;
        }
        const skill = skillDefs.find(s => s.name.toLowerCase() === prof[2].trim().toLowerCase());
        if (skill) return `${PROFICIENCY_IT[prof[1].toLowerCase()]} in ${skill.nameIt}`;
        // Several skills ("trained in Diplomacy and Society", "expert in Arcana or Occultism")
        const skillParts = prof[2].split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+/).map(p => p.trim()).filter(Boolean);
        const skillNames = skillParts.map(p => skillDefs.find(s => s.name.toLowerCase() === p.toLowerCase())?.nameIt);
        if (skillParts.length > 1 && skillNames.every(Boolean)) {
            return `${PROFICIENCY_IT[prof[1].toLowerCase()]} in ${skillNames.join(/\s+or\s+/i.test(prof[2]) ? ' o ' : ' e ')}`;
        }
        // Specific weapons ("trained in sawtooth sabres"): Italian weapon names (singular)
        const weaponSlug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const parts = prof[2].split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(and|or)\s+/).filter((p): p is string => !!p && p !== 'and' && p !== 'or');
        const joiner = /\s+or\s+/.test(prof[2]) ? ' o ' : ' e ';
        const names = parts.map(part => {
            const base = weaponSlug(part.replace(/sabre/gi, 'saber'));
            const match = getWeapons().find(w => [base, base.replace(/s$/, ''), base.replace(/es$/, '')].includes(weaponSlug(w.name)));
            return match ? (getContentNameIt('equipment', match.name) ?? match.nameIt) : undefined;
        });
        if (names.length > 0 && names.every(Boolean)) return `${PROFICIENCY_IT[prof[1].toLowerCase()]} in ${names.map(n => n!.toLowerCase()).join(joiner)}`;
    }
    // «expert in Religion or Undead Lore»: a rank in a Lore is the skill of the sheet, never the class feature with the same name
    // (split into alternatives, «Undead Lore» alone would read as the Necromancer's feature)
    if (prof && /\bLore\b/i.test(prof[2])) {
        const lores = localizePrerequisitePhrase(t);
        if (lores) return lores;
    }
    // «empiricism or interrogation methodology»: l'elenco di nomi di sottoclasse si traduce intero, prima della divisione in alternative
    const subclass = subclassPhrase(t);
    if (subclass) return subclass;
    // Alternatives of localizable prerequisites ("Charisma +2 or ability to cast spells from spell slots")
    const orParts = t.split(/\s*,?\s+or\s+/i);
    if (orParts.length > 1) {
        const localizedParts = orParts.map(c => localizePrerequisite(c, language));
        if (localizedParts.every((c, i) => c !== orParts[i])) return localizedParts.join(' o ');
    }
    // A feat named as prerequisite ("Vicious Swing", "Power Attack or Vicious Swing"): its Italian name
    const single = featNameIt(t);
    if (single) return single;
    // A class feature or specialization ("Spellstrike", "Arcane Cascade", "inexorable iron hybrid study", "dragon instinct"): its Italian name
    const named = namedPrerequisiteIt(t);
    if (named) return named;
    const alternatives = t.split(/\s*,\s*(?:or\s+)?|\s+or\s+/).filter(Boolean);
    if (alternatives.length > 1) {
        const names = alternatives.map(p => featNameIt(p) ?? namedPrerequisiteIt(p));
        if (names.every(Boolean)) return names.join(' o ');
    }
    // Regole di frase del lotto L3 (solo termini già tradotti; senza resa completa il testo resta inglese)
    return localizePrerequisitePhrase(t) ?? text;
}

let namedFeaturesByLower: Map<string, string> | null = null;

/** Italian name of a class feature or class specialization (hybrid study, order, instinct…) named in a prerequisite; "<study> hybrid study" → "studio ibrido <nome>". */
function namedPrerequisiteIt(text: string): string | undefined {
    if (!namedFeaturesByLower) {
        namedFeaturesByLower = new Map();
        for (const [en, it] of Object.entries(classFeatureNamesIt)) if (it && it !== en) namedFeaturesByLower.set(en.toLowerCase(), it);
        for (const types of Object.values(CLASS_SPECIALIZATIONS_BY_NAME)) {
            for (const type of types) for (const option of type.options) if (option.nameIt && option.nameIt !== option.name && !namedFeaturesByLower.has(option.name.toLowerCase())) namedFeaturesByLower.set(option.name.toLowerCase(), option.nameIt);
        }
    }
    const key = text.trim().toLowerCase().replace(/\.$/, '');
    // una resa fissata a mano per il prerequisito (frase fissa, tabella approvata) vince sul nome del privilegio (lotto N2)
    if (hasFixedPrerequisitePhrase(text)) return undefined;
    const study = /^(.+?) hybrid study$/.exec(key);
    if (study) {
        const studyIt = namedFeaturesByLower.get(study[1]);
        return studyIt ? `studio ibrido ${studyIt}` : undefined;
    }
    return namedFeaturesByLower.get(key);
}

/** The unmet prerequisites of `checkPrerequisites(...).unmet`, localized and joined for display. */
export function localizeUnmetPrerequisites(unmet: string[] | undefined, language: string): string {
    return localizePrerequisiteList(unmet, language);
}

/**
 * A prerequisite as an item of a list («…, controlla tu: a; b»): the Italian second-person sentence that `localizePrerequisite` writes as a
 * sentence of its own («Sei morto e sei tornato come fantasma.») loses the capital and the full stop. Proper names («Inno di Coraggio») and
 * a text left in English are unchanged (QA ondata 3 giro 3, Q21b).
 */
export function localizePrerequisiteInList(text: string, language: string): string {
    const localized = localizePrerequisite(text, language);
    if (language !== 'it' || !/^(?:you|your)\b/i.test(text.trim()) || /^(?:you|your)\b/i.test(localized)) return localized;
    return localized.charAt(0).toLowerCase() + localized.slice(1).replace(/\.$/, '');
}

/** Prerequisites joined as a list («a; b»), each in list form. */
export function localizePrerequisiteList(texts: readonly string[] | undefined, language: string): string {
    return (texts ?? []).map(p => localizePrerequisiteInList(p, language)).join('; ');
}

/**
 * The «Prerequisiti:» line of a feat: a single prerequisite stays a sentence of its own («Sei morto e sei tornato come fantasma.»), two or
 * more are a list «a; b; c» with every item in list form (Beast Gunner Dedication: «…; possiedi un'arma da fuoco bestiale …»; revisione #455).
 */
export function localizePrerequisiteLine(texts: readonly string[] | undefined, language: string): string {
    const list = texts ?? [];
    return list.length === 1 ? localizePrerequisite(list[0], language) : localizePrerequisiteList(list, language);
}

const TIME_UNIT_IT: Record<string, [string, string]> = {
    second: ['secondo', 'secondi'], round: ['round', 'round'], minute: ['minuto', 'minuti'],
    hour: ['ora', 'ore'], day: ['giorno', 'giorni'], week: ['settimana', 'settimane'],
    month: ['mese', 'mesi'], year: ['anno', 'anni'], action: ['azione', 'azioni'],
};

function localizeTimeSpan(text: string): string {
    return text.replace(/(\d+)\s*[- ]?(second|round|minute|hour|day|week|month|year|action)s?\b/gi, (_m, n, unit) => {
        const u = TIME_UNIT_IT[unit.toLowerCase()];
        return `${n} ${Number(n) === 1 ? u[0] : u[1]}`;
    });
}

/** A spell known only by its English name (class data, lists in the class modals): the Italian name when the app has one. */
export function localizeSpellName(name: string, language: string): string {
    return (language === 'it' && getContentNameIt('spell', name)) || name;
}

/** A comma-less list of spell names, each one localized. */
export function localizeSpellNames(names: readonly string[], language: string): string {
    return names.map(name => localizeSpellName(name, language)).join(', ');
}

/** Cast time: "1 minute" -> "1 minuto", "10 minutes" -> "10 minuti", "reaction" -> "reazione" */
export function localizeCastTime(castTime: string | null | undefined, language: string): string {
    if (!castTime) return '';
    const t = castTime.trim();
    // Foundry scrive il tempo di lancio a azioni come il solo numero ("2"): senza unità si leggeva «Lancio: 2»
    if (/^\d+$/.test(t)) {
        if (language !== 'it') return `${t} ${Number(t) === 1 ? 'action' : 'actions'}`;
        return `${t} ${Number(t) === 1 ? 'azione' : 'azioni'}`;
    }
    if (language !== 'it') return castTime;
    const rangeM = /^(\d+)\s+to\s+(\d+)(?:\s+(.+))?$/i.exec(t);
    // «N to N rounds» (nei dati solo «2 to 2 rounds»: Vampiric Revelry, Metallic Meteorite Glyph): numeri uguali = da N azioni a N round → «da 2 azioni a 2 round».
    // «N to M <unità>» con numeri diversi («1 to 3 minutes») è un intervallo nella stessa unità → «da 1 a 3 minuti». Senza unità: «da 1 a 3».
    if (rangeM) {
        const [, from, to, unit] = rangeM;
        if (!unit) return `da ${from} a ${to}`;
        return from === to ? `da ${localizeTimeSpan(`${from} actions`)} a ${localizeTimeSpan(`${to} ${unit}`)}` : `da ${from} a ${localizeTimeSpan(`${to} ${unit}`)}`;
    }
    // Azioni variabili («1 or 2», «1 or 3 actions»): la «or» del dato diventa «o»
    const orM = /^(\d+)\s+or\s+(\d+)(?:\s+(.+))?$/i.exec(t);
    if (orM) return `${orM[1]} o ${orM[2]}${orM[3] ? ` ${/^actions?$/i.test(orM[3]) ? 'azioni' : localizeTimeSpan(orM[3])}` : ''}`;
    const word = { reaction: 'reazione', free: 'azione gratuita', 'free action': 'azione gratuita' }[t.toLowerCase()];
    if (word) return word;
    return localizeTimeSpan(t);
}

/** Duration: "sustained up to 1 minute" -> "mantenuto fino a 1 minuto", "until your next daily preparations" -> ... */
export function localizeSpellDuration(duration: string | null | undefined, language: string): string {
    if (!duration) return '';
    if (language !== 'it') return duration;
    let t = duration.trim();
    const fixed: Record<string, string> = {
        'until your next daily preparations': 'fino ai tuoi prossimi preparativi giornalieri',
        'until the next time you make your daily preparations': 'fino ai tuoi prossimi preparativi giornalieri',
        'unlimited': 'illimitata',
        'varies': 'variabile',
        'instantaneous': 'istantanea',
        'permanent': 'permanente',
        'sustained': 'mantenuto',
        'until dismissed': 'finché non viene interrotto',
        'until the end of your next turn': 'fino alla fine del tuo prossimo turno',
        'until the start of your next turn': "fino all'inizio del tuo prossimo turno",
        'a year and a day': 'un anno e un giorno',
        'see text': 'vedi testo',
        'see below': 'vedi sotto',
        'see description': 'vedi descrizione',
    };
    const lower = t.toLowerCase();
    if (fixed[lower]) return fixed[lower];
    t = t.replace(/^sustained up to\s+/i, 'mantenuto fino a ').replace(/^up to\s+/i, 'fino a ');
    t = localizeDurationPhrases(t);
    return localizeTimeSpan(t);
}

/** Frasi libere ricorrenti nelle durate ("until the end of your turn", "(see text)", "or until used"...), in ordine: le più lunghe prima. */
const DURATION_PHRASES_IT: Array<[RegExp, string]> = [
    [/\buntil (?:the next time you make your daily preparations|your next daily preparations|you next make your daily preparations|you next perform your daily preparations)/gi, 'fino ai tuoi prossimi preparativi giornalieri'],
    [/\buntil the target'?s next daily preparations/gi, 'fino ai prossimi preparativi giornalieri del bersaglio'],
    [/\buntil the end of (?:the target's|your target's) next turn/gi, 'fino alla fine del prossimo turno del bersaglio'],
    [/\buntil the end of your next turn/gi, 'fino alla fine del tuo prossimo turno'],
    [/\buntil the end of your turn/gi, 'fino alla fine del tuo turno'],
    [/\buntil the end of the current turn/gi, 'fino alla fine del turno attuale'],
    [/\buntil the (?:start|beginning) of your next turn/gi, "fino all'inizio del tuo prossimo turno"],
    [/\buntil the next time you refocus/gi, 'fino alla prossima volta che usi Rifocalizza'],
    [/\buntil you leave the stance/gi, 'finché non lasci la posizione'],
    [/\buntil midnight/gi, 'fino a mezzanotte'],
    [/\buntil the wager'?s completion/gi, "fino al completamento della scommessa"],
    [/\buntil full tribute is paid/gi, 'finché non è pagato il tributo completo'],
    [/\buntil the named destination is reached/gi, 'finché non viene raggiunta la destinazione indicata'],
    [/\buntil the magic fades; the tattoo is permanent/gi, 'finché la magia non svanisce; il tatuaggio è permanente'],
    [/\buntil used (\d+) times/gi, 'finché non viene usato $1 volte'],
    [/\buntil the target'?s body parts are removed from the doll/gi, 'finché le parti del corpo del bersaglio non vengono rimosse dalla bambola'],
    [/,?\s*whichever comes first/gi, ', a seconda di quale avviene prima'],
    [/\(see text\)/gi, '(vedi testo)'],
    [/\(see below\)/gi, '(vedi sotto)'],
    [/\b(\d+) or more rounds\b/gi, '$1 o più round'],
    [/\bor sustained up to\b/gi, 'o mantenuto fino a'],
    [/\bor\b/gi, 'o'],
    [/\bsee text\b/gi, 'vedi testo'],
];
const DURATION_UNTIL_IT: Record<string, string> = {
    dismissed: 'viene interrotto', discharged: 'viene scaricato', expended: 'viene esaurito', fulfilled: 'viene adempiuto', used: 'viene usato',
};

function localizeDurationPhrases(text: string): string {
    let t = text;
    for (const [re, rep] of DURATION_PHRASES_IT) {
        t = t.replace(re, rep);
    }
    return t.replace(/\buntil (dismissed|discharged|expended|fulfilled|used)\b/gi, (_m, w: string) => `finché non ${DURATION_UNTIL_IT[w.toLowerCase()]}`);
}
