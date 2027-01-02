/**
 * Effect library: the curated Foundry "effect" items (spell-effects, equipment-effects, feat-effects, other-effects) a
 * player can switch on from the sheet (Resist Energy, Protection, Cheetah's Elixir, Aura of Life...). The list lives in
 * `effect-library.json` (bundled by scripts/generate-pf2e-data.mjs, category `effects`); an entry is listed only when
 * its rules can be applied correctly (see activeEffects.test.ts, which checks every entry changes the sheet).
 *
 * Criterion: any rarity (L-E5: uncommon and rare sources too; effectSuggestions offers them only to a character who owns the
 * source; unique and adventure/campaign sources stay out), effect on the character itself, rules limited to Resistance / Weakness / Immunity /
 * FastHealing / FlatModifier / BaseSpeed / Sense (+ ChoiceSet with explicit choices). Not listed: TempHP, Strike,
 * ItemAlteration, damage dice, shield/ActiveEffectLike effects, choices over owned items. The shield spells (Shield, Glass Shield, Fire Shield) are listed through
 * their errata: the +1 to AC is a rule, the magic shield's numbers are a text of the active effect (`SpellShield`). The other exception are the effects on a WEAPON the player picks
 * (selector `{item|flags…}-damage` / `-attack`): their damage dice, bonuses, runes and damage type reach that weapon's Strike (utils/weaponChoiceEffects.ts).
 *
 * Effects the character SUFFERS from someone else (Stumbling Curse, Snares, Clinging Ice...; L-E5b-1) are listed too, with
 * `received: true` in the JSON entry (a flag, not a category): the player finds them by search or by the "Received" filter and applies
 * them to their own character, but they are NEVER suggested, not even when the character owns the source item/spell (the source
 * belongs to the one who casts it or lays the trap, not to the victim). Not listed even as received: effects on the caster's own
 * attacks/damage (Entropic Wheel, Vindicator's Mark), on a familiar (Phase Familiar), buffs for allies (Font of Serenity...).
 * `getReceivedEffects()` is the API for the GM side (apply to a player character).
 */

import { getGameData } from './gameDataStore';
import library from './effect-library.json';
import { getContentNameIt } from './translations';
import { EFFECT_NAME_IT_OVERRIDES } from './effectNamesIt';
import { getAllyRulesEffectDef } from './allyBuffCatalog';
import { fixKnownEffectRules, fixKnownEffectDescription, fixKnownEffectDuration, effectExtraNote } from './errataSystem';

export type EffectCategory = 'spell' | 'item' | 'feat' | 'other';

export interface EffectChoiceOption {
    value: string;
    /** Foundry label (usually a PF2E.* key): the UI localizes by value, this is the fallback */
    label?: string;
    /** The option is offered only while this predicate holds (Chromatic Armor: a damage type already picked cannot be picked again) */
    predicate?: unknown;
}

export interface EffectChoice {
    /** Key of the pick in `ActiveEffect.choices` (the ChoiceSet `flag`, or its `rollOption` when it has no flag) */
    flag: string;
    /** Roll option the pick sets (`<rollOption>:<value>` atoms in predicates) */
    rollOption?: string;
    options: EffectChoiceOption[];
    /** The pick only exists while this predicate holds (Chromatic Armor third resistance: only with three actions) */
    predicate?: unknown;
    /**
     * The pick is a weapon of the inventory (its `instanceId`): `options` are empty here and filled per character (weaponChoiceEffects.ts).
     * `predicate`: the `item:*` conditions of the weapons offered; `handwraps`: the effect also takes unarmed attacks (the Handwraps stand for them);
     * `strikes`: the unarmed Strikes of the sheet are offered one by one (`strike:<id>`), `strikesOnly`: nothing else; `shields`: the shields of the inventory too
     */
    weapon?: { predicate?: unknown; handwraps?: boolean; strikes?: boolean; strikesOnly?: boolean; shields?: boolean };
}

