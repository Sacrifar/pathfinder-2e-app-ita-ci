import { expect, it } from 'vitest';
import { getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { checkSlotFeatPrerequisites } from './featOffers';

function ranger(...ids: string[]): Character {
    return {
        ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Ranger')!,
        feats: ids.map(featId => ({ featId, level: getFeatById(featId)!.level, source: 'class' })),
    };
}

function check(id: string, c: Character) {
    return checkSlotFeatPrerequisites(getFeatById(id)!, c, c);
}

it('al 6° offre Mature e al 14° Stealthy solo con Camouflage, anche dopo la migrazione', () => {
    for (const id of ['animal-companion-ranger', '1JnERVwnPtX620f2']) {
        const c = ranger(id);
        expect.soft(check('mature-animal-companion-ranger', { ...c, level: 6 }).met).toBe(true);
        expect.soft(check('stealthy-companion', c).unmet).toEqual(['Camouflage']);
        expect.soft(check('stealthy-companion', { ...ranger(id, 'camouflage'), level: 14 }).met).toBe(true);
        const future = { ...c, level: 6, feats: [{ ...c.feats[0], level: 8 }] };
        expect(check('mature-animal-companion-ranger', future).met).toBe(false);
        expect(check('mature-animal-companion-ranger', {
            ...c, feats: [{ ...c.feats[0], slotType: 'archetype' }],
            variantRules: { ...c.variantRules, freeArchetype: false },
        }).met).toBe(false);
        expect(check('incredible-companion-ranger', c).unmet).toContain('Mature Animal Companion');
        expect(check('specialized-companion-ranger', ranger(id, 'mature-animal-companion-ranger')).unmet).toContain('Incredible Companion');
    }
});

it('ogni requisito letterale della serie richiede il talento giusto, senza confondere il costrutto', () => {
    const series = [
        ['animal companion', 8, ['animal-companion-ranger', 'animal-companion']],
        ['mature animal companion', 3, ['mature-animal-companion-ranger', 'mature-animal-companion-druid']],
        ['incredible companion', 5, ['incredible-companion-ranger', 'incredible-companion-druid']],
    ] as const;
    for (const [name, count, ids] of series) {
        const targets = getFeats().filter(f => f.prerequisites.some(p => p.toLowerCase() === name));
        expect(targets).toHaveLength(count);
        for (const target of targets) {
            const p = target.prerequisites.find(s => s.toLowerCase() === name)!;
            const construct = target.id === 'paragon-companion';
            const wrong = construct ? ids[0] : 'incredible-construct-companion';
            expect.soft(check(target.id, ranger(wrong)).unmet ?? [], target.id).toContain(p);
            for (const slug of construct ? ['incredible-construct-companion'] : ids) {
                for (const id of [slug, getFeatById(slug)!.rawId!]) {
                    const result = check(target.id, ranger(id));
                    expect.soft([...(result.unmet ?? []), ...(result.warnings ?? [])], target.id).not.toContain(p);
                }
            }
        }
    }
});
