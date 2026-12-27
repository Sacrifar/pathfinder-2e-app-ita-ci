import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getRogueManualStrikeModifiers } from './rogueManualTicks';
import { getOptionalRollModifiers } from './situationalEffects';
import { getRangePenaltyReminders } from './weaponRange';

const rogue = classes.find(c => c.name === 'Rogue')!;
const withFeats = (feats: string[]): Character => ({
    ...createEmptyCharacter(), classId: rogue.id, level: 18,
    feats: feats.map(featId => ({ featId, level: 4, source: 'class', slotType: 'class' })),
} as unknown as Character);

describe('Rogue manual ticks', () => {
    it('Dread Striker and Powerful Sneak are damage ticks with a reminder note', () => {
        expect(getRogueManualStrikeModifiers(withFeats([]))).toEqual([]);
        const ids = getRogueManualStrikeModifiers(withFeats(['dread-striker', 'Hzzf7bi8xBMi6DCL'])).map(m => m.id);
        expect(ids).toEqual(['rogue:dread-striker', 'rogue:powerful-sneak']);
    });
    it('Sneak Adept is no manual tick any more: its Foundry degree rule is the only tick, on Stealth only', () => {
        const c = withFeats(['sneak-adept']);
        const stealth = getOptionalRollModifiers(c, 'skill-stealth').filter(m => m.source === 'Sneak Adept');
        expect(stealth).toHaveLength(1);
        expect(stealth[0].id).not.toBe('rogue:sneak-adept');
        expect(stealth[0].degreeRule).toEqual({ failure: 'to-success' });
        expect(getOptionalRollModifiers(c, 'skill-athletics').some(m => m.source === 'Sneak Adept')).toBe(false);
    });
    it('Far Throw adds a range note for thrown weapons only', () => {
        const c = withFeats(['far-throw']);
        expect(getRangePenaltyReminders(c, { name: 'Dagger', category: 'simple', traits: ['thrown-10', 'agile'] } as never).some(r => r.id === 'far-throw')).toBe(true);
        expect(getRangePenaltyReminders(c, { name: 'Shortbow', category: 'martial', traits: [] } as never).some(r => r.id === 'far-throw')).toBe(false);
        expect(getRangePenaltyReminders(withFeats([]), { name: 'Dagger', category: 'simple', traits: ['thrown-10'] } as never)).toEqual([]);
    });
});
