import { selectionRow } from './selectionRow';
import { formatMessage } from '../../utils/formatMessage';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Buff, BonusType, BonusSelector, type ActiveEffect, type Character } from '../../types';
import { generateId } from '../../utils/uuid';
import { BUFF_RESISTANCE_TYPES, CUSTOM_BUFF_SELECTORS, buildCustomBuff, type CustomBuffForm, type CustomBuffFormType } from '../../utils/customBuff';
import { BUFF_PRESETS } from '../../utils/buffPresets';
import { formatEffectDuration } from '../../utils/effectDuration';
import { EffectLibraryPicker } from './EffectLibraryPicker';
import { CustomBuffModal } from './CustomBuffModal';
import { describeCustomEffect } from './CustomEffectEditor';
import type { CustomBuffDef } from '../../types/customPack';
import {
    buildCustomBuffDef, copyCustomBuffDef, customBuffDescription, customBuffName, effectsFromBuffForm,
    getCustomBuffDefs, removeCustomBuffDef, upsertCustomBuffDef,
} from '../../utils/customBuffLibrary';
import '../../styles/desktop.css';

interface BuffBrowserProps {
    onClose: () => void;
    onAddBuff: (buff: Buff) => void;
    /** Needed for the "Effects" tab (effect library): the character the previews are computed for */
    character?: Character;
    onAddEffect?: (effect: ActiveEffect) => void;
    /** Applies a library buff (its effects) to the sheet */
    onApplyLibraryBuff?: (def: CustomBuffDef) => void;
    /** Removes a library buff already applied to the sheet (instance id) */
    onRemoveAppliedBuff?: (instanceId: string) => void;
}

