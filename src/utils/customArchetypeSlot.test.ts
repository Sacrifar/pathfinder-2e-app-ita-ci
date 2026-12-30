/**
 * Pacchetto personale: un talento d'archetipo scelto dal posto di classe, di Archetipo Gratuito o della seconda classe.
 * Qualunque sia il suo tipo (automatico, «archetipo», «classe») la scheda deve restare la stessa a ogni passo.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import type { CustomFeat, CustomPack } from '../types/customPack';
import { getCharacterActions, isOwnedClassFeatAction } from './characterActions';
import { recalculateCharacter } from './characterRecalculator';
import { getCustomPack, setCustomPack } from './customPack';
import { pickFeat, removeFeat, type FeatPickerPlace } from './featActions';
import { parseGrantedItems } from './featChoiceParsing';
import { checkSlotFeatPrerequisites, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats } from './featOffers';
import { FEAT_PICKER_SLOT, findOpenSlotFeatIndex } from './featSelection';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatSlotRows, isFeatWithoutSlot } from './featSlotRows';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';

type Picker = 'classFeat' | 'archetypeFeat' | 'secondClassFeat';
const def = (name: string, level: number, traits: string[], required?: string, category?: CustomFeat['category']): CustomFeat => ({
    id: 'custom:' + name.toLowerCase().replace(/ /g, '-'), name, level, traits, category, actionType: 'passive', timesTakable: 1,
    requirements: required ? [{ type: 'feat', featName: required }] : [], effects: [], description: '',
});
const pack = (category?: CustomFeat['category']) => [
    def('Cool Dedication', 2, ['Archetype', 'Dedication'], undefined, category),
    def('Cool Move', 4, ['Archetype'], 'Cool Dedication', category),
    def('Ghost Move', 4, ['Archetype'], 'Ghost Dedication', category),
];
const name = (f: CharacterFeat) => getFeatById(f.featId)!.name;
const at = (selectionType: Picker, selectionLevel: number): FeatPickerPlace =>
    ({ selectionType, selectionLevel, selectionSlotIndex: 0, entryIndex: null });

/** Like FeatBrowser: only a listed and selectable feat can be picked, with the source the picker gives it. */
function choose(c: Character, picker: Picker, level: number, wanted: string): Character {
    const archetypeOnly = picker === 'archetypeFeat';
    const openSlotFeatIndex = findOpenSlotFeatIndex(c, FEAT_PICKER_SLOT[picker], level, 0);
    const classId = archetypeOnly ? undefined : picker === 'classFeat' ? c.classId : c.secondaryClassId;
    const feat = getSlotFeats(getFeats(), { character: c, category: 'class', slotCategory: 'class', level, classId, archetypeOnly, openSlotFeatIndex })
        .find(f => f.name === wanted);
    expect(feat, `${wanted} nell'elenco`).toBeDefined();
    const seen = getPrerequisiteCharacter(c, level, undefined, openSlotFeatIndex)!;
    expect(checkSlotFeatPrerequisites(feat!, c, seen, { archetypeOnly, classId }).met, wanted).toBe(true);
    return pickFeat(c, at(picker, level), { feat: feat!, source: getPickedFeatSource(feat!, 'class'), grantedItems: parseGrantedItems(feat!) })!;
}

/** What the player sees: the occupant of each slot, the rows without a slot, what is in play, warnings and counts. */
function view(c: Character) {
    const rows = [2, 4].flatMap(level => getFeatSlotRows(c, level));
    const picks = (feats: CharacterFeat[]) => feats.filter(f => !f.grantedBy).map(name);
    return {
        slots: rows.filter(r => r.feat).map(r => [r.slot.type, r.feat!.level, name(r.feat!), r.feat!.source]),
        outside: c.feats.filter(f => isFeatWithoutSlot(c, f, rows)).map(name),
        inPlay: picks(getEffectiveFeats(c)),
        warned: getUnmetDedicationFeats(c).map(u => [name(u.feat), u.missing]),
        counts: Object.entries(c.archetypeDedications ?? {}).map(([k, v]) => [k, v.dedicationLevel, v.featsCount]),
        plan: picks(c.feats),
    };
}

