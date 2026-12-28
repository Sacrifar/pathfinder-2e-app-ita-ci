import { CustomNumberInput } from './CustomDraftInput';
import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useMemo, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useReportEditing } from '../../hooks/useReportEditing';
import {
    CUSTOM_SPELL_ACTIONS, CUSTOM_SPELL_LISTS,
    type CustomSpell, type CustomSpellAction, type CustomSpellList,
} from '../../types/customSpells';
import { customTrait } from '../../utils/customTerms';
import { getCustomSpells, makeCustomId, removeCustomSpell, upsertCustomSpell } from '../../utils/customPack';
import { CustomTermWarning } from './CustomTermWarning';
import { isValidSpellFormula, sanitizeCustomSpell } from '../../utils/customSpells';
import { generateCustomSpellDescription } from '../../utils/customSpellDescription';
import { localizeSpellArea, localizeSpellDuration, localizeSpellRange, spellAreaFromItalian, spellRangeFromItalian } from '../../utils/spellText';
import { SPELL_DAMAGE_SLUGS } from '../../data/damageTypes';
import '../../styles/custom-spells.css';

interface Draft {
    id?: string;
    name: string; nameIt: string;
    action: CustomSpellAction; level: number; lists: CustomSpellList[];
    traits: string; range: string; target: string; area: string; duration: string; save: string;
    description: string; descriptionIt: string; source: string;
    hasDamage: boolean; formula: string; damageType: string; heightenPerRank: string; heightenInterval: number;
}

const emptyDraft = (): Draft => ({
    name: '', nameIt: '', action: '2', level: 1, lists: [], traits: '', range: '', target: '', area: '', duration: '', save: '',
    description: '', descriptionIt: '', source: '', hasDamage: false, formula: '', damageType: 'fire', heightenPerRank: '', heightenInterval: 1,
});

const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);
const SAVES = ['', 'fortitude', 'reflex', 'will', 'basic fortitude', 'basic reflex', 'basic will'];
const DAMAGE_TYPES = SPELL_DAMAGE_SLUGS;

/** In italiano il campo mostra i metri solo quando, riletti, danno lo stesso valore salvato; il resto si vede com'è salvato */
function shownDistance(stored: string, language: string, localize: (v: string, lang: string) => string, back: (v: string) => string): string {
    if (language !== 'it') return stored;
    const localized = localize(stored, language);
    return back(localized) === stored ? localized : stored;
}

function draftFromSpell(s: CustomSpell, language: string): Draft {
    return {
        id: s.id, name: s.name, nameIt: s.nameIt ?? '', action: s.action, level: s.level, lists: s.lists, traits: s.traits.join(', '),
        range: shownDistance(s.range, language, localizeSpellRange, spellRangeFromItalian), target: s.target,
        area: shownDistance(s.area, language, localizeSpellArea, spellAreaFromItalian), duration: s.duration, save: s.save, description: s.description,
        descriptionIt: s.descriptionIt ?? '', source: s.source ?? '', hasDamage: !!s.damage, formula: s.damage?.formula ?? '',
        damageType: s.damage?.type ?? 'fire', heightenPerRank: s.damage?.heightenPerRank ?? '', heightenInterval: s.damage?.heightenInterval ?? 1,
    };
}

/** Stored definition from a draft, validated by the pack's own sanitizer; null when invalid. Italian metres are stored as feet. */
function buildCustomSpell(d: Draft, id: string, language: string): CustomSpell | null {
    return sanitizeCustomSpell({
        id, name: d.name, nameIt: d.nameIt, action: d.action, level: d.level, lists: d.lists, traits: csv(d.traits).map(customTrait),
        range: language === 'it' ? spellRangeFromItalian(d.range) : d.range, target: d.target,
        area: language === 'it' ? spellAreaFromItalian(d.area) : d.area, duration: d.duration, save: d.save,
        description: d.description, descriptionIt: d.descriptionIt, source: d.source,
        damage: d.hasDamage ? { formula: d.formula, type: d.damageType, heightenPerRank: d.heightenPerRank, heightenInterval: d.heightenInterval } : undefined,
    });
}

