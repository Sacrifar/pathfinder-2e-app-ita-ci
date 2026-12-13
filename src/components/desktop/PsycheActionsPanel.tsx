/**
 * Psyche action of the subconscious mind (psyche trait: only while the Psyche is unleashed).
 * Self effects are applied with a manual button; effects on allies are reminders (the app is not a VTT).
 */

import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    endPsycheAction, getCharacterPsycheAction, getRestoreTheMindHealing, isPsycheActionActive, applyPsycheAction,
} from '../../utils/psychicActions';
import { Icon } from '../common/Icon';

interface Props {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const PsycheActionsPanel: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const [error, setError] = useState<string | null>(null);
    const action = getCharacterPsycheAction(character);
    const it = language === 'it';

    if (!action) {
        return <p>{t('psychic.action.noMind')}</p>;
    }

    const active = isPsycheActionActive(character, action.id);

    const run = () => {
        const r = applyPsycheAction(character, action.id);
        if (r.error) { setError(t(`psychic.action.err.${r.error}`)); return; }
        setError(null);
        onCharacterUpdate(recalculateCharacter(r.character));
    };
    const end = () => {
        setError(null);
        onCharacterUpdate(recalculateCharacter(endPsycheAction(character, action.id)));
    };

    return (
        <div className="psyche-actions">
            <h4><Icon name="psychic" /> {t('psychic.action.title')}: {it ? action.nameIt : action.nameEn}</h4>
            <p>{it ? action.textIt : action.textEn}</p>
            {action.id === 'restore-the-mind' && (
                <p>{t('psychic.action.healing')}: <strong>{getRestoreTheMindHealing(character)}</strong></p>
            )}
            {!action.selfEffect && <p style={{ fontStyle: 'italic' }}>{t('psychic.action.reminder')}</p>}
            {error && <p role="alert" style={{ color: 'var(--color-error)' }}>{error}</p>}
            {action.selfEffect && (
                active
                    ? <button className="btn-secondary" onClick={end}>{t('psychic.action.end')}</button>
                    : <button className="btn-primary" onClick={run}>{t('psychic.action.use')}</button>
            )}
        </div>
    );
};
