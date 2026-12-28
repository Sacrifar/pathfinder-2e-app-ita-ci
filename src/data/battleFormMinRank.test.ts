import { describe, expect, it } from 'vitest';
import { getBattleFormMinRank } from './battleFormMinRank';
import { getBattleForms } from './battleForms';

describe('getBattleFormMinRank (modulo foglia, stessa fonte del catalogo)', () => {
    it('dà per ogni forma del catalogo lo stesso rango di BattleFormDef.rank', () => {
        const forms = getBattleForms();
        expect(forms.length).toBeGreaterThan(0);
        for (const f of forms) expect(getBattleFormMinRank(f.id)).toBe(f.rank);
    });

    it('un id sconosciuto o vuoto non ha rango minimo', () => {
        expect(getBattleFormMinRank('non-esiste')).toBeUndefined();
        expect(getBattleFormMinRank('')).toBeUndefined();
    });
});
