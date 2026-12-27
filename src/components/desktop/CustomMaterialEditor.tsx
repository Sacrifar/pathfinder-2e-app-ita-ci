import { CustomNumberInput } from './CustomDraftInput';
import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useReportEditing } from '../../hooks/useReportEditing';
import type { CustomActivationActions, CustomItemActivation, MaterialGrade } from '../../types/character';
import {
    CUSTOM_MATERIAL_GRADES, CUSTOM_MATERIAL_KINDS, type CustomMaterial, type CustomMaterialGrade, type CustomMaterialKindBlock,
} from '../../types/customMaterials';
import {
    getCustomMaterials, makeCustomMaterialId, removeCustomMaterial, sanitizeCustomMaterial, upsertCustomMaterial,
} from '../../utils/customMaterials';
import { CustomTermWarning } from './CustomTermWarning';
import { customTrait } from '../../utils/customTerms';
import { CustomEffectEditor, validateCustomEffects } from './CustomEffectEditor';
import '../../styles/custom-material-editor.css';

const RARITIES: CustomMaterial['rarity'][] = ['common', 'uncommon', 'rare', 'unique'];
const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);
const emptyGrade = (): CustomMaterialGrade => ({ minLevel: 0, priceGp: 0 });
const emptyDef = (): CustomMaterial => ({
    id: '', name: '', description: '', traits: ['precious'], level: 1, rarity: 'common',
    grades: { standard: emptyGrade() },
});

const CsvInput: React.FC<{ value: string[]; onChange: (v: string[]) => void; label: string }> = ({ value, onChange, label }) => {
    const [text, setText] = useState(value.join(', '));
    return <input type="text" aria-label={label} value={text} onChange={e => { setText(e.target.value); onChange(csv(e.target.value)); }} />;
};

const Num: React.FC<{ label: string; value: number | undefined; onChange: (v: number) => void; min?: number; step?: number }> = ({ label, value, onChange, min = 0, step = 1 }) => (
    <label className="cpm-field"><span>{label}</span>
        <CustomNumberInput aria-label={label} min={min} step={step} value={value ?? 0} onValue={n => onChange(n ?? 0)} />
    </label>
);

const ACTION_COSTS: CustomActivationActions[] = ['free', 'reaction', '1', '2', '3', 'minutes', 'none'];
const PERIODS: NonNullable<CustomItemActivation['frequency']>['per'][] = ['day', 'hour', 'encounter', 'week'];
const emptyBlock = (): CustomMaterialKindBlock => ({ effects: [], activations: [] });
const newActivation = (): CustomItemActivation => ({ id: `act-${Math.random().toString(36).slice(2, 8)}`, name: '', actions: '1', traits: [], description: '' });

