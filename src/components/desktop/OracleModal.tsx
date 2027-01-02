/**
 * Oracle Class Management Modal
 * Provides UI for managing mystery, curse, and Oracle-specific features
 */

import React, { useState, useMemo } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage, useLocalizedFeatName, useLocalizedName } from '../../hooks/useLanguage';
import '../../styles/oracle-modal.css';
import { DetailModal } from './DetailModal';
import { getFeatById } from '../../data';
import { getContentNameIt, getLoreNameIt } from '../../data/translations';
import { normalizeLoreName } from '../../utils/ancestryBackgroundEffects';
import { skills } from '../../data/skills';
import { DOMAINS } from '../../utils/clericDomainSystem';
import { Character } from '../../types/character';
import {
    hasDivineAccess, hasDiverseMystery, hasParadoxicalMystery, getDivineAccessDeities, getDivineAccessDeityLabel, getDivineAccessOptions,
    getOtherMysteryRevelationOptions, diverseMysterySpellId, DIVINE_ACCESS_MAX_SPELLS,
} from '../../utils/oracleChoices';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getOracleCurseKey, getOracleCurseText } from '../../utils/oracleCurseEffects';
import {
    getMysteryById,
    getMysterySkills,
    getMysterySpellsForLevel,
    findMysterySpell,
    getMysteryRevelationSpells,
    loreWithSubject,
} from '../../utils/oracleMystery';
import {
    getOracleCurseSummary,
    isOracle,
    increaseCurseboundValue,
    OracleCurseState,
} from '../../utils/oracleCurse';
import {
    getCurseboundFeats,
    getAllRevelationSpells,
    hasAdvancedRevelation,
    hasGreaterRevelation,
    getDomainAcumenCount,
} from '../../utils/oracleSimpleFeats';

interface OracleModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'mystery' | 'curse' | 'spells' | 'feats';

