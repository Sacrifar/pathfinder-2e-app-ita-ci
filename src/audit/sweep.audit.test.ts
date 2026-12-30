/** Report-only robustness sweep. Optional SWEEP_SAMPLE=N / SWEEP_ONLY=regexp for diagnosis.
 * Run: npx vitest --run --config vitest.audit.config.ts src/audit/sweep.audit.test.ts
 * Findings never fail the test; a broken/incomplete harness still does. No app data is written.
 */
import { it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { inspect } from 'node:util';
import { createEmptyCharacter, type Character, type Proficiency } from '../types';
import { classes, ancestries, heritages, backgrounds } from '../data';
import { getFeats, getHeritages, type LoadedFeat } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from '../utils/spellcastingInitializer';
import { parseFeatChoices, parseGrantedItems, defaultChoiceFlag } from '../utils/featChoiceParsing';
import { getChoiceOptions } from '../utils/featChoiceOptions';
import { applyFeatSelection } from '../utils/featSelection';
import { getItemRuleChoices } from '../utils/itemRuleChoices';
import { getAC, getPerceptionMod, calculateSkills, getClassDC } from '../utils/sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../utils/conditionModifiers';
import { getArmorPenalties } from '../utils/armorPenalties';
import { calculateSavingThrow } from '../utils/pf2e-math';
import { KNOWN_LOW_LEVEL_DIFFERENCES } from './sweep.known';
import { declaredDifference, encode, featDifferences, plain, sameContent, type DeclaredDifference, type FeatRow } from './sweepLib';

type Category = 'class' | 'ancestry' | 'background' | 'feat';
interface Scenario {
    category: Category;
    name: string;
    id: string;
    overrides: Partial<Character>;
    levels: number[];
    feat?: LoadedFeat;
    notes?: string[];
}
interface Finding { kind: string; message: string; case: string; category: Category; phase: string; detail?: unknown }
const ranks: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const levels = Array.from({ length: 20 }, (_, i) => i + 1);
const now = () => performance.now();

function mk(overrides: Partial<Character>): Character {
    return { ...createEmptyCharacter(), id: 'sweep', classId: fighter.id, ancestryId: human.id, level: 20,
        abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 }, ...overrides };
}

