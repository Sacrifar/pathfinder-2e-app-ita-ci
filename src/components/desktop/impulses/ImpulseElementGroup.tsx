import React from 'react';
import { Icon } from '../../common/Icon';
import { DamageFormula } from '../../common/DamageFormula';
import { ActionIcon } from '../../../utils/actionIcons';
import { localizeTrait } from '../../../utils/traitLabel';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { Character } from '../../../types';
import {
    formatModifier,
    getElementColor,
    getElementIcon,
    isAttackImpulse,
    isDamageImpulse,
    isHealingImpulse,
    type ImpulseFeatEntry,
    type ImpulseSecondaryRoll,
} from '../../../utils/impulsePanelState';
import { ImpulseEffectButton, SecondaryRollButtons } from './ImpulseActionButtons';

interface ImpulseElementGroupProps {
    character: Character;
    element: string;
    impulses: ImpulseFeatEntry[];
    /** Bonus d'attacco d'impulso (lo stesso delle card dell'Esplosione) */
    attackBonus: number;
    /** Formula del danno iniziale di un impulso (con Consume Power sul metallo) */
    getDamageFormula: (impulse: ImpulseFeatEntry) => string;
    onSelect: (impulse: ImpulseFeatEntry) => void;
    onRoll: (impulse: ImpulseFeatEntry) => void;
    onRollSecondary: (impulse: ImpulseFeatEntry, secondary: ImpulseSecondaryRoll) => void;
    onCharacterUpdate: (character: Character) => void;
}

/** Gruppo degli impulsi appresi di un elemento: intestazione con conteggio e una card per impulso */
export const ImpulseElementGroup: React.FC<ImpulseElementGroupProps> = ({
    character, element, impulses, attackBonus, getDamageFormula, onSelect, onRoll, onRollSecondary, onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const traitText = (slug: string): string => localizeTrait(slug, language, t);
    const elementText = (slug: string): string => localizeTrait(slug, language, t, true);

    return (
        <div className="element-group">
            <div
                className="element-header"
                style={{ borderBottom: `2px solid ${getElementColor(element)}` }}
            >
                <span className="element-icon" aria-hidden="true"><Icon name={getElementIcon(element)} /></span>
                <span className="element-name">
                    {elementText(element)}
                </span>
                <span className="element-count">{impulses.length}</span>
            </div>
            <div className="impulse-grid">
                {impulses.map((impulse) => {
                    const isAttack = isAttackImpulse(impulse);
                    const hasDamage = isDamageImpulse(impulse);

                    return (
                        <div
                            key={impulse.feat.featId}
                            className={`impulse-card ${isAttack || hasDamage ? 'blast-card' : 'clickable'}`}
                            style={{
                                borderLeft: `4px solid ${getElementColor(element)}`
                            }}
                            onClick={() => onSelect(impulse)}
                        >
                            <div className="impulse-header">
                                <span className="impulse-level">
                                    {impulse.data.level}
                                </span>
                                <span className="impulse-name">
                                    {ln(impulse.data)}
                                </span>

                            <div className="impulse-cost">
                                {impulse.data.altActionCosts && impulse.data.altActionCosts.length > 0 ? (
                                    // Has alternative action costs (e.g., reaction OR 2-action)
                                    <div className="multi-cost">
                                        {impulse.data.actionType === 'reaction' && (
                                            <span className="cost-option">
                                                <ActionIcon cost="reaction" />
                                            </span>
                                        )}
                                        {impulse.data.altActionCosts.map(cost => (
                                            <span key={cost} className="cost-option">
                                                <ActionIcon cost={String(cost) as '1' | '2' | '3'} />
                                            </span>
                                        ))}
                                    </div>
                                ) : impulse.data.actionType === 'passive' ? (
                                    <span className="passive-badge">{t('feat.passive')}</span>
                                ) : impulse.data.actionType === 'free' ? (
                                    <>
                                        <ActionIcon cost="free" />
                                    </>
                                ) : impulse.data.actionType === 'reaction' ? (
                                    <>
                                        <ActionIcon cost="reaction" />
                                    </>
                                ) : impulse.data.actionCost ? (
                                    <>
                                        <ActionIcon cost={String(impulse.data.actionCost) as '1' | '2' | '3'} />
                                    </>
                                ) : (
                                    <span className="passive-badge">{t('feat.passive')}</span>
                                )}
                            </div>
                            </div>

                            <div className="impulse-traits">
                                {impulse.data.traits.slice(0, 4).map(trait => (
                                    <span key={trait} className={`trait-badge trait-${trait.toLowerCase()}`}>
                                        {traitText(trait)}
                                    </span>
                                ))}
                                {impulse.data.traits.length > 4 && (
                                    <span className="trait-badge">
                                        +{impulse.data.traits.length - 4}
                                    </span>
                                )}
                            </div>

                            <ImpulseEffectButton character={character} impulse={impulse} onCharacterUpdate={onCharacterUpdate} />

                            {/* Single Dice Roll Button for Attack and Damage Impulses */}
                            {(isAttack || hasDamage) && (
                                <div className="blast-dice-buttons">
                                    <button
                                        className="blast-dice-btn attack"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRoll(impulse);
                                        }}
                                        title={`${isAttack ? t('weapons.attack') || 'Attack' : ''}${isAttack && hasDamage ? ' | ' : ''}${hasDamage ? (isHealingImpulse(impulse) ? t('impulse.healing') || 'Healing' : t('weapons.damage') || 'Damage') : ''}`}
                                    >
                                        <span style={{ marginRight: '4px' }}><Icon name="dice-d20" size={16} /></span>
                                        {isAttack || (hasDamage && getDamageFormula(impulse)) ? (
                                            <>
                                                {isAttack ? formatModifier(attackBonus) : ''}
                                                {isAttack && hasDamage && getDamageFormula(impulse) ? ' · ' : ''}
                                                {hasDamage ? <DamageFormula text={getDamageFormula(impulse)} language={language} /> : null}
                                            </>
                                        ) : t('dice.roll')}
                                    </button>
                                    <SecondaryRollButtons character={character} impulse={impulse} onRoll={onRollSecondary} />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
