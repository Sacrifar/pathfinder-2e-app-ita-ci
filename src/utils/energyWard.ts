import type { Character, CharacterFeat } from '../types';
import type { FeatDailyPick } from './featDailyPicks';

// Player Core 2, Energy Ward (feat effect ipaniua1HJ4qGzcr, not the cascader's effect).
const energies = ['acid', 'cold', 'electricity', 'fire', 'force', 'sonic', 'vitality', 'void'];
const ranks = Array.from({ length: 10 }, (_, i) => String(i + 1));

export function energyWardPicks(cf: CharacterFeat): FeatDailyPick[] {
    const base = { featId: cf.featId, featName: 'Energy Ward', kind: 'option' as const };
    return [
        { ...base, flag: 'wardEnergy', options: energies, value: cf.choiceMap?.wardEnergy,
            slotLabel: { en: 'energy, once per turn after a damaging energy spell other than a cantrip', it: 'energia, una volta per turno dopo un incantesimo che infligge danni da energia, esclusi i trucchetti' } },
        { ...base, flag: 'wardRank', options: ranks, value: cf.choiceMap?.wardRank,
            slotLabel: { en: 'spell rank, until the start of your next turn', it: 'grado dell’incantesimo, fino all’inizio del tuo prossimo turno' } },
    ];
}

export function energyWardResistance(cf: CharacterFeat) {
    if (!cf.choiceMap) return;
    const { wardEnergy, wardRank } = cf.choiceMap;
    if (energies.includes(wardEnergy) && ranks.includes(wardRank)) return { type: wardEnergy, value: 4 + Number(wardRank) };
}

export function endEnergyWard(c: Character): Character {
    const pending = (f: CharacterFeat) => (f.featId === 'energy-ward' || f.featId === 'lG4dYrnkE42IgnGG')
        && (f.choiceMap?.wardEnergy || f.choiceMap?.wardRank);
    // feats-grezzo: scadenza del turno anche se il livello è sceso dopo l'attivazione.
    if (!c.feats?.some(pending)) return c;
    // feats-grezzo: si aggiornano solo le due risposte temporanee, conservando il piano.
    return { ...c, feats: c.feats.map(f => {
        if (!pending(f)) return f;
        const choiceMap = { ...f.choiceMap };
        delete choiceMap.wardEnergy;
        delete choiceMap.wardRank;
        return { ...f, choiceMap };
    }) };
}
