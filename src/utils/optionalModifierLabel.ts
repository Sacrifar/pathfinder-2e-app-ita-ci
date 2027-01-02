import type { OptionalRollModifier } from './situationalEffects';
import { localizeDefenseType } from './defenseTypeLabel';
import { signedModifierValue } from './speedLabel';

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** Does the modifier belong to the attack roll or to the damage roll (null: both or something else)? */
export function optionalModifierRollKind(m: Pick<OptionalRollModifier, 'selectors'>): 'attack' | 'damage' | null {
    if (m.selectors.length === 0) return null;
    if (m.selectors.every(s => /attack/.test(s))) return 'attack';
    if (m.selectors.every(s => /damage/.test(s))) return 'damage';
    return null;
}

/**
 * Same source offered once for the attack roll and once for the damage roll (Courageous Anthem: +1 status to both): the two
 * ticks would read identically, so each one names the roll it applies to. Other ticks keep their text.
 */
export function optionalModifierRollSuffix(m: OptionalRollModifier, all: OptionalRollModifier[], t: (key: string) => string): string {
    const kind = optionalModifierRollKind(m);
    if (!kind) return '';
    const twin = all.some(o => o !== m && o.source === m.source && optionalModifierRollKind(o) !== null && optionalModifierRollKind(o) !== kind);
    return twin ? ` – ${t(kind === 'attack' ? 'situational.tickOnAttack' : 'situational.tickOnDamage')}` : '';
}

/** Value part of an optional-modifier tick ("+2 Fuoco", "½ 2d6", "MAP -2"): damage type localized, never the raw English slug. */
export function optionalModifierValueText(m: OptionalRollModifier, t: (key: string) => string, language: string): string {
    if (m.mapPenalty !== undefined) return `${t('weapons.mapShort')} -${m.mapPenalty}`;
    if (m.halfOnMiss && m.dice) return `½ ${m.dice}`;
    if (m.fullOnMiss && m.dice) return `${m.dice}`;
    if (m.degreeNote) return language === 'it' && m.degreeNoteIt ? m.degreeNoteIt : m.degreeNote;
    if (m.dice) return `+${m.dice}${m.bonus ? ` ${signed(m.bonus)}` : ''}${m.diceType ? ` ${localizeDefenseType(m.diceType, t, language)}` : ''}`;
    // One tick with a different number per roll (Deadly Aim): every value with the roll it is for, «−2 att. / +4 danni»
    if (m.bonusBySelector) {
        const attack = Object.entries(m.bonusBySelector).find(([selector]) => selector.endsWith('attack'))?.[1];
        return [attack !== undefined ? `${signed(attack)} ${t('situational.tickShortAttack')}` : '', `${signed(m.bonus)} ${t('situational.tickShortDamage')}`].filter(Boolean).join(' / ');
    }
    if (m.bonus === 0 && !m.damageType) return '';
    return `${signedModifierValue(m.bonus, m.selectors, language)}${m.damageType ? ` ${localizeDefenseType(m.damageType, t, language)}` : ''}`;
}
