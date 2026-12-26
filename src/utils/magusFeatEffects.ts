/**
 * Magus feats attached to the Spellstrike (pure functions):
 *  - computed numbers for the effects that hit other creatures or change reach (shown as reminders in the Spellstrike row);
 *  - optional Strike damage modifiers: Shattering Spellstrike (needs Arcane Cascade) and Surface Tension.
 */
import type { Character } from '../types/character';
import { getProgressionValue } from '../data/classAbilityProgressions';
import type { OptionalRollModifier } from './situationalEffects';
import { isToggleOn } from './situationalToggles';
import { formatDistance } from './formatDistance';
import { getSelectedSpellstrike, isSpellstrikeCharged, SPELLSTRIKE_MODIFIER_PREFIX } from './magusSpellstrikeStrike';
import {
    hasCascadingRay, hasDevastatingSpellstrike, hasDistractingSpellstrike, hasLungingSpellstrike, hasMeteoricSpellstrike,
    hasShatteringSpellstrike, hasSurfaceTension, hasUnsheathingTheSwordLight,
} from './magusSimpleFeats';

export interface SpellstrikeFeatEffect {
    id: string;
    name: string;
    nameIt: string;
    text: string;
    textIt: string;
}

const CASCADE = 'self:effect:arcane-cascade';

/** Extra damage of Arcane Cascade at this level (1, 2 at weapon specialization, 3 at greater). */
export function getCascadeExtraDamage(character: Character): number {
    return getProgressionValue<number>('arcane-cascade-damage', character.level) ?? 1;
}

/** Damage of Devastating Spellstrike's emanation: 2, 3 (9th), 4 (14th), 5 (19th). */
export function getDevastatingDamage(level: number): number {
    return level >= 19 ? 5 : level >= 14 ? 4 : level >= 9 ? 3 : 2;
}

const isCantripOrFocus = (traits: string[]) => traits.includes('cantrip') || traits.includes('focus');

/** Computed numbers of the Spellstrike feats for the selected spell (empty without the feats / a selection where needed). */
export function getSpellstrikeFeatEffects(character: Character): SpellstrikeFeatEffect[] {
    const out: SpellstrikeFeatEffect[] = [];
    const sel = getSelectedSpellstrike(character);
    const rank = sel?.option.rank ?? 0;
    const traits = sel?.option.spell.traits ?? [];
    const full = !!sel && !isCantripOrFocus(traits);
    const inCascade = isToggleOn(character, CASCADE);
    const cascade = getCascadeExtraDamage(character);
    const type = sel ? [...new Set(sel.parts.map(p => p.damageType))].join('/') || 'untyped' : '';

    if (hasDevastatingSpellstrike(character)) {
        const dmg = getDevastatingDamage(character.level);
        const bonus = inCascade ? ` +${cascade} status (Arcane Cascade)` : '';
        const bonusIt = inCascade ? ` +${cascade} di status (Cascata Arcana)` : '';
        out.push({ id: 'devastating-spellstrike', name: 'Devastating Spellstrike', nameIt: 'Colpo Magico Devastante',
            text: `5-ft emanation around the target (target excluded): ${dmg}${bonus} ${type}`.trim(),
            textIt: `Emanazione di ${formatDistance(5, 'it')} attorno al bersaglio (escluso): ${dmg}${bonusIt} ${type}`.trim() });
    }
    if (hasMeteoricSpellstrike(character) && full) {
        out.push({ id: 'meteoric-spellstrike', name: 'Meteoric Spellstrike', nameIt: 'Colpo Magico Meteorico',
            text: `Ranged only, within the first range increment: creatures on the line take ${2 * rank} (type as Arcane Cascade)`,
            textIt: `Solo a distanza, entro il primo incremento: le creature sulla linea subiscono ${2 * rank} (tipo come Cascata Arcana)` });
    }
    if (hasUnsheathingTheSwordLight(character) && full) {
        out.push({ id: 'unsheathing-the-sword-light', name: 'Unsheathing the Sword-Light', nameIt: 'Sguainare la Luce della Spada',
            text: `Melee Spellstrike with a sword: 10-ft emanation around the target (you and the target excluded) takes ${2 * rank} (sword damage type, cold iron and silver)`,
            textIt: `Colpo Magico in mischia con spada: emanazione di ${formatDistance(10, 'it')} attorno al bersaglio (tu e il bersaglio esclusi) subisce ${2 * rank} (tipo della spada, ferro freddo e argento)` });
    }
    if (hasCascadingRay(character) && sel) {
        out.push({ id: 'cascading-ray', name: 'Cascading Ray', nameIt: 'Raggio a Cascata',
            text: `Ray (spell attack) at a new target: ${rank}d4, or ${rank}d8 if the spell came from a spell slot`,
            textIt: `Raggio (attacco magico) su un nuovo bersaglio: ${rank}d4, oppure ${rank}d8 se l'incantesimo viene da uno slot` });
    }
    if (hasDistractingSpellstrike(character)) {
        out.push({ id: 'distracting-spellstrike', name: 'Distracting Spellstrike', nameIt: 'Colpo Magico Distraente',
            text: inCascade ? `Feint with a status bonus to Deception of +${cascade}` : 'Feint (in Arcane Cascade: status bonus to Deception equal to the stance damage)',
            textIt: inCascade ? `Finta con bonus di status +${cascade} a Inganno` : 'Finta (in Cascata Arcana: bonus di status a Inganno pari al danno della posizione)' });
    }
    if (hasLungingSpellstrike(character) && full) {
        out.push({ id: 'lunging-spellstrike', name: 'Lunging Spellstrike', nameIt: 'Colpo Magico in Affondo',
            text: `Staff Spellstrike: reach +${5 * rank} ft`, textIt: `Colpo Magico con bastone: portata +${formatDistance(5 * rank, 'it')}` });
    }
    return out;
}

