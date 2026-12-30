import { languageLabel } from '../../data/languages';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { ConditionalSpeed, SenseDetail, Speed } from '../../types';
import { SessionLink } from './SessionLink';
import { FreeDiceRoller } from '../common/FreeDiceRoller';
import { Icon } from '../common/Icon';
import { formatDistance } from '../../utils/formatDistance';
import { formatSpeedLine, formatTypedSpeed, hinderingSpeedLabel } from '../../utils/speedLabel';
import { situationalSource } from '../../utils/sourceNameLabel';
import { getAbilityModifier } from '../../utils/abilityModifier';

interface TopBarProps {
    characterName: string;
    className: string;
    level: number;
    xp?: number;
    size?: string;
    speed?: number;
    /** Swim/climb/fly/burrow speeds shown after the land Speed */
    otherSpeeds?: Omit<Speed, 'land'>;
    conditionalSpeeds?: ConditionalSpeed[];
    hinderingPenalty?: number;
    senses?: string[];
    /** Senses with acuity/range (and situational ones); preferred over `senses` when present */
    senseDetails?: SenseDetail[];
    /** Sizes the ancestry lets the player pick (Automaton, Fleshwarp, Awakened Animal) */
    sizeOptions?: string[];
    ancestrySize?: string;
    onAncestrySizeChange?: (size: string) => void;
    languages?: string[];
    abilityScores?: {
        str: number;
        dex: number;
        con: number;
        int: number;
        wis: number;
        cha: number;
    };
    onMenuClick: () => void;
    onRestClick: () => void;
    onLevelChange?: (newLevel: number) => void;
    onNameChange?: (newName: string) => void;
    onClassClick?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
    characterName,
    className,
    level,
    xp = 0,
    size = 'Medium',
    speed = 25,
    otherSpeeds,
    conditionalSpeeds,
    hinderingPenalty,
    senses,
    senseDetails,
    sizeOptions,
    ancestrySize,
    onAncestrySizeChange,
    languages,
    abilityScores,
    onMenuClick,
    onRestClick: _onRestClick,
    onLevelChange,
    onNameChange,
    onClassClick,
}) => {
    const { t, language, toggleLanguage } = useLanguage();
    const [isEditingName, setIsEditingName] = useState(false);

    const dist = (feet: number) => formatDistance(feet, language);
    const tr = (k: string, fallback: string) => { const v = t(k); return v === k ? fallback : v; };
    const sizeLabel = (s: string) => tr('pets.size.' + String(s).toLowerCase(), s);
    const speedText = formatSpeedLine(speed, otherSpeeds, t, language);
    const situationalSpeeds = (conditionalSpeeds || []).length > 0
        ? `${t('stats.situational')}: ${conditionalSpeeds!.map(c => `${formatTypedSpeed(c.type, c.value, t, language)} (${situationalSource(c, language)})`).join(', ')}`
        : '';
    const speedDetails = [hinderingSpeedLabel(hinderingPenalty, language), situationalSpeeds].filter(Boolean).join(' · ');
    const senseText = (d: SenseDetail) => {
        const extra = [d.acuity ? tr(`senses.acuity.${d.acuity}`, d.acuity) : '', d.range ? dist(d.range) : ''].filter(Boolean).join(' ');
        return `${tr(`senses.${d.type}`, d.type)}${extra ? ` (${extra})` : ''}`;
    };
    const visibleSenses: SenseDetail[] = senseDetails
        ? senseDetails.filter(d => !d.conditional)
        : (senses || []).map(type => ({ type, source: '' }));
    const conditionalSenses = (senseDetails || []).filter(d => d.conditional);
    const activeSenses = visibleSenses.map(senseText).join(', ');
    const situationalSenses = (full: boolean) => conditionalSenses.length > 0
        ? `${t('stats.situational')}: ${conditionalSenses.map(d => `${senseText(d)} (${!full && d.condition ? d.condition : situationalSource(d, language)})`).join(', ')}`
        : '';
    const [editingName, setEditingName] = useState(characterName);

    const handleLevelUp = () => {
        if (level < 20 && onLevelChange) {
            onLevelChange(level + 1);
        }
    };

    const handleLevelDown = () => {
        if (level > 1 && onLevelChange) {
            onLevelChange(level - 1);
        }
    };

    const handleStartEditingName = () => {
        setEditingName(characterName);
        setIsEditingName(true);
    };

    const handleSaveName = () => {
        if (editingName.trim() && onNameChange) {
            onNameChange(editingName.trim());
        }
        setIsEditingName(false);
    };

    const handleCancelEditName = () => {
        setEditingName(characterName);
        setIsEditingName(false);
    };

    useBackToClose(isEditingName, handleCancelEditName);

    return (
        <div className="desktop-topbar">
            <div className="topbar-left">
                <button className="topbar-menu-btn" onClick={onMenuClick}>
                    <Icon name="menu" size={18} />
                    <span>{t('nav.menu') || 'Menu'}</span>
                </button>
                {/* Left edge: stays visible even when the right-hand controls overflow a narrow window */}
                <SessionLink />
            </div>

            <div className="topbar-center">
                <div className="character-identity">
                    <div className="character-name-row">
                        <span className="character-name" title={characterName || undefined}>
                            {characterName || t('character.unnamed')}
                        </span>
                        {onNameChange && (
                            <button
                                className="name-edit-btn"
                                data-testid="edit-name"
                                onClick={handleStartEditingName}
                                title={t('actions.edit') || 'Edit name'}
                                aria-label={t('actions.edit') || 'Edit name'}
                            >
                                <Icon name="edit" />
                            </button>
                        )}
                    </div>
                    <span
                        className="character-class"
                        data-testid="open-class"
                        onClick={onClassClick}
                        role={onClassClick ? 'button' : undefined}
                        tabIndex={onClassClick ? 0 : undefined}
                        onKeyDown={onClassClick ? e => {
                            // Da tastiera come il clic (Invio / Spazio); il tasto non deve far scorrere la pagina
                            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClassClick(); }
                        } : undefined}
                        title={onClassClick ? (t('sheet.classMechanics') || 'Class mechanics') : undefined}
                        style={onClassClick ? { cursor: 'pointer', textDecoration: 'underline dotted' } : undefined}
                    >{className}</span>
                </div>
                <div className="character-progress">
                    <div className="level-display-value">
                        <span className="progress-label">{t('builder.level') || t('ui.levelAbbr')}</span>
                        <span className="progress-value">{level}</span>
                    </div>
                    <div className="xp-display">
                        <span className="progress-label">{t('builder.xp') || 'XP'}</span>
                        <span className="progress-value">{xp}</span>
                    </div>
                </div>
                <div className="character-physical">
                    <div className="physical-stat">
                        <span className="physical-label">{t('stats.size') || 'Size'}</span>
                        {sizeOptions && sizeOptions.length > 1 && onAncestrySizeChange ? (
                            <select
                                className="physical-size-select"
                                value={ancestrySize || sizeOptions.find(o => sizeLabel(o) === sizeLabel(size)) || ''}
                                onChange={e => onAncestrySizeChange(e.target.value)}
                                title={t('stats.ancestrySize')}
                                aria-label={t('stats.ancestrySize')}
                            >
                                {!ancestrySize && !sizeOptions.some(o => sizeLabel(o) === sizeLabel(size)) && <option value="">{sizeLabel(size)}</option>}
                                {sizeOptions.map(o => <option key={o} value={o}>{sizeLabel(o)}</option>)}
                            </select>
                        ) : (
                            <span className="physical-value">{sizeLabel(size)}</span>
                        )}
                    </div>
                    {/* Situational Speeds in plain sight (as on mobile): the block shrinks with an ellipsis like senses, the full text stays in `title` */}
                    <div className={`physical-stat${speedDetails ? ' physical-stat-optional' : ''}`} title={speedDetails ? `${speedText}. ${speedDetails}` : undefined}>
                        <span className="physical-label">{t('stats.speed') || 'Speed'}</span>
                        <span className="physical-value">
                            {speedText}
                            {speedDetails && <small>{' · '}{speedDetails}</small>}
                        </span>
                    </div>
                    {(visibleSenses.length > 0 || conditionalSenses.length > 0) && (
                        <div className="physical-stat physical-stat-optional physical-stat-senses" title={[activeSenses, situationalSenses(true)].filter(Boolean).join(' · ')}>
                            <span className="physical-label">{t('stats.senses') || 'Senses'}</span>
                            {activeSenses && <span className="physical-value">{activeSenses}</span>}
                            {conditionalSenses.length > 0 && <small className="physical-value">{situationalSenses(false)}</small>}
                        </div>
                    )}
                    {languages && languages.length > 0 && (() => {
                        const languageNames = languages.map(l => languageLabel(l, language)).join(', ');
                        return (
                            <div className="physical-stat physical-stat-optional physical-stat-languages" title={languageNames}>
                                <span className="physical-label">{t('stats.languages') || 'Languages'}</span>
                                <span className="physical-value topbar-languages">{languageNames}</span>
                            </div>
                        );
                    })()}
                </div>
                {/* Ability Scores */}
                {abilityScores && (
                    <div className="ability-scores-bar">
                        {Object.entries(abilityScores).map(([key, value]) => {
                            const modifier = getAbilityModifier(value);
                            const modStr = modifier >= 0 ? `+${modifier}` : `${modifier}`;
                            return (
                                <div key={key} className="ability-score-mini">
                                    <span className="ability-name">{t('stats.' + key) || key.toUpperCase()}</span>
                                    <div className="ability-score-content">
                                        <span className="ability-value">{value}</span>
                                        <span className="ability-modifier">{modStr}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="topbar-right">
                {/* Level Controls */}
                {onLevelChange && (
                    <div className="level-controls">
                        <button
                            className="level-btn"
                            onClick={handleLevelDown}
                            disabled={level <= 1}
                            title={t('ui.levelDown')}
                            aria-label={t('ui.levelDown')}
                        >
                            −
                        </button>
                        <button
                            className="level-btn"
                            onClick={handleLevelUp}
                            disabled={level >= 20}
                            title={t('ui.levelUp')}
                            aria-label={t('ui.levelUp')}
                        >
                            +
                        </button>
                    </div>
                )}
                <FreeDiceRoller />
                <button
                    className="topbar-btn"
                    onClick={toggleLanguage}
                    aria-label={language === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
                    title={language === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
                >
                    <Icon name="globe" />
                    <span>{language === 'en' ? 'EN' : 'IT'}</span>
                </button>
            </div>

            {/* Edit Name Modal */}
            {isEditingName && (
                <div
                    data-modal-overlay
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999
                    }}
                    onClick={handleCancelEditName}
                >
                    <div role="dialog" aria-modal="true" aria-label={t('character.editName')}
                        style={{
                            background: 'var(--bg-elevated, #1a1a1a)',
                            borderRadius: '12px',
                            padding: '24px',
                            maxWidth: '400px',
                            width: '90%',
                            border: '1px solid var(--border-primary, #333)'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ marginBottom: '16px', color: 'var(--text-primary, #fff)' }}>
                            {t('character.editName') || 'Edit Character Name'}
                        </h3>
                        <input
                            type="text"
                            data-testid="character-name"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveName();
                            }}
                            autoFocus
                            style={{
                                width: '100%',
                                padding: '10px 12px',
                                background: 'var(--bg-secondary, #2a2a2a)',
                                border: '1px solid var(--border-primary, #333)',
                                borderRadius: '6px',
                                color: 'var(--text-primary, #fff)',
                                fontSize: '16px',
                                marginBottom: '20px',
                                boxSizing: 'border-box'
                            }}
                        />
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                            <button
                                data-modal-close
                                onClick={handleCancelEditName}
                                style={{
                                    padding: '10px 20px',
                                    background: 'var(--bg-elevated, #2a2a2a)',
                                    color: 'var(--text-primary, #fff)',
                                    border: '1px solid var(--border-primary, #333)',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                {t('actions.cancel') || 'Cancel'}
                            </button>
                            <button
                                onClick={handleSaveName}
                                disabled={!editingName.trim()}
                                style={{
                                    padding: '10px 20px',
                                    background: 'var(--color-primary, #3b82f6)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: editingName.trim() ? 'pointer' : 'not-allowed',
                                    opacity: editingName.trim() ? 1 : 0.5
                                }}
                            >
                                {t('actions.save') || 'Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TopBar;
