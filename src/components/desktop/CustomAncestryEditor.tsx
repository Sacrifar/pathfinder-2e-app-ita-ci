import { CustomNumberInput } from './CustomDraftInput';
import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useMemo, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { distanceNumber } from '../../utils/formatDistance';
import { useReportEditing } from '../../hooks/useReportEditing';
import type { AbilityName } from '../../types/character';
import type { CustomAncestry, CustomAncestrySize } from '../../types/customAncestry';
import { getCustomPack, sanitizeCustomEffect, makeCustomId, removeCustomAncestry, upsertCustomAncestry } from '../../utils/customPack';
import { emptyCustomAncestry, sanitizeCustomAncestry } from '../../utils/customAncestry';
import { abilityShortLabel } from '../../utils/customPackLabels';
import { CUSTOM_ABILITIES, CustomEffectEditor, describeCustomEffect, validateCustomEffects } from './CustomEffectEditor';
import { DistanceInput } from './DistanceInput';
import { resolveExternalLanguage } from '../../data/languages';
import { customTrait } from '../../utils/customTerms';
import { CustomTermWarning } from './CustomTermWarning';

const SIZES: CustomAncestrySize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);

interface Draft {
    id?: string;
    name: string; nameIt: string; source: string; description: string; descriptionIt: string;
    traits: string; languages: string;
    hp: number; speed: number; size: CustomAncestrySize;
    boosts: AbilityName[]; flaw: AbilityName | ''; freeBoosts: number;
    specialIds: string[];
    effects: CustomAncestry['effects'];
}

const draftOf = (a?: CustomAncestry): Draft => {
    const base = a ?? emptyCustomAncestry('');
    return {
        id: a?.id, name: base.name, nameIt: base.nameIt ?? '', source: base.source ?? '', description: base.description, descriptionIt: base.descriptionIt ?? '',
        traits: base.traits.join(', '), languages: base.languages.join(', '), hp: base.hp, speed: base.speed, size: base.size,
        boosts: base.boosts, flaw: base.flaws[0] ?? '', freeBoosts: base.freeBoosts, specialIds: base.specialIds, effects: base.effects,
    };
};

const build = (d: Draft, id: string): CustomAncestry | null => sanitizeCustomAncestry({
    id, name: d.name, nameIt: d.nameIt.trim() || undefined, source: d.source, description: d.description,
    descriptionIt: d.descriptionIt.trim() ? d.descriptionIt : undefined, traits: csv(d.traits).map(customTrait),
    languages: csv(d.languages).map(name => resolveExternalLanguage(name)?.name ?? name),
    hp: d.hp, speed: d.speed, size: d.size, boosts: d.boosts, flaws: d.flaw ? [d.flaw] : [], freeBoosts: d.freeBoosts,
    specialIds: d.specialIds, effects: d.effects,
}, sanitizeCustomEffect);

