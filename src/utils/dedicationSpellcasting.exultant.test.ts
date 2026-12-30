import { expect, it } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { processDedicationSpellcasting } from './recalcSpells';
import { getSpellsKnownLimits } from './spellListData';

it('Exultant raddoppia tutti gli slot di Bloodrager, non i posti del repertorio', () => {
    for (const skill of ['arcana', 'religion']) {
        const ids = skill === 'arcana' ? ['rising-blood-magic', 'surging-blood-magic', 'exultant-blood-magic']
            : ['QRqs9NIWeh0ONRSP', 'LLhVVhDPv9Z8Kd1k', 'Iqlv8dQHGweSNW7V'];
        const feats = [{ featId: 'bloodrager-dedication', level: 2, choices: [skill] },
            ...ids.map((featId, i) => ({ featId, level: [4, 12, 18][i] }))];
        let c = { classId: getClassIdByName('Barbarian'), classSpecializationId: 'instinct_bloodrager', feats } as Character;
        for (const [level, ranks, count] of [[17, 6, 1], [18, 7, 2], [20, 8, 2], [17, 6, 1], [18, 7, 2]]) {
            c = processDedicationSpellcasting({ ...c, level });
            const [ded] = getDedicationSpellcastingList(c);
            expect(ded.tradition).toBe(skill === 'arcana' ? 'arcane' : 'divine');
            expect(Object.values(ded.slots)).toEqual(Array(ranks).fill(count));
            expect(Object.values(c.spellcasting!.spellSlots).map(s => s.max)).toEqual(Array(ranks).fill(count));
            expect(Object.values(getSpellsKnownLimits(c, []))).toEqual(Array(ranks).fill(1));
            expect(ded.signatureSpells).toBe(count + 1);
            expect(c.feats).toEqual(feats);
        }
    }
});
