import { describe, it, expect, vi, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, getFeats, getGear } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleSelectors, processEquipmentBonuses, processFeatFlatModifiers } from './recalcModifiers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 20, ...extra } as Character);
const asFeat = (featId: string): CharacterFeat => ({ featId, level: 1, source: 'class' });

// Rule failures are caught per feat/item and logged with this prefix
const recalcWarnings = (spy: ReturnType<typeof vi.spyOn>) =>
    spy.mock.calls.filter(args => String(args[0]).startsWith('[recalc]')).map(args => String(args[0]));

afterEach(() => {
    vi.restoreAllMocks();
});

describe('recalcModifiers', () => {
    it('getRuleSelectors normalises string and array selectors', () => {
        expect(getRuleSelectors('ac')).toEqual(['ac']);
        expect(getRuleSelectors(['fortitude', 'will'])).toEqual(['fortitude', 'will']);
        expect(getRuleSelectors(undefined)).toEqual([]);
        expect(getRuleSelectors([{ x: 1 }, 'reflex'])).toEqual(['reflex']);
    });

    it('an array selector creates one buff per selector (Peerless Form)', () => {
        const ch = processFeatFlatModifiers(base({ feats: [asFeat('GsXKThvUN2Mi9eNk')] }));
        const buffs = (ch.buffs || []).filter(b => b.source?.startsWith('feat:'));
        expect(buffs.map(b => b.selector).sort()).toEqual(['fortitude', 'will']);
        expect(buffs.every(b => b.bonus === 2 && b.type === 'status')).toBe(true);
    });

    it('Entreat with Forebears: with the toggle on, +1 to saves, Perception and social skills; off, nothing', () => {
        const feats = [asFeat('entreat-with-forebears')];
        const sel = (c: Character) => (processFeatFlatModifiers(c).buffs || []).filter(b => b.source === 'feat:Entreat with Forebears').map(b => b.selector).sort();
        expect(sel(base({ feats }))).toEqual([]);
        expect(sel(base({ feats, activeToggles: ['target:forebear'] }))).toEqual(
            ['all-saves', 'perception', 'skill-deception', 'skill-diplomacy', 'skill-intimidation']);
    });

    it('no feat with an array FlatModifier selector breaks recalculation', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const feats = getFeats().filter(f =>
            (f.rules || []).some((r: { key?: string; selector?: unknown }) => r.key === 'FlatModifier' && Array.isArray(r.selector)));
        expect(feats.length).toBeGreaterThan(50);
        const failures: string[] = [];
        for (const f of feats) {
            try {
                recalculateCharacter(base({ feats: [asFeat(f.rawId || f.id)] }));
            } catch (e) {
                failures.push(`${f.name}: ${(e as Error).message}`);
            }
        }
        expect(failures).toEqual([]);
        expect(recalcWarnings(warn)).toEqual([]);
    });

    it('no worn and invested gear item breaks recalculation', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const gear = getGear().filter(g => g.category === 'equipment');
        expect(gear.length).toBeGreaterThan(500);
        const ch = base();
        const failures: string[] = [];
        for (const g of gear) {
            const equipment = [{ id: g.id, name: g.name, bulk: 0, worn: true, invested: true }] as Character['equipment'];
            try {
                processEquipmentBonuses({ ...ch, equipment });
            } catch (e) {
                failures.push(`${g.name}: ${(e as Error).message}`);
            }
        }
        expect(failures).toEqual([]);
        expect(recalcWarnings(warn)).toEqual([]);
    });

    it('a full recalculation with every array-selector item equipped does not throw', () => {
        const gear = getGear().filter(g => (g.rules || []).some((r: { selector?: unknown }) => Array.isArray(r.selector)));
        expect(gear.length).toBeGreaterThan(50);
        const equipment = gear.map(g => ({ id: g.id, name: g.name, bulk: 0, worn: true, invested: true })) as Character['equipment'];
        expect(() => recalculateCharacter(base({ equipment }))).not.toThrow();
    });
});
