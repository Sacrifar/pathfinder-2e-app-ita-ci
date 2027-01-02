import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatsByLevel } from './printLevels';

const cases: [string, string, Partial<Character>][] = [
    ['Wizard', 'familiar', { wizardArcaneThesis: 'improved-familiar-attunement' }],
    ['Oracle', 'whispers-of-weakness', { classSpecializationId: 'mystery_ancestors' }],
    ['Oracle', 'oracular-warning', { classSpecializationId: 'mystery_battle' }],
    ['Oracle', 'nudge-the-scales', { classSpecializationId: 'mystery_bones' }],
    ['Oracle', 'foretell-harm', { classSpecializationId: 'mystery_flames' }],
    ['Oracle', 'trance-of-celerity', { classSpecializationId: 'mystery_time' }],
    ['Druid', 'shield-block', {}],
    ['Druid', 'animal-empathy', { druidVoiceOfNature: 'animal-empathy' }],
    ['Druid', 'plant-empathy', { druidVoiceOfNature: 'plant-empathy' }],
    ['Druid', 'storm-born', { classSpecializationId: 'order_leaf', feats: [
        { featId: 'order-explorer', source: 'class', level: 2, slotType: 'class', choiceMap: { order: 'storm-order' } },
    ] }],
];

describe('B2010 – una copia futura non copre la concessione', () => {
    for (const [name, slug, patch] of cases) {
        it(name + ' / ' + slug, () => {
            const level = slug === 'storm-born' ? 2 : 1;
            const base = { ...createEmptyCharacter(), classId: getClassIdByName(name)!, level, ...patch } as Character;
            const same = (f: CharacterFeat) => featIdMatches(f.featId, slug);
            for (const featId of [slug, getFeatById(slug)!.rawId!]) {
                const manual: CharacterFeat = { featId, level: 20, source: 'class', slotType: 'class' };
                for (const start of [base, recalculateCharacter(base)]) {
                    let c = recalculateCharacter({ ...start, feats: [...start.feats, manual] });
                    for (const target of [level, 20, level]) {
                        c = recalculateCharacter({ ...c, level: target });
                        expect(c.feats.filter(same)).toContainEqual(expect.objectContaining({ level: 20 }));
                        expect(getEffectiveFeats(c).filter(same).map(f => f.level)).toEqual([level]);
                        c = prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
                        expect(c.feats.filter(same)).toHaveLength(2);
                    }
                    if (name === 'Wizard') {
                        const plan = getFeatsByLevel(c, 'en');
                        expect(plan[0].freeFeats).toContain('Familiar');
                        expect(plan[19].slots).toContainEqual(expect.objectContaining({ name: 'Familiar', planned: true }));
                        const other = recalculateCharacter({ ...c, wizardArcaneThesis: 'staff-nexus' });
                        expect(other.feats.filter(same).map(f => f.level)).toEqual([20]);
                        expect(getEffectiveFeats(other).filter(same)).toEqual([]);
                    }
                }
                const own = recalculateCharacter({ ...base, feats: [...base.feats, { ...manual, level }] });
                expect(own.feats.filter(same)).toHaveLength(1);
            }
        });
    }
});