export interface EffectRule {
    key?: string;
    [field: string]: unknown;
}

/** What an effect comes from, read from the "Granted by @UUID[...]" reference at the top of its Foundry description */
export interface EffectSourceRef {
    kind: 'spell' | 'item' | 'feat' | 'action';
    /** Name of the source item as in the Foundry data (English) */
    name: string;
}

export interface EffectDef {
    /** Foundry stance card. Shares the same exclusion rule as stance toggles. */
    stanceSlug?: string;
    /** Foundry `_id` */
    id: string;
    /** Name without the "Spell Effect:" / "Effect:" prefix */
    name: string;
    /** Italian name when the entry carries its own (ally catalog `rules` entries are not in the translation tables) */
    nameIt?: string;
    category: EffectCategory;
    /** Item level of the effect: the spell rank it was made for, the item level */
    level: number;
    /** Rules without the presentation-only ones (Note, token icons/lights) */
    rules: EffectRule[];
    /** Description text (plain) */
    description: string;
    /** Italian description, only for the hand-written ally catalog `rules` entries (allyBuffDescriptionsIt.ts) */
    descriptionIt?: string;
    /** i18n keys of rules texts the Foundry effect omits (errataSystem EFFECT_EXTRA_NOTES): shown among the effect lines */
    noteKeys?: string[];
    choices: EffectChoice[];
    /** The numbers scale with the spell rank (`@item.level` in a spell effect): the player picks the rank */
    rankable: boolean;
    /** Highest value the player can pick for `@item.level` when it is not a spell rank (default: MAX_EFFECT_RANK, 10) */
    maxRank?: number;
    /** The picked number is the level of the creature that makes the effect (Aura Junction (Water): the kineticist's level), not a spell rank */
    rankIsLevel?: boolean;
    /** i18n key of the question for that level (default: the kineticist's) */
    levelLabelKey?: string;
    /**
     * Only the hand-written catalog entries of the allies' buffs (`allyBuffCatalog.ts`, `extraRuleKeys`): the sheet also applies their
     * `MultipleAttackPenalty` and `DamageDice` rules (Share Hunter's Edge). Library effects never have it: they keep dropping those keys.
     */
    allyExtraRules?: boolean;
    /** Duration text of the effect (Foundry duration) */
    duration?: string;
    /** A duration in rounds that runs out at the end of a turn («until the end of your next turn»), not at its start */
    endsAtTurnEnd?: boolean;
    /** The duration is sustained: `duration` is the most it can last */
    sustained?: boolean;
    /** Items the effect is granted by (spell, item, feat), from the first paragraph of the description; empty when none is named */
    sources: EffectSourceRef[];
    /** The character suffers it from someone else (debuff of a curse, snare, enemy aura): searchable and applicable by hand, never suggested */
    received?: boolean;
    /** Switched on again it renews its card instead of adding one; it must have a counter (`libraryEffectCounter`, compositionDuration.ts) */
    countdown?: boolean;
    /** Name of the library effect it lasts as long as (the Invocations: «for the duration of your spirit trance»): same counter, ends with it */
    partOf?: string;
    /** Stages of one affliction (a drug): only one card at a time, reaching another stage replaces it (effectActivation.ts) */
    affliction?: string;
    /** A sustained spirit spell shown as a reminder row in the initiative (not a creature, not a minion: no buffs). `hitPoints`:
     *  only the Spiritual Guardian, max = base + perTwoRanks for every two ranks above the spell's own (spiritEffects.ts) */
    spirit?: { hitPoints?: { base: number; perTwoRanks: number } };
}

interface RawEffect {
    _id: string;
    name: string;
    system: {
        level?: { value?: number };
        description?: { value?: string };
        rules?: EffectRule[];
        duration?: { value?: number; unit?: string; sustained?: boolean; expiry?: string | null };
    };
}

