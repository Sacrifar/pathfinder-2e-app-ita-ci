// The five checks of the background / heritage audit. Each one returns findings with a stable key (kind:slug:check:detail).
import type { Character, EquippedItem } from '../types';
import { ancestries, backgrounds, getHeritagesForAncestry, heritages } from '../data';
import { getBackgrounds, getFeatById, getHeritageById, getVersatileHeritages, getWeapons, stripHtml, type LoadedFeat } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getOriginChoices, resolveGrantedFeat } from '../utils/originGrants';
import { defaultChoiceFlag } from '../utils/featChoiceParsing';
import { getHeritageFeatOptions, parseHeritageFeatChoices } from '../utils/heritageFeatChoices';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { FIST_D6_SOURCES } from '../utils/fistStrike';
import { isRepeatableFeat } from '../utils/featAvailability';
import { getLoreLabel } from '../utils/knownLore';
import {
    Baseline, SECTIONS, allToggles, baseSheet, diffPaths, observedAt, observedWithStrikes, panelAtoms, pickBox, pickFirsts, selectOrigin, slugOf, sourceBoxes, stableJson, unreachable, withoutRule,
    type OriginSource, type Scenario,
} from './backgroundHeritageLib';

export type CheckId = 'regola' | 'scelta' | 'concesso' | 'italiano' | 'senza-scelta';

export interface Finding {
    /** `<kind>:<source slug>:<check>:<detail>`: stable across runs, never an index in a list */
    key: string;
    check: CheckId;
    source: string;
    detail: string;
    info?: string;
    /** Which case of the key this is (a state of the sheet, a box, a sentence, an occurrence): the ratchet counts the distinct ones */
    caseId: string;
}

const finding = (source: OriginSource, check: CheckId, detail: string, caseId = ''): Finding =>
    ({ key: `${source.kind}:${source.slug}:${check}:${detail}`, check, source: source.name, detail, caseId });

/** One entry for each key, with how many distinct cases show it */
export function byKey(findings: Finding[]): Array<Omit<Finding, 'caseId'> & { cases: number; caseIds: string[] }> {
    const grouped = new Map<string, { first: Finding; ids: Set<string>; infos: Set<string> }>();
    for (const f of findings) {
        let entry = grouped.get(f.key);
        if (!entry) grouped.set(f.key, entry = { first: f, ids: new Set(), infos: new Set() });
        entry.ids.add(f.caseId);
        if (f.info) entry.infos.add(f.info);
    }
    return [...grouped.values()].map(({ first: { caseId: _one, ...first }, ids, infos }) => ({
        ...first, info: infos.size ? [...infos].join(', ') : undefined, cases: ids.size, caseIds: [...ids].slice(0, 8),
    })).sort((a, b) => a.key.localeCompare(b.key));
}

/** Findings of one check: the same case reported twice counts once */
function collector(source: OriginSource, check: CheckId, start: Finding[] = []) {
    const out = new Map<string, Finding>();
    const add = (f: Finding) => { out.set(`${f.key}\n${f.caseId}`, f); };
    start.forEach(add);
    return { report: (detail: string, caseId = '') => add(finding(source, check, detail, caseId)), list: () => [...out.values()] };
}

/** Options tried per box that the source's own ChoiceSets do not define (boxes of what it grants, free lore): a declared sample */
export const SAMPLE_OTHER_BOX = 4;

export interface SourceContext {
    source: OriginSource;
    baseIds: ReadonlySet<string>;
    /** No pick made, first option of every box, each option of each box, the skills of the background */
    plain: Baseline[];
    /** The same states with every switch of the panel on, and level 1 when a rule reads the level */
    extra: Baseline[];
    noPick: Baseline[];
    /** For every box reached: the picks that make it appear */
    nodes: Map<string, Array<[string, string]>>;
}

const originFlags = (source: OriginSource) => source.rules.filter(r => r.key === 'ChoiceSet')
    .map(r => ({ rule: r, flag: typeof r.flag === 'string' ? r.flag : defaultChoiceFlag(source.name) }));

