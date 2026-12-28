import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Ghost Archetype Modal
 *
 * UI component for managing Ghost archetype features:
 * - Bound site selection
 * - Unfinished business tracking
 * - Ectoplasmic abilities status
 */

import { useLanguage } from '../../hooks/useLanguage';
import { Character } from '../../types/character';
import {
    getGhostSummary,
} from '../../utils/ghostArchetype';
import '../../styles/ghost-modal.css';

interface GhostModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const GhostModal: React.FC<GhostModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    useBackToClose(isOpen, onClose);
    const { t } = useLanguage();
    const summary = getGhostSummary(character);

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="detail-modal ghost-modal">
                <div className="modal-header">
                    <div className="modal-title-group">
                        <h2 className="modal-title">{t('l10n.ghostArchetype')}</h2>
                    </div>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}>
                        <Icon name="close" />
                    </button>
                </div>
                <div className="modal-content ghost-modal-content">
                {/* Ghost Traits Summary */}
                <section className="modal-section">
                    <h3>{t('ghost.traits')}</h3>
                    <div className="traits-list">
                        <span className="trait-badge">{t('ghost.trait.incorporeal')}</span>
                        <span className="trait-badge">{t('ghost.trait.undead')}</span>
                        <span className="trait-badge">{t('ghost.trait.spirit')}</span>
                        <span className="trait-badge">{t('ghost.trait.ghost')}</span>
                    </div>
                </section>

                {/* Ties that Bind */}
                <section className="modal-section">
                    <h3>{t('ghost.tiesThatBind')}</h3>

                    <PlanChoiceSummary character={character} featSlugs={['ghost-dedication']} />
                </section>

                {/* Ghost Abilities */}
                <section className="modal-section">
                    <h3>{t('ghost.abilities')}</h3>
                    <ul className="feat-list">
                        <li className={`feat-item ${summary.hasPassThrough ? 'has-feat' : ''}`}>
                            <span className="feat-name">{t('ghost.passThrough')}</span>
                            <span className="feat-status">{summary.hasPassThrough ? <Icon name="check" /> : '—'}</span>
                            <span className="feat-desc">{t('ghost.passThroughDesc')}</span>
                        </li>
                    </ul>
                </section>

                {/* Ghost Unarmed Changes */}
                {summary.hasDedication && (
                    <section className="modal-section">
                        <h3>{t('ghost.unarmedChanges')}</h3>
                        <ul className="changes-list">
                            <li><Icon name="check" /> {t('l10n.ghostChangeMagical')}</li>
                            <li><Icon name="check" /> {t('l10n.ghostChangeVoid')}</li>
                            <li><Icon name="check" /> {t('l10n.ghostChangeTouch')}</li>
                        </ul>
                    </section>
                )}
                </div>
            </div>
        </div>
    );
};

export default GhostModal;
