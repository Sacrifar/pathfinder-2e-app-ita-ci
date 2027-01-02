import { describe, expect, it } from 'vitest';
import { getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { applyEncounterEndEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { endEncounterStatesOnRest } from './longRest';

function build(raw = false) {
    const feat = getFeatById('energy-ward')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Sorcerer')!, level: 10,
        feats: [{ featId: raw ? feat.rawId! : feat.id, level: 6, source: 'class' }] } as Character);
}

function pick(c: Character, flag: string, value: string) {
    return recalculateCharacter(setFeatDailyPick(c, c.feats[0].featId, flag, value));
}
const ward = (c: Character) => c.resistances?.filter(r => r.source?.name === 'Energy Ward');
const active = () => pick(pick(build(true), 'wardEnergy', 'fire'), 'wardRank', '3');

describe('B2061 · Energy Ward', () => {
    it('due scelte del momento, entrambe necessarie, otto energie e gradi 1–10', () => {
        const c = build();
        expect(listFeatDailyPicks(c)).toMatchObject([
            { kind: 'option', flag: 'wardEnergy', options: ['acid', 'cold', 'electricity', 'fire', 'force', 'sonic', 'vitality', 'void'] },
            { kind: 'option', flag: 'wardRank', options: ['1','2','3','4','5','6','7','8','9','10'] },
        ]);
        const chosen = pick(c, 'wardEnergy', 'void');
        expect(ward(chosen)).toEqual([]);
        for (const invalid of ['0', '11', '3.5']) expect(ward(pick(chosen, 'wardRank', invalid))).toEqual([]);
        const ten = pick(chosen, 'wardRank', '10');
        expect(ward(ten)).toMatchObject([{ type: 'void', value: 14 }]);
        expect(ward(pick(ten, 'wardEnergy', 'poison'))).toEqual([]);
        expect(ward(pick(ten, 'wardEnergy', ''))).toEqual([]);
        expect(ward(pick(ten, 'wardEnergy', 'cold'))).toMatchObject([{ type: 'cold', value: 14 }]);
    });

    it('resta a fine turno, scade a inizio turno, fine incontro o riposo', () => {
        const c = recalculateCharacter(tickTurnEffects(active()));
        expect(ward(c)).toMatchObject([{ type: 'fire', value: 7 }]);
        for (const end of [applyTurnStartEffects, applyEncounterEndEffects, endEncounterStatesOnRest]) {
            const after = recalculateCharacter(end(c));
            expect(ward(after)).toEqual([]);
            expect(listFeatDailyPicks(after).every(p => !p.value)).toBe(true);
        }
        expect(ward(c)).toHaveLength(1);
    });

    it('il livello sospende, la rimozione toglie, due resistenze non si sommano', () => {
        const c = active();
        const low = recalculateCharacter({ ...c, level: 5 });
        expect(listFeatDailyPicks(low)).toEqual([]);
        expect(ward(low)).toEqual([]);
        expect(ward(recalculateCharacter({ ...low, level: 6 }))).toMatchObject([{ type: 'fire', value: 7 }]);
        expect(ward(recalculateCharacter({ ...c, feats: [] }))).toEqual([]);
        const protectedSheet = recalculateCharacter({ ...c, buffs: [{ id: 'other', name: 'Other', selector: 'resistance', resistanceType: 'fire', bonus: 9, type: 'status' }] } as Character);
        expect(protectedSheet.resistances?.filter(r => r.type === 'fire')).toMatchObject([{ value: 9 }]);
    });
});