export function buildContext(source: OriginSource, baseIds: ReadonlySet<string>): SourceContext {
    const base = (level = 20) => baseSheet(source.ancestryId, level);
    const scenario = (label: string, run: () => Character): Baseline => new Baseline({ label, run } as Scenario);
    const none = () => selectOrigin(base(), source);
    const first = () => pickFirsts(none(), baseIds);
    const s0 = scenario('senza-scelte', none);
    const plain: Baseline[] = [s0];
    for (const skill of source.skillChoices) plain.push(scenario(`abilita=${skill}`, () => pickFirsts(selectOrigin(base(), source, skill), baseIds)));
    const firstBase = scenario('prime-scelte', first);
    const boxes = sourceBoxes(firstBase.sheet(), baseIds);
    const own = new Set(originFlags(source).map(f => `${source.kind}-${f.flag}`));
    const nodes = new Map<string, Pick_[]>();
    if (boxes.length > 0) plain.push(firstBase);
    // The picks as a tree: every option of every box of the source; a box that a pick opens is explored under that pick (Season of
    // Ghosts: «foundling» opens a second box). Independent boxes are not crossed with each other: the others take their first option
    const seen = new Set<string>(boxes.map(b => b.id));
    const explore = (prefix: Pick_[], pool: ReturnType<typeof sourceBoxes>) => {
        for (const box of pool) {
            nodes.set(box.id, prefix);
            const options = own.has(box.id) ? box.options : box.options.slice(0, SAMPLE_OTHER_BOX);
            for (const option of options) {
                const picks: Pick_[] = [...prefix, [box.id, option.value]];
                // the option is picked on a state where its box is open, then the boxes it opens are filled
                const run = () => pickFirsts(pickBox(withPicks(none(), prefix, baseIds), box.id, option.value, baseIds), baseIds);
                // one Baseline for the state: its sheet is built once, here or by the checks
                const state = scenario(picks.map(p => p.join('=')).join('+'), run);
                if (!(prefix.length === 0 && option.value === box.value)) plain.push(state);
                if (!own.has(box.id) || prefix.length >= 2) continue;
                const opened = sourceBoxes(state.sheet(), baseIds).filter(b => !seen.has(b.id));
                if (opened.length === 0) continue;
                opened.forEach(b => seen.add(b.id));
                explore(picks, opened);
            }
        }
    };
    explore([], boxes);
    const rulesText = JSON.stringify(source.rules);
    const noPick = [s0];
    const extra: Baseline[] = [];
    // a state with no switch left to turn on is the same sheet as without: not built twice
    const hasSwitchOff = (b: Baseline) => panelAtoms(b.sheet()).some(atom => !atom.on);
    if (source.rules.some(r => r.predicate !== undefined || r.key === 'RollOption')) {
        if (hasSwitchOff(s0)) {
            const noneOn = scenario('senza-scelte+spunte', () => allToggles(none()));
            noPick.push(noneOn);
            extra.push(noneOn);
        }
        // the states of the source's own picks with their switches on (a rule can wait for a pick AND a switch), and the first picks
        const own = originFlags(source).map(f => `${source.kind}-${f.flag}=`);
        for (const b of plain.slice(1)) {
            if ((b.scenario.label === 'prime-scelte' || own.some(prefix => b.scenario.label.startsWith(prefix))) && hasSwitchOff(b)) {
                extra.push(scenario(`${b.scenario.label}+spunte`, () => allToggles(b.scenario.run())));
            }
        }
    }
    if (rulesText.includes('@actor.level')) extra.push(scenario('livello-1', () => pickFirsts(selectOrigin(base(1), source), baseIds)));
    // a rank the class already gives at level 20 shows at level 1
    if (/\.rank\b|system\.saves/.test(rulesText)) {
        extra.push(scenario('livello-1-mago', () => pickFirsts(selectOrigin(baseSheet(source.ancestryId, 1, [], 'mago'), source), baseIds)));
        if (!rulesText.includes('@actor.level')) extra.push(scenario('livello-1-guerriero', () => pickFirsts(selectOrigin(base(1), source), baseIds)));
    }
    // a rank that waits for a pick of the source (Warden Human: «armor», «fortitude») needs that pick ON the Wizard: the Fighter already has
    // the rank, and the Wizard states above take the first option of every box
    for (const { rule: set, flag } of originFlags(source)) {
        if (typeof set.rollOption !== 'string') continue;
        const waiting = source.rules.filter(r => r.key === 'ActiveEffectLike' && /^system\.(?:saves|proficiencies)\./.test(String(r.path)));
        for (const atom of new Set(waiting.flatMap(r => strings(r.predicate)).filter(a => a.startsWith(`${set.rollOption}:`)))) {
            const value = atom.slice(String(set.rollOption).length + 1);
            // level 20 and level 1: the Wizard gets some ranks later (Fortitude expert at 9)
            for (const level of [20, 1]) {
                extra.push(scenario(`mago-${level}-${source.kind}-${flag}=${value}`, () => withPicks(selectOrigin(baseSheet(source.ancestryId, level, [], 'mago'), source), [[`${source.kind}-${flag}`, value]], baseIds)));
            }
        }
    }
    // a Speed rule shows without the armor: its penalty takes the Speed down to the 5-foot floor and hides the rule
    const speedRules = source.rules.some(r => r.key === 'BaseSpeed' || strings(r.selector).some(s => s.includes('speed')));
    // states the default sheet cannot show, only for the rules that need them
    const variants: Array<[boolean, string, () => Character]> = [
        [rulesText.includes('hands-free') || speedRules, 'mani-libere', () => baseSheet(source.ancestryId, 20, [], 'mani-libere')],
        // also for flat bonuses: the Fighter's own circumstance bonus to initiative would hide another one
        [source.rules.some(r => r.key === 'MartialProficiency' || r.key === 'CriticalSpecialization' || r.key === 'FlatModifier' || /system\.(?:proficiencies|saves)\./.test(String(r.path))) || rulesText.includes('system.saves') || rulesText.includes('system.proficiencies'), 'mago', () => baseSheet(source.ancestryId, 20, [], 'mago')],
        // an ancestry that already has low-light vision (Elf), for a background or a versatile heritage that gives darkvision then
        [rulesText.includes('low-light-vision:from-ancestry') && (source.kind === 'background' || !getHeritageById(source.id)?.ancestrySlug), 'stirpe-con-visione-crepuscolare', () => baseSheet(ancestries.find(a => a.name === 'Elf')!.id, 20)],
    ];
    // a proficiency for a weapon the rule names (Aldori dueling sword) shows only with that weapon in hand
    const namedWeapons = source.rules.filter(r => r.key === 'MartialProficiency').flatMap(r => strings(r.definition)).map(s => s.replace(/^item:(?:base:)?/, ''));
    const weapon = namedWeapons.length ? getWeapons().find(w => namedWeapons.includes(slugOf(w.name))) : undefined;
    if (weapon) {
        const entry = { id: weapon.id, instanceId: 'kit-named', name: weapon.name, bulk: weapon.bulk, invested: false, worn: false, wielded: { hands: 1 } } as EquippedItem;
        variants.push([true, 'arma-nominata', () => recalculateCharacter({ ...base(), equipment: [...base().equipment, entry] })]);
    }
    // a proficiency for the weapon the player picks (Student of Archery) shows only with that pick and that weapon in hand, on the sheet that
    // lacks the rank: the Wizard for a martial weapon (as simple), the Fighter for an advanced one (as martial)
    const pickedWeaponSet = originFlags(source).find(({ flag }) => namedWeapons.some(atom => atom.endsWith(`rulesSelections.${flag}}`)));
    if (pickedWeaponSet) {
        const flag = pickedWeaponSet.flag;
        for (const [category, variant] of [['martial', 'mago'], ['advanced', 'base']] as const) {
            const picked = getWeapons().find(w => w.category === category && (w.range ?? 0) > 0 && !!w.baseItem && w.baseItem === slugOf(w.name))!;
            const entry = { id: picked.id, instanceId: 'kit-picked', name: picked.name, bulk: picked.bulk, invested: false, worn: false, wielded: { hands: 1 } } as EquippedItem;
            const sheet = () => { const c = baseSheet(source.ancestryId, 20, [], variant); return recalculateCharacter({ ...c, equipment: [...c.equipment, entry] }); };
            extra.push(scenario(`arma-scelta-${category}`, () => withPicks(selectOrigin(sheet(), source), [[`${source.kind}-${flag}`, picked.baseItem!]], baseIds)));
        }
    }
    // a modifier of an effect of the library that the source raises (Gazing Faun: Avert Gaze +2 → +4) shows only with the effect on
    const adjusted = source.rules.filter(r => r.key === 'AdjustModifier').map(r => String(r.slug));
    const effect = adjusted.length ? getEffectLibrary().find(e => adjusted.includes(slugOf(e.name))) : undefined;
    if (effect) variants.push([true, 'effetto-attivo', () => recalculateCharacter({ ...base(), activeEffects: [{ id: 'kit-effect', effectId: effect.id }] } as Character)]);
    for (const [needed, label, sheet] of variants) {
        if (!needed) continue;
        const state = scenario(label, () => pickFirsts(selectOrigin(sheet(), source), baseIds));
        extra.push(state);
        if (hasSwitchOff(state)) extra.push(scenario(`${label}+spunte`, () => allToggles(state.scenario.run())));
    }
    // the surki evolutions act only through Grand Metamorphosis: one state for each evolution of the heritage, with the feat that picks it
    const metamorphosis = getFeatById('grand-metamorphosis')!;
    const evolutions = source.rules.flatMap(r => (r.key === 'ActiveEffectLike' && r.path === 'flags.system.surki.evolutions' ? [(r.value as { value: string }).value] : []));
    for (const evolution of evolutions) {
        const feat = { featId: metamorphosis.rawId || metamorphosis.id, level: 9, source: 'ancestry' as const, slotType: 'ancestry' as const, choices: [evolution] };
        const state = scenario(`evoluzione=${evolution}`, () => pickFirsts(selectOrigin(baseSheet(source.ancestryId, 20, [feat]), source), baseIds));
        extra.push(state);
        if (hasSwitchOff(state)) extra.push(scenario(`evoluzione=${evolution}+spunte`, () => allToggles(state.scenario.run())));
    }
    // an effect that touches the Strikes (Aquatic Combat, Swimming Animal) with every pick of the source too: the unarmed attack it spares may not be the first
    if (effect && source.rules.some(r => r.key === 'AdjustModifier' && String(r.selector) === 'strike-attack-roll')) {
        for (const b of plain.slice(1)) {
            extra.push(scenario(`${b.scenario.label}+effetto-attivo`, () => recalculateCharacter({ ...b.scenario.run(), activeEffects: [{ id: 'kit-effect', effectId: effect.id }] } as Character)));
        }
    }
    return { source, baseIds, plain, extra, noPick, nodes };
}

