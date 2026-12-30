import type { GMMonster } from '../data/gmMonsters';

export interface MonsterCopyResult {
    /** Bestiary with the copy appended at the end (the input array is never changed). */
    monsters: GMMonster[];
    /** The copy: its own id, so it is a different monster from the archive entry (`db:<slug>`). */
    copy: GMMonster;
}

/**
 * «Copy to my bestiary»: appends an editable copy of `source` with a fresh id.
 * The page selects the copy afterwards (`copy.id`), so the Combat tab never says «no monster» after the first copy into an empty bestiary.
 */
export function appendMonsterCopy(monsters: readonly GMMonster[], source: GMMonster, id: string, now: number): MonsterCopyResult {
    const copy: GMMonster = { ...source, id, updatedAt: now };
    return { monsters: [...monsters, copy], copy };
}
