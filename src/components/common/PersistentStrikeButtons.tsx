import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { useRollAtomFormatter, localizeSourceName } from '../../hooks/useRollAtomFormatter';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import type { WeaponRollData } from '../../types/dice';
import { localizeSpellDamage } from '../../utils/spellText';
import { persistentTriggerLabelKey } from '../../utils/spellFailurePersistent';
import { persistentStrikeButtons, type PersistentStrikeButton } from '../../utils/persistentStrikeRolls';
import { DamageFormula, DamageTypeIcon } from './DamageFormula';
// The `.optional-ticks` row (also where the buttons are shown without any tick: the construct's Strikes)
import '../../styles/situational-effects.css';

interface Props {
    mods: OptionalRollModifier[];
    /** Name of the Strike, for the roll's label */
    strikeName: string;
    /** The Strike's roll data when the buttons sit in its dice window: the roll keeps the window on that Strike (like every weapon roll) */
    weaponData?: WeaponRollData;
    compact?: boolean;
}

const LABEL_KEY: Record<PersistentStrikeButton['kind'], string> = {
    base: 'spell.persistentDamage',
    critical: 'gm.rollCriticalPersistent',
    triple: 'gm.rollTriplePersistent',
    criticalOnly: 'spell.persistentDamage',
};

/**
 * The persistent damage of a Strike as a roll of its own (lotto F1, «Danno persistente» as for the spells): taken at the end of the target's turns, so never in the
 * damage roll's total. One button per case: the normal amount, the doubled one on a critical hit (and ×3), or, for a piece «only on a critical hit», the amount as written.
 */
export const PersistentStrikeButtons: React.FC<Props> = ({ mods, strikeName, weaponData, compact }) => {
    const { t, language } = useLanguage();
    const fmt = useRollAtomFormatter();
    const { rollDice } = useDiceRoller();
    const buttons = persistentStrikeButtons(mods);
    if (buttons.length === 0) return null;
    return (
        <div className={`optional-ticks${compact ? ' compact' : ''}`} onClick={e => e.stopPropagation()} data-testid="strike-persistent-buttons">
            {buttons.map(b => {
                const source = language === 'it' && b.sourceIt ? b.sourceIt : localizeSourceName(b.source, language);
                const type = localizeSpellDamage(b.damageType, language);
                // The supporting companion's damage (bear, shark, drake) and splash are not persistent damage
                const persistent = !b.splash && !b.fromCompanion;
                const labelKey = b.fromCompanion ? 'weapons.companionDamage' : b.splash ? 'gm.rollSplash' : LABEL_KEY[b.kind];
                const name = t(labelKey);
                const triggerKey = b.kind === 'criticalOnly' ? 'spell.persistentOnCriticalHit' : b.trigger && persistentTriggerLabelKey(b.trigger);
                const trigger = triggerKey ? ` (${t(triggerKey)})` : '';
                const conditions = [fmt(b.conditions, b.source, b.conditionsJoin, source), b.requirement?.[language === 'it' ? 'it' : 'en']].filter(Boolean).join('; ');
                // Spell notes already state the restriction or explain how a critical hit works.
                const note = conditions && (b.trigger ? conditions : `${t('situational.onlyIf')}: ${conditions}`);
                const shown = b.multiply ? `(${b.formula}) ×${b.multiply.factor}` : b.formula;
                // A bomb's own persistent / splash: the source is the Strike itself, named once
                const of = source === strikeName ? strikeName : `${strikeName} - ${source}`;
                const label = `${name}${trigger}: ${of}`;
                return (
                    <button
                        key={b.id}
                        type="button"
                        className={`weapon-action-btn damage-btn${persistent ? ' persistent-strike-btn' : ''}`}
                        data-testid={b.fromCompanion ? 'strike-support-button' : b.splash ? 'strike-splash-button' : 'strike-persistent-button'}
                        title={`${shown} ${type}${note ? ` (${note})` : ''}`}
                        // The type is an icon on screen (like every damage type of the app): the accessible name keeps the words. On a phone the word of a
                        // persistent type shows next to the icon (`persistent`, desktop.css): the title does not open on touch
                        aria-label={`${name}${trigger} ${shown} ${type} - ${source}`}
                        // The dice are rolled once and the total multiplied on a critical hit (×2) or with Triple (×3), as the Strike's damage
                        // The formula carries the type («2d4 persistent fire», as the spells' persistent rolls; splash: «2 fire») and `element` marks it as damage: the GM log detail says «2d4 fuoco persistente [3, 4]»
                        onClick={() => rollDice(`${b.formula} ${persistent ? 'persistent ' : ''}${b.damageType}`,label, { element: b.damageType, ...(b.multiply ? { multiply: b.multiply } : {}), ...(weaponData ? { weaponData } : {}), labelParts: [{ k: labelKey },...(trigger ? [{ s: trigger }] : []), { s: `: ${of}` }] })}
                    >
                        {name}{trigger} {shown} <DamageTypeIcon type={b.damageType} language={language} persistent={persistent} /> - <DamageFormula text={source} language={language} persistentWords />
                        {/* A button has no checkbox line: what the player must check is written on it (the title does not open on touch) */}
                        {note ? <span className="persistent-strike-conditions" data-testid="strike-persistent-conditions"> ({note})</span> : null}
                    </button>
                );
            })}
        </div>
    );
};

export default PersistentStrikeButtons;