/** A pick: box id and value */
type Pick_ = [string, string];

/** The given picks in order, then the first option of every box still empty (`keepEmpty` apart) */
function withPicks(start: Character, picks: Pick_[], baseIds: ReadonlySet<string>, keepEmpty: ReadonlySet<string> = new Set()): Character {
    const picked = picks.reduce((c, [boxId, value]) => pickBox(c, boxId, value, baseIds), start);
    return pickFirsts(picked, baseIds, keepEmpty);
}

/** Stable name of a rule inside its source: key and what it acts on, with an ordinal only when two rules read the same */
export function ruleId(source: OriginSource, index: number): string {
    const name = (r: Record<string, unknown>) => {
        const target = [r.selector, r.path, r.option, r.flag, r.uuid, r.type].flat().find(v => typeof v === 'string') as string | undefined;
        return `${String(r.key)}${target ? `(${target.replace(/^Compendium\.pf2e\.[a-z-]+\.Item\./, '')})` : ''}`;
    };
    const own = name(source.rules[index]);
    const same = source.rules.map((r, i) => [name(r), i] as const).filter(([n]) => n === own);
    return same.length > 1 ? `${own}#${same.findIndex(([, i]) => i === index) + 1}` : own;
}

/** Rule keys the sheet does not read by design: the whole key, with the reason (decisions already written in ruleCoverage.json) */
export const KEY_EXCEPTIONS: Record<string, string> = {
    TokenLight: 'ruleCoverage.json: luce del token nel VTT, l\'app non ha una mappa',
    Note: 'ruleCoverage.json: testo che Foundry mostra sulla carta del tiro; lo stesso testo è nella descrizione della voce',
};

/** Single rule forms the sheet does not show by design, each with the reason */
export const FORM_EXCEPTIONS: Array<{ reason: string; test: (rule: Record<string, unknown>) => boolean }> = [
    {
        reason: 'ruleCoverage.json (ItemAlteration, property:other-tags): etichetta interna di Foundry, nessun numero cambia',
        test: r => r.key === 'ItemAlteration' && r.property === 'other-tags',
    },
    {
        reason: 'ruleCoverage.json (ItemAlteration, property:description): testo aggiunto alla descrizione dell\'oggetto alterato, resta nella descrizione della voce',
        test: r => r.key === 'ItemAlteration' && r.property === 'description',
    },
    {
        reason: 'ruleCoverage.json (ActorTraits): i tratti della creatura contano per le condizioni di altre regole; la scheda non ha un elenco dei tratti',
        test: r => r.key === 'ActorTraits',
    },
    {
        reason: 'segna l\'eredità come versatile: la scheda lo sa già dalla stirpe mancante (ancestrySlug null)',
        test: r => r.key === 'ActiveEffectLike' && r.path === 'system.details.ancestry.versatile',
    },
    {
        reason: 'decisione dell\'utente (2026-11-22): le CD difensive le vede il GM, la scheda del giocatore non le mostra',
        test: r => r.key === 'FlatModifier' && [r.selector].flat().every(s => typeof s === 'string' && /(?:^|-)dc$/.test(s)),
    },
];

/** The d6 fist of these heritages is given by name (utils/fistStrike.ts): their `Strike {fist}` and die-size rules are not read as rules */
export function handledByName(source: OriginSource, rule: Record<string, unknown>): boolean {
    return FIST_D6_SOURCES.has(source.name) && ((rule.key === 'Strike' && rule.fist === true) || (rule.key === 'ItemAlteration' && rule.property === 'damage-dice-faces'));
}

