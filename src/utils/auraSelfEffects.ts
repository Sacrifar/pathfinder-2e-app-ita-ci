/**
 * Foundry `Aura` rules applied to the creature that emanates the aura.
 *
 * An `Aura` rule lists `effects` (uuids of effect items). In Foundry an effect whose `affects` is not "enemies" has
 * `includesSelf` true by default (data/module/rules/rule-element/aura.ts), so it also applies to the aura's own creature:
 * Aura of Life gives the champion the void resistance and the saving throw bonus as well, Aura Junction (Air) the +10 ft
 * Speed to the kineticist. The sheet does not model positions or allies, so the effect's rules are turned into ordinary
 * rules of the aura's source, with a predicate the sheet can decide:
 *   - the aura's own predicate and the effect's predicate (the atoms the sheet understands: toggles, junctions, feats...);
 *   - an aura without an activatable atom (a bare roll option such as `champions-aura`, or no predicate at all) gets the
 *     situational toggle `self:effect:<aura slug>`, so it is never always on;
 *   - condition atoms (`not self:condition:unconscious`) and roll options set by the source itself are dropped: the
 *     situational panel would otherwise list the unconscious condition under the aura.
 * `activeRules.ts` calls this for every `Aura` rule of an active source (feat, heritage, class feature, worn item...).
 *
 * Only effects whose rules the sheet fully applies are derived (FlatModifier, Resistance, Weakness, Immunity,
 * FastHealing, BaseSpeed, Sense): an effect with a rule the sheet ignores (TempHP, AdjustModifier, RollTwice...) would be
 * applied in part, so it stays out (`AuraSelfDerivation.skipped` says why). The effects that hand-written code already covers
 * are listed in AURA_SELF_COVERED_ELSEWHERE.
 */

import { getAuraEffect } from '../data/auraEffects';
import { effectBaseName } from '../data/effectLibrary';
import { classifyAtom } from './situationalToggles';

/** Rule keys of an effect item that the sheet applies */
const APPLIED_KEYS = new Set(['FlatModifier', 'Resistance', 'Weakness', 'Immunity', 'FastHealing', 'BaseSpeed', 'Sense', 'DamageDice']);

/**
 * `DamageAlteration` that raises the die faces of a DamageDice rule of the same effect (Blazing Banner / Knave's Standard, greater and major): folded into the
 * dice rule by deriveAuraSelfRules (`dieSize`), so it does not make the effect partial. Any other alteration does.
 */
const isDiceFacesUpgrade = (r: Record<string, unknown>): boolean => r.key === 'DamageAlteration' && r.property === 'dice-faces' && r.mode === 'upgrade';

/**
 * `GrantItem` that gives a condition only to Deros (The Hollow Star: «Deros in the bright light ... become stupefied 1», predicate `self:trait:dero`):
 * no Player Core ancestry is a Dero, so the rule never reaches a character of the sheet and does not make the effect partial.
 */
const isDeroOnlyGrant = (r: Record<string, unknown>): boolean => r.key === 'GrantItem' && JSON.stringify(r.predicate) === '["self:trait:dero"]';

/**
 * Conditions of the item's text that the effect's own rules do not carry (the effect is a plain critical DamageDice), as a roll atom the player confirms:
 * Knave's Standard «critically succeeds with a Strike against an off-guard target».
 */
const AURA_SELF_EXTRA_PREDICATE: ReadonlyMap<string, string> = new Map([["Effect: Knave's Standard", 'target:condition:off-guard']]);
/** Presentation-only rules: ignored, they do not make an effect partial */
const PRESENTATION_KEYS = new Set(['Note', 'TokenEffectIcon', 'TokenLight', 'TokenMark']);

/**
 * Effects an aura would give the creature itself but that the sheet already has from hand-written code (applying them here too
 * would list the same row twice): Enlightened Presence (featSupplementRules: +2 status to Will against mental effects),
 * Lantern (the Thaumaturge lantern aura: classFeatureChoices `initiate-benefit-lantern`, own toggle),
 * Victor's Wreath and Mirrored Aegis (Exemplar ikons: exemplarImmanence.ts).
 */
export const AURA_SELF_COVERED_ELSEWHERE: ReadonlySet<string> = new Set([
    'Effect: Enlightened Presence', 'Effect: Lantern', "Effect: Victor's Wreath", 'Effect: Mirrored Aegis',
    // Primal Aegis: la formula legge il modificatore di Saggezza dell'origine; su di se' lo applica gia' druidGaps.ts
    'Effect: Primal Aegis',
]);

