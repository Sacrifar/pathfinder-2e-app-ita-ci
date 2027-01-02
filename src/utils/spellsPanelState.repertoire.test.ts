import { expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { prepareCharacterUpdate } from './characterUpdate';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getSpellByStoredId } from './spellSlug';
import { getSpellPrintData } from './printSpells';
import { getEsotericPolymathAvailableSpells, setEsotericPolymathDailyPreparation } from './esotericPolymath';
import { getOccultEvolutionOptions } from './sorcererEvolutions';
import { applySecondaryClassViewUpdate, secondaryClassView } from './secondaryClassView';
import { addBrowserSpellTo, removeHeightenedVersionOf, toggleSignatureSpellOf, withoutRepertoireBase } from './spellsPanelState';

const fear = getSpellByStoredId('fear')!;
const dispel = getSpellByStoredId('dispel-magic')!;
const feat = (featId: string, level: number) => ({ featId, level, source: 'class' as const });
const build = (cls: string, level: number, patch: Partial<Character> = {}) =>
    prepareStoredCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, ...patch });
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const learn = (c: Character, spell = fear) => addBrowserSpellTo(c, spell, {
    activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
    browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
});
const known = (c: Character, spell = fear, ranks = [3]) => {
    const base = learn(c, spell);
    return { ...base, spellcasting: { ...base.spellcasting!, heightenedSpells: ranks.map(heightenedLevel => ({ spellId: spell.id, heightenedLevel })) } };
};
const remove = (c: Character, id = fear.id): Character =>
    ({ ...c, spellcasting: { ...c.spellcasting!, ...withoutRepertoireBase(c, id) } });
const printed = (c: Character, id = fear.id) => getSpellPrintData(c).entries[0].ranks
    .filter(r => r.spells.some(s => s.spell.id === id)).map(r => r.rank).sort((a, b) => a - b);

it.each(['cleanse-affliction', 'fireball'].flatMap(slug => [true, false].map(signatureFirst => ({ slug, signatureFirst }))))(
    '$slug, firma prima della base $signatureFirst: tolta la base resta la firma del dono', ({ slug, signatureFirst }) => {
        const spell = getSpellByStoredId(slug)!;
        const phoenix = slug === 'cleanse-affliction';
        const start = phoenix ? build('Sorcerer', 6, { classSpecializationId: 'bloodline_phoenix' })
            : build('Sorcerer', 17, { classSpecializationId: 'bloodline_imperial', feats: [
                { ...feat('crossblooded-evolution', 8), choiceMap: { bloodline: 'elemental', secondaryExemplar: 'fire' } },
                { ...feat('greater-crossblooded-evolution', 18), choiceMap: { crossGift0: spell.id } },
            ] });
        const low = toggleSignatureSpellOf(learn(start, dispel), dispel.id)!;
        const high = prepareCharacterUpdate({ ...(signatureFirst ? low : learn(low, spell)), level: phoenix ? 9 : 19 });
        const signed = toggleSignatureSpellOf(high, spell.id)!;
        const both = reopen(signatureFirst ? learn(signed, spell) : signed);
        const used = (c: Character) => getSpellPrintData(c).entries[0].ranks.find(r => r.rank === spell.rank)!.knownCount!;
        const ranks = phoenix ? [2, 3, 4, 5] : [3, 4, 5, 6, 7, 8, 9, 10];
        expect(printed(both, spell.id)).toEqual(ranks);
        const after = reopen(remove(both, spell.id));
        expect(used(after)).toBe(used(both) - 1);
        expect(after.spellcasting!.grantedSpells).toContain(spell.id);
        expect.soft(after.spellcasting!.signatureSpells).toEqual([dispel.id, spell.id]);
        expect(printed(after, spell.id)).toEqual(ranks);
    });

