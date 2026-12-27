import { CustomNumberInput } from './CustomDraftInput';
import { DistanceInput } from './DistanceInput';
import { distanceUnit } from '../../utils/formatDistance';
import { customSkillProblem } from '../../utils/customTerms';
import { CustomTermWarning } from './CustomTermWarning';
import { formatMessage } from '../../utils/formatMessage';
import { useCustomArchives, useDraftConflict } from '../../hooks/useCustomArchives';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useReportEditing } from '../../hooks/useReportEditing';
import { getFamiliarAbilities } from '../../data/pets';
import type { Proficiency, Speed } from '../../types/character';
import {
    type CustomAnimalCompanion, type CustomEidolon, type CustomEidolonType, type CustomFamiliar, type CustomOtherCompanion,
    type CustomPetAbilityText, type CustomPetAttack, type CustomPetAttributes, type CustomPetDef, type CustomPetKind,
} from '../../types/customPets';
import {
    CUSTOM_COMPANION_SKILLS, CUSTOM_PET_ATTRIBUTES, CUSTOM_PET_DAMAGE_TYPES, CUSTOM_PET_DICE, CUSTOM_PET_KINDS, CUSTOM_PET_SIZES,
    getCustomPets, makeCustomPetId, removeCustomPet, sanitizeCustomAnimalCompanion, sanitizeCustomEidolon, sanitizeCustomFamiliar,
    sanitizeCustomOtherCompanion, upsertCustomPet,
} from '../../utils/customPets';
import '../../styles/custom-pet-editor.css';

const RANKS: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const SPEEDS = ['land', 'swim', 'climb', 'fly', 'burrow'] as const;
const KIND_LABEL: Record<CustomPetKind, string> = {
    animalCompanions: 'customPetUi.kind.animalCompanions', familiars: 'customPetUi.kind.familiars',
    eidolons: 'customPetUi.kind.eidolons', others: 'customPetUi.kind.others',
};

const csv = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);
const zeroAttrs = (): CustomPetAttributes => ({ str: 0, dex: 0, con: 0, int: -4, wis: 0, cha: 0 });
const emptyAbility = (): CustomPetAbilityText => ({ name: '', description: '', actionType: 'passive' });
const emptyAttack = (): CustomPetAttack => ({ name: '', die: 'd6', damageType: 'bludgeoning', traits: [] });
const emptyType = (index: number): CustomEidolonType => ({
    name: '', attributes: { str: index ? 2 : 4, dex: index ? 4 : 2, con: 0, int: 0, wis: 0, cha: 0 },
    acBonus: index ? 1 : 2, dexCap: index ? 4 : 3,
});

function emptyDef(kind: CustomPetKind): CustomPetDef {
    const base = { id: '', name: '', description: '', traits: [] as string[] };
    switch (kind) {
        case 'animalCompanions':
            return { ...base, hp: 6, size: 'small', canBeLarger: false, attributes: zeroAttrs(), attacks: [emptyAttack()], skill: 'survival', senses: '', speed: { land: 25 } } as CustomAnimalCompanion;
        case 'familiars':
            return { ...base, requiredAbilities: [], specials: [], awarded: [] } as CustomFamiliar;
        case 'eidolons':
            return {
                ...base, tradition: '', speed: { land: 25 }, canBeSmall: false, skills: [], senses: '', attacks: [emptyAttack()],
                types: [emptyType(0)],
            } as CustomEidolon;
        default:
            return {
                ...base, minLevel: 1, hp: 6, size: 'medium', attributes: zeroAttrs(), attacks: [emptyAttack()], senses: '', speed: { land: 25 },
                ranks: { fortitude: 'trained', reflex: 'trained', will: 'trained', perception: 'trained', unarmored: 'trained', unarmed: 'trained' },
            } as CustomOtherCompanion;
    }
}

function build(kind: CustomPetKind, def: CustomPetDef): CustomPetDef | null {
    switch (kind) {
        case 'animalCompanions': return sanitizeCustomAnimalCompanion(def);
        case 'familiars': return sanitizeCustomFamiliar(def);
        case 'eidolons': return sanitizeCustomEidolon(def);
        default: return sanitizeCustomOtherCompanion(def);
    }
}

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

