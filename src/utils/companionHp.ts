/**
 * Current HP of an animal companion when its maximum changes (level up/down), with the same rule as the character's own HP
 * (recalcDefenses): a companion stored at full HP follows the new maximum; a damaged one keeps its damage taken as the current
 * HP, clamped to the new maximum. `stored` is the saved { current, max }; without it the companion starts at full.
 */
export function followCompanionMaxHp(stored: { current?: number; max?: number } | undefined, maxHP: number): number {
    const current = stored?.current;
    if (typeof current !== 'number' || !Number.isFinite(current)) return maxHP;
    const wasFull = typeof stored?.max === 'number' && stored.max > 0 && current >= stored.max;
    return wasFull ? maxHP : Math.max(0, Math.min(current, maxHP));
}