/** Optional Strike damage of Shattering Spellstrike: 2d6 force (+ spell rank for a non-cantrip, non-focus spell), in Arcane Cascade. */
export function getShatteringSpellstrikeModifiers(character: Character): OptionalRollModifier[] {
    if (!hasShatteringSpellstrike(character) || !isSpellstrikeCharged(character) || !isToggleOn(character, CASCADE)) return [];
    const sel = getSelectedSpellstrike(character);
    const rank = sel && !isCantripOrFocus(sel.option.spell.traits ?? []) ? sel.option.rank : 0;
    return [{
        id: `${SPELLSTRIKE_MODIFIER_PREFIX}shattering`,
        name: 'Shattering Spellstrike',
        bonus: rank,
        dice: '2d6',
        bonusType: 'untyped',
        selectors: ['damage'],
        conditions: [],
        source: `Shattering Spellstrike: improvised weapon breaks on a hit, +2d6 force${rank ? ` +${rank}` : ''} (not if Hardness > level)`,
        sourceIt: `Colpo Magico Frantumante: l'arma improvvisata si rompe a segno, +2d6 forza${rank ? ` +${rank}` : ''} (non se Durezza > livello)`,
    }];
}

/** Optional Strike damage of Surface Tension on a broken weapon: bludgeoning equal to twice the weapon damage dice (deadly d8 noted). */
export function getSurfaceTensionModifiers(character: Character, weaponDice: number): OptionalRollModifier[] {
    if (!hasSurfaceTension(character)) return [];
    const bonus = 2 * Math.max(1, weaponDice);
    return [{
        id: 'magus:surface-tension',
        name: 'Surface Tension',
        bonus,
        bonusType: 'untyped',
        selectors: ['damage'],
        conditions: [],
        source: `Surface Tension (broken weapon): +${bonus} bludgeoning, deadly d8 (the weapon is destroyed on the first Spellstrike or critical hit)`,
        sourceIt: `Tensione Superficiale (arma rotta): +${bonus} contundente, micidiale d8 (l'arma è distrutta al primo Colpo Magico o colpo critico)`,
    }];
}
