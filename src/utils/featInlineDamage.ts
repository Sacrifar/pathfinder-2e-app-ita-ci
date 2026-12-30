/**
 * The damage of a feat's own activity that a `DamageDice` rule on `{item|id}-inline-damage` changes with the level (lotto H4, L16): Pummeling Whirlpool «Each creature … takes 8d6
 * bludgeoning damage … At 17th level, the damage increases to 11d6» (`diceNumber: 3` when `self:level` ≥ 17). The description shows the base 8d6; this is the line of the detail
 * of the feat that says what the sheet's level makes of it, and `descriptionWithLevelDamage` puts the same dice in the inline roll of the description (lotto I2). Only a rule with a plain `diceNumber` and a predicate the sheet decides; the base comes from the first
 * `@Damage[NdS[type]]` of the description.
 */
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeatById, getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { buildRuleFlags, buildSheetFacts, evaluateSheetPredicate, factsForRule, foundrySlug, getActiveRules, type ActiveRule } from './activeRules';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { listFeatDailyPicks } from './featDailyPicks';
import { evaluateRuleNumber,resolveSelectionRef } from './ruleValues';
import { replaceFoundryAnnotation } from './pf2eAnnotationParser';
import { DAMAGE_TYPE_IT_MAP } from '../data/damageTypes';
import { formatDistance } from './formatDistance';

