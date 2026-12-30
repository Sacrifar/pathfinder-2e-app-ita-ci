import React from 'react';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { localizeCastTime } from '../../../utils/spellText';
import { ritualFacts } from '../../../utils/rituals';
import { Icon } from '../../common/Icon';

interface RitualsTabProps {
    rituals: LoadedSpell[];
    renderDamage?: (spell: LoadedSpell) => React.ReactNode;
    /** Apre il browser per imparare un rituale */
    onAddRitual: () => void;
    /** Toglie un rituale dai conosciuti: sul telefono questa è l'unica schermata dei rituali */
    onRemoveRitual: (id: string) => void;
}

/** Tab Rituali del pannello Incantesimi (lotto C5): rango e tempo di lancio nella riga, prove e costo a tutta larghezza sotto (FL-2) */
export const RitualsTab: React.FC<RitualsTabProps> = ({ rituals, renderDamage, onAddRitual, onRemoveRitual }) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    return (
        <div className="spells-tab-content">
            <div className="rituals-header">
                <button className="spell-action-btn" onClick={onAddRitual}>
                    + {t('actions.addRitual') || 'Add Ritual'}
                </button>
            </div>

            {rituals.length > 0 ? (
                <div className="spell-level-group">
                    <div className="spell-rows">
                        <div key="rituals-header" className="spell-row-header">
                            <span className="spell-row-name">{t('spell.name') || 'Ritual'}</span>
                            <span className="spell-row-actions">{t('spell.rank') || 'Rank'}</span>
                            <span className="spell-row-duration">{t('spell.castTime') || 'Cast Time'}</span>
                            <span></span>
                        </div>
                        {rituals.map(spell => {
                            const facts = ritualFacts(spell, language, t);
                            return (
                                <div key={spell.id} className="spell-row">
                                    <span className="spell-row-name" title={getName(spell)}>{getName(spell)}</span>
                                    <span className="spell-row-actions">{spell.rank}</span>
                                    <span className="spell-row-duration" data-label={t('spell.castTime')}>{localizeCastTime(spell.castTime, language)}</span>
                                    <button
                                        className="spell-remove-btn"
                                        onClick={() => onRemoveRitual(spell.id)}
                                        title={t('actions.removeRitual') || 'Remove Ritual'}
                                        aria-label={t('actions.removeRitual') || 'Remove Ritual'}
                                    ><Icon name="close" /></button>
                                    {facts.length > 0 && (
                                        <div className="ritual-facts">
                                            {renderDamage?.(spell)}
                                            {facts.map(fact => (
                                                <span className="ritual-fact" data-fact={fact.key} key={fact.key}>
                                                    <span className="ritual-fact-label">{fact.label}:</span> {fact.value}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="empty-rituals-state">
                    <p>{t('builder.noRituals') || 'No rituals learned yet.'}</p>
                </div>
            )}
        </div>
    );
};
