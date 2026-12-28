import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import * as recalc from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatChoiceValue, parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection, openedFeatTarget } from './featSelection';
import { removeFeat } from './featActions';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: k => k, getName: e => e.name };
const calc = recalc.recalculateCharacter;
const def = (id: string) => getFeatById(id)!;
const sheet = () => calc({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id });
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const take = (c: Character, id: string, level: number, choices?: Record<string, string>) => {
    const source = id === 'multitalented' ? 'ancestry' : 'class';
    return applyFeatSelection(c, { feat: def(id), source, level, slotType: source, choices, grantedItems: parseGrantedItems(def(id)) }, 0)!;
};
const multi = (c: Character, id: string) => take(c, 'multitalented', 9, { multitalented: def(id).rawId! });
const copies = (c: Character, id: string) => c.feats.filter(f => def(f.featId) === def(id));
const answer = (c: Character, id: string, flag: string, value: string) =>
    setFeatPlanChoice(c, c.feats.indexOf(copies(c, id)[0]), flag, value);
const boxes = (c: Character, entry: CharacterFeat) => getFeatPlanChoices(c, labels, c.feats.indexOf(entry));
const sorcerer = 'sorcerer-dedication';

afterEach(() => {
    vi.restoreAllMocks();
    resetPlanRecalcMemo();
});

for (const manualFirst of [true, false]) for (const level of [4, 9, 14]) {
    it('Aberrant al ' + level + (manualFirst ? ' prima' : ' dopo') + ' di Multitalented', () => {
        const manual = (c: Character) => take(c, sorcerer, level);
        const grant = (c: Character) => multi(c, sorcerer);
        const one = answer((manualFirst ? manual : grant)(sheet()), sorcerer, 'bloodline', 'aberrant');
        // A manual pick already in play covers a later grant at selection.
        // Also exercise saved sheets which really contain both rows in that order.
        const both = manualFirst && level <= 9
            ? calc({ ...one, feats: [...one.feats, ...grant(sheet()).feats.filter(f => f.level === 9)] })
            : (manualFirst ? grant : manual)(one);
        const old = { ...both, feats: both.feats.map(f => def(f.featId) === def(sorcerer) && !!f.grantedBy === manualFirst
            ? { ...f, choices: undefined, choiceMap: undefined, planChoiceId: undefined } : f) };
        for (const c of [both, open(old), open(open(both)), calc({ ...open({ ...old, level: 1 }), level: 20 })]) {
            expect(getDedicationSpellcasting(c)?.tradition).toBe('occult');
            expect(c.skills.filter(s => s.proficiency === 'trained').map(s => s.name)).toEqual(expect.arrayContaining(['Intimidation', 'Occultism']));
            expect(copies(c, sorcerer).map(f => f.choices)).toEqual([['aberrant'], ['aberrant']]);
            expect(getEffectiveFeats(c).filter(f => def(f.featId) === def(sorcerer))).toMatchObject([{ level: Math.min(9, level) }]);
            expect(copies(c, sorcerer).flatMap(f => boxes(c, f)).filter(b => !b.optional && !b.value)).toEqual([]);
        }
    });
}

const monk = 'monk-dedication';
const at = (c: Character, id: string, level: number) => copies(c, id).find(f => f.level === level)!;
const edit = (c: Character, id: string, level: number, flag: string, value: string) =>
    setFeatPlanChoice(c, c.feats.indexOf(at(c, id, level)), flag, value);

for (const level of [9, 4]) for (const skillFirst of [false, true]) {
    it('Monk al ' + level + ', prima ' + (skillFirst ? 'Atletica' : 'l’attributo') + ', poi completa entrambe', () => {
        const empty = take(multi(sheet(), monk), monk, 4);
        const first = skillFirst ? edit(empty, monk, level, 'skill', 'athletics') : edit(empty, monk, level, 'attribute', 'str');
        for (const f of copies(first, monk)) {
            expect(getFeatChoiceValue(f, def(monk), skillFirst ? 'skill' : 'attribute')).toBe(skillFirst ? 'athletics' : 'str');
        }
        const full = skillFirst ? edit(first, monk, level, 'attribute', 'str') : edit(first, monk, level, 'skill', 'athletics');
        const low = open({ ...full, level: 1 });
        expect(getEffectiveFeats(low).some(f => def(f.featId) === def(monk))).toBe(false);
        for (const pg of [full, open(full), calc({ ...low, level: 20 })]) {
            expect(copies(pg, monk).map(f => f.choices)).toEqual([['str', 'athletics'], ['str', 'athletics']]);
            expect(pg.skills.find(s => s.name === 'Athletics')?.proficiency).toBe('trained');
            expect(boxes(pg, at(pg, monk, 4)).map(b => b.value)).toEqual(['str', 'athletics']);
        }
        const changed = open(edit(full, monk, level, 'attribute', 'dex'));
        expect(at(changed, monk, level).choices).toEqual(['dex', 'athletics']);
        expect(at(changed, monk, level === 9 ? 4 : 9).choices).toEqual(['str', 'athletics']);
    });
}

