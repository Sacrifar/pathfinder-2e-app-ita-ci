/**
 * Battle forms (polymorph "battle form" spells, feats, campaign effects): the Foundry effect items that carry a `BattleForm`
 * rule element, read as data. The list lives in `battle-form-library.json` (bundled by scripts/generate-pf2e-data.mjs,
 * category `battleForms`); it is separate from the effect library, which leaves out Strike/TempHP effects by criterion.
 *
 * This module only turns the Foundry JSON into typed definitions and resolves them for a rank and a set of picks
 * (`getBattleFormAtRank`). It never touches a character: the sheet view (utils/battleFormView.ts) compares the form with
 * the character's own numbers.
 *
 * Foundry semantics kept (rule-element/battle-form): only the LAST bracket with `start <= rank` applies, deep-merged onto
 * `overrides` (arrays are replaced, not concatenated); a rule with a `predicate` applies only when the picks satisfy it;
 * `ignoreCheckPenalty` and the speed-penalty flag default to true.
 */

import { getGameData } from './gameDataStore';
import library from './battle-form-library.json';
import { getContentNameIt } from './translations';
import { fixKnownBattleForm } from './errataSystem';
import { ITEM_BATTLE_FORMS, type ItemBattleFormToggle } from './itemBattleFormDefs';
import { evaluateFormula, validateFormula } from '../utils/formulaEvaluator';

/** 'item': an item's own activation, not a spell (data/itemBattleFormDefs.ts) */
export type BattleFormSource = 'spell' | 'feat' | 'campaign' | 'item';

export interface BattleFormDamage {
    dice?: number;
    die?: string;
    damageType?: string;
    modifier?: number;
}

export interface BattleFormStrike {
    ability?: string;
    baseType?: string;
    category?: string;
    damage?: BattleFormDamage;
    traits?: string[];
    /** Attack modifier of the form (the character's own may be higher: `ownIfHigher`, default true) */
    modifier?: number;
    range?: { increment: number; max?: number } | null;
    label?: string;
    predicate?: unknown;
    ownIfHigher?: boolean;
}

export interface BattleFormSkill {
    modifier: number;
    /** Default true: the character keeps their own modifier when higher (Pest Form Athletics -4 sets false) */
    ownIfHigher?: boolean;
}

export interface BattleFormSense {
    acuity?: string;
    range?: number;
}

export interface BattleFormTypeValue {
    type: string;
    value: number;
    /** Damage types the resistance does not cover (Devil Form: physical 5 except silver) */
    exceptions?: string[];
    /** The weakness/resistance doubles against these (Spirit Guide Form: non-magical) */
    doubleVs?: string[];
}

/** Raw override block of a `BattleForm` rule, also the shape of a bracket `value` */
export interface BattleFormOverrides {
    armorClass?: {
        modifier?: string | number;
        ignoreCheckPenalty?: boolean;
        ignoreSpeedReduction?: boolean;
        ignoreSpeedPenalty?: boolean;
        ownIfHigher?: boolean;
    };
    tempHP?: number | string;
    size?: string;
    traits?: string[];
    senses?: Record<string, BattleFormSense>;
    speeds?: Record<string, number>;
    skills?: Record<string, BattleFormSkill>;
    strikes?: Record<string, BattleFormStrike>;
    resistances?: Array<{ type: string | string[]; value: number | string; exceptions?: unknown }>;
    weaknesses?: Array<{ type: string | string[]; value: number | string }>;
    immunities?: Array<{ type: string | string[] }>;
}

export interface BattleFormRule {
    /** The rule applies only while the picks satisfy it (roll options `<rollOption>:<pick>`) */
    predicate?: unknown;
    brackets: Array<{ start: number; value: BattleFormOverrides }>;
    overrides: BattleFormOverrides;
    hasHands: boolean;
    canCast: boolean;
    ownUnarmed: boolean;
}

export interface BattleFormChoiceOption {
    /** Pick value stored in the selection (the string value, or `dragonType`-like key / label tail for object values) */
    key: string;
    /** Foundry label (usually a PF2E.* key); the UI localizes by key, this is the fallback */
    label?: string;
    /** Fields of an object value (Dragon Form: damageType, tradition, breathShape, saveType, dragonType) */
    data?: Record<string, string>;
    /** Lowest spell rank that offers the option (`{gte: ["parent:level", 2]}`: Devouring Dark Form's shark) */
    minRank?: number;
}

/** The rank an option's predicate asks of the spell (`parent:level`); undefined when it asks none. Other atoms of the predicate are not read */
function optionMinRank(predicate: unknown): number | undefined {
    for (const term of Array.isArray(predicate) ? predicate : []) {
        const gte = (term as { gte?: unknown } | null)?.gte;
        if (Array.isArray(gte) && gte[0] === 'parent:level' && typeof gte[1] === 'number') return gte[1];
    }
    return undefined;
}

export interface BattleFormChoice {
    /** Key of the pick in the selection: the ChoiceSet `flag`, or its `rollOption` when it has no flag */
    flag: string;
    rollOption?: string;
    options: BattleFormChoiceOption[];
}

/** `DamageDice` rule of the effect: extra dice on the form's Strikes (poison, persistent fire...) */
export interface BattleFormDamageDiceRule {
    /** Strike keys it applies to (`fangs-damage` -> `fangs`); undefined = every Strike of the form (`strike-damage`, the effect's own id) */
    strikes?: string[];
    predicate?: unknown;
    /** A number or a Foundry formula in the spell rank (`ternary(gte(@item.level, 5), 2, 1)`) */
    diceNumber: number | string;
    dieSize: string;
    /** Damage type, maybe a template on a pick (Dragon Form: the type of the breath) */
    damageType?: string;
    category?: string;
    /** Added on a critical hit only */
    critical: boolean;
    /** The user of the form takes the same damage as these dice (errata, Daemon Form: Ceustodaemon): they have their own roll */
    recoil?: boolean;
}