const SpellForm: React.FC<{ initial: Draft; onSave: (s: CustomSpell) => void; onCancel: () => void }> = ({ initial, onSave, onCancel }) => {
    const { t, language } = useLanguage();
    const [d, setD] = useState<Draft>(initial);
    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD(prev => ({ ...prev, [key]: value }));
    const conflict = useDraftConflict(initial.id, getCustomSpells());
    const problem = conflict ?? (!d.name.trim() ? 'customPackUi.nameRequired'
        : d.hasDamage && !isValidSpellFormula(d.formula) ? 'customSpellUi.badFormula'
        : d.hasDamage && d.heightenPerRank.trim() && !isValidSpellFormula(d.heightenPerRank) ? 'customSpellUi.badFormula' : null);
    const spell = useMemo(() => buildCustomSpell(d, d.id ?? 'custom:preview', language), [d, language]);

    const generate = () => {
        if (!spell) return;
        setD(prev => ({
            ...prev,
            description: generateCustomSpellDescription(spell, 'en'),
            descriptionIt: generateCustomSpellDescription(spell, 'it'),
        }));
    };
    const toggleList = (l: CustomSpellList) => set('lists', d.lists.includes(l) ? d.lists.filter(x => x !== l) : [...d.lists, l]);

    return (
        <div className="cpm-editor css-editor">
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" value={d.name} aria-label={t('customPackUi.name')} aria-invalid={!d.name.trim()} autoFocus onChange={e => set('name', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" value={d.nameIt} aria-label={t('customPackUi.nameIt')} onChange={e => set('nameIt', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customSpellUi.action')}</span>
                    <select value={d.action} aria-label={t('customSpellUi.action')} onChange={e => set('action', e.target.value as CustomSpellAction)}>
                        {CUSTOM_SPELL_ACTIONS.map(a => <option key={a} value={a}>{t(`customSpellUi.action.${a.replace(/ /g, '-')}`)}</option>)}
                    </select></label>
                <label className="cpm-field"><span>{t('customSpellUi.level')}</span>
                    <select value={d.level} aria-label={t('customSpellUi.level')} onChange={e => set('level', Number(e.target.value))}>
                        {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i === 0 ? t('customSpellUi.cantrip') : `${t('customSpellUi.rank')} ${i}`}</option>)}
                    </select></label>
                <fieldset className="cpm-field cpm-boosts"><legend>{t('customSpellUi.lists')}</legend>
                    {CUSTOM_SPELL_LISTS.map(l => (
                        <label key={l} className="cpm-inline">
                            <input type="checkbox" checked={d.lists.includes(l)} onChange={() => toggleList(l)} />
                            {t(`customSpellUi.list.${l}`)}
                        </label>
                    ))}
                </fieldset>
                <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                    <input type="text" value={d.traits} aria-label={t('customPackUi.traits')} onChange={e => set('traits', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customSpellUi.range')}</span>
                    <input type="text" value={d.range} placeholder={localizeSpellRange('30 feet', language)} aria-label={t('customSpellUi.range')} onChange={e => set('range', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customSpellUi.target')}</span>
                    <input type="text" value={d.target} aria-label={t('customSpellUi.target')} onChange={e => set('target', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customSpellUi.area')}</span>
                    <input type="text" value={d.area} placeholder={localizeSpellArea('20-foot burst', language)} aria-label={t('customSpellUi.area')} onChange={e => set('area', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customSpellUi.duration')}</span>
                    <input type="text" value={d.duration} placeholder={localizeSpellDuration('1 minute', language)} aria-label={t('customSpellUi.duration')} onChange={e => set('duration', e.target.value)} /></label>
                <label className="cpm-field"><span>{t('customSpellUi.save')}</span>
                    <select value={d.save} aria-label={t('customSpellUi.save')} onChange={e => set('save', e.target.value)}>
                        {SAVES.map(s => <option key={s} value={s}>{s ? t(`customSpellUi.saveOpt.${s.replace(/ /g, '-')}`) : t('customSpellUi.none')}</option>)}
                    </select></label>
                <label className="cpm-field"><span>{t('customSpellUi.source')}</span>
                    <input type="text" value={d.source} aria-label={t('customSpellUi.source')} onChange={e => set('source', e.target.value)} /></label>
            </div>

            <fieldset className="css-damage">
                <legend>
                    <label className="cpm-inline"><input type="checkbox" checked={d.hasDamage} onChange={e => set('hasDamage', e.target.checked)} /> {t('customSpellUi.damage')}</label>
                </legend>
                {d.hasDamage && (
                    <div className="cpm-grid">
                        <label className="cpm-field"><span>{t('customSpellUi.formula')}</span>
                            <input type="text" value={d.formula} placeholder="2d6" aria-label={t('customSpellUi.formula')} aria-invalid={!isValidSpellFormula(d.formula)} onChange={e => set('formula', e.target.value)} /></label>
                        <label className="cpm-field"><span>{t('customSpellUi.damageType')}</span>
                            <select value={d.damageType} aria-label={t('customSpellUi.damageType')} onChange={e => set('damageType', e.target.value)}>
                                {DAMAGE_TYPES.map(x => <option key={x} value={x}>{t(`damage.${x}`)}</option>)}
                            </select></label>
                        <label className="cpm-field"><span>{t('customSpellUi.heightenPerRank')}</span>
                            <input type="text" value={d.heightenPerRank} placeholder="1d6" aria-label={t('customSpellUi.heightenPerRank')} onChange={e => set('heightenPerRank', e.target.value)} /></label>
                        <label className="cpm-field"><span>{t('customSpellUi.heightenInterval')}</span>
                            <CustomNumberInput min={1} max={10} value={d.heightenInterval} aria-label={t('customSpellUi.heightenInterval')} onValue={n => set('heightenInterval', n ?? 0)} /></label>
                    </div>
                )}
            </fieldset>

            <div className="cpm-toolbar">
                <button type="button" onClick={generate} disabled={!spell}>{t('customSpellUi.generate')}</button>
            </div>
            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={5} value={d.description} aria-label={t('customPackUi.description')} onChange={e => set('description', e.target.value)} /></label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={4} value={d.descriptionIt} aria-label={t('customPackUi.descriptionIt')} onChange={e => set('descriptionIt', e.target.value)} /></label>
            <CustomTermWarning traits={csv(d.traits)} />
            <div className="cpm-editor-actions">
                {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                <button type="button" onClick={onCancel}>{t('customPackUi.cancel')}</button>
                <button type="button" className="btn-primary" disabled={!!problem || !spell} onClick={() => { const s = buildCustomSpell(d, d.id ?? makeCustomId(d.name), language); if (s) onSave(s); }}>
                    {t('customPackUi.save')}
                </button>
            </div>
        </div>
    );
};

/** "Spells" tab of the Custom Pack modal: list + editor (the modal supplies the tab strip and export/import footer) */
export const CustomSpellEditor: React.FC<{ onChanged?: () => void; onEditingChange?: (editing: boolean) => void }> = ({ onChanged, onEditingChange }) => {
    const { t, language } = useLanguage();
    const [editing, setEditing] = useState<Draft | null>(null);
    useReportEditing(!!editing, onEditingChange);
    useCustomArchives();
    const list = getCustomSpells();
    const changed = () => onChanged?.();
    const edit = (d: Draft | null) => setEditing(d);

    if (editing) {
        return <SpellForm initial={editing} onCancel={() => edit(null)} onSave={s => { upsertCustomSpell(s); edit(null); changed(); }} />;
    }
    return (
        <>
            <div className="cpm-toolbar">
                <button type="button" className="btn-primary" onClick={() => edit(emptyDraft())}>+ {t('customPackUi.new')}</button>
            </div>
            {list.length === 0 && <p className="cpm-empty">{t('customPackUi.empty')}</p>}
            <ul className="cpm-list">
                {list.map(s => (
                    <li key={s.id} className="cpm-row">
                        <span className="cpm-row-name">
                            <strong>{language === 'it' && s.nameIt ? s.nameIt : s.name}</strong>
                            <small> {s.level === 0 ? t('customSpellUi.cantrip') : `${t('customSpellUi.rank')} ${s.level}`}
                                {s.lists.length > 0 && ` · ${s.lists.map(l => t(`customSpellUi.list.${l}`)).join(', ')}`}</small>
                        </span>
                        <span className="cpm-row-actions">
                            <button type="button" onClick={() => {
                                const name = `${s.name} (${t('customPackUi.copy')})`;
                                upsertCustomSpell({ ...s, name, nameIt: s.nameIt ? `${s.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomId(name) });
                                changed();
                            }}>{t('customPackUi.copy')}</button>
                            <button type="button" onClick={() => edit(draftFromSpell(s, language))}>{t('customPackUi.edit')}</button>
                            <button type="button" className="danger" onClick={() => {
                                if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: language === 'it' && s.nameIt ? s.nameIt : s.name }))) return;
                                removeCustomSpell(s.id);
                                changed();
                            }}>{t('customPackUi.delete')}</button>
                        </span>
                    </li>
                ))}
            </ul>
        </>
    );
};

export default CustomSpellEditor;
