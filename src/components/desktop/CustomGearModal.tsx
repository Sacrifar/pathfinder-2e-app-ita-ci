import { CustomNumberInput } from './CustomDraftInput';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useMemo, useState } from 'react';
import { useBackToClose } from '../../hooks/useBackToClose';
import { editorFocus } from './editorSelection';
import { useLanguage } from '../../hooks/useLanguage';
import { getCurrencyUnits } from '../../utils/currency';
import { Icon } from '../common/Icon';
import {
    CUSTOM_ARMOR_CATEGORIES, CUSTOM_WEAPON_CATEGORIES, CUSTOM_WEAPON_DICE,
    type CustomArmor, type CustomGearDef, type CustomGearKind, type CustomShield, type CustomWeapon,
} from '../../types/customGear';
import type { CustomEffect } from '../../types/customPack';
import { formatBulk } from '../../utils/bulk';
import { weaponGroupLabel } from '../../utils/characterChoices';
import { parseBulkInput, parseTraitsInput } from '../../utils/customItems';
import {
    getCustomGear, makeCustomGearId, MAX_ARMOR_STRENGTH_MODIFIER, sanitizeCustomArmor, sanitizeCustomShield, sanitizeCustomWeapon, upsertCustomGear,
} from '../../utils/customGear';
import { CustomEffectEditor, describeCustomEffect, validateCustomEffects } from './CustomEffectEditor';
import { DistanceInput } from './DistanceInput';
import { CustomTermWarning } from './CustomTermWarning';
import { WEAPON_BASE_DAMAGE_SLUGS } from '../../data/damageTypes';
import '../../styles/custom-pack-modal.css';

const DAMAGE_TYPES = WEAPON_BASE_DAMAGE_SLUGS;
const WEAPON_GROUPS = ['axe', 'bow', 'brawling', 'club', 'crossbow', 'dart', 'flail', 'hammer', 'knife', 'pick', 'polearm', 'shield', 'sling', 'spear', 'sword', 'firearm', 'other'];

interface Draft {
    id?: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    activation: string;
    traits: string;
    effects: CustomEffect[];
    level: number;
    priceGp: number;
    bulk: string;
    // weapon
    wCategory: CustomWeapon['category'];
    group: string;
    diceNumber: number;
    die: CustomWeapon['die'];
    damageType: string;
    hands: 1 | 2;
    ranged: boolean;
    range: number;
    reload: string;
    // armor
    aCategory: CustomArmor['category'];
    acBonus: number;
    dexCap: number;
    noDexCap: boolean;
    checkPenalty: number;
    speedPenalty: number;
    strength: number | null;
    // shield
    hardness: number;
    hp: number;
}

const emptyDraft = (kind: CustomGearKind): Draft => ({
    name: '', nameIt: '', description: '', descriptionIt: '', activation: '', traits: '', effects: [],
    level: 0, priceGp: 0, bulk: '1',
    wCategory: 'simple', group: 'sword', diceNumber: 1, die: 8, damageType: 'slashing', hands: 1, ranged: false, range: 30, reload: '',
    aCategory: 'light', acBonus: kind === 'armors' ? 1 : 2, dexCap: 3, noDexCap: false, checkPenalty: 0, speedPenalty: 0, strength: null,
    hardness: 3, hp: 12,
});

function draftFromDef(kind: CustomGearKind, def: CustomGearDef): Draft {
    const d: Draft = {
        ...emptyDraft(kind), id: def.id, name: def.name, nameIt: def.nameIt ?? '', description: def.description, descriptionIt: def.descriptionIt ?? '',
        activation: def.activation ?? '', traits: def.traits.join(', '), effects: def.effects, level: def.level, priceGp: def.priceGp, bulk: formatBulk(def.bulk, '-'),
    };
    if (kind === 'weapons') {
        const w = def as CustomWeapon;
        return { ...d, wCategory: w.category, group: w.group || 'other', diceNumber: w.diceNumber, die: w.die, damageType: w.damageType, hands: w.hands === 2 ? 2 : 1, ranged: w.range !== null, range: w.range ?? 30, reload: w.reload };
    }
    if (kind === 'armors') {
        const a = def as CustomArmor;
        return { ...d, aCategory: a.category, acBonus: a.acBonus, dexCap: a.dexCap >= 99 ? 3 : a.dexCap, noDexCap: a.dexCap >= 99, checkPenalty: a.checkPenalty, speedPenalty: a.speedPenalty, strength: a.strength };
    }
    const s = def as CustomShield;
    return { ...d, acBonus: s.acBonus, hardness: s.hardness, hp: s.hp, speedPenalty: s.speedPenalty };
}

