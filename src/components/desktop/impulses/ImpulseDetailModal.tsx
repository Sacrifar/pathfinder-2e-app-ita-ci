import React from 'react';
import { Icon } from '../../common/Icon';
import { DamageFormula } from '../../common/DamageFormula';
import { DegreeOfSuccessText } from '../../common/DegreeOfSuccessText';
import { ActionIcon } from '../../../utils/actionIcons';
import { localizeTrait } from '../../../utils/traitLabel';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../../hooks/useLanguage';
import { cleanDescriptionForDisplay } from '../../../data/pf2e-loader';
import type { Character } from '../../../types';
import type { BlastFeatAccess } from '../../../utils/kineticistBlast';
import type { ElementalStances } from '../../../utils/impulseBlastDamage';
import {
    formatModifier,
    getElementColor,
    getElementIcon,
    isAttackImpulse,
    isDamageImpulse,
    isHealingImpulse,
    type ElementalBlastEntry,
    type ImpulseFeatEntry,
    type ImpulseSecondaryRoll,
} from '../../../utils/impulsePanelState';
import { ElementStanceOptions } from './ElementStanceOptions';
import { ImpulseEffectButton, SecondaryRollButtons } from './ImpulseActionButtons';

interface ImpulseDetailModalProps {
    character: Character;
    selectedImpulse: ImpulseFeatEntry | null;
    selectedBlast: ElementalBlastEntry | null;
    onClose: () => void;
    blastAccess: BlastFeatAccess;
    hasConsumePower: boolean;
    elementalStanceActive: Record<string, ElementalStances>;
    onToggleStance: (element: string, key: keyof ElementalStances) => void;
    onCharacterUpdate: (character: Character) => void;
    /** Bonus d'attacco d'impulso */
    attackBonus: number;
    getDamageFormula: (impulse: ImpulseFeatEntry) => string;
    onRoll: (impulse: ImpulseFeatEntry) => void;
    onRollSecondary: (impulse: ImpulseFeatEntry, secondary: ImpulseSecondaryRoll) => void;
}