/** Comma separated list kept as text while typing */
const CsvInput: React.FC<{ value: string[]; onChange: (v: string[]) => void; label: string }> = ({ value, onChange, label }) => {
    const [text, setText] = useState(value.join(', '));
    return <input type="text" aria-label={label} value={text} onChange={e => { setText(e.target.value); onChange(csv(e.target.value)); }} />;
};

const NumberField: React.FC<{ label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }> = ({ label, value, onChange, min, max }) => (
    <label className="cpm-field"><span>{label}</span>
        <CustomNumberInput aria-label={label} value={value} min={min} max={max} onValue={n => onChange(n ?? 0)} />
    </label>
);

export const AttributesEditor: React.FC<{ value: CustomPetAttributes; onChange: (v: CustomPetAttributes) => void }> = ({ value, onChange }) => {
    const { t } = useLanguage();
    return (
        <div className="cpe-attrs" role="group" aria-label={t('customPetUi.attributes')}>
            {CUSTOM_PET_ATTRIBUTES.map(a => (
                <label key={a} className="cpm-field"><span>{t(`stats.${a}`)}</span>
                    <CustomNumberInput aria-label={`${t('customPetUi.attributes')} ${t(`stats.${a}`)}`} value={value[a]} min={-5} max={12}
                        onValue={n => onChange({ ...value, [a]: n ?? 0 })} />
                </label>
            ))}
        </div>
    );
};

const SpeedEditor: React.FC<{ value: Speed; onChange: (v: { land: number; swim?: number; climb?: number; fly?: number; burrow?: number }) => void }> = ({ value, onChange }) => {
    const { t, language } = useLanguage();
    return (
        <div className="cpe-attrs" role="group" aria-label={t('customPetUi.speeds')}>
            {SPEEDS.map(s => (
                <label key={s} className="cpm-field"><span>{t(`customPetUi.speed.${s}`)} ({distanceUnit(language)})</span>
                    <DistanceInput ariaLabel={t(`customPetUi.speed.${s}`)} min={0} feet={value[s] ?? 0}
                        onFeetChange={n => onChange({ ...value, [s]: n ?? 0 })} />
                </label>
            ))}
        </div>
    );
};