export const BuffBrowser: React.FC<BuffBrowserProps> = ({
    onClose,
    onAddBuff,
    character,
    onAddEffect,
    onApplyLibraryBuff,
    onRemoveAppliedBuff,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<'preset' | 'custom' | 'library' | 'effects'>('preset');
    const [library, setLibrary] = useState<CustomBuffDef[]>(() => getCustomBuffDefs());
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editor, setEditor] = useState<{ initial?: Partial<CustomBuffDef>; editing: boolean } | null>(null);
    const refreshLibrary = () => setLibrary([...getCustomBuffDefs()]);

    // Translated selectors
    const ALL_SELECTORS: { value: BonusSelector; label: string }[] = CUSTOM_BUFF_SELECTORS.map(s => ({ value: s.value, label: t(s.labelKey) }));

    // Custom buff form state
    const [customBuff, setCustomBuff] = useState<CustomBuffForm>({
        name: '',
        bonus: 1,
        type: 'status',
        selector: 'attack',
        duration: '',
        source: '',
        condition: '',
        resistanceType: 'fire',
    });
    const isResistance = customBuff.selector === 'resistance';
    const canAdd = !!customBuff.name.trim() && (!isResistance || customBuff.bonus > 0);
    // The library has no effect for every selector (Strike attack rolls): "save as model" is offered only when one exists
    const canSaveAsModel = canAdd && effectsFromBuffForm(customBuff).length > 0;

    const handleAddPreset = (preset: typeof BUFF_PRESETS[number]) => {
        const { key, spell: _spell, ...buffData } = preset;
        onAddBuff({
            ...buffData,
            name: t('buff.preset.' + key),
            id: generateId(),
        });
        onClose();
    };

    const handleAddCustom = () => {
        const newBuff = buildCustomBuff(customBuff, generateId());
        if (!newBuff) return;

        onAddBuff(newBuff);
        onClose();
    };

    const handleSaveAsModel = () => {
        const def = buildCustomBuffDef({ name: customBuff.name, effects: effectsFromBuffForm(customBuff), duration: parseInt(customBuff.duration) || undefined, description: customBuff.source });
        if (!def || def.effects.length === 0) return;
        upsertCustomBuffDef(def);
        refreshLibrary();
        setSelectedId(def.id);
        setActiveTab('library');
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="feat-browser-modal buff-browser-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('browser.addBuff') || 'Add Buff'}</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>

                <div className="browser-content">
                    {/* Tab Navigation */}
                    <div className="buff-tabs">
                        <button
                            className={`buff-tab ${activeTab === 'preset' ? 'active' : ''}`}
                            onClick={() => setActiveTab('preset')}
                        >
                            {t('buff.presets') || 'Presets'}
                        </button>
                        <button
                            className={`buff-tab ${activeTab === 'custom' ? 'active' : ''}`}
                            onClick={() => setActiveTab('custom')}
                        >
                            {t('buff.custom') || 'Custom Buff'}
                        </button>
                        <button
                            className={`buff-tab ${activeTab === 'library' ? 'active' : ''}`}
                            onClick={() => setActiveTab('library')}
                        >
                            {t('customBuffUi.tab')} ({library.length})
                        </button>
                        {character && onAddEffect && (
                            <button
                                className={`buff-tab ${activeTab === 'effects' ? 'active' : ''}`}
                                onClick={() => setActiveTab('effects')}
                            >
                                {t('effects.tab')}
                            </button>
                        )}
                    </div>

                    {/* Effect library tab */}
                    {activeTab === 'effects' && character && onAddEffect && (
                        <EffectLibraryPicker
                            character={character}
                            onActivate={effect => { onAddEffect(effect); onClose(); }}
                        />
                    )}

                    {/* Personal library tab */}
                    {activeTab === 'library' && (
                        <div className="custom-buff-library">
                            <div className="cpm-toolbar">
                                <button type="button" className="btn-primary" onClick={() => setEditor({ editing: false })}>+ {t('customPackUi.new')}</button>
                            </div>
                            {library.length === 0 && <p className="cpm-empty">{t('customBuffUi.empty')}</p>}
                            <ul className="cpm-list">
                                {library.map(def => (
                                    <li key={def.id} className={`cpm-row ${selectedId === def.id ? 'selected' : ''}`}>
                                        <button type="button" className="cpm-row-name cbl-select" aria-pressed={selectedId === def.id}
                                            onClick={() => setSelectedId(selectedId === def.id ? null : def.id)}>
                                            <strong>{customBuffName(def, language)}</strong>
                                        </button>
                                        <span className="cpm-row-actions">
                                            {onApplyLibraryBuff && (
                                                <button type="button" className="btn-primary" onClick={() => { onApplyLibraryBuff(def); onClose(); }}>{t('customBuffUi.apply')}</button>
                                            )}
                                            <button type="button" onClick={() => setEditor({ initial: def, editing: true })}>{t('customPackUi.edit')}</button>
                                            <button type="button" onClick={() => {
                                                upsertCustomBuffDef(copyCustomBuffDef(def, t('customBuffUi.copySuffix')));
                                                refreshLibrary();
                                            }}>{t('customPackUi.copy')}</button>
                                            <button type="button" className="danger" onClick={() => {
                                                if (window.confirm(formatMessage(t('customBuffUi.deleteConfirm'), { name: customBuffName(def, language) }))) {
                                                    removeCustomBuffDef(def.id); refreshLibrary();
                                                    if (selectedId === def.id) setSelectedId(null);
                                                }
                                            }}>{t('customPackUi.delete')}</button>
                                        </span>
                                        {selectedId === def.id && (
                                            <div className="cpm-preview cbl-preview">
                                                {customBuffDescription(def, language) && <p>{customBuffDescription(def, language)}</p>}
                                                {def.duration !== undefined && <p>{def.duration} {t('effects.roundsUnit')}</p>}
                                                <ul>{def.effects.map((e, i) => <li key={i}>{describeCustomEffect(e, t, language)}</li>)}</ul>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            {(character?.customBuffs?.length ?? 0) > 0 && onRemoveAppliedBuff && (
                                <div className="cbl-applied">
                                    <h4>{t('customBuffUi.applied')}</h4>
                                    <ul className="cpm-list">
                                        {character!.customBuffs!.map(b => (
                                            <li key={b.id} className="cpm-row">
                                                <span className="cpm-row-name">
                                                    <strong>{language === 'it' && b.nameIt ? b.nameIt : b.name}</strong>
                                                    {b.duration !== undefined && ` · ${b.duration} ${t('effects.roundsUnit')}`}
                                                </span>
                                                <span className="cpm-row-actions">
                                                    <button type="button" className="danger" onClick={() => onRemoveAppliedBuff(b.id)}>{t('customBuffUi.remove')}</button>
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Presets Tab */}
                    {activeTab === 'preset' && (
                        <div className="buff-presets-list">
                            {BUFF_PRESETS.map(preset => (
                                <div
                                    {...selectionRow()}
                                    key={preset.key}
                                    className="buff-preset-card"
                                    onClick={() => handleAddPreset(preset)}
                                >
                                    <div className="preset-header">
                                        <span className="preset-name">{t('buff.preset.' + preset.key)}</span>
                                        <span className={`preset-value ${preset.bonus >= 0 ? 'positive' : 'negative'}`}>
                                            {preset.bonus >= 0 ? '+' : ''}{preset.bonus}
                                        </span>
                                    </div>
                                    <div className="preset-details">
                                        <span className="preset-type">{t('buff.type.' + preset.type)}</span>
                                        <span className="preset-selector">{ALL_SELECTORS.find(x => x.value === preset.selector)?.label ?? preset.selector}</span>
                                        <span className="preset-duration">
                                            {preset.expiry === 'daily' ? t('effects.duration.dailyPreparations') : formatEffectDuration(`${preset.duration! / 10} minutes`, t)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Custom Buff Tab */}
                    {activeTab === 'custom' && (
                        <div className="custom-buff-form">
                            <div className="form-group">
                                <label>{t('buff.name') || 'Buff Name'}</label>
                                <input
                                    type="text"
                                    value={customBuff.name}
                                    onChange={e => setCustomBuff({ ...customBuff, name: e.target.value })}
                                    placeholder={t('buff.namePlaceholder') || 'e.g., Divine Blessing'}
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>{isResistance ? t('buff.resistanceValue') : (t('buff.bonus') || 'Bonus Value')}</label>
                                    <input
                                        type="number"
                                        value={customBuff.bonus}
                                        min={isResistance ? 1 : undefined}
                                        onChange={e => setCustomBuff({ ...customBuff, bonus: parseInt(e.target.value) || 0 })}
                                    />
                                </div>

                                {!isResistance && (
                                    <div className="form-group">
                                        <label>{t('buff.type') || 'Bonus Type'}</label>
                                        <select
                                            value={customBuff.type}
                                            onChange={e => setCustomBuff({ ...customBuff, type: e.target.value as CustomBuffFormType })}
                                        >
                                            <option value="status">{t('buff.type.status') || 'Status'}</option>
                                            <option value="circumstance">{t('buff.type.circumstance') || 'Circumstance'}</option>
                                            <option value="item">{t('buff.type.item') || 'Item'}</option>
                                            <option value="untyped">{t('buff.type.untyped') || 'Untyped'}</option>
                                            <option value="penalty">{t('buff.type.penalty') || 'Penalty'}</option>
                                        </select>
                                    </div>
                                )}
                            </div>

                            <div className="form-group">
                                <label>{t('buff.appliesTo') || 'Applies To'}</label>
                                <select
                                    value={customBuff.selector}
                                    onChange={e => setCustomBuff({ ...customBuff, selector: e.target.value as BonusSelector })}
                                >
                                    {ALL_SELECTORS.map(sel => (
                                        <option key={sel.value} value={sel.value}>{sel.label}</option>
                                    ))}
                                </select>
                            </div>

                            {isResistance && (
                                <div className="form-group">
                                    <label>{t('buff.resistanceType')}</label>
                                    <select
                                        value={customBuff.resistanceType}
                                        onChange={e => setCustomBuff({ ...customBuff, resistanceType: e.target.value })}
                                    >
                                        {BUFF_RESISTANCE_TYPES.map(dt => (
                                            <option key={dt} value={dt}>{dt === 'all' ? t('damage.allExceptMental') : t(`damage.${dt}`)}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="form-row">
                                <div className="form-group">
                                    <label>{t('buff.duration') || 'Duration (rounds)'}</label>
                                    <input
                                        type="number"
                                        value={customBuff.duration}
                                        onChange={e => setCustomBuff({ ...customBuff, duration: e.target.value })}
                                        placeholder={t('buff.permanent') || 'Leave empty for permanent'}
                                        min={1}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>{t('buff.source') || 'Source (optional)'}</label>
                                    <input
                                        type="text"
                                        value={customBuff.source}
                                        onChange={e => setCustomBuff({ ...customBuff, source: e.target.value })}
                                        placeholder={t('buff.sourcePlaceholder') || 'e.g., Bardic Performance'}
                                    />
                                </div>

                                {!isResistance && (
                                    <div className="form-group">
                                        <label>{t('buff.condition') || 'Condition (optional)'}</label>
                                        <input
                                            type="text"
                                            value={customBuff.condition}
                                            onChange={e => setCustomBuff({ ...customBuff, condition: e.target.value })}
                                            placeholder={t('buff.conditionPlaceholder') || 'e.g., against fear effects'}
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="form-actions">
                                <button className="secondary-btn" onClick={onClose}>
                                    {t('actions.cancel') || 'Cancel'}
                                </button>
                                <button
                                    className="secondary-btn"
                                    onClick={handleSaveAsModel}
                                    disabled={!canSaveAsModel}
                                    title={canAdd && !canSaveAsModel ? t('customBuffUi.saveAsModelUnavailable') : t('customBuffUi.saveAsModelHint')}
                                >
                                    {t('customBuffUi.saveAsModel')}
                                </button>
                                <button
                                    className="add-btn"
                                    onClick={handleAddCustom}
                                    disabled={!canAdd}
                                >
                                    {t('actions.addBuff') || 'Add Buff'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {editor && (
                <CustomBuffModal
                    initial={editor.initial}
                    editing={editor.editing}
                    onClose={() => setEditor(null)}
                    onSave={def => { upsertCustomBuffDef(def); refreshLibrary(); setSelectedId(def.id); setEditor(null); }}
                />
            )}
        </div>
    );
};
