import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
import { cleanDescriptionForDisplay } from '../../data/pf2e-loader';
import React, { useEffect, useRef, type ReactNode } from 'react';
import { localizeTrait } from '../../utils/traitLabel';
import { abilityShortLabel } from '../../utils/customPackLabels';
import { useLanguage } from '../../hooks/useLanguage';
import { useBackToClose } from '../../hooks/useBackToClose';
import { registerDetailModal, shouldCloseOnEscape } from '../../utils/detailModalEscape';
import { ActionIcon } from '../../utils/actionIcons';
import { Icon } from '../common/Icon';
import { actionNameTranslations } from '../../data/translations';
import { skills as skillDefs } from '../../data/skills';

interface DetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: ReactNode;
    children: React.ReactNode;
    actions?: React.ReactNode;
}

export const DetailModal: React.FC<DetailModalProps> = ({
    isOpen,
    onClose,
    title,
    subtitle,
    children,
    actions,
}) => {
    const { t } = useLanguage();
    useBackToClose(isOpen, onClose);
    const overlayRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    // Esc closes the topmost detail modal (focus and scroll are untouched: the listener only reacts to the key)
    useEffect(() => {
        if (!isOpen) return;
        const id = Symbol('detail-modal');
        const unregister = registerDetailModal(id);
        const onKeyDown = (e: KeyboardEvent) => {
            const dialogTarget = e.target instanceof Element ? e.target.closest('[role="dialog"]') : null;
            if (shouldCloseOnEscape({ key: e.key, defaultPrevented: e.defaultPrevented, dialogTarget }, id, dialog => overlayRef.current?.contains(dialog as Node) ?? false)) onCloseRef.current();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            unregister();
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div className="modal-overlay" data-escape-managed ref={overlayRef} onClick={handleOverlayClick}>
            <div className="detail-modal">
                <div className="modal-header">
                    <div className="modal-title-group">
                        <h2 className="modal-title">{title}</h2>
                        {subtitle && <span className="modal-subtitle">{subtitle}</span>}
                    </div>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}>
                        <Icon name="close" />
                    </button>
                </div>
                <div className="modal-content">
                    {children}
                </div>
                {actions && (
                    <div className="modal-footer">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
};

// Action Detail Content
interface ActionDetailProps {
    name: string;
    /** Missing for a passive ability listed among the actions (Host Spirit) */
    cost?: '1' | '2' | '3' | 'free' | 'reaction';
    description: string;
    rawDescription?: string;
    traits: string[];
    skill?: string;
}

export const ActionDetailContent: React.FC<ActionDetailProps> = ({
    cost,
    description,
    rawDescription,
    traits,
    skill,
}) => {
    const { t, language } = useLanguage();

    return (
        <div className="action-detail-content">
            {cost && <div className="action-cost-display">
                <span className="cost-icon"><ActionIcon cost={cost} /></span>
            </div>}
            <p className="action-full-description"><DegreeOfSuccessText text={cleanDescriptionForDisplay(rawDescription || description, language)} /></p>
            {skill && (
                <div className="action-skill-info">
                    <span className="skill-label">{t('filters.skill') || 'Skill'}:</span>
                    <span className="skill-value">{(() => {
                        // The skill of the action in the language of the sheet (the card tag already does it: ActionsPanel); a skill not in the list (a Lore) stays as written
                        const def = skillDefs.find(s => s.id === skill.toLowerCase() || s.name.toLowerCase() === skill.toLowerCase());
                        return def ? (language === 'it' ? def.nameIt : def.name) : skill;
                    })()}</span>
                </div>
            )}
            {traits.length > 0 && (
                <div className="action-traits-list">
                    <span className="traits-label">{t('ui.traits')}:</span>
                    <div className="traits-container">
                        {traits.map(trait => (
                            <span key={trait} className="trait-badge">{localizeTrait(trait, language, t)}</span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// Weapon Detail Content
interface WeaponDetailProps {
    name: string;
    attackBonus: number;
    damage: string;
    damageType: string;
    traits: string[];
    hands: number;
    category?: string;
}

export const WeaponDetailContent: React.FC<WeaponDetailProps> = ({
    attackBonus,
    damage,
    damageType,
    traits,
    hands,
    category,
}) => {
    const { t, language } = useLanguage();

    const formatMod = (n: number) => n >= 0 ? `+${n}` : `${n}`;

    return (
        <div className="weapon-detail-content">
            <div className="weapon-main-stats">
                <div className="stat-block attack">
                    <span className="stat-value">{formatMod(attackBonus)}</span>
                    <span className="stat-label">{t('stats.attack') || 'Attack'}</span>
                </div>
                <div className="stat-block damage">
                    <span className="stat-value">{damage}</span>
                    <span className="stat-label">{damageType}</span>
                </div>
            </div>
            <div className="weapon-info-grid">
                <div className="info-row">
                    <span className="info-label">{t('stats.hands') || 'Hands'}</span>
                    <span className="info-value">{hands}</span>
                </div>
                {category && (
                    <div className="info-row">
                        <span className="info-label">{t('browse.category')}</span>
                        <span className="info-value">{category}</span>
                    </div>
                )}
            </div>
            {traits.length > 0 && (
                <div className="weapon-traits-section">
                    <span className="traits-label">{t('ui.traits')}</span>
                    <div className="traits-container">
                        {traits.map(trait => (
                            <span key={trait} className="trait-badge">{localizeTrait(trait, language, t)}</span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// Skill Detail Content
interface SkillDetailProps {
    name: string;
    modifier: number;
    proficiency: string;
    ability: string;
    actions?: { name: string; cost: string; description: string }[];
}

export const SkillDetailContent: React.FC<SkillDetailProps> = ({
    modifier,
    proficiency,
    ability,
    actions = [],
}) => {
    const { t, language } = useLanguage();

    const formatMod = (n: number) => n >= 0 ? `+${n}` : `${n}`;

    const getProfLabel = (prof: string) => {
        switch (prof) {
            case 'untrained': return 'U';
            case 'trained': return 'T';
            case 'expert': return 'E';
            case 'master': return 'M';
            case 'legendary': return 'L';
            default: return 'U';
        }
    };

    return (
        <div className="skill-detail-content">
            <div className="skill-main-display">
                <span className="skill-modifier-large">{formatMod(modifier)}</span>
                <span className="skill-proficiency-badge">{getProfLabel(proficiency)}</span>
            </div>
            <div className="skill-breakdown">
                <span className="ability-key">{abilityShortLabel(t, ability)}</span>
            </div>
            {actions.length > 0 && (
                <div className="skill-actions-section">
                    <h4>{t('tabs.actions') || 'Actions'}</h4>
                    <div className="skill-actions-list">
                        {actions.map(action => (
                            <div key={action.name} className="skill-action-item">
                                <span className="action-cost-mini">{action.cost}</span>
                                <span className="action-name">{language === 'it' ? (actionNameTranslations[action.name] || action.name) : action.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DetailModal;