const Editor: React.FC<{ initial: Draft; onSave: (a: CustomAncestry) => void; onCancel: () => void }> = ({ initial, onSave, onCancel }) => {
    const { t, language } = useLanguage();
    const [d, setD] = useState<Draft>(initial);
    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD(prev => ({ ...prev, [key]: value }));
    const specials = getCustomPack().specials.filter(s => s.specialType === 'Unassigned');
    const conflict = useDraftConflict(initial.id, getCustomPack().ancestries);
    const problem = conflict || (!d.name.trim() ? 'customPackUi.nameRequired'
        : validateCustomEffects(d.effects));
    const preview = useMemo(() => build(d, d.id ?? 'custom:preview'), [d]);
    const save = () => {
        if (problem) return;
        const def = build(d, d.id ?? makeCustomId(d.name));
        if (def) onSave(def);
    };
    return (
        <div className="cpm-editor" data-testid="custom-ancestry-editor">
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" value={d.name} aria-label={t('customPackUi.name')} autoFocus onChange={e => set('name', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" value={d.nameIt} aria-label={t('customPackUi.nameIt')} onChange={e => set('nameIt', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customOriginUi.hp')}</span>
                    <CustomNumberInput min={0} max={99} value={d.hp} aria-label={t('customOriginUi.hp')} onValue={n => set('hp', n ?? 0)} /></label>
                <label className="cpm-field"><span>{t('customOriginUi.speed')}</span>
                    <DistanceInput feet={d.speed} min={0} ariaLabel={t('customOriginUi.speed')} onFeetChange={f => set('speed', f ?? 0)} /></label>
                <label className="cpm-field"><span>{t('customOriginUi.size')}</span>
                    <select value={d.size} aria-label={t('customOriginUi.size')} onChange={e => set('size', e.target.value as CustomAncestrySize)}>
                        {SIZES.map(s => <option key={s} value={s}>{t(`customOriginUi.size.${s}`)}</option>)}
                    </select></label>
                <label className="cpm-field"><span>{t('customOriginUi.freeBoosts')}</span>
                    <select value={d.freeBoosts} aria-label={t('customOriginUi.freeBoosts')} onChange={e => set('freeBoosts', Number(e.target.value))}>
                        {[0, 1, 2].map(n => <option key={n} value={n}>{n}</option>)}
                    </select></label>
                <label className="cpm-field"><span>{t('customOriginUi.flaw')}</span>
                    <select value={d.flaw} aria-label={t('customOriginUi.flaw')} onChange={e => set('flaw', e.target.value as AbilityName | '')}>
                        <option value="">{t('customOriginUi.none')}</option>
                        {CUSTOM_ABILITIES.map(a => <option key={a} value={a}>{abilityShortLabel(t, a)}</option>)}
                    </select></label>
                <label className="cpm-field"><span>{t('customOriginUi.source')}</span>
                    <input type="text" value={d.source} aria-label={t('customOriginUi.source')} onChange={e => set('source', e.target.value)} /></label>
                <fieldset className="cpm-field cpm-boosts"><legend>{t('customOriginUi.fixedBoosts')}</legend>
                    {CUSTOM_ABILITIES.map(a => (
                        <label key={a} className="cpm-inline">
                            <input type="checkbox" checked={d.boosts.includes(a)} disabled={!d.boosts.includes(a) && d.boosts.length >= 2}
                                onChange={e => set('boosts', e.target.checked ? [...d.boosts, a] : d.boosts.filter(x => x !== a))} />
                            {abilityShortLabel(t, a)}
                        </label>
                    ))}
                </fieldset>
                <label className="cpm-field cpm-wide"><span>{t('customOriginUi.languages')}</span>
                    <input type="text" value={d.languages} aria-label={t('customOriginUi.languages')} onChange={e => set('languages', e.target.value)} /></label>
                <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                    <input type="text" value={d.traits} aria-label={t('customPackUi.traits')} onChange={e => set('traits', e.target.value)} /></label>
            </div>
            <fieldset className="cpm-field cpm-wide"><legend>{t('customOriginUi.specials')}</legend>
                {specials.length === 0 && <p className="cpm-empty">{t('customOriginUi.noSpecials')}</p>}
                {specials.map(s => (
                    <label key={s.id} className="cpm-inline">
                        <input type="checkbox" checked={d.specialIds.includes(s.id)}
                            onChange={e => set('specialIds', e.target.checked ? [...d.specialIds, s.id] : d.specialIds.filter(x => x !== s.id))} />
                        {language === 'it' && s.nameIt ? s.nameIt : s.name}
                    </label>
                ))}
            </fieldset>
            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={4} value={d.description} aria-label={t('customPackUi.description')} onChange={e => set('description', e.target.value)} /></label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={3} value={d.descriptionIt} aria-label={t('customPackUi.descriptionIt')} onChange={e => set('descriptionIt', e.target.value)} /></label>
            <CustomEffectEditor effects={d.effects} onChange={v => set('effects', v)} />
            {preview && (
                <div className="cpm-preview" aria-label={t('customPackUi.preview')}>
                    <h4>{t('customPackUi.preview')}</h4>
                    <strong>{preview.name}</strong>
                    <p>{t('customOriginUi.ancestryPreview').replace('{hp}', String(preview.hp)).replace('{speed}', distanceNumber(preview.speed, language)).replace('{size}', t(`customOriginUi.size.${preview.size}`))}</p>
                    <ul>{preview.effects.map((e, i) => <li key={i}>{describeCustomEffect(e, t, language)}</li>)}</ul>
                </div>
            )}
            <CustomTermWarning traits={csv(d.traits)} languages={csv(d.languages)} />
            <div className="cpm-editor-actions">
                {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                <button type="button" onClick={onCancel}>{t('customPackUi.cancel')}</button>
                <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
            </div>
        </div>
    );
};

export const CustomAncestryEditor: React.FC<{ onChanged: () => void; onEditingChange?: (editing: boolean) => void }> = ({ onChanged, onEditingChange }) => {
    const { t, language } = useLanguage();
    const [editing, setEditing] = useState<Draft | null>(null);
    useReportEditing(!!editing, onEditingChange);
    useCustomArchives();
    const list = getCustomPack().ancestries ?? [];
    const done = onChanged;

    if (editing) {
        return <Editor initial={editing} onCancel={() => setEditing(null)} onSave={a => { upsertCustomAncestry(a); setEditing(null); done(); }} />;
    }
    return (
        <div data-testid="custom-ancestry-list">
            <div className="cpm-toolbar">
                <button type="button" className="btn-primary" onClick={() => setEditing(draftOf())}>+ {t('customPackUi.new')}</button>
            </div>
            {list.length === 0 && <p className="cpm-empty">{t('customPackUi.empty')}</p>}
            <ul className="cpm-list">
                {list.map(a => (
                    <li key={a.id} className="cpm-row">
                        <span className="cpm-row-name">
                            <strong>{language === 'it' && a.nameIt ? a.nameIt : a.name}</strong>
                            <small> {t('customOriginUi.ancestryPreview').replace('{hp}', String(a.hp)).replace('{speed}', distanceNumber(a.speed, language)).replace('{size}', t(`customOriginUi.size.${a.size}`))}</small>
                        </span>
                        <span className="cpm-row-actions">
                            <button type="button" onClick={() => {
                                const name = `${a.name} (${t('customPackUi.copy')})`;
                                upsertCustomAncestry({ ...a, name, nameIt: a.nameIt ? `${a.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomId(name) });
                                done();
                            }}>{t('customPackUi.copy')}</button>
                            <button type="button" onClick={() => setEditing(draftOf(a))}>{t('customPackUi.edit')}</button>
                            <button type="button" className="danger" onClick={() => {
                                if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: language === 'it' && a.nameIt ? a.nameIt : a.name }))) return;
                                removeCustomAncestry(a.id);
                                done();
                            }}>{t('customPackUi.delete')}</button>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default CustomAncestryEditor;
