/**
 * QA giro L-2: i prerequisiti dei talenti del Magus in Sfoglia dicevano «inexorable iron hybrid study; Spellstrike» in italiano.
 * Il nome di un privilegio di classe o di una specializzazione citato in un prerequisito esce con il nome italiano già usato altrove
 * («studio ibrido Ferro Inesorabile», «Colpo Magico», «Cascata Arcana»).
 */
import { describe, expect, it } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { localizePrerequisite } from './spellText';

describe('prerequisiti italiani dei talenti del Magus (QA L-2)', () => {
    it('Colpo Magico Devastante: «studio ibrido Ferro Inesorabile» e «Colpo Magico»', () => {
        const feat = getFeats().find(f => f.name === 'Devastating Spellstrike')!;
        expect(feat.prerequisites.map(p => localizePrerequisite(p, 'it'))).toEqual(['studio ibrido Ferro Inesorabile', 'Colpo Magico']);
        expect(feat.prerequisites.map(p => localizePrerequisite(p, 'en'))).toEqual(feat.prerequisites);
    });

    it('nessun prerequisito dei talenti del Magus resta con «Spellstrike», «hybrid study», «Arcane Cascade» o «focus pool» in italiano', () => {
        const left: string[] = [];
        for (const feat of getFeats().filter(f => (f.traits ?? []).includes('magus'))) {
            for (const p of feat.prerequisites ?? []) {
                const it = localizePrerequisite(p, 'it');
                if (/spellstrike|hybrid study|arcane cascade|focus pool|conflux/i.test(it)) left.push(`${feat.name}: ${it}`);
            }
        }
        expect(left, `prerequisiti del Magus ancora inglesi:\n${left.join('\n')}`).toEqual([]);
    });
});
