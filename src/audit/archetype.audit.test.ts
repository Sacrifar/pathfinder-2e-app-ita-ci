/* Audit harness (archetype / multiclass / free archetype). Produces a raw JSON report; asserts nothing. */
import { describe, it, expect } from 'vitest';
import { writeFileSync, mkdirSync } from 'fs';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getAllFeatSlotsUpToLevel } from '../utils/levelingSchedule';
import {
    isArchetypeDedication, getArchetypeNameFromDedication, isFeatOfArchetype,
    canSelectFeatWithDedicationConstraint, recalculateDedicationTracking, getActiveDedicationConstraint,
} from '../utils/archetypeDedication';
import { isFeatAvailableForCharacter } from '../utils/featAvailability';
import { parseFeatChoices, getChoiceOptions, parseGrantedItems } from '../utils/featChoices';
import { calculateDedicationAdditionalChoices } from '../utils/dedicationAnalyzer';
import { applyFeatSelection } from '../utils/featSelection';
import { removeDedicationAndArchetypeFeats } from '../utils/archetypeDedication';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const cls = (n: string) => classes.find(c => c.name === n)!;
const all = getFeats();

type FeatSpec = { f: LoadedFeat; level: number; slot?: string; choices?: Record<string, string> };

function mk(className: string, level: number, feats: FeatSpec[] = [], over: Partial<Character> = {}): Character {
    const ab = { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 };
    return {
        ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: cls(className).id, level, abilityScores: ab,
        feats: feats.map(x => ({ featId: x.f.rawId || x.f.id, level: x.level, source: 'class', slotType: x.slot ?? 'class', choices: x.choices ? Object.values(x.choices) : undefined, choiceMap: x.choices })),
        ...over,
    } as unknown as Character;
}
function flatten(o: unknown, p = '', out: Record<string, string> = {}): Record<string, string> {
    if (o === null || o === undefined) { out[p] = String(o); return out; }
    if (Array.isArray(o)) { out[p + '#len'] = String(o.length); o.forEach((v, i) => flatten(v, `${p}[${i}]`, out)); return out; }
    if (typeof o === 'object') { for (const [k, v] of Object.entries(o)) flatten(v, p ? `${p}.${k}` : k, out); return out; }
    out[p] = String(o); return out;
}
function diff(a: Character, b: Character, skipFeatId: string[]): string[] {
    const s2 = (c: Character) => {
        const { feats, ...rest } = c as Character & { feats: Character['feats'] };
        return { ...rest, featIds: (feats || []).map(f => f.featId).filter(i => !skipFeatId.includes(i)).sort() };
    };
    const fa = flatten(s2(a)), fb = flatten(s2(b));
    const keys = new Set([...Object.keys(fa), ...Object.keys(fb)]);
    const d: string[] = [];
    for (const k of keys) if (fa[k] !== fb[k]) d.push(k);
    return d;
}

const archetypeFeats = all.filter(f => f.traits.some(t => t.toLowerCase() === 'archetype'));
const dedications = archetypeFeats.filter(isArchetypeDedication);
const report: Record<string, unknown> = {};