/** Dettaglio di un'azione base/Esplosione o di un impulso (modale con costo, tratti, tiri e descrizione) */
export const ImpulseDetailModal: React.FC<ImpulseDetailModalProps> = ({
    character, selectedImpulse, selectedBlast, onClose, blastAccess, hasConsumePower, elementalStanceActive, onToggleStance,
    onCharacterUpdate, attackBonus, getDamageFormula, onRoll, onRollSecondary,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const localizedRaw = useLocalizedRawDescription();
    const traitText = (slug: string): string => localizeTrait(slug, language, t);

    // Get action cost label
    const getActionCostLabel = (cost: string): string => {
        switch (cost) {
            case '1': return t('impulse.cost.one');
            case '2': return t('impulse.cost.two');
            case '3': return t('impulse.cost.three');
            case 'free': return t('impulse.cost.free');
            case 'reaction': return t('actions.reaction');
            default: return cost;
        }
    };

    if (!(selectedImpulse || selectedBlast)) return null;
    const shownName = selectedImpulse ? ln(selectedImpulse.data) : ln(selectedBlast!.action);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="detail-modal modal-content impulse-modal" role="dialog" aria-modal="true" aria-label={shownName} onClick={(e) => e.stopPropagation()}>
                <button
                    className="modal-close"
                    aria-label={t('ui.close')}
                    onClick={onClose}
                >
                    <Icon name="close" />
                </button>

                {selectedBlast && (
                    <>
                        <h2 className="modal-title">
                            <span className="impulse-element-icon" aria-hidden="true">
                                <Icon name={getElementIcon(selectedBlast.element)} />
                            </span>
                            {ln(selectedBlast.action)}
                        </h2>

                        <div className="modal-meta">
                            <span className="modal-element-badge" style={{
                                background: getElementColor(selectedBlast.element)
                            }}>
                                {localizeTrait(selectedBlast.element, language, t, true)}
                            </span>
                            <div className="modal-cost">
                                <ActionIcon cost={selectedBlast.action.cost} />
                                <span>{getActionCostLabel(selectedBlast.action.cost)}</span>
                            </div>
                        </div>

                        <div className="modal-traits">
                            {selectedBlast.action.traits.map(trait => (
                                <span key={trait} className={`trait-badge trait-${trait.toLowerCase()}`}>
                                    {traitText(trait)}
                                </span>
                            ))}
                        </div>

                        <div className="modal-description">
                            <DegreeOfSuccessText text={cleanDescriptionForDisplay(localizedRaw(selectedBlast.action), language, character.level)} />
                        </div>

                        {/* Blast Options in Modal */}
                        <div className="blast-options" style={{ marginTop: '12px' }}>
                            <ElementStanceOptions
                                character={character}
                                element={selectedBlast.element}
                                blastAccess={blastAccess}
                                hasConsumePower={hasConsumePower}
                                showConsumePower={false}
                                elementalStanceActive={elementalStanceActive}
                                onToggleStance={onToggleStance}
                                onCharacterUpdate={onCharacterUpdate}
                            />
                        </div>
                    </>
                )}

                {selectedImpulse && (
                    <>
                        <h2 className="modal-title">
                            {ln(selectedImpulse.data)}
                        </h2>

                        <div className="modal-meta">
                            <span className="modal-level-badge">
                                {t('feat.level') || 'Level'} {selectedImpulse.data.level}
                            </span>
                            {selectedImpulse.elements.length > 0 && (
                                <span className="modal-element-badge" style={{
                                    background: getElementColor(selectedImpulse.elements[0])
                                }}>
                                    {traitText(selectedImpulse.elements[0])}
                                </span>
                            )}
                            <div className="modal-cost">
                                {selectedImpulse.data.altActionCosts && selectedImpulse.data.altActionCosts.length > 0 ? (
                                    // Has alternative action costs (e.g., reaction OR 2-action)
                                    <div className="multi-cost">
                                        {selectedImpulse.data.actionType === 'reaction' && (
                                            <span className="cost-option">
                                                <ActionIcon cost="reaction" />
                                                <span>{t('actions.reaction') || 'Reaction'}</span>
                                            </span>
                                        )}
                                        {selectedImpulse.data.altActionCosts.map(cost => (
                                            <span key={cost} className="cost-option">
                                                <ActionIcon cost={String(cost) as '1' | '2' | '3'} />
                                                <span>{getActionCostLabel(String(cost))}</span>
                                            </span>
                                        ))}
                                    </div>
                                ) : selectedImpulse.data.actionType === 'passive' ? (
                                    <span>{t('feat.passive') || 'Passive'}</span>
                                ) : selectedImpulse.data.actionType === 'free' ? (
                                    <>
                                        <ActionIcon cost="free" />
                                        <span>{t('actions.free') || 'Free'}</span>
                                    </>
                                ) : selectedImpulse.data.actionType === 'reaction' ? (
                                    <>
                                        <ActionIcon cost="reaction" />
                                        <span>{t('actions.reaction') || 'Reaction'}</span>
                                    </>
                                ) : selectedImpulse.data.actionCost ? (
                                    <>
                                        <ActionIcon cost={String(selectedImpulse.data.actionCost) as '1' | '2' | '3'} />
                                        <span>{getActionCostLabel(String(selectedImpulse.data.actionCost))}</span>
                                    </>
                                ) : (
                                    <span>{t('feat.passive') || 'Passive'}</span>
                                )}
                            </div>
                        </div>

                        <div className="modal-traits">
                            {selectedImpulse.data.traits.map(trait => (
                                <span key={trait} className={`trait-badge trait-${trait.toLowerCase()}`}>
                                    {traitText(trait)}
                                </span>
                            ))}
                        </div>

                        <ImpulseEffectButton character={character} impulse={selectedImpulse} onCharacterUpdate={onCharacterUpdate} />

                        {(isAttackImpulse(selectedImpulse) || isDamageImpulse(selectedImpulse)) && (
                            <div className="impulse-roll-stats">
                                {isAttackImpulse(selectedImpulse) && (
                                    <div className="impulse-roll-stat">
                                        <span className="impulse-roll-label">{t('weapons.attack') || 'Tiro per colpire'}</span>
                                        <span className="impulse-roll-value">{formatModifier(attackBonus)}</span>
                                    </div>
                                )}
                                {isDamageImpulse(selectedImpulse) && (
                                    <div className="impulse-roll-stat">
                                        <span className="impulse-roll-label">{isHealingImpulse(selectedImpulse) ? t('impulse.healing') || 'Guarigione' : t('weapons.damage') || 'Danno'}</span>
                                        <span className="impulse-roll-value">{getDamageFormula(selectedImpulse) ? <DamageFormula text={getDamageFormula(selectedImpulse)} language={language} /> : '—'}</span>
                                    </div>
                                )}
                                <button
                                    className="blast-dice-btn attack"
                                    onClick={() => onRoll(selectedImpulse)}
                                >
                                    <span style={{ marginRight: '4px' }}><Icon name="dice-d20" size={16} /></span>
                                    {t('dice.roll')}
                                </button>
                                <SecondaryRollButtons character={character} impulse={selectedImpulse} onRoll={onRollSecondary} />
                            </div>
                        )}

                        <div className="modal-description">
                            <DegreeOfSuccessText text={cleanDescriptionForDisplay(localizedRaw(selectedImpulse.data), language, character.level, selectedImpulse.data.level)} />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