/**
 * Effects whose text does not reach the creature itself even though the Foundry rule says `includesSelf` by default.
 * Hopeful Athamaru: «grants any ally ...», and in Player Core you are not your own ally.
 */
export const AURA_SELF_EXCLUDED: ReadonlyMap<string, string> = new Map([
    ['Effect: Hopeful Athamaru', 'the text grants it to allies, not to yourself (Player Core)'],
]);

interface AuraRule { slug?: unknown; predicate?: unknown; effects?: unknown; [k: string]: unknown }
interface AuraEffectRef { uuid?: unknown; affects?: unknown; includesSelf?: unknown; predicate?: unknown; save?: unknown; [k: string]: unknown }

export interface AuraSelfDerivation {
    /** Rules to add to the aura's source: the effect's rules with the combined predicate, and the effect (Foundry name) each comes from */
    rules: Array<{ rule: Record<string, unknown>; effect: string; /** aura slug + effect uuid + rule index: the same aura given by two sources (Overwatch Dedication, Wide Overwatch) has the same key */ key: string }>;
    /** Names of the effects those rules come from (Foundry names, "Effect: Aura of Life") */
    effectNames: string[];
    /** Effects the aura lists but that do not reach the sheet, with the reason */
    skipped: Array<{ effect: string; reason: string }>;
    /** The situational toggle added because the aura had no activatable predicate, when it did */
    toggle?: string;
}

const flat = (predicate: unknown): unknown[] => (predicate === undefined || predicate === null ? [] : Array.isArray(predicate) ? predicate : [predicate]);

/** Atoms the sheet can decide or turn into a per-roll condition (everything else is a roll option set by the source itself) */
const DECIDABLE_ATOM = /^(?:junction:|feat:|feature:|class:|heritage:|ancestry:|self:ancestry:|background:|self:trait:|skill:|target:|origin:|action:|item:|self:shield:|armor:|self:armored$|hands-free:)/;

function keepAtom(atom: string): boolean {
    if (atom.includes('{')) return false;
    if (classifyAtom(atom) === 'condition') return false;
    return classifyAtom(atom) !== 'roll' || DECIDABLE_ATOM.test(atom);
}

/** The part of a predicate the sheet understands; undefined when nothing of it is left (or a node cannot be split) */
function sanitize(node: unknown): unknown {
    if (typeof node === 'string') return keepAtom(node) ? node : undefined;
    if (Array.isArray(node)) {
        const kept = node.map(sanitize).filter(n => n !== undefined);
        return kept.length > 0 ? kept : undefined;
    }
    if (!node || typeof node !== 'object') return undefined;
    const rec = node as Record<string, unknown>;
    if ('not' in rec) {
        const inner = sanitize(rec.not);
        return inner === undefined ? undefined : { not: inner };
    }
    for (const op of ['or', 'and', 'nor'] as const) {
        if (!(op in rec)) continue;
        const parts = flat(rec[op]);
        const kept = parts.map(sanitize);
        // An alternative that cannot be decided cannot be dropped alone: the whole node goes
        return kept.length > 0 && kept.every(k => k !== undefined) ? { [op]: kept } : undefined;
    }
    for (const op of ['gte', 'gt', 'lte', 'lt'] as const) {
        if (!(op in rec)) continue;
        const operands = flat(rec[op]);
        return operands.every(o => typeof o === 'number' || o === 'self:level') ? node : undefined;
    }
    return undefined;
}

function leafAtoms(node: unknown, out: string[] = [], negated = false): string[] {
    if (typeof node === 'string') { if (!negated) out.push(node); return out; }
    if (Array.isArray(node)) { node.forEach(n => leafAtoms(n, out, negated)); return out; }
    if (node && typeof node === 'object') {
        const rec = node as Record<string, unknown>;
        if ('not' in rec || 'nor' in rec) leafAtoms(rec.not ?? rec.nor, out, true);
        else for (const k of ['or', 'and']) if (k in rec) leafAtoms(rec[k], out, negated);
    }
    return out;
}

/**
 * Auras of items that reach their bearer (`includesSelf`) with no activation, choice or condition: the bearer is always within the emanation, so the
 * effect is always on while the item is worn/invested (no «aura» toggle). Reviewed one by one against the item text:
 *   - `demons-knot`: «Creatures within 30 feet ... take a -1 status penalty to Will saves» (the Activate is another effect, +2 Intimidation);
 *   - `the-hollow-star`: «Any creature within the bright light ... gains a +1 item bonus to Occultism checks» (it always sheds light; the Activate is about Aklo).
 * The others stay behind the toggle: the banners (the Commander's choice), Forge Warden / Shield of the Unified Legion (raised shield), Shadowpiercer (roll
 * condition), Standard of the Primeval Howl (`includesSelf: false`: the bearer has the item's own +1).
 */