const KindBlockEditor: React.FC<{ title: string; value?: CustomMaterialKindBlock; onChange: (v: CustomMaterialKindBlock | undefined) => void }> = ({ title, value, onChange }) => {
    const { t } = useLanguage();
    const b = value ?? emptyBlock();
    const set = (p: Partial<CustomMaterialKindBlock>) => onChange({ ...b, ...p });
    const setAct = (i: number, p: Partial<CustomItemActivation>) => set({ activations: b.activations.map((a, j) => (j === i ? { ...a, ...p } : a)) });
    return (
        <fieldset className="cmat-kind"><legend>{title}</legend>
            <label className="cpm-field"><span>{t('customMaterialUi.blockText')}</span>
                <textarea rows={2} aria-label={`${title}: ${t('customMaterialUi.blockText')}`} value={b.text ?? ''} onChange={e => set({ text: e.target.value })} />
            </label>
            <label className="cpm-field"><span>{t('customMaterialUi.blockTextIt')}</span>
                <textarea rows={2} aria-label={`${title}: ${t('customMaterialUi.blockTextIt')}`} value={b.textIt ?? ''} onChange={e => set({ textIt: e.target.value })} />
            </label>
            <p className="cmat-hint">{t('customMaterialUi.blockTextHint')}</p>
            <CustomEffectEditor effects={b.effects} onChange={effects => set({ effects })} />
            <p className="cmat-hint">{t('customMaterialUi.effectsHint')}</p>
            {b.activations.map((a, i) => (
                <div key={a.id} className="cmat-activation" data-testid="material-activation">
                    <label className="cpm-field"><span>{t('customItem.activationName')}</span>
                        <input type="text" aria-label={`${title}: ${t('customItem.activationName')}`} value={a.name} onChange={e => setAct(i, { name: e.target.value })} />
                    </label>
                    <label className="cpm-field"><span>{t('customItem.actionCost')}</span>
                        <select aria-label={`${title}: ${t('customItem.actionCost')}`} value={a.actions} onChange={e => setAct(i, { actions: e.target.value as CustomActivationActions })}>
                            {ACTION_COSTS.map(c => <option key={c} value={c}>{t(`customItem.act.${c}`)}</option>)}
                        </select>
                    </label>
                    <Num label={`${title}: ${t('customItem.frequencyUses')}`} value={a.frequency?.max ?? 0}
                        onChange={v => setAct(i, { frequency: v >= 1 ? { max: v, per: a.frequency?.per ?? 'day' } : undefined })} />
                    {a.frequency && (
                        <label className="cpm-field"><span>{t('customItem.frequencyPer')}</span>
                            <select aria-label={`${title}: ${t('customItem.frequencyPer')}`} value={a.frequency.per} onChange={e => setAct(i, { frequency: { max: a.frequency!.max, per: e.target.value as typeof PERIODS[number] } })}>
                                {PERIODS.map(p => <option key={p} value={p}>{t(`customItem.per.${p}`)}</option>)}
                            </select>
                        </label>
                    )}
                    <label className="cpm-field cpm-wide"><span>{t('customItem.trigger')}</span>
                        <input type="text" aria-label={`${title}: ${t('customItem.trigger')}`} value={a.trigger ?? ''} onChange={e => setAct(i, { trigger: e.target.value })} />
                    </label>
                    <label className="cpm-field cpm-wide"><span>{t('customItem.activationEffect')}</span>
                        <textarea rows={2} aria-label={`${title}: ${t('customItem.activationEffect')}`} value={a.description} onChange={e => setAct(i, { description: e.target.value })} />
                    </label>
                    <button type="button" onClick={() => set({ activations: b.activations.filter((_, j) => j !== i) })}>{t('customItem.remove')}</button>
                </div>
            ))}
            <button type="button" onClick={() => set({ activations: [...b.activations, newActivation()] })}>{t('customItem.addActivation')}</button>
        </fieldset>
    );
};

