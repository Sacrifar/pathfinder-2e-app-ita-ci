import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Dragon Disciple Modal
 *
 * UI component for managing Dragon Disciple archetype features:
 * - Dragon type selection
 * - Resistance display
 * - Breath weapon status
 * - Claws of the Dragon status
 * - Shape of the Dragon status
 */

import { useLanguage, useLocalizedFeatName, useLocalizedName } from '../../hooks/useLanguage';
import { Character } from '../../types/character';
import {
    getDragonDiscipleSummary,
    getDragonDiscipleType,
    DRAGON_TYPES,
    type DragonType,
} from '../../utils/dragonDisciple';
import '../../styles/dragon-disciple-modal.css';

interface DragonDiscipleModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const DragonDiscipleModal: React.FC<DragonDiscipleModalProps> = ({
    isOpen,
    onClose,
    character,
}) => {
    useBackToClose(isOpen, onClose);
    const { t } = useLanguage();
    const fn = useLocalizedFeatName();
    const ln = useLocalizedName();
    const selectedDragonType = getDragonDiscipleType(character);

    const summary = getDragonDiscipleSummary(character);

    // Group dragons by damage type for easier selection
    const dragonsByDamageType: Record<string, DragonType[]> = {};
    Object.entries(DRAGON_TYPES).forEach(([key, dragon]) => {
        if (!dragonsByDamageType[dragon.damageType]) {
            dragonsByDamageType[dragon.damageType] = [];
        }
        dragonsByDamageType[dragon.damageType].push({ ...dragon, id: key });
    });

    const damageTypeOrder: string[] = ['acid', 'cold', 'electricity', 'fire', 'poison', 'piercing', 'bludgeoning', 'mental', 'void'];

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="detail-modal dragon-disciple-modal">
                <div className="modal-header">
                    <div className="modal-title-group">
                        <h2 className="modal-title">{t('dragonDisciple.title')}</h2>
                    </div>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}>
                        <Icon name="close" />
                    </button>
                </div>
                <div className="modal-content dragon-disciple-modal-content">
                <PlanChoiceSummary character={character} featSlugs={['dragon-disciple-dedication']} />
                {/* Dragon Type Selection */}
                <section className="modal-section">
                    <h3>{t('dragonDisciple.dragonType')}</h3>
                    <p className="text-sm text-gray-600">
                        {selectedDragonType && DRAGON_TYPES[selectedDragonType] ? `${t('dragonDisciple.currentType')}: ${ln(DRAGON_TYPES[selectedDragonType])}` : t('dragonDisciple.noDragonType')}
                    </p>

                    <div className="dragon-type-grid">
                        {damageTypeOrder.map(damageType => {
                            if (!dragonsByDamageType[damageType]?.length) return null;
                            return (
                                <div key={damageType} className="damage-type-group">
                                    <h4 className="text-capitalize">{t(`damage.${damageType}`)}</h4>
                                    {dragonsByDamageType[damageType].map(dragon => (
                                        <span
                                            key={dragon.id}
                                            className={`dragon-type-button ${selectedDragonType === dragon.id ? 'selected' : ''}`}
                                        >
                                            {ln(dragon)}
                                        </span>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Resistance Display */}
                {summary.hasDedication && summary.resistance !== undefined && (
                    <section className="modal-section">
                        <h3>{t('dragonDisciple.resistance')}</h3>
                        <div className="resistance-display">
                            <span className="resistance-value">{summary.resistance}</span>
                            {summary.resistanceType && <span className="resistance-type text-capitalize">{t(`damage.${summary.resistanceType}`)}</span>}
                        </div>
                    </section>
                )}

                {/* Feat Status */}
                <section className="modal-section">
                    <h3>{t('dragonDisciple.abilities')}</h3>
                    <ul className="feat-list">
                        <li className={`feat-item ${summary.hasBreathWeapon ? 'has-feat' : ''}`}>
                            <span className="feat-name">{fn('Breath of the Dragon')}</span>
                            <span className="feat-status">{summary.hasBreathWeapon ? <Icon name="check" /> : '—'}</span>
                        </li>
                        <li className={`feat-item ${summary.hasClaws ? 'has-feat' : ''}`}>
                            <span className="feat-name">{fn('Claws of the Dragon')}</span>
                            <span className="feat-status">{summary.hasClaws ? <Icon name="check" /> : '—'}</span>
                        </li>
                        <li className={`feat-item ${summary.hasDragonForm ? 'has-feat' : ''}`}>
                            <span className="feat-name">{fn('Shape of the Dragon')}</span>
                            <span className="feat-status">
                                {summary.hasDragonForm ? <><Icon name="check" /> ({t('spell.rank')} {summary.dragonFormRank})</> : '—'}
                            </span>
                        </li>
                    </ul>
                </section>

                {/* Dragon Type Info */}
                {selectedDragonType && (
                    <section className="modal-section">
                        <h3>{t('dragonDisciple.dragonInfo')}</h3>
                        {(() => {
                            const dragonInfo = DRAGON_TYPES[selectedDragonType];
                            if (!dragonInfo) return null;
                            return (
                                <div className="dragon-info">
                                    <p><strong>{t('dragon.name')}</strong> {ln(dragonInfo)}</p>
                                    <p><strong>{t('dragon.resistance')}</strong> {t(`damage.${dragonInfo.damageType}`)}</p>
                                    <p><strong>{t('dragon.breathWeapon')}</strong> {t(`damage.${dragonInfo.breathDamageType}`)}</p>
                                </div>
                            );
                        })()}
                    </section>
                )}
                </div>
            </div>
        </div>
    );
};

export default DragonDiscipleModal;
