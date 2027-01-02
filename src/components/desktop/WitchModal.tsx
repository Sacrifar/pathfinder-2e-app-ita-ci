import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Witch Class Management Modal
 * Provides UI for managing patron, lessons, hexes, and Witch-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedFeatName, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { localizeTrait } from '../../utils/traitLabel';
import '../../styles/witch-modal.css';
import { getSpells } from '../../data';
import { skills } from '../../data/skills';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import {
    getCharacterWitchPatron,
    getAllWitchPatrons,
} from '../../utils/witchPatron';
import { getCharacterWitchLessons as getRecalcWitchLessons } from '../../utils/witchSpells';
import {
    getWitchLesson,
    getLessonsByTier,
} from '../../utils/witchLessons';
import {
    getCharacterHexCantrips,
    getCharacterFocusHexes,
    getWitchMaxFocusPool,
} from '../../utils/witchHexes';
import {
    hasCackle,
    hasCauldron,
    getCauldronTemporaryItemCount,
    hasWitchsArmaments,
    hasHexFocus,
    hasSplitHex,
    hasHexMaster,
    hasSpiritFamiliar,
} from '../../utils/witchSimpleFeats';
import { getCraftingEntryValue } from '../../utils/craftingSlots';
import { Icon } from '../common/Icon';

interface WitchModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'patron' | 'lessons' | 'hexes' | 'feats';