const PRESENTATION_RULES = new Set(['Note', 'TokenEffectIcon', 'TokenLight', 'TokenMark']);

/** "Spell Effect: Resist Energy" -> "Resist Energy" */
export function effectBaseName(name: string): string {
    return name.replace(/^(?:Spell )?Effect: /, '').replace(/^Stance: /, '');
}

/** Recipient suffixes of Foundry effects ("(Wearer)", "(Allies)"): translated word by word, anything else is kept */
const EFFECT_SUFFIX_IT: Record<string, string> = {
    Wearer: 'Indossatore',
    Allies: 'Alleati',
    Ally: 'Alleato',
    Target: 'Bersaglio',
    Targets: 'Bersagli',
    Self: 'Sé stessi',
    Aura: 'Aura',
    // Gradi di successo (GLOSSARIO-IT) e qualificatori delle varianti degli effetti (L-E5b-2 ritocchi)
    'Critical Success': 'Successo critico',
    Success: 'Successo',
    Failure: 'Fallimento',
    'Critical Failure': 'Fallimento critico',
    Critical: 'Critico',
    // Lanciare le Ossa del Destino: l'esito «Good» è «Buono» nel testo italiano del talento (effetti di fortuna e sfortuna)
    Good: 'Buono',
    Affliction: 'Afflizione',
    Help: 'Aiuto',
    Hinder: 'Ostacolo',
    'Animated Strike': 'Colpo Animato',
    "Arboreal's Revenge": "Vendetta dell'Arboreo",
    Attacker: 'Attaccante',
    Bonus: 'Bonus',
    'Circumstance Bonus': 'Bonus di circostanza',
    Climb: 'Scalare',
    'Domain Spell': 'Incantesimo di dominio',
    Ice: 'Ghiaccio',
    'Lower Level': 'Livello inferiore',
    Resistance: 'Resistenza',
    'Speed Penalty': 'Penalità alla Velocità',
    'Stalwart Sacrifice': 'Sacrificio Intrepido',
    Standard: 'Standard',
    'Using for Crafting': 'Usato per fabbricare',
};
/** "Stage 2" -> "Stadio 2" (afflictions) */
const STAGE_SUFFIX = /^Stage (\d+)$/;
function translateSuffixPart(part: string): string {
    const text = part.trim();
    const stage = STAGE_SUFFIX.exec(text);
    return stage ? `Stadio ${stage[1]}` : EFFECT_SUFFIX_IT[text] ?? text;
}
/** Each qualifier of a parenthetical is translated on its own: "Affliction, Help", "Failure/Critical Failure" */
export function translateEffectSuffix(paren: string): string {
    const inner = paren.slice(1, -1).trim();
    const whole = EFFECT_SUFFIX_IT[inner];
    if (whole) return `(${whole})`;
    return `(${inner.split(/(\s*[,/]\s*)/).map((part, i) => (i % 2 === 1 ? part : translateSuffixPart(part))).join('')})`;
}

function translateEffectName(base: string, category: EffectCategory): string | undefined {
    const order: Array<'spell' | 'equipment' | 'feat'> = category === 'spell' ? ['spell', 'equipment', 'feat']
        : category === 'item' ? ['equipment', 'spell', 'feat'] : ['feat', 'spell', 'equipment'];
    for (const c of order) {
        const direct = getContentNameIt(c, base);
        if (direct) return direct;
    }
    // "Sanguine Fang - Weapon": the half of a spellheart that goes with where it is affixed
    const half = base.match(/^(.*?) - (Weapon|Ranged Weapon)$/);
    if (half) {
        const translated = translateEffectName(half[1], category);
        return translated ? `${translated} (${half[2] === 'Weapon' ? 'Arma' : 'Arma a distanza'})` : undefined;
    }
    // "Inspire Heroics (Courage, +2)": translate the base name, keep the parenthetical
    const m = base.match(/^(.*?)\s*(\([^)]*\))$/);
    if (m) {
        for (const c of order) {
            const translated = getContentNameIt(c, m[1]);
            if (translated) return `${translated} ${translateEffectSuffix(m[2])}`;
        }
    }
    return undefined;
}

