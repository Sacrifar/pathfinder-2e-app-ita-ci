import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import { getFamiliarAbilities } from '../../../data/pets';
import type { Character } from '../../../types/character';
import { getFamiliarReservations } from '../../../utils/familiarAbilitySlots';

/** Dice quali scelte del giorno sono riservate da un talento del famiglio, nelle due finestre delle abilità */
export const FamiliarReservedHint: React.FC<{ character: Character }> = ({ character }) => {
    const { t, language } = useLanguage();
    const reservations = getFamiliarReservations(character);
    if (reservations.length === 0) return null;
    const name = (id: string) => {
        const ability = getFamiliarAbilities().find(a => a.id === id);
        return (language === 'it' ? ability?.nameIt : undefined) ?? ability?.name ?? id;
    };
    return (
        <>
            {reservations.map(r => (
                <p key={r.anyOf.join()} className="pets-form-hint">
                    {t('pets.familiar.reservedHint').replace('{count}', String(r.count)).replace('{names}', r.anyOf.map(name).join(', '))}
                </p>
            ))}
        </>
    );
};