it('Monk conserva le risposte dopo aver tolto e rimesso la copia manuale', () => {
    const empty = take(multi(sheet(), monk), monk, 4);
    const both = edit(open(edit(empty, monk, 4, 'attribute', 'dex')), monk, 4, 'skill', 'athletics');
    const entryIndex = both.feats.indexOf(at(both, monk, 4));
    const target = openedFeatTarget(both, entryIndex)!;
    const one = removeFeat(both, { entryIndex, selectionType: target.pickerType!, selectionLevel: 4, selectionSlotIndex: target.slotIndex }, monk)!;
    expect(copies(one, monk).map(f => f.choices)).toEqual([['dex', 'athletics']]);
    expect(copies(open(take(one, monk, 4)), monk).map(f => f.choices)).toEqual([['dex', 'athletics'], ['dex', 'athletics']]);
});

it('Rogue completa la scelta per _id con quella per slug e conserva il valore salvato', () => {
    const id = 'rogue-dedication';
    const raw = def('concealing-legerdemain').rawId!;
    const skill = 'system.skills.thievery.rank';
    const source = edit(edit(multi(sheet(), id), id, 9, 'skillFeat', 'concealing-legerdemain'), id, 9, 'rogueDedication', skill);
    const pg = open(take(source, id, 4, { skillFeat: raw }));
    expect(at(pg, id, 4).choices).toEqual([skill, raw]);
    expect(at(pg, id, 4).choiceMap?.skillFeat).toBe(raw);
    expect(pg.skills.find(s => s.name === 'Thievery')?.proficiency).toBe('trained');
    expect(getEffectiveFeats(pg).filter(f => def(f.featId) === def(raw))).toMatchObject([{ level: 4 }]);
});

it('Monk conta le caselle una volta sola e non combina risposte diverse', () => {
    const row: CharacterFeat = { featId: monk, level: 4, source: 'class' };
    const full = { ...row, level: 12, choices: ['dex', 'athletics'] };
    const different = { ...row, choices: ['str'], choiceMap: { attribute: 'str', [monk + '_attribute_0']: 'str' } };
    const pg = open({ ...sheet(), feats: [different, { ...row, level: 6 }, full] });
    expect(at(pg, monk, 4).choices).toEqual(['str']);
    expect(at(pg, monk, 6).choices).toEqual(full.choices);
});

it('Monk completa le posizioni dalla mappa e lascia vuota la casella se una sola risposta è diversa', () => {
    const row: CharacterFeat = { featId: monk, level: 4, source: 'class' };
    const pg = calc({ ...sheet(), feats: [
        { ...row, choices: ['str'] },
        { ...row, level: 6, choiceMap: { attribute: 'dex' } },
        { ...row, level: 12, featId: def(monk).rawId!, choiceMap: { attribute: 'str', [def(monk).rawId + '_skill_1']: 'athletics' } },
    ] });
    expect(at(pg, monk, 4).choices).toEqual(['str', 'athletics']);
    expect(at(pg, monk, 6).choices).toEqual(['dex']);
    expect(at(pg, monk, 6).choiceMap).toEqual({ attribute: 'dex' });
});

it('Monk riconosce le vecchie chiavi lunghe come il lettore delle caselle', () => {
    const row: CharacterFeat = { featId: monk, level: 4, source: 'class' };
    const pg = open({ ...sheet(), feats: [
        { ...row, choiceMap: { old_attribute_0: 'str', [monk + '_skill_1']: '' } },
        { ...row, level: 12, choiceMap: { attribute: 'str', skill: 'athletics' } },
    ] });
    const manual = at(pg, monk, 4);
    expect(manual.choices).toEqual(['str', 'athletics']);
    expect(getFeatChoiceValue(manual, def(monk), 'skill', 1)).toBe('athletics');
});

