import { getEquippedShieldEntry } from '../../utils/equippedDefense';
import { getClassIdByName } from '../../data/classMetadata';
import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Champion Class Management Modal
 * Provides UI for managing Champion reaction, aura, blessings, and class-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { localizeTrait } from '../../utils/traitLabel';
import { formatDistance } from '../../utils/formatDistance';
import { resolveDesignated } from '../../utils/designatedItems';
import '../../styles/champion-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getDeityById } from '../../data/deities';
import { getWeapons } from '../../data';
import { PROPERTY_RUNES } from '../../data/weaponRunes';
import { SHIELD_FUNDAMENTAL_RUNES } from '../../data/shieldRunes';
import { HANDWRAPS_ID } from '../../utils/fistStrike';
import { getInventoryEntryOptions } from '../../utils/inventoryData';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { hasCompanionFeat } from '../../utils/animalCompanion';
import { CELESTIAL_SERVITOR_TRAITS, FIENDISH_SERVITOR_TRAITS, getChampionActorTraits, getSacrificeArmorInfo, hasChampionFeatSlug } from '../../utils/championFeatEffects';
import {
    getChampionReactionDisplayData,
} from '../../utils/championReactionSystem';
import {
    getChampionAuraDisplayData,
    hasExpandAura,
} from '../../utils/championAuraSystem';
import {
    getChampionBlessingDisplayData,
    getBlessingSlots,
    getSelectedBlessings,
    withToggledBlessing,
    getBlessedArmament,
    getBlessedArmamentRuneOptions,
    getBlessedArmamentSwapCost,
    getBlessedShieldStats,
    hasBlessedArmament,
    hasBlessedShield,
    type ChampionBlessingType,
} from '../../utils/championBlessingSystem';
import { isHardlightBarrierShield } from '../../utils/hardlightVersions';
import {
    getChampionSummary,
} from '../../utils/championSimpleFeats';
import { Icon } from '../common/Icon';

interface ChampionModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'reaction' | 'aura' | 'blessings' | 'companion';

