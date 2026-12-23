import { PlanChoiceSummary } from './PlanChoiceSummary';
import { getClassIdByName } from '../../data/classMetadata';
/**
 * Cleric Class Management Modal
 * Provides UI for managing domains, divine font, and Cleric-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import '../../styles/cleric-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { getDeityById } from '../../data/deities';
import { getDeitySpellName, getDeityText } from '../../data/deityTranslations';
import {
    getDomainsInfo,
    getDomainSystemSummary,
    getSelectedDomains,
} from '../../utils/clericDomainSystem';
import {
    getDivineFontInfo,
    hasVersatileFont,
} from '../../utils/clericDivineFont';
import { getClericFeatReminders } from '../../utils/clericReminders';
import { Icon } from '../common/Icon';
import { getContentNameIt } from '../../data/translations';
import { DOMAIN_INITIATE_FEATS } from '../../utils/archetypeDomainFeats';

/** Feats whose plan choice picks a domain: Domain Initiate and those that grant it with a restricted domain (feat slugs) */
const DOMAIN_SUMMARY_SLUGS = ['domain-initiate', ...DOMAIN_INITIATE_FEATS.map(name => name.toLowerCase().replace(/\s+/g, '-'))];

/** Nome del talento Domain Focus come lo mostra l'app (non una stringa scritta a mano: «Focalizzazione del Dominio», lotto fix-QA T) */
const domainFocusName = (language: string): string => (language === 'it' ? getContentNameIt('feat', 'Domain Focus') : undefined) ?? 'Domain Focus';

interface ClericModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'domains' | 'font';

