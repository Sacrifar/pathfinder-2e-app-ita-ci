/**
 * Incantesimi spirituali sostenuti (Armamento, Guardiano, Arma Spirituale): carte della libreria con `EffectDef.spirit`. Non sono
 * creature né tirapiedi: solo un promemoria; il Guardiano ha anche i PF (50, +20 ogni +2 gradi), che perde proteggendo.
 */
import type { ActiveEffect, Character } from '../types';
import { effectNameIt, getEffectById, type EffectDef } from '../data/effectLibrary';
import type { PublishedMinion } from './sessionMinionsRead';

export function spiritHitPoints(def: EffectDef, effect: Pick<ActiveEffect, 'rank' | 'hp'>): { current: number; max: number } | undefined {
    const hitPoints = def.spirit?.hitPoints;
    if (!hitPoints) return undefined;
    const rank = Math.max(def.level, effect.rank ?? def.level);
    const max = hitPoints.base + hitPoints.perTwoRanks * Math.floor((rank - def.level) / 2);
    return { current: Math.max(0, Math.min(max, effect.hp ?? max)), max };
}

/** PF del guardiano impostati a mano, tra 0 e il massimo. Stesso oggetto se la carta non ne ha o non cambia nulla. */
export function setSpiritHp(character: Character, instanceId: string, value: number): Character {
    const effect = character.activeEffects?.find(e => e.id === instanceId);
    const def = effect && getEffectById(effect.effectId);
    const hp = effect && def && spiritHitPoints(def, effect);
    if (!effect || !hp || !Number.isFinite(value)) return character;
    const next = Math.max(0, Math.min(hp.max, Math.floor(value)));
    if (next === hp.current) return character;
    return { ...character, activeEffects: character.activeEffects!.map(e => e === effect ? { ...e, hp: next } : e) };
}

/** Le righe promemoria per l'iniziativa: una per carta accesa. */
export function getSpiritRows(character: Character): PublishedMinion[] {
    return (character.activeEffects ?? []).flatMap((effect): PublishedMinion[] => {
        const def = getEffectById(effect.effectId);
        if (!def?.spirit) return [];
        const hp = spiritHitPoints(def, effect);
        return [{ id: effect.id, kind: 'spirit', name: '', type: def.name, typeIt: effectNameIt(def), hp: hp?.current, maxHp: hp?.max }];
    });
}
