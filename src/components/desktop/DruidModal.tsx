/**
 * Druid Class Management Modal
 * Provides UI for managing Druid order, wild shape, animal companion, and Druid-specific features
 */

import React, { useState, useMemo } from 'react';
import { getClassIdByName } from '../../data/classMetadata';
import { useLanguage, useLocalizedFeatName, useLocalizedName } from '../../hooks/useLanguage';
import '../../styles/druid-modal.css';
import { DetailModal } from './DetailModal';
import { getFeatById } from '../../data';
import { skills } from '../../data/skills';
import { Character } from '../../types/character';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { getActiveFeats } from '../../utils/featSlotUsage';
import { hasFireLung } from '../../utils/druidSimpleFeats';
import { getDruidFeatReminders, hasDruidPrimalAegis, getPrimalAegisValue, isPrimalAegisActive, togglePrimalAegis } from '../../utils/druidGaps';
import {
    getDruidOrder,
    hasDruidOrderAny,
    isAnimalOrder,
    isLeafOrder,
    isStormOrder,
    isUntamedOrder,
} from '../../utils/druidOrderSystem';
import {
    getAvailableWildShapeForms,
    getActiveWildShapeForm,
    isWildShaped,
    hasUntamedForm,
    hasInsectShape,
    hasElementalShape,
    hasDragonShape,
    hasPlantShape,
    hasMonstrosityShape,
    hasFormControl,
    hasPerfectFormControl,
    calculateWildShapeDuration,
    formatWildShapeDuration,
} from '../../utils/druidWildShape';
import {
    canTakeUntamedForm,
    defaultBattleFormChoices,
    endBattleFormAndWildShape,
    getUntamedFormVariants,
    takeUntamedForm,
} from '../../utils/druidWildShapeBattleForm';
import { getBattleFormNameIt } from '../../data/battleForms';
import { getBattleFormChoiceOptionLabel, getBattleFormChoiceTitleKey } from '../../utils/battleFormTab';
import {
    getDruidCompanion,
    hasDruidCompanion,
    hasDruidAnimalCompanionFeat,
} from '../../utils/druidAnimalCompanion';
import {
    getDruidFeatCount,
    getAnimalOrderFeats,
    getLeafOrderFeats,
    getStormOrderFeats,
    getUntamedOrderFeats,
} from '../../utils/druidSimpleFeats';
import { Icon } from '../common/Icon';

interface DruidModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Takes the sheet to the Form tab (the host wires it; the button is hidden without it) */
    onOpenFormTab?: () => void;
}

type ModalTab = 'overview' | 'order' | 'wild-shape' | 'companion' | 'feats';

