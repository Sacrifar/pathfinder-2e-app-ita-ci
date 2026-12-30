import { expect, it } from 'vitest';
import { getFeatById } from '../data';
import { createEmptyCharacter, type Character } from '../types';
import { checkSlotFeatPrerequisites } from './featOffers';

function pg(scores: Partial<Character['abilityScores']>) {
    const c = createEmptyCharacter();
    return { ...c, level: 20, abilityScores: { ...c.abilityScores, ...scores } };
}

it.each([
    ['exemplar', 'str dex'], ['psychic', 'int cha'], ['hedge-mage', 'int wis'],
    ['edgewatch-detective', 'int wis'], ['magus', 'str dex'],
    ['swordmaster', 'str dex con'], ['spellmaster', 'int wis cha'],
])('%s accetta ciascuna alternativa e conserva gli altri requisiti', (name, keys) => {
    const feat = getFeatById(name + '-dedication')!;
    const alternative = feat.prerequisites.find(p => /\bor\b/i.test(p))!;
    expect(alternative).toBeTruthy();
    for (const key of keys.split(' ')) {
        const c = pg({ [key]: 14 });
        const result = checkSlotFeatPrerequisites(feat, c, c);
        expect(result.unmet ?? []).not.toContain(alternative);
        if (name === 'magus') expect(result.unmet).toContain('Intelligence +2');
        else if (name !== 'spellmaster') expect(result.met).toBe(true);
    }
    const low = pg({ str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 13 });
    expect(checkSlotFeatPrerequisites(feat, low, low).unmet).toContain(alternative);
});

it('soglie distinte, punteggi vecchi e alternativa non verificabile', () => {
    const c = pg({ str: 12, dex: 14, wis: 16 });
    const check = (text: string) => checkSlotFeatPrerequisites({
        ...getFeatById('exemplar-dedication')!, prerequisites: [text],
    }, c, c);
    expect(check('Str +2, Dex +3, or Wis 16').met).toBe(true);
    expect(check('Str +2 or Dex +2 or Wis +4').met).toBe(true);
    expect(check('Str +2, Dex +3, or Wis 17').met).toBe(false);
    expect(check('Str or Dex 14').met).toBe(true);
    expect(check('Str +2 or an oath to the king')).toMatchObject({ met: true, warnings: ['Str +2 or an oath to the king'] });
});
