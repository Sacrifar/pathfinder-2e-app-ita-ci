import type { Character } from '../../types/character';
import { MissingCustomChoices } from './MissingCustomChoices';
import { CustomNumberInput } from './CustomDraftInput';
import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useMemo, useRef, useState } from 'react';
import { useBackToClose } from '../../hooks/useBackToClose';
import { editorFocus } from './editorSelection';
import { useLanguage } from '../../hooks/useLanguage';
import { customSkillProblem, customTrait } from '../../utils/customTerms';
import { CustomTermWarning } from './CustomTermWarning';
import { Icon } from '../common/Icon';
import { getAncestries, getFeatById } from '../../data/pf2e-loader';
import { resolveBackgroundFeatId } from '../../data/customPackLoaded';
import { useSpellSearchTranslations } from '../../hooks/useSpellSearchTranslations';
import {
    CUSTOM_SPECIAL_SUBCLASS_TYPES, CUSTOM_SPECIAL_UNSUPPORTED_TYPES,
    type CustomBackground, type CustomEffect, type CustomFeat, type CustomFeatCategory, type CustomHeritage,
    type CustomRequirement, type CustomSpecial,
} from '../../types/customPack';
import type { AbilityName, Proficiency } from '../../types/character';
import {
    customPackArchive, exportCustomPackJson, getCustomPack, importCustomPackJson, makeCustomId, removeCustomDefinition, setCustomPack,
    emptyCustomPack, sanitizeCustomBackground, sanitizeCustomFeat, sanitizeCustomHeritage, sanitizeCustomSpecial,
    upsertCustomDefinition, MAX_CUSTOM_FEAT_REPETITIONS, type CustomKind,
} from '../../utils/customPack';
import { abilityShortLabel, specialTypeLabel } from '../../utils/customPackLabels';
import { customGearArchive, CUSTOM_GEAR_KINDS, emptyCustomGear, getCustomGear, setCustomGear } from '../../utils/customGear';
import { customPetsArchive, CUSTOM_PET_KINDS, emptyCustomPets, getCustomPets, setCustomPets } from '../../utils/customPets';
import { CustomGearSection } from './CustomGearSection';
import { CustomPetEditor } from './CustomPetEditor';
import { CustomMaterialEditor } from './CustomMaterialEditor';
import { CustomSpellEditor } from './CustomSpellEditor';
import { CustomAncestryEditor } from './CustomAncestryEditor';
import { CustomClassEditor } from './CustomClassEditor';
import { CUSTOM_ABILITIES, CUSTOM_SKILLS, CustomEffectEditor, describeCustomEffect, validateCustomEffects } from './CustomEffectEditor';
import '../../styles/custom-pack-modal.css';

type AnyDef = CustomFeat | CustomHeritage | CustomSpecial | CustomBackground;
const TABS: CustomKind[] = ['feats', 'heritages', 'specials', 'backgrounds'];
const TAB_LABEL: Record<CustomKind, string> = {
    feats: 'customPackUi.tab.feats', heritages: 'customPackUi.tab.heritages',
    specials: 'customPackUi.tab.specials', backgrounds: 'customPackUi.tab.backgrounds',
};
const ACTION_TYPES = ['passive', 'action', 'reaction', 'free'] as const;
const FEAT_CATEGORIES: CustomFeatCategory[] = ['ancestry', 'class', 'skill', 'general', 'archetype', 'bonus'];
const RANKS: Proficiency[] = ['trained', 'expert', 'master', 'legendary'];
const SPECIAL_TYPES = ['Unassigned', ...Object.keys(CUSTOM_SPECIAL_SUBCLASS_TYPES), ...CUSTOM_SPECIAL_UNSUPPORTED_TYPES];

interface Draft {
    id?: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    traits: string;
    effects: CustomEffect[];
    actionType: (typeof ACTION_TYPES)[number];
    actionCost: number;
    level: number;
    timesTakable: number;
    requirements: CustomRequirement[];
    category: CustomFeatCategory | '';
    ancestry: string;
    specialType: string;
    skills: string;
    lore: string;
    boosts: AbilityName[];
    featId: string;
    story: string;
    source: string;
    featExtra: string;
}

