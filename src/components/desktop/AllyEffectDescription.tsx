import React from 'react';
import { ALLY_RULES_EFFECT_PREFIX } from '../../data/allyBuffCatalog';
import { getEffectById } from '../../data/effectLibrary';
import { useLanguage } from '../../hooks/useLanguage';

/**
 * Testo completo di un'offerta a regole del catalogo agli alleati, richiudibile e chiuso di partenza (stile in
 * situational-effects.css). Per gli effetti di libreria non disegna nulla (il loro testo sta nel selettore degli effetti).
 */
export const AllyEffectDescription: React.FC<{ effectId: string }> = ({ effectId }) => {
    const { t, language } = useLanguage();
    const def = effectId.startsWith(ALLY_RULES_EFFECT_PREFIX) ? getEffectById(effectId) : undefined;
    const text = language === 'it' ? def?.descriptionIt : def?.description;
    if (!text) return null;
    return (
        <details className="ally-description">
            <summary>{t('effects.descriptionToggle')}</summary>
            <p>{text}</p>
        </details>
    );
};