function firstHeritagePicks(heritage: ReturnType<typeof getHeritages>[number], ancestryId: string): Record<string, string> | undefined {
    const choices = Object.fromEntries(getItemRuleChoices(heritage.rules).map(c => [c.flag, c.options[0]]));
    // getItemRuleChoices covers literal/config choices; the feat parser also handles query-based choices.
    const proxy: LoadedFeat = { ...heritage, category: 'ancestry', level: 1,
        prerequisites: [], actionType: 'passive', actionCost: null };
    const previous: Record<string, string> = {};
    parseFeatChoices(proxy).forEach((choice, i) => {
        const options = getChoiceOptions(choice, mk({ ancestryId, heritageId: heritage.id }), previous);
        if (options.length) {
            const value = options[0];
            choices[choice.flag] = String(value);
            previous[`${proxy.id}_${choice.flag}_${i}`] = String(value);
        }
    });
    // The feat parser deliberately defers registered innate-spell choices to their custom UI.
    // Heritage cantrip queries still need a first choice here (Makari / Born of Elements).
    for (const rule of heritage.rules || []) {
        if (rule.key !== 'ChoiceSet') continue;
        const flag = rule.flag || defaultChoiceFlag(heritage.name);
        if (choices[flag] !== undefined) continue;
        const slug = JSON.stringify(rule.choices)?.match(/item:slug:([^"\\]+)/)?.[1];
        if (slug) choices[flag] = slug;
    }
    return Object.keys(choices).length ? choices : undefined;
}

function scenarios(): Scenario[] {
    const out: Scenario[] = [];
    for (const cls of classes) {
        // Include the unselected builder state, every option, and every unordered dual-gate pair.
        out.push({ category: 'class', name: `${cls.name} / unselected`, id: cls.id,
            overrides: { classId: cls.id }, levels });
        for (const type of getSpecializationsForClass(cls.id)) {
            for (const option of type.options) out.push({ category: 'class',
                name: `${cls.name} / ${type.name} / ${option.name}`, id: `${cls.id}:${type.id}:${option.id}`,
                overrides: { classId: cls.id, classSpecializationId: option.id }, levels });
            if (cls.name === 'Kineticist' && type.maxSelections === 2) {
                for (let i = 0; i < type.options.length; i++) for (let j = i + 1; j < type.options.length; j++) {
                    const pair = [type.options[i], type.options[j]];
                    out.push({ category: 'class', name: `${cls.name} / ${type.name} / ${pair.map(p => p.name).join(' + ')}`,
                        id: `${cls.id}:${type.id}:${pair.map(p => p.id).join('+')}`,
                        overrides: { classId: cls.id, classSpecializationId: pair.map(p => p.id) }, levels });
                }
            }
        }
    }
    const rawHeritages = getHeritages();
    for (const ancestry of ancestries) {
        out.push({ category: 'ancestry', name: `${ancestry.name} / no heritage`, id: ancestry.id,
            overrides: { ancestryId: ancestry.id }, levels: [20] });
        // Versatile heritages are valid on every ancestry, so sweep those combinations too.
        for (const heritage of heritages.filter(h => !h.ancestrySlug ||
            [ancestry.id, ancestry.name.toLowerCase(), ancestry.name.toLowerCase().replace(/\s+/g, '-')].includes(h.ancestrySlug))) {
            const raw = rawHeritages.find(h => h.id === heritage.id)!;
            const choices = firstHeritagePicks(raw, ancestry.id);
            out.push({ category: 'ancestry', name: `${ancestry.name} / ${heritage.name}`, id: `${ancestry.id}:${heritage.id}`,
                overrides: { ancestryId: ancestry.id, heritageId: heritage.id, heritageChoices: choices },
                levels: [20], notes: (raw.rules || []).filter(r => r.key === 'ChoiceSet' &&
                    !choices?.[r.flag || defaultChoiceFlag(heritage.name)]).map(r => `Unresolved heritage ChoiceSet: ${String(r.flag ?? r.choices)}`) });
        }
    }
    for (const background of backgrounds) out.push({ category: 'background', name: background.name,
        id: background.id, overrides: { backgroundId: background.id }, levels: [20] });
    for (const feat of getFeats()) {
        const traits = feat.traits.map(t => t.toLowerCase());
        const matchesTrait = (name: string) => traits.includes(name.toLowerCase()) || traits.includes(name.toLowerCase().replace(/\s+/g, '-'));
        const classMatches = feat.category === 'class' ? classes.filter(c => matchesTrait(c.name)) : [];
        const ancestryMatches = feat.category === 'ancestry' ? ancestries.filter(a => matchesTrait(a.name)) : [];
        const versatile = feat.category === 'ancestry' && !ancestryMatches.length
            ? rawHeritages.find(h => !h.ancestrySlug && matchesTrait(h.name.replace(/ heritage$/i, ''))) : undefined;
        // Multi-class/multi-ancestry feats are exercised on EVERY matching class/ancestry.
        for (const cls of classMatches.length ? classMatches : [fighter]) {
            for (const ancestry of ancestryMatches.length ? ancestryMatches : [human]) out.push({
                category: 'feat', name: `${feat.name} / ${cls.name} / ${ancestry.name}`,
                id: `${feat.rawId || feat.id}:${cls.id}:${ancestry.id}`, feat,
                overrides: { classId: cls.id, ancestryId: ancestry.id, heritageId: versatile?.id,
                    heritageChoices: versatile ? firstHeritagePicks(versatile, ancestry.id) : undefined }, levels: [20],
                notes: feat.category === 'class' && !classMatches.length ? ['No class trait: Fighter fallback'] :
                    feat.category === 'ancestry' && !ancestryMatches.length && !versatile ? ['No ancestry/heritage trait: Human fallback'] : [],
            });
        }
    }
    return out;
}

const featState = (ch: Character): FeatRow[] => ch.feats.map(f => ({ featId: f.featId, level: f.level, source: f.source,
    slotType: f.slotType, grantedBy: f.grantedBy, choices: f.choices, choiceMap: f.choiceMap }));

it('exhaustive report-only robustness sweep', () => {
    const started = now();
    const all = scenarios();
    const filter = process.env.SWEEP_ONLY ? new RegExp(process.env.SWEEP_ONLY, 'i') : undefined;
    let selected = all.filter(s => !filter || filter.test(s.name));
    const sample = Number(process.env.SWEEP_SAMPLE || 0);
    if (sample > 0) {
        // Evenly spaced, stratified sample, including every category and the data-set tails.
        selected = (['class', 'ancestry', 'background', 'feat'] as Category[]).flatMap(category => {
            const cases = selected.filter(s => s.category === category);
            const n = Math.min(cases.length, sample);
            return Array.from({ length: n }, (_, i) => cases[Math.floor(i * (cases.length - 1) / Math.max(1, n - 1))]);
        });
    }
    const findings: Finding[] = [];
    const declared: DeclaredDifference[] = [];
    const rows: Array<Record<string, unknown>> = [];
    const consoleGroups = new Map<string, { method: string; message: string; count: number; firstArgs: string; examples: string[] }>();
    const summary = Object.fromEntries((['class', 'ancestry', 'background', 'feat'] as Category[]).map(c =>
        [c, { scenarios: 0, states: 0, roundTrips: 0, failedScenarios: 0, milliseconds: 0 }])) as
        Record<Category, { scenarios: number; states: number; roundTrips: number; failedScenarios: number; milliseconds: number }>;
    let active: Scenario | undefined;
    let phase = 'setup';
    let recalculations = 0;
    const fail = (kind: string, message: string, detail?: unknown) => findings.push({ kind, message,
        case: active!.id, category: active!.category, phase, ...(detail === undefined ? {} : { detail: plain(detail) }) });
    const spies = (['log', 'info', 'debug', 'warn', 'error'] as const).map(method => vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        const message = String(args[0]);
        const key = `${method}:${message}`;
        let group = consoleGroups.get(key);
        if (!group) {
            group = { method, message, count: 0, firstArgs: inspect(args, { depth: 6, maxArrayLength: 30 }), examples: [] };
            consoleGroups.set(key, group);
        }
        group.count++;
        if (active && group.examples.length < 3 && !group.examples.includes(active.id)) group.examples.push(active.id);
        if (active && (method === 'warn' || method === 'error') && args.some(a => String(a).includes('[recalc]'))) {
            fail(`console.${method}`, args.map(a => a instanceof Error ? `${a.name}: ${a.message}` : String(a)).join(' '),
                args.filter(a => a instanceof Error).map(a => (a as Error).stack));
        }
    }));

    const number = (value: unknown, field: string, modifier = false) => {
        if (typeof value !== 'number' || !Number.isFinite(value)) fail('invalid-number', `${field} is not a finite number`, value);
        else if (modifier && Math.abs(value) > 60) fail('implausible-modifier', `${field} exceeds |60|`, value);
    };
    const rank = (value: unknown, field: string) => {
        if (!ranks.includes(value as Proficiency)) fail('invalid-proficiency', `${field} is not a proficiency rank`, value);
    };
    const inspectState = (ch: Character): Record<string, unknown> => {
        summary[active!.category].states++;
        for (const key of ['current', 'max', 'temporary'] as const) number(ch.hitPoints?.[key], `hitPoints.${key}`);
        if (ch.hitPoints?.max <= 0) fail('implausible-hp', 'hitPoints.max <= 0', ch.hitPoints.max);
        for (const key of ['base', 'itemBonus'] as const) number(ch.armorClass?.[key], `armorClass.${key}`);
        for (const key of ['acBonus', 'dexCap'] as const) if (ch.armorClass?.[key] !== undefined) number(ch.armorClass[key], `armorClass.${key}`);
        rank(ch.armorClass?.proficiency, 'armorClass.proficiency');
        rank(ch.perception, 'perception');
        number(ch.speed?.land, 'speed.land');
        for (const [key, value] of Object.entries(ch.speed || {})) if (key !== 'land' && value !== undefined) number(value, `speed.${key}`);
        for (const speed of ch.conditionalSpeeds || []) number(speed.value, `conditionalSpeeds.${speed.type}`);
        for (const [key, value] of Object.entries(ch.abilityScores || {})) number(value, `abilityScores.${key}`);
        const penalties = calculateConditionPenalties(getEffectiveConditions(ch));
        const saveMods: Record<string, number> = {};
        for (const [save, ability] of [['fortitude', 'con'], ['reflex', 'dex'], ['will', 'wis']] as const) {
            const proficiency = ch.saves?.[save];
            rank(proficiency, `saves.${save}`);
            number(ch.abilityScores[ability], `saves.${save}.abilityScore`);
            saveMods[save] = calculateSavingThrow(ch, save);
            number(saveMods[save], `saves.${save}.modifier`, true);
        }
        if (!Array.isArray(ch.skills)) fail('invalid-shape', 'skills is not an array', ch.skills);
        for (const skill of ch.skills || []) {
            rank(skill.proficiency, `skills.${skill.name}.proficiency`);
            number(ch.abilityScores[skill.ability], `skills.${skill.name}.abilityScore`);
            if (skill.assuranceRanks !== undefined) number(skill.assuranceRanks, `skills.${skill.name}.assuranceRanks`);
        }
        if (ch.spellcasting) {
            const sc = ch.spellcasting;
            const checkSlots = (slots: unknown, field: string) => {
                if (!slots || typeof slots !== 'object') { fail('invalid-shape', `${field} is not a slot map`, slots); return; }
                for (const [key, slot] of Object.entries(slots)) {
                    number(Number(key), `${field}.rank`);
                    number(slot?.max, `${field}.${key}.max`);
                    number(slot?.used, `${field}.${key}.used`);
                }
            };
            checkSlots(sc.spellSlots, 'spellcasting.spellSlots');
            if (sc.archetypeEntry) checkSlots(sc.archetypeEntry.spellSlots, 'spellcasting.archetypeEntry.spellSlots');
            for (const slot of sc.restrictedSlots || []) for (const key of ['rank', 'max', 'used'] as const) number(slot[key], `spellcasting.restrictedSlots.${key}`);
            if (sc.focusPool) for (const key of ['current', 'max'] as const) number(sc.focusPool[key], `spellcasting.focusPool.${key}`);
        }
        // Optional fields are allowed to be absent. Present numeric buffs must really be numeric.
        for (const buff of ch.buffs || []) number(buff.bonus, `buffs.${buff.selector}.bonus`, true);
        const displayed: Record<string, unknown> = { saves: saveMods };
        const helper = (name: string, fn: () => unknown) => {
            try { displayed[name] = fn(); }
            catch (error) { fail('sheetStats-throw', `${name}: ${String(error)}`, error instanceof Error ? error.stack : error); }
        };
        helper('AC', () => { const value = getAC(ch, penalties); number(value, 'displayed.AC');
            if (ch.level === 20 && (value < 10 || value > 70)) fail('implausible-ac', 'displayed.AC outside [10,70] at level 20', value);
            return value; });
        helper('perception', () => { const value = getPerceptionMod(ch, penalties); number(value, 'displayed.perception', true); return value; });
        helper('skills', () => { const skills = calculateSkills(ch, penalties, getArmorPenalties(Math.floor((ch.abilityScores.str - 10) / 2), undefined));
            skills.forEach(s => number(s.modifier, `displayed.skills.${s.id}`, true)); return skills; });
        helper('classDC', () => { const dcs = getClassDC(ch, classes.find(c => c.id === ch.classId), penalties);
            dcs.forEach(dc => number(dc.value, `displayed.classDC.${dc.classType}`)); return dcs; });
        // Explicit derived surface: no character identity/timestamps or user choices; compare arrays too.
        const fields = ['abilityScores', 'hitPoints', 'armorClass', 'saves', 'perception', 'skills', 'speed',
            'armorProficiencies', 'weaponProficiencies', 'classDCProficiency', 'classKeyAbility', 'classDCs',
            'spellcasting', 'senses', 'senseDetails', 'languages', 'size', 'conditionalSpeeds',
            'resistances', 'weaknesses', 'immunities', 'fastHealing', 'regeneration', 'buffs', 'generalStats', 'unassignedLanguageSlots', 'encumberedByBulk'] as const;
        return plain({ ...Object.fromEntries(fields.map(k => [k, ch[k as keyof Character]])), displayed }) as Record<string, unknown>;
    };
    const recalc = (ch: Character): Character | undefined => {
        recalculations++;
        try { return recalculateCharacter(ch); }
        catch (error) { fail('recalculate-throw', String(error), error instanceof Error ? error.stack : error); return undefined; }
    };
    const atLevel = (ch: Character, level: number): Character | undefined => {
        try { return recalc(updateSpellSlotsForLevel({ ...ch, level })); }
        catch (error) { fail('spellcasting-throw', String(error), error instanceof Error ? error.stack : error); return undefined; }
    };
    const addFeatFirstOption = (ch: Character, feat: LoadedFeat): Character => {
        const choices: Record<string, string> = {};
        const parsed = parseFeatChoices(feat).filter(c => c.minLevel === undefined || ch.level >= c.minLevel);
        parsed.forEach((choice, i) => {
            try {
                const options = getChoiceOptions(choice, ch, choices);
                const first = options[0];
                if (first !== undefined) choices[`${feat.id}_${choice.flag}_${i}`] = String(first);
                else active!.notes!.push(`No options: ${choice.flag} (${choice.type})`);
            } catch (error) { fail('choice-options-throw', String(error), { flag: choice.flag }); }
        });
        const source = ['ancestry', 'class', 'skill', 'general'].includes(feat.category)
            ? feat.category as 'ancestry' | 'class' | 'skill' | 'general' : 'class';
        const slotType = feat.category === 'archetype' ? 'archetype' : source;
        const result = applyFeatSelection(ch, { feat, source, slotType, level: Math.max(feat.level, 1),
            choices: Object.keys(choices).length ? choices : undefined, grantedItems: parseGrantedItems(feat) }, 99);
        if (!result) { fail('selection-null', 'applyFeatSelection returned null'); return ch; }
        return result;
    };

    let completed = false;
    try {
        for (const scenario of selected) {
            active = { ...scenario, notes: [...(scenario.notes || [])] };
            const before = findings.length;
            const start = now();
            const counts = summary[scenario.category];
            counts.scenarios++;
            let first20: Record<string, unknown> | undefined;
            let firstFeats: FeatRow[] = [];
            let lowFeats: FeatRow[] | undefined;
            let returnedFeats: FeatRow[] | undefined;
            const compareFeats = (kind: string, message: string, after: FeatRow[], known: DeclaredDifference[] = []) => {
                const { lost, added } = featDifferences(firstFeats, after);
                const right = declaredDifference(known, scenario.id, { lost, added });
                if (right) { declared.push(right); return; }
                const stale = known.find(d => d.case === scenario.id);
                if (stale) fail('declared-difference-stale', 'sweep.known.ts declares a difference that is not the one found', stale);
                if (lost.length || added.length) fail(kind, message, { lost, added, before: firstFeats, after });
            };
            try {
                let high: Character | undefined;
                for (const level of scenario.levels) {
                    phase = `level-${level}`;
                    let ch = mk({ ...scenario.overrides, level });
                    ch = updateSpellSlotsForLevel(initializeSpellcastingForClass(ch));
                    const base = recalc(ch);
                    if (!base) continue;
                    ch = base;
                    if (scenario.feat) {
                        phase = 'feat-selection';
                        ch = addFeatFirstOption(ch, scenario.feat);
                        phase = `level-${level}`;
                        const selected = recalc(ch);
                        if (!selected) continue;
                        ch = selected;
                    }
                    const snapshot = inspectState(ch);
                    if (level === 20) { high = ch; first20 = snapshot; firstFeats = featState(ch); }
                }
                if (high && first20) {
                    phase = 'roundtrip-1';
                    const low = atLevel(high, 1);
                    if (low) {
                        inspectState(low);
                        lowFeats = featState(low);
                        compareFeats('roundtrip-feats-low', 'feats changed at level 1', lowFeats, KNOWN_LOW_LEVEL_DIFFERENCES);
                        phase = 'roundtrip-20';
                        const returned = atLevel(low, 20);
                        if (returned) {
                            const snapshot = inspectState(returned);
                            returnedFeats = featState(returned);
                            compareFeats('roundtrip-feats-high', 'feats changed after returning to level 20', returnedFeats);
                            for (const key of Object.keys(first20)) if (!sameContent(first20[key], snapshot[key])) {
                                fail('roundtrip-derived', `${key} differs after level round trip`, { before: first20[key], after: snapshot[key] });
                            }
                            counts.roundTrips++;
                        }
                    }
                }
            } catch (error) {
                fail('build-throw', String(error), error instanceof Error ? error.stack : error);
            }
            if (findings.length > before) counts.failedScenarios++;
            counts.milliseconds += now() - start;
            rows.push({ category: scenario.category, id: scenario.id, name: scenario.name, overrides: scenario.overrides,
                feat: scenario.feat ? { id: scenario.feat.id, rawId: scenario.feat.rawId, category: scenario.feat.category, level: scenario.feat.level } : undefined,
                levels: scenario.levels, notes: active.notes, findings: findings.length - before,
                first20, firstFeats, lowFeats, returnedFeats });
        }
        completed = true;
    } finally {
        const groups = new Map<string, { kind: string; message: string; count: number; scenarios: Set<string>; findings: Finding[] }>();
        for (const finding of findings) {
            const key = `${finding.kind}:${finding.message}`;
            let group = groups.get(key);
            if (!group) { group = { kind: finding.kind, message: finding.message, count: 0, scenarios: new Set(), findings: [] }; groups.set(key, group); }
            group.count++; group.scenarios.add(finding.case); group.findings.push(finding);
        }
        const elapsedMs = now() - started;
        const report = { completed, samplePerCategory: sample || undefined, filter: process.env.SWEEP_ONLY,
            elapsedMs, recalculations, plannedScenarios: selected.length, allScenarios: all.length,
            allCounts: Object.fromEntries(Object.keys(summary).map(c => [c, all.filter(s => s.category === c).length])),
            dataset: { classes: classes.length, ancestries: ancestries.length, heritages: heritages.length,
                backgrounds: backgrounds.length, feats: getFeats().length }, summary,
            failureGroups: [...groups.values()].map(g => ({ ...g, scenarios: [...g.scenarios] })),
            declared,
            // Noise is grouped losslessly by method/first argument, with count and representative full arguments.
            consoleGroups: [...consoleGroups.values()], cases: rows };
        const out = path.join(process.env.AUDIT_OUT || 'audit-out', process.env.SWEEP_REPORT || 'sweep-raw.json');
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, encode(report));
        spies.forEach(spy => spy.mockRestore());
        console.info(`SWEEP ${JSON.stringify({ completed, elapsedMs, recalculations, summary, groups: groups.size, findings: findings.length, out })}`);
    }
}, 890_000);
