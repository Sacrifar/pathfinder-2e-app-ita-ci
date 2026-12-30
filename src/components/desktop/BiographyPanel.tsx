import { Icon } from '../common/Icon';
/**
 * BiographyPanel Component
 * Character biography, appearance, and personality details
 */

import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character, CharacterBiography } from '../../types';
import { getDeityById } from '../../data/deities';
import {
    canChooseSanctification,
    getEffectiveSanctification,
    getSanctificationOptions,
    type Sanctification,
} from '../../utils/championSanctification';
import { dataUrlBytes, isDataImageUrl, uploadAvatar } from '../../utils/avatarImage';

interface BiographyPanelProps {
    character: Character;
    onBiographyUpdate: (biography: CharacterBiography) => void;
    onDeitySelect?: () => void;
    onSanctificationChange?: (value: Sanctification) => void;
}

export const BiographyPanel: React.FC<BiographyPanelProps> = ({
    character,
    onBiographyUpdate,
    onDeitySelect,
    onSanctificationChange,
}) => {
    const { t, language } = useLanguage();
    const biography = character.biography || {};
    const deity = character.deityId ? getDeityById(character.deityId) : null;

    const updateField = (field: keyof CharacterBiography, value: string) => {
        const updated = { ...biography, [field]: value };
        onBiographyUpdate(updated);
    };

    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [avatarMessage, setAvatarMessage] = React.useState<{ kind: 'error' | 'warning'; text: string } | null>(null);
    const uploadedAvatar = isDataImageUrl(biography.avatarUrl);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // permette di scegliere di nuovo lo stesso file
        if (!file) return;
        setAvatarMessage(null);
        const outcome = await uploadAvatar(file, biography, onBiographyUpdate);
        if (!outcome.ok) {
            setAvatarMessage({
                kind: 'error',
                text: outcome.error === 'not-image' ? t('biography.avatarNotImage') : t('biography.avatarDecodeFailed'),
            });
        } else if (outcome.result.tooLarge) {
            setAvatarMessage({ kind: 'warning', text: t('biography.avatarTooLarge') });
        }
    };

    const handleRemoveAvatar = () => {
        setAvatarMessage(null);
        updateField('avatarUrl', '');
    };

    return (
        <div className="biography-panel">
            <div className="panel-header">
                <h3><Icon name="user" /> {t('biography.title') || 'Biography & Appearance'}</h3>
            </div>

            {/* Avatar Section */}
            <div className="avatar-section">
                <div className="avatar-container">
                    {biography.avatarUrl ? (
                        <img
                            key={uploadedAvatar ? `uploaded-${biography.avatarUrl.length}` : biography.avatarUrl}
                            src={biography.avatarUrl}
                            alt={character.name}
                            className="avatar-image"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                            }}
                        />
                    ) : (
                        <div className="avatar-placeholder">
                            <span className="avatar-placeholder-text">{(character.name || '?').charAt(0).toUpperCase()}</span>
                        </div>
                    )}
                </div>
                <div className="avatar-controls">
                    <div className="avatar-buttons">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="avatar-file-input"
                            hidden
                            onChange={handleFileChange}
                        />
                        <button
                            type="button"
                            className="btn btn-primary btn-sm avatar-upload-btn"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {t('biography.avatarUpload')}
                        </button>
                        {biography.avatarUrl && (
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm avatar-remove-btn"
                                onClick={handleRemoveAvatar}
                            >
                                {t('biography.avatarRemove')}
                            </button>
                        )}
                    </div>
                    {uploadedAvatar && (
                        <div className="avatar-uploaded-note">
                            {t('biography.avatarUploaded')} ({Math.max(1, Math.round(dataUrlBytes(biography.avatarUrl || '') / 1024))} KB)
                        </div>
                    )}
                    {avatarMessage && (
                        <div className={`avatar-message avatar-message-${avatarMessage.kind}`} role={avatarMessage.kind === 'error' ? 'alert' : 'status'}>
                            {avatarMessage.text}
                        </div>
                    )}
                    <input
                        type="text"
                        aria-label={t('biography.avatarOrLink')}
                        placeholder={`${t('biography.avatarOrLink')}: ${t('biography.avatarUrl') || 'Image URL...'}`}
                        value={uploadedAvatar ? '' : biography.avatarUrl || ''}
                        onChange={(e) => {
                            setAvatarMessage(null);
                            updateField('avatarUrl', e.target.value);
                        }}
                        className="avatar-url-input"
                    />
                </div>
            </div>

            {/* Deity */}
            <div className="bio-section deity-section">
                <div className="deity-field">
                    <label>{t('deity.selectDeity') || 'Deity'}</label>
                    {deity ? (
                        <div className="deity-display">
                            <span className="deity-name">
                                {language === 'it' && deity.nameIt ? deity.nameIt : deity.name}
                            </span>
                            <span className="deity-font-badge">
                                {deity.font === 'heal' && <Icon name="heal-font" label={t('spells.restricted.heal') || 'Heal'} />}
                                {deity.font === 'harm' && <Icon name="harm-font" label={t('spells.restricted.harm') || 'Harm'} />}
                                {deity.font === 'both' && <Icon name="dual-font" label={`${t('spells.restricted.heal') || 'Heal'} / ${t('spells.restricted.harm') || 'Harm'}`} />}
                            </span>
                            {onDeitySelect && (
                                <button
                                    className="change-deity-btn"
                                    onClick={onDeitySelect}
                                >
                                    {t('actions.change') || 'Change'}
                                </button>
                            )}
                        </div>
                    ) : (
                        <button
                            className="select-deity-btn"
                            style={{ marginLeft: 8 }}
                            onClick={onDeitySelect}
                        >
                            + {t('deity.select') || 'Select Deity'}
                        </button>
                    )}
                </div>
                {onSanctificationChange && canChooseSanctification(character) && (
                    <div className="deity-field sanctification-field">
                        <label htmlFor="sanctification-select">{t('deity.sanctification')}</label>
                        <select
                            id="sanctification-select"
                            value={getEffectiveSanctification(character) ?? 'none'}
                            onChange={(e) => onSanctificationChange(e.target.value as Sanctification)}
                            title={t('deity.sanctChoiceHint')}
                        >
                            {getSanctificationOptions(character).map(option => (
                                <option key={option} value={option}>
                                    {option === 'holy' ? t('deity.sanctHoly') : option === 'unholy' ? t('deity.sanctUnholy') : t('deity.sanctNone')}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Quick Stats */}
            <div className="bio-section quick-stats">
                <h4>{t('biography.quickStats') || 'Quick Stats'}</h4>
                <div className="quick-stats-grid">
                    <div className="stat-field">
                        <label>{t('biography.age') || 'Age'}</label>
                        <input
                            type="text"
                            placeholder="25"
                            value={biography.age || ''}
                            onChange={(e) => updateField('age', e.target.value)}
                        />
                    </div>
                    <div className="stat-field">
                        <label>{t('biography.gender') || 'Gender'}</label>
                        <input
                            type="text"
                            placeholder={t('biography.genderPlaceholder') || 'Male, Female, Non-binary...'}
                            value={biography.gender || ''}
                            onChange={(e) => updateField('gender', e.target.value)}
                        />
                    </div>
                    <div className="stat-field">
                        <label>{t('biography.pronouns') || 'Pronouns'}</label>
                        <input
                            type="text"
                            placeholder={t('ui.pronounsPlaceholder')}
                            value={biography.pronouns || ''}
                            onChange={(e) => updateField('pronouns', e.target.value)}
                        />
                    </div>
                    <div className="stat-field">
                        <label>{t('biography.height') || 'Height'}</label>
                        <input
                            type="text"
                            placeholder={language === 'it' ? "1,75 m" : "5'9\""}
                            value={biography.height || ''}
                            onChange={(e) => updateField('height', e.target.value)}
                        />
                    </div>
                    <div className="stat-field">
                        <label>{t('biography.weight') || 'Weight'}</label>
                        <input
                            type="text"
                            placeholder={language === 'it' ? "70 kg" : "154 lbs"}
                            value={biography.weight || ''}
                            onChange={(e) => updateField('weight', e.target.value)}
                        />
                    </div>
                    <div className="stat-field">
                        <label>{t('biography.ethnicity') || 'Ethnicity'}</label>
                        <input
                            type="text"
                            placeholder={t('biography.ethnicityPlaceholder') || 'Human, Elf, Dwarf...'}
                            value={biography.ethnicity || ''}
                            onChange={(e) => updateField('ethnicity', e.target.value)}
                        />
                    </div>
                    <div className="stat-field full-width">
                        <label>{t('biography.nationality') || 'Nationality'}</label>
                        <input
                            type="text"
                            placeholder={t('biography.nationalityPlaceholder') || 'Chelish, Taldan, Varisian...'}
                            value={biography.nationality || ''}
                            onChange={(e) => updateField('nationality', e.target.value)}
                        />
                    </div>
                    <div className="stat-field full-width">
                        <label>{t('biography.birthplace') || 'Birthplace'}</label>
                        <input
                            type="text"
                            placeholder={t('biography.birthplacePlaceholder') || 'Magnimar, Sandpoint, Westcrown...'}
                            value={biography.birthplace || ''}
                            onChange={(e) => updateField('birthplace', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Appearance */}
            <div className="bio-section">
                <h4>{t('biography.appearance') || 'Physical Appearance'}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.appearancePlaceholder') || 'Describe your character\'s physical appearance... Hair color, eye color, distinguishing features, clothing style, etc.'}
                    value={biography.appearance || ''}
                    onChange={(e) => updateField('appearance', e.target.value)}
                    rows={4}
                />
            </div>

            {/* Personality */}
            <div className="bio-section">
                <h4>{t('biography.personality') || 'Personality & Attitude'}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.personalityPlaceholder') || 'Describe your character\'s personality... Traits, mannerisms, how they interact with others, etc.'}
                    value={biography.attitude || ''}
                    onChange={(e) => updateField('attitude', e.target.value)}
                    rows={4}
                />
            </div>

            {/* Beliefs */}
            <div className="bio-section">
                <h4>{t('biography.beliefs') || 'Beliefs & Philosophy'}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.beliefsPlaceholder') || 'Describe your character\'s beliefs... Religious views, philosophy, moral code, etc.'}
                    value={biography.beliefs || ''}
                    onChange={(e) => updateField('beliefs', e.target.value)}
                    rows={3}
                />
            </div>

            {/* Likes & Dislikes */}
            <div className="bio-section likes-dislikes">
                <div className="likes-field">
                    <h4>{t('biography.likes') || 'Likes'}</h4>
                    <textarea
                        className="bio-textarea"
                        placeholder={t('biography.likesPlaceholder') || 'What does your character enjoy?'}
                        value={biography.likes || ''}
                        onChange={(e) => updateField('likes', e.target.value)}
                        rows={2}
                    />
                </div>
                <div className="dislikes-field">
                    <h4>{t('biography.dislikes') || 'Dislikes'}</h4>
                    <textarea
                        className="bio-textarea"
                        placeholder={t('biography.dislikesPlaceholder') || 'What does your character hate or fear?'}
                        value={biography.dislikes || ''}
                        onChange={(e) => updateField('dislikes', e.target.value)}
                        rows={2}
                    />
                </div>
            </div>

            {/* Catchphrases */}
            <div className="bio-section">
                <h4>{t('biography.catchphrases') || 'Memorable Quotes'}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.catchphrasesPlaceholder') || 'Famous quotes, catchphrases, or things your character often says...'}
                    value={biography.catchphrases || ''}
                    onChange={(e) => updateField('catchphrases', e.target.value)}
                    rows={3}
                />
            </div>

            {/* Allies, Enemies, Organizations */}
            <div className="bio-section">
                <h4>{t('biography.allies')}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.alliesPlaceholder')}
                    value={biography.allies || ''}
                    onChange={(e) => updateField('allies', e.target.value)}
                    rows={3}
                />
            </div>
            <div className="bio-section">
                <h4>{t('biography.enemies')}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.enemiesPlaceholder')}
                    value={biography.enemies || ''}
                    onChange={(e) => updateField('enemies', e.target.value)}
                    rows={3}
                />
            </div>
            <div className="bio-section">
                <h4>{t('biography.organizations')}</h4>
                <textarea
                    className="bio-textarea"
                    placeholder={t('biography.organizationsPlaceholder')}
                    value={biography.organizations || ''}
                    onChange={(e) => updateField('organizations', e.target.value)}
                    rows={3}
                />
            </div>
        </div>
    );
};

export default BiographyPanel;
