import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getOptionalRollModifiers, collectSituationalEffects } from './situationalEffects';
import { getMaxPreparedTactics, getTacticsFolioSize, getCommanderTactics, getAvailableTacticsByLevel } from './commanderTactics';

const commanderId = classes.find(c => c.name === 'Commander')!.id;
const build = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: commanderId, level, ...extra } as Character);

describe('Commander tactics', () => {
    it('tier and category come from the Foundry tags', () => {
        const all = getCommanderTactics();
        expect(all.length).toBeGreaterThan(30);
        const tiers = new Set(all.map(t => t.tier));
        expect(tiers).toEqual(new Set(['basic', 'expert', 'master', 'legendary']));
        expect(getAvailableTacticsByLevel(1).every(t => t.tier === 'basic')).toBe(true);
        expect(getAvailableTacticsByLevel(7).some(t => t.tier === 'expert')).toBe(true);
        expect(getAvailableTacticsByLevel(7).some(t => t.tier === 'master')).toBe(false);
        expect(all.find(t => t.name === 'Gather to Me!')!.category).toBe('mobility');
    });

    it('prepared limit: 3/4/5/6 by level, +1 with Efficient Preparation', () => {
        expect([1, 7, 15, 19].map(l => getMaxPreparedTactics(build(l)))).toEqual([3, 4, 5, 6]);
        const eff = build(6, { feats: [{ featId: 'efficient-preparation', level: 6, source: 'class' }] } as Partial<Character>);
        expect(getMaxPreparedTactics(eff)).toBe(4);
        // below the feat's level it gives nothing (builder invariant)
        expect(getMaxPreparedTactics(eff, 3)).toBe(3);
    });

    it('folio: 5, +2 per tier level, +2 per Tactical Expansion (not prepared slots)', () => {
        expect([1, 7, 15, 19].map(l => getTacticsFolioSize(build(l)))).toEqual([5, 7, 9, 11]);
        const exp = build(8, { feats: [
            { featId: 'tactical-expansion', level: 2, source: 'class' },
            { featId: 'tactical-expansion', level: 4, source: 'class' },
        ] } as Partial<Character>);
        expect(getTacticsFolioSize(exp)).toBe(5 + 2 + 4);
        expect(getMaxPreparedTactics(exp)).toBe(4);
    });
});

describe("Commander's Banner", () => {
    it('+1 status to Will vs fear only as an optional modifier while the banner is on', () => {
        // lo stendardo è continuo: parte acceso (lotto 3D-fix); «spento» = sospeso dal giocatore
        expect(getOptionalRollModifiers(build(1), 'will').map(m => m.bonus)).toEqual([1]);
        const base = recalculateCharacter(setSituationToggle(build(1), 'commanders-banner', false));
        expect(getOptionalRollModifiers(base, 'will')).toEqual([]);
        expect((base.buffs || []).some(b => b.selector === 'will')).toBe(false);
        const on = recalculateCharacter(setSituationToggle(base, 'commanders-banner', true));
        const mods = getOptionalRollModifiers(on, 'will');
        expect(mods.map(m => [m.bonus, m.bonusType])).toEqual([[1, 'status']]);
        expect(mods[0].conditions).toContain('item:trait:fear');
        expect((on.buffs || []).some(b => b.selector === 'will' && b.source?.startsWith('classFeature'))).toBe(false);
        expect(collectSituationalEffects(base).groups.length).toBeGreaterThan(0);
    });
});

describe('Commander Warfare Lore', () => {
    const rank = (level: number) => build(level).skills.find(s => s.name === 'Warfare Lore')?.proficiency;
    it('trained at 1, expert at 3, master at 7, legendary at 15', () => {
        expect([1, 3, 7, 15].map(rank)).toEqual(['trained', 'expert', 'master', 'legendary']);
    });
});

describe('Commander level 20 banner feats', () => {
    const feats = (...ids: string[]) => ids.map(featId => ({ featId, level: 20, source: 'class' })) as unknown as Character['feats'];
    const buff = (c: Character, sel: string) => (c.buffs || []).filter(b => b.selector === sel).map(b => [b.bonus, b.type]);

    it('Glorious Banner: +1 status AC/Fort/Reflex only with the banner on; only allies increase to +2 vs fear', () => {
        const base = recalculateCharacter(setSituationToggle(build(20, { feats: feats('glorious-banner') }), 'commanders-banner', false));
        expect(buff(base, 'ac')).toEqual([]);
        const on = recalculateCharacter(setSituationToggle(base, 'commanders-banner', true));
        expect(buff(on, 'ac')).toContainEqual([1, 'status']);
        expect(buff(on, 'fortitude')).toContainEqual([1, 'status']);
        expect(buff(on, 'will')).toEqual([]);
        expect(getOptionalRollModifiers(on, 'will').map(m => m.bonus)).toEqual([1]);
    });

    it('Pennant of Victory: +4 status to attack and +10 Speed only with its toggle', () => {
        const base = build(20, { feats: feats('pennant-of-victory') });
        expect(buff(base, 'attack')).toEqual([]);
        const on = recalculateCharacter(setSituationToggle(base, 'self:effect:pennant-of-victory', true));
        expect(buff(on, 'attack')).toContainEqual([4, 'status']);
        expect(buff(on, 'speed')).toContainEqual([10, 'status']);
        expect(buff(base, 'speed')).toEqual([]);
    });
});
