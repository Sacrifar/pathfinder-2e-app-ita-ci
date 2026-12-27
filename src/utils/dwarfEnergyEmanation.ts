import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getActiveRules, resolveSelectionRef } from './activeRules';

/**
 * Energy Emanation (Elemental Heart Dwarf, azione del retaggio) e Energy Blessed (talento del nano di 9° livello) — lotto R3b.
 *
 * Energy Emanation: «You deal @Damage[ceil(@actor.level/2)d6[<tipo scelto>]|options:area-damage] damage to all adjacent creatures … At 3rd level, and every 2 levels thereafter, this damage
 * increases by 1d6 damage.» Il tipo è la scelta acido/freddo/elettricità/fuoco del retaggio (`heritageChoices.elementalHeartDwarf`).
 * Energy Blessed: «The damage increases to 6d6 plus an additional 1d6 for every level you have above 9th, instead of 1d6 plus an additional 1d6 for every 2 levels above 1st» (la regola
 * di Foundry è una `DamageAlteration` `dice-number` `upgrade` su `energy-emanation-inline-damage` con `max(6, @actor.level - 3)`: 6d6 al 9°, 8d6 all'11°).
 */
const isEnergyBlessed = (id: string) => id === 'energy-blessed' || id === 'B5HiNholWMwYdHTC';

/** Il personaggio ha Energy Blessed (al suo livello). */
export function hasEnergyBlessed(character: Pick<Character, 'feats' | 'level' | 'variantRules'>): boolean {
    return getEffectiveFeats(character).some(f => isEnergyBlessed(f.featId) && (f.level ?? 1) <= (character.level || 1));
}

/** Numero di d6 di Energy Emanation: ceil(livello / 2); con Energy Blessed almeno max(6, livello - 3). */
export function energyEmanationDice(character: Pick<Character, 'feats' | 'level' | 'variantRules'>): number {
    const level = character.level || 1;
    const base = Math.ceil(level / 2);
    return hasEnergyBlessed(character) ? Math.max(base, Math.max(6, level - 3)) : base;
}

const TOKEN = /@Damage\[ceil\(@actor\.level\s*\/\s*2\)d6\[@actor\.flags\.system\.elementalHeartDwarf\.damageType\]((?:\|[^\]]*)?)\]/g;

/** Il tipo di danno scelto: la regola del retaggio (`ActiveEffectLike flags.system.elementalHeartDwarf.damageType` = la scelta fatta nella casella) */
function pickedDamageType(character: Character): string | undefined {
    for (const { rule, selections } of getActiveRules(character, ['ActiveEffectLike'])) {
        if (rule.path !== 'flags.system.elementalHeartDwarf.damageType') continue;
        const value = resolveSelectionRef(rule.value, selections);
        if (typeof value === 'string' && value !== '' && !value.includes('{')) return value;
    }
    return undefined;
}

/**
 * La description di Energy Emanation (inglese o italiano, testo grezzo Foundry) con i dadi al livello della scheda e il tipo scelto con il retaggio; un testo che non ha il tiro
 * (altra azione) torna uguale. Senza scelta del tipo il tiro resta senza tipo.
 */
export function energyEmanationDescription(html: string, character: Character): string {
    if (!html || !html.includes('elementalHeartDwarf')) return html;
    const dice = energyEmanationDice(character);
    const type = pickedDamageType(character);
    return html.replace(TOKEN, (_m, options: string) => `@Damage[${dice}d6${type ? `[${type}]` : ''}${options}]`);
}
