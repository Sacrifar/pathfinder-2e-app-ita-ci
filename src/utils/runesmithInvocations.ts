/**
 * Numbers of the Runesmith compound invocations and other feats with a computed effect, shown as a reference on the
 * sheet (the table resolves targets and rolls the save itself):
 *  - Chain of Words: max(5, floor(level / 2))d6 force, basic Reflex vs class DC (+1d6 every 2 levels from 12 is the max() itself)
 *  - Vital Compound Invocation: heals 5 + 2 x level
 *  - Annihilating Compound Invocation: 10d4 force, basic Fortitude vs class DC
 *  - Clashing / Astral Compound Invocation: Fortitude / Will vs class DC (sickened / stupefied)
 *  - Orbiting Runestone: 10 HP, flat DC 11 to block
 * featId may be the slug or the Foundry _id.
 */
import type { Character } from '../types/character';
import { getRuneDC } from './runesmithRunes';
import { getEffectiveFeats } from './featSlotUsage';

export interface RunesmithInvocationInfo {
    id: string;
    kind: 'damage' | 'heal' | 'save' | 'runestone';
    dice?: string;          // damage dice or healing amount ("5d6", "21")
    damageType?: 'force';
    save?: 'fortitude' | 'reflex' | 'will';
    basic?: boolean;
    condition?: 'sickened' | 'stupefied';
    dc?: number;
}

const OWNED: Record<string, string[]> = {
    'chain-of-words': ['chain-of-words', 'AhrwKAPb1LyRxpG4'],
    'vital-compound-invocation': ['vital-compound-invocation', 'icSHA9Bx0SfIuqRo'],
    'annihilating-compound-invocation': ['annihilating-compound-invocation', 'i6ZNmKmJi6UAHZcB'],
    'clashing-compound-invocation': ['clashing-compound-invocation', 'R2rDg7sYfinBDKxs'],
    'astral-compound-invocation': ['astral-compound-invocation', 'v68xj9gPsXFsehQn'],
    'orbiting-runestone': ['orbiting-runestone', 'beGvN5LNWgaISMD8'],
};

export function getRunesmithInvocationInfo(character: Character): RunesmithInvocationInfo[] {
    const level = character.level || 1;
    const dc = getRuneDC(character);
    const effectiveFeats = getEffectiveFeats(character);
    const has = (key: string) => effectiveFeats.some(f => OWNED[key].includes(f.featId));
    const out: RunesmithInvocationInfo[] = [];
    if (has('chain-of-words')) out.push({ id: 'chain-of-words', kind: 'damage', dice: `${Math.max(5, Math.floor(level / 2))}d6`, damageType: 'force', save: 'reflex', basic: true, dc });
    if (has('vital-compound-invocation')) out.push({ id: 'vital-compound-invocation', kind: 'heal', dice: String(5 + 2 * level) });
    if (has('annihilating-compound-invocation')) out.push({ id: 'annihilating-compound-invocation', kind: 'damage', dice: '10d4', damageType: 'force', save: 'fortitude', basic: true, dc });
    if (has('clashing-compound-invocation')) out.push({ id: 'clashing-compound-invocation', kind: 'save', save: 'fortitude', condition: 'sickened', dc });
    if (has('astral-compound-invocation')) out.push({ id: 'astral-compound-invocation', kind: 'save', save: 'will', condition: 'stupefied', dc });
    if (has('orbiting-runestone')) out.push({ id: 'orbiting-runestone', kind: 'runestone', dice: '10', dc: 11 });
    return out;
}