it('Monk non completa se una vecchia chiave breve contraddice la fonte anche in presenza di un alias', () => {
    const row: CharacterFeat = { featId: monk, level: 4, source: 'class' };
    const choiceMap = { attribute: 'dex', [monk + '_attribute_0']: 'str' };
    const pg = open({ ...sheet(), feats: [
        { ...row, choiceMap },
        { ...row, level: 12, choices: ['str', 'athletics'] },
    ] });
    expect(at(pg, monk, 4).choiceMap).toEqual(choiceMap);
    expect(at(pg, monk, 4).choices?.[1]).toBeFalsy();
});

it('Monk a parità di risposte preferisce concessione e poi ordine del piano, anche al 1°', () => {
    const row: CharacterFeat = { featId: monk, level: 9, source: 'class', choices: ['str'] };
    const blank: CharacterFeat = { featId: monk, level: 4, source: 'class' };
    const grant = answer(multi(sheet(), monk), monk, 'attribute', 'dex');
    for (const level of [1, 20]) {
        expect(at(open({ ...grant, level, feats: [row, ...grant.feats, blank] }), monk, 4).choices).toEqual(['dex']);
        expect(at(open({ ...sheet(), level, feats: [row, { ...row, choices: ['dex'] }, blank] }), monk, 4).choices).toEqual(['str']);
    }
});

for (const [id, flag, value, skill, other] of [
    ['swashbuckler-dedication', 'swashbucklersStyle', 'braggart', 'intimidation', 'fencer'],
    ['thaumaturge-dedication', 'implement', 'amulet', 'occultism', 'wand'],
]) {
    it(id + ' completa la copia compatibile anche con una risposta per volta', () => {
        const empty = take(multi(sheet(), id), id, 4);
        const full = edit(edit(empty, id, 9, flag, value), id, 9, 'skill', skill);
        expect(at(open(full), id, 4).choices).toEqual([value, skill]);
    });
    it(id + ' completa le risposte uguali, anche indicizzate, e conserva quelle diverse', () => {
        const source = answer(answer(multi(sheet(), id), id, flag, value), id, 'skill', skill);
        const both = take(source, id, 4);
        const legacy = { ...both, feats: both.feats.map(f => f.level === 4
            ? { ...f, choices: [value], choiceMap: { [flag]: value } } : f) };
        for (const c of [both, open(legacy), open(open(both))]) {
            expect(copies(c, id).map(f => f.choices)).toEqual([[value, skill], [value, skill]]);
            expect(boxes(c, copies(c, id)[1]).filter(b => !b.value)).toEqual([]);
        }
        const different = open(take(source, id, 4, { [flag]: other }));
        expect(at(different, id, 4).choices).toEqual([other]);
        const indexed = open(take(source, id, 4, { [id + '_' + flag + '_0']: value }));
        expect(at(indexed, id, 4).choices).toEqual([value, skill]);
        const onlySkill = { ...both, feats: both.feats.map(f => f.level === 4
            ? { ...f, choices: ['', skill], choiceMap: { [id + '_skill_1']: skill } } : f) };
        expect(at(open(onlySkill), id, 4).choices).toEqual([value, skill]);
        const flagsOnly = { ...both, feats: both.feats.map(f => def(f.featId) === def(id)
            ? { ...f, choices: undefined, choiceMap: { [flag]: value } } : f) };
        expect(copies(open(flagsOnly), id).map(f => f.choices)).toEqual([[value], [value]]);
    });
}

