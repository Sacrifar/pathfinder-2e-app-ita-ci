import type { Character } from '../types/character';
import { grantTimedTempHp } from './tempHpFromEffect';

/** Monk liv 20: PF temporanei ottenuti al primo uso per round di un'azione monk+stance. */
export const IMMORTAL_TECHNIQUES_TEMP_HP = 20;

/** Applica i PF temporanei (non si sommano: max(attuale, 20)) e segna il round come usato. */
export function applyImmortalTechniques(character: Character): Character {
    return { ...grantTimedTempHp(character, IMMORTAL_TECHNIQUES_TEMP_HP, 'immortal-techniques', 'turn-start'), immortalTechniquesUsed: true };
}

/** Azzera a mano il flag «usato questo round» (nuovo round). */
export function resetImmortalTechniquesRound(character: Character): Character {
    return { ...character, immortalTechniquesUsed: false };
}

/** Rimuove a mano i PF temporanei (fine durata). */
export function clearTemporaryHitPoints(character: Character): Character {
    return {
        ...character,
        hitPoints: { ...character.hitPoints, temporary: 0 },
    };
}