export const DruidModal: React.FC<DruidModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
    onOpenFormTab,
}) => {
    const { t, language } = useLanguage();
    const fn = useLocalizedFeatName();
    const ln = useLocalizedName();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const [formControl, setFormControl] = useState(false);
    const [dragonResistance, setDragonResistance] = useState<'bludgeoning' | 'poison'>('bludgeoning');
    // Variant (battle form of the family) and ChoiceSet picks the Druid takes the shape in, by Wild Shape form id / battle form id
    const [variantPick, setVariantPick] = useState<Record<string, string>>({});
    const [choicePick, setChoicePick] = useState<Record<string, Record<string, string>>>({});

    const formatFeatName = (featId: string): string => {
        const feat = getFeatById(featId);
        return feat ? fn(feat.name) : fn(featId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '));
    };
    const skillLabel = (id: string) => {
        const skill = skills.find(skill => skill.id === id);
        return skill ? ln(skill) : id;
    };

    // Get Druid info
    const druidInfo = useMemo(() => {
        const isDruid = !!character.classId && character.classId === getClassIdByName('Druid');
        const order = getDruidOrder(character);
        const orderName = order ? (language === 'it' ? order.nameIt : order.name) : '';
        const hasOrder = hasDruidOrderAny(character);
        const isUntamed = isUntamedOrder(character);

        return {
            isDruid,
            level: character.level,
            orderName,
            hasOrder,
            isUntamed,
            totalFeats: getDruidFeatCount(character),
        };
    }, [character, language]);

    // Get order info
    const orderInfo = useMemo(() => {
        const order = getDruidOrder(character);
        if (!order) return null;

        const orderFeats = getActiveFeats(character).filter(f => {
            if (isAnimalOrder(character)) return getAnimalOrderFeats(character).includes(f.featId);
            if (isLeafOrder(character)) return getLeafOrderFeats(character).includes(f.featId);
            if (isStormOrder(character)) return getStormOrderFeats(character).includes(f.featId);
            if (isUntamedOrder(character)) return getUntamedOrderFeats(character).includes(f.featId);
            return false;
        });

        return {
            order,
            orderFeats,
            anathema: order.anathema,
            anathemaIt: order.anathemaIt,
            benefits: order.benefits,
            benefitsIt: order.benefitsIt,
            orderSkill: order.orderSkill,
        };
    }, [character]);

    // Get wild shape info
    const wildShapeInfo = useMemo(() => {
        const hasUntamedFormFeat = hasUntamedForm(character);
        const availableForms = getAvailableWildShapeForms(character, formControl);
        const activeForm = getActiveWildShapeForm(character);
        const isWildShapedActive = isWildShaped(character);

        return {
            hasUntamedFormFeat,
            formCount: availableForms.length,
            availableForms: availableForms,
            activeForm,
            isWildShapedActive,
            hasInsectShape: hasInsectShape(character),
            hasElementalShape: hasElementalShape(character),
            hasDragonShape: hasDragonShape(character),
            hasPlantShape: hasPlantShape(character),
            hasMonstrosityShape: hasMonstrosityShape(character),
        };
    }, [character, formControl]);

    // Get companion info
    const companionInfo = useMemo(() => {
        const companion = getDruidCompanion(character);
        const hasCompanion = hasDruidCompanion(character);
        const hasCompanionFeat = hasDruidAnimalCompanionFeat(character);

        return {
            companion,
            hasCompanion,
            hasCompanionFeat,
        };
    }, [character]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Druido' : 'Druid Management'}
            subtitle={activeTab === 'overview'
                ? (language === 'it' ? 'Panoramica' : 'Overview')
                : activeTab === 'order'
                    ? language === 'it' ? 'Ordine' : 'Order'
                    : activeTab === 'wild-shape'
                        ? language === 'it' ? 'Forma Selvaggia' : 'Wild Shape'
                        : activeTab === 'companion'
                            ? language === 'it' ? 'Compagno Animale' : 'Animal Companion'
                            : language === 'it' ? 'Talenti' : 'Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="druid-modal-content">
                {/* Tab Navigation */}
                <div className="druid-tabs">
                    <button
                        className={`druid-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`druid-tab ${activeTab === 'order' ? 'active' : ''}`}
                        onClick={() => setActiveTab('order')}
                    >
                        <Icon name="druid-order" /> {language === 'it' ? 'Ordine' : 'Order'}
                        {druidInfo.orderName && (
                            <span className="badge">({druidInfo.orderName})</span>
                        )}
                    </button>
                    <button
                        className={`druid-tab ${activeTab === 'wild-shape' ? 'active' : ''}`}
                        onClick={() => setActiveTab('wild-shape')}
                        disabled={!wildShapeInfo.hasUntamedFormFeat}
                    >
                        <Icon name="wild-shape" /> {language === 'it' ? 'Forma' : 'Wild Shape'}
                        {wildShapeInfo.formCount > 0 && (
                            <span className="badge">({wildShapeInfo.formCount})</span>
                        )}
                    </button>
                    <button
                        className={`druid-tab ${activeTab === 'companion' ? 'active' : ''}`}
                        onClick={() => setActiveTab('companion')}
                        disabled={!companionInfo.hasCompanion && !companionInfo.hasCompanionFeat}
                    >
                        <Icon name="animal-companion" /> {language === 'it' ? 'Compagno' : 'Companion'}
                        {companionInfo.companion && (
                            <span className="badge">({language === 'it' ? companionInfo.companion.template.nameIt : companionInfo.companion.template.name})</span>
                        )}
                    </button>
                    <button
                        className={`druid-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({druidInfo.totalFeats})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* Class Info */}
                        <div className="class-info">
                            <h3 className="section-title">
                                <Icon name="leaf" /> {language === 'it' ? 'Druido' : 'Druid'} - {t('ui.levelAbbr')} {druidInfo.level}
                            </h3>
                            <p className="class-description">
                                {t('druid.classDescription')}
                            </p>

                            {/* Order Display */}
                            {orderInfo && (
                                <div className="order-display">
                                    <h4 className="subsection-title">
                                        {language === 'it' ? 'Ordine' : 'Order'}: {ln(orderInfo.order)}
                                    </h4>
                                    <p className="order-description">
                                        {language === 'it' ? orderInfo.order.descriptionIt : orderInfo.order.description}
                                    </p>
                                    <div className="order-benefits">
                                        <h5>{language === 'it' ? 'Benefici' : 'Benefits'}:</h5>
                                        <ul>
                                            {(language === 'it' ? orderInfo.benefitsIt : orderInfo.benefits).map((benefit, i) => (
                                                <li key={i}>{benefit}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="order-anathema">
                                        <h5>{language === 'it' ? 'Anatema' : 'Anathema'}:</h5>
                                        <ul>
                                            {(language === 'it' ? orderInfo.anathemaIt : orderInfo.anathema).map(anathema => (
                                                    <li key={anathema} className="anathema-item">{anathema}</li>
                                                ))}
                                        </ul>
                                    </div>
                                </div>
                            )}

                            {/* Order Feats */}
                            {orderInfo && orderInfo.orderFeats.length > 0 && (
                                <div className="order-feats">
                                    <h5>{language === 'it' ? 'Talenti dell\'Ordine' : 'Order Feats'}:</h5>
                                    <div className="feat-list">
                                        {orderInfo.orderFeats.map(feat => (
                                            <div key={feat.featId} className="feat-badge">
                                                {formatFeatName(feat.featId)}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Order Tab */}
                {activeTab === 'order' && orderInfo && (
                    <div className="order-tab">
                        <div className="order-details">
                            <h4 className="subsection-title">{ln(orderInfo.order)}</h4>
                            <p className="order-description-full">
                                {language === 'it' ? orderInfo.order.descriptionIt : orderInfo.order.description}
                            </p>

                            {/* Order Spell */}
                            <div className="order-spell">
                                <h5>{language === 'it' ? 'Incantesimo dell\'Ordine' : 'Order Spell'}:</h5>
                                <p className="order-spell-name">
                                    {language === 'it' ? orderInfo.order.orderSpell.spellNameIt : orderInfo.order.orderSpell.spellName} ({orderInfo.order.orderSpell.level})
                                </p>
                            </div>

                            {/* Order Skill */}
                            <div className="order-skill">
                                <h5>{language === 'it' ? 'Abilità dell\'Ordine' : 'Order Skill'}:</h5>
                                <p className="order-skill-name">{skillLabel(orderInfo.orderSkill)}</p>
                            </div>

                            {/* Benefits */}
                            <div className="order-benefits">
                                <h5>{language === 'it' ? 'Benefici' : 'Benefits'}:</h5>
                                <ul>
                                    {(language === 'it' ? orderInfo.benefitsIt : orderInfo.benefits).map((benefit, i) => (
                                            <li key={i}>{benefit}</li>
                                        ))}
                                </ul>
                            </div>

                            {/* Anathema */}
                            <div className="order-anathema">
                                <h5>{language === 'it' ? 'Anatema' : 'Anathema'}:</h5>
                                <ul>
                                    {(language === 'it' ? orderInfo.anathemaIt : orderInfo.anathema).map(anathema => (
                                                <li key={anathema} className="anathema-item">{anathema}</li>
                                            ))}
                                </ul>
                            </div>

                            {/* Order Feats */}
                            {orderInfo.orderFeats.length > 0 && (
                                <div className="order-feats-list">
                                    <h5>{language === 'it' ? 'Talenti dell\'Ordine' : 'Order Feats'}:</h5>
                                    <div className="feat-grid">
                                        {orderInfo.orderFeats.map(feat => (
                                            <div key={feat.featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(feat.featId)}</span>
                                                <span className="feat-level">{t('ui.levelAbbr')} {feat.level}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Wild Shape Tab */}
                {activeTab === 'wild-shape' && (
                    <div className="wild-shape-tab">
                        {!wildShapeInfo.hasUntamedFormFeat ? (
                            <p className="no-wild-shape">
                                {language === 'it'
                                    ? 'Non hai il talento Forma Selvaggia.'
                                    : 'You do not have the Untamed Form feat.'
                                }
                            </p>
                        ) : (
                            <>
                                {/* Current Wild Shape State */}
                                <div className="wild-shape-state">
                                    <h4 className="subsection-title">
                                        {language === 'it' ? 'Stato Forma Selvaggia' : 'Wild Shape State'}
                                    </h4>
                                    {wildShapeInfo.isWildShapedActive && wildShapeInfo.activeForm ? (
                                        <div className="active-form">
                                            <p className="form-name">
                                                {language === 'it' ? wildShapeInfo.activeForm.nameIt : wildShapeInfo.activeForm.name}
                                            </p>
                                            <p className="form-type">
                                                {language === 'it' ? 'Tipo' : 'Type'}: {t(`druid.formType.${wildShapeInfo.activeForm.formType}`)}
                                            </p>
                                            <p className="form-size">
                                                {language === 'it' ? 'Dimensione' : 'Size'}: {t(`pets.size.${wildShapeInfo.activeForm.size}`)}
                                            </p>
                                            <p className="form-duration">
                                                {language === 'it' ? 'Durata rimasta' : 'Duration left'}: {character.druidWildShape?.extendedDuration
                                                    ? (language === 'it' ? 'illimitata' : 'unlimited')
                                                    : formatWildShapeDuration(character.druidWildShape?.durationRemaining ?? 0)}
                                            </p>
                                            <p className="form-hint" data-testid="wild-shape-hint">
                                                {character.battleForm
                                                    ? t('druid.wildShape.inFormTab')
                                                    : language === 'it'
                                                        ? `Le statistiche della forma sono nella descrizione dell'incantesimo ${wildShapeInfo.activeForm.nameIt}.`
                                                        : `The form's statistics are in the ${wildShapeInfo.activeForm.spellName} spell description.`}
                                            </p>
                                            {character.battleForm && onOpenFormTab && (
                                                <button className="btn btn-primary" data-testid="wild-shape-open-form-tab" onClick={onOpenFormTab}>
                                                    {t('druid.wildShape.openFormTab')}
                                                </button>
                                            )}
                                            <button className="btn" data-testid="wild-shape-end"
                                                onClick={() => onCharacterUpdate(endBattleFormAndWildShape(character))}>
                                                {language === 'it' ? 'Termina la forma' : 'End the form'}
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="not-wild-shaped">
                                            {language === 'it' ? 'Non sei mutato.' : 'You are not wild shaped.'}
                                        </p>
                                    )}
                                </div>

                                {/* Available Forms */}
                                <div className="available-forms">
                                    {hasFormControl(character) && (
                                        <label className="form-option">
                                            <input type="checkbox" checked={formControl} onChange={e => setFormControl(e.target.checked)} />
                                            {language === 'it'
                                                ? ' Controllo della Forma: incantesimo di 2 ranghi inferiore, durata 1 ora' + (hasPerfectFormControl(character) ? ' (illimitata)' : '')
                                                : ' Form Control: cast 2 ranks lower, lasts 1 hour' + (hasPerfectFormControl(character) ? ' (unlimited)' : '')}
                                        </label>
                                    )}
                                    {wildShapeInfo.hasDragonShape && (
                                        <label className="form-option">
                                            {language === 'it' ? ' Resistenza 5 (Forma di Drago): ' : ' Resistance 5 (Dragon Shape): '}
                                            <select value={dragonResistance} onChange={e => setDragonResistance(e.target.value as 'bludgeoning' | 'poison')}>
                                                <option value="bludgeoning">{language === 'it' ? 'contundente' : 'bludgeoning'}</option>
                                                <option value="poison">{language === 'it' ? 'veleno' : 'poison'}</option>
                                            </select>
                                        </label>
                                    )}
                                    <h4 className="subsection-title">
                                        {language === 'it' ? 'Forme Disponibili' : 'Available Forms'}
                                        <span className="form-count">({wildShapeInfo.formCount})</span>
                                    </h4>
                                    {!canTakeUntamedForm(character) && <p className="form-option" role="status" data-testid="wild-shape-blocked-by-battle-form">{t('druid.wildShape.blockedByBattleForm')}</p>}
                                    <div className="form-grid">
                                        {wildShapeInfo.availableForms.map(form => {
                                            const variants = getUntamedFormVariants(character, form.id, formControl);
                                            const variant = variants.find(v => v.id === variantPick[form.id]) ?? variants[0];
                                            const picks = variant ? { ...defaultBattleFormChoices(variant), ...(choicePick[variant.id] ?? {}) } : {};
                                            const variantName = (v: typeof variant) => (v ? (language === 'it' ? getBattleFormNameIt(v) : v.name) : '');
                                            return (
                                            <div key={form.id} className="form-card">
                                                <h5 className="form-name">
                                                    {language === 'it' ? form.nameIt : form.name}
                                                </h5>
                                                <p className="form-details">
                                                    <span className="form-type">{t(`druid.formType.${form.formType}`)}</span>
                                                    <span className="form-size">{t(`pets.size.${form.size}`)}</span>
                                                    <span className="form-duration">
                                                        {calculateWildShapeDuration(character, form.id, formControl) < 0
                                                            ? (language === 'it' ? 'illimitata' : 'unlimited')
                                                            : formatWildShapeDuration(calculateWildShapeDuration(character, form.id, formControl))}
                                                    </span>
                                                </p>
                                                {form.grantsFlight && (
                                                    <span className="form-ability"><Icon name="fly" /> {language === 'it' ? 'Volo' : 'Flight'}</span>
                                                )}
                                                {variants.length > 1 && variant && (
                                                    <label className="form-option">
                                                        {t('druid.wildShape.variant')}:{' '}
                                                        <select data-testid={`wild-shape-variant-${form.id}`} value={variant.id}
                                                            onChange={e => setVariantPick({ ...variantPick, [form.id]: e.target.value })}>
                                                            {variants.map(v => <option key={v.id} value={v.id}>{variantName(v)}</option>)}
                                                        </select>
                                                    </label>
                                                )}
                                                {variant?.choices.map(choice => (
                                                    <label key={choice.flag} className="form-option">
                                                        {t(getBattleFormChoiceTitleKey(choice.flag))}:{' '}
                                                        <select value={picks[choice.flag]}
                                                            onChange={e => setChoicePick({ ...choicePick, [variant.id]: { ...picks, [choice.flag]: e.target.value } })}>
                                                            {choice.options.map(o => <option key={o.key} value={o.key}>{getBattleFormChoiceOptionLabel(o.key, o.label, language, t)}</option>)}
                                                        </select>
                                                    </label>
                                                ))}
                                                <button className="btn" data-testid={`wild-shape-start-${form.id}`} disabled={!canTakeUntamedForm(character)}
                                                    onClick={() => {
                                                        const next = takeUntamedForm(character, form.id, {
                                                            formControl, dragonResistance, variantId: variant?.id, choices: variant ? picks : undefined,
                                                            startedAt: new Date().toISOString(),
                                                        });
                                                        if (next !== character) onCharacterUpdate(next); // the host recalculates
                                                    }}>
                                                    {language === 'it' ? 'Assumi la forma' : 'Take the form'}
                                                </button>
                                            </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Wild Shape Feats */}
                                <div className="wild-shape-feats">
                                    <h4 className="subsection-title">
                                        {language === 'it' ? 'Talenti Forma Selvaggia' : 'Wild Shape Feats'}
                                    </h4>
                                    <div className="feat-checklist">
                                        <div className={`feat-item ${wildShapeInfo.hasInsectShape ? 'has' : ''}`}>
                                            {fn('Insect Shape')} ({t('ui.levelAbbr')} 6)
                                        </div>
                                        <div className={`feat-item ${wildShapeInfo.hasElementalShape ? 'has' : ''}`}>
                                            {fn('Elemental Shape')} ({t('ui.levelAbbr')} 10)
                                        </div>
                                        <div className={`feat-item ${wildShapeInfo.hasDragonShape ? 'has' : ''}`}>
                                            {fn('Dragon Shape')} ({t('ui.levelAbbr')} 12)
                                        </div>
                                        <div className={`feat-item ${wildShapeInfo.hasPlantShape ? 'has' : ''}`}>
                                            {fn('Plant Shape')} ({t('ui.levelAbbr')} 10)
                                        </div>
                                        <div className={`feat-item ${wildShapeInfo.hasMonstrosityShape ? 'has' : ''}`}>
                                            {fn('Monstrosity Shape')} ({t('ui.levelAbbr')} 16)
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Companion Tab */}
                {activeTab === 'companion' && (
                    <ClassCompanionPanel character={character} onCharacterUpdate={onCharacterUpdate} source="druid" />
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h4 className="subsection-title">
                            {language === 'it' ? 'Talenti di Classe' : 'Class Feats'}
                            <span className="feat-count">({druidInfo.totalFeats})</span>
                        </h4>

                        {/* Feat Categories */}
                        <div className="feat-categories">
                            {/* Order Feats */}
                            {orderInfo && orderInfo.orderFeats.length > 0 && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti dell\'Ordine' : 'Order Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {orderInfo.orderFeats.map(feat => (
                                            <div key={feat.featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(feat.featId)}</span>
                                                <span className="feat-level">{t('ui.levelAbbr')} {feat.level}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Wild Shape Feats */}
                            {wildShapeInfo.hasUntamedFormFeat && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Forma Selvaggia' : 'Wild Shape Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {getUntamedOrderFeats(character).map(featId => {
                                            const feat = getActiveFeats(character).find(f => f.featId === featId);
                                            if (!feat) return null;
                                            return (
                                                <div key={featId} className="feat-card">
                                                    <span className="feat-name">{formatFeatName(feat.featId)}</span>
                                                    <span className="feat-level">{t('ui.levelAbbr')} {feat.level}</span>
                                                </div>
                                            );
                                        }).filter(Boolean)}
                                    </div>
                                </div>
                            )}

                            {/* Companion Feats */}
                            {companionInfo.hasCompanion && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Compagno' : 'Companion Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {getAnimalOrderFeats(character).map(featId => {
                                            const feat = getActiveFeats(character).find(f => f.featId === featId);
                                            if (!feat) return null;
                                            return (
                                                <div key={featId} className="feat-card">
                                                    <span className="feat-name">{formatFeatName(feat.featId)}</span>
                                                    <span className="feat-level">{t('ui.levelAbbr')} {feat.level}</span>
                                                </div>
                                            );
                                        }).filter(Boolean)}
                                    </div>
                                </div>
                            )}
                        </div>

                        {hasDruidPrimalAegis(character) && (
                            <div className="feat-category" data-testid="druid-aegis">
                                <h5 className="category-title">{t('druid.aegis.title')}</h5>
                                <p>{t('druid.aegis.hint')} ({getPrimalAegisValue(character)})</p>
                                <button className="btn" onClick={() => onCharacterUpdate(togglePrimalAegis(character))}>
                                    {isPrimalAegisActive(character) ? t('druid.aegis.on') : t('druid.aegis.off')}
                                </button>
                            </div>
                        )}
                        {getDruidFeatReminders(character).map(r => (
                            <div key={r.name} className="feat-category" data-testid="druid-feat-reminder">
                                <h5 className="category-title">{language === 'it' ? r.nameIt : r.name}</h5>
                                <p>{language === 'it' ? r.textIt : r.text}</p>
                            </div>
                        ))}
                        {hasFireLung(character) && (
                            <div className="feat-category" data-testid="druid-fire-lung">
                                <h5 className="category-title">{t('druid.fireLung.title')}</h5>
                                <p>{t('druid.fireLung.hint')}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