/** `Resistance` rule outside the BattleForm rule (Dragon Form tradition resistances, Vloriak acid): follows the picks */
export interface BattleFormResistanceRule {
    predicate?: unknown;
    types: string[];
    value: number | string;
}

/** `FlatModifier` rule of the effect: a bonus to the fly Speed, to the saves / AC against something, or flat extra damage of a Strike (`talon-damage`) */
export interface BattleFormFlatModifierRule {
    predicate?: unknown;
    selectors: string[];
    value: number | string;
    bonusType?: string;
    damageType?: string;
    category?: string;
}

/** `BaseSpeed` rule (Dragon Form: the Speeds of the chosen dragon) */
export interface BattleFormSpeedRule {
    predicate?: unknown;
    speed: string;
    value: number | string;
}

/** `Strike` rule: an unarmed attack the character gains with their own numbers (Devouring Dark Form's tentacle, a morph and not a battle form) */
export interface BattleFormOwnStrikeRule {
    predicate?: unknown;
    slug: string;
    label?: string;
    dice: number;
    die: string;
    damageType: string;
    traits: string[];
}

/** `CreatureSize` rule (Demon Form: the Kithangian is Large) */
export interface BattleFormSizeRule {
    predicate?: unknown;
    size: string;
}

/** `AdjustStrike` rule: a property every Strike of the form has (`silver`, `ghost-touch`) */
export interface BattleFormStrikePropertyRule {
    predicate?: unknown;
    value: string;
}

/** Key of the synthetic pick "tradition the spell was cast with": Foundry reads it from the parent spell, the sheet asks for it */
export const SPELL_TRADITION_FLAG = 'spellTradition';
export const NO_SPELL_TRADITION = 'no-tradition';
const TRADITIONS = ['arcane', 'divine', 'occult', 'primal'];
const PARENT_TRADITION_ATOM = 'parent:spellcasting:tradition:';

export interface BattleFormDef {
    /** Foundry `_id` of the effect item */
    id: string;
    /** Name without the "Spell Effect:" / "Effect:" prefix, e.g. "Animal Form (Bear)" */
    name: string;
    /** Name without the parenthetical variant: "Animal Form" */
    family: string;
    /** A vessel uses another spell's rules, with its own duration, rank and available shapes. */
    forestShape?: string;
    /** Parenthetical variant of the name: "Bear" */
    variant?: string;
    source: BattleFormSource;
    /** Item level of the effect = the spell rank it was made for (feats: the feat level) */
    rank: number;
    /** Published before the Remaster */
    legacy: boolean;
    duration?: { unit: string; value: number };
    rules: BattleFormRule[];
    /** Extra damage dice of the effect (resolved against rank and picks by `getBattleFormAtRank`) */
    damageDice: BattleFormDamageDiceRule[];
    /** Resistances of the effect that live outside the BattleForm rule */
    resistanceRules: BattleFormResistanceRule[];
    /** The other rules of the effect the sheet applies (see the types above), resolved against rank and picks by `getBattleFormAtRank` */
    flatModifiers: BattleFormFlatModifierRule[];
    speedRules: BattleFormSpeedRule[];
    ownStrikeRules: BattleFormOwnStrikeRule[];
    sizeRules: BattleFormSizeRule[];
    strikePropertyRules: BattleFormStrikePropertyRule[];
    choices: BattleFormChoice[];
    /** `RollOption` rules of the effect, templates resolved against the picks (Dragon Form: dragon-form:<dragonType>) */
    rollOptions: string[];
    /** Description text (plain) */
    description: string;
    /** Speeds switched on in the tab while in the form (only the item forms: Monolith Mantle's rotor) */
    toggles?: ItemBattleFormToggle[];
    /** Dictionary keys of the form's own warning lines (only the item forms) */
    noteKeys?: string[];
}

interface RawRule {
    key?: string;
    [field: string]: unknown;
}

interface RawBattleForm {
    _id: string;
    name: string;
    system: {
        level?: { value?: number };
        description?: { value?: string };
        rules?: RawRule[];
        duration?: { value?: number; unit?: string };
        publication?: { remaster?: boolean };
    };
}

/** "Spell Effect: Animal Form (Bear)" -> "Animal Form (Bear)" */
function baseName(name: string): string {
    return name.replace(/^(?:Spell )?Effect: /, '');
}

function splitName(name: string): { family: string; variant?: string } {
    const m = name.match(/^(.*?)\s*\(([^)]*)\)$/);
    return m ? { family: m[1], variant: m[2] } : { family: name };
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

function sourceOf(path: string): BattleFormSource {
    if (path.startsWith('spell-effects/')) return 'spell';
    if (path.startsWith('campaign-effects/')) return 'campaign';
    return 'feat';
}

