/**
 * Monk Class Management Modal
 * Provides UI for managing stances, ki pool, flurry of blows, and Monk-specific features
 */

import { Icon } from '../common/Icon';
import { strikeTraitText } from '../../utils/traitLabel';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { DamageTypeIcon } from '../common/DamageFormula';
import { formatDistance } from '../../utils/formatDistance';
import { FUSE_ID } from '../../utils/fuseStance';
import '../../styles/monk-modal.css';

/** A trait of a monk weapon card; the range of a bow («range-100-300») is written as a distance in Italian. */
function weaponTraitText(trait: string, language: string, t: (key: string) => string): string {
    const range = language === 'it' ? /^range-(\d+)-(\d+)$/.exec(trait) : null;
    if (range) return `Gittata ${formatDistance(Number(range[1]), language)} / ${formatDistance(Number(range[2]), language)}`;
    return strikeTraitText(trait, language, t);
}
import { DetailModal } from './DetailModal';
import { PlanChoiceSummary } from './PlanChoiceSummary';
import { ChoiceRow } from './CharacterChoiceModal';
import { getClassSpeedBonus } from '../../utils/classSpeedBonus';
import { Character } from '../../types/character';

// Stances
import {
    getAllStances,
    activateStance,
    deactivateStance,
    getStanceInfoForUI,
    formatStanceName,
    getStanceIcon,
    isStanceUsable,
} from '../../utils/monkStances';

// Flurry
import {
    getFlurryInfo,
} from '../../utils/monkFlurry';

// Weapons
import {
    getMonkWeaponInfo,
    getAvailableMonkWeapons,
    formatWeaponDamage,
    getWeaponIcon,
} from '../../utils/monkWeapons';

// Simple Feats
import {
    hasQiSpells,
    hasMonasticWeaponry,
    hasElementalFist,
    canWalkOnLiquids,
    canWallRun,
    canWindJump,
    hasImmortalTechniques,
} from '../../utils/monkSimpleFeats';
import {
    applyImmortalTechniques,
    resetImmortalTechniquesRound,
    clearTemporaryHitPoints,
} from '../../utils/monkImmortalTechniques';

interface MonkModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'stances' | 'ki' | 'abilities';