it.each([true, false])('Dedizione Bardo, base per prima %s: dimenticare Fear libera la firma anche dopo riapertura', baseFirst => {
    const c = known(build('Fighter', 10, { feats: [feat('bard-dedication', 2), feat('basic-bard-spellcasting', 4)] }));
    const signed = toggleSignatureSpellOf(c, fear.id)!;
    const left = baseFirst ? remove(signed) : removeHeightenedVersionOf(signed, fear.id, 3);
    expect(left.spellcasting!.signatureSpells).toEqual([fear.id]);
    const empty = reopen(left.spellcasting!.knownSpells.includes(fear.id) ? remove(left) : removeHeightenedVersionOf(left, fear.id, 3));
    expect.soft(empty.spellcasting!.signatureSpells ?? []).toEqual([]);
    const again = reopen(learn(toggleSignatureSpellOf(learn(empty, dispel), dispel.id)!));
    expect(printed(again, dispel.id)).toEqual([2, 3]);
    expect(printed(again)).toEqual([1]);
});

it('Deep Lore preso dopo lo scambio mantiene Soothe di 2° e 3°', () => {
    const c = build('Bard', 17, { classSpecializationId: 'muse_enigma', feats: [feat('deep-lore', 18)] });
    const soothe = getSpellByStoredId('soothe')!;
    const after = reopen(remove(known(c, soothe, [3, 2]), soothe.id));
    expect.soft(after.spellcasting!.spellRanks?.[soothe.id]).toBe(2);
    expect(printed(after, soothe.id)).toEqual([2, 3]);
    const up = prepareCharacterUpdate({ ...after, level: 18 });
    expect(printed(up, soothe.id)).toEqual([2, 3]);
    expect(printed(reopen(remove(up, soothe.id)), soothe.id)).toEqual([3]);
});

it('Esoteric Polymath mantiene Fear nel libro e la prepara come distintiva', () => {
    const c = build('Bard', 8, { classSpecializationId: 'muse_polymath', feats: [feat('esoteric-polymath', 2)] });
    const after = reopen(remove(known(c)));
    expect.soft(getEsotericPolymathAvailableSpells(after).find(s => s.spell.id === fear.id)?.isInRepertoire).toBe(true);
    expect(printed(setEsotericPolymathDailyPreparation(after, fear.id))).toEqual([1, 2, 3, 4]);
});

it('Arcane Evolution intensifica Fear senza dare un posto di 3° in più', () => {
    const talent = feat('arcane-evolution', 4);
    const c = build('Sorcerer', 8, { classSpecializationId: 'bloodline_imperial', feats: [talent] });
    const after = reopen(remove(known(c)));
    const daily = reopen({ ...after, feats: [{ ...talent, choiceMap: { dailySpell: fear.id, dailyRank: '3' } }] });
    expect.soft(printed(daily)).toEqual([1, 2, 3, 4]);
    expect(getSpellPrintData(daily).entries[0].ranks.find(r => r.rank === 3)).toMatchObject({ knownLimit: 4, knownCount: 2 });
});

it('Occult Evolution esclude Fear finché resta un grado noto', () => {
    const c = build('Sorcerer', 8, { classSpecializationId: 'bloodline_aberrant', feats: [feat('occult-evolution', 4)] });
    const after = reopen(remove(known(c)));
    expect(getOccultEvolutionOptions(after).some(s => s.id === fear.id)).toBe(false);
    expect(getOccultEvolutionOptions(reopen(remove(after))).some(s => s.id === fear.id)).toBe(true);
});

it.each(['Bard', 'Oracle', 'Psychic', 'Sorcerer', 'Summoner'])('%s e seconda classe, 5 → 2 → 5 e riacquisto', cls => {
    for (const second of [false, true]) {
        const c = second ? build('Fighter', 5, { variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
            secondaryClassId: getClassIdByName(cls)! }) : build(cls, 5);
        const view = (x: Character) => second ? secondaryClassView(x)! : x;
        const remaining = remove(known(view(c)));
        const after = second ? applySecondaryClassViewUpdate(c, remaining) : remaining;
        const low = reopen(prepareCharacterUpdate({ ...after, level: 2 }));
        const up = view(prepareCharacterUpdate({ ...low, level: 5 }));
        expect(up.spellcasting!.spellRanks?.[fear.id]).toBe(3);
        expect(printed(up)).toEqual([3]);
        expect(printed(learn(up))).toEqual([1, 3]);
        const signed = toggleSignatureSpellOf(up, fear.id)!;
        expect(remove(signed).spellcasting!.signatureSpells).not.toContain(fear.id);
    }
});
