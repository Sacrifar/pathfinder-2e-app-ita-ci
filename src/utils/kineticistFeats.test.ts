import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setFeatDailyPick } from './featDailyPicks';
import { setSituationToggle } from './situationalToggles';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { camelFlag } from './itemRuleChoices';

const kineticist = classes.find(c => c.name === 'Kineticist')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (feats: CharacterFeat[], level: number): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: kineticist.id, level, feats, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character);
const res = (ch: Character, type: string) => ch.resistances.filter(r => r.type === type);

describe('Kineticist feat resistances (daily picks)', () => {
    it('nessuna reazione del catalogo dà resistenza o CA a riposo, anche dopo aver scelto il tipo', () => {
        const failures: string[] = [];
        const plain = build([], 20);
        const penalties = calculateConditionPenalties([]);
        const ac = getAC(plain, penalties);
        expect(ac).toBeGreaterThan(0);
        for (const f of getFeats().filter(f => f.actionType === 'reaction')) {
            if (!f.rules?.some(r => r.key === 'Resistance' || (r.key === 'FlatModifier' && [r.selector].flat().includes('ac')))) continue;
            const pick = f.rules.find(r => r.key === 'RollOption' && Array.isArray(r.suboptions));
            const entry = { featId: f.rawId || f.id, level: f.level, source: 'class' as const };
            const base = build([entry], 20);
            const options = [base];
            if (pick && Array.isArray(pick.suboptions)) {
                for (const { value } of pick.suboptions) {
                    options.push(recalculateCharacter(setFeatDailyPick(base, entry.featId, camelFlag(pick.option), value)));
                }
            }
            if (options.some(c => c.resistances.length > plain.resistances.length || getAC(c, penalties) > ac)) failures.push(f.name);
        }
        expect(failures).toEqual([]);
    });
    it('Deflecting Wave: nessuna resistenza finche non si sceglie; livello per contundente, doppio per fuoco/acido', () => {
        const f = feat('Deflecting Wave', 1);
        const base = build([f], 6);
        expect(res(base, 'fire')).toEqual([]);
        const reaction = setSituationToggle(base, 'deflecting-wave', true);
        const fire = recalculateCharacter(setFeatDailyPick(reaction, f.featId, 'deflectingWave', 'fire'));
        expect(res(fire, 'fire')).toMatchObject([{ value: 12 }]);
        const blud = recalculateCharacter(setFeatDailyPick(reaction, f.featId, 'deflectingWave', 'bludgeoning'));
        expect(res(blud, 'bludgeoning')).toMatchObject([{ value: 6 }]);
        expect(res(blud, 'fire')).toEqual([]);
    });
    it('Consume Power: resistenza pari al livello al tipo scelto', () => {
        const f = feat('Consume Power', 6);
        const base = build([f], 6);
        expect(res(base, 'sonic')).toEqual([]);
        const picked = recalculateCharacter(setFeatDailyPick(base, f.featId, 'consumePower', 'sonic'));
        expect(res(picked, 'sonic')).toEqual([]);
        const sonic = recalculateCharacter(setSituationToggle(picked, 'consume-power', true));
        expect(res(sonic, 'sonic')).toMatchObject([{ value: 6 }]);
        const reset = setFeatDailyPick(sonic, f.featId, 'consumePower', '');
        expect(reset.activeToggles).not.toContain('consume-power');
        expect(res(recalculateCharacter(setFeatDailyPick(reset, f.featId, 'consumePower', 'fire')), 'fire')).toEqual([]);
    });
});

describe("Crowned in Tempest's Fury", () => {
    it("+10 ft alla velocita' solo con il toggle attivo", () => {
        const base = build([feat("Crowned in Tempest's Fury", 18)], 18);
        const on = recalculateCharacter(setSituationToggle(base, 'self:effect:crowned-in-tempests-fury', true));
        const spd = (c: Character) => c.speed as unknown as Record<string, number>;
        expect(spd(base).land).toBe(25);
        expect(spd(on)).toMatchObject({ land: 35 });
    });
});
