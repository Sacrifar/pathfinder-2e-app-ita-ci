import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { parseFeatChoices } from '../utils/featChoiceParsing';
import { getFeatById } from '../data/pf2e-loader';
import { applyFeatSelection } from '../utils/featSelection';
import { getChoiceOptions } from '../utils/featChoiceOptions';
import { parseGrantedItems } from '../utils/featChoiceParsing';
import { INNATE_SPELL_SOURCES } from '../data/innateSpellSources';
import { getItemRuleChoices } from '../utils/itemRuleChoices';

const OUT = (process.env.AUDIT_OUT ?? 'audit-out') + '/ancestry-raw.json';
const fighter = classes.find(c => c.name === 'Fighter')!.id;
const strip = (s: string) => (s || '').replace(/<[^>]+>/g, ' ').replace(/@\w+\[[^\]]*\](\{([^}]*)\})?/g, '$2').replace(/\s+/g, ' ');

function mk(over: Partial<Character>): Character {
    return { ...createEmptyCharacter(), classId: fighter, level: 20, abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 }, ...over } as Character;
}
function view(c: Character): Record<string, string> {
    const o: Record<string, unknown> = { ...c };
    delete o.feats; delete o.id;
    const out: Record<string, string> = {};
    for (const k of Object.keys(o)) out[k] = JSON.stringify(o[k]);
    return out;
}
function diff(a: Character, b: Character): string[] {
    const va = view(a), vb = view(b);
    return Array.from(new Set([...Object.keys(va), ...Object.keys(vb)])).filter(k => va[k] !== vb[k]);
}

/** First option of each heritage ChoiceSet, stored as heritageChoices (flag -> value) */
function firstHeritagePicks(rules: any[]): Record<string, string> | undefined {
    const out: Record<string, string> = {};
    for (const c of getItemRuleChoices(rules)) out[c.flag] = c.options[0];
    return Object.keys(out).length ? out : undefined;
}
/** Add a feat the way the UI does, picking the first option of every ChoiceSet (as the archetype harness does) */
function addFeatFirstOption(ch: Character, f: any, lvl: number): Character {
    const cs = parseFeatChoices(f).filter(c => c.minLevel === undefined || ch.level >= c.minLevel);
    const choices: Record<string, string> = {};
    cs.forEach((c, i) => {
        let opts: any[] = [];
        try { opts = getChoiceOptions(c, ch, choices) as any[]; } catch { /* ignore */ }
        if (opts.length) choices[`${f.id}_${c.flag}_${i}`] = String(typeof opts[0] === 'string' ? opts[0] : opts[0].value);
    });
    return applyFeatSelection(ch, { feat: f, source: 'ancestry', slotType: 'ancestry', level: lvl, choices: Object.keys(choices).length ? choices : undefined, grantedItems: parseGrantedItems(f) }, 99) || ch;
}