const emptyDraft = (): Draft => ({
    name: '', nameIt: '', description: '', descriptionIt: '', traits: '', effects: [],
    actionType: 'passive', actionCost: 1, level: 1, timesTakable: 1, requirements: [],
    category: '', ancestry: '', specialType: 'Unassigned', skills: '', lore: '', boosts: [], featId: '',
    story: '', source: '', featExtra: '',
});

const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);

function draftFromDef(kind: CustomKind, def: AnyDef): Draft {
    const d = { ...emptyDraft(), id: def.id, name: def.name, nameIt: def.nameIt ?? '', description: def.description, descriptionIt: def.descriptionIt ?? '', traits: def.traits.join(', '), effects: def.effects };
    if (kind === 'feats') {
        const f = def as CustomFeat;
        return { ...d, actionType: f.actionType, actionCost: f.actionCost ?? 1, level: f.level, timesTakable: f.timesTakable, requirements: f.requirements, category: f.category ?? '' };
    }
    if (kind === 'heritages') return { ...d, ancestry: (def as CustomHeritage).ancestry ?? '' };
    if (kind === 'specials') {
        const s = def as CustomSpecial;
        return { ...d, specialType: s.specialType, level: s.level, actionType: s.actionType ?? 'passive', actionCost: s.actionCost ?? 1 };
    }
    const b = def as CustomBackground;
    return { ...d, skills: b.skills.join(', '), lore: b.lore ?? '', boosts: b.boosts ?? [], featId: b.featId ?? '', story: b.story ?? '', source: b.source ?? '', featExtra: b.featExtra ?? '' };
}

/** Builds the stored definition from a draft and validates it with the pack's own sanitizer; null when invalid. */
function buildDef(kind: CustomKind, d: Draft, id: string): AnyDef | null {
    const base = {
        id, name: d.name.trim(), nameIt: d.nameIt.trim() || undefined, description: d.description,
        descriptionIt: d.descriptionIt.trim() ? d.descriptionIt : undefined, traits: csv(d.traits).map(customTrait), effects: d.effects,
    };
    if (kind === 'feats') {
        return sanitizeCustomFeat({
            ...base, actionType: d.actionType, actionCost: d.actionType === 'action' ? d.actionCost : undefined, level: d.level,
            timesTakable: d.timesTakable, requirements: d.requirements, category: d.category || undefined,
        });
    }
    if (kind === 'heritages') return sanitizeCustomHeritage({ ...base, ancestry: d.ancestry.trim() || undefined });
    if (kind === 'specials') {
        return sanitizeCustomSpecial({
            ...base, specialType: d.specialType, level: d.level,
            actionType: d.actionType === 'passive' ? undefined : d.actionType, actionCost: d.actionType === 'action' ? d.actionCost : undefined,
        });
    }
    return sanitizeCustomBackground({ ...base, skills: csv(d.skills), lore: d.lore.trim() || undefined, boosts: d.boosts, featId: d.featId.trim() || undefined, featExtra: d.featExtra, story: d.story, source: d.source });
}

// ---------------------------------------------------------------------------
// Requirements editor
// ---------------------------------------------------------------------------

