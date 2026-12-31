import { CustomNumberInput } from './CustomDraftInput';
import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { customSkillProblem, customTrait } from '../../utils/customTerms';
import { useReportEditing } from '../../hooks/useReportEditing';
import type { AbilityName, Proficiency } from '../../types/character';
import type { CustomClass, CustomClassFeature } from '../../types/customClass';
import { getCustomPack, sanitizeCustomEffect, makeCustomId, removeCustomClass, upsertCustomClass } from '../../utils/customPack';
import { CustomTermWarning } from './CustomTermWarning';
import { emptyCustomClass, sanitizeCustomClass } from '../../utils/customClass';
import { abilityShortLabel } from '../../utils/customPackLabels';
import { CUSTOM_ABILITIES, CustomEffectEditor, describeCustomEffect, validateCustomEffects } from './CustomEffectEditor';

const RANKS: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);
const levelsCsv = (s: string) => csv(s).map(Number).filter(n => Number.isFinite(n));
const emptySlots = () => Array.from({ length: 20 }, () => [] as number[]);

type RankKey = 'perception' | 'fortitude' | 'reflex' | 'will';
type AttackKey = keyof CustomClass['attacks'];
type DefenseKey = keyof CustomClass['defenses'];

const RankSelect: React.FC<{ label: string; value: Proficiency; onChange: (p: Proficiency) => void; t: (k: string) => string }> = ({ label, value, onChange, t }) => (
    <label className="cpm-field"><span>{label}</span>
        <select value={value} aria-label={label} onChange={e => onChange(e.target.value as Proficiency)}>
            {RANKS.map(r => <option key={r} value={r}>{t(`customPackUi.opt.${r}`)}</option>)}
        </select>
    </label>
);

