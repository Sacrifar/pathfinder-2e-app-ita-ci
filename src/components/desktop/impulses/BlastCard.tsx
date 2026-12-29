import React from 'react';
import { Icon } from '../../common/Icon';
import { DamageFormula, DamageTypeIcon } from '../../common/DamageFormula';
import { ActionIcon } from '../../../utils/actionIcons';
import { localizeTrait } from '../../../utils/traitLabel';
import { formatDistance } from '../../../utils/formatDistance';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { Character } from '../../../types';
import type { LoadedAction } from '../../../data/pf2e-loader';
import {
    getBlastSelectableDamageTypes,
    WEAPON_INFUSION_MELEE_TRAITS,
    WEAPON_INFUSION_RANGED_OPTIONS,
    WEAPON_INFUSION_RANGED_KEYS,
    type BlastFeatAccess,
    type BlastInfusionState,
    type BlastInfusionEffects,
} from '../../../utils/kineticistBlast';
import type { ElementalStances } from '../../../utils/impulseBlastDamage';
import { formatModifier, getElementColor, getElementIcon } from '../../../utils/impulsePanelState';
import { ElementStanceOptions } from './ElementStanceOptions';

export interface BlastCardProps {
    character: Character;
    element: string;
    isTwoActions: boolean;
    /** Azione «Elemental Blast» di gioco (nome e tratti della card) */
    blastAction: LoadedAction;
    isMelee: boolean;
    infusionState: BlastInfusionState;
    fx: BlastInfusionEffects;
    /** Tipo di danno mostrato nel select (quello imposto dall'infusione o scelto per l'elemento) */
    selectedDamageType: string;
    attackTotal: number;
    damageText: string;
    showSituational: boolean;
    blastAccess: BlastFeatAccess;
    hasVersatileBlasts: boolean;
    hasConsumePower: boolean;
    elementalStanceActive: Record<string, ElementalStances>;
    onToggleStance: (element: string, key: keyof ElementalStances) => void;
    onCharacterUpdate: (character: Character) => void;
    onOpenDetail: () => void;
    onToggleMelee: () => void;
    onUpdateInfusion: (patch: Partial<BlastInfusionState>) => void;
    onDamageTypeChange: (damageType: string) => void;
    onOpenDiceBox: () => void;
}