const RequirementsEditor: React.FC<{ value: CustomRequirement[]; onChange: (v: CustomRequirement[]) => void }> = ({ value, onChange }) => {
    const { t } = useLanguage();
    const patch = (i: number, next: CustomRequirement) => onChange(value.map((r, j) => (j === i ? next : r)));
    return (
        <div className="cpm-requirements">
            <h4>{t('customPack.requirements')}</h4>
            {value.map((r, i) => (
                <div key={i} className="cpm-req-row">
                    <span className="cpm-req-type">{t(`customPack.req.${r.type}`)}</span>
                    {r.type === 'feat' && (
                        <input type="text" aria-label={t('customPackUi.reqFeatName')} value={r.featName} onChange={e => patch(i, { type: 'feat', featName: e.target.value })} />
                    )}
                    {r.type === 'proficiency' && (
                        <>
                            <select aria-label={t('customPackUi.reqSkill')} value={r.skill} onChange={e => patch(i, { ...r, skill: e.target.value })}>
                                {CUSTOM_SKILLS.map(s => <option key={s} value={s}>{t(`customPackUi.opt.${s}`)}</option>)}
                            </select>
                            <select aria-label={t('customPackUi.reqRank')} value={r.rank} onChange={e => patch(i, { ...r, rank: e.target.value as Proficiency })}>
                                {RANKS.map(s => <option key={s} value={s}>{t(`customPackUi.opt.${s}`)}</option>)}
                            </select>
                        </>
                    )}
                    {r.type === 'ability' && (
                        <>
                            <select aria-label={t('customPackUi.ability')} value={r.ability} onChange={e => patch(i, { ...r, ability: e.target.value as AbilityName })}>
                                {CUSTOM_ABILITIES.map(s => <option key={s} value={s}>{abilityShortLabel(t, s)}</option>)}
                            </select>
                            <CustomNumberInput aria-label={t('customPackUi.reqScore')} value={r.score} min={1} max={30}
                                onValue={n => patch(i, { ...r, score: n ?? 0 })} />
                        </>
                    )}
                    {r.type === 'special' && (
                        <input type="text" aria-label={t('customPackUi.reqText')} value={r.text} onChange={e => patch(i, { type: 'special', text: e.target.value })} />
                    )}
                    <button type="button" className="cpm-link-btn" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={t('customPackUi.delete')}>
                        <Icon name="close" size={14} />
                    </button>
                </div>
            ))}
            <div className="cpm-add-effect">
                <select defaultValue="" aria-label={t('customPackUi.addRequirement')}
                    onChange={e => {
                        const type = e.target.value as CustomRequirement['type'];
                        e.target.value = '';
                        if (!type) return;
                        onChange([...value, type === 'feat' ? { type, featName: '' }
                            : type === 'proficiency' ? { type, skill: 'acrobatics', rank: 'trained' }
                            : type === 'ability' ? { type, ability: 'str', score: 14 } : { type, text: '' }]);
                    }}>
                    <option value="">{t('customPackUi.addRequirement')}</option>
                    {(['feat', 'proficiency', 'ability', 'special'] as const).map(r => <option key={r} value={r}>{t(`customPack.req.${r}`)}</option>)}
                </select>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Definition editor
// ---------------------------------------------------------------------------

const DefinitionEditor: React.FC<{
    kind: CustomKind;
    initial: Draft;
    onSave: (def: AnyDef) => void;
    onCancel: () => void;
}> = ({ kind, initial, onSave, onCancel }) => {
    const { t, language } = useLanguage();
    const [d, setD] = useState<Draft>(initial);
    const namesReady = useSpellSearchTranslations();
    const unknownFeat = useMemo(() => namesReady && kind === 'backgrounds' && !!d.featId.trim()
        && !getFeatById(resolveBackgroundFeatId(d.featId)), [namesReady, kind, d.featId]);
    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD(prev => ({ ...prev, [key]: value }));
    const effectProblem = validateCustomEffects(d.effects);
    const nameProblem = d.name.trim() ? null : 'customPackUi.nameRequired';
    const conflict = useDraftConflict(initial.id, getCustomPack()[kind]);
    const problem = conflict ?? nameProblem ?? customSkillProblem(csv(d.skills), true) ?? effectProblem;
    const ancestries = kind === 'heritages' ? getAncestries().map(a => a.name) : [];
    const preview = useMemo(() => buildDef(kind, d, d.id ?? 'custom:preview'), [kind, d]);

    const save = () => {
        if (problem) return;
        const def = buildDef(kind, d, d.id ?? makeCustomId(d.name));
        if (def) onSave(def);
    };

    const showAction = kind === 'feats' || kind === 'specials';
    const showLevel = kind === 'feats' || kind === 'specials';

    return (
        <div className="cpm-editor">
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" value={d.name} aria-label={t('customPackUi.name')} aria-invalid={!!nameProblem} autoFocus onChange={e => set('name', e.target.value)} />
                </label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" value={d.nameIt} aria-label={t('customPackUi.nameIt')} onChange={e => set('nameIt', e.target.value)} />
                </label>
                {showAction && (
                    <label className="cpm-field"><span>{t('customPackUi.actionType')}</span>
                        <select value={d.actionType} aria-label={t('customPackUi.actionType')} onChange={e => set('actionType', e.target.value as Draft['actionType'])}>
                            {ACTION_TYPES.map(a => <option key={a} value={a}>{t(`customPackUi.action.${a}`)}</option>)}
                        </select>
                    </label>
                )}
                {showAction && d.actionType === 'action' && (
                    <label className="cpm-field"><span>{t('customPackUi.actionCost')}</span>
                        <select value={d.actionCost} aria-label={t('customPackUi.actionCost')} onChange={e => set('actionCost', Number(e.target.value))}>
                            {[1, 2, 3].map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </label>
                )}
                {showLevel && (
                    <label className="cpm-field"><span>{t('customPackUi.level')}</span>
                        <CustomNumberInput min={1} max={20} value={d.level} aria-label={t('customPackUi.level')} onValue={n => set('level', n ?? 0)} />
                    </label>
                )}
                {kind === 'feats' && (
                    <>
                        <label className="cpm-field"><span>{t('customPack.timesTakable')} (0 = {t('customPack.unlimited')})</span>
                            <CustomNumberInput min={0} max={MAX_CUSTOM_FEAT_REPETITIONS} value={d.timesTakable} aria-label={t('customPack.timesTakable')} onValue={n => set('timesTakable', n ?? 0)} />
                        </label>
                        <label className="cpm-field"><span>{t('customPackUi.category')}</span>
                            <select value={d.category} aria-label={t('customPackUi.category')} onChange={e => set('category', e.target.value as Draft['category'])}>
                                <option value="">{t('customPackUi.categoryAuto')}</option>
                                {FEAT_CATEGORIES.map(c => <option key={c} value={c}>{t(`customPackUi.opt.${c}`)}</option>)}
                            </select>
                        </label>
                    </>
                )}
                {kind === 'heritages' && (
                    <label className="cpm-field"><span>{t('customPackUi.ancestry')}</span>
                        <input type="text" list="cpm-ancestries" value={d.ancestry} placeholder={t('customPackUi.versatile')} aria-label={t('customPackUi.ancestry')}
                            onChange={e => set('ancestry', e.target.value)} />
                        <datalist id="cpm-ancestries">{ancestries.map(a => <option key={a} value={a} />)}</datalist>
                    </label>
                )}
                {kind === 'specials' && (
                    <label className="cpm-field"><span>{t('customPackUi.specialType')}</span>
                        <select value={d.specialType} aria-label={t('customPackUi.specialType')} onChange={e => set('specialType', e.target.value)}>
                            {SPECIAL_TYPES.map(s => (
                                <option key={s} value={s}>
                                    {s === 'Unassigned' ? t('customPack.special.unassigned') : (CUSTOM_SPECIAL_UNSUPPORTED_TYPES as readonly string[]).includes(s) ? `${specialTypeLabel(t, s)} (${t('customPack.special.unsupported')})` : specialTypeLabel(t, s)}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {kind === 'backgrounds' && (
                    <>
                        <label className="cpm-field"><span>{t('customPackUi.skills')}</span>
                            <input type="text" value={d.skills} aria-label={t('customPackUi.skills')} onChange={e => set('skills', e.target.value)} />
                        </label>
                        <label className="cpm-field"><span>{t('customPackUi.lore')}</span>
                            <input type="text" value={d.lore} aria-label={t('customPackUi.lore')} onChange={e => set('lore', e.target.value)} />
                        </label>
                        <label className="cpm-field"><span>{t('customPackUi.featId')}</span>
                            <input type="text" value={d.featId} aria-label={t('customPackUi.featId')} onChange={e => set('featId', e.target.value)} />
                            {unknownFeat && <span className="cpm-error" role="status">{t('customPackUi.unknownFeat')}</span>}
                        </label>
                        <label className="cpm-field"><span>{t('customOriginUi.bgFeatExtra')}</span>
                            <input type="text" value={d.featExtra} aria-label={t('customOriginUi.bgFeatExtra')} onChange={e => set('featExtra', e.target.value)} />
                        </label>
                        <label className="cpm-field"><span>{t('customOriginUi.source')}</span>
                            <input type="text" value={d.source} aria-label={t('customOriginUi.source')} onChange={e => set('source', e.target.value)} />
                        </label>
                        <label className="cpm-field cpm-wide"><span>{t('customOriginUi.bgStory')}</span>
                            <textarea rows={3} value={d.story} aria-label={t('customOriginUi.bgStory')} onChange={e => set('story', e.target.value)} />
                        </label>
                        <fieldset className="cpm-field cpm-boosts"><legend>{t('customOriginUi.bgBoosts')}</legend>
                            {CUSTOM_ABILITIES.map(a => (
                                <label key={a} className="cpm-inline">
                                    <input type="checkbox" checked={d.boosts.includes(a)}
                                        disabled={!d.boosts.includes(a) && d.boosts.length >= 2}
                                        onChange={e => set('boosts', e.target.checked ? [...d.boosts, a] : d.boosts.filter(x => x !== a))} />
                                    {abilityShortLabel(t, a)}
                                </label>
                            ))}
                        </fieldset>
                    </>
                )}
                <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                    <input type="text" value={d.traits} aria-label={t('customPackUi.traits')} onChange={e => set('traits', e.target.value)} />
                    <CustomTermWarning featTraits={csv(d.traits)} />
                </label>
            </div>
            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={4} value={d.description} aria-label={t('customPackUi.description')} onChange={e => set('description', e.target.value)} />
            </label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={3} value={d.descriptionIt} aria-label={t('customPackUi.descriptionIt')} onChange={e => set('descriptionIt', e.target.value)} />
            </label>
            {kind === 'feats' && <RequirementsEditor value={d.requirements} onChange={v => set('requirements', v)} />}
            <CustomEffectEditor effects={d.effects} onChange={v => set('effects', v)} />
            {preview && (
                <div className="cpm-preview" aria-label={t('customPackUi.preview')}>
                    <h4>{t('customPackUi.preview')}</h4>
                    <strong>{preview.name}</strong>
                    {preview.effects.length === 0 && <p className="cpm-empty">{t('customPackUi.noEffects')}</p>}
                    <ul>{preview.effects.map((e, i) => <li key={i}>{describeCustomEffect(e, t, language)}</li>)}</ul>
                </div>
            )}
            <div className="cpm-editor-actions">
                {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                <button type="button" onClick={onCancel}>{t('customPackUi.cancel')}</button>
                <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------

interface CustomPackModalProps {
    character?: Character;
    onCharacterUpdate?: (next: Character) => void;
    onClose: () => void;
    /** Called after every change to the pack (recalculate open characters, refresh pickers) */
    onChanged?: () => void;
}

export const CustomPackModal: React.FC<CustomPackModalProps> = ({ onClose, onChanged, character, onCharacterUpdate }) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [tab, setTab] = useState<CustomKind>('feats');
    const [spellsTab, setSpellsTab] = useState(false);
    const [petsTab, setPetsTab] = useState(false);
    const [originTab, setOriginTab] = useState<'ancestries' | 'classes' | 'materials' | null>(null);
    const [editing, setEditing] = useState<{ kind: CustomKind; draft: Draft } | null>(null);
    /** A tab editor (spell, companion, material, ancestry, class) has its form open: like the feat editor, it gets the whole dialog */
    const [subEditing, setSubEditing] = useState(false);
    useCustomArchives();
    const [message, setMessage] = useState('');
    const fileRef = useRef<HTMLInputElement>(null);

    const pack = getCustomPack();
    const gear = getCustomGear();
    const pets = getCustomPets();
    const archives = [
        [customPackArchive, 'storageError.cat.customPack'],
        [customGearArchive, 'storageError.cat.customGear'],
        [customPetsArchive, 'storageError.cat.customPets'],
    ] as const;
    const list = pack[tab] as AnyDef[];
    const changed = () => onChanged?.();
    const display = (def: AnyDef) => (language === 'it' && def.nameIt ? def.nameIt : def.name);

    const copy = (def: AnyDef) => {
        const name = `${def.name} (${t('customPackUi.copy')})`;
        const next = { ...def, name, nameIt: def.nameIt ? `${def.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomId(name) } as AnyDef;
        upsertCustomDefinition(tab, next);
        changed();
    };
    const remove = (def: AnyDef) => {
        if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: display(def) }))) return;
        removeCustomDefinition(tab, def.id);
        changed();
    };
    const exportPack = () => {
        const url = URL.createObjectURL(new Blob([exportCustomPackJson()], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'custom-pack.json';
        a.click();
        URL.revokeObjectURL(url);
    };
    const importFile = async (file: File) => {
        const result = importCustomPackJson(await file.text());
        setMessage(result.ok
            ? t('customPack.import.done').replace('{added}', String(result.added)).replace('{updated}', String(result.updated)).replace('{rejected}', String(result.rejected))
            : t('customPack.import.invalid'));
        if (result.ok) changed();
    };
    const removePack = () => {
        const counts = [
            ...CUSTOM_GEAR_KINDS.map(k => [t(`customItemUi.tab.${k}`), gear[k].length]),
            ...([...TABS, 'spells', 'ancestries', 'classes'] as const).map(k =>
                [t(`customPackUi.tab.${k}`), pack[k]?.length ?? 0]),
            [t('customMaterialUi.tab'), pack.materials?.length ?? 0],
            [t('customPackUi.buffModels'), pack.buffs?.length ?? 0],
            ...CUSTOM_PET_KINDS.map(k => [t(`customPetUi.kind.${k}`), pets[k].length]),
        ].filter(([, count]) => count).map(([label, count]) => `${label} (${count})`);
        if (!window.confirm([t('customPackUi.removePackConfirm'), ...counts].join('\n'))) return;
        if (archives.some(([archive]) => !archive.unchanged())) {
            setMessage(t('customPackUi.conflict'));
            return;
        }
        setCustomGear(emptyCustomGear());
        setCustomPets(emptyCustomPets());
        setCustomPack(emptyCustomPack());
        setMessage('');
        changed();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className={`selection-modal custom-pack-modal${editing || subEditing ? ' cpm-editing' : ''}`} role="dialog" aria-label={t('customPackUi.open')} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('customPack.title')}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>
                <div className="modal-content" {...editorFocus}>
                    {archives.map(([archive, label]) => {
                        const warning = archive.warning();
                        return warning && <p key={label} role="alert" className="cpm-error">{t(label)} — {t(warning)}</p>;
                    })}
                    {editing ? (
                        <DefinitionEditor
                            kind={editing.kind}
                            initial={editing.draft}
                            onCancel={() => setEditing(null)}
                            onSave={def => { upsertCustomDefinition(editing.kind, def); setEditing(null); changed(); }}
                        />
                    ) : (
                        <>
                            {!subEditing && character && onCharacterUpdate &&
                                <MissingCustomChoices character={character} onChange={onCharacterUpdate} />}
                            {!subEditing && <CustomGearSection onChanged={changed} />}
                            <div className="cpm-tabs" role="tablist" hidden={subEditing}>
                                {TABS.map(k => (
                                    <button key={k} type="button" role="tab" aria-selected={!spellsTab && !petsTab && !originTab && tab === k} className={!spellsTab && !petsTab && !originTab && tab === k ? 'active' : ''} onClick={() => { setSpellsTab(false); setPetsTab(false); setOriginTab(null); setTab(k); }}>
                                        {t(TAB_LABEL[k])} ({(pack[k] as AnyDef[]).length})
                                    </button>
                                ))}
                                <button type="button" role="tab" aria-selected={!originTab && spellsTab} className={!originTab && spellsTab ? 'active' : ''} onClick={() => { setSpellsTab(true); setPetsTab(false); setOriginTab(null); }}>
                                    {t('customPackUi.tab.spells')} ({(pack.spells ?? []).length})
                                </button>
                                <button type="button" role="tab" aria-selected={!originTab && petsTab} className={!originTab && petsTab ? 'active' : ''} onClick={() => { setPetsTab(true); setSpellsTab(false); setOriginTab(null); }}>
                                    {t('customPetUi.tab')}
                                </button>
                                {(['ancestries', 'classes'] as const).map(k => (
                                    <button key={k} type="button" role="tab" aria-selected={originTab === k} className={originTab === k ? 'active' : ''} onClick={() => setOriginTab(k)}>
                                        {t(`customPackUi.tab.${k}`)} ({(pack[k] ?? []).length})
                                    </button>
                                ))}
                                <button type="button" role="tab" aria-selected={originTab === 'materials'} className={originTab === 'materials' ? 'active' : ''} onClick={() => setOriginTab('materials')}>
                                    {t('customMaterialUi.tab')} ({(pack.materials ?? []).length})
                                </button>
                            </div>
                            {originTab === 'materials' ? <CustomMaterialEditor onChanged={changed} onEditingChange={setSubEditing} /> : originTab === 'ancestries' ? <CustomAncestryEditor onChanged={changed} onEditingChange={setSubEditing} /> : originTab === 'classes' ? <CustomClassEditor onChanged={changed} onEditingChange={setSubEditing} /> : petsTab ? <CustomPetEditor onChanged={changed} onEditingChange={setSubEditing} /> : spellsTab ? <CustomSpellEditor onChanged={changed} onEditingChange={setSubEditing} /> : (<>
                            <div className="cpm-toolbar">
                                <button type="button" className="btn-primary" onClick={() => setEditing({ kind: tab, draft: emptyDraft() })}>
                                    + {t('customPackUi.new')}
                                </button>
                            </div>
                            {list.length === 0 && <p className="cpm-empty">{t('customPackUi.empty')}</p>}
                            <ul className="cpm-list">
                                {list.map(def => (
                                    <li key={def.id} className="cpm-row">
                                        <span className="cpm-row-name">
                                            <strong>{display(def)}</strong>
                                            {'level' in def && <small> {t('customPackUi.level')} {def.level}</small>}
                                            {'specialType' in def && <small> · {def.specialType === 'Unassigned' ? t('customPack.special.unassigned') : specialTypeLabel(t, def.specialType)}</small>}
                                            {'ancestry' in def && <small> · {def.ancestry || t('customPackUi.versatile')}</small>}
                                        </span>
                                        <span className="cpm-row-actions">
                                            <button type="button" onClick={() => copy(def)}>{t('customPackUi.copy')}</button>
                                            <button type="button" onClick={() => setEditing({ kind: tab, draft: draftFromDef(tab, def) })}>{t('customPackUi.edit')}</button>
                                            <button type="button" className="danger" onClick={() => remove(def)}>{t('customPackUi.delete')}</button>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            </>)}
                        </>
                    )}
                </div>
                {!editing && !subEditing && (
                    <div className="modal-footer cpm-footer">
                        {message && <span className="cpm-message" role="status">{message}</span>}
                        <button type="button" onClick={exportPack}>{t('customPackUi.exportPack')}</button>
                        <button type="button" onClick={() => fileRef.current?.click()}>{t('customPackUi.importPack')}</button>
                        <button type="button" className="danger" onClick={removePack}>{t('customPackUi.removePack')}</button>
                        <input ref={fileRef} type="file" accept="application/json,.json" hidden data-testid="cpm-import-input"
                            onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importFile(f); }} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomPackModal;