// Schede vecchie: la scelta sta solo nel campo comune dell'archetipo, e una copia ha già una risposta per un'ALTRA casella.
// Gunslinger e Werecreature fanno una sola domanda: lì l'altra voce è una vecchia chiave sconosciuta, che si conserva.
for (const [id, modal, flag, value, other, otherKey, otherValue] of [
    ['swashbuckler-dedication', { swashbucklerArchetype: { selectedStyle: 'braggart' } }, 'swashbucklersStyle', 'braggart', 'fencer', 'skill', 'intimidation'],
    ['thaumaturge-dedication', { thaumaturgeArchetype: { selectedImplement: 'amulet' } }, 'implement', 'amulet', 'wand', 'skill', 'occultism'],
    ['werecreature-dedication', { werecreatureArchetype: { selectedType: 'werebear' } }, 'werecreatureDedication', 'werebear', 'werebat', 'custom', 'nota'],
    ['gunslinger-dedication', { gunslingerArchetype: { selectedWay: 'sniper' } }, 'way', 'sniper', 'drifter', 'custom', 'nota'],
    ['psychic-dedication', { psychicArchetype: { selectedConsciousMind: 'the-infinite-eye', selectedPsiCantrips: [] } }, 'consciousMind', 'the-infinite-eye', 'the-silent-whisper', 'psiCantrip', 'daze'],
] as [string, unknown, string, string, string, string, string][]) {
    const row = (level: number, more: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId: id, level, source: 'class', slotType: 'class', ...more });
    const old = (...feats: CharacterFeat[]) => ({ ...sheet(), ...modal as Partial<Character>, feats });
    const answers = (c: Character) => copies(c, id).map(f => [getFeatChoiceValue(f, def(id), flag, 0), getFeatChoiceValue(f, def(id), flag), getFeatChoiceValue(f, def(id), otherKey) || f.choiceMap?.[otherKey]]);
    const saved = (c: Character) => JSON.stringify(copies(c, id).map(f => [f.choices, f.choiceMap]));

    it(id + ' importa il vecchio campo comune se nessuna copia risponde a quella casella', () => {
        const partial = { choiceMap: { [otherKey]: otherValue } };
        for (const featId of [id, def(id).rawId!]) for (const rows of [
            [row(4, partial), row(12)], [row(4), row(12, partial)], [row(4, partial), row(12, partial)],
        ]) {
            const pg = old(...rows.map(f => ({ ...f, featId })));
            const first = open(pg);
            for (const c of [first, open(first), calc({ ...open({ ...pg, level: 1 }), level: 20 })]) {
                expect(answers(c)).toEqual([[value, value, otherValue], [value, value, otherValue]]);
                expect(boxes(c, at(c, id, 4)).filter(b => !b.optional && !b.value)).toEqual([]);
            }
            expect(saved(open(first))).toBe(saved(first));
        }
    });

    it(id + ' non importa se una copia risponde già a quella casella, in qualunque forma', () => {
        for (const answered of [
            { choices: [other] }, { choiceMap: { [flag]: other } }, { choiceMap: { [`${id}_${flag}_0`]: other } }, { choiceMap: { [`${def(id).rawId}_${flag}_0`]: other } },
            { choices: [other], choiceMap: { [flag]: '' } }, { choiceMap: { [flag]: '', [`${id}_${flag}_0`]: other } },
        ]) for (const rows of [[row(4, answered), row(12)], [row(4), row(12, answered)], [row(4, answered), row(12, { choiceMap: { [otherKey]: otherValue } })]]) {
            const first = open(old(...rows));
            for (const c of [first, open(first)]) {
                expect(saved(c)).toContain(other);
                expect(saved(c)).not.toContain(value);
            }
        }
    });

    it(id + ' con una copia sola, o due vuote, importa come prima', () => {
        for (const rows of [[row(4)], [row(4, { choiceMap: { [otherKey]: otherValue } })], [row(4), row(12)]]) {
            expect(answers(open(old(...rows))).map(a => a[0])).toEqual(rows.map(() => value));
        }
        expect(answers(open(old(row(4, { choices: [other] })))).map(a => a[0])).toEqual([other]);
    });
}