function parseChoices(rules: RawRule[]): BattleFormChoice[] {
    const out: BattleFormChoice[] = [];
    for (const rule of rules) {
        if (rule.key !== 'ChoiceSet' || !Array.isArray(rule.choices)) continue;
        const flag = typeof rule.flag === 'string' ? rule.flag : typeof rule.rollOption === 'string' ? rule.rollOption : undefined;
        if (!flag) continue;
        const options: BattleFormChoiceOption[] = [];
        for (const c of rule.choices as Array<{ value?: unknown; label?: unknown; predicate?: unknown }>) {
            if (!c) continue;
            const label = typeof c.label === 'string' ? c.label : undefined;
            const minRank = optionMinRank(c.predicate);
            if (typeof c.value === 'string' || typeof c.value === 'number') {
                options.push({ key: String(c.value), ...(label ? { label } : {}), ...(minRank !== undefined ? { minRank } : {}) });
            } else if (c.value && typeof c.value === 'object') {
                const fields = Object.fromEntries(Object.entries(c.value as Record<string, unknown>).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
                const key = fields.dragonType ?? label?.split('.').pop()?.toLowerCase();
                if (key) options.push({ key, ...(label ? { label } : {}), data: fields });
            }
        }
        if (options.length === 0) continue;
        out.push({ flag, ...(typeof rule.rollOption === 'string' ? { rollOption: rule.rollOption } : {}), options });
    }
    // A rule that asks for the tradition of the parent spell (Dragon Form) gets a pick for it: "none" first, so nothing is invented
    if (rules.some(r => (r.key === 'Resistance' || r.key === 'DamageDice') && JSON.stringify(r.predicate ?? '').includes(PARENT_TRADITION_ATOM))) {
        out.push({ flag: SPELL_TRADITION_FLAG, options: [{ key: NO_SPELL_TRADITION }, ...TRADITIONS.map(key => ({ key }))] });
    }
    return out;
}

const asRuleList = (v: unknown): string[] => (Array.isArray(v) ? v : v === undefined ? [] : [v]).filter((x): x is string => typeof x === 'string');

/** `fangs-damage` -> `fangs`; `strike-damage` and the effect's own id (`{item|_id}-damage`) mean every Strike (undefined) */
function strikesOfSelector(selector: unknown): string[] | undefined {
    const list = asRuleList(selector);
    if (list.length === 0 || list.some(s => s === 'strike-damage' || s.startsWith('{item|'))) return undefined;
    return list.map(s => s.replace(/-damage$/, ''));
}

function parseDamageDice(rules: RawRule[]): BattleFormDamageDiceRule[] {
    return rules.filter(r => r?.key === 'DamageDice' && typeof r.dieSize === 'string' && (typeof r.diceNumber === 'number' || typeof r.diceNumber === 'string')).map(r => ({
        ...(strikesOfSelector(r.selector ?? r.selectors) ? { strikes: strikesOfSelector(r.selector ?? r.selectors) } : {}),
        ...(r.predicate !== undefined ? { predicate: r.predicate } : {}),
        diceNumber: r.diceNumber as number | string,
        dieSize: r.dieSize as string,
        ...(typeof r.damageType === 'string' ? { damageType: r.damageType } : {}),
        ...(typeof r.category === 'string' ? { category: r.category } : {}),
        critical: r.critical === true,
        ...(r.recoil === true ? { recoil: true } : {}),
    }));
}

function parseResistanceRules(rules: RawRule[]): BattleFormResistanceRule[] {
    return rules.filter(r => r?.key === 'Resistance' && (typeof r.value === 'number' || typeof r.value === 'string')).map(r => ({
        ...(r.predicate !== undefined ? { predicate: r.predicate } : {}),
        types: asRuleList(r.type),
        value: r.value as number | string,
    })).filter(r => r.types.length > 0);
}

const predicateOf = (r: RawRule): { predicate?: unknown } => (r.predicate !== undefined ? { predicate: r.predicate } : {});
const isValue = (v: unknown): v is number | string => typeof v === 'number' || typeof v === 'string';

function parseFlatModifiers(rules: RawRule[]): BattleFormFlatModifierRule[] {
    return rules.filter(r => r?.key === 'FlatModifier' && isValue(r.value) && asRuleList(r.selector ?? r.selectors).length > 0).map(r => ({
        ...predicateOf(r),
        selectors: asRuleList(r.selector ?? r.selectors),
        value: r.value as number | string,
        ...(typeof r.type === 'string' ? { bonusType: r.type } : {}),
        ...(typeof r.damageType === 'string' ? { damageType: r.damageType } : {}),
        ...(typeof r.damageCategory === 'string' ? { category: r.damageCategory } : {}),
    }));
}

function parseSpeedRules(rules: RawRule[]): BattleFormSpeedRule[] {
    return rules.filter(r => r?.key === 'BaseSpeed' && typeof r.selector === 'string' && isValue(r.value))
        .map(r => ({ ...predicateOf(r), speed: r.selector as string, value: r.value as number | string }));
}

interface RawStrikeDamage { base?: { damageType?: string; dice?: number; die?: string } }

function parseOwnStrikes(rules: RawRule[]): BattleFormOwnStrikeRule[] {
    return rules.filter(r => r?.key === 'Strike' && typeof r.slug === 'string' && !!(r.damage as RawStrikeDamage | undefined)?.base?.die).map(r => {
        const base = (r.damage as RawStrikeDamage).base!;
        return {
            ...predicateOf(r),
            slug: r.slug as string,
            ...(typeof r.label === 'string' ? { label: r.label } : {}),
            dice: base.dice ?? 1,
            die: base.die!,
            damageType: base.damageType ?? 'bludgeoning',
            traits: asRuleList(r.traits),
        };
    });
}

function parseSizeRules(rules: RawRule[]): BattleFormSizeRule[] {
    return rules.filter(r => r?.key === 'CreatureSize' && typeof r.value === 'string').map(r => ({ ...predicateOf(r), size: r.value as string }));
}

function parseStrikeProperties(rules: RawRule[]): BattleFormStrikePropertyRule[] {
    return rules.filter(r => r?.key === 'AdjustStrike' && r.mode === 'add' && typeof r.value === 'string').map(r => ({ ...predicateOf(r), value: r.value as string }));
}

function parseRule(raw: RawRule): BattleFormRule {
    const brackets = Array.isArray(raw.brackets) ? (raw.brackets as BattleFormRule['brackets']) : [];
    const { hasHands: overridesHands, ...overrides } = (raw.overrides ?? {}) as BattleFormOverrides & { hasHands?: boolean };
    return {
        ...(raw.predicate !== undefined ? { predicate: raw.predicate } : {}),
        brackets: [...brackets].sort((a, b) => a.start - b.start),
        overrides,
        // Foundry reads `hasHands` on the rule; two effects (Dragon Form among them) put it inside `overrides`: both count
        hasHands: raw.hasHands === true || overridesHands === true,
        canCast: raw.canCast === true,
        ownUnarmed: raw.ownUnarmed === true,
    };
}

let cache: BattleFormDef[] | undefined;

function toDef(raw: RawBattleForm, source: BattleFormSource): BattleFormDef | undefined {
    const rawRules = raw.system.rules ?? [];
    const rules = rawRules.filter(r => r?.key === 'BattleForm').map(parseRule);
    if (rules.length === 0) return undefined;
    const name = baseName(raw.name);
    const duration = raw.system.duration;
    return {
        id: raw._id,
        name,
        ...splitName(name),
        source,
        rank: raw.system.level?.value ?? 1,
        legacy: raw.system.publication?.remaster === false,
        ...(duration?.unit && duration.value !== undefined && duration.unit !== 'unlimited' && duration.value >= 0
            ? { duration: { unit: duration.unit, value: duration.value } } : {}),
        rules,
        damageDice: parseDamageDice(rawRules),
        resistanceRules: parseResistanceRules(rawRules),
        flatModifiers: parseFlatModifiers(rawRules),
        speedRules: parseSpeedRules(rawRules),
        ownStrikeRules: parseOwnStrikes(rawRules),
        sizeRules: parseSizeRules(rawRules),
        strikePropertyRules: parseStrikeProperties(rawRules),
        choices: parseChoices(rawRules),
        rollOptions: rawRules.filter(r => r?.key === 'RollOption' && typeof r.option === 'string').map(r => r.option as string),
        description: plainText(raw.system.description?.value ?? ''),
    };
}

/** The Foundry catalog of battle forms (spells, feats, campaigns) */
export function getBattleForms(): BattleFormDef[] {
    if (cache) return cache;
    const bundle = getGameData('getBattleForms').battleForms ?? {};
    const out: BattleFormDef[] = [];
    for (const { path } of library as Array<{ path: string }>) {
        const source = bundle[`./pf2e/${path}`]?.default as RawBattleForm | undefined;
        if (!source?._id) continue;
        const def = toDef(fixKnownBattleForm(source), sourceOf(path));
        if (def) out.push(def);
    }
    cache = out;
    return out;
}

let itemCache: BattleFormDef[] | undefined;

/** The battle forms of an item's own activation (data/itemBattleFormDefs.ts), kept out of the Foundry catalog */
export function getItemBattleForms(): BattleFormDef[] {
    itemCache ??= ITEM_BATTLE_FORMS.flatMap(raw => {
        const def = toDef(raw as unknown as RawBattleForm, 'item');
        return def ? [{ ...def, ...(raw.toggles ? { toggles: raw.toggles } : {}), ...(raw.noteKeys ? { noteKeys: raw.noteKeys } : {}) }] : [];
    });
    return itemCache;
}

export const FOREST_FORM = 'Darkened Forest Form';
const FOREST_PREFIX = 'darkened-forest:';

/** Reuse the corrected effects without duplicating them in the Foundry catalog or manual fallback. */
function forestShapes(): BattleFormDef[] {
    return getBattleForms().filter(d =>
        ['Pest Form', 'Animal Form', 'Elemental Form'].includes(d.family)
        || d.name === 'Monstrosity Form' || d.name === 'Aerial Form (Bat)' || d.name === 'Aerial Form (Bird)'
    ).map(d => ({
        ...d, id: FOREST_PREFIX + d.id, family: FOREST_FORM, forestShape: d.family,
        duration: { unit: 'minutes', value: 1 },
        choices: d.choices.map(c => c.flag === 'monstrosity-form'
            ? { ...c, options: c.options.filter(o => o.key === 'phoenix').slice(0, 1) } : c),
    }));
}

export function getBattleFormById(id: string): BattleFormDef | undefined {
    if (id.startsWith(FOREST_PREFIX)) return forestShapes().find(f => f.id === id);
    return getBattleForms().find(f => f.id === id) ?? getItemBattleForms().find(f => f.id === id);
}

/** The forms of one family ("Animal Form"), in catalog order: the variants a picker offers */
export function getBattleFormsByFamily(family: string): BattleFormDef[] {
    if (family === FOREST_FORM) return forestShapes();
    const forms = getBattleForms().filter(f => f.family === family);
    return forms.length > 0 ? forms : getItemBattleForms().filter(f => f.family === family);
}

/** Variant names of the forms ("Animal Form (Bear)" -> "Forma di Animale (Orso)"); creature names of the outer planes stay as they are (Babau, Vrock...) */
const VARIANT_IT: Record<string, string> = {
    Ape: 'Scimmia', Bear: 'Orso', Bull: 'Toro', Canine: 'Canide', Cat: 'Gatto', Crab: 'Granchio', Crocodile: 'Coccodrillo', Deer: 'Cervo',
    Frog: 'Rana', Orca: 'Orca', Seal: 'Foca', Shark: 'Squalo', Snake: 'Serpente',
    Ant: 'Formica', Beetle: 'Scarabeo', Centipede: 'Centopiedi', Mantis: 'Mantide', Scorpion: 'Scorpione', Spider: 'Ragno',
    Ankylosaurus: 'Anchilosauro', Brontosaurus: 'Brontosauro', Deinonychus: 'Deinonico', Stegosaurus: 'Stegosauro', Triceratops: 'Triceratopo', Tyrannosaurus: 'Tirannosauro',
    Bat: 'Pipistrello', Bird: 'Uccello', Pterosaur: 'Pterosauro', Wasp: 'Vespa',
    Air: 'Aria', Earth: 'Terra', Fire: 'Fuoco', Metal: 'Metallo', Water: 'Acqua', Wood: 'Legno',
    Arboreal: 'Arboreo', Flytrap: 'Dionea',
    'Monadic Deva': 'Deva Monadico', 'Movanic Deva': 'Deva Movanico',
};

/** Campaign forms with no translated item of their own (same pattern as «Forma di Elefante») */
const NAME_IT: Record<string, string> = {
    'Boar Form': 'Forma di Cinghiale', 'Tiger Form': 'Forma di Tigre',
    // the feat («Forma Furiosa», translations.ts) and the heritage («Kitsune del Vento Gelido») as already translated
    'Rampaging Form (Frozen Winds Kitsune)': 'Forma Furiosa (Kitsune del Vento Gelido)',
    // Monolith Mantle's activation, as the item's Italian text names it (equipment.it.json: «Attivazione—Carapace Litico»)
    'Lithic Carapace': 'Carapace Litico', 'Greater Lithic Carapace': 'Carapace Litico Superiore',
};

/**
 * Italian name of a form: the whole name when the content translations have it ("Elephant Form"), otherwise the translated
 * family plus the translated variant in brackets ("Forma di Animale (Orso)"). Unknown variants keep their English name.
 * Read on demand: the Italian bulk translations load after module start-up.
 */
export function getBattleFormNameIt(def: Pick<BattleFormDef, 'name' | 'family' | 'variant' | 'forestShape'>): string {
    const whole = NAME_IT[def.name] ?? getContentNameIt('spell', def.name) ?? getContentNameIt('feat', def.name);
    if (whole) return whole;
    const family = getContentNameIt('spell', def.forestShape ?? def.family) ?? getContentNameIt('feat', def.family) ?? def.family;
    return def.variant ? `${family} (${VARIANT_IT[def.variant] ?? def.variant})` : family;
}

/**
 * What the player has switched on: the form, the spell rank it was cast at, and the picks (`flag -> option key`).
 * The sheet view is computed from it (utils/battleFormView.ts); the stored state on the character comes with the tab.
 */
export interface BattleFormSelection {
    /** Foundry `_id` of the form's effect (BattleFormDef.id) */
    formId: string;
    rank: number;
    choices?: Record<string, string>;
    /** 'untamed-form': the Druid's focus spell (+2 status to attack when the character's own bonus is used) */
    source: 'spell' | 'untamed-form' | 'feat' | 'item';
    /** Source 'feat': English name of the feat or heritage that gives the form (data/featBattleForms.ts); absent in older states */
    grantedBy?: string;
}

// --- resolution -------------------------------------------------------------------------------------------------

export interface ResolvedBattleForm {
    ac?: { formula: string; ignoreCheckPenalty: boolean; ignoreSpeedReduction: boolean; ownIfHigher: boolean };
    tempHp?: number;
    size?: string;
    traits: string[];
    senses: Record<string, BattleFormSense>;
    speeds: Record<string, number>;
    skills: Record<string, BattleFormSkill>;
    strikes: Record<string, BattleFormStrike>;
    resistances: BattleFormTypeValue[];
    weaknesses: BattleFormTypeValue[];
    immunities: Array<{ type: string }>;
    /** Extra damage dice for the Strikes, with the picks and the rank applied (see `ResolvedDamageDice`) */
    damageDice: ResolvedDamageDice[];
    /** Flat extra damage of a Strike of the form (Deinonychus' talon: 1 persistent bleed; the unicorn's horn: 1 spirit) */
    flatDamage: ResolvedFlatDamage[];
    /** Bonuses to the saves or to the AC that hold only against something: the player switches them on */
    rollModifiers: ResolvedFormModifier[];
    /** Unarmed attacks gained with the character's own numbers */
    ownStrikes: BattleFormOwnStrikeRule[];
    /** Properties of every Strike of the form (`silver`, `ghost-touch`) */
    strikeProperties: string[];
    /** No BattleForm rule holds, only the character's own attack changes: a morph (Devouring Dark Form's tentacle), not a battle form */
    morph: boolean;
    hasHands: boolean;
    canCast: boolean;
    ownUnarmed: boolean;
}

export interface ResolvedFlatDamage {
    strike: string;
    value: number;
    damageType?: string;
    category?: string;
}

export interface ResolvedFormModifier {
    selectors: string[];
    bonus: number;
    bonusType: string;
    /** Roll atoms the player confirms (`item:trait:death`, `action:shove`) */
    conditions: string[];
    join?: 'or';
}

export interface ResolvedDamageDice {
    /** Strike keys; undefined = every Strike of the form */
    strikes?: string[];
    dice: number;
    die: string;
    damageType?: string;
    category?: string;
    /** On a critical hit only */
    critical: boolean;
    /** Target atoms (`target:condition:off-guard`) the dice depend on; empty = always. The sheet cannot know the target: it offers a switch */
    target: string[];
    /** The user of the form takes the same damage: a roll of its own */
    recoil?: boolean;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function clone<T>(v: T): T {
    return JSON.parse(JSON.stringify(v)) as T;
}

/** Foundry `mergeObject`: objects merge key by key, everything else (arrays included) is replaced */
function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
    for (const [key, value] of Object.entries(source)) {
        const current = target[key];
        target[key] = isPlainObject(value) && isPlainObject(current) ? deepMerge(current, value) : clone(value);
    }
    return target;
}

const TEMPLATE = /\{item\|flags\.pf2e\.rulesSelections\.([^.}]+)(?:\.([^}]+))?\}/g;