// Nomi scritti a mano degli effetti senza traduzione propria: mappa unica in effectNamesIt.ts, letta anche dai rimandi «Effetto: …» dei testi

/**
 * A ChoiceSet over the weapons of the sheet (`ownedItems` of type weapon, or `attacks`: the unarmed Strikes too). `strikes` (written by the errata) takes only the
 * unarmed Strikes; `types` with `shield` also offers the shields. A ChoiceSet with no flag of its own (Tail Toxin) is named by the selector that reads it.
 */
function parseWeaponChoice(rule: EffectRule, rules: EffectRule[]): EffectChoice | undefined {
    const choices = rule.choices as { ownedItems?: unknown; attacks?: unknown; strikes?: unknown; types?: unknown; predicate?: unknown; includeHandwraps?: unknown } | undefined;
    if (!choices || Array.isArray(choices)) return undefined;
    const types = Array.isArray(choices.types) ? choices.types : [];
    const weapons = choices.ownedItems === true && types.includes('weapon');
    if (!weapons && choices.attacks !== true && choices.strikes !== true) return undefined;
    const flag = typeof rule.flag === 'string' ? rule.flag : /rulesSelections\.([\w-]+)\}-(?:damage|attack)/.exec(JSON.stringify(rules))?.[1];
    if (!flag) return undefined;
    const meleeOnly = JSON.stringify(choices.predicate ?? '').includes('{"not":"item:category:unarmed"}');
    const handwraps = choices.includeHandwraps === true || (choices.attacks === true && !meleeOnly);
    return {
        flag,
        options: [],
        weapon: {
            ...(choices.predicate !== undefined ? { predicate: choices.predicate } : {}),
            ...(handwraps ? { handwraps: true } : {}),
            ...(choices.attacks === true || choices.strikes === true ? { strikes: true } : {}),
            ...(choices.strikes === true ? { strikesOnly: true } : {}),
            ...(types.includes('shield') ? { shields: true } : {}),
        },
        ...(rule.predicate !== undefined ? { predicate: rule.predicate } : {}),
    };
}

function parseChoices(rules: EffectRule[]): EffectChoice[] {
    const out: EffectChoice[] = [];
    for (const rule of rules) {
        if (rule.key !== 'ChoiceSet') continue;
        const weapon = parseWeaponChoice(rule, rules);
        if (weapon) { out.push(weapon); continue; }
        if (!Array.isArray(rule.choices)) continue;
        const flag = typeof rule.flag === 'string' ? rule.flag : typeof rule.rollOption === 'string' ? rule.rollOption : undefined;
        if (!flag) continue;
        const options = (rule.choices as Array<{ value?: unknown; label?: unknown; predicate?: unknown }>)
            .filter(c => c && (typeof c.value === 'string' || typeof c.value === 'number'))
            .map(c => ({
                value: String(c.value),
                ...(typeof c.label === 'string' ? { label: c.label } : {}),
                ...(c.predicate !== undefined ? { predicate: c.predicate } : {}),
            }));
        if (options.length === 0) continue;
        out.push({ flag, ...(typeof rule.rollOption === 'string' ? { rollOption: rule.rollOption } : {}), options, ...(rule.predicate !== undefined ? { predicate: rule.predicate } : {}) });
    }
    return out;
}

