/**
 * Oracolo: talenti che aggiungono slot o risorse (Gifted Power, Oracular Providence, Divine Effusion)
 * e Revelation's Focus (Rifocalizza riempie la riserva). Funzioni pure, usate da classSpellExtras,
 * characterRecalculator e RestModal. Gli id Foundry (_id) sono accettati accanto agli slug.
 */
import type { Character, RestrictedSlot } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSorcererGiftSpells } from './sorcererBloodlineSpells';
import { getEffectiveFeats } from './featSlotUsage';
import { hasClassFeatureOf } from './classFeatureOf';

const FEAT_IDS = {
    giftedPower: ['gifted-power', 'lMlfoY76xIP9GD2F'],
    revelationsFocus: ['revelations-focus', "revelation's-focus", '47Vapyhg9icGV6ce'],
    divineEffusion: ['divine-effusion', 't1sM6Xj9T07fqpwN'],
    oracularProvidence: ['oracular-providence', 'PExiZZTSP4p7TZaW'],
} as const;

const DIVINE_EFFUSION_RESOURCE_ID = 'oracle-divine-effusion';

function isOracleClass(character: Character): boolean {
    const id = getClassIdByName('Oracle');
    return !!id && character.classId === id;
}

function hasFeatAtLevel(character: Character, ids: readonly string[]): boolean {
    const level = character.level || 1;
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 1) <= level);
}

/** Oracular Providence (liv 20): un secondo slot di 10° rango oltre a quello di Oracular Clarity. */
export function getOracleExtraTenthSlots(character: Character): number {
    return isOracleClass(character) && (character.level || 1) >= 20 && hasFeatAtLevel(character, FEAT_IDS.oracularProvidence) ? 1 : 0;
}

/** Revelation's Focus (liv 14): Rifocalizza ripristina tutti i Punti Focus. */
export function hasOracleRevelationsFocus(character: Character): boolean {
    return isOracleClass(character) && hasFeatAtLevel(character, FEAT_IDS.revelationsFocus);
}

/**
 * Gifted Power (liv 6): uno slot extra del rango piu' alto, utilizzabile solo per gli incantesimi concessi dal mistero
 * (innalzati a quel rango). I contatori `used` sono conservati.
 */
export function buildOracleGiftedPowerSlot(character: Character, topRank: number, previous: RestrictedSlot[] | undefined): RestrictedSlot[] {
    if (!isOracleClass(character) || topRank < 1 || !hasFeatAtLevel(character, FEAT_IDS.giftedPower)) return [];
    const allowed = Array.from(new Set(getSorcererGiftSpells(character).filter(g => g.rank <= topRank).map(g => g.spellId)));
    const used = previous?.find(p => p.source === 'oracle-gifted-power')?.used ?? 0;
    return [{ source: 'oracle-gifted-power', rank: topRank, max: 1, used: Math.min(used, 1), allowed }];
}

/**
 * Divine Effusion (liv 18): due volte al giorno lancia un incantesimo senza slot disponibile di quel rango
 * (i due lanci di ranghi diversi). Risorsa giornaliera ricostruita a ogni ricalcolo, uso conservato. Pure.
 */
export function applyOracleFreeCasts(character: Character): Character {
    // The recalculation runs on the whole character: the class may be the first or (Dual Class) the second
    if (!hasClassFeatureOf(character, 'Oracle')) return character;
    const existing = character.customResources || [];
    const kept = existing.filter(r => r.id !== DIVINE_EFFUSION_RESOURCE_ID);
    const next = [...kept];
    if (hasFeatAtLevel(character, FEAT_IDS.divineEffusion)) {
        const prev = existing.find(r => r.id === DIVINE_EFFUSION_RESOURCE_ID);
        next.push({
            id: DIVINE_EFFUSION_RESOURCE_ID, name: 'Divine Effusion', max: 2, current: Math.min(prev?.current ?? 2, 2), frequency: 'daily',
            description: 'Due volte al giorno lancia un incantesimo dopo aver finito gli slot di quel grado; i due incantesimi devono essere di gradi diversi. / Twice per day, cast a spell after running out of slots of that rank; the two spells must be of different ranks.',
        });
    }
    const same = next.length === existing.length && next.every((r, i) => JSON.stringify(r) === JSON.stringify(existing[i]));
    return same ? character : { ...character, customResources: next };
}