/** Pick of a ChoiceSet by its flag/rollOption key, with the option it names */
function pickedOption(def: BattleFormDef, flag: string, picks: Record<string, string>): BattleFormChoiceOption | undefined {
    const choice = def.choices.find(c => c.flag === flag || c.rollOption === flag);
    const key = picks[flag] ?? (choice ? picks[choice.flag] : undefined);
    return choice && key !== undefined ? choice.options.find(o => o.key === key) : undefined;
}

/** Resolves `{item|flags.pf2e.rulesSelections.<flag>[.<field>]}`; undefined while the pick is missing */
function resolveTemplate(text: string, def: BattleFormDef, picks: Record<string, string>): string | undefined {
    let unresolved = false;
    const out = text.replace(TEMPLATE, (_all, flag: string, field?: string) => {
        const option = pickedOption(def, flag, picks);
        const value = option ? (field ? option.data?.[field] : option.key) : undefined;
        if (value === undefined) unresolved = true;
        return value ?? '';
    });
    return unresolved ? undefined : out;
}

/** Roll options the picks set: `<rollOption>:<key>` per ChoiceSet, plus the effect's own RollOption rules */
export function battleFormRollOptions(def: BattleFormDef, picks: Record<string, string> = {}): Set<string> {
    const out = new Set<string>();
    for (const choice of def.choices) {
        const key = picks[choice.flag];
        if (key !== undefined && choice.rollOption && choice.options.some(o => o.key === key)) out.add(`${choice.rollOption}:${key}`);
    }
    for (const template of def.rollOptions) {
        const resolved = resolveTemplate(template, def, picks);
        if (resolved !== undefined) out.add(resolved);
    }
    // Tradition the spell was cast with (Foundry: `parent:spellcasting:tradition:<x>`); "none" or a missing pick adds nothing
    const tradition = picks[SPELL_TRADITION_FLAG];
    if (tradition && TRADITIONS.includes(tradition)) out.add(`${PARENT_TRADITION_ATOM}${tradition}`);
    return out;
}

