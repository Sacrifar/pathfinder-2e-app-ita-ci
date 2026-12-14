import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Sorcerer Class Management Modal
 * Provides UI for managing bloodline, bloodline spells, and Sorcerer-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import '../../styles/sorcerer-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { CLASS_SPECIALIZATIONS_BY_NAME, ClassSpecialization } from '../../data/classSpecializations';
import { getSpells } from '../../data/pf2e-loader';
import { skills as skillData } from '../../data/skills';
import { normalizeBloodlineId } from '../../data/spellSlotProgression';
import { getBloodMagic, getBloodlineTradition, getBloodlineSkillIds } from '../../utils/sorcererBloodlineInfo';
import { getSorcererGiftSpells, getSorcererBloodlineFocusSpells } from '../../utils/sorcererBloodlineSpells';
import { hasArcaneSchoolSpell } from '../../utils/sorcererSimpleFeats';
import { getClassExemplar, getClassExemplarTradition } from '../../utils/bloodlineSkills';
import { getKnownBloodMagicEffects, getChosenBloodMagicEffect, setBloodMagicChoice, canUseSecondBloodMagic, hasBloodAscendancy, getSecondBloodMagicEffect, setSecondBloodMagicChoice } from '../../utils/sorcererBloodMagicEffects';
import { Icon } from '../common/Icon';

interface SorcererModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'bloodline' | 'spells' | 'feats';