const BASE_DAMAGE = /@Damage\[\s*(\d+)d(\d+)\[([a-z-]+)/i;

/** The rule is one this module reads (the K16 detector asks the same): a `DamageDice` on `<feat>-inline-damage` with a plain number of dice and a level or sheet predicate */
export function featInlineDamageRead(rule: Record<string, unknown>): boolean {
    if (rule.key !== 'DamageDice' || typeof rule.diceNumber !== 'number') return false;
    const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).filter((s): s is string => typeof s === 'string');
    if (selectors.length === 0 || !selectors.every(s => s === '{item|id}-inline-damage')) return false;
    // only the atoms the sheet decides (a level comparison, `self:`…)
    return !JSON.stringify(rule.predicate ?? '').match(/"(?:target|action|item|origin):/);
}

/** The dice the level (the sheet) adds to the inline roll of the feat's own description: the sum of the `-inline-damage` `diceNumber` of its rules that pass */
function inlineDamageExtraDice(character: Character, data: Pick<LoadedFeat, 'id' | 'rawId' | 'name'>): number {
    const facts = buildSheetFacts(character);
    let extra = 0;
    for (const ar of getActiveRules(character, ['DamageDice'])) {
        if (ar.source.kind !== 'feat' || (ar.source.id !== data.id && ar.source.id !== data.rawId && foundrySlug(ar.source.name) !== foundrySlug(data.name))) continue;
        if (!featInlineDamageRead(ar.rule as Record<string, unknown>)) continue;
        if (ar.rule.predicate !== undefined && evaluateSheetPredicate(ar.rule.predicate, factsForRule(facts, ar)) !== 'pass') continue;
        extra += Number(ar.rule.diceNumber);
    }
    return extra;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The alterations of the inline roll (lotto I2): `DamageAlteration` rules on `<feat>-inline-damage` (number of dice, faces, damage type)
// ---------------------------------------------------------------------------------------------------------------------------------------------

const ALTER_MODES: Record<string, ReadonlySet<string>> = {
    'dice-number': new Set(['add', 'upgrade', 'downgrade', 'override']),
    'dice-faces': new Set(['add', 'upgrade', 'downgrade', 'override']),
    'damage-type': new Set(['override']),
};
const CATEGORY_WORDS = new Set(['persistent', 'splash', 'precision']);
const PASS = { gte: [1, 0] };
const FAIL = { gte: [0, 1] };

const selectorsOf = (rule: Record<string, unknown>): string[] => {
    const raw = rule.selectors ?? rule.selector;
    return (Array.isArray(raw) ? raw : [raw]).filter((s): s is string => typeof s === 'string');
};

/** The atoms of a predicate (strings), through `or` / `and` / `not` / `nor` and the comparisons (whose operands are listed apart) */
function predicateAtoms(predicate: unknown, atoms: string[] = [], operands: string[] = []): { atoms: string[]; operands: string[] } {
    if (typeof predicate === 'string') atoms.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => predicateAtoms(p, atoms, operands));
    else if (predicate && typeof predicate === 'object') {
        for (const [op, v] of Object.entries(predicate as Record<string, unknown>)) {
            if (['gte', 'gt', 'lte', 'lt'].includes(op) && Array.isArray(v)) v.forEach(x => { if (typeof x === 'string') operands.push(x); });
            else predicateAtoms(v, atoms, operands);
        }
    }
    return { atoms, operands };
}

/**
 * The rule is one `descriptionWithLevelDamage` reads (the K16 detector asks the same): a `DamageAlteration` of the dice number, the faces or the damage type of a roll named `<slug>-inline-damage`
 * (the feat's own, `{item|id}`, or another feat's by its slug), whose predicate holds only atoms the sheet decides (the level, the Cursebound value, `feature:` / `feat:` / class / ancestry,
 * the feat's own toggle, and the facts of the roll itself: `item:slug:` and `damage:type|category:`) and whose value the sheet can compute (a number, a formula of the level, a damage type or the pick of the feat).
 * `ownOptions`: the roll options the source feat's own rules define (a toggle it shows in the situational panel).
 */
export function featInlineAlterationRead(rule: Record<string, unknown>, ownOptions: ReadonlySet<string> = new Set(), sourceSlug = ''): boolean {
    if (rule.key !== 'DamageAlteration' || typeof rule.property !== 'string' || !(ALTER_MODES[rule.property]?.has(String(rule.mode ?? 'add')))) return false;
    const selectors = selectorsOf(rule);
    if (selectors.length === 0 || !selectors.every(s => s.endsWith('-inline-damage') && s !== 'inline-damage' && !s.startsWith('{') === !s.startsWith('{item|id}'))) return false;
    const { atoms, operands } = predicateAtoms(rule.predicate);
    if (!operands.every(o => /^\d+$/.test(o) || o === 'self:level' || o === 'self:condition:cursebound')) return false;
    if (!atoms.every(a => /^(?:feature|feat|class|ancestry|heritage):/.test(a) || /^item:slug:/.test(a) || /^damage:(?:type|category):/.test(a) || ownOptions.has(a) || (sourceSlug !== '' && a.startsWith(`${sourceSlug}:`)))) return false;
    const value = rule.value;
    if (rule.property === 'damage-type') return typeof value === 'string' && (DAMAGE_TYPE_IT_MAP[value] !== undefined || /^\{item\|flags\.system\.rulesSelections\./.test(value));
    return typeof value === 'number' || (typeof value === 'string' && !value.includes('{') && !/@actor\.conditions\.(?!cursebound\.value)/.test(value) && evaluateRuleNumber(value, LEVEL_20) !== undefined);
}
const LEVEL_20 = { ...createEmptyCharacter(), level: 20 } as Character;

/** The predicate of a rule for ONE roll of the description: the facts of the roll itself (the item's slug, the damage type and category of that part) decided, the rest left to the sheet */
function predicateForRoll(predicate: unknown, ctx: { itemSlug: string; types: string[] }): unknown {
    if (typeof predicate === 'string') {
        let m: RegExpMatchArray | null;
        if ((m = predicate.match(/^item:slug:(.+)$/))) return m[1] === ctx.itemSlug ? PASS : FAIL;
        if ((m = predicate.match(/^damage:type:(.+)$/))) return ctx.types.includes(m[1]) ? PASS : FAIL;
        if ((m = predicate.match(/^damage:category:(.+)$/))) return ctx.types.includes(m[1]) ? PASS : FAIL;
        return predicate;
    }
    if (Array.isArray(predicate)) return predicate.map(p => predicateForRoll(p, ctx));
    if (predicate && typeof predicate === 'object') {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(predicate as Record<string, unknown>)) out[k] = ['gte', 'gt', 'lte', 'lt'].includes(k) ? v : predicateForRoll(v, ctx);
        return out;
    }
    return predicate;
}

/** A top-level split (not inside `[]` / `()`) */
function splitTop(text: string, sep: string): string[] {
    const out: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of text) {
        if (ch === '[' || ch === '(') depth++;
        else if (ch === ']' || ch === ')') depth--;
        if (ch === sep && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out;
}

const combine = (mode: string, current: number, value: number): number =>
    mode === 'upgrade' ? Math.max(current, value) : mode === 'downgrade' ? Math.min(current, value) : mode === 'override' ? value : current + value;

/**
 * The description of a feat the character HAS with the inline rolls (`@Damage[8d6[bludgeoning]]`) at what the sheet says (lotto I2): the dice a `DamageDice` of the feat adds at the level (Pummeling
 * Whirlpool: 11d6 from level 17), and the number of dice, the faces and the damage type a `DamageAlteration` on `<feat>-inline-damage` sets (`featInlineAlterationRead`).
 * Works on the raw text (English or Italian), before the annotation parser turns it into the text the player reads; a roll an alteration changes is written as plain dice (its `{label}` goes, it would
 * still say the old text). A feat that is not owned, or has no rule that applies, comes back unchanged. `feat` is the sheet entry or the catalog feat (slug or Foundry `_id`).
 */
export function descriptionWithLevelDamage(html: string, character: Character, feat: Pick<CharacterFeat, 'featId'>): string {
    if (!html || !html.includes('@Damage[')) return html;
    const data = getFeatById(feat.featId);
    if (!data) return html;
    const itemSlug = foundrySlug(data.name);
    const own = (ar: ActiveRule) => ar.source.kind === 'feat' && (ar.source.id === data.id || ar.source.id === data.rawId || foundrySlug(ar.source.name) === itemSlug);
    const rules = getActiveRules(character, ['DamageDice', 'DamageAlteration']).filter(ar => {
        if (ar.source.kind !== 'feat') return false;
        const r = ar.rule as Record<string, unknown>;
        if (r.key === 'DamageDice') return own(ar) && featInlineDamageRead(r);
        return selectorsOf(r).some(s => (s === '{item|id}-inline-damage' ? own(ar) : s === `${itemSlug}-inline-damage`))
            && featInlineAlterationRead(r, featOwnOptions(ar.source.name), foundrySlug(ar.source.name));
    });
    // un conteggio di dadi che dipende solo dal livello («(ceil(@actor.level / 2))d4») si scrive già calcolato, ma solo per un talento che il personaggio ha
    // Con effetto: un talento sopra il livello del PG non fa calcolare i dadi (invariante del builder)
    const ownedFeat = characterHasEffectiveFeatId(character, data.id) || (!!data.rawId && characterHasEffectiveFeatId(character, data.rawId));
    if (rules.length === 0 && !ownedFeat) return html;
    // Whirling Throw: a distance in feet, expressed in terms of the character's
    // ability modifier. Leave dice and other inline rolls alone.
    if (ownedFeat) html = html.replace(/\[\[\/r ((?:[\d()+* -]|@actor\.abilities\.\w+\.mod)+)(?:\]\] feet| #feet\]\]\{[^}]+\})/g,
        (tag, formula: string) => {
            const feet = evaluateRuleNumber(formula, character);
            if (feet === undefined) return tag;
            return tag.endsWith(' feet') ? `${feet} feet` : formatDistance(feet, 'it');
        });
    const facts = buildSheetFacts(character);
    const flags = buildRuleFlags(character, undefined, facts);
    let firstTag = true;
    let touched = false;
    const out = replaceFoundryAnnotation(html, 'Damage', (content, label) => {
        const isFirst = firstTag;
        firstTag = false;
        const [formulaPart, ...options] = splitTop(content, '|');
        let changed = false;
        let leveled = false;
        const parts = splitTop(formulaPart, ',').map(part => {
            // «(ceil(@actor.level / 2))d4» has no type bracket (Kobold Breath's type is the benefactor's), «8d6[bludgeoning]» has one
            const m = /^([\s\S]*?)(?:\[([^\]]*)\])?(\s*)$/.exec(part);
            const body = m ? m[1].trim() : '';
            // «(ceil(@actor.level/2)d8)[bludgeoning]» (Tremor) has the dice inside the outer parentheses
            const inner = body.startsWith('(') && body.endsWith(')') ? body.slice(1, -1) : '';
            const balanced = (s: string) => { let d = 0; for (const ch of s) { if (ch === '(') d++; else if (ch === ')') d--; if (d < 0) return false; } return d === 0; };
            // (Rouse the Forest's Fury «(…d10+9)»: a flat bonus after the faces stays as it is)
            const DIE = /^([\s\S]*?)d(\d+)(\s*\+\s*\d+)?\s*$/;
            const die = m ? (inner && balanced(inner) ? DIE.exec(inner) : null) ?? DIE.exec(body) : null;
            if (!m || !die) return part;
            const typed = m[2] !== undefined;
            const types = (m[2] ?? '').split(',').map(x => x.trim().toLowerCase());
            if (types.includes('healing')) return part;
            let count = die[1].trim();
            let faces = Number(die[2]);
            let typeText = m[2] ?? '';
            let n: number | undefined = /^\d+$/.test(count) ? Number(count) : undefined;
            const current = () => n ?? (n = evaluateRuleNumber(count, character, {}, { flags }));
            // (un tiro con un'etichetta `{…}` non si calcola: l'etichetta è il testo che il giocatore legge, e riscrivendo il tiro andrebbe persa)
            if (ownedFeat && n === undefined && label === undefined && LEVEL_ONLY_FORMULA.test(count)) {
                const v = current();
                // i dadi sono un numero intero: «(@actor.level/2)+2» al 13° è 8d6 (per difetto, come dice il talento)
                const whole = v !== undefined && Number.isFinite(v) ? Math.floor(v) : 0;
                if (whole >= 1) { n = whole; count = String(whole); changed = true; leveled = true; } else n = undefined;
            }
            for (const ar of rules) {
                const r = ar.rule as Record<string, unknown>;
                if (r.predicate !== undefined && evaluateSheetPredicate(predicateForRoll(r.predicate, { itemSlug, types }), factsForRule(facts, ar)) !== 'pass') continue;
                if (r.key === 'DamageDice') {
                    // the dice a rule adds to the roll of the activity count once: on the first roll
                    const cur = current();
                    if (isFirst && cur !== undefined) { n = cur + Number(r.diceNumber); count = String(n); changed = true; }
                } else if (r.property === 'damage-type') {
                    const value = resolveSelectionRef(r.value, ar.selections as Record<string, unknown>);
                    if (typeof value === 'string' && DAMAGE_TYPE_IT_MAP[value] !== undefined) {
                        typeText = [...(m[2] ?? '').split(',').map(x => x.trim()).filter(x => CATEGORY_WORDS.has(x.toLowerCase())), value].join(',');
                        changed = true;
                    }
                } else if (r.property === 'dice-faces') {
                    const v = evaluateRuleNumber(r.value, character, ar.selections as Record<string, unknown>, { flags });
                    if (v !== undefined) { faces = combine(String(r.mode ?? 'add'), faces, v); changed = true; }
                } else {
                    const cur = current();
                    const v = evaluateRuleNumber(r.value, character, ar.selections as Record<string, unknown>, { flags });
                    if (cur !== undefined && v !== undefined) { n = combine(String(r.mode ?? 'add'), cur, v); count = String(n); changed = true; }
                }
            }
            return `${count}d${faces}${die[3] ?? ''}${typed || typeText ? `[${typeText}]` : ''}${m[3]}`;
        });
        if (!changed) return `@Damage[${content}]${label !== undefined ? `{${label}}` : ''}`;
        touched = true;
        // il numero calcolato dice già «ogni N livelli»: la frase che segue il tiro non lo ripete (marcatore tolto sotto)
        return `@Damage[${[parts.join(','), ...options].join('|')}]${leveled ? LEVELED_MARK : ''}`;
    });
    if (!touched) return html;
    const stripped = out.replace(new RegExp(`${LEVELED_MARK}([^@]{0,160})`, 'g'), (_m, tail: string) => stripPerLevelPhrase(tail, itemSlug));
    return stripped.split(LEVELED_MARK).join('');
}

const ENERGY_TRAITS: ReadonlySet<string> = new Set(['acid', 'cold', 'electricity', 'fire', 'sonic']);

/** The damage type a feat's `DamageAlteration` on `<action>-inline-damage` gives the roll of an action it does not own (Versatile Mutation: Spit Ambient Magic), once the player picked it */
export function pickedActionDamageType(character: Character, actionName: string): string | undefined {
    const selector = `${foundrySlug(actionName)}-inline-damage`;
    for (const ar of getActiveRules(character, ['DamageAlteration'])) {
        const r = ar.rule as Record<string, unknown>;
        if (ar.source.kind !== 'feat' || r.property !== 'damage-type' || r.predicate !== undefined || !selectorsOf(r).includes(selector)) continue;
        const value = resolveSelectionRef(r.value, ar.selections as Record<string, unknown>);
        // a saved pick the panel does not offer (an energy never chosen on the feat) changes nothing
        const flag = typeof r.value === 'string' ? /rulesSelections\.(\w+)\}/.exec(r.value)?.[1] : undefined;
        const offered = listFeatDailyPicks(character).find(p => p.flag === flag);
        if (typeof value === 'string' && DAMAGE_TYPE_IT_MAP[value] !== undefined && (!offered || offered.options.includes(value))) return value;
    }
    return undefined;
}

/**
 * The text of an action the character HAS with the dice of its inline rolls worked out at the sheet's level (Spit Ambient Magic: «((1+floor((@actor.level -2)/4))d6)[piercing]» is 3d6 at 10th).
 * Only a dice count that depends on the level alone (`LEVEL_ONLY_FORMULA`) in a roll with no `{label}`; anything else, and a count below 1, stays as the data writes it. The caller decides
 * which actions it is for (each one is read case by case: a healing roll or a roll with a label is not touched here).
 */
export function actionWithLevelDamage(html: string | undefined, character: Character): string | undefined {
    if (!html || !html.includes('@Damage[')) return html;
    const flags = buildRuleFlags(character, undefined, buildSheetFacts(character));
    return replaceFoundryAnnotation(html, 'Damage', (content, label) => {
        const unchanged = `@Damage[${content}]${label !== undefined ? `{${label}}` : ''}`;
        if (label !== undefined) return unchanged;
        const [formulaPart, ...options] = splitTop(content, '|');
        let changed = false;
        const parts = splitTop(formulaPart, ',').map(part => {
            const m = /^([\s\S]*?)(?:\[([^\]]*)\])?(\s*)$/.exec(part);
            const body = m ? m[1].trim() : '';
            const inner = body.startsWith('(') && body.endsWith(')') ? body.slice(1, -1) : '';
            const balanced = (s: string) => { let d = 0; for (const ch of s) { if (ch === '(') d++; else if (ch === ')') d--; if (d < 0) return false; } return d === 0; };
            const DIE = /^([\s\S]*?)d(\d+)(\s*\+\s*\d+)?\s*$/;
            const die = m ? (inner && balanced(inner) ? DIE.exec(inner) : null) ?? DIE.exec(body) : null;
            if (!m || !die || (m[2] ?? '').split(',').some(type => type.trim().toLowerCase() === 'healing')) return part;
            const count = die[1].trim();
            if (!LEVEL_ONLY_FORMULA.test(count)) return part;
            const value = evaluateRuleNumber(count, character, {}, { flags });
            const whole = value !== undefined && Number.isFinite(value) ? Math.floor(value) : 0;
            if (whole < 1) return part;
            changed = true;
            return `${whole}d${die[2]}${die[3] ?? ''}${m[2] !== undefined ? `[${m[2]}]` : ''}${m[3]}`;
        });
        return changed ? `@Damage[${[parts.join(','), ...options].join('|')}]` : unchanged;
    });
}

/** The action's text with its first roll of the picked type, and the trait of an energy type («it can deal that damage type instead and adds that trait to the action») */
export function actionWithPickedDamageType(html: string | undefined, traits: string[], character: Character, actionName: string): { html: string | undefined; traits: string[] } {
    const type = html?.includes('@Damage[') ? pickedActionDamageType(character, actionName) : undefined;
    if (!html || !type) return { html, traits };
    return {
        // the first bracket of the first roll is its damage type
        html: html.replace(/(@Damage\[[^[\]]*\[)[a-z-]+(\])/, `$1${type}$2`),
        traits: ENERGY_TRAITS.has(type) && !traits.includes(type) ? [...traits, type] : traits,
    };
}

const LEVELED_MARK = '\u0001';
/** «danni ogni 2 livelli che possiedi» / «damage for every 2 levels you have» right after a roll: the phrase the computed dice already include */
const PER_LEVEL_PHRASE = /(\s+(?:danni|damage|Punti Ferita|Hit Points))?\s+(?:for\s+(?:every|each)|per\s+ogni|ogni)\s+(?:\w+\s+)?(?:levels?|livell[oi])(?:\s+(?:you\s+have|che\s+(?:possiedi|hai)))?/i;
/** Life's Blood: the formula already has the rise past 10th level (max(3, floor((level-4)/2)) = 3 at 10th, +1 every 2 levels), so the sentence that repeats it goes */
const LIFES_BLOOD_EXTRA = /,\s+(?:plus an additional 1d6 Hit Points for every 2 levels you have beyond 10th|più 1d6 Punti Ferita aggiuntivi ogni 2 livelli oltre il 10°)/i;
function stripPerLevelPhrase(tail: string, itemSlug: string): string {
    // Life's Blood first: its sentence is found in the whole tail, not only in the first words
    if (itemSlug === 'lifes-blood') {
        const noExtra = tail.replace(LIFES_BLOOD_EXTRA, '');
        if (noExtra !== tail) return noExtra;
    }
    // only the first words after the roll: the phrase must belong to it
    const head = tail.slice(0, 60);
    const rest = tail.slice(60);
    const cut = head.replace(PER_LEVEL_PHRASE, '$1');
    if (cut !== head) return cut + rest;
    return tail;
}

/** Un conteggio di dadi che dipende solo dal livello dell'attore (floor/ceil/max/min, numeri, operatori): il livello della scheda lo calcola */
const LEVEL_ONLY_FORMULA = /^(?=[^@]*@actor\.level)(?:[\d\s()+\-*/.,]|@actor\.level|floor|ceil|max|min|round|ternary|gte|gt|lte|lt|eq)+$/;

/** The roll options the rules of the feat `name` define (its own toggles) */
export function featOwnOptions(name: string): ReadonlySet<string> {
    const feat = getFeats().find(f => f.name === name);
    return new Set(((feat?.rules ?? []) as Record<string, unknown>[]).filter(r => r.key === 'RollOption' && typeof r.option === 'string').map(r => r.option as string));
}

export function featDamageNotes(character: Character, feat: Pick<CharacterFeat, 'featId'>, t: (key: string) => string, language: string): string[] {
    const data = getFeatById(feat.featId);
    if (!data) return [];
    const base = BASE_DAMAGE.exec(data.rawDescription ?? '');
    if (!base) return [];
    const extra = inlineDamageExtraDice(character, data);
    if (extra === 0) return [];
    // the type word of a rule's slug (not the damage of a spell: the scan of localizeSpellDamage is for spell data), from the damage-type table
    const slug = base[3].toLowerCase();
    const type = language === 'it' ? DAMAGE_TYPE_IT_MAP[slug] ?? slug : slug;
    return [t('feats.inlineDamageAtLevel').replace('{dice}', `${Number(base[1]) + extra}d${base[2]}`).replace('{type}', type)];
}