/** Target atoms a predicate asks FOR (positive): the ones under `not` / `nor` are negated and counted by `negatedTargetAtoms` */
const targetAtoms = (predicate: unknown): string[] => {
    if (typeof predicate === 'string') return predicate.startsWith('target:') ? [predicate] : [];
    if (Array.isArray(predicate)) return predicate.flatMap(targetAtoms);
    if (isPlainObject(predicate)) return Object.entries(predicate).filter(([k]) => k !== 'not' && k !== 'nor').flatMap(([, v]) => targetAtoms(v));
    return [];
};

const negatedTargetAtoms = (predicate: unknown, negated = false): string[] => {
    if (typeof predicate === 'string') return negated && predicate.startsWith('target:') ? [predicate] : [];
    if (Array.isArray(predicate)) return predicate.flatMap(p => negatedTargetAtoms(p, negated));
    if (isPlainObject(predicate)) return Object.entries(predicate).flatMap(([k, v]) => negatedTargetAtoms(v, k === 'not' || k === 'nor' ? !negated : negated));
    return [];
};

/**
 * A rule predicate split in what the picks decide and what depends on the target (`target:condition:off-guard`,
 * `target:trait:animal`): the second part cannot be known on the sheet, so it only labels an optional switch.
 * A Strike of the form is an unarmed one, so the `unarmed` atom holds.
 */