describe('archetype audit', () => {
    it('A. flow checks', () => {
        const flow: string[] = [];
        report.counts = { archetypeFeats: archetypeFeats.length, dedications: dedications.length, categories: [...new Set(archetypeFeats.map(f => f.category))] };
        const noFA = getAllFeatSlotsUpToLevel(20, { freeArchetype: false } as never, cls('Fighter').id).filter(s => s.type === 'archetype');
        const FA = getAllFeatSlotsUpToLevel(20, { freeArchetype: true } as never, cls('Fighter').id).filter(s => s.type === 'archetype').map(s => s.level);
        flow.push(`FA slots off=${noFA.length} on=${FA.join(',')}`);
        const nonArch = archetypeFeats.filter(f => f.category !== 'class');
        flow.push(`archetype-trait feats with category!=class: ${nonArch.length} ${[...new Set(nonArch.map(f => f.category))].join(',')}`);
        const badDed: string[] = [];
        for (const d of dedications) {
            const arch = getArchetypeNameFromDedication(d.name);
            const own = archetypeFeats.filter(f => !isArchetypeDedication(f) && f.prerequisites.some(p => p.toLowerCase().includes(d.name.toLowerCase())));
            const bad = own.filter(f => !isFeatOfArchetype(f, arch));
            if (bad.length) badDed.push(`${d.name}: ${bad.length}/${own.length} dependents not recognised (e.g. ${bad.slice(0, 2).map(f => f.name).join('; ')})`);
            if (!d.traits.some(t => t.toLowerCase().replace(/-/g, ' ') === arch.replace(/-/g, ' '))) badDed.push(`${d.name}: archetype name "${arch}" not among traits [${d.traits.join(',')}]`);
        }
        report.dedicationMembership = badDed;
        const falsePos: string[] = [];
        const nonArchFeats = all.filter(f => !f.traits.some(t => t.toLowerCase() === 'archetype'));
        for (const d of dedications) {
            const arch = getArchetypeNameFromDedication(d.name);
            const hits = nonArchFeats.filter(f => isFeatOfArchetype(f, arch));
            if (hits.length) falsePos.push(`${arch}: ${hits.length} non-archetype feats counted (e.g. ${hits.slice(0, 4).map(f => `${f.name}[${f.category}]`).join('; ')})`);
        }
        report.falseMembership = falsePos;
        const wDed = all.find(f => f.id === 'wizard-dedication')!, clericDed = all.find(f => f.id === 'cleric-dedication')!;
        let ch = mk('Fighter', 4, [{ f: wDed, level: 2, slot: 'archetype' }]);
        ch = recalculateDedicationTracking(ch);
        flow.push(`tracking after wizard ded: ${JSON.stringify(ch.archetypeDedications)}`);
        flow.push(`second dedication blocked with 1 feat: allowed=${canSelectFeatWithDedicationConstraint(ch, clericDed, 4).allowed}`);
        flow.push(`featAvailability second dedication: ${JSON.stringify(isFeatAvailableForCharacter(ch, clericDed, 4))}`);
        const w1 = all.find(f => f.id === 'basic-wizard-spellcasting')!;
        const w2 = all.find(f => f.id === 'arcane-school-spell')!;
        const ch2 = recalculateDedicationTracking(mk('Fighter', 6, [{ f: wDed, level: 2 }, { f: w1, level: 4 }, { f: w2, level: 6 }]));
        flow.push(`tracking after ded+2 feats: ${JSON.stringify(ch2.archetypeDedications)} constraint=${JSON.stringify(getActiveDedicationConstraint(ch2))} secondAllowed=${canSelectFeatWithDedicationConstraint(ch2, clericDed, 6).allowed}`);
        const chIgn = { ...ch, variantRules: { ...ch.variantRules, freeArchetype: true, freeArchetypeIgnoreDedicationRestriction: true } } as Character;
        flow.push(`ignore toggle second dedication allowed=${canSelectFeatWithDedicationConstraint(chIgn, clericDed, 4).allowed}`);
        const up = recalculateCharacter(mk('Fighter', 8, [{ f: wDed, level: 2 }, { f: w1, level: 4 }]));
        const down = recalculateCharacter({ ...up, level: 2 });
        const back = recalculateCharacter({ ...down, level: 8 });
        flow.push(`level down/up: feats ${up.feats.length}/${down.feats.length}/${back.feats.length}; slots up=${JSON.stringify(up.spellcasting?.spellSlots)} down=${JSON.stringify(down.spellcasting?.spellSlots)} back=${JSON.stringify(back.spellcasting?.spellSlots)}`);
        const faVR = { ...createEmptyCharacter().variantRules, freeArchetype: true };
        const inClass = recalculateCharacter(mk('Fighter', 4, [{ f: wDed, level: 2, slot: 'class' }, { f: w1, level: 4, slot: 'class' }]));
        const inFA = recalculateCharacter(mk('Fighter', 4, [{ f: wDed, level: 2, slot: 'archetype' }, { f: w1, level: 4, slot: 'archetype' }], { variantRules: faVR }));
        flow.push(`class-slot vs FA-slot wizard ded diff paths: ${diff(inClass, inFA, []).filter(p => !p.startsWith('feats') && !p.startsWith('variantRules')).join(',') || 'none'}`);
        const faOff = recalculateCharacter(mk('Fighter', 4, [{ f: wDed, level: 2, slot: 'archetype' }, { f: w1, level: 4, slot: 'archetype' }]));
        flow.push(`FA flag off with archetype-slot feats: slots=${JSON.stringify(faOff.spellcasting?.spellSlots)} (feats kept=${faOff.feats.length})`);
        report.flow = flow;
        expect(true).toBe(true);
    });

    it('B. per-feat effect diff', () => {
        const results: Array<Record<string, unknown>> = [];
        const baseCache = new Map<string, Character>();
        const dedFor = (f: LoadedFeat): LoadedFeat | undefined => {
            if (isArchetypeDedication(f)) return undefined;
            const traits = f.traits.map(t => t.toLowerCase());
            return dedications.find(d => traits.includes(getArchetypeNameFromDedication(d.name))) ||
                dedications.find(d => isFeatOfArchetype(f, getArchetypeNameFromDedication(d.name)));
        };
        const t0 = Date.now();
        for (const f of archetypeFeats) {
            const lvl = Math.max(2, f.level);
            const ded = dedFor(f);
            const rec: Record<string, unknown> = { id: f.id, rawId: f.rawId, name: f.name, level: f.level, traits: f.traits, kind: ded ? 'member' : isArchetypeDedication(f) ? 'dedication' : 'orphan', ded: ded?.name };
            const rules = (f.rules || []) as Array<{ key: string }>;
            rec.ruleKeys = [...new Set(rules.map(r => r.key))];
            rec.hasChoice = rules.some(r => r.key === 'ChoiceSet');
            const diffs: Record<string, string[]> = {};
            for (const base of ['Fighter', 'Wizard']) {
                const dedFeats: FeatSpec[] = ded ? [{ f: ded, level: 2 }] : [];
                const key = `${base}|${lvl}|${ded?.id}`;
                let b = baseCache.get(key);
                if (!b) {
                    try { b = recalculateCharacter(mk(base, lvl, dedFeats)); } catch (e) { rec.baseError = String(e); continue; }
                    baseCache.set(key, b);
                }
                try {
                    const w = recalculateCharacter(mk(base, lvl, [...dedFeats, { f, level: lvl }]));
                    diffs[base] = diff(b, w, [f.rawId || f.id]);
                } catch (e) { rec.error = String(e); }
            }
            rec.diffs = diffs;
            results.push(rec);
        }
        report.perFeatMs = Date.now() - t0;
        report.perFeat = results;
        expect(results.length).toBeGreaterThan(0);
    }, 900000);



    it('B2. per-feat effect diff through the UI path (default choices + granted items)', () => {
        const results: Array<Record<string, unknown>> = [];
        const addFeat = (ch: Character, f: LoadedFeat, lvl: number): { ch: Character; choices: Record<string, string> } => {
            let cs = parseFeatChoices(f).filter(c => c.minLevel === undefined || ch.level >= c.minLevel);
            if (isArchetypeDedication(f)) cs = [...cs, ...calculateDedicationAdditionalChoices(f, ch)];
            const choices: Record<string, string> = {};
            cs.forEach((c, i) => {
                if (c.showWhen && choices[`${f.id}_${cs.find(x => x.flag === c.showWhen!.flag)?.flag}_${cs.findIndex(x => x.flag === c.showWhen!.flag)}`] !== c.showWhen.value) return;
                let opts: string[] = [];
                try { opts = getChoiceOptions(c, ch, choices) as string[]; } catch { /* ignore */ }
                if (opts.length) choices[`${f.id}_${c.flag}_${i}`] = String(typeof opts[0] === 'string' ? opts[0] : (opts[0] as unknown as { value: string }).value);
            });
            const granted = parseGrantedItems(f);
            const res = applyFeatSelection(ch, { feat: f, source: 'class', slotType: 'class', level: lvl, choices: Object.keys(choices).length ? choices : undefined, grantedItems: granted }, 99);
            return { ch: res || ch, choices };
        };
        const dedFor = (f: LoadedFeat): LoadedFeat | undefined => {
            if (isArchetypeDedication(f)) return undefined;
            const traits = f.traits.map(t => t.toLowerCase());
            return dedications.find(d => traits.includes(getArchetypeNameFromDedication(d.name))) ||
                dedications.find(d => isFeatOfArchetype(f, getArchetypeNameFromDedication(d.name)));
        };
        for (const f of archetypeFeats) {
            const lvl = Math.max(2, f.level);
            const ded = dedFor(f);
            const rec: Record<string, unknown> = { id: f.id, rawId: f.rawId, name: f.name };
            const diffs: Record<string, string[]> = {};
            for (const base of ['Fighter', 'Wizard']) {
                try {
                    let b = recalculateCharacter(mk(base, lvl, []));
                    if (ded) b = addFeat(b, ded, 2).ch;
                    const r = addFeat(b, f, lvl);
                    rec.choices = r.choices;
                    diffs[base] = diff(b, r.ch, [f.rawId || f.id]);
                } catch (e) { rec.error = String(e); }
            }
            rec.diffs = diffs;
            results.push(rec);
        }
        report.perFeatUI = results;
        expect(results.length).toBeGreaterThan(0);
    }, 900000);


    it('D. class dedication values + invariants', () => {
        const out: Record<string, unknown> = {};
        const addFeat = (ch: Character, f: LoadedFeat, lvl: number, slot = 'class'): Character => {
            let cs = parseFeatChoices(f).filter(c => c.minLevel === undefined || ch.level >= c.minLevel);
            if (isArchetypeDedication(f)) cs = [...cs, ...calculateDedicationAdditionalChoices(f, ch)];
            const choices: Record<string, string> = {};
            cs.forEach((c, i) => {
                let opts: string[] = [];
                try { opts = getChoiceOptions(c, ch, choices) as string[]; } catch { /* ignore */ }
                if (opts.length) choices[`${f.id}_${c.flag}_${i}`] = String(typeof opts[0] === 'string' ? opts[0] : (opts[0] as unknown as { value: string }).value);
            });
            return applyFeatSelection(ch, { feat: f, source: 'class', slotType: slot as never, level: lvl, choices: Object.keys(choices).length ? choices : undefined, grantedItems: parseGrantedItems(f) }, 99) || ch;
        };
        const names = ['Alchemist', 'Barbarian', 'Bard', 'Champion', 'Cleric', 'Druid', 'Fighter', 'Monk', 'Ranger', 'Rogue', 'Sorcerer', 'Swashbuckler', 'Wizard', 'Investigator', 'Oracle', 'Witch', 'Magus', 'Psychic', 'Thaumaturge', 'Gunslinger', 'Inventor', 'Summoner', 'Kineticist', 'Animist', 'Exemplar', 'Commander', 'Runesmith'];
        const vals: string[] = [];
        for (const n of names) {
            const ded = all.find(f => f.id === `${n.toLowerCase()}-dedication`);
            if (!ded) { vals.push(`${n}: NOT FOUND`); continue; }
            const base = recalculateCharacter(mk(n === 'Wizard' ? 'Fighter' : 'Wizard', 2, []));
            const w = addFeat(base, ded, 2);
            const trainedNew = w.skills.filter(sk => sk.proficiency !== 'untrained' && base.skills.find(b => b.name === sk.name)?.proficiency !== sk.proficiency).map(sk => `${sk.name}:${sk.proficiency}`);
            const armor = w.armorProficiencies.filter(a => base.armorProficiencies.find(b => b.category === a.category)?.proficiency !== a.proficiency).map(a => `${a.category}:${a.proficiency}`);
            const weap = w.weaponProficiencies.filter(a => base.weaponProficiencies.find(b => b.category === a.category)?.proficiency !== a.proficiency).map(a => `${a.category}:${a.proficiency}`);
            vals.push(`${n} (on ${n === 'Wizard' ? 'Fighter' : 'Wizard'}): skills[${trainedNew.join(',')}] armor[${armor.join(',')}] weapons[${weap.join(',')}] classDCs=${JSON.stringify(w.classDCs?.map(c => c.classType + ':' + c.proficiency + ':' + c.ability))} feats=${w.feats.length} spell=${w.spellcasting ? w.spellcasting.tradition + '/' + w.spellcasting.keyAbility + '/' + w.spellcasting.proficiency : 'none'}`);
        }
        out.classDedications = vals;
        // false membership data loss: Sorcerer class char with Wizard Dedication + class feat Reach Spell (trait wizard)
        const sorc = recalculateCharacter(mk('Wizard', 6, []));
        const clericDed = all.find(f => f.id === 'cleric-dedication')!;
        const clericClassFeats = all.filter(f => f.category === 'class' && !f.traits.includes('archetype') && f.traits.includes('cleric') && f.traits.includes('wizard'));
        out.sharedClericWizardClassFeats = clericClassFeats.map(f => f.name).slice(0, 6);
        let ch = addFeat(sorc, clericDed, 2);
        const ownClassFeat = clericClassFeats.find(f => f.level <= 4);
        if (ownClassFeat) {
            ch = { ...ch, feats: [...ch.feats, { featId: ownClassFeat.rawId || ownClassFeat.id, level: 4, source: 'class', slotType: 'class' } as never] };
            ch = recalculateDedicationTracking(ch);
            out.trackingWithSharedClassFeat = JSON.stringify(ch.archetypeDedications);
            const removed = removeDedicationAndArchetypeFeats(ch, clericDed.id);
            out.removeClericDedicationRemoved = removed.removedFeatIds;
            out.wizardClassFeatSurvives = removed.character.feats.some(f => f.featId === (ownClassFeat.rawId || ownClassFeat.id));
        }
        // speed level gating
        const swim = all.find(f => f.id === 'trained-swimmer');
        const spd = (lv: number, withFeat: boolean) => recalculateCharacter(mk('Fighter', lv, withFeat ? [{ f: swim!, level: 8 }] : [])).speed;
        out.speedGate = { lv4: JSON.stringify(spd(4, true)), lv8: JSON.stringify(spd(8, true)), base: JSON.stringify(spd(8, false)) };
        // fast speed bonus feat level gate: Fleet-like land-speed FlatModifier archetype feats
        const landSpeed = archetypeFeats.filter(f => (f.rules as Array<{ key: string; selector?: string; predicate?: unknown[] }>).some(r => r.key === 'FlatModifier' && r.selector === 'land-speed' && !(r.predicate && r.predicate.length)));
        out.landSpeedFeats = landSpeed.map(f => `${f.name} L${f.level}`);
        // spellcasting dedication with subsequent restrict: two spell dedications & attack/DC proficiency visible
        report.invariants = out;
        expect(true).toBe(true);
    });

    it('C. spellcasting dedications', () => {
        const out: Record<string, unknown> = {};
        const spellFeats = archetypeFeats.filter(f => /spellcasting$/i.test(f.name) || /^(basic|expert|master) .*spellcasting/i.test(f.name));
        out.spellcastingFeatNames = spellFeats.map(f => `${f.name} L${f.level}`);
        const sims: string[] = [];
        for (const arch of ['wizard', 'cleric', 'druid', 'sorcerer', 'bard', 'witch', 'oracle', 'psychic', 'magus', 'animist']) {
            const ded = all.find(f => f.id === `${arch}-dedication`);
            const b = all.find(f => f.id === `basic-${arch}-spellcasting`);
            const e = all.find(f => f.id === `expert-${arch}-spellcasting`);
            const m = all.find(f => f.id === `master-${arch}-spellcasting`);
            if (!ded) { sims.push(`${arch}: no dedication feat found`); continue; }
            const feats: FeatSpec[] = [{ f: ded, level: 2 }];
            if (b) feats.push({ f: b, level: 4 });
            if (e) feats.push({ f: e, level: 12 });
            if (m) feats.push({ f: m, level: 18 });
            for (const lv of [2, 4, 6, 8, 12, 14, 16, 18, 20]) {
                try {
                    const c = recalculateCharacter(mk('Fighter', lv, feats));
                    const sc = c.spellcasting as unknown as Record<string, unknown> | undefined;
                    sims.push(`${arch} L${lv} fighter: ${sc ? JSON.stringify({ tr: sc.tradition, key: sc.keyAbility, prof: sc.proficiency, slots: Object.fromEntries(Object.entries((sc.spellSlots as Record<string, {max:number}>) || {}).map(([k, v]) => [k, v.max])), known: (sc.knownSpells as string[])?.length, focus: sc.focusPool, ac: sc.archetypeCasting }) : 'NO SPELLCASTING'}`);
                } catch (err) { sims.push(`${arch} L${lv}: ERROR ${err}`); }
            }
        }
        out.sims = sims;
        // multiclass caster: Wizard + Cleric dedication
        const cd = all.find(f => f.id === 'cleric-dedication')!, cb = all.find(f => f.id === 'basic-cleric-spellcasting')!;
        const mc = recalculateCharacter(mk('Wizard', 8, [{ f: cd, level: 2 }, { f: cb, level: 4 }]));
        out.wizardPlusCleric = JSON.stringify(mc.spellcasting?.archetypeEntry) + ' | classSlots=' + JSON.stringify(mc.spellcasting?.spellSlots) + ' tradition=' + mc.spellcasting?.tradition;
        const mc2 = recalculateCharacter(mk('Wizard', 8, [{ f: all.find(f => f.id === 'wizard-dedication')!, level: 2 }, { f: all.find(f => f.id === 'basic-wizard-spellcasting')!, level: 4 }]));
        out.wizardPlusWizard = JSON.stringify(mc2.spellcasting?.archetypeEntry);
        const mc3 = recalculateCharacter(mk('Cleric', 8, [{ f: all.find(f => f.id === 'wizard-dedication')!, level: 2 }, { f: all.find(f => f.id === 'cleric-dedication')!, level: 4 }]));
        out.clericTwoDeds = JSON.stringify(mc3.spellcasting?.archetypeEntry);
        // two caster dedications on a non-caster
        const mc4 = recalculateCharacter(mk('Fighter', 8, [{ f: all.find(f => f.id === 'wizard-dedication')!, level: 2 }, { f: all.find(f => f.id === 'cleric-dedication')!, level: 4 }, { f: cb, level: 6 }]));
        out.fighterWizDedClericBasic = JSON.stringify({ tr: mc4.spellcasting?.tradition, ac: mc4.spellcasting?.archetypeCasting, slots: mc4.spellcasting?.spellSlots, ae: mc4.spellcasting?.archetypeEntry });
        report.spellcasting = out;
        expect(true).toBe(true);
    });

    it('write', () => {
        mkdirSync(OUT, { recursive: true });
        writeFileSync(`${OUT}/archetype-raw.json`, JSON.stringify(report, null, 1));
    });
});
