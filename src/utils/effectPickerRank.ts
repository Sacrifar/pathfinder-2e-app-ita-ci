import type { Character } from '../types';
import type { EffectDef } from '../data/effectLibrary';
import { getSpells } from '../data/pf2e-loader';
import { defaultEffectRank, effectMaxRank } from './effectInstances';
import { getClassChoiceFacts } from './classFeatureChoices';
import { getSuggestedEffects } from './effectSuggestions';
import { getAutoHeightenRank } from './spellHeightening';

/** Whether one of the spells that grant the effect heightens by itself: a cantrip or a focus spell */
export function comesFromSelfHeighteningSpell(def: EffectDef): boolean {
    const names = new Set(def.sources.filter(s => s.kind === 'spell').map(s => s.name));
    return names.size > 0 && getSpells().some(s => names.has(s.name) && (s.traits.includes('cantrip') || s.traits.includes('focus')));
}

/**
 * Valore iniziale del selettore del picker. Un effetto il cui numero e' un livello di creatura (`rankIsLevel`:
 * Aura Junction (Water), effetti degli impulsi del cineticista) parte dal livello della scheda solo se chi lo apre
 * ne e' il creatore: ha quella giunzione d'aura, oppure possiede la fonte (il talento) dell'effetto; per chiunque
 * altro (alleato che lo riceve) parte dal minimo offerto. L'effetto di un trucchetto o di un incantesimo di
 * focalizzazione che il personaggio ha parte dal rango a cui lo lancia (Player Core, «Cantrips» e «Focus Spells»: metà
 * livello per eccesso), mai sotto il minimo dell'effetto.
 */
export function initialEffectRank(def: EffectDef, character: Character): number {
    const owns = () => getSuggestedEffects(character).some(s => s.def.id === def.id);
    if (!def.rankIsLevel) {
        if (!def.rankable || !comesFromSelfHeighteningSpell(def) || !owns()) return defaultEffectRank(def);
        return Math.max(def.level, Math.min(effectMaxRank(def), getAutoHeightenRank(character.level || 1)));
    }
    const ownsSource = getClassChoiceFacts(character).rollOptions.includes('junction:water:aura') || owns();
    return ownsSource ? Math.max(def.level, Math.min(effectMaxRank(def), character.level)) : defaultEffectRank(def);
}
