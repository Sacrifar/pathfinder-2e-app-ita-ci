/**
 * Rogue Class Management Modal
 * Provides UI for managing racket, sneak attack, and Rogue-specific features
 */

import { Icon } from '../common/Icon';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { isProjection } from '../../utils/projectionMark';
import { PlanChoiceModal } from './PlanChoiceModal';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import '../../styles/rogue-modal.css';
import { DetailModal } from './DetailModal';
import { skills as skillsData } from '../../data/skills';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { Character } from '../../types/character';
import {
    getCharacterRacket,
    getRacketSkills,
} from '../../utils/rogueRacket';
import {
    getSneakAttackDice,
    getSneakAttackDamageString,
    getSneakAttackProgression,
    getSneakAttackDescription,
} from '../../utils/rogueSneakAttack';
import {
    getAllRogueFeats,
    getRogueClassFeatures,
    hasMinorMagic,
    hasMagicalTrickster,
    canUseRogueSpells,
    getTotalSneakAttackDice,
} from '../../utils/rogueSimpleFeats';

import { RogueDailyResources } from './RogueDailyModal';
import { addPrey, removePrey, getHuntedPrey, getMaxPrey } from '../../utils/rangerHuntPrey';
import { getAvailableDebilitations, getMaxDebilitations, getActiveDebilitations, getMasterStrikeDC, toggleDebilitation } from '../../utils/rogueDebilitations';

interface RogueModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

const MASTERMIND_SKILL_NAMES: Record<string, { en: string; it: string }> = {
    arcana: { en: 'Arcana', it: 'Arcano' },
    nature: { en: 'Nature', it: 'Natura' },
    occultism: { en: 'Occultism', it: 'Occultismo' },
    religion: { en: 'Religion', it: 'Religione' },
};

type ModalTab = 'overview' | 'racket' | 'sneakAttack' | 'feats';

