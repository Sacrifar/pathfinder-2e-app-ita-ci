import React, { useState } from 'react';
import { useBackToClose } from '../../hooks/useBackToClose';
import { revealEditorField } from './customEditorFocus';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import type { CustomBuffDef, CustomEffect } from '../../types/customPack';
import { buildCustomBuffDef } from '../../utils/customBuffLibrary';
import { CustomEffectEditor, describeCustomEffect, validateCustomEffects } from './CustomEffectEditor';
import '../../styles/custom-pack-modal.css';

interface CustomBuffModalProps {
    /** Definition being edited; undefined = new buff. `effects` of a new one may be prefilled (save-as-model) */
    initial?: Partial<CustomBuffDef>;
    /** True when `initial` is an existing definition (keeps its id) */
    editing?: boolean;
    onSave: (def: CustomBuffDef) => void;
    onClose: () => void;
}

/** Create / edit one buff of the personal library: name, Italian name, description and the shared effect editor. */
export const CustomBuffModal: React.FC<CustomBuffModalProps> = ({ initial, editing, onSave, onClose }) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [name, setName] = useState(initial?.name ?? '');
    const [nameIt, setNameIt] = useState(initial?.nameIt ?? '');
    const [description, setDescription] = useState(initial?.description ?? '');
    const [descriptionIt, setDescriptionIt] = useState(initial?.descriptionIt ?? '');
    const [effects, setEffects] = useState<CustomEffect[]>(initial?.effects ?? []);

    const problem = !name.trim() ? 'customBuffUi.needName'
        : !effects.length ? 'customBuffUi.needEffect' : validateCustomEffects(effects);

    const save = () => {
        const def = buildCustomBuffDef({ name, nameIt, description, descriptionIt, effects, duration: initial?.duration }, editing ? initial?.id : undefined);
        if (def && !problem) onSave(def);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal custom-pack-modal cpm-editing" role="dialog" aria-label={t('customBuffUi.editorTitle')} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{editing ? t('customBuffUi.editTitle') : t('customBuffUi.newTitle')}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>
                <div className="modal-content" onFocus={revealEditorField}>
                    <div className="cpm-editor">
                        <div className="cpm-grid">
                            <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                                <input type="text" value={name} aria-label={t('customPackUi.name')} autoFocus onChange={e => setName(e.target.value)} />
                            </label>
                            <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                                <input type="text" value={nameIt} aria-label={t('customPackUi.nameIt')} onChange={e => setNameIt(e.target.value)} />
                            </label>
                            <label className="cpm-field cpm-wide"><span>{t('customPackUi.description')}</span>
                                <textarea rows={2} value={description} aria-label={t('customPackUi.description')} onChange={e => setDescription(e.target.value)} />
                            </label>
                            <label className="cpm-field cpm-wide"><span>{t('customPackUi.descriptionIt')}</span>
                                <textarea rows={2} value={descriptionIt} aria-label={t('customPackUi.descriptionIt')} onChange={e => setDescriptionIt(e.target.value)} />
                            </label>
                        </div>
                        <CustomEffectEditor effects={effects} onChange={setEffects} />
                        {effects.length > 0 && (
                            <div className="cpm-preview">
                                <strong>{t('customBuffUi.preview')}</strong>
                                <ul>{effects.map((e, i) => <li key={i}>{describeCustomEffect(e, t, language)}</li>)}</ul>
                            </div>
                        )}
                        <div className="cpm-editor-actions">
                            {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                            <button type="button" className="secondary-btn" onClick={onClose}>{t('customPackUi.cancel')}</button>
                            <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomBuffModal;