function plainText(html: string): string {
    return html
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/@UUID\[[^\]]*\.([^.\]]*)\]/g, '$1')
        .replace(/@\w+\[[^\]]*\](?:\{([^}]*)\})?/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Raw duration text `"<n> <unit>"` read by `formatEffectDuration`. Foundry marks "until the end of the encounter" as value -1 with unit
 * `encounter`, and an unlimited duration that lasts while the effect is sustained as `unlimited` + `sustained: true`: both reach the
 * formatter (`-1 encounter`, `-1 sustained`). Positive values are emitted as they are; a plain `unlimited` has no text.
 * `0 rounds` lasts until a turn boundary: `expiry: turn-start` ("until the start of your next turn") is emitted as `0 turn-start`,
 * any other expiry (turn-end, absent) as `0 rounds` ("until the end of the turn").
 */
export function durationText(duration: RawEffect['system']['duration']): string | undefined {
    if (!duration?.unit || duration.value === undefined) return undefined;
    if (duration.value === 0 && duration.unit === 'rounds' && duration.expiry === 'turn-start') return '0 turn-start';
    if (duration.value < 0) {
        if (duration.unit === 'encounter') return `${duration.value} encounter`;
        if (duration.sustained === true) return `${duration.value} sustained`;
        return undefined;
    }
    if (duration.unit === 'unlimited') return undefined;
    return `${duration.value} ${duration.unit}`;
}

const SOURCE_KIND_BY_PACK: Record<string, EffectSourceRef['kind']> = {
    'spells-srd': 'spell',
    'equipment-srd': 'item',
    'feats-srd': 'feat',
    'actionspf2e': 'action',
};

/** `@UUID[Compendium.pf2e.spells-srd.Item.Bless]` references in the first paragraph ("Granted by ..."), in order, once each */
function parseSources(html: string): EffectSourceRef[] {
    const first = html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '';
    const out: EffectSourceRef[] = [];
    for (const m of first.matchAll(/@UUID\[Compendium\.pf2e\.([\w-]+)\.Item\.([^\]]+)\]/g)) {
        const kind = SOURCE_KIND_BY_PACK[m[1]];
        if (kind && !out.some(s => s.kind === kind && s.name === m[2])) out.push({ kind, name: m[2] });
    }
    return out;
}

/** An entry of `effect-library.json` */
interface LibraryEntry {
    category: EffectCategory;
    path: string;
    rankable?: boolean;
    level?: number;
    maxRank?: number;
    rankIsLevel?: boolean;
    levelLabelKey?: string;
    received?: boolean;
    countdown?: boolean;
    partOf?: string;
    affliction?: string;
    /** A sustained spirit spell (not a creature): see `EffectDef.spirit` */
    spirit?: EffectDef['spirit'];
    /** The same Foundry item under another identity (see getEffectLibrary) */
    variant?: { name: string; idSuffix: string; description?: string; duration?: string; sources?: EffectSourceRef[] };
}

let cache: EffectDef[] | undefined;

