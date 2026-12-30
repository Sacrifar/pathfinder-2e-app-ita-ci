import { afterEach, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getEffectiveFeats, getFeatsInPlay, getRedundantFeats, isRepeatableFeatId } from './featSlotUsage';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { getChoiceOptions } from './featChoiceOptions';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { calculateDedicationAdditionalChoices } from './dedicationAnalyzer';
import { isPlanChoiceRequired } from './planChoiceRequired';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { chooseCompanionType } from './animalCompanion';
import { COMPANION_FEAT_IDS, COMPANION_SOURCES } from './companionIds';
import { hasChoices } from './redundantFeatCopies';
import { getOwnQiSpellFeats } from './archetypeSpellFeats';
import { resetPlanRecalcMemo } from './planRecalc';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: k => k, getName: e => e.name, dataOrder: true };
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const effects = (c: Character) => JSON.stringify({
    feats: getEffectiveFeats(c).map(f => JSON.stringify([getFeatById(f.featId)?.id, f.level, f.choices])).sort(),
    skills: c.skills, saves: c.saves, hp: c.hitPoints, perception: c.perception, speed: c.speed, senses: c.senses,
    weapons: c.weaponProficiencies, armor: c.armorProficiencies, buffs: c.buffs, spells: c.spellcasting,
    companions: [c.rangerCompanion, c.druidCompanion, c.championCompanion, c.commanderCompanion],
    qi: c.monkQiTradition, seed: c.druidVerdantWeapon,
});
const featureBoxes = (c: Character) => getFeaturePlanChoices(c, labels).filter(b => b.parentId.startsWith('feat-'));
const pending = (c: Character, extra: boolean) => {
    const boxes = getFeatPlanChoices(c, labels);
    if (extra) {
        // levelSections suppresses mandatory questions on redundant feature rows.
        const redundant = getRedundantFeats(getFeatsInPlay(c));
        boxes.push(...featureBoxes(c).filter(b => !redundant.has(c.feats[Number(b.parentId.slice(5))])));
    }
    return boxes.filter(b => isPlanChoiceRequired(b, c.level)).map(b => b.label + '/' + b.prompt).sort();
};

afterEach(resetPlanRecalcMemo);

it('Mortal Herald registra la divinità sul PG e riapre la sola santificazione facoltativa', () => {
    const featId = getFeatById('mortal-herald-dedication')!.rawId!;
    const entry = { featId, level: 18, source: 'class', slotType: 'class', customSlot: true } satisfies CharacterFeat;
    const c = open({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!, feats: [entry] });
    const god = getFeatPlanChoices(c, labels).find(b => b.id === 'feat-0-deity')!;
    const chosen = god.select(c, 'deity-sarenrae');
    for (const feats of [chosen.feats, [...chosen.feats, { ...entry, level: 20 }], [{ ...entry, level: 16 }, ...chosen.feats]]) {
        const both = calc({ ...chosen, feats });
        for (const pg of [both, open(both)]) {
            expect(pg.deityId).toBe('deity-sarenrae');
            expect(pending(pg, false)).toEqual([]);
            const questions = getFeatPlanChoices(pg, labels).map(b => [b.id, b.optional, b.options.map(o => o.value)]);
            const expected = feats.flatMap((f, index) => getFeatById(f.featId)?.id === 'mortal-herald-dedication'
                ? [[`feat-${index}-mortalHeraldDedication`, true, ['holy']]] : []);
            expect(questions).toEqual(expected);
        }
    }
});