export const SorcererModal: React.FC<SorcererModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const ld = useLocalizedDescription();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // The 18 Remaster bloodlines, same source as the class specialization picker
    const allBloodlines: ClassSpecialization[] = useMemo(
        () => CLASS_SPECIALIZATIONS_BY_NAME['Sorcerer']?.[0]?.options ?? [], []);
    // Resolve the saved specialization ('bloodline_angelic', 'bloodline-angelic' or a bare slug)
    const bloodlineInfo = useMemo(() => {
        const id = normalizeBloodlineId(character.classSpecializationId);
        return id ? allBloodlines.find(b => b.id === id) ?? null : null;
    }, [character.classSpecializationId, allBloodlines]);
    const bloodline = bloodlineInfo ? bloodlineInfo.id.replace(/^bloodline_/, '') : null;

    // Spells: the same functions recalculation uses (sorcerous gifts + bloodline focus spells)
    const bloodlineSpells = useMemo(() => {
        const byId = new Map(getSpells().map(sp => [sp.id, sp]));
        const gifts = getSorcererGiftSpells(character).map(g => ({ ...g, focus: false }));
        const focus = getSorcererBloodlineFocusSpells(character).map(id => ({ spellId: id, rank: 0, focus: true }));
        return [...gifts, ...focus].map(g => ({ ...g, spell: byId.get(g.spellId) })).filter(g => g.spell);
    }, [character]);

    const TRADITION_IT: Record<string, string> = { arcane: 'Arcana', divine: 'Divina', occult: 'Occulta', primal: 'Primordiale' };
    const tradition = bloodline ? getBloodlineTradition(bloodline, getClassExemplarTradition(character)) : undefined;
    const bloodlineSkillLabels = bloodline
        ? getBloodlineSkillIds(bloodline, getClassExemplar(character)).map(id => {
            const sk = skillData.find(x => x.id === id);
            return sk ? (language === 'it' ? sk.nameIt : sk.name) : id;
        })
        : [];
    const bloodMagic = useMemo(() => (bloodline ? getBloodMagic(bloodline) : null), [bloodline]);
    // Blood Magic: one effect at a time among the known ones (bloodline(s) + feats that give one); the choice is sheet state (`blood-magic:<key>`)
    const bloodMagicEffects = useMemo(() => getKnownBloodMagicEffects(character), [character]);
    const chosenBloodMagic = getChosenBloodMagicEffect(character);
    // No valid stored choice: the primary bloodline's effect is the one in use (also with Crossblooded: the secondary one is offered only when chosen)
    const defaultBloodMagicKey = bloodMagicEffects[0]?.key;
    // Blood Sovereignty / Blood Ascendancy: a second, different effect at the same time (sheet state `second-blood-magic:<key>`)
    const secondAllowed = canUseSecondBloodMagic(character);
    const secondBloodMagic = getSecondBloodMagicEffect(character);
    const firstBloodMagicKey = (chosenBloodMagic ?? bloodMagicEffects[0])?.key;

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Stregonesco' : 'Sorcerer Management'}
            subtitle={
                activeTab === 'overview'
                    ? (bloodlineInfo
                        ? ln(bloodlineInfo)
                        : t('sorcerer.selectBloodline'))
                    : activeTab === 'bloodline'
                        ? t('sorcerer.bloodlineAndAbilities')
                        : activeTab === 'spells'
                            ? t('sorcerer.bloodlineSpells')
                            : language === 'it' ? 'Talenti Stregoneschi' : 'Sorcerer Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="sorcerer-modal-content">
                {/* Tab Navigation */}
                <div className="sorcerer-tabs">
                    <button
                        className={`sorcerer-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`sorcerer-tab ${activeTab === 'bloodline' ? 'active' : ''}`}
                        onClick={() => setActiveTab('bloodline')}
                    >
                        <Icon name="bloodline" /> {t('sorcerer.bloodline')}
                        {bloodlineInfo && (
                            <span className="badge">({ln(bloodlineInfo)})</span>
                        )}
                    </button>
                    <button
                        className={`sorcerer-tab ${activeTab === 'spells' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spells')}
                    >
                        <Icon name="spellbook" /> {language === 'it' ? 'Incantesimi' : 'Spells'}
                        {bloodlineSpells.length > 0 && (
                            <span className="badge">({bloodlineSpells.length})</span>
                        )}
                    </button>
                    <button
                        className={`sorcerer-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {!bloodline ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="bloodline" /></div>
                                <p className="empty-state-text">
                                    {t('sorcerer.noBloodlineSelected')}
                                </p>
                                <p className="empty-state-hint">
                                    {t('sorcerer.selectBloodlineHint')}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Bloodline Info */}
                                {bloodlineInfo && (
                                <div className="bloodline-info">
                                    <div className="bloodline-header">
                                        <span className="bloodline-name">
                                            {ln(bloodlineInfo)}
                                        </span>
                                        {tradition ? (
                                            <span className="bloodline-tradition" title={t('sorcerer.tradition')}>
                                                {language === 'it' ? TRADITION_IT[tradition] : tradition}
                                            </span>
                                        ) : (bloodline === 'draconic' && (
                                            <span className="bloodline-tradition">{t('sorcerer.tradition')}: {language === 'it' ? '— Scegli —' : '— Choose —'}</span>
                                        ))}
                                    </div>
                                    <p className="bloodline-description">
                                        {ld(bloodlineInfo)}
                                    </p>
                                    {bloodlineSkillLabels.length > 0 && (
                                        <div className="bloodline-boosts">
                                            <strong>{t('sorcerer.bloodlineSkills')}</strong>
                                            <span>{bloodlineSkillLabels.join(', ')}</span>
                                        </div>
                                    )}
                                    {bloodMagic && (
                                        <div className="bloodline-boosts">
                                            <strong>{t('sorcerer.bloodMagic')}{bloodMagic.title ? ` — ${t(`sorcerer.bloodMagic.${bloodline}.title`)}` : ''}</strong>
                                            <span>{t(`sorcerer.bloodMagic.${bloodline}.text`)}</span>
                                            {language === 'it' && (
                                                <em className="bloodline-source-note">{t('sorcerer.bloodMagicSourceNote')}</em>
                                            )}
                                        </div>
                                    )}
                                    {bloodMagicEffects.length > 1 && (
                                        <fieldset className="blood-magic-choice" aria-label={t('sorcerer.bloodMagicChoose')}>
                                            <legend>{t('sorcerer.bloodMagicChoose')}</legend>
                                            <p className="blood-magic-choice-hint">{t('sorcerer.bloodMagicChooseHint')}</p>
                                            {bloodMagicEffects.map(effect => {
                                                const isPrimary = effect.kind === 'lineage' && effect.key === bloodMagicEffects[0].key;
                                                const slug = effect.key.replace(/^bloodline_/, '');
                                                // Bloodlines whose Blood Magic has no official name (genie, harrow, nymph, phoenix, psychopomp, shadow, wyrmblessed) are labelled by the bloodline
                                                const lineageName = getBloodMagic(slug)?.title
                                                    ? t(`sorcerer.bloodMagic.${slug}.title`)
                                                    : (() => { const bl = allBloodlines.find(b => b.id === effect.key); return bl ? ln(bl) : slug; })();
                                                const title = effect.kind === 'feat'
                                                    ? t(`sorcerer.bloodMagicFeat.${effect.key}.title`)
                                                    : `${isPrimary ? t('sorcerer.bloodMagicLineage') : t('sorcerer.bloodMagicLineageSecondary')}: ${lineageName}`;
                                                const checked = chosenBloodMagic ? chosenBloodMagic.key === effect.key : effect.key === defaultBloodMagicKey;
                                                return (
                                                    <label key={effect.key} className={`blood-magic-option ${checked ? 'selected' : ''}`}>
                                                        <input
                                                            type="radio"
                                                            name="blood-magic-effect"
                                                            checked={checked}
                                                            onChange={() => onCharacterUpdate(setBloodMagicChoice(character, effect.key === defaultBloodMagicKey ? null : effect.key))}
                                                        />
                                                        <span className="blood-magic-option-body">
                                                            <strong>{title}</strong>
                                                            {effect.kind === 'feat' && (
                                                                <span>
                                                                    {t(`sorcerer.bloodMagicFeat.${effect.key}.text`)}
                                                                    {effect.key === 'explosion-of-power' && (
                                                                        ` ${(tradition ? [tradition] : ['arcane', 'divine', 'occult', 'primal'])
                                                                            .map(tr => `${tradition ? '' : `${language === 'it' ? TRADITION_IT[tr] : tr}: `}${t(`sorcerer.bloodMagicExplosionType.${tr}`)}`).join('; ')}.`
                                                                    )}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </fieldset>
                                    )}
                                    {!secondAllowed && hasBloodAscendancy(character) && (
                                        <p className="blood-magic-choice-hint">{t('sorcerer.bloodMagicAscendancyHint')}</p>
                                    )}
                                    {secondAllowed && (
                                        <fieldset className="blood-magic-choice" aria-label={t('sorcerer.bloodMagicSecond')}>
                                            <legend>{t('sorcerer.bloodMagicSecond')}</legend>
                                            <p className="blood-magic-choice-hint">{t('sorcerer.bloodMagicSecondHint')}</p>
                                            <label className={`blood-magic-option ${!secondBloodMagic ? 'selected' : ''}`}>
                                                <input
                                                    type="radio"
                                                    name="blood-magic-second"
                                                    checked={!secondBloodMagic}
                                                    onChange={() => onCharacterUpdate(setSecondBloodMagicChoice(character, null))}
                                                />
                                                <span className="blood-magic-option-body"><strong>{t('sorcerer.bloodMagicSecondNone')}</strong></span>
                                            </label>
                                            {bloodMagicEffects.filter(effect => effect.key !== firstBloodMagicKey).map(effect => {
                                                const slug = effect.key.replace(/^bloodline_/, '');
                                                const title = effect.kind === 'feat'
                                                    ? t(`sorcerer.bloodMagicFeat.${effect.key}.title`)
                                                    : (getBloodMagic(slug)?.title
                                                        ? t(`sorcerer.bloodMagic.${slug}.title`)
                                                        : (() => { const bl = allBloodlines.find(b => b.id === effect.key); return bl ? ln(bl) : slug; })());
                                                const checked = secondBloodMagic?.key === effect.key;
                                                return (
                                                    <label key={effect.key} className={`blood-magic-option ${checked ? 'selected' : ''}`}>
                                                        <input
                                                            type="radio"
                                                            name="blood-magic-second"
                                                            checked={checked}
                                                            onChange={() => onCharacterUpdate(setSecondBloodMagicChoice(character, effect.key))}
                                                        />
                                                        <span className="blood-magic-option-body"><strong>{title}</strong></span>
                                                    </label>
                                                );
                                            })}
                                        </fieldset>
                                    )}
                                </div>
                                )}

                                {/* Sub-choice: Draconic exemplar / Genie type (decides the granted spells at 2nd, 5th, 8th) */}
                                {(bloodline === 'draconic' || bloodline === 'genie') && (
                                    <div className="bloodline-info">
                                        <strong>{bloodline === 'draconic'
                                            ? (language === 'it' ? 'Esemplare Draconico' : 'Draconic Exemplar')
                                            : (language === 'it' ? 'Tipo di Genio' : 'Genie Type')}</strong>
                                        <PlanChoiceSummary character={character} ids={['sorcerer-exemplar']} />
                                    </div>
                                )}

                            </>
                        )}
                    </div>
                )}

                {/* Bloodline Tab */}
                {activeTab === 'bloodline' && (
                    <div className="bloodline-tab">
                        <div className="bloodline-section">
                            <h3><Icon name="bloodline" /> {t('sorcerer.allBloodlines')}</h3>
                            <div className="bloodline-grid">
                                {allBloodlines.map(bl => (
                                    <div
                                        key={bl.id}
                                        className={`bloodline-card ${bloodlineInfo?.id === bl.id ? 'selected' : ''}`}
                                    >
                                        <div className="bloodline-card-header">
                                            <span className="bloodline-card-name">
                                                {ln(bl)}
                                            </span>
                                        </div>
                                        <p className="bloodline-card-description">
                                            {ld(bl)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Spells Tab */}
                {activeTab === 'spells' && (
                    <div className="spells-tab">
                        <div className="spells-section">
                            {!bloodline ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon"><Icon name="spellbook" /></div>
                                    <p className="empty-state-text">
                                        {t('sorcerer.noBloodlineSelected')}
                                    </p>
                                </div>
                            ) : bloodlineSpells.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-state-icon"><Icon name="spellbook" /></div>
                                    <p className="empty-state-text">
                                        {t('sorcerer.noBloodlineSpells')}
                                        </p>
                                </div>
                            ) : (
                                <div className="bloodline-spells-list">
                                    {bloodlineSpells.map(({ spell, rank, focus }) => (
                                        <div key={`${focus ? 'f' : 'g'}-${spell!.id}`} className="bloodline-spell">
                                            <div className="spell-level-badge">
                                                {focus
                                                    ? t('traits.focus')
                                                    : rank === 0
                                                        ? (language === 'it' ? 'Trucchetto' : 'Cantrip')
                                                        : `${language === 'it' ? 'Grado' : 'Rank'} ${rank}`}
                                            </div>
                                            <div className="spell-name">{ln(spell!)}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feats-section">
                            <h3><Icon name="feats" /> {t('sorcerer.sorcererFeats')}</h3>

                            <div className="feat-category">
                                <h4>{t('sorcerer.level1Feats')}</h4>
                                <div className="feat-grid">
                                    <FeatBadge name="Arcane School Spell" has={hasArcaneSchoolSpell(character)} />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};

// Helper component for feat badges
interface FeatBadgeProps {
    name: string;
    has: boolean;
}

function FeatBadge({ name, has }: FeatBadgeProps) {
    const fn = useLocalizedFeatName();
    return (
        <span className={`feat-badge ${has ? 'has' : 'missing'}`}>
            {fn(name)}
        </span>
    );
}