export const ALWAYS_ON_SELF_AURAS: ReadonlySet<string> = new Set(['demons-knot', 'the-hollow-star']);

/** The predicate holds an atom the player can switch (a toggle, a raised shield): the aura is never always on */
function hasActivation(predicate: unknown[]): boolean {
    return leafAtoms(predicate).some(a => classifyAtom(a) === 'toggle' || a === 'self:shield:raised');
}

/** `parent:tag:<tag>` (or its negation): decided by the tags the aura adds to the effect, not by the sheet */
const isParentTag = (p: unknown): boolean =>
    (typeof p === 'string' && p.startsWith('parent:tag:')) || (!!p && typeof p === 'object' && typeof (p as { not?: unknown }).not === 'string' && ((p as { not: string }).not).startsWith('parent:tag:'));

/** The rule's top-level `parent:tag:` atoms hold for these tags (a rule that needs a tag the aura does not add is not part of this aura) */
function parentTagsHold(predicate: unknown, tags: ReadonlySet<string>): boolean {
    return flat(predicate).every(p => {
        if (typeof p === 'string' && p.startsWith('parent:tag:')) return tags.has(p.slice('parent:tag:'.length));
        if (isParentTag(p)) return !tags.has(((p as { not: string }).not).slice('parent:tag:'.length));
        return true;
    });
}

function dedupe(list: unknown[]): unknown[] {
    const seen = new Set<string>();
    return list.filter(p => { const key = JSON.stringify(p); if (seen.has(key)) return false; seen.add(key); return true; });
}

/**
 * What `@item.level` reads in an effect the aura transmits. Foundry (actor/base.ts): the effect takes `aura.level` when the `Aura` rule
 * declares one, otherwise its own level; an aura carried by an effect item defaults to that effect's level (rule-element/aura.ts).
 * The kineticist gates declare `level: "@actor.level"` (the creature that emanates the aura), so the formula reads the character level.
 * Returns the text to put where `@item.level` stands, or undefined when the declared level is a formula the sheet cannot resolve
 * (only the effects that read `@item.level` are then left out: see deriveAuraSelfRules). A number written as text ("1") is a number.
 */
export function auraEffectLevel(aura: AuraRule, source: { kind: string; level?: number }, effectLevel: number): string | undefined {
    const declared = aura.level;
    if (typeof declared === 'number' && Number.isFinite(declared)) return String(Math.trunc(declared));
    if (typeof declared === 'string' && declared.trim()) {
        const text = declared.trim();
        if (text === '@actor.level') return text;
        return /^[+-]?\d+(?:\.\d+)?$/.test(text) ? String(Math.trunc(Number(text))) : undefined;
    }
    if (source.kind === 'effect' && typeof source.level === 'number' && Number.isFinite(source.level)) return String(Math.trunc(source.level));
    return String(effectLevel);
}