it('catalogo intero, copia vuota sopra e sotto con gli stessi effetti e le stesse domande dopo la riapertura', () => {
    const base = open({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')! });
    const errors: string[] = [];
    const trained = { ...base, skills: base.skills.map(s => ({ ...s, proficiency: 'trained' as const })) };
    let count = 0;
    let fallback = 0;
    let simulated = 0;
    // Discover feature questions in batches. Only the first qi feat shows the
    // shared tradition picker, so include all its possible owners explicitly.
    const catalog = getFeats().filter(f => !isRepeatableFeatId(f.rawId || f.id));
    const featureIds = new Set<string>();
    const row = (featId: string) => ({ featId, level: 18, source: 'class', slotType: 'class', customSlot: true } satisfies CharacterFeat);
    for (let i = 0; i < catalog.length; i += 50) {
        const feats = catalog.slice(i, i + 50).map(f => row(f.rawId || f.id));
        for (const b of featureBoxes({ ...base, feats })) featureIds.add(feats[Number(b.parentId.slice(5))].featId);
        for (const f of getOwnQiSpellFeats(base, feats)) featureIds.add(f.featId);
    }
    for (const feat of catalog) {
        const featId = feat.rawId || feat.id;
        // A custom slot lets archetype choices take effect without constructing every prerequisite chain.
        const entry = row(featId);
        // Start with a deity so the first answer belongs to the feat (domains or sanctification).
        const owner = feat.id === 'splinter-faith' || feat.id === 'mortal-herald-dedication'
            ? { ...base, deityId: 'deity-sarenrae' } : base;
        const empty = { ...owner, feats: [entry] };
        const extra = featureIds.has(featId) ? featureBoxes(empty) : [];
        const boxes = [...getFeatPlanChoices(empty, labels), ...extra];
        const parsed = parseFeatChoices(feat);
        if (!boxes.length && !parsed.length) parsed.push(...calculateDedicationAdditionalChoices(feat, trained, empty));
        if (!boxes.length && !parsed.length) continue;
        count++;
        const box = boxes.find(b => b.options.length || b.text);
        // Prefer a real selection. Hidden questions and empty menus can still have a saved answer.
        const withGrants = applyFeatSelection({ ...owner, feats: [] }, { ...entry, feat, grantedItems: parseGrantedItems(feat) }, 0)!;
        let selected = withGrants;
        if (box) {
            const source = COMPANION_SOURCES.find(s => COMPANION_FEAT_IDS[s].incredible === featId);
            if (source) {
                // Before picking the advancement, its only prompt belongs on the lower copy.
                const unpicked = calc({ ...empty, feats: [{ ...entry, level: 20 }, entry] });
                if (!featureBoxes(unpicked).some(b => b.parentId === 'feat-1' && isPlanChoiceRequired(b, 20))) {
                    errors.push(feat.id + ' avanzamento mancante');
                }
                selected = { ...selected, ...chooseCompanionType(selected, source, 'horse') };
            }
            selected = box.select(selected, box.options[0]?.value || 'Mining');
        } else {
            // A filtered-out choice is still valid saved data. Prefer an
            // unfiltered option, or simulate a legacy value if none exists.
            fallback++;
            const choice = parsed[0];
            const flag = choice?.flag ?? boxes[0].id;
            const option = choice && getChoiceOptions(choice)[0];
            if (!option) simulated++;
            const value = option || (choice?.type === 'skill' ? 'Stealth' : 'saved');
            selected = setFeatPlanChoice(withGrants, 0, flag, value, choice ? 0 : undefined);
        }
        const single = calc(selected);
        if (!single.feats.some(f => getFeatById(f.featId) === feat && hasChoices(f)) && !extra.length && !single.druidVerdantWeapon) {
            errors.push(feat.id + ' selezione senza risposta');
        }
        const saved = open(single);
        const snapshot = (c: Character) => ({
            original: c.feats.find(f => getFeatById(f.featId) === feat)!,
            expected: effects(c), questions: pending(c, extra.length > 0),
        });
        const plan = snapshot(single);
        const reopened = snapshot(saved);
        for (const below of [false, true]) {
            const blank = { ...entry, featId: feat.id, level: below ? 18 : 20 };
            const rows = selected.feats.map(f => below && f.level === entry.level ? { ...f, level: 20 } : f);
            const both = calc({ ...selected, feats: [...rows, blank] });
            const check = (c: Character, { original, expected, questions }: ReturnType<typeof snapshot>, phase: string) => {
                const copies = c.feats.filter(f => getFeatById(f.featId) === feat);
                const fail = (why: string) => errors.push([feat.id, below ? 'sotto' : 'sopra', phase, why].join(' '));
                const answers = (f: CharacterFeat) => JSON.stringify([f.choices ?? [], f.choiceMap ?? {}]);
                if (copies.length !== 2 || copies.some(f => answers(f) !== answers(original))) fail('risposte');
                const actual = effects(c);
                if (actual !== expected) {
                    const at = [...actual].findIndex((v, i) => expected[i] !== v);
                    fail('effetti ' + actual.slice(at, at + 80) + ' VS ' + expected.slice(at, at + 80));
                }
                const missing = pending(c, extra.length > 0);
                if (JSON.stringify(missing) !== JSON.stringify(questions)) fail('domande ' + missing + ' vs ' + questions);
            };
            check(both, plan, 'piano');
            check(open(both), reopened, 'riapertura');
        }
    }
    console.log('Catalogo', count, 'talenti con scelte, senza menu', fallback, 'risposte simulate', simulated, 'scarti', errors.length);
    expect(count).toBeGreaterThanOrEqual(382);
    expect(errors.slice(0, 24), String(count) + ' / ' + String(errors.length)).toEqual([]);
}, 60000);