export function getEffectLibrary(): EffectDef[] {
    if (cache) return cache;
    const effects = getGameData('getEffectLibrary').effects ?? {};
    const out: EffectDef[] = [];
    for (const entry of library as LibraryEntry[]) {
        const raw = effects[`./pf2e/${entry.path}`]?.default as RawEffect | undefined;
        if (!raw?._id) continue;
        // A variant entry reuses the Foundry item of another effect under its own identity (Body of Air = Spell Effect: Vapor Form
        // at the kineticist's level): `variant` gives the name, the id suffix, the sources and the texts the Foundry item cannot
        const variant = entry.variant;
        const name = variant?.name ?? effectBaseName(raw.name);
        const rules = fixKnownEffectRules(name, (raw.system.rules ?? []).filter(r => !PRESENTATION_RULES.has(String(r?.key))));
        const duration = fixKnownEffectDuration(name, raw.system.duration);
        // A feat effect made by casting a spell (Terrain Attunement: "equal to the spell rank") is rankable too: `rankable` in the entry,
        // with `level` as the lowest rank (the Foundry item says 2, a rank-1 spell gives 1). The impulse effects of the kineticist use
        // `@item.origin.level` (the kineticist's level), a `rankIsLevel` effect
        const ruleText = JSON.stringify(rules);
        // The Spiritual Guardian has no rule, but its Hit Points scale with the rank
        const rankable = !!entry.spirit?.hitPoints
            || ((entry.category === 'spell' || entry.rankable === true) && (ruleText.includes('@item.level') || ruleText.includes('@item.origin.level')));
        out.push({
            id: variant?.idSuffix ? `${raw._id}:${variant.idSuffix}` : raw._id,
            ...(raw.name.startsWith('Stance: ') ? { stanceSlug: name.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-') } : {}),
            name,
            category: entry.category,
            level: entry.level ?? raw.system.level?.value ?? 1,
            rules,
            description: fixKnownEffectDescription(name, [variant?.description ?? plainText(raw.system.description?.value ?? ''), effectExtraNote(name)?.text].filter(Boolean).join(' ')),
            ...(effectExtraNote(name) ? { noteKeys: [effectExtraNote(name)!.key] } : {}),
            // The environment card also covers attacks from outside the water.
            choices: name === 'Aquatic Combat' ? [{
                flag: 'aquaticPosition', options: ['submerged', 'target-submerged', 'through-water'].map(value => ({ value })),
            }] : parseChoices(rules),
            rankable,
            ...(rankable && entry.maxRank !== undefined ? { maxRank: entry.maxRank } : {}),
            ...(rankable && entry.rankIsLevel ? { rankIsLevel: true } : {}),
            ...(rankable && entry.levelLabelKey ? { levelLabelKey: entry.levelLabelKey } : {}),
            duration: variant?.duration ?? durationText(duration),
            ...(!variant?.duration && duration?.unit === 'rounds' && duration.expiry === 'turn-end' ? { endsAtTurnEnd: true } : {}),
            ...(!variant?.duration && duration?.sustained ? { sustained: true } : {}),
            sources: variant?.sources ?? parseSources(raw.system.description?.value ?? ''),
            ...(entry.received ? { received: true } : {}),
            ...(entry.countdown ? { countdown: true } : {}),
            ...(entry.partOf ? { partOf: entry.partOf } : {}),
            ...(entry.affliction ? { affliction: entry.affliction } : {}),
            ...(entry.spirit ? { spirit: entry.spirit } : {}),
        });
    }
    cache = out;
    return out;
}

/**
 * Order of the effect picker: alphabetical by name, but the graded variants of one item ("Ablative Armor Plating (Lesser)",
 * "(Moderate)", "(Greater)"…) sit together from the lowest to the highest level instead of by the alphabetical order of the grade.
 */
export function compareEffectsForPicker(a: Pick<EffectDef, 'name' | 'level'>, b: Pick<EffectDef, 'name' | 'level'>): number {
    const base = (name: string) => name.replace(/\s*\([^()]*\)\s*$/, '');
    return base(a.name).localeCompare(base(b.name)) || a.level - b.level || a.name.localeCompare(b.name);
}

/** Effects the character suffers from others (curses, snares, enemy auras): the ones flagged `received` in the library */
export function getReceivedEffects(): EffectDef[] {
    return getEffectLibrary().filter(e => e.received === true);
}

/** Italian name (read on demand: the Italian bulk translations load after module start-up). */
export function effectNameIt(def: Pick<EffectDef, 'name' | 'category'> & { nameIt?: string }): string | undefined {
    return def.nameIt ?? EFFECT_NAME_IT_OVERRIDES[def.name] ?? translateEffectName(def.name, def.category);
}

export function getEffectById(id: string): EffectDef | undefined {
    // Gli effetti accettati dagli alleati con regole scritte a mano (fase 7, L7b) non stanno nella libreria: li risolve il catalogo
    return getEffectLibrary().find(e => e.id === id) ?? getAllyRulesEffectDef(id);
}

export function getEffectByName(name: string): EffectDef | undefined {
    return getEffectLibrary().find(e => e.name === name);
}
