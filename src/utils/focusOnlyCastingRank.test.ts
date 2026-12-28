import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';

// B376: the Monk gets a spell attack/DC rank only "if you have qi spells" (Player Core 2, Monk Expertise r. 7290, Graceful
// Legend r. 7321, Qi Spells r. 7420). Without any spell the placeholder entry carries no rank.

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const cf = (name: string, level: number, choiceMap?: Record<string, string>) => ({
    featId: feat(name).id, level, source: 'class', slotType: 'class', ...(choiceMap ? { choiceMap } : {}),
});
const mk = (className: string, level: number, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, ...extra,
}) as unknown as Character;
const rank = (c: Character) => c.spellcasting?.proficiency;

describe('B376: the Monk has a spell rank only with a spell', () => {
    it('Monk without qi spells: no rank (untrained placeholder), no spells, no focus points', () => {
        const c = recalculateCharacter(mk('Monk', 1));
        expect(rank(c)).toBe('untrained');
        expect(c.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(c.spellcasting?.focusPool?.max ?? 0).toBe(0);
        // stays stable through a second recalculation (e.g. a reload)
        expect(rank(recalculateCharacter(c))).toBe('untrained');
        // a stored sheet that already carries the old "trained" placeholder loses it again
        const old = { ...c, spellcasting: { ...c.spellcasting!, proficiency: 'trained' as const } };
        expect(rank(recalculateCharacter(old))).toBe('untrained');
    });

    it('Monk without qi spells at level 9 and 17: still no rank (the progression applies only with spells)', () => {
        expect(rank(recalculateCharacter(mk('Monk', 9)))).toBe('untrained');
        expect(rank(recalculateCharacter(mk('Monk', 17)))).toBe('untrained');
    });

    it('Monk with Qi Spells (Inner Upheaval): trained at 1, expert at 9, master at 17; wisdom, divine', () => {
        const withQi = (level: number) => recalculateCharacter(mk('Monk', level, { feats: [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })] as Character['feats'] }));
        const l1 = withQi(1);
        expect(rank(l1)).toBe('trained');
        expect(l1.spellcasting?.keyAbility).toBe('wis');
        expect(l1.spellcasting?.tradition).toBe('divine');
        expect(l1.spellcasting?.focusSpells?.length).toBe(1);
        expect(rank(withQi(9))).toBe('expert');
        expect(rank(withQi(17))).toBe('master');
    });

    it('Monk: removing the qi feat takes the rank away, putting it back returns it (recalculated from scratch)', () => {
        const withQi = recalculateCharacter(mk('Monk', 9, { feats: [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })] as Character['feats'] }));
        expect(rank(withQi)).toBe('expert');
        const removed = recalculateCharacter({ ...withQi, feats: [] });
        expect(rank(removed)).toBe('untrained');
        const back = recalculateCharacter({ ...removed, feats: withQi.feats });
        expect(rank(back)).toBe('expert');
        // level down and up keeps the feat and the rank follows the level
        const down = recalculateCharacter({ ...withQi, level: 1 });
        expect(down.feats).toHaveLength(1);
        expect(rank(down)).toBe('trained');
        expect(rank(recalculateCharacter({ ...down, level: 9 }))).toBe('expert');
    });

    // Not applied to the Champion: Champion Expertise raises the spell rank unconditionally (PC2 r. 5643) and the class always
    // has a devotion spell (the deity/cause is only still unchosen), so the rank stays. Ranger: no source checked, unchanged.
    it('Champion keeps the class rank with or without a deity (trained 1, expert 9, master 17)', () => {
        for (const extra of [{}, { deityId: 'deity-abadar' }] as Partial<Character>[]) {
            expect(rank(recalculateCharacter(mk('Champion', 1, extra)))).toBe('trained');
            expect(rank(recalculateCharacter(mk('Champion', 9, extra)))).toBe('expert');
            expect(rank(recalculateCharacter(mk('Champion', 17, extra)))).toBe('master');
        }
        const devout = recalculateCharacter(mk('Champion', 1, { deityId: 'deity-abadar' } as Partial<Character>));
        expect(devout.spellcasting?.focusSpells?.length).toBe(1);
        expect(devout.spellcasting?.keyAbility).toBe('cha');
    });

    it('Ranger keeps the class rank (trained) with or without warden spells', () => {
        expect(rank(recalculateCharacter(mk('Ranger', 1)))).toBe('trained');
        expect(rank(recalculateCharacter(mk('Ranger', 1, { feats: [cf('Heal Companion', 1)] as Character['feats'] })))).toBe('trained');
    });

    it('real casters are untouched: Wizard trained at 1, expert at 7; Cleric trained at 1', () => {
        expect(rank(recalculateCharacter(mk('Wizard', 1)))).toBe('trained');
        expect(rank(recalculateCharacter(mk('Wizard', 7)))).toBe('expert');
        expect(rank(recalculateCharacter(mk('Cleric', 1)))).toBe('trained');
    });
});

