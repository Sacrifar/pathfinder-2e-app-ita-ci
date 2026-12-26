import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';

const fighter = classes.find(c => c.name === 'Fighter')!;
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritage = (name: string) => getHeritages().find(h => h.name === name)!.id;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 1, ancestryId: ancestry('Human'), ...extra } as Character);

describe('ancestry feature defenses (Poppet Flammable, Undead Benefits)', () => {
    it('Poppet: fire weakness max(1, floor(level/3)), also at level 20', () => {
        const at = (level: number, extra: Partial<Character> = {}) => (build({ level, ancestryId: ancestry('Poppet'), ...extra }).weaknesses ?? []).filter(w => w.type === 'fire');
        expect(at(1).map(w => w.value)).toEqual([1]);
        expect(at(6).map(w => w.value)).toEqual([2]);
        const l20 = at(20);
        expect(l20).toHaveLength(1);
        expect(l20[0]).toMatchObject({ value: 6, origin: 'derived', source: { kind: 'ancestry', name: 'Flammable' } });
        expect(l20[0].conditional).toBeFalsy();
    });

    it('Poppet: no fire weakness with Sealed Poppet, and a Human has none', () => {
        expect((build({ level: 4, ancestryId: ancestry('Poppet'), feats: [feat('Sealed Poppet', 1)] }).weaknesses ?? []).filter(w => w.type === 'fire')).toEqual([]);
        expect((build({ level: 4 }).weaknesses ?? []).filter(w => w.type === 'fire')).toEqual([]);
    });

    it('Tsukumogami Poppet without a pick is not stuck on a situational weakness', () => {
        const ch = build({ level: 4, ancestryId: ancestry('Poppet'), heritageId: heritage('Tsukumogami Poppet') });
        expect((ch.weaknesses ?? []).filter(w => w.type === 'fire').every(w => !w.conditional)).toBe(true);
    });

    it('Skeleton: Basic Undead Benefits give death-effects immunity, no poison resistance yet', () => {
        const ch = build({ level: 8, ancestryId: ancestry('Skeleton') });
        expect(ch.immunities.some(i => i.type === 'death-effects' && i.origin === 'derived' && i.source?.name === 'Basic Undead Benefits')).toBe(true);
        expect(ch.resistances.filter(r => r.type === 'poison')).toEqual([]);
    });

    it('Ghoul Dedication grants Basic, Grave Strength (level 6) grants Advanced: poison resistance floor(level/2)', () => {
        const base = { level: 10, feats: [feat('Ghoul Dedication', 2)] };
        const basic = build(base);
        expect(basic.immunities.filter(i => i.type === 'death-effects')).toHaveLength(1);
        expect(basic.resistances.filter(r => r.type === 'poison')).toEqual([]);
        const advanced = build({ ...base, feats: [...base.feats, feat('Grave Strength', 6)] });
        expect(advanced.resistances.filter(r => r.type === 'poison').map(r => r.value)).toEqual([5]);
    });

    it('Skeleton + Ghoul Dedication lists Basic Undead Benefits once; builder invariant: feat above the level gives nothing', () => {
        const ch = build({ level: 4, ancestryId: ancestry('Skeleton'), feats: [feat('Ghoul Dedication', 2)] });
        expect(ch.immunities.filter(i => i.type === 'death-effects')).toHaveLength(1);
        const low = build({ level: 1, feats: [feat('Ghoul Dedication', 2)] });
        expect(low.immunities.filter(i => i.type === 'death-effects')).toEqual([]);
    });
});