it('Swashbuckler con due copie e lo stile nel vecchio campo comune ha stile e abilità, in ogni forma salvata', () => {
    const id = 'swashbuckler-dedication', style = id + '_swashbucklersStyle_0', skill = id + '_skill_1';
    const row = (level: number, more: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId: id, level, source: 'class', slotType: 'class', ...more });
    for (const partial of [
        { choices: ['', 'intimidation'] },
        // Vecchio elenco compatto: la prima posizione è l'abilità, non lo stile
        { choices: ['intimidation'], choiceMap: { [skill]: 'intimidation' } },
        // Stile svuotato: una chiave vuota non è una risposta e non nasconde il valore importato
        { choices: ['', 'intimidation'], choiceMap: { [style]: '', [skill]: 'intimidation' } },
    ]) for (const rows of [[row(4, partial), row(12)], [row(4), row(12, partial)], [row(4, partial), row(12, partial)]]) {
        const pg = { ...sheet(), swashbucklerArchetype: { selectedStyle: 'braggart' } as Character['swashbucklerArchetype'], feats: rows };
        const first = open(pg);
        for (const c of [first, open(first)]) {
            expect(copies(c, id).map(f => f.choices)).toEqual([['braggart', 'intimidation'], ['braggart', 'intimidation']]);
            expect(c.skills.find(s => s.name === 'Intimidation')?.proficiency).toBe('trained');
            expect(boxes(c, at(c, id, 4)).map(b => b.value)).toEqual(['braggart', 'intimidation']);
        }
        expect(open(first).feats).toEqual(first.feats);
    }
});

it('Psychic importa solo la casella senza risposta e completa la copia che resta indietro', () => {
    const id = 'psychic-dedication', mind = 'the-silent-whisper';
    const psychicArchetype = { selectedConsciousMind: 'the-infinite-eye', selectedPsiCantrips: ['guidance'] } as unknown as Character['psychicArchetype'];
    const row: CharacterFeat = { featId: id, level: 4, source: 'class', slotType: 'class' };
    const read = (c: Character) => copies(c, id).map(f => [f.choices?.[0], f.choiceMap?.psiCantrip]);
    // Come con una copia sola: la mente scritta resta, il trucchetto arriva dal campo comune
    expect(read(open({ ...sheet(), psychicArchetype, feats: [{ ...row, choices: [mind] }] }))).toEqual([[mind, 'guidance']]);
    for (const c of [{ ...row, choices: [mind] }, row]) {
        const pg = open({ ...sheet(), psychicArchetype, feats: [{ ...row, choices: [mind] }, { ...c, level: 12 }] });
        expect(read(pg)).toEqual([[mind, 'guidance'], [mind, 'guidance']]);
        expect(read(open(pg))).toEqual(read(pg));
    }
});

for (const [id, first, second] of [
    ['marshal-dedication', 'intimidation-trained', 'diplomacy-trained'],
    ['druid-dedication', 'animal', 'animal'],
    ['oracle-dedication', 'battle', 'battle'],
    [sorcerer, 'aberrant', 'aberrant'],
]) {
    it(id + ' al 14° ha le stesse caselle e opzioni della copia da sola', () => {
        const earlier: CharacterFeat = { featId: id, level: 8, source: 'class', choices: [first] };
        const later: CharacterFeat = { ...earlier, featId: def(id).rawId!, level: 14, choices: [second] };
        const menu = (c: Character) => boxes(c, copies(c, id).find(f => f.level === 14)!)
            .map(b => [b.prompt, b.value, b.options.map(o => o.value)]);
        const base = sheet();
        const alone = menu(calc({ ...base, feats: [later] }));
        expect(alone.length).toBeGreaterThan(0);
        const both = calc({ ...base, feats: [earlier, later] });
        expect(menu(both)).toEqual(alone);
        expect(menu(open(both))).toEqual(alone);
    });
}

it('due Dedizioni doppie condividono i ricalcoli a parità di ramo e livello', () => {
    const pg = calc({ ...sheet(), feats: ['pirate-dedication', 'inventor-dedication'].flatMap((featId, i) =>
        [4, 12].map(level => ({ featId, level: level + i * 2, source: 'class' as const, slotType: 'class' as const }))) });
    resetPlanRecalcMemo();
    const spy = vi.spyOn(recalc, 'recalculateCharacter');
    const slots = getFeatPlanChoices(pg, labels);
    const builds = spy.mock.calls.filter(([, opts]) => opts?.grantsResolved).map(([c]) => JSON.stringify([c.level, c.feats]));
    expect(slots.length).toBeGreaterThan(0);
    expect(builds.length).toBe(new Set(builds).size);
    spy.mockClear();
    expect(JSON.stringify(getFeatPlanChoices(structuredClone(pg), labels))).toBe(JSON.stringify(slots));
    expect(spy).not.toHaveBeenCalled();
});
