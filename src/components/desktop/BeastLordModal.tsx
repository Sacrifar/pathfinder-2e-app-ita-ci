import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Beast Lord Archetype Modal
 *
 * UI component for managing Beast Lord archetype features:
 * - United companion management
 * - Pack companion tracking
 * - Mental protection status
 */

import { useLanguage, useLocalizedFeatName } from '../../hooks/useLanguage';
import { Character } from '../../types/character';
import {
    getBeastLordSummary,
} from '../../utils/beastLord';
import '../../styles/beast-lord-modal.css';

interface BeastLordModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const BeastLordModal: React.FC<BeastLordModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    useBackToClose(isOpen, onClose);
    const { t } = useLanguage();
    const fn = useLocalizedFeatName();
    const summary = getBeastLordSummary(character);

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="detail-modal beast-lord-modal">
                <div className="modal-header">
                    <div className="modal-title-group">
                        <h2 className="modal-title">{t('beastLord.title')}</h2>
                    </div>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}>
                        <Icon name="close" />
                    </button>
                </div>
                <div className="modal-content beast-lord-modal-content">
                {/* United Companion */}
                <section className="modal-section">
                    <h3>{t('beastLord.unitedCompanion')}</h3>
                    <p className="text-sm text-gray-600">
                        {t('beastLord.uniteDesc')}
                    </p>

                    {summary.unitedCompanion ? (
                        <div className="companion-card">
                            <h4>{summary.unitedCompanion.name}</h4>
                            <p><strong>{t('beastLord.type')}</strong> {t(`beastLord.companionType.${summary.unitedCompanion.type}`)}</p>
                            <p><strong>{t('beastLord.canCommunicate')}</strong> {t(summary.unitedCompanion.canCommunicate ? 'oracle.yes' : 'oracle.no')}</p>
                        </div>
                    ) : (
                        <div className="form-group">
                            <label>{t('beastLord.companionName')}</label>
                            <PlanChoiceSummary character={character} featSlugs={['beast-lord-dedication']} />
                        </div>
                    )}
                </section>

                {/* Mental Protection */}
                {summary.hasDedication && (
                    <section className="modal-section">
                        <h3>{t('beastLord.sharedMentalProtection')}</h3>
                        <div className="ability-display">
                            <p><Icon name="check" /> {t('beastLord.saveDesc1')}</p>
                            <p><Icon name="check" /> {t('beastLord.saveDesc2')}</p>
                            <p className="text-sm text-gray-600">
                                {t('beastLord.appliesWhen')}
                            </p>
                        </div>
                    </section>
                )}

                {/* Pack of the Beast Lord */}
                <section className="modal-section">
                    <h3>{t('beastLord.pack')}</h3>
                    <div className={`feat-item ${summary.hasPack ? 'has-feat' : ''}`}>
                        <span className="feat-name">{fn('Pack of the Beast Lord')}</span>
                        <span className="feat-status">{summary.hasPack ? <Icon name="check" /> : '—'}</span>
                        {summary.hasPack && (
                            <p className="text-sm mt-2">
                                {t('beastLord.packDesc').replace('{count}', String(summary.companionCount))}
                            </p>
                        )}
                    </div>
                </section>

                {/* All Companions */}
                {summary.companions && summary.companions.length > 0 && (
                    <section className="modal-section">
                        <h3>{t('beastLord.allCompanions')}</h3>
                        <div className="companions-list">
                            {summary.companions.map((companion, index) => (
                                <div key={index} className="companion-card small">
                                    <h4>{companion.name}</h4>
                                    <p><strong>{t('beastLord.type')}</strong> {t(`beastLord.companionType.${companion.type}`)}</p>
                                    <p><strong>{t('beastLord.int')}</strong> {companion.intelligenceModifier >= 0 ? '+' : ''}{companion.intelligenceModifier}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
                </div>
            </div>
        </div>
    );
};

export default BeastLordModal;