function splitTargetPredicate(predicate: unknown, options: Set<string>): { holds: boolean; target: string[] } {
    const terms = Array.isArray(predicate) ? predicate : predicate === undefined || predicate === null ? [] : [predicate];
    const withUnarmed = new Set(options).add('unarmed');
    const target: string[] = [];
    let holds = true;
    for (const term of terms) {
        // The target is unknown: a die that asks for an atom to be ABSENT (`not target:...`) cannot be offered as "if the target is X", so it drops out
        if (negatedTargetAtoms(term).length > 0) { holds = false; continue; }
        const atoms = targetAtoms(term);
        if (atoms.length > 0) target.push(...atoms);
        else if (!predicateHolds(term, withUnarmed)) holds = false;
    }
    return { holds, target };
}

/** The predicates of BattleForm rules are lists of roll-option atoms, with the usual or/and/not/nor wrappers */
function predicateHolds(predicate: unknown, options: Set<string>): boolean {
    if (predicate === undefined || predicate === null) return true;
    if (typeof predicate === 'string') return options.has(predicate);
    if (Array.isArray(predicate)) return predicate.every(p => predicateHolds(p, options));
    if (isPlainObject(predicate)) {
        const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
        if ('and' in predicate) return list(predicate.and).every(p => predicateHolds(p, options));
        if ('or' in predicate) return list(predicate.or).some(p => predicateHolds(p, options));
        if ('not' in predicate) return !predicateHolds(predicate.not, options);
        if ('nor' in predicate) return !list(predicate.nor).some(p => predicateHolds(p, options));
    }
    return false;
}

