import React, { useSyncExternalStore } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useRollAtomFormatter, localizeSourceName } from '../../hooks/useRollAtomFormatter';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import '../../styles/situational-effects.css';
import { optionalModifierValueText, optionalModifierRollSuffix } from '../../utils/optionalModifierLabel';
import { withoutPersistentRolls } from '../../utils/persistentStrikeRolls';
import { getArmedModifiers, markAutoArmed, meetsAttackNote, setArmedModifier, subscribeArmedModifiers } from '../../utils/optionalRollStore';

interface Props {
    mods: OptionalRollModifier[];
    /** Compact one-line variant (AC next to the header) */
    compact?: boolean;
    strike?: { scope?: string; degree?: number | null; notes?: readonly { source?: string }[] };
}

/** Ticks for the optional modifiers that apply to the roll in front of the player; the roll consumes them. */
export const OptionalModifierTicks: React.FC<Props> = ({ mods: allMods, compact, strike }) => {
    const { t, language } = useLanguage();
    const fmt = useRollAtomFormatter();
    const armed = useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    // The persistent damage of a Strike is a roll of its own (PersistentStrikeButtons), not a tick to arm
    const mods = withoutPersistentRolls(allMods).filter(m => !m.requiresAttackNote || (
        (strike?.degree == null || strike.degree < 2) && meetsAttackNote(m, strike?.scope, strike?.notes)
    ));
    if (mods.length === 0) return null;
    return (
        <div className={`optional-ticks${compact ? ' compact' : ''}`} onClick={e => e.stopPropagation()}>
            <span className="optional-ticks-title">{t('situational.rollTitle')}</span>
            {mods.map(m => {
                const isArmed = armed.some(a => a.id === m.id);
                const shownName = language === 'it' && m.sourceIt ? m.sourceIt : localizeSourceName(m.source, language);
                const conditions = fmt(m.conditions, m.source, m.conditionsJoin, shownName, m.selectors);
                return (
                    <React.Fragment key={m.id}>
                        <label className="optional-tick" title={conditions || undefined}>
                            {/* Changed by hand = decided: a roll does not arm it again by itself (before the store change, which redraws the titles) */}
                            <input type="checkbox" checked={isArmed} onChange={ev => { if (m.armOnAttack) markAutoArmed(m.id); setArmedModifier(m, ev.target.checked, strike?.scope); }} />
                            {optionalModifierValueText(m, t, language)} {shownName}{optionalModifierRollSuffix(m, mods, t)}{m.critical !== undefined ? ` [${t(m.critical ? 'situational.critOnly' : 'situational.nonCritOnly')}]` : ''}{conditions ? ` (${t('situational.onlyIf')}: ${conditions})` : ''}
                        </label>
                        {isArmed && m.reminderKey && <span className="optional-tick-reminder" role="note">{t(m.reminderKey)}</span>}
                        {isArmed && m.reminderText && <span className="optional-tick-reminder" role="note">{language === 'it' && m.reminderTextIt ? m.reminderTextIt : m.reminderText}</span>}
                    </React.Fragment>
                );
            })}
        </div>
    );
};

export default OptionalModifierTicks;