/** A RollOption that no other rule of the source reads (the switches of a light, markers for other sources): nothing of ITS OWN can change */
export function optionReadByNothingHere(source: OriginSource, rule: Record<string, unknown>): boolean {
    if (rule.key !== 'RollOption' || typeof rule.option !== 'string') return false;
    const option = rule.option;
    return !source.rules.some(other => other !== rule && !excepted(other) && other.key !== 'RollOption'
        && strings(other).some(s => s === option || s.startsWith(`${option}:`)));
}

/** An open list of feats asked by the heritage picker (HeritageBrowser / applyHeritageFeat), and the grant of what is picked there */
export function askedByHeritagePicker(source: OriginSource, rule: Record<string, unknown>): boolean {
    if (source.kind !== 'heritage') return false;
    const open = source.rules.filter(r => r.key === 'ChoiceSet' && !Array.isArray(r.choices) && (r.choices as { itemType?: unknown } | undefined)?.itemType === 'feat');
    if (open.includes(rule)) return true;
    return rule.key === 'GrantItem' && open.some(r => String(rule.uuid).includes(`rulesSelections.${typeof r.flag === 'string' ? r.flag : defaultChoiceFlag(source.name)}}`));
}

const excepted = (rule: Record<string, unknown>) => !!KEY_EXCEPTIONS[String(rule.key)] || FORM_EXCEPTIONS.some(e => e.test(rule));

/**
 * Background rules the loader turns into its own fields at load time (`skillChoices`, `skillFeatGrants`): removing them from the live
 * rules changes nothing, so the ablation cannot judge them. Their effect is asserted directly by checkGrants and checkChoices.
 */
export function digestedByLoader(source: OriginSource, rule: Record<string, unknown>): boolean {
    if (source.kind !== 'background') return false;
    const skill = source.rules.find(r => r.key === 'ChoiceSet' && r.flag === 'skill');
    if (!skill) return false;
    if (rule === skill) return true;
    if (rule.key === 'ActiveEffectLike') return /system\.skills\.\{item\|flags[^}]*\.skill[^}]*\}\.rank/.test(String(rule.path));
    if (rule.key !== 'GrantItem') return false;
    // «{ feat, skill }» options grant the feat through `{item|flags…skill.feat}`; the others through a «rollOption:skill» predicate
    if (/rulesSelections\.skill\.feat\}/.test(String(rule.uuid))) return true;
    return typeof skill.rollOption === 'string' && strings(rule.predicate).some(p => p.startsWith(`${skill.rollOption as string}:`));
}

function strings(value: unknown, out: string[] = []): string[] {
    if (typeof value === 'string') out.push(value);
    else if (Array.isArray(value)) value.forEach(v => strings(v, out));
    else if (value && typeof value === 'object') Object.values(value).forEach(v => strings(v, out));
    return out;
}

/** The rules that wait for one of the source's own picks: through its roll option in a predicate or through `{item|flags...<flag>}` */
export function choiceDependentRules(source: OriginSource): number[] {
    const choices = originFlags(source);
    return source.rules.flatMap((rule, index) => {
        // `preselectChoices` only fills in the granted feat's own pick: the grant itself does not wait for ours
        const text = JSON.stringify({ ...rule, preselectChoices: undefined });
        const predicate = strings(rule.predicate);
        const depends = choices.some(({ rule: set, flag }) => set !== rule && (
            new RegExp(`rulesSelections\\.${flag}(?=[}.|])`).test(text)
            || (typeof set.rollOption === 'string' && predicate.some(p => p === set.rollOption || p.startsWith(`${set.rollOption as string}:`)))
        ));
        return depends ? [index] : [];
    });
}

// ---------------------------------------------------------------------------
// (1) every rule has an observable effect, (5) a rule that waits for a pick does nothing before it
// ---------------------------------------------------------------------------

/** A rule no surface but the stored sheet sees: the fields it changes there, to be read once (raw JSON with BH_SOLO_SCHEDA=1) */
export interface SeenOnlyBySheet { key: string; state: string; paths: string[] }

/** `onlySheet` given (BH_SOLO_SCHEDA=1): every other surface is tried in every state before the sheet; same findings, more time */
export function checkRules(ctx: SourceContext, onlySheet?: SeenOnlyBySheet[]): Finding[] {
    const { source } = ctx;
    return source.rules.flatMap((rule, index) => {
        if (excepted(rule) || digestedByLoader(source, rule) || optionReadByNothingHere(source, rule) || askedByHeritagePicker(source, rule) || handledByName(source, rule)) return [];
        // the states of the picks the rule names go first: the answer does not depend on the order, the time does
        const named = [...strings(rule.predicate).map(p => p.split(':').pop()!), ...strings(rule.predicate)];
        const states = [...ctx.plain, ...ctx.extra];
        const mentioned = states.filter(b => named.some(value => b.scenario.label.includes(`=${value}`)));
        const ordered = [...mentioned, ...states.filter(b => !mentioned.includes(b))];
        const hidden = new Set<string>();
        const skip = unreachable(String(rule.key));
        if (!onlySheet) {
            if (observedWithStrikes(source, index, ordered, skip, hidden)) return [];
        } else {
            if (observedAt(source, index, ordered, new Set([...skip, 'scheda']))) return [];
            const seen = observedWithStrikes(source, index, ordered, new Set(SECTIONS.map(s => s.name).filter(n => n !== 'scheda')), hidden);
            if (seen?.endsWith('/colpi')) return [];
            if (seen) {
                const state = ordered.find(b => `${b.scenario.label}/scheda` === seen)!;
                const without = withoutRule(source.rules, index, () => state.scenario.run());
                onlySheet.push({ key: `${source.kind}:${source.slug}:regola:${ruleId(source, index)}`, state: state.scenario.label, paths: diffPaths(state.sheet(), without) });
                return [];
            }
        }
        return [{ ...finding(source, 'regola', ruleId(source, index), String(index)), info: writes(hidden) }];
    });
}