export const ChampionModal: React.FC<ChampionModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Champion info
    const championInfo = useMemo(() => {
        const isChampion = !!character.classId && character.classId === getClassIdByName('Champion');

        return {
            isChampion,
            level: character.level,
        };
    }, [character]);

    // Get reaction info
    const reactionInfo = useMemo(() => {
        return getChampionReactionDisplayData(character);
    }, [character]);

    // Get aura info
    const auraInfo = useMemo(() => {
        return getChampionAuraDisplayData(character);
    }, [character]);

    // Expand Aura is an action with a duration: the radius shown is the base one, with the wider one as a note
    const expandNote = hasExpandAura(character) ? ` ${t('champion.auraExpandNote').replace('{expanded}', formatDistance(30, language))}` : '';

    // Get blessings info
    const blessingsInfo = useMemo(() => {
        return getChampionBlessingDisplayData(character);
    }, [character]);

    const blessingSlots = getBlessingSlots(character);
    const selectedBlessings = getSelectedBlessings(character);
    const actorTraits = getChampionActorTraits(character);
    const formKind = (character.level || 1) >= 18 ? (hasChampionFeatSlug(character, 'celestial-form') ? 'celestial' : hasChampionFeatSlug(character, 'fiendish-form') ? 'fiend' : null) : null;
    const sacrifice = getSacrificeArmorInfo(character);
    const setSacrifice = (broken: boolean) => onCharacterUpdate({ ...character, championData: { ...character.championData, sacrificedArmorId: broken ? character.equippedArmor : undefined } });
    const armamentChoice = getBlessedArmament(character);
    const armamentRunes = getBlessedArmamentRuneOptions(character);
    const armamentItems = useMemo(() => {
        const weaponIds = new Set(getWeapons().map(w => w.id));
        return (character.equipment || []).filter(e => !e.grantedInactive && (e.id === HANDWRAPS_ID || weaponIds.has(e.id)));
    }, [character.equipment]);
    // Una voce per ogni voce dello zaino (due armi uguali sono due voci), con il nome ricostruito nella lingua dell'interfaccia
    const armamentOptions = getInventoryEntryOptions(armamentItems, language);
    const armamentPick = character.championData?.blessedArmament?.itemId ?? '';
    const armamentGone = armamentPick && !armamentOptions.some(o => o.value === armamentPick) ? armamentPick : '';
    const setArmament = (patch: { itemId?: string; rune?: string }) => {
        const cur = character.championData?.blessedArmament;
        const next = { itemId: patch.itemId ?? cur?.itemId ?? '', rune: patch.rune ?? cur?.rune ?? '' };
        onCharacterUpdate(recalculateCharacter({ ...character, championData: { ...character.championData, blessedArmament: next } }));
    };
    const shieldItem = getEquippedShieldEntry(character);
    const blessedShieldInfo = hasBlessedShield(character) && character.equippedShield && !isHardlightBarrierShield(character.equippedShield)
        ? getBlessedShieldStats(character, { hardness: 0, maxHp: 0 }, (shieldItem?.runes as { reinforcingRune?: number } | undefined)?.reinforcingRune ?? 0)
        : null;
    // The rune is named by its grade, as the shield's dropdown and name do
    const blessedShieldRune = SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === blessedShieldInfo?.rune);
    const toggleBlessing = (id: ChampionBlessingType) => {
        // Parte dal salvato, non dal filtrato per livello: le benedizioni non visibili al livello attuale restano (builder)
        onCharacterUpdate(recalculateCharacter(withToggledBlessing(character, id)));
    };

    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    // Get feat summary
    const featSummary = useMemo(() => {
        return getChampionSummary(character);
    }, [character]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('champion.championManagement')}
            subtitle={activeTab === 'overview'
                ? t('champion.overview')
                : activeTab === 'reaction'
                    ? t('champion.championSReaction')
                    : activeTab === 'aura'
                        ? t('champion.championSAura')
                        : t('champion.blessings')
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="champion-modal-content">
                {/* Tab Navigation */}
                <div className="champion-tabs">
                    <button
                        className={`champion-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {t('champion.overview')}
                    </button>
                    <button
                        className={`champion-tab ${activeTab === 'reaction' ? 'active' : ''}`}
                        onClick={() => setActiveTab('reaction')}
                    >
                        <Icon name="champion-reaction" /> {t('champion.reaction')}
                    </button>
                    <button
                        className={`champion-tab ${activeTab === 'aura' ? 'active' : ''}`}
                        onClick={() => setActiveTab('aura')}
                    >
                        <Icon name="aura" /> {t('champion.aura')}
                    </button>
                    {hasCompanionFeat(character, 'champion') && (
                        <button
                            className={`champion-tab ${activeTab === 'companion' ? 'active' : ''}`}
                            onClick={() => setActiveTab('companion')}
                        >
                            <Icon name="horse" /> {t('champion.companion.tab')}
                        </button>
                    )}
                    <button
                        className={`champion-tab ${activeTab === 'blessings' ? 'active' : ''}`}
                        onClick={() => setActiveTab('blessings')}
                    >
                        <Icon name="blessings" /> {t('champion.blessings')}
                        {blessingsInfo.filter(b => b.hasBlessing).length > 0 && (
                            <span className="badge">({blessingsInfo.filter(b => b.hasBlessing).length})</span>
                        )}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {(actorTraits.length > 0 || formKind) && (
                            <div className="champion-actor-traits">
                                <strong>{t('champion.actorTraits')}:</strong> {actorTraits.map(trait => localizeTrait(trait, language, t)).join(', ') || '—'}
                                {formKind && (
                                    <label>{' '}{t('champion.servitorTrait')}
                                        <select
                                            value={character.championData?.servitorTrait ?? ''}
                                            onChange={e => onCharacterUpdate(recalculateCharacter({ ...character, championData: { ...character.championData, servitorTrait: e.target.value || undefined } }))}
                                        >
                                            <option value="">{t('champion.armamentNone')}</option>
                                            {(formKind === 'celestial' ? CELESTIAL_SERVITOR_TRAITS : FIENDISH_SERVITOR_TRAITS).map(tr => <option key={tr} value={tr}>{localizeTrait(tr, language, t)}</option>)}
                                        </select>
                                    </label>
                                )}
                            </div>
                        )}
                        {/* Class Info */}
                        <div className="class-info">
                            <h3 className="section-title">
                                <Icon name="swords" /> {t('champion.champion')} - {t('ui.levelAbbr')} {championInfo.level}
                            </h3>
                            <p className="class-description">
                                {t('champion.theChampionIsAnEmissary')
                                }
                            </p>
                        </div>

                        {/* Key Features */}
                        <div className="key-features">
                            <h3 className="section-title">
                                {t('champion.keyFeatures')}
                            </h3>
                            <div className="feature-grid">
                                {/* Champion's Reaction */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="champion-reaction" /></div>
                                    <div className="feature-name">
                                        {t('champion.championSReaction')}
                                    </div>
                                    <div className="feature-description">
                                        {reactionInfo.reaction
                                            ? (language === 'it' ? reactionInfo.reaction.nameIt || reactionInfo.reaction.name : reactionInfo.reaction.name)
                                            : (t('champion.none'))
                                        }
                                    </div>
                                </div>

                                {/* Champion's Aura */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="aura" /></div>
                                    <div className="feature-name">
                                        {t('champion.championSAura')}
                                    </div>
                                    <div className="feature-description">
                                        {formatDistance(auraInfo.radius, language)}{expandNote}
                                    </div>
                                </div>

                                {/* Blessings */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="blessings" /></div>
                                    <div className="feature-name">
                                        {t('champion.blessings')}
                                    </div>
                                    <div className="feature-description">
                                        {blessingsInfo.filter(b => b.hasBlessing).length}/3
                                    </div>
                                </div>

                                {/* Feat Count */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="feats" /></div>
                                    <div className="feature-name">
                                        {t('champion.classFeats')}
                                    </div>
                                    <div className="feature-description">
                                        {featSummary.totalFeats}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Cause Information */}
                        {reactionInfo.cause && (
                            <div className="cause-section">
                                <h3 className="section-title">
                                    {t('champion.cause')}
                                </h3>
                                <div className="cause-card">
                                    <div className="cause-name">
                                        {language === 'it' ? reactionInfo.cause.nameIt : reactionInfo.cause.name}
                                    </div>
                                    <p className="cause-description">
                                        {language === 'it' ? reactionInfo.cause.descriptionIt : reactionInfo.cause.description}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Devotion spell (Lay on Hands / Touch of the Void / Shields of the Spirit) */}
                        {/* Also without a deity: Player Core asks for one, but only the font's spell depends on it (QA #663-7) */}
                        <div className="devotion-section">
                            <h3 className="section-title">
                                {t('champion.devotionSpell')}
                            </h3>
                            <p className="class-description">
                                {t('champion.chooseShieldsOfTheSpirit')}
                            </p>
                            {!deity && (
                                <p className="class-description" role="note">
                                    {t('champion.noDeityWarning')}
                                </p>
                            )}
                            <PlanChoiceSummary character={character} ids={['champion-devotion']} />
                        </div>

                        {/* Stats Summary */}
                        <div className="stats-summary">
                            <h3 className="section-title">
                                {t('champion.statistics')}
                            </h3>
                            <div className="stats-grid">
                                <div className="stat-item">
                                    <span className="stat-label">{t('champion.reactionUses')}:</span>
                                    <span className="stat-value">{reactionInfo.uses}/{t('champion.round')}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">{t('champion.auraRadius')}:</span>
                                    <span className="stat-value">{formatDistance(auraInfo.radius, language)}{expandNote}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">{t('champion.activeAuras')}:</span>
                                    <span className="stat-value">{auraInfo.auras.length}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">{t('champion.blessings')}:</span>
                                    <span className="stat-value">{blessingsInfo.filter(b => b.hasBlessing).length}/3</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Reaction Tab */}
                {activeTab === 'reaction' && (
                    <div className="reaction-tab">
                        {reactionInfo.cause && reactionInfo.reaction ? (
                            <>
                                <div className="reaction-header">
                                    <h3 className="section-title">
                                        {language === 'it' ? reactionInfo.reaction.nameIt || reactionInfo.reaction.name : reactionInfo.reaction.name}
                                    </h3>
                                    <div className="reaction-badge badge">
                                        {language === 'it' ? reactionInfo.cause.nameIt : reactionInfo.cause.name}
                                    </div>
                                </div>

                                <div className="reaction-description">
                                    <p><strong>{t('champion.trigger')}:</strong> {language === 'it' ? reactionInfo.reaction.triggerIt : reactionInfo.reaction.trigger}</p>
                                    <p><strong>{t('champion.description')}:</strong> {language === 'it' ? reactionInfo.reaction.descriptionIt || reactionInfo.reaction.description : reactionInfo.reaction.description}</p>
                                </div>

                                <div className="reaction-effects">
                                    <h4>{t('champion.effects')}:</h4>
                                    <ul>
                                        {(language === 'it' ? reactionInfo.reaction.effectsIt : reactionInfo.reaction.effects).map((effect, index) => (
                                            <li key={index}>{effect}</li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="reaction-stats">
                                    <div className="stat-row">
                                        <span className="stat-label">{t('champion.usesPerRound')}:</span>
                                        <span className="stat-value">{reactionInfo.uses}</span>
                                    </div>
                                    <div className="stat-row">
                                        <span className="stat-label">{t('champion.requiredAuraRadius')}:</span>
                                        <span className="stat-value">{formatDistance(reactionInfo.auraRadius, language)}{expandNote}</span>
                                    </div>
                                    <div className="stat-row reaction-tracker">
                                        <span className="stat-label">{t('champion.reactionUsedThisRound')}:</span>
                                        <span className="stat-value">
                                            {(() => {
                                                const used = character.championData?.reactionUsesThisRound ?? 0;
                                                const setUsed = (n: number) => onCharacterUpdate({
                                                    ...character,
                                                    championData: { ...character.championData, reactionUsesThisRound: Math.max(0, n) },
                                                });
                                                return (
                                                    <>
                                                        {used}/{reactionInfo.uses}{' '}
                                                        <button className="btn-primary" disabled={used >= reactionInfo.uses} onClick={() => setUsed(used + 1)}>{t('champion.reactionUse')}</button>{' '}
                                                        <button className="btn-secondary" disabled={used === 0} onClick={() => setUsed(0)}>{t('champion.reactionNewRound')}</button>
                                                    </>
                                                );
                                            })()}
                                        </span>
                                    </div>
                                    {reactionInfo.hasEnhancements && (
                                        <div className="stat-row enhancement">
                                            <span className="stat-label">{t('champion.enhancements')}:</span>
                                            <span className="stat-value"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="no-data">
                                <p>{t('champion.noReactionAvailable')}</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'reaction' && sacrifice && (
                    <div className="sacrifice-armor-card">
                        <h4>Sacrifice Armor</h4>
                        <p>{t('champion.sacrificeInfo').replace('{level}', String(sacrifice.armorLevel)).replace('{value}', String(sacrifice.reduction))}</p>
                        <p>{sacrifice.broken ? t('champion.sacrificeBroken') : t('champion.sacrificeIntact')}</p>
                        <button className={sacrifice.broken ? 'btn-secondary' : 'btn-primary'} onClick={() => setSacrifice(!sacrifice.broken)}>
                            {sacrifice.broken ? t('champion.sacrificeRepair') : t('champion.sacrificeUse')}
                        </button>
                    </div>
                )}

                {/* Aura Tab */}
                {activeTab === 'aura' && (
                    <div className="aura-tab">
                        <div className="aura-base">
                            <h3 className="section-title">
                                {t('champion.championSAura')}
                            </h3>
                            <p className="aura-description">
                                {language === 'it'
                                    ? `Sei circondato da un'aura in un'emanazione di ${formatDistance(auraInfo.radius, 'it')}${expandNote}. L'aura viene utilizzata come raggio per la reazione del campione e per vari altri effetti.`
                                    : `You're surrounded by an aura in a ${auraInfo.radius}-foot emanation${expandNote}. The aura is used as the range for your champion's reaction and for various other effects.`
                                }
                            </p>
                        </div>

                        {auraInfo.auras.length > 0 ? (
                            <div className="auras-list">
                                <h4>{t('champion.activeAuras')}:</h4>
                                {auraInfo.auras.map(aura => (
                                    <div key={aura.id} className="aura-card">
                                        <h5>{language === 'it' ? aura.nameIt : aura.name}</h5>
                                        <p>{language === 'it' ? aura.descriptionIt : aura.description}</p>
                                        <ul className="aura-effects">
                                            {(language === 'it' ? aura.effectsIt : aura.effects).map((effect, index) => (
                                                <li key={index}>{effect}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-data">
                                <p>{t('champion.noAdditionalAurasActive')}</p>
                            </div>
                        )}

                        {(auraInfo.resistances.physical > 0 || auraInfo.resistances.evil > 0 || auraInfo.resistances.negative > 0) && (
                            <div className="aura-resistances">
                                <h4>{t('champion.auraResistances')}:</h4>
                                {auraInfo.resistances.physical > 0 && (
                                    <div className="resistance-item">
                                        <span className="resistance-type">{t('champion.physical')}:</span>
                                        <span className="resistance-value">{auraInfo.resistances.physical}</span>
                                    </div>
                                )}
                                {auraInfo.resistances.evil > 0 && (
                                    <div className="resistance-item">
                                        <span className="resistance-type">{t('champion.evil')}:</span>
                                        <span className="resistance-value">{auraInfo.resistances.evil}</span>
                                    </div>
                                )}
                                {auraInfo.resistances.negative > 0 && (
                                    <div className="resistance-item">
                                        <span className="resistance-type">{t('champion.negative')}:</span>
                                        <span className="resistance-value">{auraInfo.resistances.negative}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'companion' && (
                    <>
                        <p>{t('champion.companion.note')}</p>
                        <ClassCompanionPanel character={character} onCharacterUpdate={onCharacterUpdate} source="champion" />
                    </>
                )}

                {/* Blessings Tab */}
                {activeTab === 'blessings' && (
                    <div className="blessings-tab">
                        <div className="blessings-intro">
                            <p className="blessings-description">
                                {t('champion.championsReceiveBlessingsAtLevel')
                                }
                            </p>
                        </div>

                        <p className="blessings-slots">
                            {t('champion.blessingSlots')}: {selectedBlessings.length}/{blessingSlots}
                        </p>

                        <div className="blessings-grid">
                            {blessingsInfo.map(({ blessing, hasBlessing, enhancements }) => (
                                <div
                                    key={blessing.id}
                                    className={`blessing-card ${hasBlessing ? 'has-blessing' : ''}`}
                                >
                                    <div className="blessing-header">
                                        <h4>{language === 'it' ? blessing.nameIt : blessing.name}</h4>
                                        {hasBlessing && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                    {blessingSlots > 0 && (
                                        <button
                                            className={hasBlessing ? 'btn-secondary' : 'btn-primary'}
                                            onClick={() => toggleBlessing(blessing.id)}
                                        >
                                            {hasBlessing ? t('champion.removeBlessing') : t('champion.chooseBlessing')}
                                        </button>
                                    )}
                                    <p className="blessing-level">{t('champion.level')} {blessing.level}</p>
                                    <p className="blessing-description">
                                        {language === 'it' ? blessing.descriptionIt : blessing.description}
                                    </p>
                                    <ul className="blessing-benefits">
                                        {(language === 'it' ? blessing.benefitsIt : blessing.benefits).map((benefit, index) => (
                                            <li key={index}>{benefit}</li>
                                        ))}
                                    </ul>
                                    {blessing.id === 'blessed-armament' && hasBlessedArmament(character) && (
                                        <div className="blessing-armament-picker">
                                            <label>{t('champion.armamentWeapon')}
                                                <select
                                                    value={character.championData?.blessedArmament?.itemId ?? ''}
                                                    onChange={e => setArmament({ itemId: e.target.value })}
                                                >
                                                    <option value="">{t('champion.armamentNone')}</option>
                                                    {armamentOptions.map(o => (
                                                        <option key={o.value} value={o.value}>{o.label}</option>
                                                    ))}
                                                    {armamentGone && <option value={armamentGone} disabled>{t('boundWeapon.gone')}</option>}
                                                </select>
                                            </label>
                                            <label>{t('champion.armamentRune')}
                                                <select
                                                    value={character.championData?.blessedArmament?.rune ?? ''}
                                                    onChange={e => setArmament({ rune: e.target.value })}
                                                >
                                                    <option value="">{t('champion.armamentNone')}</option>
                                                    {armamentRunes.map(r => (
                                                        <option key={r} value={r}>{language === 'it' ? PROPERTY_RUNES[r]?.nameIt ?? r : PROPERTY_RUNES[r]?.name ?? r}</option>
                                                    ))}
                                                </select>
                                            </label>
                                            <p className="blessing-note">
                                                {armamentChoice && resolveDesignated(character, armamentChoice.itemId) ? t('champion.armamentActive') : t('champion.armamentPick')} · {t('champion.armamentSwap.' + getBlessedArmamentSwapCost(character))}
                                            </p>
                                        </div>
                                    )}
                                    {blessing.id === 'blessed-shield' && blessedShieldInfo && (
                                        <p className="blessing-note">
                                            {t('champion.shieldRune')}: {language === 'it' ? blessedShieldRune?.gradeIt : blessedShieldRune?.grade}{blessedShieldInfo.bonusHardness ? ` · ${t('champion.shieldHardnessBonus')}` : ''}
                                        </p>
                                    )}
                                    {enhancements.length > 0 && (
                                        <div className="blessing-enhancements">
                                            <h5>{t('champion.enhancements')}:</h5>
                                            {enhancements.map(enhancement => (
                                                <div key={enhancement.featId}>
                                                    <div className="enhancement-item">
                                                        <span className="enhancement-name">
                                                            {language === 'it' ? enhancement.nameIt : enhancement.name}
                                                        </span>
                                                        <span className="enhancement-level">{t('champion.lv')} {enhancement.level}</span>
                                                    </div>
                                                    <p className="blessing-description">
                                                        {language === 'it' ? enhancement.descriptionIt : enhancement.description}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
