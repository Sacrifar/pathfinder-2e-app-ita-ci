import React, { useState } from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import { useDiceRoller } from '../../../hooks/useDiceRoller';
import type { TrickOutcome } from '../../../utils/trickMagicItem';

interface TrickButtonsProps {
    /** Nome dell'incantesimo, per il registro dei tiri */
    spellName: string;
    modifier: number;
    /** Il giocatore registra l'esito della prova (la CD la giudica lui sul tiro) */
    onRecord: (outcome: TrickOutcome) => void;
    /** Prefisso dei data-testid (`staff-trick`, `item-trick`) */
    testIdPrefix: string;
    hint: string;
}

/**
 * Trick Magic Item (Player Core): «Ingannare» tira 1d20 + modificatore e apre i tre esiti (successo, fallimento, fallimento critico) che il giocatore registra.
 * Lo stesso controllo per i bastoni (StaffSection) e per le righe delle bacchette e delle pergamene (InnateSpellsTab): lo stato è `EquippedItem.trick`.
 */
export const TrickButtons: React.FC<TrickButtonsProps> = ({ spellName, modifier, onRecord, testIdPrefix, hint }) => {
    const { t } = useLanguage();
    const { rollDice } = useDiceRoller();
    const [rolled, setRolled] = useState(false);
    const record = (e: React.MouseEvent, outcome: TrickOutcome) => { e.stopPropagation(); setRolled(false); onRecord(outcome); };
    if (!rolled) {
        return (
            <button type="button" className="spell-cast-btn" data-testid={`${testIdPrefix}-roll`} title={hint}
                onClick={e => { e.stopPropagation(); rollDice(`1d20${modifier >= 0 ? '+' : ''}${modifier}`, `${t('staff.trickLabel')}: ${spellName}`); setRolled(true); }}>
                {t('staff.trick')}
            </button>
        );
    }
    return (
        <>
            <button type="button" className="spell-cast-btn" data-testid={`${testIdPrefix}-success`} onClick={e => record(e, 'success')}>{t('staff.trickSuccess')}</button>
            <button type="button" className="spell-cast-btn" data-testid={`${testIdPrefix}-failure`} onClick={e => record(e, 'failure')}>{t('staff.trickFailure')}</button>
            <button type="button" className="spell-cast-btn" data-testid={`${testIdPrefix}-critfail`} onClick={e => record(e, 'criticalFailure')}>{t('staff.trickCritFailure')}</button>
        </>
    );
};
