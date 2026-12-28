/**
 * Ranger Class Management Modal
 * Provides UI for managing Ranger hunt prey, hunter's edge, animal companion, and Ranger-specific features
 */

import { Icon } from '../common/Icon';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import '../../styles/ranger-modal.css';
import { getPreparedSnareEntries } from '../../utils/craftingSlots';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { getFavoredTerrain } from '../../utils/rangerSimpleFeats';
import { getInventoryEntryOptions } from '../../utils/inventoryData';
import {
    ALTERNATE_EDGES,
    getAnimalStrengthRuneSources,
    getEffectiveEdgeType,
    getMasterfulCompanionBenefit,
    getCompanionHuntPreyBenefit,
    getRangerClassDC,
    hasAnimalStrengthActive,
    hasManifoldEdgeActive,
    hasPowerfulSnaresActive,
    isAnimalFeatureOn,
    setAnimalFeature,
    setAnimalStrengthWeapon,
    setManifoldEdge,
    type AlternateEdge,
    type AnimalFeatureKind,
} from '../../utils/rangerFeatEffects';
import { HUNTERS_EDGES, getHuntersEdge, getHuntersEdgeType, hasHuntersEdgeAny } from '../../utils/rangerHuntersEdge';
import {
    getRangerCompanion,
    hasRangerCompanion,
    hasRangerAnimalCompanionFeat,
} from '../../utils/rangerAnimalCompanion';
import {
    getHuntPreyState,
    getHuntedPrey,
    getActivePreyCount,
    getMaxPrey,
    addPrey,
    removePrey,
} from '../../utils/rangerHuntPrey';
import {
    getRangerFeatCount,
    getCompanionFeats,
    getHuntPreyFeats,
    getWardenFeats,
    getSnareFeats,
    getMonsterHunterFeats,
} from '../../utils/rangerSimpleFeats';

interface RangerModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    initialTab?: ModalTab;
}

type ModalTab = 'overview' | 'edge' | 'companion' | 'feats';

