/**
 * Bard: composizione attiva (stato che il giocatore conferma al tavolo, nessun tracciamento di aure o alleati).
 * - Bard Weapon Expertise (liv 11): specializzazione critica delle armi in cui sei esperto mentre hai una composizione attiva.
 * - Courageous Anthem: +1 di stato a tiri per colpire e danni (opzionale sul tiro, lo conferma il giocatore).
 */
import type { BonusSelector, Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { combineItemBonus } from './conditionModifiers';
import { getEffectiveFeats } from './featSlotUsage';
import { scopedModifierId } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import { isToggleOn } from './situationalToggles';

export const BARD_COMPOSITION_TOGGLE = 'self:effect:bard-composition';

const isBard = (c: Character): boolean => {
    const id = getClassIdByName('Bard');
    return !!id && c.classId === id;
};

export function hasBardCompositionCritSpec(character: Character): boolean {
    return isBard(character) && character.level >= 11;
}

export function isBardCompositionOn(character: Character): boolean {
    return hasBardCompositionCritSpec(character) && isToggleOn(character, BARD_COMPOSITION_TOGGLE);
}

/** Bonus di stato più alto già sempre attivo (buff non condizionali) sui selettori dati: l'Inno non si somma, vale il più alto. */
function alwaysOnStatusBonus(character: Pick<Character, 'buffs'>, selectors: string[]): number {
    const status = (character.buffs ?? []).filter(b => b.type === 'status' && b.bonus > 0);
    return combineItemBonus(0, status, selectors as BonusSelector[]);
}

const ANTHEM_ID_PREFIX = 'bard:courageous-anthem:';

function anthemModifier(selector: string, alwaysOn: number, conditions: string[] = ['courageous-anthem'], stamp = false): OptionalRollModifier[] {
    // Stesso tipo (stato): conta solo la parte in più rispetto a ciò che è già nel tiro (Eroismo +1 → l'Inno non aggiunge nulla)
    const bonus = 1 - Math.max(0, alwaysOn);
    if (bonus <= 0) return [];
    return [{
        // `stamp`: l'id porta il bonus di stato già nel tiro (Colpi), così una spunta armata prima di un cambio di stato non è più quella offerta
        id: `${ANTHEM_ID_PREFIX}${selector}${stamp ? `:s${Math.max(0, alwaysOn)}` : ''}`,
        name: 'Courageous Anthem',
        bonus,
        bonusType: 'status',
        selectors: [selector],
        conditions,
        source: 'Courageous Anthem',
        sourceIt: 'Inno di Coraggio',
    }];
}

/**
 * Courageous Anthem (cantrip di composizione del Bardo) sui Colpi: +1 stato ai tiri per colpire e ai danni.
 * L'id porta il bonus di stato già nel tiro: vedi `acceptCurrentAnthemTicks`.
 */
export function getCourageousAnthemModifiers(character: Character): OptionalRollModifier[] {
    if (!isBard(character)) return [];
    return [
        ...anthemModifier('attack', alwaysOnStatusBonus(character, ['attack', 'strike-attack']), ['courageous-anthem'], true),
        ...anthemModifier('damage', alwaysOnStatusBonus(character, ['damage']), ['courageous-anthem'], true),
        ...discordantVoiceModifier(character),
    ];
}

/** Discordant Voice (Bard 18) owned at the character's level, by slug or Foundry `_id` (migrateFeatIds rewrites one into the other). */
export function hasDiscordantVoice(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): boolean {
    return getEffectiveFeats(character).some(f => f.level <= (character.level || 1) && getFeatById(f.featId)?.id === 'discordant-voice');
}

/**
 * Discordant Voice: "While your allies are affected by your courageous anthem, their weapon Strikes and unarmed attacks deal an additional
 * 1d6 sonic damage." The Foundry anthem effect carries the same DamageDice (predicate `parent:origin:discordant-voice`) for the bard too, so the
 * Strike offers +1d6 sonic as its own tick, armed together with the anthem's (the dice take no status bonus, so Heroism never absorbs them).
 */
function discordantVoiceModifier(character: Character): OptionalRollModifier[] {
    if (!hasDiscordantVoice(character)) return [];
    return [{
        id: `${ANTHEM_ID_PREFIX}discordant-voice`,
        name: 'Discordant Voice',
        bonus: 0,
        dice: '1d6',
        diceType: 'sonic',
        bonusType: 'untyped',
        selectors: ['damage'],
        conditions: ['courageous-anthem'],
        source: 'Discordant Voice',
        sourceIt: 'Voce Discordante',
    }];
}

/**
 * Filtro per il tiro d'arma (`accept` di `applyArmedModifiers` / `applyArmedToFormula`): una spunta dell'Inno armata prima
 * che il bonus di stato cambiasse (Eroismo attivato dopo) non è fra quelle offerte ora e non entra nel tiro (+1 totale, non +2).
 * Le altre spunte passano invariate. Senza elenco delle spunte offerte nessuna spunta dell'Inno entra.
 */
export function acceptCurrentAnthemTicks(offered: OptionalRollModifier[] | undefined): (m: OptionalRollModifier) => boolean {
    return m => !m.id.includes(ANTHEM_ID_PREFIX) || !!offered?.some(o => o.id === m.id);
}

/**
 * Courageous Anthem sul tiro per colpire e sul tiro per i danni di un incantesimo (`spell`) o di un impulso (`impulse`).
 * Come per i Colpi è una spunta per quel tiro, in un unico pool di stato con i buff già attivi; `alwaysOnDamageStatus`
 * porta i bonus di stato ai danni che non stanno nei buff (Cos dell'Esplosione a 2 azioni, Consume Power, Psiche scatenata).
 */
export function getCourageousAnthemRollModifiers(character: Character, kind: 'spell' | 'impulse', alwaysOnDamageStatus = 0): OptionalRollModifier[] {
    if (!isBard(character)) return [];
    const attack = kind === 'spell' ? 'spell-attack' : 'impulse-attack';
    const damage = kind === 'spell' ? 'spell-damage' : 'impulse-damage';
    return [
        ...anthemModifier(attack, alwaysOnStatusBonus(character, ['attack', attack])),
        ...anthemModifier(damage, Math.max(alwaysOnStatusBonus(character, ['damage']), alwaysOnDamageStatus)),
    ];
}

/**
 * Come `getCourageousAnthemRollModifiers`, ma legate alla finestra di tiro che le offre: l'id porta una chiave che
 * include il bonus di stato già nel tiro (attacco/danni). Una spunta armata in un'altra finestra (Esplosione a 1 azione
 * poi a 2 azioni) o prima che il bonus di stato cambiasse (Eroismo attivato dopo) non entra nel tiro e non si somma.
 * `scopeKey` va passato al tiro (`applyArmedModifiers` / `applyArmedToFormula`).
 */
export function getCourageousAnthemScopedRollModifiers(
    character: Character, kind: 'spell' | 'impulse', windowKey: string, alwaysOnDamageStatus = 0,
): { modifiers: OptionalRollModifier[]; scopeKey: string } {
    const attack = kind === 'spell' ? 'spell-attack' : 'impulse-attack';
    const attackStatus = alwaysOnStatusBonus(character, ['attack', attack]);
    const damageStatus = Math.max(alwaysOnStatusBonus(character, ['damage']), alwaysOnDamageStatus);
    const scopeKey = `${windowKey}|a${attackStatus}d${damageStatus}`;
    return {
        scopeKey,
        modifiers: getCourageousAnthemRollModifiers(character, kind, alwaysOnDamageStatus).map(m => ({ ...m, id: scopedModifierId(scopeKey, m.id) })),
    };
}

/**
 * Courageous Anthem: +1 di stato ai tiri salvezza contro effetti di paura (opzionale sul tiro). Offerta se almeno uno dei tre
 * TS non ha già un bonus di stato; a ogni tiro il cumulo (`applyArmedModifiers` con i buff) toglie ciò che quel TS ha già
 * (+1 di stato solo alla Volontà: spunta inutile sulla Volontà, +1 su Riflessi e Tempra).
 */
export function getCourageousAnthemSaveModifiers(character: Character): OptionalRollModifier[] {
    if (!isBard(character)) return [];
    const lowest = Math.min(...(['fortitude', 'reflex', 'will'] as const).map(s => alwaysOnStatusBonus(character, ['all-saves', s])));
    return anthemModifier('all-saves', lowest, ['fear']);
}