export const ClericModal: React.FC<ClericModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');

    // Get Cleric info
    const clericInfo = useMemo(() => {
        const isCleric = !!character.classId && character.classId === getClassIdByName('Cleric');

        return {
            isCleric,
            level: character.level,
        };
    }, [character]);

    // Get domain info
    const domainInfo = useMemo(() => {
        const summary = getDomainSystemSummary(character);
        const domains = getDomainsInfo(character);
        const selectedDomains = getSelectedDomains(character);

        return {
            summary,
            domains,
            selectedDomains,
            hasDomains: selectedDomains.length > 0,
        };
    }, [character]);

    const deity = useMemo(() => (character.deityId ? getDeityById(character.deityId) : undefined), [character.deityId]);
    const canChooseFont = deity?.font === 'both' && !hasVersatileFont(character);

    // Get divine font info
    const fontInfo = useMemo(() => {
        return getDivineFontInfo(character);
    }, [character]);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Chierico' : 'Cleric Management'}
            subtitle={activeTab === 'overview'
                ? (language === 'it' ? 'Panoramica' : 'Overview')
                : activeTab === 'domains'
                    ? language === 'it' ? 'Domini' : 'Domains'
                    : language === 'it' ? 'Sorgente Divina' : 'Divine Font'
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {t('actions.close') || 'Close'}
                    </button>
                </div>
            }
        >
            <div className="cleric-modal-content">
                {/* Tab Navigation */}
                <div className="cleric-tabs">
                    <button
                        className={`cleric-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`cleric-tab ${activeTab === 'domains' ? 'active' : ''}`}
                        onClick={() => setActiveTab('domains')}
                    >
                        <Icon name="domains" /> {language === 'it' ? 'Domini' : 'Domains'}
                        {domainInfo.hasDomains && (
                            <span className="badge">({domainInfo.selectedDomains.length})</span>
                        )}
                    </button>
                    <button
                        className={`cleric-tab ${activeTab === 'font' ? 'active' : ''}`}
                        onClick={() => setActiveTab('font')}
                    >
                        <Icon name="divine-font" /> {language === 'it' ? 'Sorgente' : 'Font'}
                        <span className="badge">({(fontInfo.fontType || 'healing') === 'healing' ? (language === 'it' ? 'Guarigione' : 'Healing') : (language === 'it' ? 'Danno' : 'Harmful')})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="overview-tab">
                        {/* Class Info */}
                        <div className="class-info">
                            <h3 className="section-title">
                                <Icon name="temple" /> {language === 'it' ? 'Chierico' : 'Cleric'} - {t('ui.levelAbbr')} {clericInfo.level}
                            </h3>
                            <p className="class-description">
                                {language === 'it'
                                    ? 'Il Chierico è un servitore divino, che canalizza il potere del suo dio per lanciare incantesimi, guarire i feriti e condannare i nemici. Attraverso la scelta della Sorgente Divina e dei Domini, il Chierico può adattare il proprio stile di gioco per essere un guaritore, un combattente o un equilibrato tra i due.'
                                    : 'The Cleric is a divine servant, channeling their deity\'s power to cast spells, heal the wounded, and harm their foes. Through the choice of Divine Font and Domains, the Cleric can adapt their playstyle to be a healer, a combatant, or a balanced mix of both.'
                                }
                            </p>
                        </div>

                        {/* CD reminder: spell DC in place of class DC / battle auras with class DC */}
                        {(() => {
                            const spec = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
                            const lvl = character.level || 1;
                            let text: string | undefined;
                            if (spec === 'doctrine_battle_creed') {
                                text = language === 'it'
                                    ? 'Promemoria: le tue aure di battaglia (Benedizione, Anatema) usano la CD di classe invece della CD degli incantesimi.'
                                    : 'Reminder: your battle auras (Bless, Bane) use your class DC instead of your spell DC.';
                            } else if ((spec === 'doctrine_warpriest' && lvl >= 7) || (spec !== 'doctrine_warpriest' && lvl >= 11)) {
                                text = language === 'it'
                                    ? 'Promemoria: puoi usare la tua CD degli incantesimi al posto della CD di classe (per i talenti che richiedono la CD di classe).'
                                    : 'Reminder: you can use your spell DC in place of your class DC (for feats that use the class DC).';
                            }
                            return text ? <div className="class-info"><p className="class-description cleric-dc-reminder"><Icon name="lightbulb" /> {text}</p></div> : null;
                        })()}

                        {/* Reminders for feats whose effect lands on targets, allies or the area around the character */}
                        {(() => {
                            const reminders = getClericFeatReminders(character);
                            if (reminders.length === 0) return null;
                            return (
                                <div className="class-info cleric-feat-reminders">
                                    <h4 className="section-title"><Icon name="lightbulb" /> {language === 'it' ? 'Promemoria talenti' : 'Feat reminders'}</h4>
                                    {reminders.map(r => (
                                        <p key={r.id} className="class-description">
                                            <strong>{language === 'it' ? r.nameIt : r.name}</strong>: {language === 'it' ? r.textIt : r.text}
                                        </p>
                                    ))}
                                </div>
                            );
                        })()}

                        {/* Deity */}
                        <div className="class-info">
                            <h3 className="section-title"><Icon name="deity" /> {language === 'it' ? 'Divinità' : 'Deity'}</h3>
                            {deity ? (
                                <div className="class-description">
                                    <p><strong>{language === 'it' && deity.nameIt ? deity.nameIt : deity.name}</strong>{deity.title ? ` — ${getDeityText(deity, 'title', language)}` : ''}</p>
                                    {deity.favoredWeapons.length > 0 && (
                                        <p>{t('deity.favoredWeapon')}: {deity.favoredWeapons.map(w => (language === 'it' && w.nameIt) || w.name).join(', ')}</p>
                                    )}
                                    {deity.skills.length > 0 && (
                                        <p>{t('deity.skill')}: {deity.skills.map(sk => (language === 'it' && sk.nameIt) || sk.name).join(', ')}</p>
                                    )}
                                    {deity.spells && deity.spells.length > 0 && (
                                        <p>{t('deity.clericSpells')}: {deity.spells.map(sp => `${sp.rank}: ${getDeitySpellName(sp.name, language)}`).join(', ')}</p>
                                    )}
                                </div>
                            ) : (
                                <p className="class-description">
                                    {language === 'it' ? 'Nessuna divinità scelta: selezionala nella Biografia.' : 'No deity chosen: select one in the Biography.'}
                                </p>
                            )}
                        </div>

                        {/* Key Features */}
                        <div className="key-features">
                            <h3 className="section-title">
                                {language === 'it' ? 'Caratteristiche Chiave' : 'Key Features'}
                            </h3>
                            <div className="feature-grid">
                                {/* Divine Font */}
                                <div className="feature-card">
                                    <div className="feature-icon"><Icon name="divine-font" /></div>
                                    <div className="feature-name">
                                        {language === 'it' ? 'Sorgente Divina' : 'Divine Font'}
                                    </div>
                                    <div className="feature-value">
                                        {fontInfo.fontType === 'healing'
                                            ? (language === 'it' ? 'Guarigione' : 'Healing')
                                            : (language === 'it' ? 'Dannosa' : 'Harmful')
                                        }
                                    </div>
                                    <div className="feature-description">
                                        {fontInfo.healWithD10 && (language === 'it' ? 'd10' : 'd10')}
                                        {fontInfo.harmWithD10 && (language === 'it' ? 'd10' : 'd10')}
                                    </div>
                                </div>

                                {/* Domain Spells */}
                                {domainInfo.hasDomains && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="domains" /></div>
                                        <div className="feature-name">
                                            {language === 'it' ? 'Incantesimi Dominio' : 'Domain Spells'}
                                        </div>
                                        <div className="feature-value">{domainInfo.summary.domainSpellsCount}</div>
                                        <div className="feature-description">
                                            {language === 'it' ? 'Incantesimi di focalizzazione dai domini' : 'Focus spells from domains'}
                                        </div>
                                    </div>
                                )}

                                {/* Domain Focus */}
                                {domainInfo.summary.hasDomainFocus && (
                                    <div className="feature-card">
                                        <div className="feature-icon"><Icon name="target" /></div>
                                        <div className="feature-name">
                                            {domainFocusName(language)}
                                        </div>
                                        <div className="feature-value">{language === 'it' ? 'Pieno' : 'Full'}</div>
                                        <div className="feature-description">
                                            {language === 'it' ? 'Rifocalizzare riempie tutta la Riserva di Focalizzazione' : 'Refocusing refills the whole focus pool'}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Domains Tab */}
                {activeTab === 'domains' && (
                    <div className="domains-tab">
                        <div className="domains-summary">
                            <h3 className="section-title">
                                {language === 'it' ? 'Informazioni Domini' : 'Domain Information'}
                            </h3>
                            <div className="domain-stats">
                                <div className="domain-stat">
                                    <div className="stat-label">
                                        {language === 'it' ? 'Domini Selezionati' : 'Selected Domains'}
                                    </div>
                                    <div className="stat-value">
                                        {domainInfo.selectedDomains.length} / {domainInfo.summary.totalSelections}
                                    </div>
                                </div>
                                <div className="domain-stat">
                                    <div className="stat-label">
                                        {language === 'it' ? 'Incantesimi Dominio' : 'Domain Spells'}
                                    </div>
                                    <div className="stat-value">{domainInfo.summary.domainSpellsCount}</div>
                                </div>
                                <div className="domain-stat">
                                    <div className="stat-label">
                                        {domainFocusName(language)}
                                    </div>
                                    <div className="stat-value">
                                        {domainInfo.summary.hasDomainFocus
                                            ? (language === 'it' ? 'Sì' : 'Yes')
                                            : (language === 'it' ? 'No' : 'No')
                                        }
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* the domain of some Domain Initiate copies is picked on the feat that grants them */}
                        <PlanChoiceSummary character={character} featSlugs={DOMAIN_SUMMARY_SLUGS} />
                        <div className="domains-list">
                            <h3 className="section-title">
                                {language === 'it' ? 'Tutti i Domini' : 'All Domains'}
                            </h3>
                            <div className="domains-grid">
                                {domainInfo.domains.map(domain => (
                                    <div
                                        key={domain.id}
                                        className={`domain-card ${domain.selected ? 'selected' : ''}`}
                                    >
                                        <div className="domain-header">
                                            <span className="domain-name">
                                                {language === 'it' ? domain.nameIt : domain.name}
                                            </span>
                                            {domain.selected && (
                                                <span className="domain-badge">
                                                    {language === 'it' ? 'Selezionato' : 'Selected'}
                                                </span>
                                            )}
                                        </div>
                                        <div className="domain-description">
                                            {language === 'it' ? domain.descriptionIt : domain.description}
                                        </div>
                                        {domain.hasAdvancedSpell && (
                                            <div className="domain-advanced">
                                                {language === 'it' ? 'Incantesimo Avanzato' : 'Advanced Spell'}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Font Tab */}
                {activeTab === 'font' && (
                    <div className="font-tab">
                        <div className="font-info">
                            <h3 className="section-title">
                                {language === 'it' ? 'Informazioni sulla Sorgente' : 'Font Information'}
                            </h3>
                            <div className="font-details">
                                <div className="font-type">
                                    <div className="stat-label">
                                        {language === 'it' ? 'Tipo di Sorgente' : 'Font Type'}
                                    </div>
                                    <div className="stat-value">
                                        {fontInfo.fontType === 'healing'
                                            ? (language === 'it' ? 'Guarigione' : 'Healing')
                                            : (language === 'it' ? 'Dannosa' : 'Harmful')
                                        }
                                    </div>
                                </div>
                                {fontInfo.healWithD10 && (
                                    <div className="font-bonus">
                                        <div className="stat-label">
                                            {language === 'it' ? 'Mani Guaritrici' : 'Healing Hands'}
                                        </div>
                                        <div className="stat-value">d10</div>
                                    </div>
                                )}
                                {fontInfo.harmWithD10 && (
                                    <div className="font-bonus">
                                        <div className="stat-label">
                                            {language === 'it' ? 'Mani Strazianti' : 'Harming Hands'}
                                        </div>
                                        <div className="stat-value">d10</div>
                                    </div>
                                )}
                                {fontInfo.versatileFont && (
                                    <div className="font-bonus">
                                        <div className="stat-label">
                                            {language === 'it' ? 'Sorgente Versatile' : 'Versatile Font'}
                                        </div>
                                        <div className="stat-value">
                                            {language === 'it' ? 'Entrambi' : 'Both'}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {canChooseFont && (
                            <div className="font-choice">
                                <h3 className="section-title">
                                    {language === 'it' ? 'Scelta della Sorgente Divina' : 'Divine Font Choice'}
                                </h3>
                                <p>
                                    {language === 'it'
                                        ? 'Il tuo dio permette entrambe le sorgenti: scegli Guarigione o Danno.'
                                        : 'Your deity allows either font: choose Healing or Harmful.'}
                                </p>
                                <PlanChoiceSummary character={character} ids={['cleric-font']} />
                            </div>
                        )}

                        <div className="font-description">
                            <p>
                                {language === 'it'
                                    ? 'La Sorgente Divina determina quale incantesimo puoi usare come incantesimo di focalizzazione: Guarigione o Danno.'
                                    : 'The Divine Font determines which focus spell you can use: Heal or Harm.'
                                }
                            </p>
                            <p>
                                {language === 'it'
                                    ? fontInfo.versatileFont
                                        ? 'Con il talento Sorgente Versatile, hai accesso a entrambi gli incantesimi.'
                                        : fontInfo.fontType === 'healing'
                                            ? 'Il tuo dio ti concede la Sorgente Curativa, permettendoti di usare Guarigione come incantesimo di focalizzazione.'
                                            : 'Il tuo dio ti concede la Sorgente Dannosa, permettendoti di usare Danno come incantesimo di focalizzazione.'
                                    : fontInfo.versatileFont
                                        ? 'With the Versatile Font feat, you have access to both spells.'
                                        : fontInfo.fontType === 'healing'
                                            ? 'Your deity grants you the Healing Font, allowing you to cast Heal as a focus spell.'
                                            : 'Your deity grants you the Harmful Font, allowing you to cast Harm as a focus spell.'
                                }
                            </p>
                        </div>
                    </div>
                )}

            </div>
        </DetailModal>
    );
};