describe('talento d’archetipo personale scelto dal posto', () => {
    let previous: CustomPack;
    beforeEach(() => { previous = getCustomPack(); });
    afterEach(() => { setCustomPack(previous); });

    const sheet = (): Character => {
        const c = createEmptyCharacter();
        return recalculateCharacter({
            ...c, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!, level: 20,
            variantRules: { ...c.variantRules, freeArchetype: true, dualClass: true },
        });
    };

    it('il filtro Classe comprende la mossa personale di archetipo al livello in cui è scelta', () => {
        const feats = pack('archetype');
        feats[1].actionType = 'action';
        setCustomPack({ ...previous, feats });
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4 });
        const c = choose(choose(base, 'classFeat', 2, 'Cool Dedication'), 'classFeat', 4, 'Cool Move');
        expect(getCharacterActions(c, 'it').find(a => a.name === 'Cool Move')?.category).toBe('class');
        expect(isOwnedClassFeatAction(c, 'Cool Move')).toBe(true);
        expect(isOwnedClassFeatAction({ ...c, level: 3 }, 'Cool Move')).toBe(false);
    });

    /** Same steps for every type of the pack feat. Returns what is seen after each one. */
    function play(category: CustomFeat['category'], picker: Picker, dedication: string, move: string) {
        setCustomPack({ ...previous, feats: pack(category) });
        const steps: Record<string, ReturnType<typeof view>> = {};
        const start = sheet();
        const both = choose(choose(start, picker, 2, dedication), picker, 4, move);
        steps.scelti = view(both);
        const bySlug = { ...both, feats: both.feats.map(f => ({ ...f, featId: getFeatById(f.featId)!.id })) };
        steps.riaperta = view(prepareStoredCharacter(structuredClone(bySlug)));
        const low = prepareStoredCharacter(structuredClone(recalculateCharacter({ ...both, level: 1 })));
        steps.alPrimo = view(low);
        steps.ritorno = view(recalculateCharacter({ ...low, level: 20 }));
        const other = picker === 'archetypeFeat' ? 'Ghoul Dedication' : picker === 'classFeat' ? 'Double Slice' : 'Nimble Dodge';
        const replaced = choose(both, picker, 4, other);
        steps.sostituito = view(replaced);
        steps.ripreso = view(choose(replaced, picker, 4, move));
        // Replacing only the Dedication leaves the pick in the plan, out of play and with the warning.
        steps.senzaDedizione = view(choose(both, picker, 2, other));
        // Null when «Remove» finds nothing in the slot: the sheet stays as it was.
        const id = (wanted: string) => both.feats.find(f => name(f) === wanted)!.featId;
        steps.rimosso = view(removeFeat(both, at(picker, 4), id(move)) ?? both);
        steps.rimossaDedizione = view(removeFeat(both, at(picker, 2), id(dedication)) ?? both);
        return steps;
    }

    it.each(['classFeat', 'archetypeFeat', 'secondClassFeat'] as const)('%s: tipo automatico e «archetipo» come il tipo «classe»', picker => {
        for (const [dedication, move] of [['Cool Dedication', 'Cool Move'], ['Ghost Dedication', 'Ghost Move']]) {
            const wanted = play('class', picker, dedication, move);
            const slot = FEAT_PICKER_SLOT[picker];
            expect(wanted.scelti.slots).toEqual([[slot, 2, dedication, 'class'], [slot, 4, move, 'class']]);
            expect(wanted.scelti).toMatchObject({ outside: [], inPlay: [dedication, move], warned: [] });
            expect(wanted.scelti.counts).toEqual([[dedication.replace(' Dedication', '').toLowerCase(), 2, 2]]);
            expect(wanted.rimosso.inPlay).toEqual([dedication]);
            expect(wanted.rimossaDedizione.plan).toEqual([]);
            expect(wanted.sostituito.plan).not.toContain(move);
            expect(wanted.senzaDedizione.warned).toEqual([[move, [dedication]]]);
            expect(wanted.senzaDedizione.inPlay).not.toContain(move);
            for (const category of [undefined, 'archetype'] as const) {
                expect.soft(play(category, picker, dedication, move), `${category ?? 'automatico'}, ${move}`).toEqual(wanted);
            }
        }
    });

    it('da «tutti» resta un talento in più, le voci già salvate come «bonus» non cambiano', () => {
        for (const category of [undefined, 'archetype'] as const) {
            setCustomPack({ ...previous, feats: pack(category) });
            const move = getFeatById('custom:cool-move')!;
            expect(getPickedFeatSource(move, undefined)).toBe('bonus');
            const saved: CharacterFeat = { featId: move.id, level: 4, source: 'bonus', slotType: 'class' };
            const opened = prepareStoredCharacter(structuredClone({ ...sheet(), feats: [saved] }));
            expect(opened.feats.filter(f => !f.grantedBy)).toEqual([expect.objectContaining(saved)]);
            expect(view(opened).slots).toEqual([]);
        }
    });
});
