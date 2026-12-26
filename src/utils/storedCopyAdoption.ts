import type { Character } from '../types';

/**
 * Decides whether the sheet open in this tab must adopt the copy found in storage (cloud sync download, another tab):
 * only when it is the same character and its updatedAt is strictly newer. Edits made in the sheet are stamped in storage
 * and in state alike, so they never look "newer".
 */
export function shouldAdoptStoredCopy(
    stored: Pick<Character, 'id' | 'updatedAt'> | null | undefined,
    current: Pick<Character, 'id' | 'updatedAt'> | null | undefined,
    id: string,
): boolean {
    if (!stored || !current || current.id !== id) return false;
    return new Date(stored.updatedAt || 0).getTime() > new Date(current.updatedAt || 0).getTime();
}
