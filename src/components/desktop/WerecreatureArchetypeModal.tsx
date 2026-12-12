import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Werecreature Archetype Management Modal
 * Provides UI for managing Werecreature archetype dedication feats
 * For characters who have taken Werecreature Dedication
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedFeatName, useLocalizedName, capitalizeFirst, useLocalizedDescription } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import '../../styles/werecreature-archetype-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getArchetypeType,
    getArchetypeSummary,
    changeShape,
    hasWerecreatureDedication,
    hasBeastkinResilience,
    hasRapidHybridization,
    hasWingsOfTheMoon,
    hasDireGrowth,
    hasFeralSenses,
    hasUndyingBeast,
    getCurrentForm,
    getAllWerecreatureTypes,
    getArchetypeFeatLevel,
} from '../../utils/werecreatureArchetype';
import { type WerecreatureTypeData, type ChangeShapeForm } from '../../utils/werecreatureArchetype';
import { DamageTypeIcon } from '../common/DamageFormula';

// Helper function to get display speed bonuses from a type (handles union type)
function getDisplaySpeedBonuses(type: WerecreatureTypeData): { land?: number; swim?: number; fly?: number } {
    const bonuses = type.speedBonuses;
    // Check if it's the wereshark with form-specific speeds
    if ('hybrid' in bonuses && 'animal' in bonuses) {
        // For wereshark, show hybrid speeds (most commonly used)
        return bonuses.hybrid;
    }
    // Otherwise, it's the simple object
    return bonuses;
}

interface WerecreatureArchetypeModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'type' | 'transformation' | 'feats';