/** Why an effect of the aura does not reach the creature itself, or undefined when it does */
function skipReason(effect: AuraEffectRef, item: ReturnType<typeof getAuraEffect>): string | undefined {
    const affects = typeof effect.affects === 'string' ? effect.affects : 'all';
    const includesSelf = typeof effect.includesSelf === 'boolean' ? effect.includesSelf : affects !== 'enemies';
    if (!includesSelf) return affects === 'enemies' ? 'affects enemies' : 'includesSelf false';
    if (effect.save) return 'the effect asks a saving throw';
    if (!item) return 'effect not in the game data';
    if (AURA_SELF_COVERED_ELSEWHERE.has(item.name)) return 'covered by hand-written code';
    if (AURA_SELF_EXCLUDED.has(item.name)) return AURA_SELF_EXCLUDED.get(item.name);
    const unsupported = [...new Set(item.rules.filter(r => !isDiceFacesUpgrade(r) && !isDeroOnlyGrant(r)).map(r => String(r.key)).filter(k => !APPLIED_KEYS.has(k) && !PRESENTATION_KEYS.has(k)))];
    if (unsupported.length > 0) return `rule not applied by the sheet: ${unsupported.join(', ')}`;
    if (!item.rules.some(r => APPLIED_KEYS.has(String(r.key)))) return 'no rule to apply';
    const text = JSON.stringify(item.rules);
    if (/@item\.(?!level\b)|\{item\||origin/.test(text.replace(/@item\.level\b/g, ''))) return 'formula reads the origin of the effect';
    return undefined;
}

/**
 * The rules an `Aura` rule gives to its own creature.
 * @param aura the Foundry `Aura` rule element
 * @param source the item that carries it (`level`: the effect's own level when the source is an effect, the default level of its aura)
 * @param activeEffectNames base names of the effects switched on from the effect library: those already apply, so they are not repeated
 */
export function deriveAuraSelfRules(aura: AuraRule, source: { slug: string; kind: string; level?: number }, activeEffectNames: ReadonlySet<string> = new Set()): AuraSelfDerivation {
    const out: AuraSelfDerivation = { rules: [], effectNames: [], skipped: [] };
    const slug = typeof aura.slug === 'string' && aura.slug ? aura.slug : source.slug;
    for (const effect of (Array.isArray(aura.effects) ? aura.effects : []) as AuraEffectRef[]) {
        const item = getAuraEffect(effect?.uuid);
        const label = item?.name ?? String(effect?.uuid ?? '?');
        // Magic banners carry two Aura rules: one valid when the banner is not the Commander's chosen one (`not magical-commanders-banner:<slug>`:
        // it holds for whoever carries it, Commander or not: that is the one applied here) and one for the Commander's choice (same effect:
        // skipped, or the bearer would get it twice). The Commander's own banner (class feature, Glorious Banner) is covered by hand-written code.
        const bannerText = JSON.stringify([aura.predicate, effect?.predicate]);
        const carriedBanner = /\{"not":"magical-commanders-banner:/.test(bannerText);
        const reason = /banner/.test(bannerText) && !carriedBanner
            ? "needs a Commander's banner (not modelled)"
            : skipReason(effect ?? {}, item);
        const itemLevel = item ? auraEffectLevel(aura, source, item.level) : undefined;
        // A level the sheet cannot resolve only matters to the effects that read @item.level
        const levelUnresolved = !!item && itemLevel === undefined && /@item\.level\b/.test(JSON.stringify(item.rules));
        if (reason || !item || levelUnresolved) { out.skipped.push({ effect: label, reason: reason ?? (item ? 'aura level formula the sheet cannot resolve' : 'effect not in the game data') }); continue; }
        if (activeEffectNames.has(effectBaseName(item.name))) { out.skipped.push({ effect: label, reason: 'already switched on from the effect library' }); continue; }
        const base = dedupe([...flat(sanitize(aura.predicate)), ...flat(sanitize(effect.predicate))]);
        // The bearer is always inside their own emanation: an aura of a permanent item with no activation, choice or condition is simply on
        const alwaysOn = ALWAYS_ON_SELF_AURAS.has(slug) && base.length === 0;
        const toggle = hasActivation(base) || alwaysOn ? undefined : `self:effect:${slug}`;
        if (toggle) out.toggle = toggle;
        // Tags the aura adds to the effect (`alterations`: other-tags): the greater banners tell the shared effect which rule is theirs (`parent:tag:<tag>`)
        const tags = new Set<string>();
        for (const alt of (Array.isArray(effect.alterations) ? effect.alterations : []) as Array<Record<string, unknown>>) {
            if (alt?.property === 'other-tags' && alt.mode === 'add' && typeof alt.value === 'string') tags.add(alt.value);
        }
        item.rules.forEach((rule, index) => {
            if (!APPLIED_KEYS.has(String(rule.key))) return;
            if (!parentTagsHold(rule.predicate, tags)) return;
            const text = itemLevel === undefined ? JSON.stringify(rule) : JSON.stringify(rule).replace(/@item\.level\b/g, itemLevel);
            const own = JSON.parse(text) as Record<string, unknown>;
            if (rule.key === 'DamageDice') {
                // The greater / major banner raises the die faces (DamageAlteration dice-faces upgrade, its own parent tag): folded into the dice rule of the same slug
                const faces = item.rules.filter(r => isDiceFacesUpgrade(r) && r.slug === rule.slug && parentTagsHold(r.predicate, tags)).map(r => Number(r.value)).filter(Number.isFinite);
                if (faces.length > 0) own.dieSize = `d${Math.max(...faces)}`;
                // Persistent dice are a reminder on the roll, never part of the total (situationalEffects.readDamageDice)
                if (own.category === 'persistent') own.persistentReminder = true;
            }
            const extra = AURA_SELF_EXTRA_PREDICATE.get(item.name);
            const predicate = dedupe([...(toggle ? [toggle] : []), ...base, ...(rule.key === 'DamageDice' && extra ? [extra] : []), ...flat(own.predicate).filter(p => !isParentTag(p))]);
            out.rules.push({ rule: { ...own, ...(predicate.length > 0 ? { predicate } : {}) }, effect: item.name, key: `${slug}|${String(effect.uuid)}|${index}` });
        });
        out.effectNames.push(item.name);
    }
    return out;
}