const MaterialForm: React.FC<{ initial: CustomMaterial; onSave: (d: CustomMaterial) => void; onCancel: () => void }> = ({ initial, onSave, onCancel }) => {
    const { t } = useLanguage();
    const [d, setD] = useState<CustomMaterial>(initial);
    const set = (p: Partial<CustomMaterial>) => setD(prev => ({ ...prev, ...p }));
    const setGrade = (g: MaterialGrade, p: Partial<CustomMaterialGrade> | null) => setD(prev => {
        const grades = { ...prev.grades };
        if (p === null) delete grades[g]; else grades[g] = { ...(grades[g] ?? emptyGrade()), ...p };
        return { ...prev, grades };
    });
    const blocks = Object.values(d.grades).flatMap(g => CUSTOM_MATERIAL_KINDS.map(k => g[k]));
    const missingActivation = blocks.some(block => block?.activations.some(a => !a.name.trim() &&
        (a.actions !== '1' || a.traits?.length || a.trigger?.trim() || a.description.trim() || a.frequency)));
    const conflict = useDraftConflict(initial.id, getCustomMaterials());
    const problem = conflict ?? (!d.name.trim() ? 'customPackUi.nameRequired'
        : Object.keys(d.grades).length === 0 ? 'customMaterialUi.errNoGrade'
        : missingActivation ? 'customPackUi.activationNameRequired'
        : blocks.map(block => block && validateCustomEffects(block.effects)).find(Boolean) ?? null);

    const save = () => {
        if (problem) return;
        const def = sanitizeCustomMaterial({ ...d, traits: d.traits.map(customTrait), id: d.id || makeCustomMaterialId(d.name), name: d.name.trim() });
        if (def) onSave(def);
    };

    return (
        <div className="cpm-editor cmat-editor">
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" aria-label={t('customPackUi.name')} value={d.name} autoFocus onChange={e => set({ name: e.target.value })} />
                </label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" aria-label={t('customPackUi.nameIt')} value={d.nameIt ?? ''} onChange={e => set({ nameIt: e.target.value })} />
                </label>
                <Num label={t('customMaterialUi.level')} value={d.level} onChange={v => set({ level: v })} />
                <label className="cpm-field"><span>{t('customMaterialUi.rarity')}</span>
                    <select aria-label={t('customMaterialUi.rarity')} value={d.rarity} onChange={e => set({ rarity: e.target.value as CustomMaterial['rarity'] })}>
                        {RARITIES.map(r => <option key={r} value={r}>{t(`customMaterialUi.rarity.${r}`)}</option>)}
                    </select>
                </label>
                <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                    <CsvInput label={t('customPackUi.traits')} value={d.traits} onChange={v => set({ traits: v })} />
                    <CustomTermWarning traits={d.traits} />
                </label>
                <label className="cpm-field cpm-wide"><span>{t('customMaterialUi.bypasses')}</span>
                    <CsvInput label={t('customMaterialUi.bypasses')} value={d.bypasses ?? []} onChange={v => set({ bypasses: v })} />
                </label>
                <Num label={t('customMaterialUi.bulkReduction')} value={d.bulkReduction ?? 0} onChange={v => set({ bulkReduction: v })} />
            </div>
            <p className="cmat-hint">{t('customMaterialUi.bypassesHint')}</p>
            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={3} aria-label={t('customPackUi.description')} value={d.description} onChange={e => set({ description: e.target.value })} />
            </label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={3} aria-label={t('customPackUi.descriptionIt')} value={d.descriptionIt ?? ''} onChange={e => set({ descriptionIt: e.target.value })} />
            </label>

            {CUSTOM_MATERIAL_GRADES.map(g => {
                const gd = d.grades[g];
                const label = t(`customMaterialUi.grade.${g}`);
                return (
                    <fieldset key={g} className="cmat-block"><legend>{label}</legend>
                        <label className="cpm-field cpm-inline">
                            <input type="checkbox" aria-label={`${label}: ${t('customMaterialUi.gradeEnabled')}`} checked={!!gd}
                                onChange={e => setGrade(g, e.target.checked ? {} : null)} />
                            {t('customMaterialUi.gradeEnabled')}
                        </label>
                        {gd && (
                            <>
                                <div className="cmat-grades">
                                    <Num label={`${label}: ${t('customMaterialUi.minLevel')}`} value={gd.minLevel} onChange={v => setGrade(g, { minLevel: v })} />
                                    <Num label={`${label}: ${t('customMaterialUi.priceGp')}`} value={gd.priceGp} step={0.1} onChange={v => setGrade(g, { priceGp: v })} />
                                    <Num label={`${label}: ${t('customMaterialUi.pricePerBulkGp')}`} value={gd.pricePerBulkGp ?? 0} step={0.1} onChange={v => setGrade(g, { pricePerBulkGp: v })} />
                                </div>
                                <div className="cmat-grades">
                                    <Num label={`${label}: ${t('customMaterialUi.hardness')}`} value={gd.hardness ?? 0} onChange={v => setGrade(g, { hardness: v })} />
                                    <Num label={`${label}: ${t('customMaterialUi.hp')}`} value={gd.hp ?? 0} onChange={v => setGrade(g, { hp: v })} />
                                    <Num label={`${label}: ${t('customMaterialUi.bt')}`} value={gd.bt ?? Math.floor((gd.hp ?? 0) / 2)} onChange={v => setGrade(g, { bt: v })} />
                                </div>
                                <label className="cpm-field"><span>{t('customMaterialUi.crafting')}</span>
                                    <input type="text" aria-label={`${label}: ${t('customMaterialUi.crafting')}`} value={gd.craftingRequirement ?? ''} onChange={e => setGrade(g, { craftingRequirement: e.target.value })} />
                                </label>
                                <label className="cpm-field"><span>{t('customMaterialUi.craftingIt')}</span>
                                    <input type="text" aria-label={`${label}: ${t('customMaterialUi.craftingIt')}`} value={gd.craftingRequirementIt ?? ''} onChange={e => setGrade(g, { craftingRequirementIt: e.target.value })} />
                                </label>
                                {CUSTOM_MATERIAL_KINDS.map(k => (
                                    <KindBlockEditor key={k} title={`${label} · ${t(`customMaterialUi.kind.${k}`)}`} value={gd[k]}
                                        onChange={v => setGrade(g, { [k]: v } as Partial<CustomMaterialGrade>)} />
                                ))}
                            </>
                        )}
                    </fieldset>
                );
            })}
            <p className="cmat-hint">{t('customMaterialUi.durabilityHint')}</p>

            <div className="cpm-editor-actions">
                {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                <button type="button" onClick={onCancel}>{t('customPackUi.cancel')}</button>
                <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
            </div>
        </div>
    );
};

export const CustomMaterialEditor: React.FC<{ onChanged?: () => void; onEditingChange?: (editing: boolean) => void }> = ({ onChanged, onEditingChange }) => {
    const { t, language } = useLanguage();
    const [editing, setEditing] = useState<CustomMaterial | null>(null);
    useReportEditing(!!editing, onEditingChange);
    useCustomArchives();
    const list = getCustomMaterials();
    const changed = () => onChanged?.();
    const display = (m: CustomMaterial) => (language === 'it' && m.nameIt ? m.nameIt : m.name);

    if (editing) {
        return <MaterialForm key={editing.id || 'new'} initial={editing} onCancel={() => setEditing(null)}
            onSave={def => { upsertCustomMaterial(def); setEditing(null); changed(); }} />;
    }
    const copy = (m: CustomMaterial) => {
        const name = `${m.name} (${t('customPackUi.copy')})`;
        upsertCustomMaterial({ ...m, name, nameIt: m.nameIt ? `${m.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomMaterialId(name) });
        changed();
    };
    const remove = (m: CustomMaterial) => {
        if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: display(m) }))) return;
        removeCustomMaterial(m.id);
        changed();
    };
    return (
        <div className="cmat-root">
            <div className="cpm-toolbar">
                <button type="button" className="btn-primary" onClick={() => setEditing(emptyDef())}>+ {t('customPackUi.new')}</button>
            </div>
            <p className="cmat-hint">{t('customMaterialUi.hint')}</p>
            {list.length === 0 && <p className="cpm-empty">{t('customPackUi.empty')}</p>}
            <ul className="cpm-list">
                {list.map(m => (
                    <li key={m.id} className="cpm-row">
                        <span className="cpm-row-name">
                            <strong>{display(m)}</strong>
                            <small> {t('customMaterialUi.level')} {m.level} · {CUSTOM_MATERIAL_GRADES.filter(g => m.grades[g]).map(g => t(`customMaterialUi.grade.${g}`)).join('/')}</small>
                        </span>
                        <span className="cpm-row-actions">
                            <button type="button" onClick={() => copy(m)}>{t('customPackUi.copy')}</button>
                            <button type="button" onClick={() => setEditing(m)}>{t('customPackUi.edit')}</button>
                            <button type="button" className="danger" onClick={() => remove(m)}>{t('customPackUi.delete')}</button>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default CustomMaterialEditor;
