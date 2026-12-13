import React from 'react';
import type { Character } from '../../../types';
import { useLanguage } from '../../../hooks/useLanguage';
import { useDiceRoller } from '../../../hooks/useDiceRoller';
import { overchargeWand, recordWandFlatCheck } from '../../../utils/itemGrantedSpellList';

interface Props {
    character: Character;
    castItemKey: string;
    wandName: string;
    /** the daily cast is spent */
    spent: boolean;
    overcharged: boolean;
    /** the DC 10 flat check of the overcharge is waiting to be recorded */
    checkPending: boolean;
    onCharacterUpdate: (character: Character) => void;
    /** casts the spell once more (the same call as the row's «Cast», without spending the daily use) */
    onExtraCast: (e: React.MouseEvent, character: Character) => void;
    /** this character cannot cast the wand's spell now (not on their list and no Trick Magic Item success): no new overcharge; a pending flat check can still be recorded */
    cannotCast?: boolean;
}

/**
 * Overcharge of a wand (GM Core, «Overcharging a Wand»): after the daily cast the wand can be cast once more; then a DC 10 flat check: on a success the wand is broken, on a failure it is
 * destroyed. The flat check is a roll of its own (button) and its result is recorded with the two buttons; overcharging again the same day destroys the wand and casts nothing (lotto H8).
 */
export const WandOverchargeButtons: React.FC<Props> = ({ character, castItemKey, wandName, spent, overcharged, checkPending, onCharacterUpdate, onExtraCast, cannotCast }) => {
    const { t } = useLanguage();
    const { rollDice } = useDiceRoller();
    if (!spent && !overcharged) return null;
    if (cannotCast && !checkPending) return null;
    return (
        <span className="wand-overcharge" data-testid="wand-overcharge">
            {/* Overcharge while no flat check is waiting: also a repaired wand that was already overcharged that day (it is destroyed, nothing is cast) */}
            {!checkPending ? (
                <button type="button" className="spell-cast-btn innate-spell" data-testid="wand-overcharge-button" title={t('wand.overchargeHint')}
                    onClick={e => {
                        e.stopPropagation();
                        const { character: next, cast } = overchargeWand(character, castItemKey);
                        onCharacterUpdate(next);
                        if (cast) onExtraCast(e, next);
                    }}>
                    {t('wand.overcharge')}
                </button>
            ) : (
                <>
                    <button type="button" className="weapon-action-btn damage-btn" data-testid="wand-flat-check"
                        onClick={e => { e.stopPropagation(); rollDice('1d20', `${wandName}: ${t('wand.flatCheck')}`); }}>
                        {t('wand.flatCheck')}
                    </button>
                    <button type="button" className="weapon-action-btn" data-testid="wand-broken"
                        onClick={e => { e.stopPropagation(); onCharacterUpdate(recordWandFlatCheck(character, castItemKey, 'success')); }}>
                        {t('wand.checkSuccessBroken')}
                    </button>
                    <button type="button" className="weapon-action-btn" data-testid="wand-destroyed"
                        onClick={e => { e.stopPropagation(); onCharacterUpdate(recordWandFlatCheck(character, castItemKey, 'failure')); }}>
                        {t('wand.checkFailureDestroyed')}
                    </button>
                </>
            )}
        </span>
    );
};
