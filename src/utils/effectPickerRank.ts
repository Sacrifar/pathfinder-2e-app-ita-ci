import type { Character } from '../types';
import type { EffectDef } from '../data/effectLibrary';
import { getSpells } from '../data/pf2e-loader';
import { defaultEffectRank, effectMaxRank } from './effectInstances';
import { getClassChoiceFacts } from './classFeatureChoices';
import { getSuggestedEffects } from './effectSuggestions';
import { getAutoHeightenRank } from './spellRanks';
import { splinterSpellRank } from './clericDomainSystem';

/** Casting rank shared by the personal effect picker and the ally offer form. */
export function selfHeighteningEffectRank(def: EffectDef, character: Character): number | undefined {
    const names = new Set(def.sources.filter(s => s.kind === 'spell').map(s => s.name));
    if (!names.size) return;
    const spell = getSpells().find(s => names.has(s.name) && (s.traits.includes('cantrip') || s.traits.includes('focus')));
    if (spell) return splinterSpellRank(character, spell) ?? getAutoHeightenRank(character.level);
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
        const rank = def.rankable ? selfHeighteningEffectRank(def, character) : undefined;
        if (rank === undefined || !owns()) return defaultEffectRank(def);
        return Math.max(def.level, Math.min(effectMaxRank(def), rank));
    }
    const ownsSource = getClassChoiceFacts(character).rollOptions.includes('junction:water:aura') || owns();
    return ownsSource ? Math.max(def.level, Math.min(effectMaxRank(def), character.level)) : defaultEffectRank(def);
}