/** Stored definition from a draft, validated by the store's sanitizer; null when invalid. */
function buildCustomGearDef(kind: CustomGearKind, d: Draft, id: string): CustomGearDef | null {
    const base = {
        id, name: d.name.trim(), nameIt: d.nameIt.trim() || undefined, description: d.description,
        descriptionIt: d.descriptionIt.trim() ? d.descriptionIt : undefined, activation: d.activation, traits: parseTraitsInput(d.traits),
        effects: d.effects, level: d.level, priceGp: d.priceGp, bulk: parseBulkInput(d.bulk) ?? 0,
    };
    if (kind === 'weapons') {
        return sanitizeCustomWeapon({
            ...base, category: d.wCategory, group: d.group, diceNumber: d.diceNumber, die: d.die, damageType: d.damageType,
            hands: d.hands, range: d.ranged ? d.range : null, reload: d.reload,
        });
    }
    if (kind === 'armors') {
        return sanitizeCustomArmor({
            ...base, category: d.aCategory, acBonus: d.acBonus, dexCap: d.noDexCap ? 99 : d.dexCap,
            checkPenalty: d.checkPenalty, speedPenalty: d.speedPenalty, strength: d.strength,
        });
    }
    return sanitizeCustomShield({ ...base, acBonus: d.acBonus, hardness: d.hardness, hp: d.hp, speedPenalty: d.speedPenalty });
}

const KIND_TITLE: Record<CustomGearKind, string> = {
    weapons: 'customItemUi.kind.weapon', armors: 'customItemUi.kind.armor', shields: 'customItemUi.kind.shield',
};

interface CustomGearModalProps {
    kind: CustomGearKind;
    /** Existing definition when editing */
    initial?: CustomGearDef;
    onSaved: (def: CustomGearDef, kind: CustomGearKind) => void;
    onClose: () => void;
}

