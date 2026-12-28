import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { getSpellById, getSpells } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type CharacterFeat } from '../types/character';
import { provaSequenze } from './__fixtures__/sequenzeCasuali';
import { getFeatPlanChoices } from './featPlanChoices';
import { processInnateSpellsFromFeats } from './featSkillEffects';
import { innateFeatSlot } from './innateRows';

const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
const pick = fc.constantFrom('', 'occult', 'divine', 'both');
const copy = fc.record({
    saved: fc.constantFrom('', '', 'occult', 'divine'),
    spells: fc.oneof(fc.constant([]), fc.tuple(pick, pick, pick)),
});

it('Esoteric, ogni menu offre esattamente le scelte che il ricalcolo conserva insieme alle altre attive', async () => {
    // At a given rank all spells with the same two tradition flags are interchangeable,
    // except for the exact spell already held by the other copy.
    const groups = new Map<string, string[]>();
    for (const spell of getSpells()) {
        if (spell.rank < 1 || spell.rank > 6 || spell.isRitual || spell.traits.includes('focus') || spell.traits.includes('cantrip')) continue;
        const lists = ['occult', 'divine'].filter(t => spell.traditions.includes(t));
        if (!lists.length) continue;
        const key = spell.rank + (lists.length === 2 ? 'both' : lists[0]);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(spell.id);
    }
    const fighter = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 14, spellcasting: undefined };
    const active = (feats: CharacterFeat[]) => processInnateSpellsFromFeats({ ...fighter, feats }).spellcasting!.innateSpells!;
    const builds = fc.record({ base: fc.array(copy, { minLength: 1, maxLength: 2 }), greater: fc.array(copy, { maxLength: 2 }) });
    await provaSequenze(builds, { seme: 967, casi: 32 }, ({ base, greater }, log) => {
        log.push(JSON.stringify({ base, greater }));
        const feats: CharacterFeat[] = [{ featId: 'palatine-detective-dedication', source: 'class', level: 2 }];
        for (const [rows, first, featId] of [[base, 1, 'esoteric-spellcasting'], [greater, 4, 'greater-esoteric-spellcasting']] as const) {
            rows.forEach(({ saved, spells }, i) => {
                const choiceMap: Record<string, string> = {};
                if (saved) choiceMap.tradition = saved;
                spells.forEach((list, j) => {
                    if (list) choiceMap['spell' + (first + j)] = groups.get(first + j + list)![i];
                });
                feats.push({ featId, source: 'class', level: (first === 1 ? 4 : 12) + 2 * i, choiceMap });
            });
        }
        const before = active(feats);
        // Even a copy without spells can have a valid explicit tradition. Check it on that
        // exact copy, including old plans where two copies claim the same tradition.
        const validTradition = (rows: CharacterFeat[], i: number) => getFeatPlanChoices({ ...fighter, feats: rows }, labels, i)
            .some(s => s.id.endsWith('-tradition') && s.value === rows[i].choiceMap?.tradition);
        const required = feats.flatMap((f, i) => f.choiceMap?.tradition && validTradition(feats, i) ? [i] : []);
        for (const [index, entry] of feats.entries()) {
            if (!index) continue;
            const slots = getFeatPlanChoices({ ...fighter, feats }, labels, index);
            for (const slot of slots) {
                const flag = slot.id.slice(slot.id.lastIndexOf('-') + 1);
                if (!flag.startsWith('spell')) continue;
                const rank = Number(flag.slice(5));
                const key = innateFeatSlot(entry);
                const keep = before.filter(r => r.copyKey !== key || getSpellById(r.spellId)!.rank !== rank);
                const expected = ['occult', 'divine', 'both'].flatMap(list => {
                    const ids = groups.get(rank + list)!.filter(id => !feats.some(other => other !== entry && other.choiceMap?.[flag] === id));
                    const edited = feats.map(f => f === entry ? { ...f, choiceMap: { ...f.choiceMap, [flag]: ids[0] } } : f);
                    const after = active(edited);
                    const kept = [...keep, { copyKey: key, spellId: ids[0] }].every(r =>
                        after.some(a => a.copyKey === r.copyKey && a.spellId === r.spellId));
                    return kept && required.every(i => validTradition(edited, i)) ? ids : [];
                });
                expect(slot.options.map(o => o.value).sort(), slot.id).toEqual(expected.sort());
            }
        }
    });
});