/** A resistance/weakness value: a number, a numeric string, or a Foundry formula in the spell rank (`@item.level` = rank) */
function resolveTypeValue(raw: number | string | undefined, def: BattleFormDef, picks: Record<string, string>, rank: number): number | undefined {
    if (typeof raw === 'number') return Number.isNaN(raw) ? undefined : raw;
    if (typeof raw !== 'string') return undefined;
    const text = resolveTemplate(raw, def, picks) ?? raw;
    const plain = Number(text);
    if (text.trim() !== '' && !Number.isNaN(plain)) return plain;
    if (!isEvaluableFormula(text)) return undefined;
    const evaluated = Number(evaluateFormula(text, { item: { level: rank } }));
    return Number.isNaN(evaluated) ? undefined : evaluated;
}

/**
 * evaluateFormula never reports an error (it returns 0), so a text that is not a formula (an unresolved template such as
 * `{item|foo}`, a bare word) must be rejected beforehand or it would become a resistance of 0.
 */
function isEvaluableFormula(text: string): boolean {
    if (!validateFormula(text).valid) return false;
    // after the variables (`@item.level`) and the function names (`match(`, `when(`...) only numbers and operators may remain
    return !/[A-Za-z_]/.test(text.replace(/@[\w.]+/g, '1').replace(/\b[a-z]+(?=\()/gi, ''));
}

const asStringList = (v: unknown): string[] | undefined => {
    const list = (Array.isArray(v) ? v : typeof v === 'string' ? [v] : []).filter((x): x is string => typeof x === 'string');
    return list.length > 0 ? list : undefined;
};

function resolveTypeValues(
    list: Array<{ type: string | string[]; value?: number | string; exceptions?: unknown; doubleVs?: unknown }> | undefined,
    def: BattleFormDef, picks: Record<string, string>, rank: number,
): BattleFormTypeValue[] {
    const out: BattleFormTypeValue[] = [];
    for (const entry of list ?? []) {
        const types = Array.isArray(entry.type) ? entry.type : [entry.type];
        const value = resolveTypeValue(entry.value, def, picks, rank);
        if (value === undefined) continue;
        const exceptions = asStringList(entry.exceptions);
        const doubleVs = asStringList(entry.doubleVs);
        for (const type of types) {
            const resolved = resolveTemplate(type, def, picks);
            if (resolved !== undefined) out.push({ type: resolved, value, ...(exceptions ? { exceptions } : {}), ...(doubleVs ? { doubleVs } : {}) });
        }
    }
    return out;
}

/** Foundry sluggify for the keys of the senses: `lowLightVision` and `low-light-vision` are the same sense */
function sluggifySenseKey(key: string): string {
    return key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();
}

function normalizeSenses(senses: Record<string, BattleFormSense> | undefined): Record<string, BattleFormSense> {
    const out: Record<string, BattleFormSense> = {};
    for (const [key, sense] of Object.entries(senses ?? {})) out[sluggifySenseKey(key)] = sense;
    return out;
}

/** The effect's DamageDice for a rank and picks: dice of other options drop out, target-dependent ones are marked, an unresolved type drops the dice */
function resolveDamageDice(def: BattleFormDef, rank: number, picks: Record<string, string>, options: Set<string>): ResolvedDamageDice[] {
    const out: ResolvedDamageDice[] = [];
    for (const rule of def.damageDice) {
        const { holds, target } = splitTargetPredicate(rule.predicate, options);
        if (!holds) continue;
        const dice = resolveTypeValue(rule.diceNumber, def, picks, rank);
        if (dice === undefined || dice <= 0) continue;
        const damageType = rule.damageType !== undefined ? resolveTemplate(rule.damageType, def, picks) : undefined;
        if (rule.damageType !== undefined && damageType === undefined) continue;
        out.push({
            ...(rule.strikes ? { strikes: rule.strikes } : {}),
            dice,
            die: rule.dieSize,
            ...(damageType ? { damageType } : {}),
            ...(rule.category ? { category: rule.category } : {}),
            critical: rule.critical,
            target,
            ...(rule.recoil ? { recoil: true } : {}),
        });
    }
    return out;
}

/** Persistent damage the data forgets to mark («Damage 2d4 piercing plus 1 persistent bleed», Dinosaur Form) */
const PERSISTENT_FLAT_DAMAGE = new Set(['bleed']);

/** The conditions of a save / AC bonus: the terms of the predicate the picks do not decide (the others must hold). Null when a pick term fails */
function splitModifierPredicate(def: BattleFormDef, predicate: unknown, options: Set<string>): { conditions: string[]; join?: 'or' } | null {
    const isPick = (atom: string) => def.choices.some(c => c.rollOption && atom.startsWith(`${c.rollOption}:`));
    // Foundry writes `death` for the trait on one legacy effect
    const atomOf = (atom: string) => (atom === 'death' ? 'item:trait:death' : atom);
    const terms = Array.isArray(predicate) ? predicate : predicate === undefined ? [] : [predicate];
    const conditions: string[] = [];
    let join: 'or' | undefined;
    for (const term of terms) {
        if (typeof term === 'string') {
            if (!isPick(term)) conditions.push(atomOf(term));
            else if (!options.has(term)) return null;
        } else if (isPlainObject(term) && Array.isArray(term.or)) {
            conditions.push(...term.or.filter((a): a is string => typeof a === 'string').map(atomOf));
            join = 'or';
        } else if (!predicateHolds(term, options)) return null;
    }
    return { conditions, ...(join ? { join } : {}) };
}

/** The effect's FlatModifier rules for a rank and picks: the fly Speed bonus, the flat damage of a Strike and the optional bonuses */
function resolveFlatModifiers(def: BattleFormDef, rank: number, picks: Record<string, string>, options: Set<string>) {
    const flySpeed: number[] = [];
    const flatDamage: ResolvedFlatDamage[] = [];
    const rollModifiers: ResolvedFormModifier[] = [];
    for (const rule of def.flatModifiers) {
        const value = resolveTypeValue(rule.value, def, picks, rank);
        if (value === undefined || value === 0) continue;
        const optional = rule.selectors.filter(s => s === 'ac' || s === 'saving-throw');
        if (optional.length > 0) {
            const split = splitModifierPredicate(def, rule.predicate, options);
            if (split) rollModifiers.push({ selectors: optional, bonus: value, bonusType: rule.bonusType ?? 'untyped', ...split });
            continue;
        }
        if (!predicateHolds(rule.predicate, options)) continue;
        for (const selector of rule.selectors) {
            if (selector === 'fly-speed') flySpeed.push(value);
            else if (selector.endsWith('-damage')) {
                flatDamage.push({
                    strike: selector.replace(/-damage$/, ''), value,
                    ...(rule.damageType ? { damageType: rule.damageType } : {}),
                    ...(rule.category ?? (rule.damageType && PERSISTENT_FLAT_DAMAGE.has(rule.damageType)) ? { category: rule.category ?? 'persistent' } : {}),
                });
            }
        }
    }
    return { flySpeed: Math.max(0, ...flySpeed), flatDamage, rollModifiers };
}

/**
 * The form at a spell rank, for the given picks (`flag -> option key`). Only the highest bracket with `start <= rank`
 * applies; a rank under the first bracket gets the base overrides alone. Rules whose predicate the picks do not satisfy
 * are skipped (Aberrant Form without a pick resolves to nothing). Strikes, sizes and numbers are copies: the result can
 * be edited freely.
 */
export function getBattleFormAtRank(def: BattleFormDef, rank: number, picks: Record<string, string> = {}): ResolvedBattleForm {
    const options = battleFormRollOptions(def, picks);
    const merged: Record<string, unknown> = {};
    let hasHands = false;
    let canCast = false;
    let ownUnarmed = false;
    let applied = 0;
    for (const rule of def.rules) {
        if (!predicateHolds(rule.predicate, options)) continue;
        applied += 1;
        deepMerge(merged, rule.overrides as Record<string, unknown>);
        const bracket = [...rule.brackets].reverse().find(b => b.start <= rank);
        if (bracket) deepMerge(merged, bracket.value as Record<string, unknown>);
        hasHands ||= rule.hasHands;
        canCast ||= rule.canCast;
        ownUnarmed ||= rule.ownUnarmed;
    }
    const o = merged as BattleFormOverrides;
    const ac = o.armorClass;
    const tempHp = typeof o.tempHP === 'number' ? o.tempHP : undefined;
    const flat = resolveFlatModifiers(def, rank, picks, options);
    const speeds = { ...(o.speeds ?? {}) };
    for (const rule of def.speedRules) {
        if (!predicateHolds(rule.predicate, options)) continue;
        const value = resolveTypeValue(rule.value, def, picks, rank);
        if (value !== undefined && value > (speeds[rule.speed] ?? 0)) speeds[rule.speed] = value;
    }
    // Aerial Form at the 5th rank and higher: a status bonus to the fly Speed the form has
    if (speeds.fly !== undefined) speeds.fly += flat.flySpeed;
    const ownStrikes = def.ownStrikeRules.filter(r => predicateHolds(r.predicate, options));
    const size = def.sizeRules.find(r => predicateHolds(r.predicate, options))?.size ?? o.size;
    return {
        ...(ac && ac.modifier !== undefined ? {
            ac: {
                formula: String(ac.modifier),
                ignoreCheckPenalty: ac.ignoreCheckPenalty ?? true,
                ignoreSpeedReduction: ac.ignoreSpeedReduction ?? ac.ignoreSpeedPenalty ?? true,
                ownIfHigher: ac.ownIfHigher ?? false,
            },
        } : {}),
        ...(tempHp !== undefined ? { tempHp } : {}),
        ...(size ? { size } : {}),
        traits: o.traits ?? [],
        senses: normalizeSenses(o.senses),
        speeds,
        flatDamage: flat.flatDamage,
        rollModifiers: flat.rollModifiers,
        ownStrikes,
        strikeProperties: def.strikePropertyRules.filter(r => predicateHolds(r.predicate, options)).map(r => r.value),
        morph: applied === 0 && ownStrikes.length > 0,
        skills: o.skills ?? {},
        // A Strike with a predicate (Spirit Guide Form: claw OR jaws) exists only while the picks satisfy it
        strikes: Object.fromEntries(Object.entries(o.strikes ?? {}).filter(([, strike]) => predicateHolds(strike.predicate, options))),
        resistances: [
            ...resolveTypeValues(o.resistances, def, picks, rank),
            // Resistances outside the BattleForm rule: only while the picks satisfy their predicate (no pick, no resistance)
            ...resolveTypeValues(def.resistanceRules.filter(r => predicateHolds(r.predicate, options)).map(r => ({ type: r.types, value: r.value })), def, picks, rank),
        ],
        weaknesses: resolveTypeValues(o.weaknesses, def, picks, rank),
        immunities: (o.immunities ?? []).flatMap(i => (Array.isArray(i.type) ? i.type : [i.type]).map(type => ({ type }))),
        damageDice: resolveDamageDice(def, rank, picks, options),
        hasHands,
        canCast,
        ownUnarmed,
    };
}
