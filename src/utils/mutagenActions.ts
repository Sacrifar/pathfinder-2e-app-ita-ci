/**
 * Le spunte e i pulsanti di un mutageno acceso: quali mostrare (`mutagenControls`) e cosa fanno (`applyMutagenAction`).
 * Li disegna components/desktop/MutagenControls.tsx, sulla carta dell'effetto e nel modale dell'Alchimista; il tiro della Scoperta
 * di Campo lo fa hooks/useMutagenAction.ts.
 */
import type { Character } from '../types/character';
import { getEffectById } from '../data/effectLibrary';
import { eternalElixirState, persistentMutagenState, setEternalElixir, setPersistentMutagen } from './mutagenDuration';
import { mutagenistTempHp } from './mutagenDrink';
import { isMutagenist, isMutagenOn, physicalMutagenOfKey } from './mutagenRules';
import { hasRegurgitateMutagenAvailable, hasRevivifyingMutagenAvailable, isMutagenPerfect } from './alchemistMutagens';
import { viewForClass } from './classFeatureOf';
import { calculateClassDCWithConditions } from './classProficiency';
import { hasMutagenCard, setPhysicalMutagen } from './alchemistPhysicalMutagens';
import { findVersatileVialsResource, spendVersatileVials } from './alchemistVials';
import { removeLibraryEffect } from './compositionDuration';
import { clearMutagenTempHpLock, MUTAGEN_MINUTE_ROUNDS, setMutagenBlazing, withoutMutagenDose, withoutMutagenVial } from './mutagenTimers';
import { hasBlazingMutagen } from './alchemistSimpleFeats';

/** `cone-<n>`: il cono del Mutageno Energetico con almeno n × 10 minuti di durata rimasti */
export type MutagenAction = 'persistent' | 'eternal' | 'blazing' |'temphp-unlock' | 'vial' | 'vial-end' | 'discovery' | 'revivify' | 'regurgitate' | 'final-surge' | `cone-${1 | 2 | 3 | 4}`;

export interface MutagenControl {
    action: MutagenAction;
    kind: 'check' | 'button';
    /** Chiave i18n; `{nome}` sostituiti con `params` */
    labelKey: string;
    params?: Record<string, string | number>;
    checked?: boolean;
    disabled?: boolean;
}

/**
 * Mutageno Rivitalizzante (2°) e Rigurgita Mutageno (4°): «… 1d6 for every 2 levels you have. The mutagen's duration immediately ends.»
 * Il Player Core 2 stampato dà a Rivitalizzante «1d6 … for every 2 item levels of the required mutagen (minimum 1d6 HP)»: si segue il
 * JSON di Foundry (livelli del personaggio), che probabilmente riprende un'errata.
 */
function featControls(character: Character): MutagenControl[] {
    const n = Math.floor(character.level / 2);
    const controls: MutagenControl[] = [];
    if (hasRevivifyingMutagenAvailable(character)) controls.push({ action: 'revivify', kind: 'button', labelKey: 'effects.mutagenRevivify', params: { n } });
    if (hasRegurgitateMutagenAvailable(character)) {
        const dc = calculateClassDCWithConditions(viewForClass(character, 'Alchemist'), ['int'])?.value ?? '—';
        controls.push({ action: 'regurgitate', kind: 'button', labelKey: 'effects.mutagenRegurgitate', params: { n, dc } });
    }
    return controls;
}

/**
 * Mutageno Energetico Superiore e Maggiore: «you can end the benefits of this mutagen to unleash a cone of energy as a 2-action activity. This
 * deals 2d6 (3d6) damage of the attuned type for every full 10 minutes of duration remaining (maximum 8d6, 12d6)… basic Reflex save» (DC 25, 32).
 * La scheda non conta le ore: un pulsante per fascia di tempo rimasto, e sceglie il giocatore.
 */
const ENERGY_CONES: Record<string, { dice: number; dc: number }> = {
    'Energy Mutagen (Greater)': { dice: 2, dc: 25 },
    'Energy Mutagen (Major)': { dice: 3, dc: 32 },
};

function energyConeControls(effect: NonNullable<Character['activeEffects']>[number] | undefined): MutagenControl[] {
    const cone = effect && ENERGY_CONES[getEffectById(effect.effectId)?.name ?? ''];
    if (!cone) return [];
    const type = effect.choices?.energy ?? 'acid';
    return ([1, 2, 3, 4] as const).map(step => ({
        action: `cone-${step}`, kind: 'button', labelKey: 'effects.mutagenCone', params: { minutes: step * 10, n: step * cone.dice, dc: cone.dc, type },
    }));
}