export const MonkModal: React.FC<MonkModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Remaster: the monk has no ki pool; qi spells and qi feats use the shared Focus Pool
    const focusPool = character.spellcasting?.focusPool;
    const focusText = `${focusPool?.current ?? 0}/${focusPool?.max ?? 0}`;
    const incredibleMovement = useMemo(() => getClassSpeedBonus(character, !!character.equippedArmor), [character]);

    // Get Stance info
    const stanceInfo = useMemo(() => getStanceInfoForUI(character), [character]);
    const allStances = useMemo(() => getAllStances(character), [character]);

    // Get Flurry info
    const flurryInfo = useMemo(() => getFlurryInfo(character), [character]);

    // Get Monk Weapons info
    const weaponsInfo = useMemo(() => getMonkWeaponInfo(character), [character]);
    const availableWeapons = useMemo(() => getAvailableMonkWeapons(character), [character]);

    // Handle stance activation/deactivation
    const handleToggleStance = (stanceId: string) => {
        const isActive = stanceInfo.activeStance?.id === stanceId;
        let updated = character;

        if (isActive) {
            updated = deactivateStance(character);
        } else {
            updated = activateStance(character, stanceId);
        }

        onCharacterUpdate(updated);
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('monk.monkManagement')}
            subtitle={activeTab === 'overview'
                ? (stanceInfo.activeStance
                    ? `${language === 'it' ? (stanceInfo.activeStance.nameIt || stanceInfo.activeStance.name) : stanceInfo.activeStance.name} - ${t('monk.overview')}`
                    : t('monk.noActiveStance')
                )
                : activeTab === 'stances'
                    ? t('monk.stances')
                    : activeTab === 'ki'
                        ? t('monk.qi')
                        : t('monk.abilities')
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="monk-modal-content">
                {/* Tab Navigation */}
                <div className="monk-tabs">
                    <button
                        className={`monk-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {t('monk.overview')}
                    </button>
                    <button
                        className={`monk-tab ${activeTab === 'stances' ? 'active' : ''}`}
                        onClick={() => setActiveTab('stances')}
                    >
                        <Icon name="martial-arts" /> {t('monk.stances2')}
                        {stanceInfo.hasActiveStance && (
                            <span className="badge"><Icon name={getStanceIcon(stanceInfo.activeStance!.id)} /></span>
                        )}
                    </button>
                    <button
                        className={`monk-tab ${activeTab === 'ki' ? 'active' : ''}`}
                        onClick={() => setActiveTab('ki')}
                    >
                        <Icon name="qi" /> {t('monk.qi2')}
                        <span className="badge">({focusText})</span>
                    </button>
                    <button
                        className={`monk-tab ${activeTab === 'abilities' ? 'active' : ''}`}
                        onClick={() => setActiveTab('abilities')}
                    >
                        <Icon name="abilities" /> {t('monk.abilities2')}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {([7, 11, 15] as const).filter(lv => (character.level || 1) >= lv).map(lv => (
                            <ChoiceRow key={lv} kind="monkPath" level={lv} label={`${t('choice.monkPath')} (${t('character.level')} ${lv})`} character={character} onCharacterUpdate={onCharacterUpdate} />
                        ))}
                        {/* Active Stance Display */}
                        {stanceInfo.hasActiveStance ? (
                            <div className="stance-info">
                                <div className="stance-header">
                                    <span className="stance-icon"><Icon name={getStanceIcon(stanceInfo.activeStance?.id || '')} /></span>
                                    <span className="stance-name">
                                        {(language === 'it' ? stanceInfo.activeStance?.nameIt : undefined) || stanceInfo.activeStance?.name || '-'}
                                    </span>
                                    <span className="stance-badge">
                                        {t('monk.stance')}
                                    </span>
                                </div>
                                <p className="stance-description">
                                    {language === 'it'
                                        ? stanceInfo.activeStance?.descriptionIt || stanceInfo.activeStance?.description || ''
                                        : stanceInfo.activeStance?.description || ''}
                                </p>
                                <div className="stance-stats">
                                    {stanceInfo.acBonus !== 0 && (
                                        <div className="stance-stat">
                                            <span className="stat-label">{t('monk.acBonus')}</span>
                                            <span className="stat-value">
                                                {stanceInfo.acBonus >= 0 ? '+' : ''}{stanceInfo.acBonus}
                                                {stanceInfo.acBonusType ? ` (${t(`monk.acType.${stanceInfo.acBonusType}`)})` : ''}
                                            </span>
                                        </div>
                                    )}
                                    {stanceInfo.dexCap !== undefined && (
                                        <div className="stance-stat">
                                            <span className="stat-label">{t('monk.dexCap')}</span>
                                            <span className="stat-value">+{stanceInfo.dexCap}</span>
                                        </div>
                                    )}
                                    {stanceInfo.speedPenalty > 0 && (
                                        <div className="stance-stat">
                                            <span className="stat-label">{t('monk.speedPenalty')}</span>
                                            <span className="stat-value">-{formatDistance(stanceInfo.speedPenalty, language)}</span>
                                        </div>
                                    )}
                                    {stanceInfo.movementBonus !== 0 && (
                                        <div className="stance-stat">
                                            <span className="stat-label">{t('monk.movement')}</span>
                                            <span className="stat-value">+{formatDistance(stanceInfo.movementBonus, language)}</span>
                                        </div>
                                    )}
                                    {stanceInfo.damageDice && (
                                        <div className="stance-stat">
                                            <span className="stat-label">{t('monk.damage')}</span>
                                            <span className="stat-value">{stanceInfo.damageDice} <DamageTypeIcon type={stanceInfo.damageType} language={language} /></span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="martial-arts" /></div>
                                <p className="empty-state-text">
                                    {t('monk.noActiveStance')}
                                </p>
                                <p className="empty-state-hint">
                                    {t('monk.stancesAreOptionalFlurryOf')
                                    }
                                </p>
                            </div>
                        )}

                        {hasImmortalTechniques(character) && (
                            <div className="ki-overview">
                                <h3 className="section-title">
                                    <Icon name="infinity" /> {t('monk.immortalTechniques')}
                                </h3>
                                <p className="empty-state-hint">{t('monk.immortalTechniquesHint')}</p>
                                <div className="ki-stats-grid">
                                    <div className="ki-stat">
                                        <div className="stat-label">{t('monk.immortalTempHp')}</div>
                                        <div className="stat-value">{character.hitPoints?.temporary ?? 0}</div>
                                    </div>
                                    <div className="ki-stat">
                                        <div className="stat-label">{t('monk.immortalUsedThisRound')}</div>
                                        <div className="stat-value">{character.immortalTechniquesUsed ? <Icon name="check" /> : '—'}</div>
                                    </div>
                                </div>
                                <div className="modal-actions">
                                    <button className="btn-primary" onClick={() => onCharacterUpdate(applyImmortalTechniques(character))}>
                                        {t('monk.immortalGainTempHp')}
                                    </button>
                                    <button className="btn-secondary" disabled={!character.immortalTechniquesUsed} onClick={() => onCharacterUpdate(resetImmortalTechniquesRound(character))}>
                                        {t('monk.immortalNewRound')}
                                    </button>
                                    <button className="btn-secondary" disabled={!(character.hitPoints?.temporary > 0)} onClick={() => onCharacterUpdate(clearTemporaryHitPoints(character))}>
                                        {t('monk.immortalRemoveTempHp')}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Focus Pool (qi) and Incredible Movement */}
                        <div className="ki-overview">
                            <h3 className="section-title">
                                <Icon name="qi" /> {t('monk.focusPointsQi')}
                            </h3>
                            <div className="ki-stats-grid">
                                <div className="ki-stat">
                                    <div className="stat-label">{t('monk.focusPoints')}</div>
                                    <div className="stat-value">{focusText}</div>
                                </div>
                                {incredibleMovement > 0 && (
                                    <div className="ki-stat">
                                        <div className="stat-label">{t('monk.incredibleMovement')}</div>
                                        <div className="stat-value">+{formatDistance(incredibleMovement, language)}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Stances Tab */}
                {activeTab === 'stances' && (
                    <div className="stances-tab">
                        <div className="stances-grid">
                            {allStances.map((stance) => {
                                const isActive = stanceInfo.activeStance?.id === stance.id;
                                // Entering a stance takes the feat that grants it; an active one can always be switched off
                                const isAvailable = isActive || isStanceUsable(character, stance);
                                const missingFeat = !isAvailable && stance.level <= character.level;

                                return (
                                    <div
                                        key={stance.id}
                                        className={`stance-card ${isActive ? 'active' : ''} ${!isAvailable ? 'unavailable' : ''}`}
                                        onClick={() => isAvailable && handleToggleStance(stance.id)}
                                    >
                                        <div className="stance-card-header">
                                            <span className="stance-card-icon"><Icon name={getStanceIcon(stance.id)} /></span>
                                            <span className="stance-card-name">
                                                {formatStanceName(stance, language)}
                                            </span>
                                            {isActive && <span className="stance-active-badge">{t('monk.active')}</span>}
                                            {!isAvailable && (
                                                <span className="stance-level-badge">
                                                    {missingFeat ? t(stance.id === FUSE_ID ? 'monk.requiresStances' : 'monk.requiresFeat') : `${t('monk.lv')} ${stance.level}`}
                                                </span>
                                            )}
                                        </div>
                                        <p className="stance-card-description">
                                            {language === 'it' ? stance.descriptionIt || stance.description : stance.description}
                                        </p>
                                        <div className="stance-card-stats">
                                            <div className="stance-card-stat" hidden={!stance.damageDice}>
                                                <span>{stance.damageDice} <DamageTypeIcon type={stance.damageType} language={language} /></span>
                                            </div>
                                            {stance.acBonus && (
                                                <div className="stance-card-stat">
                                                    <span>+{stance.acBonus} {t('monk.ac')}{stance.acBonusType ? ` (${t(`monk.acType.${stance.acBonusType}`)})` : ''}</span>
                                                </div>
                                            )}
                                            {stance.dexCap !== undefined && (
                                                <div className="stance-card-stat">
                                                    <span>{t('monk.dexCap')} +{stance.dexCap}</span>
                                                </div>
                                            )}
                                            {!!stance.speedPenalty && (
                                                <div className="stance-card-stat">
                                                    <span>{t('monk.speedPenalty')} -{formatDistance(stance.speedPenalty, language)}</span>
                                                </div>
                                            )}
                                            {stance.movementBonus && (
                                                <div className="stance-card-stat">
                                                    <span>+{stance.movementBonus} {t('monk.move')}</span>
                                                </div>
                                            )}
                                        </div>
                                        {/* B02: un vero pulsante (Tab, Invio, Spazio); il clic sale alla carta che cambia la posizione */}
                                        {isAvailable && (
                                            <button
                                                type="button"
                                                className="monk-stance-action"
                                                aria-label={`${isActive ? t('monk.deactivateStance') : t('monk.activateStance')}: ${formatStanceName(stance, language)}`}
                                            >
                                                {isActive ? t('monk.deactivateStance') : t('monk.activateStance')}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Ki Tab */}
                {activeTab === 'ki' && (
                    <div className="ki-tab">
                        <div className="ki-section">
                            <div className="ki-header">
                                <h3><Icon name="qi" /> {t('monk.focusPointsQi')}</h3>
                                <span className="ki-display">{focusText}</span>
                            </div>
                            <p className="ki-note">
                                {t('monk.qiSpellsAndQiActions')}
                            </p>
                            <PlanChoiceSummary character={character} ids={['monk-qi-tradition']} />

                            {/* Ki Abilities */}
                            <div className="ki-abilities">
                                <h4 className="subsection-title">
                                    {t('monk.qiAbilities')}
                                </h4>
                                <div className="ki-abilities-list">
                                    {hasQiSpells(character) && (
                                        <div className="ki-ability-item">
                                            <span className="ki-ability-icon"><Icon name="qi-spells" /></span>
                                            <div className="ki-ability-content">
                                                <div className="ki-ability-name">{t('monk.qiSpells')}</div>
                                                <div className="ki-ability-description">
                                                    {t('monk.youCanCastQiSpells')
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {hasElementalFist(character) && (
                                        <div className="ki-ability-item">
                                            <span className="ki-ability-icon"><Icon name="elemental-fist" /></span>
                                            <div className="ki-ability-content">
                                                <div className="ki-ability-name">{t('monk.elementalFist')}</div>
                                                <div className="ki-ability-description">
                                                    {t('monk.elementalDamageQiAction1')
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Abilities Tab */}
                {activeTab === 'abilities' && (
                    <div className="abilities-tab">
                        {/* Flurry of Blows */}
                        <div className="ability-section">
                            <h3 className="section-title">
                                <Icon name="flurry-of-blows" /> {t('monk.flurryOfBlows')}
                            </h3>
                            {flurryInfo.canUse ? (
                                <div className="ability-content">
                                    <div className="ability-stats">
                                        <div className="ability-stat">
                                            <span className="stat-label">{t('monk.attacks')}</span>
                                            <span className="stat-value">{flurryInfo.attackCount}</span>
                                        </div>
                                        <div className="ability-stat">
                                            <span className="stat-label">{t('monk.actions')}</span>
                                            <span className="stat-value">{flurryInfo.actionCost}</span>
                                        </div>
                                    </div>
                                    {flurryInfo.hasStunningBlows && (
                                        <div className="stunning-blows-info">
                                            <span className="badge">{t('monk.stunningBlows')}</span>
                                            <span>{t('monk.stunned')} 1 ({t('monk.stunnedCritFail')})</span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="ability-requirement">
                                    {t('monk.requiresAnActiveStance')
                                    }
                                </p>
                            )}
                        </div>

                        {/* Monk Weapons */}
                        {hasMonasticWeaponry(character) && (
                            <div className="ability-section">
                                <h3 className="section-title">
                                    <Icon name="monastic-weaponry" /> {t('monk.monkWeapons')}
                                </h3>
                                <div className="weapons-grid">
                                    {availableWeapons.map((weapon) => {
                                        return (
                                            <div key={weapon.id} className="weapon-card">
                                                <span className="weapon-icon"><Icon name={getWeaponIcon(weapon.id)} /></span>
                                                <div className="weapon-name">{weapon.nameIt || weapon.name}</div>
                                                <div className="weapon-damage">
                                                    {formatWeaponDamage(weapon, weaponsInfo.specializationBonus, language)}
                                                </div>
                                                <div className="weapon-traits">
                                                    {weapon.traits.slice(0, 3).map((trait) => (
                                                        <span key={trait} className="trait-badge">{weaponTraitText(trait, language, t)}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Special Abilities */}
                        <div className="ability-section">
                            <h3 className="section-title">
                                <Icon name="sparkles" /> {t('monk.specialAbilities')}
                            </h3>
                            <div className="special-abilities-list">
                                {canWalkOnLiquids(character) && (
                                    <div className="special-ability-item">
                                        <span className="ability-icon"><Icon name="walk-on-liquids" /></span>
                                        <div className="ability-content">
                                            <div className="ability-name">{t('monk.walkOnLiquids')}</div>
                                        </div>
                                    </div>
                                )}
                                {canWallRun(character) && (
                                    <div className="special-ability-item">
                                        <span className="ability-icon"><Icon name="wall-run" /></span>
                                        <div className="ability-content">
                                            <div className="ability-name">{t('monk.wallRun')}</div>
                                        </div>
                                    </div>
                                )}
                                {canWindJump(character) && (
                                    <div className="special-ability-item">
                                        <span className="ability-icon"><Icon name="wind-jump" /></span>
                                        <div className="ability-content">
                                            <div className="ability-name">{t('monk.windJump')}</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