export const WerecreatureArchetypeModal: React.FC<WerecreatureArchetypeModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const fn = useLocalizedFeatName();
    const ld = useLocalizedDescription();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get archetype state
    const werecreatureType = useMemo(() => getArchetypeType(character), [character]);
    const summary = useMemo(() => getArchetypeSummary(character), [character]);

    // Check for archetype feats
    const hasDedication = useMemo(() => hasWerecreatureDedication(character), [character]);
    const hasBeastkin = useMemo(() => hasBeastkinResilience(character), [character]);
    const hasRapid = useMemo(() => hasRapidHybridization(character), [character]);
    const hasWings = useMemo(() => hasWingsOfTheMoon(character), [character]);
    const hasDire = useMemo(() => hasDireGrowth(character), [character]);
    const hasFeral = useMemo(() => hasFeralSenses(character), [character]);
    const hasUndying = useMemo(() => hasUndyingBeast(character), [character]);

    // Count archetype feats
    const archetypeFeatCount = useMemo(() => {
        let count = 0;
        if (hasDedication) count++;
        if (hasBeastkin) count++;
        if (hasRapid) count++;
        if (hasWings) count++;
        if (hasDire) count++;
        if (hasFeral) count++;
        if (hasUndying) count++;
        return count;
    }, [hasDedication, hasBeastkin, hasRapid, hasWings, hasDire, hasFeral, hasUndying]);

    // All werecreature types
    const allTypes = useMemo(() => getAllWerecreatureTypes(), []);

    // Current form
    const currentForm = useMemo(() => getCurrentForm(character), [character]);

    // Handle type selection

    // Handle form change
    const handleChangeForm = (form: ChangeShapeForm) => {
        const updated = changeShape(character, form);
        onCharacterUpdate(updated);
    };

    const formName = (form: ChangeShapeForm) => {
        if (language === 'it') {
            return form === 'humanoid' ? 'Umanoide' : form === 'animal' ? 'Animale' : 'Ibrido';
        }
        return form;
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Archetipo Creatura Mutaforma' : 'Werecreature Archetype'}
            subtitle={
                activeTab === 'overview'
                    ? (hasDedication
                        ? language === 'it' ? 'Dedizione acquisita' : 'Dedication Taken'
                        : language === 'it' ? 'Nessuna Dedizione' : 'No Dedication')
                    : activeTab === 'type'
                        ? language === 'it' ? 'Tipo di Creatura Mutaforma' : 'Werecreature Type'
                        : activeTab === 'transformation'
                            ? language === 'it' ? 'Trasformazione' : 'Transformation'
                            : `${language === 'it' ? 'Talenti Archetipo' : 'Archetype Feats'} (${archetypeFeatCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="werecreature-archetype-modal-content">
                <PlanChoiceSummary character={character} featSlugs={['werecreature-dedication']} />
                {/* Tab Navigation */}
                <div className="werecreature-archetype-tabs">
                    <button
                        className={`werecreature-archetype-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="wolf" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`werecreature-archetype-tab ${activeTab === 'type' ? 'active' : ''}`}
                        onClick={() => setActiveTab('type')}
                    >
                        <Icon name="paw" /> {language === 'it' ? 'Tipo' : 'Type'}
                        {werecreatureType && <span className="badge">({ln(werecreatureType)})</span>}
                    </button>
                    <button
                        className={`werecreature-archetype-tab ${activeTab === 'transformation' ? 'active' : ''}`}
                        onClick={() => setActiveTab('transformation')}
                    >
                        <Icon name="full-moon" /> {language === 'it' ? 'Trasformazione' : 'Transformation'}
                        <span className="badge">({formName(currentForm)})</span>
                    </button>
                    <button
                        className={`werecreature-archetype-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({archetypeFeatCount})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="archetype-info">
                        <h2 className="section-title">
                            {language === 'it' ? 'Archetipo Creatura Mutaforma' : 'Werecreature Archetype'}
                        </h2>
                        <p className="archetype-description">
                            {language === 'it'
                                ? 'L\'archetipo Creatura Mutaforma permette ai personaggi di trasformarsi in bestie, con tre forme (umanoide, animale, ibrido), una debolezza all\'argento, e abilità uniche per tipo.'
                                : 'The Werecreature archetype allows characters to transform into beasts, with three forms (humanoid, animal, hybrid), a silver weakness, and unique abilities by type.'
                            }
                        </p>

                        {hasDedication && (
                            <>
                                {werecreatureType && (
                                    <div className="type-display">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Tuo Tipo' : 'Your Type'}: {ln(werecreatureType)}
                                        </h3>
                                        <p className="type-description">{ld(werecreatureType)}</p>
                                        <p className="type-animal">
                                            <strong>{language === 'it' ? 'Forma Animale' : 'Animal Form'}:</strong> {ln({ name: werecreatureType.animalName, nameIt: werecreatureType.animalNameIt })}
                                        </p>
                                    </div>
                                )}

                                <div className="weakness-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Debolezza all\'Argento' : 'Silver Weakness'}
                                    </h3>
                                    <div className="weakness-value">
                                        {summary.silverWeakness > 0 ? `-${summary.silverWeakness}` : language === 'it' ? 'Nessuna' : 'None'}
                                        {summary.silverWeakness > 0 && <span> {language === 'it' ? 'danno' : 'damage'}</span>}
                                    </div>
                                    {hasBeastkin && (
                                        <p className="weakness-note">
                                            <small>({language === 'it' ? 'Annullata da' : 'Negated by'} {fn('Beastkin Resilience')})</small>
                                        </p>
                                    )}
                                </div>

                                <div className="form-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Forma Corrente' : 'Current Form'}
                                    </h3>
                                    <div className="form-value">{formName(summary.currentForm)}</div>
                                </div>

                                <div className="feats-display">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Talenti Archetipo' : 'Archetype Feats'}
                                    </h3>
                                    <ul>
                                        {summary.feats.map((feat, idx) => (
                                            <li key={idx} className="feat-item">{fn(feat)}</li>
                                        ))}
                                    </ul>
                                </div>
                            </>
                        )}

                        {!hasDedication && (
                            <div className="no-dedication">
                                <p>
                                    {language === 'it'
                                        ? 'Non hai preso il talento Dedizione della Creatura Mutaforma. Prendi quel talento per sbloccare le abilità dell\'archetipo.'
                                        : 'You have not taken the Werecreature Dedication feat. Take that feat to unlock archetype abilities.'
                                    }
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Type Tab */}
                {activeTab === 'type' && (
                    <div className="type-selection">
                        <h2 className="section-title">
                            {language === 'it' ? 'Selezione Tipo di Creatura Mutaforma' : 'Werecreature Type Selection'}
                        </h2>

                        {hasDedication ? (
                            <>
                                {werecreatureType && (
                                    <div className="current-type">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Tipo Selezionato' : 'Selected Type'}
                                        </h3>
                                        <div className="type-card selected">
                                            <h4 className="type-name">{ln(werecreatureType)}</h4>
                                            <p className="type-desc">{ld(werecreatureType)}</p>
                                            <p className="type-animal">
                                                <small>{language === 'it' ? 'Forma Animale' : 'Animal Form'}: {ln({ name: werecreatureType.animalName, nameIt: werecreatureType.animalNameIt })}</small>
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="all-types">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Tutti i Tipi' : 'All Types'}
                                    </h3>
                                    <div className="type-grid">
                                        {allTypes.map(type => {
                                            const displaySpeeds = getDisplaySpeedBonuses(type);
                                            return (
                                                <div
                                                    key={type.id}
                                                    className={`type-card ${werecreatureType?.id === type.id ? 'selected' : ''}`}
                                                >
                                                    <h4 className="type-name">{ln(type)}</h4>
                                                    <p className="type-desc">{ld(type)}</p>
                                                    <p className="type-animal">
                                                        <small>{language === 'it' ? 'Animale' : 'Animal'}: {ln({ name: type.animalName, nameIt: type.animalNameIt })}</small>
                                                    </p>
                                                    {displaySpeeds.land && (
                                                        <p className="type-speed">
                                                            <small><Icon name="run" /> {formatDistance(displaySpeeds.land, language)} {language === 'it' ? 'terra' : 'land'}</small>
                                                        </p>
                                                    )}
                                                    {displaySpeeds.swim && (
                                                        <p className="type-speed">
                                                            <small><Icon name="swim" /> {formatDistance(displaySpeeds.swim, language)} {language === 'it' ? 'nuoto' : 'swim'}</small>
                                                        </p>
                                                    )}
                                                    {displaySpeeds.fly && (
                                                        <p className="type-speed">
                                                            <small><Icon name="fly" /> {formatDistance(displaySpeeds.fly, language)} {language === 'it' ? 'volo' : 'fly'}</small>
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione della Creatura Mutaforma per selezionare un tipo.'
                                    : 'You must take the Werecreature Dedication feat first to select a type.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Transformation Tab */}
                {activeTab === 'transformation' && (
                    <div className="transformation-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Cambiare Forma' : 'Change Shape'}
                        </h2>

                        {hasDedication ? (
                            <>
                                <div className="form-selection">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Cambia Forma' : 'Change Form'}
                                    </h3>
                                    <div className="form-buttons">
                                        <button
                                            className={`form-btn ${currentForm === 'humanoid' ? 'active' : ''}`}
                                            onClick={() => handleChangeForm('humanoid')}
                                        >
                                            <Icon name="humanoid" /> {language === 'it' ? 'Umanoide' : 'Humanoid'}
                                        </button>
                                        <button
                                            className={`form-btn ${currentForm === 'animal' ? 'active' : ''}`}
                                            onClick={() => handleChangeForm('animal')}
                                        >
                                            <Icon name="paw" /> {language === 'it' ? 'Animale' : 'Animal'}
                                        </button>
                                        <button
                                            className={`form-btn ${currentForm === 'hybrid' ? 'active' : ''}`}
                                            onClick={() => handleChangeForm('hybrid')}
                                        >
                                            <Icon name="hybrid" /> {language === 'it' ? 'Ibrido' : 'Hybrid'}
                                        </button>
                                    </div>
                                </div>

                                {currentForm !== 'humanoid' && (
                                    <div className="form-abilities">
                                        <h3 className="subsection-title">
                                            {language === 'it' ? 'Abilità Forma Corrente' : 'Current Form Abilities'}
                                        </h3>

                                        {summary.speedBonuses.land && (
                                            <div className="speed-bonus">
                                                <span className="speed-label">{language === 'it' ? 'Velocità Terra:' : 'Land Speed:'}</span>
                                                <span className="speed-value">{formatDistance(summary.speedBonuses.land, language)}</span>
                                            </div>
                                        )}
                                        {summary.speedBonuses.swim && (
                                            <div className="speed-bonus">
                                                <span className="speed-label">{language === 'it' ? 'Velocità Nuoto:' : 'Swim Speed:'}</span>
                                                <span className="speed-value">{formatDistance(summary.speedBonuses.swim, language)}</span>
                                            </div>
                                        )}
                                        {summary.speedBonuses.fly && (
                                            <div className="speed-bonus">
                                                <span className="speed-label">{language === 'it' ? 'Velocità Volo:' : 'Fly Speed:'}</span>
                                                <span className="speed-value">{formatDistance(summary.speedBonuses.fly, language)}</span>
                                            </div>
                                        )}

                                        {summary.unarmedStrikes.length > 0 && (
                                            <div className="unarmed-strikes">
                                                <h4 className="subsection-title">
                                                    {language === 'it' ? 'Attacchi a Mani Nude' : 'Unarmed Strikes'}
                                                </h4>
                                                {summary.unarmedStrikes.map((strike, idx) => (
                                                    <div key={idx} className="unarmed-strike">
                                                        <span className="strike-name">{ln(strike)}</span>
                                                        <span className="strike-damage">{strike.damage}</span>
                                                        <span className="strike-type"><DamageTypeIcon type={strike.damageType} language={language} /></span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="transformation-info">
                                    <h3 className="subsection-title">
                                        {language === 'it' ? 'Informazioni Trasformazione' : 'Transformation Info'}
                                    </h3>
                                    <p>
                                        {language === 'it'
                                            ? 'Usando Cambiare Forma, puoi trasformarti tra umanoide, animale e forma ibrida. Nella forma animale e ibrida, guadagni velocità, attacchi a mani nude e altri benefici del tuo tipo di creatura mutaforma.'
                                            : 'Using Change Shape, you can transform between humanoid, animal, and hybrid forms. In animal and hybrid forms, you gain speed, unarmed attacks, and other benefits of your werecreature type.'
                                        }
                                    </p>
                                    <p>
                                        <strong>{language === 'it' ? 'Luna Piena:' : 'Full Moon:'}</strong> {language === 'it' ? 'Durante la luna piena, sei automaticamente trasformato in forma ibrida e non puoi volontariamente cambiare forma fino all\'alba.' : 'On the night of the full moon, you automatically assume hybrid form and cannot voluntarily change shape until sunrise.'}
                                    </p>
                                </div>
                            </>
                        ) : (
                            <p className="no-dedication">
                                {language === 'it'
                                    ? 'Devi prima prendere il talento Dedizione della Creatura Mutaforma per usare Cambiare Forma.'
                                    : 'You must take the Werecreature Dedication feat first to use Change Shape.'
                                }
                            </p>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Archetipo Creatura Mutaforma' : 'Werecreature Archetype Feats'}
                            <span className="feat-count">({archetypeFeatCount})</span>
                        </h2>

                        {archetypeFeatCount > 0 ? (
                            <div className="feat-list">
                                {hasDedication && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Werecreature Dedication')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Werecreature Dedication')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Scegli un tipo di creatura mutaforma. Ottieni Cambiare Forma, il talento Robustezza, e una debolezza all\'argento.'
                                                : 'Choose a werecreature type. Gain Change Shape, the Toughness feat, and a silver weakness.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasBeastkin && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Beastkin Resilience')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Beastkin Resilience')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Annulla la tua debolezza all\'argento e guadagni benefici speciali nella tua forma animale.'
                                                : 'Negate your silver weakness and gain special benefits in your animal form.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasRapid && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Rapid Hybridization')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Rapid Hybridization')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Innesco: tiri l\'iniziativa. Usi Cambiare Forma per assumere la tua forma ibrida.'
                                                : 'Trigger: you roll initiative. You use Change Shape to enter your hybrid shape.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasWings && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Wings of the Moon')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Wings of the Moon')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Guadagni velocità di volo nella tua forma ibrida durante la notte.'
                                                : 'Gain fly speed in your hybrid form during the night.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasDire && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Dire Growth')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Dire Growth')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'La tua forma animale e ibrida diventa grande invece che media.'
                                                : 'Your animal and hybrid forms become Large instead of Medium.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasFeral && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Feral Senses')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Feral Senses')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Guadagni imprecisione e olfatto nelle tue forme animali e ibride.'
                                                : 'Gain imprecise sense and scent in your animal and hybrid forms.'
                                            }
                                        </p>
                                    </div>
                                )}
                                {hasUndying && (
                                    <div className="feat-card">
                                        <div className="feat-header">
                                            <h4 className="feat-name">{fn('Undying Beast')}</h4>
                                            <span className="feat-level">{t('character.level')} {getArchetypeFeatLevel('Undying Beast')}</span>
                                        </div>
                                        <p className="feat-description">
                                            {language === 'it'
                                                ? 'Quando sei trasformato e stai morendo, ritorni a 1 PF invece di morire.'
                                                : 'When you are transformed and dying, you return to 1 HP instead of dying.'
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento archetipo Creatura Mutaforma selezionato.'
                                    : 'No Werecreature archetype feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
