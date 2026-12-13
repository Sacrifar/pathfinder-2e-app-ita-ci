/**
 * Quanto dura un mutageno bevuto: Mutageno Persistente (16°) e la fine con le preparazioni giornaliere.
 *
 * Persistent Mutagen: «Once per day, when you consume an alchemical item with the infused and mutagen traits, you can extend its
 * duration to last until the next time you make your daily preparations instead of its normal duration.» È una scelta del giocatore
 * (spunta sulla carta dell'effetto); la scheda non sa se l'oggetto è infuso, quindi vale per ogni mutageno acceso a mano.
 */
import type { ActiveEffect, Character } from '../types/character';
import { getEffectById } from '../data/effectLibrary';
import { isMutagenEffect, mutagenDurationFactor } from './mutagenRules';
import { hasPersistentMutagenAvailable } from './alchemistMutagens';
import { hasEternalElixir } from './alchemistSimpleFeats';
import { PHYSICAL_MUTAGEN_TOGGLES } from './alchemistPhysicalMutagens';
import { libraryEffectCounter } from './compositionDuration';
import { dropOrphanedParts } from './effectActivation';

const isMutagenInstance = (effect: ActiveEffect): boolean => {
    const def = getEffectById(effect.effectId);
    return !!def && isMutagenEffect(def);
};

/**
 * La spunta di Persistente sulla carta: `on` già esteso, `available` si può estendere, `used` l'uso di oggi è andato; `undefined` =
 * nessuna spunta (non è un mutageno tuo, o il talento non c'è / il livello non basta).
 */
export function persistentMutagenState(character: Character, effect: ActiveEffect): 'on' | 'available' | 'used' | undefined {
    if (effect.persistent) return 'on';
    if (effect.fromAlly || !isMutagenInstance(effect) || !hasPersistentMutagenAvailable(character)) return undefined;
    return character.persistentMutagenUsed ? 'used' : 'available';
}

/** La carta senza contatore: durata che non si conta in round */
function uncounted({ roundsRemaining: _rounds, expiry: _expiry, ownTurnEnded: _ended, ...effect }: ActiveEffect): ActiveEffect {
    return effect;
}

/** La carta tornata alla durata normale: il contatore da capo (raddoppiato con Estendere Elisir), se nessun'altra spunta la tiene */
function recounted(character: Character, effect: ActiveEffect): ActiveEffect {
    const def = getEffectById(effect.effectId);
    const counter = !effect.persistent && !effect.eternal && def ? libraryEffectCounter(def) : undefined;
    return counter ? { ...effect, roundsRemaining: counter.rounds * mutagenDurationFactor(character, effect) } : effect;
}

/** Accende o toglie l'estensione su un effetto acceso. Toglierla (spunta sbagliata) libera l'uso e rimette il contatore da capo. */
export function setPersistentMutagen(character: Character, instanceId: string, on: boolean): Character {
    const effect = character.activeEffects?.find(e => e.id === instanceId);
    if (!effect || persistentMutagenState(character, effect) !== (on ? 'available' : 'on')) return character;
    const { persistent: _persistent, ...bare } = effect;
    const next: ActiveEffect = on ? { ...uncounted(effect), persistent: true } : recounted(character, bare);
    return { ...character, persistentMutagenUsed: on, activeEffects: character.activeEffects!.map(e => (e.id === instanceId ? next : e)) };
}

/**
 * Elisir Eterno (16°): «When you consume an elixir … you can make the elixir's duration indefinite. … only if the elixir's level is
 * half your level or lower. If you later consume a different elixir and make it indefinite, the effect of the previous indefinite
 * elixir ends.» `undefined` = nessuna spunta.
 */
export function eternalElixirState(character: Character, effect: ActiveEffect): 'on' | 'available' | undefined {
    if (effect.eternal) return 'on';
    const def = getEffectById(effect.effectId);
    if (effect.fromAlly || !def || !isMutagenEffect(def) || !hasEternalElixir(character)) return undefined;
    return def.level <= Math.floor(character.level / 2) ? 'available' : undefined;
}

export function setEternalElixir(character: Character, instanceId: string, on: boolean): Character {
    const effects = character.activeEffects ?? [];
    const effect = effects.find(e => e.id === instanceId);
    if (!effect || eternalElixirState(character, effect) !== (on ? 'available' : 'on')) return character;
    if (!on) {
        const { eternal: _eternal, ...bare } = effect;
        return { ...character, activeEffects: effects.map(e => (e === effect ? recounted(character, bare) : e)) };
    }
    // Uno solo indefinito: quello di prima finisce
    const kept = effects.filter(e => !e.eternal).map(e => (e === effect ? { ...uncounted(effect), eternal: true } : e));
    return { ...character, activeEffects: dropOrphanedParts(effects, kept) };
}

/**
 * Preparazioni giornaliere: nessun mutageno resta (il più lungo dura fino a lì) e l'uso di Persistente torna. Resta solo quello reso
 * indefinito con Elisir Eterno.
 */
export function endMutagensOnRest(character: Character): Character {
    const effects = character.activeEffects ?? [];
    const kept = effects.filter(e => e.fromAlly || e.eternal || !isMutagenInstance(e));
    const toggles = character.activeToggles ?? [];
    const physical: string[] = Object.values(PHYSICAL_MUTAGEN_TOGGLES);
    const keptToggles = toggles.filter(id => !physical.includes(id));
    const marks = character.mutagenTempHpLock || character.mutagenVials || character.mutagenBlazing;
    if (kept.length === effects.length && keptToggles.length === toggles.length && !character.persistentMutagenUsed && !marks) return character;
    const { persistentMutagenUsed: _used, mutagenTempHpLock: _lock, mutagenVials: _vials, mutagenBlazing: _blazing, ...rest } = character;
    return {
        ...rest,
        ...(kept.length === effects.length ? {} : { activeEffects: dropOrphanedParts(effects, kept) }),
        ...(keptToggles.length === toggles.length ? {} : { activeToggles: keptToggles }),
    };
}