export const RangerModal: React.FC<RangerModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
    initialTab = 'overview',
}) => {
    const { language, t } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);
    const [newPreyName, setNewPreyName] = useState('');

    // Feat ids (Foundry _id, slug) or English names -> readable, localized name
    const formatFeatName = (featId: string): string => getFeatDisplayName(featId, language);

    // Get Ranger info
    const rangerInfo = useMemo(() => {
        const isRanger = !!character.classId && character.classId === getClassIdByName('Ranger');
        const edge = getHuntersEdge(character);
        const edgeName = edge ? (language === 'it' ? edge.nameIt || edge.name : edge.name) : '';
        const hasEdge = hasHuntersEdgeAny(character);
        const activePreyCount = getActivePreyCount(character);
        const hasCompanion = hasRangerCompanion(character);

        return {
            isRanger,
            level: character.level,
            edgeName,
            hasEdge,
            activePreyCount,
            hasCompanion,
            totalFeats: getRangerFeatCount(character),
        };
    }, [character, language]);

    // Get edge info
    const edgeInfo = useMemo(() => {
        const edge = getHuntersEdge(character);
        if (!edge) return null;

        return {
            edge,
            edgeType: getHuntersEdgeType(character),
            description: language === 'it' ? edge.descriptionIt || edge.description : edge.description,
            benefits: language === 'it' ? edge.benefitsIt : edge.benefits,
            masterful: language === 'it' ? edge.masterfulIt : edge.masterful,
        };
    }, [character, language]);

    // Get prey info
    const preyInfo = useMemo(() => {
        const huntPreyState = getHuntPreyState(character);
        const huntedPrey = getHuntedPrey(character);
        const maxPreyCount = getMaxPrey(character);

        return {
            hasHuntPrey: huntPreyState !== undefined,
            activePrey: huntedPrey.filter(p => p.isHunted),
            maxPrey: maxPreyCount,
        };
    }, [character]);

    const favoredTerrain = useMemo(() => getFavoredTerrain(character), [character]);

    // Get companion info
    const companionInfo = useMemo(() => {
        const companion = getRangerCompanion(character);
        const hasCompanion = hasRangerCompanion(character);
        const hasCompanionFeat = hasRangerAnimalCompanionFeat(character);

        return {
            hasCompanionFeat,
            companion,
            hasCompanion,
        };
    }, [character]);

    // Get feats by category
    const featsByCategory = useMemo(() => {
        return {
            companion: getCompanionFeats(character),
            huntPrey: getHuntPreyFeats(character),
            warden: getWardenFeats(character),
            snare: getSnareFeats(character),
            monsterHunter: getMonsterHunterFeats(character),
        };
    }, [character]);

    const snareEntries = useMemo(() => getPreparedSnareEntries(character), [character]);
    const powerfulSnareDC = useMemo(() => (hasPowerfulSnaresActive(character) ? getRangerClassDC(character) : undefined), [character]);
    const masterfulCompanion = useMemo(() => getMasterfulCompanionBenefit(character), [character]);
    const companionPrey = useMemo(() => getCompanionHuntPreyBenefit(character), [character]);
    const effectiveEdgeType = useMemo(() => getEffectiveEdgeType(character), [character]);
    const edgeLabel = (e: AlternateEdge | string) => { const d = HUNTERS_EDGES[e as keyof typeof HUNTERS_EDGES]; return d ? (language === 'it' ? d.nameIt : d.name) : e; };
    const SKILL_NAMES: Record<string, [string, string]> = { deception: ['Deception', 'Inganno'], intimidation: ['Intimidation', 'Intimidazione'], stealth: ['Stealth', 'Furtività'] };
    const masterfulCompanionLines = (): string[] => {
        const b = masterfulCompanion;
        if (!b) return [];
        if (b.flurry) return [b.flurry.eligible ? t('ranger.masterfulCompanion.flurry.yes') : t('ranger.masterfulCompanion.flurry.no').replace('{rank}', language === 'it' && t(`proficiency.${b.flurry.attackRank}`) !== `proficiency.${b.flurry.attackRank}` ? t(`proficiency.${b.flurry.attackRank}`) : b.flurry.attackRank)];
        if (b.outwit) {
            const skills = b.outwit.skills.map(sk => `${SKILL_NAMES[sk.id]?.[language === 'it' ? 1 : 0] ?? sk.id} +${sk.bonus}`).join(', ');
            return [t('ranger.masterfulCompanion.outwit').replace('{skills}', skills).replace('{ac}', String(b.outwit.ac))];
        }
        if (b.precision) {
            const third = b.precision.third ? t('ranger.masterfulCompanion.precision.third').replace('{third}', b.precision.third) : '';
            return [t('ranger.masterfulCompanion.precision').replace('{second}', b.precision.second).replace('{third}', third)];
        }
        return [];
    };

    // Animal Companion: the companion gains the Hunt Prey action's benefits and the benefit of the hunter's edge (numbers only: it has no rolls here)
    const companionPreyLines = (): string[] => {
        const b = companionPrey;
        if (!b) return [];
        const lines = [t('ranger.companionPrey.huntPrey').replace('{bonus}', String(b.seekTrack))];
        if (b.flurry) lines.push(t('ranger.companionPrey.flurry').replace('{second}', String(b.flurry.second)).replace('{secondAgile}', String(b.flurry.secondAgile)).replace('{third}', String(b.flurry.third)).replace('{thirdAgile}', String(b.flurry.thirdAgile)));
        else if (b.outwit) lines.push(t('ranger.companionPrey.outwit').replace('{bonus}', String(b.outwit.skillBonus)).replace('{ac}', String(b.outwit.ac)));
        else if (b.precision) lines.push(t('ranger.companionPrey.precision').replace('{dice}', b.precision.first));
        else lines.push(t('ranger.companionPrey.vindication'));
        return lines;
    };

    if (!isOpen) return null;

    return (
        <DetailModal isOpen={isOpen} onClose={onClose} title="Ranger">
            <div className="ranger-modal">
                {/* Tab Navigation */}
                <div className="modal-tabs">
                    <button
                        className={`ranger-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="bow" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`ranger-tab ${activeTab === 'edge' ? 'active' : ''}`}
                        onClick={() => setActiveTab('edge')}
                    >
                        <Icon name="target" /> {t('ranger.edge.tab')}
                    </button>
                    <button
                        className={`ranger-tab ${activeTab === 'companion' ? 'active' : ''}`}
                        onClick={() => setActiveTab('companion')}
                        disabled={!companionInfo.hasCompanion && !companionInfo.hasCompanionFeat}
                    >
                        <Icon name="animal-companion" /> {language === 'it' ? 'Compagno' : 'Companion'}
                        {companionInfo.companion && (
                            <span className="badge">({language === 'it' ? companionInfo.companion.template.nameIt : companionInfo.companion.template.name})</span>
                        )}
                    </button>
                    <button
                        className={`ranger-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        <div className="ranger-overview">
                            <h3 className="section-title">
                                {language === 'it' ? 'Panoramica Ranger' : 'Ranger Overview'}
                            </h3>

                            {/* Hunter's Edge */}
                            {edgeInfo && (
                                <div className="edge-summary">
                                    <h4 className="subsection-title">
                                        {t('ranger.edge.tab')}
                                    </h4>
                                    <p className="edge-name">{language === 'it' ? `${edgeInfo.edge.nameIt} (${edgeInfo.edge.name})` : edgeInfo.edge.name}</p>
                                    <p className="edge-description">{edgeInfo.description}</p>
                                    <div className="edge-benefits">
                                        <strong>{language === 'it' ? 'Benefici:' : 'Benefits:'}</strong>
                                        <ul>
                                            {edgeInfo.benefits.map((benefit, i) => (
                                                <li key={i}>{benefit}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            )}

                            {/* Hunt Prey */}
                            {preyInfo.hasHuntPrey && (
                                <div className="prey-summary">
                                    <h4 className="subsection-title">
                                        {language === 'it' ? 'Cacciare la Preda' : 'Hunt Prey'}
                                    </h4>
                                    <p>
                                        {t('ranger.prey.active')} {preyInfo.activePrey.length}/{preyInfo.maxPrey}
                                    </p>
                                    <ul className="prey-list">
                                        {preyInfo.activePrey.map(p => (
                                            <li key={p.targetId}>
                                                {p.targetName}{' '}
                                                <button type="button" onClick={() => onCharacterUpdate(removePrey(character, p.targetId))}>
                                                    {t('ranger.prey.remove')}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                    <input
                                        type="text"
                                        value={newPreyName}
                                        placeholder={t('ranger.prey.name')}
                                        onChange={e => setNewPreyName(e.target.value)}
                                    />{' '}
                                    <button
                                        type="button"
                                        onClick={() => { onCharacterUpdate(addPrey(character, newPreyName)); setNewPreyName(''); }}
                                    >
                                        {t('ranger.prey.add')}
                                    </button>
                                    <p className="edge-description">{t('ranger.prey.hint')}</p>
                                </div>
                            )}

                            {/* Favored Terrain */}
                            {favoredTerrain && (
                                <div className="terrain-summary">
                                    <h4 className="subsection-title">{t('ranger.terrain.title')}</h4>
                                    <p>{t(`ranger.terrain.${favoredTerrain}`)}</p>
                                    <p className="edge-description">{t('ranger.terrain.hint')}</p>
                                    {rangerInfo.level >= 11 && <p className="edge-description">{t(`ranger.terrain.journey.${favoredTerrain}`)}</p>}
                                </div>
                            )}

                            {/* Animal Companion */}
                            {companionInfo.hasCompanion && (
                                <div className="companion-summary">
                                    <h4 className="subsection-title">
                                        {language === 'it' ? 'Compagno Animale' : 'Animal Companion'}
                                    </h4>
                                    <p className="companion-name">{language === 'it' ? companionInfo.companion?.template.nameIt : companionInfo.companion?.template.name}</p>
                                    <p>
                                        {t('pets.hp')}: {companionInfo.companion?.hitPoints.current} / {companionInfo.companion?.hitPoints.max}
                                        {' · '}{t('pets.ac')}: {companionInfo.companion?.combat.armorClass}
                                    </p>
                                    <p>
                                        {t('companion.stage')}: {companionInfo.companion && t(`companion.stage.${companionInfo.companion.stage}`)}
                                    </p>
                                </div>
                            )}

                            {/* Prepared snares */}
                            {snareEntries.length > 0 && (
                                <div className="snares-summary">
                                    <h4 className="subsection-title">{t('snares.preparedDaily')}</h4>
                                    {snareEntries.map(e => (
                                        <p key={e.entry}>
                                            {t(e.entry === 'snareSpecialist' ? 'snares.entrySnareSpecialist' : 'snares.entrySnarecrafter')}: {e.slots}
                                        </p>
                                    ))}
                                    <p className="edge-description">{t('snares.preparedHint')}</p>
                                    {powerfulSnareDC !== undefined && (
                                        <p className="edge-description">{t('ranger.snares.dc').replace('{dc}', String(powerfulSnareDC))}</p>
                                    )}
                                </div>
                            )}

                            {/* Total Feats */}
                            <div className="feats-summary">
                                <h4 className="subsection-title">
                                    {language === 'it' ? 'Talenti' : 'Feats'}
                                </h4>
                                <p>
                                    {t('ranger.feats.total')}: {rangerInfo.totalFeats}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Hunter's Edge Tab */}
                {activeTab === 'edge' && !edgeInfo && (
                    <div className="edge-tab">
                        <p className="edge-description">{t('ranger.edge.none')}</p>
                    </div>
                )}
                {activeTab === 'edge' && edgeInfo && (
                    <div className="edge-tab">
                        <div className="edge-details">
                            <h4 className="subsection-title">{language === 'it' ? edgeInfo.edge.nameIt || edgeInfo.edge.name : edgeInfo.edge.name}</h4>
                            <p className="edge-description-full">
                                {language === 'it' ? edgeInfo.edge.descriptionIt || edgeInfo.edge.description : edgeInfo.edge.description}
                            </p>


                            {/* Benefits */}
                            <div className="edge-benefits-full">
                                <h5>{language === 'it' ? 'Benefici' : 'Benefits'}:</h5>
                                <ul>
                                    {edgeInfo.benefits.map((benefit, i) => (
                                        <li key={i}>{benefit}</li>
                                    ))}
                                </ul>
                            </div>

                            {/* Masterful Hunter (level 17) */}
                            <div className="edge-ability">
                                <h5>{t('ranger.edge.masterful')}:</h5>
                                <p>{edgeInfo.masterful}</p>
                            </div>

                            {/* Manifold Edge (level 18): alternate edge for this Hunt Prey */}
                            {hasManifoldEdgeActive(character) && (
                                <div className="edge-ability">
                                    <h5>{t('ranger.manifold.title')}:</h5>
                                    <p>{t('ranger.manifold.hint')}</p>
                                    <select
                                        value={character.rangerManifoldEdge && character.rangerManifoldEdge !== edgeInfo.edgeType ? character.rangerManifoldEdge : ''}
                                        onChange={e => onCharacterUpdate(setManifoldEdge(character, (e.target.value || undefined) as AlternateEdge | undefined))}
                                    >
                                        <option value="">{t('ranger.manifold.base')}</option>
                                        {ALTERNATE_EDGES.filter(e => e !== edgeInfo.edgeType).map(e => (
                                            <option key={e} value={e}>{edgeLabel(e)}</option>
                                        ))}
                                    </select>
                                    {effectiveEdgeType && effectiveEdgeType !== edgeInfo.edgeType && (
                                        <p>{t('ranger.manifold.active').replace('{edge}', edgeLabel(effectiveEdgeType))}</p>
                                    )}
                                </div>
                            )}

                            {/* Animal Companion: Hunt Prey and the edge, on the companion */}
                            {companionPrey && (
                                <div className="edge-ability">
                                    <h5>{t('ranger.companionPrey.title')}:</h5>
                                    <p>{t('ranger.companionPrey.intro')}</p>
                                    <ul>{companionPreyLines().map((l, i) => <li key={i}>{l}</li>)}</ul>
                                </div>
                            )}

                            {/* Masterful Companion (level 18) */}
                            {masterfulCompanion && (
                                <div className="edge-ability">
                                    <h5>{t('ranger.masterfulCompanion.title')}:</h5>
                                    <p>{t('ranger.masterfulCompanion.intro')}</p>
                                    <ul>{masterfulCompanionLines().map((l, i) => <li key={i}>{l}</li>)}</ul>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Companion Tab */}
                {activeTab === 'companion' && (
                    <ClassCompanionPanel character={character} onCharacterUpdate={onCharacterUpdate} source="ranger" />
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feat-categories">
                            {/* Animal Feature (spell) for Animal Strength */}
                            {hasAnimalStrengthActive(character) && (
                                <div className="feat-category">
                                    <h5 className="category-title">{t('ranger.animalFeature.title')}</h5>
                                    {(['claws', 'jaws'] as AnimalFeatureKind[]).map(kind => (
                                        <label key={kind} style={{ display: 'block' }}>
                                            <input
                                                type="checkbox"
                                                checked={isAnimalFeatureOn(character, kind)}
                                                onChange={e => onCharacterUpdate(setAnimalFeature(character, kind, e.target.checked))}
                                            />{' '}
                                            {t(`ranger.animalFeature.${kind}`)}
                                        </label>
                                    ))}
                                    <label style={{ display: 'block', marginTop: 6 }}>
                                        {t('ranger.animalFeature.runesFrom')}{' '}
                                        <select
                                            value={character.rangerAnimalStrengthWeapon ?? ''}
                                            onChange={e => onCharacterUpdate(setAnimalStrengthWeapon(character, e.target.value || undefined))}
                                        >
                                            <option value="">{t('ranger.animalFeature.noRunes')}</option>
                                            {getInventoryEntryOptions(getAnimalStrengthRuneSources(character).map(src => src.item), language).map(o => (
                                                <option key={o.value} value={o.value}>{o.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <p className="edge-description">{t('ranger.animalFeature.hint')}</p>
                                </div>
                            )}

                            {/* Hunt Prey Feats */}
                            {featsByCategory.huntPrey.length > 0 && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Cacciare la Preda' : 'Hunt Prey Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {featsByCategory.huntPrey.map(featId => (
                                            <div key={featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(featId)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Companion Feats */}
                            {featsByCategory.companion.length > 0 && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Compagno' : 'Companion Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {featsByCategory.companion.map(featId => (
                                            <div key={featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(featId)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Warden Feats */}
                            {featsByCategory.warden.length > 0 && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Guardiano' : 'Warden Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {featsByCategory.warden.map(featId => (
                                            <div key={featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(featId)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Snare Feats */}
                            {featsByCategory.snare.length > 0 && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Trappola' : 'Snare Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {featsByCategory.snare.map(featId => (
                                            <div key={featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(featId)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Monster Hunter Feats */}
                            {featsByCategory.monsterHunter.length > 0 && (
                                <div className="feat-category">
                                    <h5 className="category-title">
                                        {language === 'it' ? 'Talenti Cacciatore di Mostri' : 'Monster Hunter Feats'}
                                    </h5>
                                    <div className="feat-grid">
                                        {featsByCategory.monsterHunter.map(featId => (
                                            <div key={featId} className="feat-card">
                                                <span className="feat-name">{formatFeatName(featId)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
