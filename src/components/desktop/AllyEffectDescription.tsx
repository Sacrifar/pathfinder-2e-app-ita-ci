import React from 'react';
import { getEffectById } from '../../data/effectLibrary';
import { useLanguage } from '../../hooks/useLanguage';

/**
 * Testo completo di un'offerta a regole del catalogo agli alleati, richiudibile e chiuso di partenza (stile in
 * situational-effects.css). Solo quegli effetti hanno `descriptionIt`: per quelli di libreria non disegna nulla.
 */
export const AllyEffectDescription: React.FC<{ effectId: string }> = ({ effectId }) => {
    const { t, language } = useLanguage();
    const def = getEffectById(effectId);
    if (!def?.descriptionIt) return null;
    return (
        <details className="ally-description">
            <summary>{t('effects.descriptionToggle')}</summary>
            <p>{language === 'it' ? def.descriptionIt : def.description}</p>
        </details>
    );
};