type Exp = Record<string, string>;
function expectations(text: string, rules: any[]): Exp {
    const e: Exp = {};
    const rk = (k: string, f?: (r: any) => boolean) => rules.filter(r => r.key === k && (!f || f(r)));
    if (rk('Sense').length) e.sense = 'Sense rule';
    else if (/\b(darkvision|low-light vision|scent|tremorsense|echolocation)\b/i.test(text) && /\b(you (gain|have|can see)|gain(s)?)\b/i.test(text)) e.sense = 'text';
    if (rk('BaseSpeed').length) e.speed = 'BaseSpeed rule';
    else if (rk('FlatModifier', r => /speed/.test(String(r.selector))).length) e.speed = 'FlatModifier speed';
    else if (/\b(gain|have) an? (fly|swim|climb|burrow) Speed|your Speed (increases|is increased)|Speed increases by/i.test(text)) e.speed = 'text';
    if (rk('Resistance').length) e.resistance = 'Resistance rule';
    else if (/\bresistance (to|of|equal)|you (gain|have) resistance|resistance \d/i.test(text)) e.resistance = 'text';
    if (/innate (spell|cantrip)|as an? (arcane |divine |occult |primal )?innate/i.test(text)) e.innate = 'text';
    if (rk('FlatModifier', r => r.selector === 'hp' || r.selector === 'hp-per-level').length || rk('ActiveEffectLike', r => /hitPoints|ancestryhp/.test(String(r.path))).length) e.hp = 'rule';
    else if (/(maximum )?Hit Points (increase|by)|you gain (an additional )?\d+ (additional )?Hit Points|your maximum Hit Points/i.test(text)) e.hp = 'text';
    if (rk('ActiveEffectLike', r => /system\.skills\.[^.]+\.rank|proficiencies/.test(String(r.path))).length) e.prof = 'ActiveEffectLike rank';
    else if (/(become|are|be) (trained|expert) in|you('re| are) trained in|trained in (the )?[\w ]+ skill/i.test(text)) e.prof = 'text';
    if (rk('GrantItem', r => /Compendium\.pf2e\.feats/.test(String(r.uuid))).length) e.grantFeat = 'GrantItem feat';
    else if (/you (also )?gain the [\w' -]+ (skill )?feat/i.test(text)) e.grantFeat = 'text';
    if (rk('FlatModifier', r => r.selector !== 'hp' && !/speed/.test(String(r.selector)) && !(r.predicate && r.predicate.length)).length) e.flat = 'FlatModifier unconditional';
    if (rk('ChoiceSet').length) e.choice = 'ChoiceSet';
    if (rk('CreatureSize').length) e.size = 'CreatureSize';
    return e;
}

describe('ancestry audit', () => {
    it('runs', () => {
        const ancByName = new Map(ancestries.map(a => [a.name.toLowerCase(), a]));
        const ancNames = ancestries.map(a => a.name.toLowerCase());
        const heritages = getHeritages();
        const human = ancByName.get('human')!;
        const results: any[] = [];

        for (const h of heritages) {
            const anc = h.ancestrySlug
                ? (ancestries.find(a => (a as any).slug === h.ancestrySlug || a.id === h.ancestrySlug || a.name.toLowerCase() === String(h.ancestrySlug).toLowerCase()) ?? human)
                : human;
            const base = recalculateCharacter(mk({ ancestryId: anc.id }));
            let withH = base; let err: string | undefined; try { withH = recalculateCharacter(mk({ ancestryId: anc.id, heritageId: h.id, heritageChoices: firstHeritagePicks(h.rules || []) })); } catch (e) { err = String(e).slice(0, 80); }
            const exp = expectations(strip(h.description), h.rules || []);
            results.push({ kind: 'heritage', err, name: h.name, id: h.id, ancestrySlug: h.ancestrySlug, ancFound: anc.name, exp, changed: diff(base, withH),
                innateRegistered: !!INNATE_SPELL_SOURCES[h.id], choices: (h.rules || []).filter((r: any) => r.key === 'ChoiceSet').length,
                ruleKeys: Array.from(new Set((h.rules || []).map((r: any) => r.key))) });
        }

        for (const a of ancestries) {
            const c = recalculateCharacter(mk({ ancestryId: a.id, level: 1 }));
            const raw: any = a;
            results.push({ kind: 'ancestry', name: a.name, id: a.id, hpData: raw.hitPoints ?? raw.hp, speedData: a.speed, calcHp: c.hitPoints.max, calcSpeed: c.speed, senses: c.senses, vision: raw.vision, size: raw.size, langs: c.languages, boosts: raw.boosts, flaws: raw.flaws, keys: Object.keys(raw) });
        }

        const feats = getFeats().filter(f => f.category === 'ancestry');
        for (const f of feats) {
            const traits = f.traits.map(t => t.toLowerCase());
            const ancTrait = traits.find(t => ancNames.includes(t));
            const anc = ancTrait ? ancByName.get(ancTrait)! : human;
            let heritageId: string | undefined;
            if (!ancTrait) {
                const vh = heritages.find(h => h.ancestrySlug === null && traits.includes(h.name.toLowerCase().replace(/ heritage$/, '')));
                if (vh) heritageId = vh.id;
            }
            const lvl = Math.max(1, Math.min(20, f.level));
            const baseC = mk({ ancestryId: anc.id, heritageId, level: lvl });
            const base = recalculateCharacter(baseC);
            let withF = base; let err: string | undefined; try { withF = recalculateCharacter(addFeatFirstOption(recalculateCharacter(baseC), f, lvl)); } catch (e) { err = String(e).slice(0, 80); }
            const text = strip(f.rawDescription || f.description);
            const exp = expectations(text, f.rules || []);
            const changed = diff(base, withF);
            const grantedFeatsAdded = (withF.feats || []).length - (err ? 0 : 1);
            let parsedChoices = -1;
            try { parsedChoices = parseFeatChoices(f as any).length; } catch { parsedChoices = -2; }
            results.push({ kind: 'feat', err, name: f.name, id: f.id, rawId: f.rawId, level: f.level, traits, ancTrait, exp, changed, grantedFeatsAdded,
                innateRegistered: !!(INNATE_SPELL_SOURCES[f.rawId || ''] || INNATE_SPELL_SOURCES[f.id]),
                choiceSets: (f.rules || []).filter((r: any) => r.key === 'ChoiceSet').length, parsedChoices,
                ruleKeys: Array.from(new Set((f.rules || []).map((r: any) => r.key))) });
        }
        fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
        expect(results.length).toBeGreaterThan(100);
    }, 900000);
});

describe('ancestry grants', () => {
    it('static GrantItem resolution through applyFeatSelection', () => {
        const human = ancestries.find(a => a.name === 'Human')!;
        const out: any[] = [];
        for (const f of getFeats().filter(x => x.category === 'ancestry')) {
            const gi = parseGrantedItems(f as any);
            if (!gi.length) continue;
            const ancTrait = f.traits.map(t => t.toLowerCase()).find(t => ancestries.some(a => a.name.toLowerCase() === t));
            const anc = ancestries.find(a => a.name.toLowerCase() === ancTrait) ?? human;
            const lvl = Math.max(1, Math.min(20, f.level));
            const base = mk({ ancestryId: anc.id, level: lvl });
            let res: Character | null = null; let err: string | undefined;
            try { res = applyFeatSelection(base, { feat: f as any, source: 'ancestry', slotType: 'ancestry', level: lvl, grantedItems: gi }, 0); } catch (e) { err = String(e).slice(0, 80); }
            const added = (res?.feats || []).filter(x => x.source === 'bonus');
            out.push({ name: f.name, uuids: gi.map(g => g.uuid), types: gi.map(g => g.type), added: added.map(a => a.featId), resolved: added.map(a => !!getFeatById(a.featId)), err });
        }
        fs.writeFileSync(OUT.replace('ancestry-raw', 'ancestry-grants'), JSON.stringify(out, null, 1));
        expect(out.length).toBeGreaterThan(10);
    }, 600000);
});

describe('ancestry choices', () => {
    it('ChoiceSet options are offered', () => {
        const human = ancestries.find(a => a.name === 'Human')!;
        const out: any[] = [];
        for (const f of getFeats().filter(x => x.category === 'ancestry')) {
            if (!(f.rules || []).some((r: any) => r.key === 'ChoiceSet')) continue;
            const ancTrait = f.traits.map(t => t.toLowerCase()).find(t => ancestries.some(a => a.name.toLowerCase() === t));
            const anc = ancestries.find(a => a.name.toLowerCase() === ancTrait) ?? human;
            const ch = recalculateCharacter(mk({ ancestryId: anc.id, level: Math.max(1, Math.min(20, f.level)) }));
            let parsed: any[] = []; let err: string | undefined;
            try { parsed = parseFeatChoices(f as any); } catch (e) { err = String(e).slice(0, 60); }
            const detail = parsed.map(c => { let n = -1; try { n = getChoiceOptions(c, ch, {}).length; } catch { n = -2; } return { flag: c.flag, type: c.type, n }; });
            const csRaw = (f.rules || []).filter((r: any) => r.key === 'ChoiceSet').map((r: any) => (typeof r.choices === 'string' ? r.choices : Array.isArray(r.choices) ? 'array' + r.choices.length : JSON.stringify(r.choices).slice(0, 90)));
            out.push({ name: f.name, id: f.rawId, nCS: csRaw.length, csRaw, parsed: detail, err });
        }
        fs.writeFileSync(OUT.replace('ancestry-raw', 'ancestry-choices'), JSON.stringify(out, null, 1));
        expect(out.length).toBeGreaterThan(10);
    }, 600000);
});