// B417: "if you have qi spells" means QI spells. Another spell source (caster dedication, innate spell) does not raise the rank.
describe('B417: the Monk progression needs a qi spell, not just any spell source', () => {
    const wizardDedication = () => [cf('Wizard Dedication', 2), cf('Basic Wizard Spellcasting', 4)] as Character['feats'];
    const qi = () => cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' });
    const efreeti = () => ({ featId: feat('Efreeti Magic').id, level: 1, source: 'ancestry', slotType: 'ancestry' });
    const monkWith = (level: number, feats: unknown[]) => recalculateCharacter(mk('Monk', level, { feats: feats as Character['feats'] }));

    it('Monk 9 with Wizard Dedication and no qi spell: the dedication rank (trained), not the Monk expert', () => {
        const c = monkWith(9, wizardDedication());
        expect(c.spellcasting?.archetypeCasting).toBe('Wizard Archetype');
        expect(rank(c)).toBe('trained');
        expect(rank(recalculateCharacter(c))).toBe('trained'); // stable through a reload
        expect(rank(monkWith(17, wizardDedication()))).not.toBe('master');
    });

    it('Monk 9 with only an ancestry innate spell: the base innate rank (trained), not the Monk expert', () => {
        const c = monkWith(9, [efreeti()]);
        expect(c.spellcasting?.innateSpells?.length).toBeGreaterThan(0);
        expect(rank(c)).toBe('trained');
        expect(rank(recalculateCharacter(c))).toBe('trained');
    });

    it('Monk 9 with Qi Spells: expert; with a qi spell AND another source the Monk rank still applies', () => {
        expect(rank(monkWith(9, [qi()]))).toBe('expert');
        expect(rank(monkWith(9, [qi(), efreeti()]))).toBe('expert');
        expect(rank(monkWith(9, [qi(), ...wizardDedication()]))).toBe('expert');
        expect(rank(monkWith(17, [qi()]))).toBe('master');
    });

    it('Monk with no spell source at all stays untrained; the Qi feat without its spell chosen is not a qi spell', () => {
        expect(rank(monkWith(9, []))).toBe('untrained');
        expect(rank(monkWith(9, [cf('Qi Spells', 1)]))).toBe('untrained');
    });

    it('removing the qi feat from a Monk that also has a dedication drops back to the dedication rank; level down/up keeps it', () => {
        const both = monkWith(9, [qi(), ...wizardDedication()]);
        expect(rank(both)).toBe('expert');
        const noQi = recalculateCharacter({ ...both, feats: wizardDedication() });
        expect(rank(noQi)).toBe('trained');
        const down = recalculateCharacter({ ...both, level: 4 });
        expect(rank(down)).toBe('trained');
        expect(down.feats).toHaveLength(3);
        expect(rank(recalculateCharacter({ ...down, level: 9 }))).toBe('expert');
    });

    it('a Monk with a non-qi focus spell (Blessed One style devotion) does not get the Monk rank', () => {
        const c = monkWith(9, [cf('Blessed One Dedication', 2)]);
        expect(rank(c)).not.toBe('expert');
    });
});

// B417 (review round 2): the rank is computed from scratch in ONE recalculation, never inherited from the stored sheet.
describe('B417: no stale Monk rank after the qi spell is gone (one recalculation)', () => {
    const qi = () => cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' });
    const blessed = () => cf('Blessed One Dedication', 2);
    const efreeti = () => ({ featId: feat('Efreeti Magic').id, level: 1, source: 'ancestry', slotType: 'ancestry' });
    const monkWith = (level: number, feats: unknown[]) => recalculateCharacter(mk('Monk', level, { feats: feats as Character['feats'] }));

    it('Monk 17 with Qi Spells + Blessed One: master; Qi Spells removed -> trained at the first recalculation, not master', () => {
        const both = monkWith(17, [qi(), blessed()]);
        expect(rank(both)).toBe('master');
        const noQi = recalculateCharacter({ ...both, feats: [blessed()] as unknown as Character['feats'] });
        expect(rank(noQi)).toBe('trained');
        expect(rank(recalculateCharacter(noQi))).toBe('trained'); // idempotent
    });

    it('level lowered to 1 (feats stay): no Monk rank left; back to 17 restores it', () => {
        const both = monkWith(17, [qi(), blessed()]);
        const down = recalculateCharacter({ ...both, level: 1 });
        expect(down.feats).toHaveLength(2);
        expect(rank(down)).toBe('trained'); // the qi spell (level 1) is still there at level 1
        const noQiDown = recalculateCharacter({ ...recalculateCharacter({ ...both, feats: [blessed()] as unknown as Character['feats'] }), level: 1 });
        expect(rank(noQiDown)).toBe('untrained'); // Blessed One (level 2) is above the level: no spell source, no rank
        expect(rank(recalculateCharacter({ ...down, level: 17 }))).toBe('master');
    });

    it('a sheet saved before B417 (master, no qi, Blessed One) gets the base rank at the first recalculation', () => {
        const saved = monkWith(17, [qi(), blessed()]);
        const old = { ...saved, feats: [blessed()] as unknown as Character['feats'] }; // stored rank is still master
        expect(rank(old)).toBe('master');
        expect(rank(recalculateCharacter(old))).toBe('trained');
    });

    it('Monk 9 with Qi Spells + Efreeti Magic: expert; Qi Spells removed -> trained at the first recalculation', () => {
        const both = monkWith(9, [qi(), efreeti()]);
        expect(rank(both)).toBe('expert');
        const noQi = recalculateCharacter({ ...both, feats: [efreeti()] as unknown as Character['feats'] });
        expect(noQi.spellcasting?.innateSpells?.length).toBeGreaterThan(0);
        expect(rank(noQi)).toBe('trained');
        expect(rank(recalculateCharacter(noQi))).toBe('trained');
    });
});
