import type { Character } from '../types';

/**
 * Decides whether the sheet open in this tab must adopt the copy found in storage (cloud sync download, another tab):
 * when it is the same character and its updatedAt is newer, or the disk snapshot changed (including an older import). Edits made in the sheet are stamped in storage
 * and in state alike, so they never look "newer".
 */
export function shouldAdoptStoredCopy(
    stored: Pick<Character, 'id' | 'updatedAt'> | null | undefined,
    current: Pick<Character, 'id' | 'updatedAt'> | null | undefined,
    id: string,
    changedSinceRead?: () => boolean,
): boolean {
    if (!stored || !current || current.id !== id) return false;
    const difference = (Date.parse(stored.updatedAt) || 0) - (Date.parse(current.updatedAt) || 0);
    return difference > 0 || !!changedSinceRead?.();
}