export const OracleModal: React.FC<OracleModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const fn = useLocalizedFeatName();
    const ln = useLocalizedName();
    const [tab, setActiveTab] = useState<ModalTab>('overview');
    const dedication = !isOracle(character) && !!getOracleCurseKey(character);
    const activeTab = dedication ? 'curse' : tab;

    // Get mystery info
    const mysteryId = dedication ? getOracleCurseKey(character) : character.classSpecializationId as string;
    const mystery = useMemo(() => getMysteryById(mysteryId), [mysteryId]);

    // Get curse info
    const curseSummary = useMemo(() => getOracleCurseSummary(character), [character]);
    const curseboundValue = curseSummary?.curseboundValue || 0;
    const maxCurseboundValue = curseSummary?.maxValue || 2;
    const curseKey = useMemo(() => getOracleCurseKey(character), [character]);
    const curseEffectLabel = (value: number) => curseKey ? getOracleCurseText(curseKey, value, language === 'it' ? 'it' : 'en') : '';
    const curseEffect = curseEffectLabel(curseboundValue);

    // Get mystery skills, spells, and revelations
    const mysterySkills = useMemo(() => {
        if (!mystery) return [];
        // The Lore the player named belongs to the Lore mystery only: another mystery keeps it saved without showing it
        const lore = mystery.loreOfChoice ? loreWithSubject(normalizeLoreName(character.oracleMysteryLore ?? '')) : undefined;
        return [...getMysterySkills(mystery.id), ...(lore ? [lore] : [])];
    }, [mystery, character.oracleMysteryLore]);

    const grantedSpells = useMemo(() => {
        if (!mystery) return [];
        return getMysterySpellsForLevel(mystery.id, character.level);
    }, [mystery, character.level]);

    const revelationSpells = useMemo(() => {
        if (!mystery) return [];
        return getMysteryRevelationSpells(mystery.id);
    }, [mystery]);

    // Get feat info
    const curseboundFeats = useMemo(() => getCurseboundFeats(character), [character]);
    const domainAcumenCount = useMemo(() => getDomainAcumenCount(character), [character]);

    const skillLabel = (id: string) => {
        const skill = skills.find(skill => skill.id === id);
        if (skill) return ln(skill);
        return (language === 'it' ? getLoreNameIt(id) : undefined) ?? id;
    };
    const spellLabel = (id?: string) => {
        if (!id) return '—';
        const spell = findMysterySpell(id);
        if (spell) return ln(spell);
        const name = id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        // Some legacy mystery references are absent from the loaded spell dataset.
        return language === 'it' ? getContentNameIt('spell', name) ?? t('oracle.spellUnavailable') : name;
    };
    const featLabel = (id: string) => {
        const feat = getFeatById(id);
        return fn(feat?.name ?? id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '));
    };
    const domainLabel = (name: string) => {
        const domain = Object.values(DOMAINS).find(domain => domain.name === name);
        return domain ? ln(domain) : t(`oracle.domain.${name.toLowerCase()}`);
    };

    // Handle cursebound actions
    const handleIncreaseCursebound = () => {
        if (curseboundValue >= maxCurseboundValue) return;

        // Manual tracker: the player raises the value after using a cursebound ability
        onCharacterUpdate(recalculateCharacter(increaseCurseboundValue(character)));
    };

    const setChoices = (patch: NonNullable<Character['oracleChoices']>) => {
        onCharacterUpdate(recalculateCharacter({ ...character, oracleChoices: { ...character.oracleChoices, ...patch } }));
    };
    const choices = character.oracleChoices || {};
    const showDivineAccess = hasDivineAccess(character);
    const showDiverse = hasDiverseMystery(character);
    const showParadoxical = hasParadoxicalMystery(character);
    const divineDeities = showDivineAccess ? getDivineAccessDeities(character) : [];
    const divineOptions = showDivineAccess ? getDivineAccessOptions(choices.divineAccessDeityId) : [];
    const revelationOptions = showDiverse || showParadoxical ? getOtherMysteryRevelationOptions(character) : [];
    const toggleDivineSpell = (spellId: string) => {
        const cur = choices.divineAccessSpells || [];
        const next = cur.includes(spellId) ? cur.filter(x => x !== spellId) : cur.length < DIVINE_ACCESS_MAX_SPELLS ? [...cur, spellId] : cur;
        setChoices({ divineAccessSpells: next });
    };

    const handleRefocus = () => {
        // Hand correction of the tracker: the Refocus itself (Rest dialog) already lowers the value
        if (curseboundValue === 0) return;

        const updatedCharacter = {
            ...character,
            oracleCurse: {
                ...character.oracleCurse!,
                curseboundValue: Math.max(0, curseboundValue - 1),
                lastReset: new Date().toISOString(),
            } as OracleCurseState,
        };
        onCharacterUpdate(recalculateCharacter(updatedCharacter));
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Oracolo' : 'Oracle Management'}
            subtitle={
                activeTab === 'overview'
                    ? (mystery
                        ? ln(mystery)
                        : language === 'it' ? 'Seleziona Mistero' : 'Select Mystery')
                    : activeTab === 'mystery'
                        ? language === 'it' ? 'Mistero & Abilità' : 'Mystery & Abilities'
                        : activeTab === 'curse'
                            ? language === 'it' ? 'Maledizione' : 'Curse'
                            : activeTab === 'spells'
                                ? language === 'it' ? 'Incantesimi' : 'Spells'
                                : language === 'it' ? 'Talenti' : 'Feats'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="oracle-modal-content">
                {/* Tab Navigation */}
                {!dedication && <div className="oracle-tabs">
                    <button
                        className={`oracle-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`oracle-tab ${activeTab === 'mystery' ? 'active' : ''}`}
                        onClick={() => setActiveTab('mystery')}
                    >
                        <Icon name="orb" /> {language === 'it' ? 'Mistero' : 'Mystery'}
                        {mystery && (
                            <span className="badge">({ln(mystery)})</span>
                        )}
                    </button>
                    <button
                        className={`oracle-tab ${activeTab === 'curse' ? 'active' : ''}`}
                        onClick={() => setActiveTab('curse')}
                    >
                        <Icon name="warning" /> {language === 'it' ? 'Maledizione' : 'Curse'}
                        {curseboundValue > 0 && (
                            <span className="badge curse-badge">({curseboundValue}/{maxCurseboundValue})</span>
                        )}
                    </button>
                    <button
                        className={`oracle-tab ${activeTab === 'spells' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spells')}
                    >
                        <Icon name="spellbook" /> {language === 'it' ? 'Incantesimi' : 'Spells'}
                        {(grantedSpells.length > 0 || revelationSpells.length > 0) && (
                            <span className="badge">({grantedSpells.length + revelationSpells.length})</span>
                        )}
                    </button>
                    <button
                        className={`oracle-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                    </button>
                </div>}

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {!mystery ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="orb" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessun Mistero selezionato'
                                        : 'No Mystery selected'}
                                </p>
                                <p className="empty-state-hint">
                                    {language === 'it'
                                        ? 'Seleziona un Mistero dalle opzioni di specializzazione della classe'
                                        : 'Select a Mystery from the class specialization options'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Mystery Info */}
                                <div className="mystery-info">
                                    <div className="mystery-header">
                                        <span className="mystery-name">
                                            {ln(mystery)}
                                        </span>
                                        <span className="mystery-source">
                                            {mystery.source}
                                        </span>
                                    </div>
                                    <p className="mystery-description">
                                        {language === 'it' ? mystery.descriptionIt : mystery.description}
                                    </p>
                                    <div className="mystery-skills">
                                        <strong>{language === 'it' ? 'Abilità:' : 'Skills:'}</strong>
                                        {mysterySkills.map((skill, i) => (
                                            <span key={i} className="skill-badge">
                                                {skillLabel(skill)}
                                                {i < mysterySkills.length - 1 && ', '}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Curse Status */}
                                {curseSummary && (
                                    <div className="curse-status">
                                        <h3>{language === 'it' ? 'Maledizione Oracolare' : 'Oracular Curse'}</h3>
                                        <div className="cursebound-value">
                                            <span className="cursebound-label">
                                                {language === 'it' ? 'Valore Vincolato dalla Maledizione:' : 'Cursebound Value:'}
                                            </span>
                                            <div className="cursebound-bar">
                                                {[1, 2, 3, 4].map((val) => (
                                                    <div
                                                        key={val}
                                                        className={`cursebound-segment ${curseboundValue >= val ? 'active' : ''} ${val > maxCurseboundValue ? 'disabled' : ''}`}
                                                        title={curseEffectLabel(val)}
                                                    >
                                                        {val}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        {curseboundValue > 0 && (
                                            <div className="curse-effect">
                                                <strong>{language === 'it' ? 'Effetto Attivo:' : 'Active Effect:'}</strong>
                                                <p>{curseEffect}</p>
                                            </div>
                                        )}
                                        <div className="curse-actions">
                                            <button
                                                className="btn-secondary"
                                                onClick={handleRefocus}
                                                disabled={curseboundValue === 0}
                                                title={t('oracle.curseCorrectionHint')}
                                            >
                                                <Icon name="sync" /> {t('oracle.curseCorrection')}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Quick Stats */}
                                <div className="quick-stats">
                                    <div className="stat-item">
                                        <span className="stat-label">
                                            {language === 'it' ? 'Incantesimi Garantiti:' : 'Granted Spells:'}
                                        </span>
                                        <span className="stat-value">{grantedSpells.length}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">
                                            {language === 'it' ? 'Rivelazioni:' : 'Revelations:'}
                                        </span>
                                        <span className="stat-value">
                                            {getAllRevelationSpells(character).length} {language === 'it' ? 'di 3' : 'of 3'}
                                        </span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">
                                            {language === 'it' ? 'Talenti Vincolati dalla Maledizione:' : 'Cursebound Feats:'}
                                        </span>
                                        <span className="stat-value">{curseboundFeats.length}</span>
                                    </div>
                                    {domainAcumenCount > 0 && (
                                        <div className="stat-item">
                                            <span className="stat-label">
                                                {language === 'it' ? 'Domini:' : 'Domains:'}
                                            </span>
                                            <span className="stat-value">{domainAcumenCount}</span>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Mystery Tab */}
                {activeTab === 'mystery' && (
                    <div className="mystery-tab">
                        {!mystery ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="orb" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Nessun Mistero selezionato'
                                        : 'No Mystery selected'}
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="mystery-detail">
                                    <h3>{ln(mystery)}</h3>
                                    <p>{language === 'it' ? mystery.descriptionIt : mystery.description}</p>

                                    <div className="mystery-section">
                                        <h4>{language === 'it' ? 'Abilità del Mistero' : 'Mystery Skills'}</h4>
                                        <div className="skills-list">
                                            {mysterySkills.map((skill, i) => (
                                                <span key={i} className="skill-badge">
                                                    {skillLabel(skill)}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mystery-section">
                                        <h4>{language === 'it' ? 'Incantesimi Garantiti' : 'Granted Spells'}</h4>
                                        <div className="spells-list">
                                            {grantedSpells.length > 0 ? (
                                                grantedSpells.map((spellId, i) => (
                                                    <div key={i} className="spell-item">
                                                        {spellLabel(spellId)}
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="empty-text">
                                                    {language === 'it'
                                                        ? 'Nessun incantesimo garantito per questo livello'
                                                        : 'No granted spells for this level'}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mystery-section">
                                        <h4>{language === 'it' ? 'Effetti della Maledizione' : 'Curse Effects'}</h4>
                                        <div className="curse-effects-list">
                                            {[1, 2, 3, 4].map((val) => (
                                                <div key={val} className="curse-effect-item">
                                                    <span className="effect-value">{val}:</span>
                                                    <span className="effect-description">
                                                        {curseEffectLabel(val)}
                                                    </span>
                                                    {val > maxCurseboundValue && (
                                                        <span className="unavailable-badge">
                                                            {language === 'it' ? '(Disponibile Liv.' : '(Available Lv.'}
                                                            {val === 3 ? ' 11)' : val === 4 ? ' 17)' : ''}
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mystery-section">
                                        <h4>{language === 'it' ? 'Domini Correlati' : 'Related Domains'}</h4>
                                        <div className="domains-list">
                                            {mystery.relatedDomains.map((domain, i) => (
                                                <span key={i} className="domain-badge">
                                                    {domainLabel(domain)}
                                                </span>
                                            ))}
                                        </div>
                                        {domainAcumenCount > 0 && (
                                            <p className="domain-acumen-info">
                                                {t('oracle.domainCount').replace('{count}', String(domainAcumenCount)).replace('{feat}', fn('Domain Acumen'))}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Curse Tab */}
                {activeTab === 'curse' && (
                    <div className="curse-tab">
                        {!mystery ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="warning" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Seleziona un Mistero per vedere la tua maledizione'
                                        : 'Select a Mystery to see your curse'}
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="curse-detail">
                                    <h3>{language === 'it' ? 'Maledizione Oracolare' : 'Oracular Curse'}</h3>

                                    <div className="cursebound-display">
                                        <div className="cursebound-label">
                                            {language === 'it' ? 'Valore Vincolato dalla Maledizione' : 'Cursebound Value'}
                                        </div>
                                        <div className="cursebound-value-large">
                                            {curseboundValue} / {maxCurseboundValue}
                                        </div>
                                    </div>

                                    <div className="cursebound-segments">
                                        {(dedication ? [1, 2] : [1, 2, 3, 4]).map((val) => (
                                            <div
                                                key={val}
                                                className={`cursebound-segment-large ${curseboundValue >= val ? 'active' : ''} ${val > maxCurseboundValue ? 'disabled' : ''}`}
                                            >
                                                <div className="segment-number">{val}</div>
                                                <div className="segment-effect">
                                                    {curseEffectLabel(val)}
                                                </div>
                                                {val > maxCurseboundValue && (
                                                    <div className="segment-unlock">
                                                        {val === 3
                                                            ? language === 'it'
                                                                ? 'Sblocca: Liv. 11 (Maledizione Maggiore)'
                                                                : 'Unlock: Lv. 11 (Major Curse)'
                                                            : language === 'it'
                                                                ? 'Sblocca: Liv. 17 (Maledizione Estrema)'
                                                                : 'Unlock: Lv. 17 (Extreme Curse)'}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {curseboundValue > 0 && (
                                        <div className="active-curse">
                                            <h4>{language === 'it' ? 'Effetto Attuale' : 'Current Effect'}</h4>
                                            <p className="active-curse-text">{curseEffect}</p>
                                        </div>
                                    )}

                                    <div className="curse-actions">
                                        <button
                                            className="btn-secondary"
                                            onClick={handleRefocus}
                                            disabled={curseboundValue === 0}
                                            title={t('oracle.curseCorrectionHint')}
                                        >
                                            <Icon name="sync" /> {t('oracle.curseCorrection')}
                                        </button>
                                        <button
                                            className="btn-tertiary"
                                            onClick={handleIncreaseCursebound}
                                            disabled={curseboundValue >= maxCurseboundValue}
                                        >
                                            <Icon name="warning" /> {language === 'it' ? 'Usa Abilità Vincolata dalla Maledizione' : 'Use Cursebound Ability'}
                                        </button>
                                    </div>

                                    <div className="cursebound-feats-list">
                                        <h4>{language === 'it' ? 'Talenti Vincolati dalla Maledizione' : 'Cursebound Feats'}</h4>
                                        {curseboundFeats.length > 0 ? (
                                            <ul className="feats-list">
                                                {curseboundFeats.map((featId, i) => (
                                                    <li key={i} className="feat-item">
                                                        {featLabel(featId)}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="empty-text">
                                                {language === 'it'
                                                    ? 'Nessun talento vincolato dalla maledizione selezionato'
                                                    : 'No cursebound feats selected'}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Spells Tab */}
                {activeTab === 'spells' && (
                    <div className="spells-tab">
                        {!mystery ? (
                            <div className="empty-state">
                                <div className="empty-state-icon"><Icon name="spellbook" /></div>
                                <p className="empty-state-text">
                                    {language === 'it'
                                        ? 'Seleziona un Mistero per vedere gli incantesimi'
                                        : 'Select a Mystery to see spells'}
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="spells-detail">
                                    <h4>{language === 'it' ? 'Incantesimi Garantiti' : 'Granted Spells'}</h4>
                                    <p className="spells-hint">
                                        {language === 'it'
                                            ? 'Questi incantesimi vengono aggiunti automaticamente al tuo repertorio.'
                                            : 'These spells are automatically added to your repertoire.'}
                                    </p>
                                    <div className="spells-grid">
                                        {grantedSpells.length > 0 ? (
                                            grantedSpells.map((spellId, i) => (
                                                <div key={i} className="spell-card">
                                                    <span className="spell-id">{spellLabel(spellId)}</span>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="empty-text">
                                                {language === 'it'
                                                    ? 'Nessun incantesimo garantito per questo livello'
                                                    : 'No granted spells for this level'}
                                            </p>
                                        )}
                                    </div>

                                    <h4>{language === 'it' ? 'Incantesimi Rivelazione' : 'Revelation Spells'}</h4>
                                    <p className="spells-hint">
                                        {language === 'it'
                                            ? 'Incantesimi di focalizzazione unici per il tuo mistero.'
                                            : 'Unique focus spells for your mystery.'}
                                    </p>
                                    <div className="revelation-spells-grid">
                                        <div className="revelation-card unlocked">
                                            <div className="revelation-level">
                                                {language === 'it' ? 'Iniziale (Liv. 1)' : 'Initial (Lv. 1)'}
                                            </div>
                                            <div className="revelation-spell">
                                                {spellLabel(revelationSpells[0])}
                                            </div>
                                            <div className="revelation-status">
                                                {language === 'it' ? 'Automatico' : 'Automatic'}
                                            </div>
                                        </div>

                                        <div className={`revelation-card ${hasAdvancedRevelation(character) ? 'unlocked' : 'locked'}`}>
                                            <div className="revelation-level">
                                                {language === 'it' ? 'Avanzato (Liv. 6)' : 'Advanced (Lv. 6)'}
                                            </div>
                                            <div className="revelation-spell">
                                                {spellLabel(revelationSpells[1])}
                                            </div>
                                            <div className="revelation-status">
                                                {hasAdvancedRevelation(character)
                                                    ? language === 'it' ? 'Sbloccato' : 'Unlocked'
                                                    : `${language === 'it' ? 'Richiede' : 'Requires'}: ${fn('Advanced Revelation')}`}
                                            </div>
                                        </div>

                                        <div className={`revelation-card ${hasGreaterRevelation(character) ? 'unlocked' : 'locked'}`}>
                                            <div className="revelation-level">
                                                {language === 'it' ? 'Superiore (Liv. 12)' : 'Greater (Lv. 12)'}
                                            </div>
                                            <div className="revelation-spell">
                                                {spellLabel(revelationSpells[2])}
                                            </div>
                                            <div className="revelation-status">
                                                {hasGreaterRevelation(character)
                                                    ? language === 'it' ? 'Sbloccato' : 'Unlocked'
                                                    : `${language === 'it' ? 'Richiede' : 'Requires'}: ${fn('Greater Revelation')}`}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <div className="feats-detail">
                            <h4>{language === 'it' ? 'Talenti Vincolati dalla Maledizione' : 'Cursebound Feats'}</h4>
                            <p className="feats-hint">
                                {language === 'it'
                                    ? 'Questi talenti aumentano il valore vincolato dalla maledizione quando usati.'
                                    : 'These feats increase cursebound value when used.'}
                            </p>
                            {curseboundFeats.length > 0 ? (
                                <ul className="feats-list">
                                    {curseboundFeats.map((featId, i) => (
                                        <li key={i} className="feat-item cursebound-feat">
                                            <span className="feat-icon"><Icon name="warning" /></span>
                                            <span className="feat-name">{featLabel(featId)}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="empty-text">
                                    {language === 'it'
                                        ? 'Nessun talento vincolato dalla maledizione selezionato'
                                        : 'No cursebound feats selected'}
                                </p>
                            )}

                            <h4>{language === 'it' ? 'Rivelazioni' : 'Revelations'}</h4>
                            <div className="revelation-feats">
                                <div className={`feat-status ${hasAdvancedRevelation(character) ? 'has-feat' : 'no-feat'}`}>
                                    <span className="feat-name">{fn('Advanced Revelation')} ({t('ui.levelAbbr')} 6)</span>
                                    <span className="feat-status-badge">
                                        {hasAdvancedRevelation(character)
                                            ? <><Icon name="check" /> {language === 'it' ? 'Sì' : 'Yes'}</>
                                            : <><Icon name="negative" /> No</>}
                                    </span>
                                </div>
                                <div className={`feat-status ${hasGreaterRevelation(character) ? 'has-feat' : 'no-feat'}`}>
                                    <span className="feat-name">{fn('Greater Revelation')} ({t('ui.levelAbbr')} 12)</span>
                                    <span className="feat-status-badge">
                                        {hasGreaterRevelation(character)
                                            ? <><Icon name="check" /> {language === 'it' ? 'Sì' : 'Yes'}</>
                                            : <><Icon name="negative" /> No</>}
                                    </span>
                                </div>
                            </div>

                            {(showDivineAccess || showDiverse || showParadoxical) && (
                                <>
                                    <h4>{language === 'it' ? 'Scelte' : 'Choices'}</h4>
                                    {showDivineAccess && (
                                        <div className="domain-info">
                                            <p><strong>{language === 'it' ? 'Accesso Divino' : 'Divine Access'}</strong>: {language === 'it'
                                                ? 'scegli una divinità che concede un dominio del tuo mistero e fino a 3 suoi incantesimi da chierico (aggiunti al repertorio quando puoi lanciarli).'
                                                : "choose a deity granting one of your mystery's domains and up to 3 of its cleric spells (added to your repertoire once you can cast them)."}</p>
                                            <select
                                                value={choices.divineAccessDeityId || ''}
                                                onChange={e => setChoices({ divineAccessDeityId: e.target.value || undefined, divineAccessSpells: [] })}
                                            >
                                                <option value="">—</option>
                                                {divineDeities.map(d => <option key={d.id} value={d.id}>{getDivineAccessDeityLabel(d, language)}</option>)}
                                            </select>
                                            {divineOptions.map(o => (
                                                <label key={o.spellId} style={{ display: 'block' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={(choices.divineAccessSpells || []).includes(o.spellId)}
                                                        onChange={() => toggleDivineSpell(o.spellId)}
                                                    /> {spellLabel(o.spellId)} ({language === 'it' ? 'grado' : 'rank'} {o.rank})
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                    {showDiverse && (
                                        <div className="domain-info">
                                            <p><strong>{fn('Diverse Mystery')}</strong>: {language === 'it'
                                                ? 'rivelazione iniziale o avanzata di un altro mistero (nella Riserva di Focalizzazione). Quando la lanci, applica al tavolo gli effetti di Vincolato dalla Maledizione 1 di quel mistero.'
                                                : "an initial or advanced revelation spell of another mystery (in the focus pool). That mystery's cursebound 1 effects when you cast it are applied at the table."}</p>
                                            <select value={diverseMysterySpellId(character) || ''} onChange={e => setChoices({ diverseMysterySpell: e.target.value })}>
                                                <option value="">—</option>
                                                {revelationOptions.map(o => <option key={o.spellId} value={o.spellId}>{spellLabel(o.spellId)}</option>)}
                                            </select>
                                        </div>
                                    )}
                                    {showParadoxical && (
                                        <div className="domain-info">
                                            <p><strong>{fn('Paradoxical Mystery')}</strong>: {language === 'it'
                                                ? 'ogni giorno, alla preparazione, scegli una rivelazione iniziale o avanzata di un altro mistero (nella Riserva di Focalizzazione fino alla prossima preparazione). Gli incantesimi di dominio non sono selezionabili qui.'
                                                : 'each day at daily preparations choose an initial or advanced revelation spell of another mystery (in the focus pool until your next preparations). Domain spells are not selectable here.'}</p>
                                            <select value={choices.paradoxicalSpell || ''} onChange={e => setChoices({ paradoxicalSpell: e.target.value || undefined })}>
                                                <option value="">—</option>
                                                {revelationOptions.map(o => <option key={o.spellId} value={o.spellId}>{spellLabel(o.spellId)}</option>)}
                                            </select>
                                        </div>
                                    )}
                                </>
                            )}

                            {domainAcumenCount > 0 && (
                                <>
                                    <h4>{language === 'it' ? 'Domini' : 'Domains'}</h4>
                                    <div className="domain-info">
                                        <p>
                                            {t('oracle.domainCount').replace('{count}', String(domainAcumenCount)).replace('{feat}', fn('Domain Acumen'))}
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
