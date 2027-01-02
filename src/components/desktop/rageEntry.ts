import type { Character } from '../../types/character';
import { canReplaceRageTempHp, getRageTempHP } from '../../utils/barbarianRage';

/** Ask at the player's click, never during recalculation or automatic restoration. */
export function rageEntry(character: Character, t: (key: string) => string, secondWind = false) {
    if (!canReplaceRageTempHp(character, secondWind)) return { secondWind, replaceTempHp: false };
    const pool = getRageTempHP(character);
    const hp = character.hitPoints;
    const replaceTempHp = window.confirm(t('barbarian.replaceTempHp')
        .replace('{old}', String(hp.temporary)).replace('{new}', String(pool))
        .replace('{heal}', String(Math.min(pool, hp.max - hp.current))));
    return { secondWind, replaceTempHp };
}
