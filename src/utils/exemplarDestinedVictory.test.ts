import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { setImbue } from './exemplarSpark';
import { IKON } from './exemplarImmanence';
import { ancestries } from '../data';

function exemplar(toggles: string[]): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = 14;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.feats = [{ featId: 'destined-victory', level: 14, source: 'class' as const }];
    c.exemplarIkons = { selectedIkons: [IKON.scar, IKON.sandals, IKON.blade], activeIkon: IKON.scar };
    c.activeToggles = toggles;
    return recalculateCharacter(setImbue(c, 'destined-victory', IKON.scar));
}

describe('Destined Victory', () => {
    it('il toggle destined-victory da +2 CA (status)', () => {
        const pen = calculateConditionPenalties([]);
        const off = getAC(exemplar([]), pen);
        const on = getAC(exemplar(['destined-victory']), pen);
        expect(on - off).toBe(2);
    });
});