/** What a rule or a pick with no visible effect still writes in the stored character */
const writes = (paths: ReadonlySet<string>) => (paths.size ? `scrive solo: ${[...paths].sort().join(' ')}` : 'non scrive niente');

export function checkNoPick(ctx: SourceContext): Finding[] {
    const { source } = ctx;
    // a nested box is not open before the pick that opens it (a nested ChoiceSet is not ablated: removing it changes how the others read)
    const open = new Set(sourceBoxes(ctx.noPick[0].sheet(), ctx.baseIds).map(b => b.id));
    const nested = originFlags(source).filter(({ rule, flag }) => rule.predicate !== undefined && choiceDependentRules(source).includes(source.rules.indexOf(rule)) && open.has(`${source.kind}-${flag}`))
        .map(({ rule, flag }) => finding(source, 'senza-scelta', `casella-annidata-aperta:${flag}`, String(source.rules.indexOf(rule))));
    return [...nested, ...choiceDependentRules(source).filter(index => source.rules[index].key !== 'ChoiceSet').flatMap(index => {
        // the boxes are left out: the box that asks the pick comes from the very rules that wait for it
        const seen = observedWithStrikes(source, index, ctx.noPick, new Set([...unreachable(String(source.rules[index].key)), 'scelte']), new Set());
        return seen ? [finding(source, 'senza-scelta', `${ruleId(source, index)}@${seen}`, String(index))] : [];
    })];
}

// ---------------------------------------------------------------------------
// (2) every ChoiceSet has its box, and every option reaches the sheet
// ---------------------------------------------------------------------------

/**
 * An option must reach the sheet only when some other rule reads it: through `{item|flags…<flag>}`, or through `<rollOption>:<value>`
 * in a predicate. Flavour options («Nessuna modifica», a family's temper) and picks that only name creature traits are left out.
 */
function optionIsRead(source: OriginSource, set: Record<string, unknown>, flag: string, value: string): boolean {
    return source.rules.some(rule => {
        if (rule === set || excepted(rule)) return false;
        if (new RegExp(`rulesSelections\\.${flag}(?=[}.|])`, 'i').test(JSON.stringify(rule))) return true;
        return typeof set.rollOption === 'string' && strings(rule.predicate).includes(`${set.rollOption}:${value}`);
    });
}

/** Does something change on the sheet, the plan boxes apart (they only echo the pick)? Read surface by surface, stopping at the first change */
function effectsDiffer(before: Baseline, after: Character): boolean {
    return SECTIONS.some(s => s.name !== 'scelte' && before.section(s.name) !== s.read(after));
}

export function checkChoices(ctx: SourceContext): Finding[] {
    const { source, baseIds } = ctx;
    const out: Finding[] = [];
    const base = () => selectOrigin(baseSheet(source.ancestryId, 20), source);
    // the heritage itself must be offered: by its ancestry's picker, or among the versatile ones
    if (source.kind === 'heritage') {
        const offered = getHeritageById(source.id)?.ancestrySlug ? getHeritagesForAncestry(source.ancestryId) : getVersatileHeritages();
        if (!offered.some(h => h.id === source.id)) out.push(finding(source, 'scelta', 'eredita-non-offerta'));
    }
    for (const { rule, flag } of originFlags(source)) {
        const boxId = `${source.kind}-${flag}`;
        if (!Array.isArray(rule.choices) && !(source.kind === 'background' && flag === 'skill' && source.skillChoices.length > 0)) {
            // dynamic list: a plan box of the origin, or the heritage feat picker
            const boxed = ctx.plain.some(b => sourceBoxes(b.sheet(), baseIds).some(p => p.parentId === source.kind && p.options.length > 0));
            const heritage = source.kind === 'heritage' ? getHeritageById(source.id) : undefined;
            const featPicker = !!heritage && parseHeritageFeatChoices(heritage).some(c => getHeritageFeatOptions(c, ctx.plain[0].sheet()).length > 0);
            if (!boxed && !featPicker) out.push(finding(source, 'scelta', `senza-casella:${flag}`, String(source.rules.indexOf(rule))));
            continue;
        }
        if (source.kind === 'background' && flag === 'skill') {
            // the background modal asks the skill: every option must be offered and train it
            const none = new Baseline({ label: 'senza-scelte', run: base });
            // fixed list: every option offered (a «{ skill, feat }» option names its skill); open list («any skill»): the offered ones
            const wanted = Array.isArray(rule.choices)
                ? (rule.choices as Array<{ value?: unknown }>).map(o => { const v = o.value as { skill?: unknown; slug?: unknown } | string; return typeof v === 'string' ? v : String(v?.skill ?? v?.slug); })
                : source.skillChoices;
            for (const skill of wanted) {
                if (!source.skillChoices.includes(skill)) { out.push(finding(source, 'scelta', `abilita-non-offerta:${skill}`, skill)); continue; }
                const chosen = selectOrigin(baseSheet(source.ancestryId, 20), source, skill);
                // a skill the Fighter already trains changes nothing by itself: what counts is that it is trained and the pick is stored
                if (!trainedOnSheet(chosen, skill) && !effectsDiffer(none, chosen)) out.push(finding(source, 'scelta', `opzione-senza-effetto:skill=${skill}`, skill));
            }
            continue;
        }
        // the state with every other pick made and this one still empty; a nested box shows up under the picks that open it
        const without = () => withPicks(base(), ctx.nodes.get(boxId) ?? [], baseIds, new Set([boxId]));
        const before = new Baseline({ label: `senza-${flag}`, run: without });
        const box = sourceBoxes(before.sheet(), baseIds).find(p => p.id === boxId);
        if (!box) {
            out.push(finding(source, 'scelta', `senza-casella:${flag}`, String(source.rules.indexOf(rule))));
            continue;
        }
        // a proficiency the Fighter already has shows on the Wizard (few proficiencies)
        const on = (level: number, variant: 'base' | 'mago') => new Baseline({
            label: `senza-${flag}-${variant}-${level}`,
            run: () => withPicks(selectOrigin(baseSheet(source.ancestryId, level, [], variant), source), ctx.nodes.get(boxId) ?? [], baseIds, new Set([boxId])),
        });
        // and a rank the class gives later shows at level 1
        const weaker = [on(20, 'mago'), on(1, 'mago'), on(1, 'base')];
        const offered = new Set(box.options.map(o => o.value));
        for (const option of getOriginChoices(source.kind, source.id).find(c => c.flag === flag)?.options ?? []) {
            if (!offered.has(option.value) || !optionIsRead(source, rule, flag, option.value)) continue;
            // the same value already picked in another box (the second resistance of Magical Experiment): two equal resistances are one
            if (Object.values(pickedValues(before.sheet(), source)).includes(option.value)) continue;
            // with the boxes the pick opens filled in too: the effect of a parent pick may wait for its child
            const chosenFrom = (state: Baseline) => pickFirsts(pickBox(state.sheet(), boxId, option.value, baseIds), baseIds);
            const hidden = new Set<string>();
            const silent = (state: Baseline) => {
                const chosen = chosenFrom(state);
                if (effectsDiffer(state, chosen)) return false;
                diffPaths(state.sheet(), chosen).forEach(path => hidden.add(path));
                return true;
            };
            if ([before, ...weaker].every(silent)) out.push({ ...finding(source, 'scelta', `opzione-senza-effetto:${flag}=${shortValue(option.value)}`, option.value), info: writes(hidden) });
        }
    }
    return out;
}

