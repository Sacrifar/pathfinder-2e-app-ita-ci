import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { ritualFacts } from '../../../utils/rituals';

/** Prova primaria, prova secondaria e costo di un rito come riquadri del dettaglio del browser (FL-2); nulla per un incantesimo normale */
export const RitualFacts: React.FC<{ spell: LoadedSpell }> = ({ spell }) => {
    const { t, language } = useLanguage();
    return (
        <>
            {ritualFacts(spell, language, t).map(fact => (
                <div className="detail-stat-box full-width" key={fact.key} data-fact={fact.key}>
                    <span className="stat-label">{fact.label}</span>
                    <span className="stat-value">{fact.value}</span>
                </div>
            ))}
        </>
    );
};
