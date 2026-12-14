/** Neighbour tab for a horizontal swipe (left = next, right = previous), or undefined when too short, too vertical or already at an end. */
export function getSwipeTarget<T>(order: readonly T[], current: T, dx: number, dy: number): T | undefined {
    if (Math.abs(dx) <= 60 || Math.abs(dx) <= 2 * Math.abs(dy)) return undefined;
    return order[order.indexOf(current) + (dx < 0 ? 1 : -1)];
}
