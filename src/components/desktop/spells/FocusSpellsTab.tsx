import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import type { Character } from '../../../types';
import { getFocusStatsGroups } from '../../../utils/spellPanelStats';
import { Icon } from '../../common/Icon';
import { abilityAbbrev, formatModifier } from './spellFormat';

interface FocusSpellsTabProps {
    character: Character;
    focusSpells: LoadedSpell[];
    focusCantrips: LoadedSpell[];
    focusSpellsNonCantrip: LoadedSpell[];
    /** La riga di un incantesimo (stessa identita' di prima: la riga e' memoizzata sui gestori stabili del pannello) */
    renderSpellRow: (spell: LoadedSpell) => React.ReactNode;
}

const SpellRowsHeader: React.FC<{ headerKey: string }> = ({ headerKey }) => {
    const { t } = useLanguage();
    return (
        <div key={headerKey} className="spell-row-header">
            <span className="spell-row-name">{t('spell.name') || 'Spell'}</span>
            <span className="spell-row-actions">{t('spell.actions') || 'Actions'}</span>
            <span className="spell-row-duration">{t('spell.duration') || 'Duration'}</span>
            <span className="spell-row-range">{t('spell.range') || 'Range'}</span>
            <span className="spell-row-damage">{t('spell.damage') || 'Damage'}</span>
            <span className="spell-row-area">{t('spell.area') || 'Area'}</span>
            <span></span>
        </div>
    );
};

/** Tab Incantesimi di focalizzazione (lotto C5, estratta senza cambiare il markup) */
export const FocusSpellsTab: React.FC<FocusSpellsTabProps> = ({ character, focusSpells, focusCantrips, focusSpellsNonCantrip, renderSpellRow }) => {
    const { t } = useLanguage();
    const focusPool = character.spellcasting?.focusPool;
    return (
        <div className="spells-tab-content">
            {/* SR17: one strip per source of the focus spells (each with its own tradition, attribute and rank), the same numbers as the rows and the dice window */}
            {getFocusStatsGroups(character, focusSpells.map(s => s.id)).map(group => (
                <div key={`focus-stats-${group.key}`} className="stat-breakdown innate-stats-strip focus-stats-strip">
                    <span>{t('stats.focusSpells') || 'Focus Spells'}{group.tradition ? ` (${t('traditions.' + group.tradition) || group.tradition})` : ''}</span>
                    <span className="separator">|</span>
                    <span>{abilityAbbrev(group.stats.keyAbility, t)} {formatModifier(group.stats.keyMod)}</span>
                    <span className="separator">|</span>
                    <span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(group.stats.spellAttack)}</span>
                    <span className="separator">|</span>
                    <span>{t('stats.spellDC') || 'Spell DC'} {group.stats.spellDC}</span>
                    <span className="separator">|</span>
                    <span>{t(`proficiency.${group.stats.proficiency}`)}</span>
                </div>
            ))}
            {/* Focus Points Display */}
            {focusPool && (
                <div className="focus-points-header">
                    <span className="focus-label">{t('stats.focusPoints') || 'Focus Points'}</span>
                    <div className="focus-point-icons">
                        {Array.from({ length: focusPool.max }, (_, i) => (
                            <span
                                key={i}
                                className={`focus-icon ${i < focusPool.current ? 'available' : 'used'}`}
                            >
                                <Icon name="focus-pool" />
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Focus Cantrips */}
            {focusCantrips.length > 0 && (
                <div className="spell-level-group">
                    <div className="spell-level-header">
                        <h5>{t('stats.focusCantrips') || 'Focus Cantrips'}</h5>
                    </div>
                    <div className="spell-rows">
                        <SpellRowsHeader headerKey="focus-cantrips-header" />
                        {focusCantrips.map(spell => (
                            <React.Fragment key={spell.id}>
                                {renderSpellRow(spell)}
                            </React.Fragment>
                        ))}
                    </div>
                </div>
            )}

            {/* Focus Spells */}
            {focusSpellsNonCantrip.length > 0 && (
                <div className="spell-level-group">
                    <div className="spell-level-header">
                        <h5>{t('stats.focusSpells') || 'Focus Spells'}</h5>
                    </div>
                    <div className="spell-rows">
                        <SpellRowsHeader headerKey="focus-spells-header" />
                        {focusSpellsNonCantrip.map(spell => (
                            <React.Fragment key={spell.id}>
                                {renderSpellRow(spell)}
                            </React.Fragment>
                        ))}
                    </div>
                </div>
            )}

            {focusSpells.length === 0 && (
                <div className="empty-focus-state">
                    <p>{t('builder.noFocusSpells') || 'No focus spells yet.'}</p>
                </div>
            )}
        </div>
    );
};