const shortValue = (value: string) => value.replace(/Compendium\.pf2e\.[a-z-]+\.Item\./g, '').slice(0, 80);

// ---------------------------------------------------------------------------
// (3) what is granted arrives once, at the right level
// ---------------------------------------------------------------------------

const countFeat = (c: Character, feat: LoadedFeat) => (c.feats ?? []).filter(f => getFeatById(f.featId)?.id === feat.id).length;

const pickedValues = (c: Character, source: OriginSource) => (source.kind === 'heritage' ? c.heritageChoices : c.backgroundChoices) ?? {};

/** The feats the data say the source grants in this state: system.items, GrantItem without conditions, the picked option, the picked skill */
export function expectedGrants(c: Character, source: OriginSource, unresolved?: Set<string>): LoadedFeat[] {
    const out = new Map<string, LoadedFeat>();
    const add = (ref: string, feat: LoadedFeat | undefined) => { if (feat) out.set(feat.id, feat); else unresolved?.add(ref); };
    const background = source.kind === 'background' ? getBackgrounds().find(b => b.id === source.id) : undefined;
    for (const id of background?.featIds ?? []) add(id, getFeatById(id));
    const skill = c.backgroundSkillChoice;
    const bySkill = skill ? background?.skillFeatGrants?.[skill] : undefined;
    if (bySkill) add(bySkill, getFeatById(bySkill));
    for (const rule of source.rules) {
        if (rule.key !== 'GrantItem' || rule.predicate !== undefined || typeof rule.uuid !== 'string') continue;
        if (!rule.uuid.includes('{') && rule.uuid.includes('.feats-srd.')) add(rule.uuid.replace(/^.*\.Item\./, ''), resolveGrantedFeat(rule.uuid));
    }
    const picks = pickedValues(c, source);
    for (const choice of getOriginChoices(source.kind, source.id)) {
        const option = choice.options.find(o => o.value === picks[choice.flag]);
        if (option?.featId) add(option.featId, getFeatById(option.featId));
    }
    return [...out.values()];
}

const trainedOnSheet = (c: Character, skill: string) => (c.skills ?? []).some(s => s.name.toLowerCase() === skill.toLowerCase() && s.proficiency !== 'untrained');
const sheetLores = (c: Character) => (c.skills ?? []).filter(s => /\blore$/i.test(s.name) && s.proficiency !== 'untrained').map(s => s.name);

const plainText = (html: string) => html.replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/@UUID\[[^\]]*\.([^\]]*)\]/g, '$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** The «trained in …» sentences the sheet has to honour: the conditions on a campaign persona trait are not the background's own training */
const trainingSentences = (description: string) => plainText(description).split(/(?<=\.)\s+/)
    .filter(s => /\btrained in\b/i.test(s) && !/\bpersona trait\b/i.test(s));

/** The sentences that leave a Lore to the player («a Lore skill related to …», «the Lore skill for your home settlement») */
export function freeLoreSentences(description: string): string[] {
    return trainingSentences(description).filter(s => /\b(?:a|an|one|any)\s+(?:[a-z]+\s+)?Lore skill\b|\bLore skill (?:related|about|for|of|pertaining|associated|tied)\b/.test(s));
}