export const WitchModal: React.FC<WitchModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const fn = useLocalizedFeatName();
    const ld = useLocalizedDescription();
    // Hex cantrips are stored as spell slugs ('spirit-object'): show the localized spell name
    const spellLabel = (slug: string | string[]): string => {
        if (Array.isArray(slug)) return slug.map(spellLabel).join(', ');
        const spell = getSpells().find(sp => sp.id === slug || sp.name === slug
            || sp.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === slug);
        return spell ? ln(spell) : slug;
    };
    const skillLabel = (skillId: string) => {
        const sk = skills.find(x => x.id === skillId.toLowerCase());
        return sk ? (language === 'it' ? sk.nameIt : sk.name) : skillId.charAt(0).toUpperCase() + skillId.slice(1);
    };
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get patron info
    const patron = useMemo(() => getCharacterWitchPatron(character), [character]);
    const allPatrons = useMemo(() => getAllWitchPatrons().map(p => p.id === patron?.id ? patron : p), [patron]);
    const selectedPatron = patron?.id;
    // Same lessons the recalculation uses (feat level, choiceMap), shown with the UI lesson metadata when available
    const characterLessons = useMemo(() => getRecalcWitchLessons(character).map(l => {
        const meta = getWitchLesson(l.id);
        return {
            id: l.id,
            name: meta?.name ?? l.name,
            nameIt: meta?.nameIt,
            tier: meta?.tier ?? (l.level >= 10 ? 'major' : l.level >= 6 ? 'greater' : 'basic'),
        };
    }), [character]);
    // Get hex info
    const hexCantrips = useMemo(() => getCharacterHexCantrips(character), [character]);
    const focusHexes = useMemo(() => getCharacterFocusHexes(character), [character]);
    const maxFocusPool = useMemo(() => getWitchMaxFocusPool(character), [character]);

    // Get feat info
    const hasCackleFeat = hasCackle(character);
    const hasCauldronFeat = hasCauldron(character);
    const cauldronCount = getCauldronTemporaryItemCount(character);
    // Double, Double (liv. 10): ogni oggetto temporaneo in due copie (`system.crafting.entries.cauldron.batchSize`); senza, 1 copia e nessuna menzione
    const cauldronCopies = cauldronCount > 0 ? Math.max(1, getCraftingEntryValue(character, 'cauldron', 'batchSize', 1)) : 1;
    const hasArmaments = hasWitchsArmaments(character);
    const hasHexFocusFeat = hasHexFocus(character);
    const hasSplitHexFeat = hasSplitHex(character);
    const hasHexMasterFeat = hasHexMaster(character);

    const totalLessons = characterLessons.length;
    // Lessons chosen in the plan are highlighted in the Lessons tab
    const learnedLessonIds = useMemo(() => new Set(characterLessons.map(l => l.id)), [characterLessons]);
    const learnedLessonStyle = { borderColor: 'var(--desktop-accent-gold)', background: 'rgba(212, 175, 55, 0.14)', boxShadow: '0 0 0 1px var(--desktop-accent-gold)' };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Fattucchiere' : 'Witch Management'}
            subtitle={
                activeTab === 'overview'
                    ? (patron
                        ? ln(patron)
                        : language === 'it' ? 'Seleziona Patrono' : 'Select Patron')
                    : activeTab === 'patron'
                        ? language === 'it' ? 'Patrono & Abilità' : 'Patron & Abilities'
                        : activeTab === 'lessons'
                            ? language === 'it' ? 'Lezioni Imparate' : 'Lessons Learned'
                            : activeTab === 'hexes'
                                ? t('witch.hexAndFocusPool')
                                : language === 'it' ? 'Talenti Stregoneschi' : 'Witch Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="witch-modal-content">
                {/* Tab Navigation */}
                <div className="witch-tabs">
                    <button
                        className={`witch-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`witch-tab ${activeTab === 'patron' ? 'active' : ''}`}
                        onClick={() => setActiveTab('patron')}
                    >
                        <Icon name="patron" /> {language === 'it' ? 'Patrono' : 'Patron'}
                        {patron && (
                            <span className="badge">({ln(patron)})</span>
                        )}
                    </button>
                    <button
                        className={`witch-tab ${activeTab === 'lessons' ? 'active' : ''}`}
                        onClick={() => setActiveTab('lessons')}
                    >
                        <Icon name="lessons" /> {language === 'it' ? 'Lezioni' : 'Lessons'}
                        {totalLessons > 0 && (
                            <span className="badge">({totalLessons})</span>
                        )}
                    </button>
                    <button
                        className={`witch-tab ${activeTab === 'hexes' ? 'active' : ''}`}
                        onClick={() => setActiveTab('hexes')}
                    >
                        <Icon name="hexes" /> {t('witch.hexes')}
                        {focusHexes.length > 0 && (
                            <span className="badge">({focusHexes.length})</span>
                        )}
                    </button>
                    <button
                        className={`witch-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {!patron ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="patron" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessun Patrono selezionato'
                                        : 'No Patron selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona un Patrono dalle opzioni di specializzazione della classe'
                                        : 'Select a Patron from the class specialization options'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Patron Info */}
                                <div className="patron-info">
                                    <div className="patron-header">
                                        <span className="patron-name">
                                            {ln(patron)}
                                        </span>
                                        <span className={`patron-tradition ${patron.tradition}`}>
                                            {localizeTrait(patron.tradition, language, t).toUpperCase()}
                                        </span>
                                        <span className={`patron-rarity ${patron.rarity}`}>
                                            {localizeTrait(patron.rarity, language, t).toUpperCase()}
                                        </span>
                                    </div>
                                    <p className="patron-description">
                                        {ld(patron)}
                                    </p>
                                    <div className="patron-details">
                                        <div className="patron-detail">
                                            <span className="detail-label">
                                                {t('witch.skill')}:
                                            </span>
                                            <span className="detail-value">
                                                {skillLabel(patron.skill)}
                                            </span>
                                        </div>
                                        <div className="patron-detail">
                                            <span className="detail-label">
                                                {t('witch.hexCantrip')}:
                                            </span>
                                            <span className="detail-value">
                                                {spellLabel(patron.lesson.hexCantrip)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="familiar-ability">
                                        <h4>{language === 'it' ? 'Capacità del Famiglio' : 'Familiar Ability'}</h4>
                                        <h5>{ln(patron.familiarAbility)}</h5>
                                        <p>{ld(patron.familiarAbility)}</p>
                                    </div>
                                </div>

                                {/* Lessons Summary */}
                                {characterLessons.length > 0 && (
                                    <div className="lessons-summary">
                                        <h3>{language === 'it' ? 'Lezioni Imparate' : 'Lessons Learned'}</h3>
                                        <div className="lessons-grid">
                                            {characterLessons.map((lesson) => (
                                                <div key={lesson.id} className="lesson-card">
                                                    <span className="lesson-tier badge">{t(`witch.${lesson.tier}`)}</span>
                                                    <span className="lesson-name">{ln(lesson)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Focus Pool Summary */}
                                <div className="focus-pool-summary">
                                    <h3>{t('witch.focusPool')}</h3>
                                    <div className="focus-pool-stats">
                                        <div className="focus-stat">
                                            <span className="stat-label">
                                                {language === 'it' ? 'Massimo:' : 'Max:'}
                                            </span>
                                            <span className="stat-value">{maxFocusPool}</span>
                                        </div>
                                        {hasHexFocusFeat && (
                                            <div className="focus-bonus">
                                                <span className="badge">
                                                    {fn('Hex Focus')}
                                                </span>
                                                <span className="bonus-text">
                                                    {t('witch.refocusDescription')}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Patron Tab */}
                {activeTab === 'patron' && (
                    <div className="patron-tab">
                        {!patron && <p className="empty-state-text">{t('witch.noPatronSelected')}</p>}
                        <div className="patrons-grid">
                            {allPatrons.map((patron) => (
                                <div
                                    key={patron.id}
                                    className={`patron-card ${patron.id === selectedPatron ? 'selected' : ''}`}
                                >
                                    <div className="patron-card-header">
                                        <span className="patron-card-name">{ln(patron)}</span>
                                        <span className={`patron-card-tradition ${patron.tradition}`}>
                                            {localizeTrait(patron.tradition, language, t)}
                                        </span>
                                    </div>
                                    <p className="patron-card-description">
                                        {ld(patron)}
                                    </p>
                                    <div className="patron-card-details">
                                        <span className="card-skill">{skillLabel(patron.skill)}</span>
                                        <span className={`card-rarity ${patron.rarity}`}>{localizeTrait(patron.rarity, language, t)}</span>
                                    </div>
                                    <div className="patron-card-lesson">
                                        <span className="lesson-label">
                                            {language === 'it' ? 'Lezione Iniziale:' : 'Initial Lesson:'}
                                        </span>
                                        <span className="lesson-value">{ln(patron.lesson)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Lessons Tab */}
                {activeTab === 'lessons' && (
                    <div className="lessons-tab">
                        <div className="lessons-sections">
                            {/* Basic Lessons */}
                            <div className="lesson-tier-section">
                                <h3>
                                    {language === 'it' ? 'Lezioni Base (Liv. 2)' : 'Basic Lessons (Lv. 2)'}
                                </h3>
                                <div className="lessons-list">
                                    {getLessonsByTier('basic').map((lesson) => (
                                        <div key={lesson.id} className={`lesson-item${learnedLessonIds.has(lesson.id) ? ' lesson-item--learned' : ''}`} style={learnedLessonIds.has(lesson.id) ? learnedLessonStyle : undefined} aria-current={learnedLessonIds.has(lesson.id) || undefined}>
                                            <span className="lesson-name">{ln(lesson)}</span>
                                            <span className="lesson-description">
                                                {ld(lesson)}
                                            </span>
                                            <span className="lesson-hex">{spellLabel(lesson.hexSpell)}</span>
                                            <span className="lesson-familiar-spell">
                                                {spellLabel(lesson.familiarSpell)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Greater Lessons */}
                            <div className="lesson-tier-section">
                                <h3>
                                    {language === 'it' ? 'Lezioni Superiori (Liv. 6)' : 'Greater Lessons (Lv. 6)'}
                                </h3>
                                <div className="lessons-list">
                                    {getLessonsByTier('greater').map((lesson) => (
                                        <div key={lesson.id} className={`lesson-item${learnedLessonIds.has(lesson.id) ? ' lesson-item--learned' : ''}`} style={learnedLessonIds.has(lesson.id) ? learnedLessonStyle : undefined} aria-current={learnedLessonIds.has(lesson.id) || undefined}>
                                            <span className="lesson-name">{ln(lesson)}</span>
                                            <span className="lesson-description">
                                                {ld(lesson)}
                                            </span>
                                            <span className="lesson-hex">{spellLabel(lesson.hexSpell)}</span>
                                            <span className="lesson-familiar-spell">{spellLabel(lesson.familiarSpell)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Major Lessons */}
                            <div className="lesson-tier-section">
                                <h3>
                                    {language === 'it' ? 'Lezioni Maggiori (Liv. 10)' : 'Major Lessons (Lv. 10)'}
                                </h3>
                                <div className="lessons-list">
                                    {getLessonsByTier('major').map((lesson) => (
                                        <div key={lesson.id} className={`lesson-item${learnedLessonIds.has(lesson.id) ? ' lesson-item--learned' : ''}`} style={learnedLessonIds.has(lesson.id) ? learnedLessonStyle : undefined} aria-current={learnedLessonIds.has(lesson.id) || undefined}>
                                            <span className="lesson-name">{ln(lesson)}</span>
                                            <span className="lesson-description">
                                                {ld(lesson)}
                                            </span>
                                            <span className="lesson-hex">{spellLabel(lesson.hexSpell)}</span>
                                            <span className="lesson-familiar-spell">{spellLabel(lesson.familiarSpell)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Hexes Tab */}
                {activeTab === 'hexes' && (
                    <div className="hexes-tab">
                        <div className="hex-spells-choice">
                            <h3>{t('witch.hexSpellsChoice')}</h3>
                            <p>{t('witch.hexSpellsChoiceHint')}</p>
                            <PlanChoiceSummary character={character} ids={['witch-hex']} />
                        </div>
                        <div className="focus-pool-section">
                            <h3>{t('witch.focusPool')}</h3>
                            <div className="focus-pool-display">
                                <div className="focus-points">
                                    <span className="points-label">
                                        {t('witch.focusPoints')}
                                    </span>
                                    <span className="points-max">{maxFocusPool}</span>
                                </div>
                                {hasHexFocusFeat && (
                                    <div className="hex-focus-note">
                                        <span className="badge">
                                            {fn('Hex Focus')}
                                        </span>
                                        <span>
                                            {t('witch.refocusDescription')}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="hex-cantrips-section">
                            <h3>
                                {t('witch.hexCantrips')}
                                <span className="section-hint">
                                    ({t('witch.hexCantripsHint')})
                                </span>
                            </h3>
                            {hexCantrips.length > 0 ? (
                                <div className="hexes-list">
                                    {hexCantrips.map((hex) => (
                                        <div key={hex} className="hex-item cantrip">
                                            <span className="hex-name">{spellLabel(hex)}</span>
                                            <span className="hex-type badge">
                                                {t('label.cantrip')}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="empty-hexes">
                                    {t('witch.noHexCantrips')}
                                </p>
                            )}
                        </div>

                        <div className="focus-hexes-section">
                            <h3>
                                {t('witch.focusHexes')}
                                <span className="section-hint">
                                    ({t('witch.focusHexesHint')})
                                </span>
                            </h3>
                            {focusHexes.length > 0 ? (
                                <div className="hexes-list">
                                    {focusHexes.map((hex) => (
                                        <div key={hex} className="hex-item focus">
                                            <span className="hex-name">{spellLabel(hex)}</span>
                                            <span className="hex-cost badge">{t('witch.focusHexesHint')}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="empty-hexes">
                                    {t('witch.noFocusHexes')}
                                </p>
                            )}
                        </div>

                        {hasCackleFeat && (
                            <div className="cackle-section">
                                <h3>{fn('Cackle')}</h3>
                                <p>
                                    {t('witch.useCackle').replace('{feat}', fn('Cackle'))}
                                </p>
                            </div>
                        )}

                        {hasSplitHexFeat && (
                            <div className="split-hex-section">
                                <h3>{fn('Split Hex')}</h3>
                                <p>
                                    {t('witch.splitHexDescription')}
                                </p>
                            </div>
                        )}

                        {hasHexMasterFeat && (
                            <div className="hex-master-section">
                                <h3>{fn('Hex Master')}</h3>
                                <p>
                                    {t('witch.hexMasterDescription')}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feat-categories">
                            {/* Lesson Feats */}
                            <div className="feat-category">
                                <h3>{t('witch.lessonFeats')}</h3>
                                <div className="feat-list">
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Basic Lesson')} ({t('ui.levelAbbr')} 2)</span>
                                        <span className="feat-description">
                                            {t('witch.basicLessonDescription')}
                                        </span>
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Greater Lesson')} ({t('ui.levelAbbr')} 6)</span>
                                        <span className="feat-description">
                                            {t('witch.greaterLessonDescription')}
                                        </span>
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Major Lesson')} ({t('ui.levelAbbr')} 10)</span>
                                        <span className="feat-description">
                                            {t('witch.majorLessonDescription')}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Familiar Feats */}
                            <div className="feat-category">
                                <h3>{t('witch.familiarFeats')}</h3>
                                <div className="feat-list">
                                    <div className="feat-item">
                                        <span className="feat-name">{fn("Familiar's Language")} ({t('ui.levelAbbr')} 2)</span>
                                        <span className="feat-description">
                                            {t('witch.familiarsLanguageDescription')}
                                        </span>
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Improved Familiar')} ({t('ui.levelAbbr')} 4)</span>
                                        <span className="feat-description">
                                            {t('witch.improvedFamiliarDescription')}
                                        </span>
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Stitched Familiar')} ({t('ui.levelAbbr')} 8)</span>
                                        <span className="feat-description">
                                            {t('witch.stitchedFamiliarDescription')}
                                        </span>
                                    </div>
                                    {hasSpiritFamiliar(character) && (
                                        <div className="feat-item">
                                            <span className="feat-name">{fn('Spirit Familiar (Witch)')}</span>
                                            <span className="feat-description">
                                                {language === 'it'
                                                    ? 'Il tuo famiglio è uno spirito con il tratto spirito'
                                                    : 'Your familiar is a spirit with the spirit trait'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Hex Feats */}
                            <div className="feat-category">
                                <h3>{t('witch.hexFeats')}</h3>
                                <div className="feat-list">
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Cackle')} ({t('ui.levelAbbr')} 1)</span>
                                        <span className="feat-description">
                                            {t('witch.learnCackle').replace('{feat}', fn('Cackle'))}
                                        </span>
                                        {hasCackleFeat && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Hex Focus')} ({t('ui.levelAbbr')} 12)</span>
                                        <span className="feat-description">
                                            {t('witch.refocusDescription')}
                                        </span>
                                        {hasHexFocusFeat && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Split Hex')} ({t('ui.levelAbbr')} 18)</span>
                                        <span className="feat-description">
                                            {t('witch.splitHexDescription')}
                                        </span>
                                        {hasSplitHexFeat && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Hex Master')} ({t('ui.levelAbbr')} 20)</span>
                                        <span className="feat-description">
                                            {t('witch.hexMasterDescription')}
                                        </span>
                                        {hasHexMasterFeat && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                </div>
                            </div>

                            {/* Other Feats */}
                            <div className="feat-category">
                                <h3>{t('witch.otherFeats')}</h3>
                                <div className="feat-list">
                                    <div className="feat-item">
                                        <span className="feat-name">{fn('Cauldron')} ({t('ui.levelAbbr')} 1)</span>
                                        <span className="feat-description">
                                            {t('witch.cauldronDescription')}
                                        </span>
                                        {cauldronCount > 0 && (
                                            <span className="feat-description cauldron-batch">
                                                {cauldronCount === 1
                                                    ? t('witch.cauldronBatchOne')
                                                    : t('witch.cauldronBatchMany').replace('{n}', String(cauldronCount))}
                                                {cauldronCopies > 1 && t(cauldronCount === 1 ? 'witch.cauldronCopiesOne' : 'witch.cauldronCopies')
                                                    .replace('{c}', String(cauldronCopies))
                                                    .replace('{t}', String(cauldronCount * cauldronCopies))}
                                            </span>
                                        )}
                                        {hasCauldronFeat && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                    <div className="feat-item">
                                        <span className="feat-name">{fn("Witch's Armaments")} ({t('ui.levelAbbr')} 1)</span>
                                        <span className="feat-description">
                                            {t('witch.witchsArmamentsDescription')}
                                        </span>
                                        {hasArmaments && <span className="badge"><Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} /></span>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