const AttacksEditor: React.FC<{ value: CustomPetAttack[]; onChange: (v: CustomPetAttack[]) => void }> = ({ value, onChange }) => {
    const { t } = useLanguage();
    const patch = (i: number, p: Partial<CustomPetAttack>) => onChange(value.map((a, j) => (j === i ? { ...a, ...p } : a)));
    return (
        <fieldset className="cpe-block"><legend>{t('customPetUi.attacks')}</legend>
            {value.map((a, i) => (
                <div key={i} className="cpm-grid">
                    <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                        <input type="text" aria-label={`${t('customPetUi.attack')} ${i + 1} ${t('customPackUi.name')}`} value={a.name} onChange={e => patch(i, { name: e.target.value })} />
                    </label>
                    <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                        <input type="text" aria-label={`${t('customPetUi.attack')} ${i + 1} ${t('customPackUi.nameIt')}`} value={a.nameIt ?? ''} onChange={e => patch(i, { nameIt: e.target.value })} />
                    </label>
                    <label className="cpm-field"><span>{t('customPetUi.die')}</span>
                        <select aria-label={`${t('customPetUi.attack')} ${i + 1} ${t('customPetUi.die')}`} value={a.die} onChange={e => patch(i, { die: e.target.value as CustomPetAttack['die'] })}>
                            {CUSTOM_PET_DICE.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </label>
                    <label className="cpm-field"><span>{t('customPetUi.damageType')}</span>
                        <select aria-label={`${t('customPetUi.attack')} ${i + 1} ${t('customPetUi.damageType')}`} value={a.damageType} onChange={e => patch(i, { damageType: e.target.value })}>
                            {[...CUSTOM_PET_DAMAGE_TYPES, ...(CUSTOM_PET_DAMAGE_TYPES.includes(a.damageType as never) ? [] : [a.damageType])].map(d => (
                                <option key={d} value={d}>{t(`damage.${d}`)}</option>
                            ))}
                        </select>
                    </label>
                    <label className="cpm-field"><span>{t('customPackUi.traits')}</span>
                        <CsvInput label={`${t('customPetUi.attack')} ${i + 1} ${t('customPackUi.traits')}`} value={a.traits} onChange={v => patch(i, { traits: v })} />
                        <CustomTermWarning traits={a.traits} />
                    </label>
                    <button type="button" className="cpm-link-btn" onClick={() => onChange(value.filter((_, j) => j !== i))}>{t('customPackUi.delete')}</button>
                </div>
            ))}
            {value.length < 2 && <button type="button" className="cpe-add" onClick={() => onChange([...value, emptyAttack()])}>+ {t('customPetUi.addAttack')}</button>}
        </fieldset>
    );
};

const AbilityEditor: React.FC<{ title: string; value?: CustomPetAbilityText; onChange: (v: CustomPetAbilityText | undefined) => void; onRemove?: () => void }> = ({ title, value, onChange, onRemove }) => {
    const { t } = useLanguage();
    if (!value) return <button type="button" className="cpe-add" onClick={() => onChange(emptyAbility())}>+ {title}</button>;
    const patch = (p: Partial<CustomPetAbilityText>) => onChange({ ...value, ...p });
    return (
        <fieldset className="cpe-block"><legend>{title}</legend>
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" aria-label={`${title} ${t('customPackUi.name')}`} value={value.name} onChange={e => patch({ name: e.target.value })} />
                </label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" aria-label={`${title} ${t('customPackUi.nameIt')}`} value={value.nameIt ?? ''} onChange={e => patch({ nameIt: e.target.value })} />
                </label>
                <label className="cpm-field"><span>{t('customPackUi.actionType')}</span>
                    <select aria-label={`${title} ${t('customPackUi.actionType')}`} value={value.actionType} onChange={e => patch({ actionType: e.target.value as CustomPetAbilityText['actionType'] })}>
                        {(['passive', 'action', 'reaction', 'free'] as const).map(a => <option key={a} value={a}>{t(`customPackUi.action.${a}`)}</option>)}
                    </select>
                </label>
                {value.actionType === 'action' && (
                    <label className="cpm-field"><span>{t('customPackUi.actionCost')}</span>
                        <select aria-label={`${title} ${t('customPackUi.actionCost')}`} value={value.actionCost ?? 1} onChange={e => patch({ actionCost: Number(e.target.value) })}>
                            {[1, 2, 3].map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </label>
                )}
            </div>
            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={2} aria-label={`${title} ${t('customPackUi.description')}`} value={value.description} onChange={e => patch({ description: e.target.value })} />
            </label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={2} aria-label={`${title} ${t('customPackUi.descriptionIt')}`} value={value.descriptionIt ?? ''} onChange={e => patch({ descriptionIt: e.target.value })} />
            </label>
            <button type="button" className="cpm-link-btn" onClick={() => (onRemove ? onRemove() : onChange(undefined))}>{t('customPackUi.delete')}</button>
        </fieldset>
    );
};

const AbilityListEditor: React.FC<{ title: string; value: CustomPetAbilityText[]; onChange: (v: CustomPetAbilityText[]) => void }> = ({ title, value, onChange }) => (
    <div>
        {value.map((a, i) => (
            <AbilityEditor key={i} title={`${title} ${i + 1}`} value={a}
                onChange={v => onChange(value.map((x, j) => (j === i ? (v ?? x) : x)))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
        ))}
        <button type="button" className="cpe-add" onClick={() => onChange([...value, emptyAbility()])}>+ {title}</button>
    </div>
);

// ---------------------------------------------------------------------------
// Editor of one definition
// ---------------------------------------------------------------------------

const PetDefinitionEditor: React.FC<{
    kind: CustomPetKind;
    initial: CustomPetDef;
    onSave: (def: CustomPetDef) => void;
    onCancel: () => void;
}> = ({ kind, initial, onSave, onCancel }) => {
    const { t } = useLanguage();
    const [d, setD] = useState<CustomPetDef>(initial);
    const set = (patch: Partial<CustomPetDef>) => setD(prev => ({ ...prev, ...patch }) as CustomPetDef);
    const nameProblem = d.name.trim() ? null : 'customPackUi.nameRequired';
    const typeProblem = kind === 'eidolons' && !(d as CustomEidolon).types.some(ty => ty.name.trim()) ? 'customPetUi.typeRequired' : null;
    const attackProblem = 'attacks' in d && d.attacks.some(a => !a.name.trim() &&
        (a.nameIt?.trim() || a.traits.length || a.die !== emptyAttack().die || a.damageType !== emptyAttack().damageType));
    const abilities = 'specials' in d ? [...d.specials, ...d.awarded] : 'types' in d ? [d.initial, d.symbiosis, d.transcendence]
        : 'support' in d || 'advanced' in d ? [d.special, d.support, d.advanced] : [d.special];
    const missingName = abilities.some(a => a && !a.name.trim() &&
        (a.nameIt?.trim() || a.description.trim() || a.descriptionIt?.trim() || a.actionType !== 'passive'));
    const incompleteType = 'types' in d && d.types.some((ty, i) => {
        const defaults = emptyType(i);
        return !ty.name.trim() && (ty.nameIt?.trim() || ty.acBonus !== defaults.acBonus || ty.dexCap !== defaults.dexCap
            || CUSTOM_PET_ATTRIBUTES.some(key => ty.attributes[key] !== defaults.attributes[key]));
    });
    const conflict = useDraftConflict(initial.id, getCustomPets()[kind]);
    const skillProblem = 'skills' in d ? customSkillProblem(d.skills) ?? (d.skills.length > 2 ? 'customPetUi.tooManySkills' : null) : null;
    const problem = conflict ?? nameProblem ?? typeProblem ?? skillProblem ?? (attackProblem ? 'customPetUi.attackNameRequired'
        : missingName || incompleteType ? 'customPetUi.partNameRequired' : null);

    const save = () => {
        if (problem) return;
        const id = d.id || makeCustomPetId(d.name);
        const def = build(kind, { ...d, id, name: d.name.trim() } as CustomPetDef);
        if (def) onSave(def);
    };

    const ac = d as CustomAnimalCompanion;
    const fam = d as CustomFamiliar;
    const eid = d as CustomEidolon;
    const oth = d as CustomOtherCompanion;
    const setType = (i: number, p: Partial<CustomEidolonType>) => set({ types: eid.types.map((ty, j) => (j === i ? { ...ty, ...p } : ty)) } as Partial<CustomEidolon>);

    return (
        <div className="cpm-editor">
            <div className="cpe-editor">
            <div className="cpm-grid">
                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                    <input type="text" aria-label={t('customPackUi.name')} aria-invalid={!!nameProblem} value={d.name} autoFocus onChange={e => set({ name: e.target.value })} />
                </label>
                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                    <input type="text" aria-label={t('customPackUi.nameIt')} value={d.nameIt ?? ''} onChange={e => set({ nameIt: e.target.value })} />
                </label>
                <label className="cpm-field cpm-wide"><span>{t('customPackUi.traits')}</span>
                    <CsvInput label={t('customPackUi.traits')} value={d.traits} onChange={v => set({ traits: v })} />
                    <CustomTermWarning traits={d.traits} />
                </label>
                {kind === 'others' && <NumberField label={t('customPetUi.minLevel')} value={oth.minLevel} min={1} max={20} onChange={v => set({ minLevel: v } as Partial<CustomOtherCompanion>)} />}
                {(kind === 'animalCompanions' || kind === 'others') && (
                    <>
                        <NumberField label={t('customPetUi.hp')} value={(d as CustomAnimalCompanion).hp} min={0} onChange={v => set({ hp: v } as Partial<CustomAnimalCompanion>)} />
                        <label className="cpm-field"><span>{t('customPetUi.size')}</span>
                            <select aria-label={t('customPetUi.size')} value={(d as CustomAnimalCompanion).size} onChange={e => set({ size: e.target.value } as Partial<CustomAnimalCompanion>)}>
                                {CUSTOM_PET_SIZES.map(s => <option key={s} value={s}>{t(`customPetUi.size.${s}`)}</option>)}
                            </select>
                        </label>
                    </>
                )}
                {kind === 'animalCompanions' && (
                    <>
                        <label className="cpm-field cpm-inline"><input type="checkbox" checked={ac.canBeLarger} onChange={e => set({ canBeLarger: e.target.checked } as Partial<CustomAnimalCompanion>)} />
                            {t('customPetUi.canBeLarger')}
                        </label>
                        <label className="cpm-field"><span>{t('customPetUi.skill')}</span>
                            <select aria-label={t('customPetUi.skill')} value={ac.skill} onChange={e => set({ skill: e.target.value } as Partial<CustomAnimalCompanion>)}>
                                {CUSTOM_COMPANION_SKILLS.map(s => <option key={s} value={s}>{t(`customPetUi.skill.${s}`)}</option>)}
                            </select>
                        </label>
                    </>
                )}
                {kind === 'eidolons' && (
                    <>
                        <label className="cpm-field"><span>{t('customPetUi.tradition')}</span>
                            <select aria-label={t('customPetUi.tradition')} value={eid.tradition} onChange={e => set({ tradition: e.target.value } as Partial<CustomEidolon>)}>
                                <option value="">{t('customPetUi.traditionAny')}</option>
                                {(['arcane', 'divine', 'occult', 'primal'] as const).map(tr => <option key={tr} value={tr}>{t(`customPetUi.tradition.${tr}`)}</option>)}
                            </select>
                        </label>
                        <label className="cpm-field cpm-inline"><input type="checkbox" checked={eid.canBeSmall} onChange={e => set({ canBeSmall: e.target.checked } as Partial<CustomEidolon>)} />
                            {t('customPetUi.canBeSmall')}
                        </label>
                        <label className="cpm-field cpm-wide"><span>{t('customPetUi.eidolonSkills')}</span>
                            <CsvInput label={t('customPetUi.eidolonSkills')} value={eid.skills} onChange={v => set({ skills: v } as Partial<CustomEidolon>)} />
                        </label>
                    </>
                )}
                {kind !== 'familiars' && (
                    <label className="cpm-field cpm-wide"><span>{t('customPetUi.senses')}</span>
                        <input type="text" aria-label={t('customPetUi.senses')} value={(d as CustomAnimalCompanion).senses} onChange={e => set({ senses: e.target.value } as Partial<CustomAnimalCompanion>)} />
                        <CustomTermWarning senses={csv((d as CustomAnimalCompanion).senses)} />
                    </label>
                )}
                <label className="cpm-field cpm-wide"><span>{t('customPetUi.source')}</span>
                    <input type="text" aria-label={t('customPetUi.source')} value={d.source ?? ''} onChange={e => set({ source: e.target.value })} />
                </label>
            </div>
            <label className="cpm-field"><span>{t('customPackUi.description')}</span>
                <textarea rows={3} aria-label={t('customPackUi.description')} value={d.description} onChange={e => set({ description: e.target.value })} />
            </label>
            <label className="cpm-field"><span>{t('customPackUi.descriptionIt')}</span>
                <textarea rows={3} aria-label={t('customPackUi.descriptionIt')} value={d.descriptionIt ?? ''} onChange={e => set({ descriptionIt: e.target.value })} />
            </label>

            {(kind === 'animalCompanions' || kind === 'others') && (
                <fieldset className="cpe-block"><legend>{kind === 'others' ? t('customPetUi.modifiers') : t('customPetUi.attributes')}</legend>
                    <AttributesEditor value={(d as CustomAnimalCompanion).attributes} onChange={v => set({ attributes: v } as Partial<CustomAnimalCompanion>)} />
                </fieldset>
            )}
            {kind === 'others' && (
                <fieldset className="cpe-block"><legend>{t('customPetUi.ranks')}</legend>
                    <div className="cpe-attrs">
                        {(['fortitude', 'reflex', 'will', 'perception', 'unarmored', 'unarmed'] as const).map(r => (
                            <label key={r} className="cpm-field"><span>{t(`customPetUi.rank.${r}`)}</span>
                                <select aria-label={t(`customPetUi.rank.${r}`)} value={oth.ranks[r]}
                                    onChange={e => set({ ranks: { ...oth.ranks, [r]: e.target.value as Proficiency } } as Partial<CustomOtherCompanion>)}>
                                    {RANKS.map(p => <option key={p} value={p}>{t(`customPetUi.rankName.${p}`)}</option>)}
                                </select>
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}
            {kind !== 'familiars' && (
                <fieldset className="cpe-block"><legend>{t('customPetUi.speeds')}</legend>
                    <SpeedEditor value={(d as CustomAnimalCompanion).speed} onChange={v => set({ speed: v } as Partial<CustomAnimalCompanion>)} />
                </fieldset>
            )}
            {kind !== 'familiars' && <AttacksEditor value={(d as CustomAnimalCompanion).attacks} onChange={v => set({ attacks: v } as Partial<CustomAnimalCompanion>)} />}

            {(kind === 'animalCompanions' || kind === 'others') && (
                <AbilityEditor title={t('customPetUi.special')} value={(d as CustomAnimalCompanion).special} onChange={v => set({ special: v } as Partial<CustomAnimalCompanion>)} />
            )}
            {kind === 'animalCompanions' && (
                <>
                    <AbilityEditor title={t('customPetUi.support')} value={ac.support} onChange={v => set({ support: v } as Partial<CustomAnimalCompanion>)} />
                    <AbilityEditor title={t('customPetUi.advanced')} value={ac.advanced} onChange={v => set({ advanced: v } as Partial<CustomAnimalCompanion>)} />
                </>
            )}

            {kind === 'familiars' && (
                <>
                    <fieldset className="cpe-block"><legend>{t('customPetUi.requiredAbilities')}</legend>
                        <div className="cpe-checks">
                            {getFamiliarAbilities().map(a => (
                                <label key={a.id} className="cpm-inline">
                                    <input type="checkbox" checked={fam.requiredAbilities.includes(a.id)}
                                        onChange={e => set({ requiredAbilities: e.target.checked ? [...fam.requiredAbilities, a.id] : fam.requiredAbilities.filter(x => x !== a.id) } as Partial<CustomFamiliar>)} />
                                    {a.nameIt ?? a.name}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <AbilityListEditor title={t('customPetUi.familiarSpecial')} value={fam.specials} onChange={v => set({ specials: v } as Partial<CustomFamiliar>)} />
                    <AbilityListEditor title={t('customPetUi.awardedAbility')} value={fam.awarded} onChange={v => set({ awarded: v } as Partial<CustomFamiliar>)} />
                </>
            )}

            {kind === 'eidolons' && (
                <>
                    <AbilityEditor title={t('customPetUi.eidolon.initial')} value={eid.initial} onChange={v => set({ initial: v } as Partial<CustomEidolon>)} />
                    <AbilityEditor title={t('customPetUi.eidolon.symbiosis')} value={eid.symbiosis} onChange={v => set({ symbiosis: v } as Partial<CustomEidolon>)} />
                    <AbilityEditor title={t('customPetUi.eidolon.transcendence')} value={eid.transcendence} onChange={v => set({ transcendence: v } as Partial<CustomEidolon>)} />
                    {eid.types.map((ty, i) => (
                        <fieldset key={i} className="cpe-block"><legend>{t('customPetUi.eidolonType')} {i + 1}{i === 0 ? ` (${t('stats.str')})` : ` (${t('stats.dex')})`}</legend>
                            <div className="cpm-grid">
                                <label className="cpm-field"><span>{t('customPackUi.name')}</span>
                                    <input type="text" aria-label={`${t('customPetUi.eidolonType')} ${i + 1} ${t('customPackUi.name')}`} value={ty.name} onChange={e => setType(i, { name: e.target.value })} />
                                </label>
                                <label className="cpm-field"><span>{t('customPackUi.nameIt')}</span>
                                    <input type="text" aria-label={`${t('customPetUi.eidolonType')} ${i + 1} ${t('customPackUi.nameIt')}`} value={ty.nameIt ?? ''} onChange={e => setType(i, { nameIt: e.target.value })} />
                                </label>
                                <NumberField label={t('customPetUi.acBonus')} value={ty.acBonus} min={0} max={10} onChange={v => setType(i, { acBonus: v })} />
                                <NumberField label={t('customPetUi.dexCap')} value={ty.dexCap} min={0} max={10} onChange={v => setType(i, { dexCap: v })} />
                            </div>
                            <AttributesEditor value={ty.attributes} onChange={v => setType(i, { attributes: v })} />
                            {i === 1 && <button type="button" className="cpm-link-btn" onClick={() => set({ types: eid.types.slice(0, 1) } as Partial<CustomEidolon>)}>{t('customPackUi.delete')}</button>}
                        </fieldset>
                    ))}
                    {eid.types.length < 2 && (
                        <button type="button" className="cpe-add"
                            onClick={() => set({ types: [...eid.types, emptyType(1)] } as Partial<CustomEidolon>)}>
                            + {t('customPetUi.addEidolonType')}
                        </button>
                    )}
                </>
            )}

            </div>
            <div className="cpm-editor-actions">
                {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                <button type="button" onClick={onCancel}>{t('customPackUi.cancel')}</button>
                <button type="button" className="btn-primary" disabled={!!problem} onClick={save}>{t('customPackUi.save')}</button>
            </div>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Tab content: the four kinds, list and editor
// ---------------------------------------------------------------------------

export const CustomPetEditor: React.FC<{ onChanged?: () => void; onEditingChange?: (editing: boolean) => void }> = ({ onChanged, onEditingChange }) => {
    const { t, language } = useLanguage();
    const [kind, setKind] = useState<CustomPetKind>('animalCompanions');
    const [editing, setEditing] = useState<CustomPetDef | null>(null);
    useReportEditing(!!editing, onEditingChange);
    useCustomArchives();
    const library = getCustomPets();
    const list = library[kind] as CustomPetDef[];
    const changed = () => onChanged?.();
    const display = (def: CustomPetDef) => (language === 'it' && def.nameIt ? def.nameIt : def.name);

    if (editing) {
        return (
            <PetDefinitionEditor
                key={editing.id || 'new'} kind={kind} initial={editing}
                onCancel={() => setEditing(null)}
                onSave={def => { upsertCustomPet(kind, def); setEditing(null); changed(); }}
            />
        );
    }

    const copy = (def: CustomPetDef) => {
        const name = `${def.name} (${t('customPackUi.copy')})`;
        upsertCustomPet(kind, { ...def, name, nameIt: def.nameIt ? `${def.nameIt} (${t('customPackUi.copy')})` : undefined, id: makeCustomPetId(name) } as CustomPetDef);
        changed();
    };
    const remove = (def: CustomPetDef) => {
        if (!window.confirm(formatMessage(t('customPackUi.deleteConfirm'), { name: display(def) }))) return;
        removeCustomPet(kind, def.id);
        changed();
    };

    return (
        <div className="cpe-root">
            <div className="cpm-tabs cpe-kinds" role="tablist" aria-label={t('customPetUi.tab')}>
                {CUSTOM_PET_KINDS.map(k => (
                    <button key={k} role="tab" aria-selected={kind === k} className={kind === k ? 'active' : ''} onClick={() => setKind(k)}>
                        {t(KIND_LABEL[k])} ({(library[k] as CustomPetDef[]).length})
                    </button>
                ))}
            </div>
            <div className="cpm-toolbar">
                <button type="button" className="btn-primary" onClick={() => setEditing(emptyDef(kind))}>+ {t('customPackUi.new')}</button>
            </div>
            <p className="cpe-hint">{t(`customPetUi.hint.${kind}`)}</p>
            {list.length === 0 && <p className="cpm-empty">{t('customPackUi.empty')}</p>}
            <ul className="cpm-list">
                {list.map(def => (
                    <li key={def.id} className="cpm-row">
                        <span className="cpm-row-name">
                            <strong>{display(def)}</strong>
                            {'minLevel' in def && <small> {t('customPackUi.level')} {def.minLevel}+</small>}
                        </span>
                        <span className="cpm-row-actions">
                            <button type="button" onClick={() => copy(def)}>{t('customPackUi.copy')}</button>
                            <button type="button" onClick={() => setEditing(def)}>{t('customPackUi.edit')}</button>
                            <button type="button" className="danger" onClick={() => remove(def)}>{t('customPackUi.delete')}</button>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default CustomPetEditor;
