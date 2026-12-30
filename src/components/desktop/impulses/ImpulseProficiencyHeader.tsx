import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character } from '../../../types';
import { getImpulseAttackBreakdown } from '../../../utils/impulseRollModifiers';
import { formatModifier, getImpulseProficiencyRankForLevel } from '../../../utils/impulsePanelState';

/** Intestazione del pannello: competenza d'attacco d'impulso (badge T/E/M/L) con la scomposizione del bonus */
export const ImpulseProficiencyHeader: React.FC<{ character: Character }> = ({ character }) => {
    const { t } = useLanguage();
    const profRank = getImpulseProficiencyRankForLevel(character.level || 1);

    // Addendi del bonus d'attacco (Cos + competenza + livello + bonus di buff/condizioni): la loro somma è il valore
    // delle card (`getBlastAttackBonus`), stessa funzione
    const breakdown = getImpulseAttackBreakdown(character, profRank);

    // Calculate proficiency level for TEML badges (1=T, 2=E, 3=M, 4=L)
    // (il grado vale 2/4/6/8: Addestrato = 1 badge, Esperto = 2, …)
    const profLevel = profRank / 2;

    return (
        <div className="impulse-proficiencies-header">
            <div className="impulse-prof-display">
                <span className="impulse-prof-label">{t('impulse.attack')}</span>
                <div className="proficiency-badges">
                    {(['trained', 'expert', 'master', 'legendary'] as const).map((prof, idx) => (
                        <span
                            key={prof}
                            className={`prof-badge ${idx + 1 <= profLevel ? 'active' : ''}`}
                        >
                            {t('prof.short.' + prof)}
                        </span>
                    ))}
                </div>
                {/* Cos + Prof + Liv + Altri (buff e condizioni sull'attacco) = il bonus d'attacco delle card (getBlastAttackBonus) */}
                <div className="stat-breakdown">
                    <span>{t('abilityAbbr.con')} {formatModifier(breakdown.con)}</span>
                    <span className="separator">|</span>
                    <span>{t('ui.profShort')} {formatModifier(breakdown.prof)}</span>
                    <span className="separator">|</span>
                    <span>{t('ui.levelShort')} {formatModifier(breakdown.level)}</span>
                    <span className="separator">|</span>
                    <span>{t('mobileSheet.otherShort')} {formatModifier(breakdown.item)}</span>
                </div>
            </div>
        </div>
    );
};