/** Card di un'Esplosione Elementale (un elemento, 1 o 2 azioni) con tipo di danno, mischia, Weapon Infusion, posture e tiro */
export const BlastCard: React.FC<BlastCardProps> = ({
    character, element, isTwoActions, blastAction, isMelee, infusionState, fx, selectedDamageType, attackTotal, damageText,
    showSituational, blastAccess, hasVersatileBlasts, hasConsumePower, elementalStanceActive, onToggleStance, onCharacterUpdate,
    onOpenDetail, onToggleMelee, onUpdateInfusion, onDamageTypeChange, onOpenDiceBox,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    // Trait / element names in the UI language (English keeps the raw slug, Italian uses the trait dictionary)
    const traitText = (slug: string): string => localizeTrait(slug, language, t);
    const elementText = (slug: string): string => localizeTrait(slug, language, t, true);

    return (
        <div
            className="impulse-card blast-card"
            style={{
                borderLeft: `4px solid ${getElementColor(element)}`
            }}
        >
            <div className="blast-card-header" onClick={onOpenDetail}>
                <div className="impulse-header">
                    <span className="impulse-element-icon" aria-hidden="true">
                        <Icon name={getElementIcon(element)} />
                    </span>
                    <span className="impulse-name">
                        {ln(blastAction)}
                    </span>
                <div className="impulse-cost">
                    <ActionIcon cost={isTwoActions ? '2' : '1'} />
                </div>
                </div>

                <div className="impulse-traits">
                    <span className="trait-badge">{traitText(element)}</span>
                    {blastAction.traits.slice(0, 3).map(trait => (
                        <span key={trait} className={`trait-badge trait-${trait.toLowerCase()}`}>
                            {traitText(trait)}
                        </span>
                    ))}
                    {fx.traits.filter(tr => tr !== 'reach').map(tr => (
                        <span key={`fx-${tr}`} className="trait-badge">
                            {tr === 'volley-30' ? `${elementText('volley')} 30` : elementText(tr)}
                        </span>
                    ))}
                    <span className="trait-badge">
                        {isMelee ? t('impulse.reach') : t('impulse.range')} {formatDistance(fx.rangeFeet, language)}
                    </span>
                    {fx.damageType && (
                        <span className="trait-badge"><DamageTypeIcon type={fx.damageType} language={language} label={t(`damage.${fx.damageType}`)} /></span>
                    )}
                </div>
            </div>

            {/* Blast Options: Melee and Agile checkboxes */}
            <div className="blast-options">
                {getBlastSelectableDamageTypes(element, hasVersatileBlasts, blastAccess.weaponInfusion).length > 1 && (
                    <label className="blast-option-checkbox">
                        <span>{t('impulse.damageType')}</span>
                        <select
                            aria-label={t('impulse.damageType')}
                            value={selectedDamageType}
                            onChange={e => onDamageTypeChange(e.target.value)}
                        >
                            {getBlastSelectableDamageTypes(element, hasVersatileBlasts, blastAccess.weaponInfusion).map(dt => (
                                <option key={dt} value={dt}>{t(`damage.${dt}`)}</option>
                            ))}
                        </select>
                    </label>
                )}
                <label className="blast-option-checkbox">
                    <input
                        type="checkbox"
                        checked={isMelee}
                        onChange={onToggleMelee}
                    />
                    <span>{t('weapons.melee')}</span>
                </label>
                {blastAccess.weaponInfusion && (
                    <>
                        {isMelee ? (
                            <label className="blast-option-checkbox">
                                <span>{t('impulse.infusionMelee')}</span>
                                <select
                                    aria-label={t('impulse.infusionMelee')}
                                    value={infusionState.meleeTrait}
                                    onChange={e => onUpdateInfusion({ meleeTrait: e.target.value as BlastInfusionState['meleeTrait'], situational: false, forcefulStep: 0 })}
                                >
                                    <option value="">{t('impulse.infusionNone')}</option>
                                    {WEAPON_INFUSION_MELEE_TRAITS.map(tr => (
                                        <option key={tr} value={tr}>{elementText(tr)}</option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <label className="blast-option-checkbox">
                                <span>{t('impulse.infusionRanged')}</span>
                                <select
                                    aria-label={t('impulse.infusionRanged')}
                                    value={infusionState.rangedOption}
                                    onChange={e => onUpdateInfusion({ rangedOption: e.target.value as BlastInfusionState['rangedOption'], situational: false })}
                                >
                                    <option value="">{t('impulse.infusionNone')}</option>
                                    {WEAPON_INFUSION_RANGED_KEYS.map(k => (
                                        <option key={k} value={k}>
                                            {`${formatDistance(WEAPON_INFUSION_RANGED_OPTIONS[k].range, language)} ·${elementText(k === 'volley-30' ? 'volley' : k)}${k === 'volley-30' ? ' 30' : ''}`}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}
                        {isMelee && infusionState.meleeTrait === 'forceful' && (
                            <label className="blast-option-checkbox">
                                <span>{t('impulse.forcefulStep')}</span>
                                <select
                                    aria-label={t('impulse.forcefulStep')}
                                    value={infusionState.forcefulStep}
                                    onChange={e => onUpdateInfusion({ forcefulStep: Number(e.target.value) as BlastInfusionState['forcefulStep'] })}
                                >
                                    <option value={0}>{t('impulse.forcefulFirst')}</option>
                                    <option value={1}>{t('impulse.forcefulSecond')}</option>
                                    <option value={2}>{t('impulse.forcefulThird')}</option>
                                </select>
                            </label>
                        )}
                        {showSituational && (
                            <label className="blast-option-checkbox">
                                <input
                                    type="checkbox"
                                    checked={infusionState.situational}
                                    onChange={() => onUpdateInfusion({ situational: !infusionState.situational })}
                                />
                                <span>
                                    {isMelee
                                        ? (infusionState.meleeTrait === 'backswing' ? t('impulse.situationalBackswing') : t('impulse.situationalSweep'))
                                        : t('impulse.situationalVolley')}
                                </span>
                            </label>
                        )}
                    </>
                )}
                {/* Elemental Stance Bonuses */}
                <ElementStanceOptions
                    character={character}
                    element={element}
                    blastAccess={blastAccess}
                    hasConsumePower={hasConsumePower}
                    showConsumePower
                    elementalStanceActive={elementalStanceActive}
                    onToggleStance={onToggleStance}
                    onCharacterUpdate={onCharacterUpdate}
                />
            </div>

            {/* Single Dice Roll Button for Blast */}
            <div className="blast-dice-buttons">
                <button
                    className="blast-dice-btn attack"
                    onClick={(e) => {
                        e.stopPropagation();
                        onOpenDiceBox();
                    }}
                    title={`${t('weapons.attack') || 'Attack'}: ${formatModifier(attackTotal)} | ${t('weapons.damage') || 'Damage'}: ${damageText}`}
                >
                    <span style={{ marginRight: '4px' }}><Icon name="dice-d20" size={16} /></span>
                    {`${formatModifier(attackTotal)} · `}<DamageFormula text={damageText} language={language} />{fx.damageType ? <> <DamageTypeIcon type={fx.damageType} language={language} label={t(`damage.${fx.damageType}`)} /></> : null}
                </button>
            </div>
        </div>
    );
};