export const CustomGearModal: React.FC<CustomGearModalProps> = ({ kind, initial, onSaved, onClose }) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const [d, setD] = useState<Draft>(() => (initial ? draftFromDef(kind, initial) : emptyDraft(kind)));
    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD(prev => ({ ...prev, [key]: value }));
    const bulkOk = parseBulkInput(d.bulk) !== undefined;
    useCustomArchives();
    const conflict = useDraftConflict(initial?.id, getCustomGear()[kind]);
    const problem = conflict || (!d.name.trim() ? 'customItemUi.nameRequired' : !bulkOk ? 'customItem.bulkInvalid'
        : validateCustomEffects(d.effects));
    const preview = useMemo(() => buildCustomGearDef(kind, d, d.id ?? 'custom:preview'), [kind, d]);

    const save = () => {
        if (problem) return;
        const def = buildCustomGearDef(kind, d, d.id ?? makeCustomGearId(d.name));
        if (!def) return;
        upsertCustomGear(kind, def);
        onSaved(def, kind);
    };

    const num = (key: keyof Draft, label: string, props: { min?: number; max?: number } = {}) => (
        <label className="cpm-field"><span>{label}</span>
            <CustomNumberInput value={(d[key] as number | null) ?? ''} aria-label={label} {...props} onValue={n => set(key, (n ?? (key === 'strength' ? null : 0)) as never)} />
        </label>
    );
    // Distanza (salvata in piedi; in italiano si digita e si legge in metri)
    const dist = (key: keyof Draft, label: string, props: { min?: number; max?: number } = {}) => (
        <label className="cpm-field"><span>{label}</span>
            <DistanceInput feet={d[key] as number} ariaLabel={label} {...props} onFeetChange={f => set(key, (f ?? Math.max(0, props.min ?? 0)) as never)} />
        </label>
    );

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal custom-pack-modal cpm-editing" role="dialog" aria-label={t(KIND_TITLE[kind])} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t(initial ? 'customItemUi.editTitle' : 'customItemUi.createTitle')}: {t(KIND_TITLE[kind])}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>
                <div className="modal-content" {...editorFocus}>
                    <div className="cpm-editor">
                        <div className="cpm-grid">
                            <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                                <input type="text" value={d.name} aria-label={t('customPackUi.name')} aria-invalid={!d.name.trim()} autoFocus onChange={e => set('name', e.target.value)} />
                            </label>
                            <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                                <input type="text" value={d.nameIt} aria-label={t('customPackUi.nameIt')} onChange={e => set('nameIt', e.target.value)} />
                            </label>
                            {num('level', t('customPackUi.level'), { min: 0, max: 30 })}
                            <label className="cpm-field"><span>{t('browse.price')} ({getCurrencyUnits(t).gp})</span>
                                <CustomNumberInput min={0} step="any" value={d.priceGp} aria-label={t('browse.price')} onValue={n => set('priceGp', n ?? 0)} />
                            </label>
                            <label className="cpm-field"><span>{t('browse.bulk')}</span>
                                <input type="text" value={d.bulk} aria-label={t('browse.bulk')} aria-invalid={!bulkOk} onChange={e => set('bulk', e.target.value)} />
                            </label>

                            {kind === 'weapons' && (
                                <>
                                    <label className="cpm-field"><span>{t('customItemUi.weaponCategory')}</span>
                                        <select value={d.wCategory} aria-label={t('customItemUi.weaponCategory')} onChange={e => set('wCategory', e.target.value as Draft['wCategory'])}>
                                            {CUSTOM_WEAPON_CATEGORIES.map(c => <option key={c} value={c}>{t(`customItemUi.weaponCat.${c}`)}</option>)}
                                        </select>
                                    </label>
                                    <label className="cpm-field"><span>{t('ui.group')}</span>
                                        <select value={d.group} aria-label={t('ui.group')} onChange={e => set('group', e.target.value)}>
                                            {[...WEAPON_GROUPS, ...(WEAPON_GROUPS.includes(d.group) ? [] : [d.group])].map(g => <option key={g} value={g}>{g === 'other' ? t('customItemUi.groupOther') : weaponGroupLabel(g, language === 'it' ? 'it' : 'en')}</option>)}
                                        </select>
                                    </label>
                                    {num('diceNumber', t('customItemUi.diceNumber'), { min: 0, max: 10 })}
                                    <label className="cpm-field"><span>{t('customItemUi.die')}</span>
                                        <select value={d.die} aria-label={t('customItemUi.die')} onChange={e => set('die', Number(e.target.value) as Draft['die'])}>
                                            {CUSTOM_WEAPON_DICE.map(n => <option key={n} value={n}>d{n}</option>)}
                                        </select>
                                    </label>
                                    <label className="cpm-field"><span>{t('customItem.damageType')}</span>
                                        <select value={d.damageType} aria-label={t('customItem.damageType')} onChange={e => set('damageType', e.target.value)}>
                                            {[...DAMAGE_TYPES, ...(DAMAGE_TYPES.includes(d.damageType) ? [] : [d.damageType])].map(g => <option key={g} value={g}>{t(`damage.${g}`) === `damage.${g}` ? g : t(`damage.${g}`)}</option>)}
                                        </select>
                                    </label>
                                    <label className="cpm-field"><span>{t('customItemUi.hands')}</span>
                                        <select value={d.hands} aria-label={t('customItemUi.hands')} onChange={e => set('hands', Number(e.target.value) as 1 | 2)}>
                                            <option value={1}>1</option>
                                            <option value={2}>2</option>
                                        </select>
                                    </label>
                                    <label className="cpm-field"><span>{t('customItemUi.rangeType')}</span>
                                        <select value={d.ranged ? 'ranged' : 'melee'} aria-label={t('customItemUi.rangeType')} onChange={e => set('ranged', e.target.value === 'ranged')}>
                                            <option value="melee">{t('customItemUi.melee')}</option>
                                            <option value="ranged">{t('customItemUi.ranged')}</option>
                                        </select>
                                    </label>
                                    {d.ranged && dist('range', t('customItem.range'), { min: 5, max: 1000 })}
                                    {d.ranged && (
                                        <label className="cpm-field"><span>{t('customItemUi.reload')}</span>
                                            <input type="text" value={d.reload} aria-label={t('customItemUi.reload')} onChange={e => set('reload', e.target.value)} />
                                        </label>
                                    )}
                                </>
                            )}

                            {kind === 'armors' && (
                                <>
                                    <label className="cpm-field"><span>{t('customItemUi.armorCategory')}</span>
                                        <select value={d.aCategory} aria-label={t('customItemUi.armorCategory')} onChange={e => set('aCategory', e.target.value as Draft['aCategory'])}>
                                            {CUSTOM_ARMOR_CATEGORIES.map(c => <option key={c} value={c}>{t(`equipment.category.${c}`)}</option>)}
                                        </select>
                                    </label>
                                    {num('acBonus', t('browse.acBonus'), { min: 0, max: 20 })}
                                    <label className="cpm-field"><span>{t('ui.dexCap')}</span>
                                        <CustomNumberInput value={d.dexCap} disabled={d.noDexCap} aria-label={t('ui.dexCap')} min={0} max={10} onValue={n => set('dexCap', n ?? 0)} />
                                    </label>
                                    <label className="cpm-field cpm-inline"><input type="checkbox" checked={d.noDexCap} onChange={e => set('noDexCap', e.target.checked)} /> {t('customItemUi.noDexCap')}</label>
                                    {num('checkPenalty', t('ui.checkPenalty'), { min: -10, max: 0 })}
                                    {dist('speedPenalty', t('ui.speedPenalty'), { min: -30, max: 0 })}
                                    {num('strength', t('customItemUi.strengthModifier'), { min: 0, max: MAX_ARMOR_STRENGTH_MODIFIER })}
                                </>
                            )}

                            {kind === 'shields' && (
                                <>
                                    {num('acBonus', t('browse.acBonus'), { min: 0, max: 10 })}
                                    {num('hardness', t('browse.hardness'), { min: 0 })}
                                    {num('hp', t('common.hp'), { min: 0 })}
                                    {dist('speedPenalty', t('ui.speedPenalty'), { min: -30, max: 0 })}
                                </>
                            )}

                            <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                                <input type="text" value={d.traits} aria-label={t('customPackUi.traits')} onChange={e => set('traits', e.target.value)} />
                                <CustomTermWarning traits={parseTraitsInput(d.traits)} />
                            </label>
                        </div>
                        <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                            <textarea rows={4} value={d.description} aria-label={t('customPackUi.description')} onChange={e => set('description', e.target.value)} />
                        </label>
                        <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                            <textarea rows={3} value={d.descriptionIt} aria-label={t('customPackUi.descriptionIt')} onChange={e => set('descriptionIt', e.target.value)} />
                        </label>
                        <label className="cpm-field"><span>{t('customItemUi.activation')}</span>
                            <textarea rows={2} value={d.activation} aria-label={t('customItemUi.activation')} onChange={e => set('activation', e.target.value)} />
                        </label>
                        <p className="cpm-empty">{t('customItemUi.effectsHint')}</p>
                        <CustomEffectEditor effects={d.effects} onChange={v => set('effects', v)} />
                        {preview && preview.effects.length > 0 && (
                            <div className="cpm-preview" aria-label={t('customPackUi.preview')}>
                                <h4>{t('customPackUi.preview')}</h4>
                                <ul>{preview.effects.map((e, i) => <li key={i}>{describeCustomEffect(e, t, language)}</li>)}</ul>
                            </div>
                        )}
                        <div className="cpm-editor-actions">
                            {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                            <button type="button" onClick={onClose}>{t('customPackUi.cancel')}</button>
                            <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomGearModal;