/** The Lore skills the English text names in its «trained in …» sentences («the Genealogy Lore skill … the Underworld Lore skill») */
export function namedLores(description: string): string[] {
    // examples («such as Equine Lore, Feline Lore») are not trainings: parentheses and «such as» sentences are left out
    const sentences = trainingSentences(description).map(s => s.replace(/\([^)]*\)/g, ' ')).filter(s => !/\bsuch as\b|\bfor example\b|\be\.g\./i.test(s));
    const out = new Set<string>();
    for (const sentence of sentences) {
        for (const match of sentence.matchAll(/((?:[A-Z][A-Za-z'’-]*)(?: (?:of|the) [A-Z][A-Za-z'’-]*| [A-Z][A-Za-z'’-]*)*) Lore\b/g)) {
            const words = match[1].replace(/^(?:The|A|An|Your|One|Either|And|Or|Any|Also|In) /, '').trim();
            if (words && !/^(?:The|A|An|Your|One|Either|Any|Specific|Chosen|Appropriate|Related|Relevant)$/.test(words)) out.add(`${words} Lore`);
        }
    }
    return [...out];
}

export function checkGrants(ctx: SourceContext): Finding[] {
    const { source, baseIds } = ctx;
    const { report, list } = collector(source, 'concesso');
    const unresolved = new Set<string>();
    for (const b of ctx.plain) {
        const sheet = b.sheet();
        for (const feat of expectedGrants(sheet, source, unresolved)) {
            const n = countFeat(sheet, feat);
            if (n !== 1) report(`volte-${n}:${feat.id}`, b.scenario.label);
        }
    }
    unresolved.forEach(ref => report(`talento-non-risolto:${slugOf(ref)}`, ref));
    // the grants the loader digests from «{rollOption}:{skill}» predicates (not judged by the ablation)
    for (const rule of source.rules) {
        // a `{item|…skill.feat}` uuid is the loader's `skillFeatGrants`, already expected in every skill state
        if (!digestedByLoader(source, rule) || rule.key !== 'GrantItem' || typeof rule.uuid !== 'string' || rule.uuid.includes('{')) continue;
        const feat = resolveGrantedFeat(rule.uuid);
        const skills = strings(rule.predicate).map(p => p.split(':').pop()!).filter(s => source.skillChoices.includes(s));
        if (!feat) { report(`talento-non-risolto:${slugOf(rule.uuid.split('.').pop()!)}`, rule.uuid); continue; }
        for (const skill of skills) {
            const n = countFeat(selectOrigin(baseSheet(source.ancestryId, 20), source, skill), feat);
            if (n !== 1) report(`abilita-${skill}-talento-volte-${n}:${feat.id}`, String(source.rules.indexOf(rule)));
        }
    }
    // at level 1 the origin is already all there
    const levelOne = pickFirsts(selectOrigin(baseSheet(source.ancestryId, 1), source), baseIds);
    for (const feat of expectedGrants(levelOne, source)) {
        if (!levelOne.feats.some(f => getFeatById(f.featId)?.id === feat.id && f.level <= 1)) report(`assente-al-livello-1:${feat.id}`);
    }
    const first = ctx.plain.find(b => b.scenario.label === 'prime-scelte') ?? ctx.plain[0];
    // `choiceMap` is filled in from `choices` by the next recalculation: the same picks written twice, not a change of the sheet
    const settled = (c: Character) => stableJson({ ...c, feats: c.feats.map(({ choiceMap: _same, ...entry }) => entry) });
    if (settled(recalculateCharacter(first.sheet())) !== settled(first.sheet())) report('ricalcolo-non-stabile');
    // already taken by the player before choosing the origin, and the player's own stays. A repeatable feat keeps one copy per
    // source (fix QA E1-4, M). A non-repeatable one (lotto 1J): taken at the 2nd level, it sits beside what the origin gives at the
    // 1st (the origin is never blocked, the plan warns: sceltaTalenti C21); taken at the 1st, it stands for one of the origin's.
    // Reversed expectation (it was «never doubled»): docs/report/fix-1j-concessioni.md, «Decisione che cambia M»
    for (const feat of expectedGrants(ctx.plain[0].sheet(), source)) {
        const own = { featId: feat.rawId || feat.id, level: 2, source: 'skill' as const, slotType: 'skill' as const };
        const selected = selectOrigin(baseSheet(source.ancestryId, 20, [own]), source);
        const n = countFeat(selected, feat);
        const alone = countFeat(selectOrigin(baseSheet(source.ancestryId, 20), source), feat);
        const expected = isRepeatableFeat(feat) ? 2 : alone + 1;
        if (n !== expected) report(`gia-posseduto-volte-${n}-attese-${expected}:${feat.id}`);
        if (!isRepeatableFeat(feat)) {
            const atFirst = countFeat(selectOrigin(baseSheet(source.ancestryId, 20, [{ ...own, level: 1 }]), source), feat);
            if (atFirst !== Math.max(alone, 1)) report(`gia-posseduto-al-1-volte-${atFirst}-attese-${Math.max(alone, 1)}:${feat.id}`);
        }
        const removed = recalculateCharacter(source.kind === 'heritage'
            ? { ...selected, heritageId: undefined, heritageChoices: undefined }
            : { ...selected, backgroundId: undefined, backgroundChoices: undefined, backgroundSkillChoice: undefined, backgroundLoreChoice: undefined,
                feats: selected.feats.filter(f => !String(f.grantedBy ?? '').includes(source.id)) });
        if (countFeat(removed, feat) < 1) report(`gia-posseduto-perso-togliendo:${feat.id}`);
    }
    if (source.kind === 'background') {
        const background = getBackgrounds().find(b => b.id === source.id)!;
        const sheet = ctx.plain[0].sheet();
        for (const skill of background.trainedSkills ?? []) if (!trainedOnSheet(sheet, skill)) report(`abilita-non-addestrata:${slugOf(skill)}`);
        if (background.loreOptions.length === 1) {
            const n = sheetLores(first.sheet()).filter(l => l.toLowerCase() === background.loreOptions[0].toLowerCase()).length;
            if (n !== 1) report(`conoscenza-volte-${n}:${slugOf(background.loreOptions[0])}`);
        }
        // every Lore the text names can reach the sheet: on it in some state, or offered by a box
        const reachable = new Set(ctx.plain.flatMap(b => [
            ...sheetLores(b.sheet()),
            ...sourceBoxes(b.sheet(), baseIds, 'en').filter(p => p.id === 'background-lore').flatMap(p => p.options.map(o => o.value)),
        ]).map(l => l.toLowerCase().replace(/’/g, "'")));
        for (const lore of namedLores(background.description ?? '')) {
            if (!reachable.has(lore.toLowerCase().replace(/’/g, "'"))) report(`conoscenza-del-testo-irraggiungibile:${slugOf(lore)}`);
        }
        const loreBox = ctx.plain.some(b => sourceBoxes(b.sheet(), baseIds, 'en').some(p => p.id === 'background-lore'));
        // «Additional Lore» granted by the background asks the Lore in its own box
        if (!loreBox && background.loreOptions.length < 2 && !background.featIds.includes('additional-lore')) {
            for (const sentence of freeLoreSentences(background.description ?? '')) report('conoscenza-a-scelta-senza-casella', sentence);
        }
    }
    return list();
}

/** Background and heritage granting the same feat: both orders give the same feats, whatever is chosen first */
export function checkOrder(background: OriginSource, heritage: OriginSource, baseIds: ReadonlySet<string>): Finding[] {
    const feats = (c: Character) => (c.feats ?? []).map(f => getFeatById(f.featId)?.id ?? f.featId).sort();
    const start = () => baseSheet(heritage.ancestryId, 20);
    const a = feats(pickFirsts(selectOrigin(selectOrigin(start(), background), heritage), baseIds));
    const b = feats(pickFirsts(selectOrigin(selectOrigin(start(), heritage), background), baseIds));
    if (a.join() === b.join()) return [];
    // how many copies of each differing feat: background first → heritage first (shown in the finding, not part of its key)
    const count = (list: string[], id: string) => list.filter(x => x === id).length;
    const differing = [...new Set([...a, ...b])].filter(id => count(a, id) !== count(b, id));
    // a repeatable feat should keep one copy per source in both orders; a non-repeatable one should never be doubled
    const repeatableKind = [...new Set(differing.map(id => { const feat = getFeatById(id); return feat && isRepeatableFeat(feat) ? 'ripetibile' : 'non-ripetibile'; }))].sort().join('+');
    // one case for each feat that differs
    return differing.map(id => ({
        ...finding(background, 'concesso', `ordine-diverso-con:${heritage.slug}:${repeatableKind}`, id), info: `${id} ${count(a, id)}→${count(b, id)}`,
    }));
}

// ---------------------------------------------------------------------------
// (4) Italian names, boxes, Lore, modifier sources and descriptions
// ---------------------------------------------------------------------------

/** Names that are the same in the two languages on purpose (proper nouns, words Italian keeps), with the reason */
export const SAME_NAME_BY_CHOICE: Record<string, string> = {};

/** English words that cannot appear in an Italian description (function words and imperial units; none of them is an Italian word) */
const ENGLISH_IN_ITALIAN = /\b(the|you|your|with|their|gain|gains|from|when|feet|foot)\b/gi;
const RAW = /PF2E\.|Compendium\.|\{|\}|@[A-Z]/;
const RAW_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
const WORDS = /[A-Za-z]{3,}/;

type TranslatedOrigin = { name: string; nameIt?: string; descriptionIt?: string; rawDescriptionIt?: string };
const originEntity = (source: OriginSource) => (source.kind === 'heritage' ? heritages : backgrounds).find(e => e.id === source.id) as TranslatedOrigin | undefined;

/**
 * The English words of an Italian description as the player reads it, in lower case, one for each occurrence. The links are resolved
 * by the app's own cleaner: an unlabelled one shows the Italian name of its document, and the English name only when there is none.
 */
export function englishInShownText(description: string): string[] {
    return [...stripHtml(description, true).matchAll(ENGLISH_IN_ITALIAN)].map(match => match[1].toLowerCase());
}

/** The part of check (4) that needs no sheet (name and description): cheap, so every mode runs it on every source */
export function checkItalianData(source: OriginSource): Finding[] {
    const { report, list } = collector(source, 'italiano');
    const entity = originEntity(source);
    if (!entity?.nameIt) report('nome-mancante');
    else if (entity.nameIt === entity.name && !SAME_NAME_BY_CHOICE[`${source.kind}:${source.slug}`]) report('nome-uguale-all-inglese');
    const description = entity?.rawDescriptionIt || entity?.descriptionIt;
    if (!description) report('descrizione-mancante');
    else {
        // one case for each occurrence, so a new English word in a description already listed is counted
        englishInShownText(description).forEach((word, i) => report(`descrizione-con-inglese:${word}`, String(i)));
        [...description.matchAll(/PF2E\./g)].forEach((_match, i) => report('descrizione-con-chiave-grezza', String(i)));
    }
    return list();
}

/** The findings of `checkItalianData`, recognised from a key (the ratchet of a sample sees them for every source) */
export const IS_DATA_FINDING = /:italiano:(?:nome-|descrizione-)/;

export function checkItalian(ctx: SourceContext): Finding[] {
    const { source, baseIds } = ctx;
    const { report, list } = collector(source, 'italiano', checkItalianData(source));
    const entity = originEntity(source);
    const states = ctx.plain.filter(b => b.scenario.label === 'senza-scelte' || b.scenario.label === 'prime-scelte' || b.scenario.label.startsWith('abilita='));
    for (const state of states) {
        const itBoxes = sourceBoxes(state.sheet(), baseIds, 'it');
        const enBoxes = new Map(sourceBoxes(state.sheet(), baseIds, 'en').map(p => [p.id, p]));
        for (const box of itBoxes) {
            const where = box.id.replace(/\d+/g, 'N');
            for (const [what, textIt, textEn] of [['etichetta', box.label, enBoxes.get(box.id)?.label], ['domanda', box.prompt, enBoxes.get(box.id)?.prompt]] as const) {
                if (RAW.test(textIt) || RAW_SLUG.test(textIt)) report(`casella-${what}-grezza:${where}:${textIt}`, box.id);
                // the box headed by the origin's own name: that name is already judged by the name finding
                else if (textIt === textEn && WORDS.test(textIt) && textIt !== entity?.name) report(`casella-${what}-inglese:${where}:${textIt}`, box.id);
            }
            const english = new Map(enBoxes.get(box.id)?.options.map(o => [o.value, o.label]));
            for (const option of box.options) {
                if (RAW.test(option.label) || RAW_SLUG.test(option.label)) report(`voce-grezza:${where}:${option.label}`, `${box.id}=${option.value}`);
                else if (option.label === english.get(option.value) && WORDS.test(option.label)) report(`voce-inglese:${where}:${option.label}`, `${box.id}=${option.value}`);
            }
        }
    }
    const first = ctx.plain.find(b => b.scenario.label === 'prime-scelte') ?? ctx.plain[0];
    const before = new Set(sheetLores(baseSheet(source.ancestryId, 20)));
    for (const lore of sheetLores(first.sheet())) {
        if (!before.has(lore) && getLoreLabel(lore, 'it') === lore) report(`conoscenza-inglese:${lore}`);
    }
    if (entity?.nameIt && entity.nameIt !== entity.name) {
        const switched = ctx.extra.find(b => b.scenario.label === 'prime-scelte+spunte') ?? first;
        for (const modifier of listOptionalRollModifiers(switched.sheet(), { forStrike: true }) as Array<{ source: string; sourceIt?: string }>) {
            if (modifier.source === source.name && !modifier.sourceIt) report('modificatore-con-fonte-inglese', JSON.stringify(modifier));
        }
    }
    return list();
}