/** Fiala di campo (1°) e Scoperta di Campo (5°) del mutagenista */
function mutagenistControls(character: Character, key: string): MutagenControl[] {
    if (!isMutagenist(character)) return [];
    const controls: MutagenControl[] = [];
    const rounds = character.mutagenVials?.[key];
    const ownPerfect = isMutagenPerfect(character) && !character.activeEffects?.find(e => e.id === key)?.fromAlly;
    if (rounds) {
        controls.push({ action: 'vial-end', kind: 'button', labelKey: 'effects.mutagenVialEnd', params: { n: rounds } });
    } else if (!ownPerfect) {
        const empty = !((findVersatileVialsResource(character)?.current ?? 0) > 0);
        controls.push({ action: 'vial', kind: 'button', disabled: empty, labelKey: empty ? 'effects.mutagenVialNone' : 'effects.mutagenVial' });
    }
    if (isMutagenist(character, 5)) controls.push({ action: 'discovery', kind: 'button', labelKey: 'effects.mutagenDiscovery' });
    return controls;
}

export function mutagenControls(character: Character, key: string): MutagenControl[] {
    if (!isMutagenOn(character, key)) return [];
    const controls: MutagenControl[] = [];
    const effect = character.activeEffects?.find(e => e.id === key);
    const persistent = effect && persistentMutagenState(character, effect);
    if (persistent) {
        controls.push({
            action: 'persistent', kind: 'check', checked: persistent === 'on', disabled: persistent === 'used',
            labelKey: persistent === 'used' ? 'effects.persistentMutagenUsed' : 'effects.persistentMutagen',
        });
    }
    const eternal = effect && eternalElixirState(character, effect);
    if (eternal) controls.push({ action: 'eternal', kind: 'check', checked: eternal === 'on', labelKey: 'effects.eternalElixir' });
    if (character.mutagenTempHpLock && mutagenistTempHp(character) > 0) {
        controls.push({ action: 'temphp-unlock', kind: 'button', labelKey: 'effects.mutagenTempHpLock', params: { n: character.mutagenTempHpLock.roundsRemaining } });
    }
    // Cuore di Drake: l'azione che la carta concede («You Stride twice. The drakeheart mutagen's duration ends.»)
    if (effect && getEffectById(effect.effectId)?.name.startsWith('Drakeheart Mutagen')) controls.push({ action: 'final-surge', kind: 'button', labelKey: 'effects.mutagenFinalSurge' });
    // La dose della fiala di campo dura 1 minuto: non ha i 10 minuti che il cono chiede
    if (!character.mutagenVials?.[key]) controls.push(...energyConeControls(effect));
    const physical = physicalMutagenOfKey(key);
    // Lo stesso mutageno è acceso anche come carta: i pulsanti che lo chiudono stanno sulla carta
    if (physical && hasMutagenCard(character, physical)) return controls;
    // Blazing Mutagen: un additivo dei mutageni tuoi
    if (hasBlazingMutagen(character) && !effect?.fromAlly) {
        controls.push({ action: 'blazing', kind: 'check', checked: !!character.mutagenBlazing?.includes(key), labelKey: 'effects.mutagenBlazing' });
    }
    return [...controls, ...mutagenistControls(character, key), ...featControls(character)];
}

/** L'effetto del mutageno finisce: la carta si toglie, l'interruttore del modale si spegne */
function endMutagen(character: Character, key: string): Character {
    const physical = physicalMutagenOfKey(key);
    const ended = physical ? setPhysicalMutagen(character, physical, false) : removeLibraryEffect(character, key);
    return withoutMutagenDose(ended, key);
}

/** La scheda dopo l'azione; la stessa se l'azione non è disponibile */
export function applyMutagenAction(character: Character, key: string, action: MutagenAction, checked = false): Character {
    const control = mutagenControls(character, key).find(c => c.action === action);
    if (!control || control.disabled) return character;
    switch (action) {
        case 'persistent': return setPersistentMutagen(character, key, checked);
        case 'eternal': return setEternalElixir(character, key, checked);
        case 'blazing': return setMutagenBlazing(character, key, checked);
        case 'temphp-unlock': return clearMutagenTempHpLock(character);
        // Fiala di campo: 1 minuto come nel JSON di Foundry; il Player Core 2 stampato dice «until the beginning of your next turn»
        case 'vial': return { ...spendVersatileVials(character), mutagenVials: { ...character.mutagenVials, [key]: MUTAGEN_MINUTE_ROUNDS } };
        case 'vial-end': return withoutMutagenVial(character, key);
        case 'cone-1':
        case 'cone-2':
        case 'cone-3':
        case 'cone-4':
        case 'final-surge':
        case 'discovery':
        case 'revivify':
        case 'regurgitate': return endMutagen(character, key);
    }
}