export const RogueModal: React.FC<RogueModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    // Racket skills are skill ids ('thievery'): show the localized skill name, never the raw slug
    const skillLabel = (id: string): string => {
        const sk = skillsData.find(x => x.id === id.toLowerCase());
        return sk ? (language === 'it' ? sk.nameIt : sk.name) : id.charAt(0).toUpperCase() + id.slice(1);
    };
    const getName = useLocalizedName();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const [newPreyName, setNewPreyName] = useState('');

    // Get racket info
    const racket = useMemo(() => getCharacterRacket(character), [character]);

    // No racket chosen: the sheet says so and leads to the choice (the plan's own, same slot); never a default racket.
    // Dual Class: this modal runs on the second class's view, where the racket is the view's `classSpecializationId`.
    const [racketChoice, setRacketChoice] = useState<PlanChoice | null>(null);
    // On the second class's view the choice only sets the view's specialization; the host writes it to the second class's own field
    // (secondaryClassModalChange), like the plan's second-class row: no first-class side effects (granted feats of the racket).
    const openRacketChoice = () => {
        const choice = getFeaturePlanChoices(character, { t, language, getName }).find(s => s.id === 'classSpecialization') ?? null;
        setRacketChoice(choice && isProjection(character) ? { ...choice, select: (c, value) => ({ ...c, classSpecializationId: value }) } : choice);
    };
    const racketMissing = (
        <div className="rogue-racket-missing" role="alert">
            <span>{t('rogue.racketMissingWarning')}</span>{' '}
            <button type="button" className="btn-secondary" onClick={openRacketChoice}>{t('rogue.racketChoose')}</button>
        </div>
    );

    // Get sneak attack info
    const sneakAttackDice = useMemo(() => getSneakAttackDice(character), [character]);
    const sneakAttackDamage = useMemo(() => getSneakAttackDamageString(character), [character]);
    const sneakAttackProgression = useMemo(() => getSneakAttackProgression(), []);
    const totalSneakAttackDice = useMemo(() => getTotalSneakAttackDice(character), [character]);

    // Debilitating Strike / Master Strike
    const availableDebilitations = useMemo(() => getAvailableDebilitations(character), [character]);
    const maxDebilitations = getMaxDebilitations(character);
    const chosenDebilitations = useMemo(() => getActiveDebilitations(character).map(d => d.id), [character]);
    const masterStrikeDC = useMemo(() => getMasterStrikeDC(character), [character]);

    // Get feat info
    const rogueFeats = useMemo(() => getAllRogueFeats(character), [character]);
    const classFeatures = useMemo(() => getRogueClassFeatures(character), [character]);

    // Check for special abilities
    const hasSpells = useMemo(() => canUseRogueSpells(character), [character]);

    // The two choices that live only in this modal (utils/rogueChoices.ts): not offered with another racket
    const mastermindOptions = getMastermindSkillOptions(character);
    const eldritchOptions = getEldritchArchetypeOptions(character);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('rogue.rogueManagement')}
            subtitle={
                activeTab === 'overview'
                    ? (racket
                        ? getName(racket)
                        : t('rogue.selectRacket'))
                    : activeTab === 'racket'
                        ? t('rogue.racketAbilities')
                        : activeTab === 'sneakAttack'
                            ? t('rogue.sneakAttack')
                            : t('rogue.feats')
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>
                        {t('rogue.close')}
                    </button>
                </div>
            }
        >
            <div className="rogue-modal-content">
                {/* Tab Navigation */}
                <div className="rogue-tabs">
                    <button
                        className={`rogue-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {t('rogue.overview')}
                    </button>
                    <button
                        className={`rogue-tab ${activeTab === 'racket' ? 'active' : ''}`}
                        data-testid="racket"
                        onClick={() => setActiveTab('racket')}
                    >
                        <Icon name="racket" /> {t('rogue.racket')}
                        {racket && (
                            <span className="badge">({getName(racket)})</span>
                        )}
                    </button>
                    <button
                        className={`rogue-tab ${activeTab === 'sneakAttack' ? 'active' : ''}`}
                        onClick={() => setActiveTab('sneakAttack')}
                    >
                        <Icon name="sneak-attack" /> {t('rogue.sneakAttack')}
                        <span className="badge">({sneakAttackDice}d6)</span>
                    </button>
                    <button
                        className={`rogue-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {t('rogue.feats')}
                        <span className="badge">({rogueFeats.length})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* No racket yet: the warning leads to the choice; the class features below do not depend on it */}
                        {!racket && racketMissing}
                        {racket && (
                            <>
                                {/* Racket Info */}
                                <div className="racket-info">
                                    <div className="racket-header">
                                        <span className="racket-name">
                                            {getName(racket)}
                                        </span>
                                        <span className="racket-source">
                                            {racket.source}
                                        </span>
                                    </div>
                                    <p className="racket-description">
                                        {language === 'it' ? racket.descriptionIt : racket.description}
                                    </p>
                                    <div className="racket-skills">
                                        <strong>{t('rogue.skills')}</strong>
                                        {getRacketSkills(racket.id).map((skill, i) => (
                                            <React.Fragment key={i}>
                                                <span className="skill-badge">{skillLabel(skill)}</span>
                                                {i < getRacketSkills(racket.id).length - 1 && ', '}
                                            </React.Fragment>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        <>
                                {/* Sneak Attack */}
                                <div className="sneak-attack-summary">
                                    <h3>{t('rogue.sneakAttack')}</h3>
                                    <div className="sneak-attack-display">
                                        <span className="sneak-damage">{sneakAttackDamage}</span>
                                        <span className="sneak-type">
                                            {t('rogue.precisionDamage')}
                                        </span>
                                    </div>
                                    <p className="sneak-description">
                                        {getSneakAttackDescription(character, language === 'it' ? 'it' : 'en')}
                                    </p>
                                </div>

                                {/* Quick Stats */}
                                <div className="quick-stats">
                                    <div className="stat-item">
                                        <span className="stat-label">
                                            {t('rogue.level')}
                                        </span>
                                        <span className="stat-value">{character.level}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">
                                            {t('rogue.rogueFeats')}
                                        </span>
                                        <span className="stat-value">{rogueFeats.length}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">
                                            {t('rogue.spells')}
                                        </span>
                                        <span className="stat-value">
                                            {hasSpells ? (t('rogue.yes')) : (t('rogue.no'))}
                                        </span>
                                    </div>
                                </div>
                        </>
                        <RogueDailyResources character={character} onCharacterUpdate={onCharacterUpdate} />
                    </div>
                )}

                {/* Racket Tab */}
                {activeTab === 'racket' && (
                    <div className="racket-tab">
                        {!racket ? racketMissing : (
                            <div className="racket-detail">
                                <h3>{getName(racket)}</h3>
                                <p>{language === 'it' ? racket.descriptionIt : racket.description}</p>

                                <div className="racket-section">
                                    <h4>{t('rogue.racketSkills')}</h4>
                                    <div className="skills-list">
                                        {getRacketSkills(racket.id).map((skill, i) => (
                                            <span key={i} className="skill-badge">
                                                {skillLabel(skill)}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {mastermindOptions && (
                                    <div className="racket-section">
                                        <h4>{t('rogue.mastermindSkill')}</h4>
                                        <select
                                            data-testid="mastermind"
                                            value={character.mastermindSkill || ''}
                                            onChange={e => onCharacterUpdate(chooseMastermindSkill(character, e.target.value))}
                                        >
                                            <option value="">{t('rogue.mastermindSkillNone')}</option>
                                            {mastermindOptions.map(skill => (
                                                <option key={skill} value={skill}>{MASTERMIND_SKILL_NAMES[skill]?.[language === 'it' ? 'it' : 'en'] ?? skill}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {racket.id === 'racket_avenger' && (
                                    <div className="racket-section">
                                        <h4>{t('rogue.avengerDeity')}</h4>
                                        <p>{character.deityId ? t('rogue.avengerDeityHint') : t('rogue.avengerNoDeity')}</p>
                                        <h4>{t('rogue.avengerHuntPrey')}</h4>
                                        <p>{t('rogue.avengerPreyActive')}: {getHuntedPrey(character).filter(p => p.isHunted).length}/{getMaxPrey(character)}</p>
                                        <ul className="prey-list">
                                            {getHuntedPrey(character).filter(p => p.isHunted).map(p => (
                                                <li key={p.targetId}>
                                                    {p.targetName}{' '}
                                                    <button type="button" onClick={() => onCharacterUpdate(removePrey(character, p.targetId))}>{t('ranger.prey.remove')}</button>
                                                </li>
                                            ))}
                                        </ul>
                                        <input type="text" value={newPreyName} placeholder={t('ranger.prey.name')} onChange={e => setNewPreyName(e.target.value)} />{' '}
                                        <button type="button" onClick={() => { onCharacterUpdate(addPrey(character, newPreyName)); setNewPreyName(''); }}>{t('ranger.prey.add')}</button>
                                        <p>{t('rogue.avengerHuntPreyHint')}</p>
                                    </div>
                                )}

                                {eldritchOptions.length > 0 && (
                                    <div className="racket-section">
                                        <h4>{t('rogue.eldritchArchetype')}</h4>
                                        <select
                                            data-testid="eldritchTrickster"
                                            value={character.eldritchTricksterArchetype || ''}
                                            onChange={e => onCharacterUpdate(chooseEldritchArchetype(character, e.target.value))}
                                        >
                                            <option value="">{t('rogue.eldritchArchetypeNone')}</option>
                                            {eldritchOptions.map(a => (
                                                <option key={a.id} value={a.id}>{language === 'it' ? a.it : a.en}</option>
                                            ))}
                                        </select>
                                        <p>{t('rogue.eldritchArchetypeHint')}</p>
                                    </div>
                                )}

                                <div className="racket-section">
                                    <h4>{t('rogue.specialAbilities')}</h4>
                                    <ul className="abilities-list">
                                        {racket.abilities.feintOffGuard && (
                                            <li>
                                                {t('rogue.feintCreatesOffGuardCondition')}
                                            </li>
                                        )}
                                        {racket.abilities.anyWeaponSneakAttack && (
                                            <li>
                                                {t('rogue.sneakAttackWithAnyWeapon')}
                                            </li>
                                        )}
                                        {racket.abilities.dexToDamage && (
                                            <li>
                                                {t('rogue.addDexToDamageWith')}
                                            </li>
                                        )}
                                        {racket.abilities.recallKnowledgeOffGuard && (
                                            <li>
                                                {t('rogue.recallKnowledgeCreatesOffGuard')}
                                            </li>
                                        )}
                                        {racket.abilities.eldritchDedication && (
                                            <li>
                                                {t('rogue.freeMulticlassDedicationWithSpellcasting')}
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Sneak Attack Tab */}
                {activeTab === 'sneakAttack' && (
                    <div className="sneak-attack-tab">
                        <div className="sneak-attack-detail">
                            <h3>{t('rogue.sneakAttack')}</h3>

                            <div className="current-damage">
                                <span className="damage-label">
                                    {t('rogue.currentDamage')}
                                </span>
                                <span className="damage-value">
                                    {totalSneakAttackDice > sneakAttackDice ? (
                                        <>
                                            <span className="base-damage">{sneakAttackDamage}</span>
                                            <span className="bonus-damage">
                                                {' '}+ {totalSneakAttackDice - sneakAttackDice}d6 {t('rogue.fromFeats')}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="base-damage">{sneakAttackDamage}</span>
                                    )}
                                </span>
                            </div>

                            <div className="sneak-progression">
                                <h4>{t('rogue.progression')}</h4>
                                <div className="progression-list">
                                    {sneakAttackProgression.map((prog) => (
                                        <div
                                            key={prog.level}
                                            className={`progression-item ${character.level >= prog.level ? 'unlocked' : 'locked'}`}
                                        >
                                            <span className="progression-level">{t('ui.levelAbbr')} {prog.level}</span>
                                            <span className="progression-damage">{prog.damage}</span>
                                            {character.level >= prog.level && (
                                                <span className="progression-status">
                                                    {t('rogue.unlocked')}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="sneak-conditions">
                                <h4>{t('rogue.conditions')}</h4>
                                <ul className="conditions-list">
                                    <li className="condition-required">
                                        <Icon name="check" /> {t('rogue.targetIsOffGuard')}
                                    </li>
                                    <li className="condition-compatible">
                                        <Icon name="check" /> {t('rogue.agileOrFinesseMeleeWeapons')}
                                    </li>
                                    <li className="condition-compatible">
                                        <Icon name="check" /> {t('rogue.rangedWeapons')}
                                    </li>
                                    <li className="condition-compatible">
                                        <Icon name="check" /> {t('rogue.finesseUnarmedAttacks')}
                                    </li>
                                </ul>
                                {racket?.abilities.anyWeaponSneakAttack && (
                                    <p className="ruffian-note">
                                        {t('rogue.ruffianNoteCanUseAny')}
                                    </p>
                                )}
                            </div>

                            {availableDebilitations.length > 0 && (
                                <div className="debilitations">
                                    <h4>{t('rogue.debilitations')}</h4>
                                    <p>
                                        {t('rogue.debilitationsHint').replace('{n}', String(maxDebilitations))}
                                        {maxDebilitations > 1 && ` ${t('rogue.doubleDebilitationHint')}`}
                                        {availableDebilitations.some(d => d.id === 'precision-damage') && ` ${t('rogue.preciseDebilitationsHint')}`}
                                    </p>
                                    {availableDebilitations.map(d => {
                                        const checked = chosenDebilitations.includes(d.id);
                                        return (
                                            <label key={d.id} style={{ display: 'block' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    disabled={!checked && chosenDebilitations.length >= maxDebilitations}
                                                    onChange={() => {
                                                        onCharacterUpdate({ ...character, rogueDebilitations: toggleDebilitation(character, d.id) });
                                                    }}
                                                />{' '}
                                                {language === 'it' ? d.it : d.en}
                                                {d.onlyCritical ? ` [${t('situational.critOnly')}]` : ''}
                                            </label>
                                        );
                                    })}
                                </div>
                            )}

                            {masterStrikeDC !== undefined && (
                                <div className="master-strike">
                                    <h4>{t('rogue.masterStrike')}</h4>
                                    <p>{t('rogue.masterStrikeHint').replace('{dc}', String(masterStrikeDC))}</p>
                                </div>
                            )}

                            {racket?.abilities.dexToDamage && (
                                <div className="thief-bonus">
                                    <h4>{t('rogue.thiefBonus')}</h4>
                                    <p>
                                        {t('rogue.addDexterityModifierToDamage')}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feats-detail">
                            <h4>{t('rogue.classFeatures')}</h4>
                            <div className="features-list">
                                {classFeatures.map((feature, i) => (
                                    <div key={i} className="feature-item">
                                        <span className="feature-name">{language === 'it' ? (getClassFeatureNameIt(feature) ?? feature) : feature}</span>
                                    </div>
                                ))}
                            </div>

                            {hasSpells && (
                                <>
                                    <h4>{t('rogue.spells2')}</h4>
                                    <div className="spell-info">
                                        {hasMinorMagic(character) && (
                                            <p>
                                                <Icon name="check" /> {t('rogue.minorMagic2CantripsTrained')}
                                            </p>
                                        )}
                                        {hasMagicalTrickster(character) && (
                                            <p>
                                                <Icon name="check" /> {t('rogue.magicalTricksterAddSneakAttack')}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}

                            <h4>{t('rogue.allRogueFeats')}</h4>
                            <p className="feats-count">
                                {language === 'it'
                                    ? (rogueFeats.length === 1 ? 'Hai 1 talento della Canaglia' : `Hai ${rogueFeats.length} talenti della Canaglia`)
                                    : `You have ${rogueFeats.length} Rogue ${rogueFeats.length === 1 ? 'feat' : 'feats'}`}
                            </p>
                            {rogueFeats.length > 0 ? (
                                <ul className="feats-list">
                                    {rogueFeats.map((featId, i) => (
                                        <li key={i} className="feat-item">
                                            <span className="feat-name">{getFeatDisplayName(featId, language)}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="empty-text">
                                    {t('rogue.noRogueFeatsSelected')}
                                </p>
                            )}
                        </div>
                    </div>
                )}
                {racketChoice && <PlanChoiceModal key={racketChoice.id} choice={racketChoice} character={character} onCharacterUpdate={onCharacterUpdate} onClose={() => setRacketChoice(null)} />}
            </div>
        </DetailModal>
    );
};