const Editor: React.FC<{ initial: CustomClass; isNew: boolean; onSave: (c: CustomClass) => void; onCancel: () => void }> = ({ initial, isNew, onSave, onCancel }) => {
    const { t, language } = useLanguage();
    const [d, setD] = useState<CustomClass>(initial);
    const [traits, setTraits] = useState(initial.traits.join(', '));
    const [extraTraits, setExtraTraits] = useState(initial.additionalFeatTraits.join(', '));
    const [skills, setSkills] = useState(initial.trainedSkills.join(', '));
    const [lv, setLv] = useState({
        classFeat: initial.classFeatLevels.join(', '), skillFeat: initial.skillFeatLevels.join(', '), skillInc: initial.skillIncreaseLevels.join(', '),
        generalFeat: initial.generalFeatLevels.join(', '), ancestryFeat: initial.ancestryFeatLevels.join(', '),
    });
    const [grantPick, setGrantPick] = useState('');
    const [grantLevel, setGrantLevel] = useState(1);
    const set = <K extends keyof CustomClass>(key: K, value: CustomClass[K]) => setD(prev => ({ ...prev, [key]: value }));
    const specials = getCustomPack().specials.filter(s => s.specialType === 'Unassigned');
    const effectProblem = [d.effects, ...d.features.map(f => f.effects)].map(validateCustomEffects).find(Boolean) ?? null;
    const missingName = d.features.some(f => !f.name.trim() && (f.nameIt?.trim() || f.description.trim()
        || f.descriptionIt?.trim() || f.effects.length || f.level !== 1));
    const conflict = useDraftConflict(initial.id, getCustomPack().classes);
    const problem = conflict || (!d.name.trim() ? 'customPackUi.nameRequired' : missingName ? 'customPackUi.featureNameRequired'
        : customSkillProblem(csv(skills), true) ?? effectProblem);

    const assemble = (): CustomClass | null => sanitizeCustomClass({
        ...d, id: d.id || 'custom:preview', nameIt: d.nameIt?.trim() || undefined, descriptionIt: d.descriptionIt?.trim() ? d.descriptionIt : undefined,
        traits: csv(traits).map(customTrait), additionalFeatTraits: csv(extraTraits).map(customTrait), trainedSkills: csv(skills),
        classFeatLevels: levelsCsv(lv.classFeat), skillFeatLevels: levelsCsv(lv.skillFeat), skillIncreaseLevels: levelsCsv(lv.skillInc),
        generalFeatLevels: levelsCsv(lv.generalFeat), ancestryFeatLevels: levelsCsv(lv.ancestryFeat),
    }, sanitizeCustomEffect);
    const preview = assemble();
    const save = () => {
        if (problem) return;
        const def = assemble();
        if (def) onSave({ ...def, id: isNew ? makeCustomId(d.name) : d.id });
    };

    const patchFeature = (i: number, next: Partial<CustomClassFeature>) => set('features', d.features.map((f, j) => (j === i ? { ...f, ...next } : f)));
    const slots = d.spellcasting?.slots ?? emptySlots();
    const setSlot = (lvl: number, rank: number, value: number) => {
        if (!d.spellcasting) return;
        const next = slots.map(r => [...r]);
        while (next[lvl].length <= rank) next[lvl].push(0);
        next[lvl][rank] = Math.max(0, Math.min(9, value || 0));
        set('spellcasting', { ...d.spellcasting, slots: next });
    };

    return (
        <div className="cpm-editor" data-testid="custom-class-editor">
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" value={d.name} aria-label={t('customPackUi.name')} autoFocus onChange={e => set('name', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" value={d.nameIt ?? ''} aria-label={t('customPackUi.nameIt')} onChange={e => set('nameIt', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customOriginUi.classHp')}</span>
                    <CustomNumberInput min={1} max={30} value={d.hp} aria-label={t('customOriginUi.classHp')} onValue={n => set('hp', n ?? 0)} /></label>
                <label className="cpm-field"><span>{t('customOriginUi.skillPoints')}</span>
                    <CustomNumberInput min={0} max={20} value={d.skillPoints} aria-label={t('customOriginUi.skillPoints')} onValue={n => set('skillPoints', n ?? 0)} /></label>
                <fieldset className="cpm-field cpm-boosts"><legend>{t('customOriginUi.keyAbility')}</legend>
                    {CUSTOM_ABILITIES.map(a => (
                        <label key={a} className="cpm-inline">
                            <input type="checkbox" checked={d.keyAbilities.includes(a)} disabled={!d.keyAbilities.includes(a) && d.keyAbilities.length >= 2}
                                onChange={e => set('keyAbilities', (e.target.checked ? [...d.keyAbilities, a] : d.keyAbilities.filter(x => x !== a)) as AbilityName[])} />
                            {abilityShortLabel(t, a)}
                        </label>
                    ))}
                </fieldset>
                <label className="cpm-field"><span>{t('customOriginUi.source')}</span>
                    <input type="text" value={d.source ?? ''} aria-label={t('customOriginUi.source')} onChange={e => set('source', e.target.value)} /></label>
                <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                    <input type="text" value={traits} aria-label={t('customPackUi.traits')} onChange={e => setTraits(e.target.value)} /></label>
                <label className="cpm-field cpm-wide"><span>{t('customOriginUi.additionalFeatTraits')}</span>
                    <input type="text" value={extraTraits} aria-label={t('customOriginUi.additionalFeatTraits')} onChange={e => setExtraTraits(e.target.value)} /></label>
                <label className="cpm-field cpm-wide"><span>{t('customOriginUi.fixedSkills')}</span>
                    <input type="text" value={skills} aria-label={t('customOriginUi.fixedSkills')} onChange={e => setSkills(e.target.value)} /></label>
            </div>

            <h4>{t('customOriginUi.startingRanks')}</h4>
            <div className="cpm-grid">
                {(['perception', 'fortitude', 'reflex', 'will'] as RankKey[]).map(k => (
                    <RankSelect key={k} t={t} label={t(`customOriginUi.rank.${k}`)} value={d[k]} onChange={p => set(k, p)} />
                ))}
                {(['simple', 'martial', 'advanced', 'unarmed'] as AttackKey[]).map(k => (
                    <RankSelect key={k} t={t} label={t(`customOriginUi.rank.${k}`)} value={d.attacks[k]} onChange={p => set('attacks', { ...d.attacks, [k]: p })} />
                ))}
                {(['unarmored', 'light', 'medium', 'heavy'] as DefenseKey[]).map(k => (
                    <RankSelect key={k} t={t} label={t(`customOriginUi.rank.${k}`)} value={d.defenses[k]} onChange={p => set('defenses', { ...d.defenses, [k]: p })} />
                ))}
            </div>

            <h4>{t('customOriginUi.featLevels')}</h4>
            <div className="cpm-grid">
                {([['classFeat', 'classFeats'], ['skillFeat', 'skillFeats'], ['skillInc', 'skillIncreases'], ['generalFeat', 'generalFeats'], ['ancestryFeat', 'ancestryFeats']] as const).map(([k, label]) => (
                    <label key={k} className="cpm-field"><span>{t(`customOriginUi.levels.${label}`)}</span>
                        <input type="text" value={lv[k]} aria-label={t(`customOriginUi.levels.${label}`)} onChange={e => setLv(prev => ({ ...prev, [k]: e.target.value }))} /></label>
                ))}
            </div>

            <label className="cpm-inline"><input type="checkbox" checked={d.hasClassDC} onChange={e => set('hasClassDC', e.target.checked)} /> {t('customOriginUi.hasClassDC')}</label>
            {d.hasClassDC && (
                <div className="cpm-field" role="group" aria-label={t('customOriginUi.classDCSteps')}>
                    <span>{t('customOriginUi.classDCSteps')}</span>
                    <small>{t('customOriginUi.classDCStepsHint')}</small>
                    {(d.classDCSteps ?? []).map((st, i) => (
                        <div key={i} className="cpm-grid">
                            <label className="cpm-field"><span>{t('customOriginUi.level')}</span>
                                <CustomNumberInput min={1} max={20} value={st.level} aria-label={t('customOriginUi.level')}
                                    onValue={n => set('classDCSteps', (d.classDCSteps ?? []).map((x, j) => (j === i ? { ...x, level: n ?? 0 } : x)))} /></label>
                            <RankSelect t={t} label={t('customOriginUi.classDCRank')} value={st.rank}
                                onChange={p => set('classDCSteps', (d.classDCSteps ?? []).map((x, j) => (j === i ? { ...x, rank: p } : x)))} />
                            <button type="button" className="cpm-link-btn" onClick={() => set('classDCSteps', (d.classDCSteps ?? []).filter((_, j) => j !== i))}>{t('customPackUi.delete')}</button>
                        </div>
                    ))}
                    <button type="button" onClick={() => set('classDCSteps', [...(d.classDCSteps ?? []), { level: 11, rank: 'expert' }])}>+ {t('customOriginUi.addClassDCStep')}</button>
                </div>
            )}
            <label className="cpm-inline"><input type="checkbox" checked={!!d.spellcasting} onChange={e => set('spellcasting', e.target.checked ? { tradition: 'arcane', type: 'prepared', slots: emptySlots() } : undefined)} /> {t('customOriginUi.isCaster')}</label>
            {d.spellcasting && (
                <div className="cco-caster">
                    <div className="cpm-grid">
                        <label className="cpm-field"><span>{t('customOriginUi.tradition')}</span>
                            <select value={d.spellcasting.tradition} aria-label={t('customOriginUi.tradition')} onChange={e => set('spellcasting', { ...d.spellcasting!, tradition: e.target.value as 'arcane' })}>
                                {(['arcane', 'divine', 'occult', 'primal'] as const).map(x => <option key={x} value={x}>{t(`customOriginUi.tradition.${x}`)}</option>)}
                            </select></label>
                        <label className="cpm-field"><span>{t('customOriginUi.castingType')}</span>
                            <select value={d.spellcasting.type} aria-label={t('customOriginUi.castingType')} onChange={e => set('spellcasting', { ...d.spellcasting!, type: e.target.value as 'prepared' })}>
                                <option value="prepared">{t('customOriginUi.prepared')}</option>
                                <option value="spontaneous">{t('customOriginUi.spontaneous')}</option>
                            </select></label>
                    </div>
                    <div className="cco-slots" role="group" aria-label={t('customOriginUi.slots')}>
                        <table>
                            <thead><tr><th>{t('customOriginUi.level')}</th>{Array.from({ length: 10 }, (_, r) => <th key={r}>{r + 1}</th>)}</tr></thead>
                            <tbody>
                                {slots.map((row, lvl) => (
                                    <tr key={lvl}>
                                        <th scope="row">{lvl + 1}</th>
                                        {Array.from({ length: 10 }, (_, r) => (
                                            <td key={r}><CustomNumberInput min={0} max={9} value={row[r] ?? 0}
                                                aria-label={`${t('customOriginUi.level')} ${lvl + 1} / ${t('customOriginUi.rank')} ${r + 1}`}
                                                onValue={n => setSlot(lvl, r, n ?? 0)} /></td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <h4>{t('customOriginUi.classFeatures')}</h4>
            {d.features.map((f, i) => (
                <div key={i} className="cpm-effect">
                    <div className="cpm-effect-head">
                        <strong>{f.name || t('customOriginUi.newFeature')}</strong>
                        <button type="button" className="cpm-link-btn" onClick={() => set('features', d.features.filter((_, j) => j !== i))}>{t('customPackUi.delete')}</button>
                    </div>
                    <div className="cpm-grid">
                        <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                            <input type="text" value={f.name} aria-label={`${t('customPackUi.name')} ${i + 1}`} onChange={e => patchFeature(i, { name: e.target.value })} /></label>
                        <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                            <input type="text" value={f.nameIt ?? ''} aria-label={`${t('customPackUi.nameIt')} ${i + 1}`} onChange={e => patchFeature(i, { nameIt: e.target.value })} /></label>
                        <label className="cpm-field"><span>{t('customPackUi.level')}</span>
                            <CustomNumberInput min={1} max={20} value={f.level} aria-label={`${t('customPackUi.level')} ${i + 1}`} onValue={n => patchFeature(i, { level: n ?? 0 })} /></label>
                    </div>
                    <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                        <textarea rows={2} value={f.description} aria-label={`${t('customPackUi.description')} ${i + 1}`} onChange={e => patchFeature(i, { description: e.target.value })} /></label>
                    <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                        <textarea rows={2} value={f.descriptionIt ?? ''} aria-label={`${t('customPackUi.descriptionIt')} ${i + 1}`} onChange={e => patchFeature(i, { descriptionIt: e.target.value })} /></label>
                    <CustomEffectEditor effects={f.effects} onChange={v => patchFeature(i, { effects: v })} />
                </div>
            ))}
            <div className="cpm-add-effect">
                <button type="button" onClick={() => set('features', [...d.features, { name: '', description: '', level: 1, effects: [] }])}>+ {t('customOriginUi.addFeature')}</button>
            </div>

            <h4>{t('customOriginUi.assignedSpecials')}</h4>
            {d.specials.map((g, i) => {
                const s = specials.find(x => x.id === g.specialId);
                return (
                    <div key={i} className="cpm-req-row">
                        <span className="cpm-req-type">{s ? (language === 'it' && s.nameIt ? s.nameIt : s.name) : t('customPackUi.missing')}</span>
                        <span>{t('customPackUi.level')} {g.level}</span>
                        <button type="button" className="cpm-link-btn" onClick={() => set('specials', d.specials.filter((_, j) => j !== i))}>{t('customPackUi.delete')}</button>
                    </div>
                );
            })}
            <div className="cpm-add-effect">
                <select value={grantPick} aria-label={t('customOriginUi.pickSpecial')} onChange={e => setGrantPick(e.target.value)}>
                    <option value="">{t('customOriginUi.pickSpecial')}</option>
                    {specials.map(s => <option key={s.id} value={s.id}>{language === 'it' && s.nameIt ? s.nameIt : s.name}</option>)}
                </select>
                <CustomNumberInput min={1} max={20} value={grantLevel} aria-label={t('customPackUi.level')} onValue={n => setGrantLevel(n ?? 0)} />
                <button type="button" disabled={!grantPick} onClick={() => { set('specials', [...d.specials, { specialId: grantPick, level: grantLevel }]); setGrantPick(''); }}>{t('customOriginUi.assign')}</button>
            </div>

            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={4} value={d.description} aria-label={t('customPackUi.description')} onChange={e => set('description', e.target.value)} /></label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={3} value={d.descriptionIt ?? ''} aria-label={t('customPackUi.descriptionIt')} onChange={e => set('descriptionIt', e.target.value)} /></label>
            <CustomEffectEditor effects={d.effects} onChange={v => set('effects', v)} />
            {preview && (
                <div className="cpm-preview" aria-label={t('customPackUi.preview')}>
                    <h4>{t('customPackUi.preview')}</h4>
                    <strong>{preview.name}</strong>
                    <p>{t('customOriginUi.classPreview').replace('{hp}', String(preview.hp)).replace('{key}', preview.keyAbilities.map(a => abilityShortLabel(t, a)).join('/')).replace('{skills}', String(preview.skillPoints))}</p>
                    <ul>{preview.effects.map((e, i) => <li key={i}>{describeCustomEffect(e, t, language)}</li>)}</ul>
                </div>
            )}
            <CustomTermWarning traits={csv(traits)} featTraits={csv(extraTraits)} declared={csv(traits)} />
            <div className="cpm-editor-actions">
                {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                <button type="button" onClick={onCancel}>{t('customPackUi.cancel')}</button>
                <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
            </div>
        </div>
    );
};

export const CustomClassEditor: React.FC<{ onChanged: () => void; onEditingChange?: (editing: boolean) => void }> = ({ onChanged, onEditingChange }) => {
    const { t, language } = useLanguage();
    const [editing, setEditing] = useState<{ def: CustomClass; isNew: boolean } | null>(null);
    useReportEditing(!!editing, onEditingChange);
    useCustomArchives();
    const list = getCustomPack().classes ?? [];
    const done = onChanged;

    if (editing) {
        return <Editor initial={editing.def} isNew={editing.isNew} onCancel={() => setEditing(null)} onSave={c => { upsertCustomClass(c); setEditing(null); done(); }} />;
    }
    return (
        <div data-testid="custom-class-list">
            <div className="cpm-toolbar">
                <button type="button" className="btn-primary" onClick={() => setEditing({ def: emptyCustomClass(''), isNew: true })}>+ {t('customPackUi.new')}</button>
            </div>
            {list.length === 0 && <p className="cpm-empty">{t('customPackUi.empty')}</p>}
            <ul className="cpm-list">
                {list.map(c => (
                    <li key={c.id} className="cpm-row">
                        <span className="cpm-row-name">
                            <strong>{language === 'it' && c.nameIt ? c.nameIt : c.name}</strong>
                            <small> {t('customOriginUi.classPreview').replace('{hp}', String(c.hp)).replace('{key}', c.keyAbilities.map(a => abilityShortLabel(t, a)).join('/')).replace('{skills}', String(c.skillPoints))}</small>
                        </span>
                        <span className="cpm-row-actions">
                            <button type="button" onClick={() => {
                                const name = `${c.name} (${t('customPackUi.copy')})`;
                                upsertCustomClass({ ...c, name, nameIt: c.nameIt ? `${c.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomId(name) });
                                done();
                            }}>{t('customPackUi.copy')}</button>
                            <button type="button" onClick={() => setEditing({ def: c, isNew: false })}>{t('customPackUi.edit')}</button>
                            <button type="button" className="danger" onClick={() => {
                                if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: language === 'it' && c.nameIt ? c.nameIt : c.name }))) return;
                                removeCustomClass(c.id);
                                done();
                            }}>{t('customPackUi.delete')}</button>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default CustomClassEditor;
