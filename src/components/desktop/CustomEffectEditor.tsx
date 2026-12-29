import { useFormerNames } from '../../hooks/useFormerNames';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { matchesText } from '../../utils/searchText';
import React, { useMemo, useState } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { getContentNameIt, getSpellById, getSpells } from '../../data';
import { useSpellSearchTranslations } from '../../hooks/useSpellSearchTranslations';
import { CustomTermWarning } from './CustomTermWarning';
import { customTraitLabel } from '../../utils/customTerms';
import { inactiveCustomCondition, showsCustomCondition, supportsCustomCondition } from '../../utils/customEffectCondition';
import { distanceUnit, formatDistance, parseMetersInput } from '../../utils/formatDistance';
import { abilityShortLabel } from '../../utils/customPackLabels';
import { SPELL_TRADITION_OPTIONS, isSpellProficiencyCategory, spellTraditionOf, withSpellTradition } from '../../utils/customEffectTradition';
import { CustomDraftInput, CustomNumberInput } from './CustomDraftInput';
import { DistanceInput } from './DistanceInput';
import type { AbilityName, CreatureSize, Proficiency } from '../../types/character';
import { DAMAGE_TYPE_SLUGS } from '../../data/damageTypes';
import type {
    CustomBonusEffect, CustomBonusTarget, CustomBonusType, CustomEffect, CustomEffectKind,
} from '../../types/customPack';
import '../../styles/custom-pack-modal.css';

export const CUSTOM_SKILLS = [
    'acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine',
    'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery',
];
export const CUSTOM_ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const BONUS_TARGETS: CustomBonusTarget[] = ['skill', 'ability', 'save', 'perception', 'ac', 'initiative', 'speed', 'max-hp', 'attack', 'damage', 'spell-attack', 'spell-dc'];
const BONUS_TYPES: CustomBonusType[] = ['status', 'circumstance', 'item', 'untyped'];
const RANKS: Proficiency[] = ['trained', 'expert', 'master', 'legendary'];
const SIZES: CreatureSize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'] as CreatureSize[];
/** Resistances and weaknesses: «physical», «all» and precision are legitimate entries there. */
const DAMAGE_TYPES = [...DAMAGE_TYPE_SLUGS, 'physical', 'all'];
/**
 * Extra damage dice: a damage type, or precision (it adds to the type of the Strike but stays distinct for the creatures immune to it,
 * Player Core p. 409). No «physical» or «all», which are categories.
 */
const EXTRA_EFFECT_DAMAGE_TYPES = [...DAMAGE_TYPE_SLUGS];
/** A select whose saved value is no longer offered keeps showing it: without its option the browser would show the first one. */
const withSaved = (options: readonly string[], saved: string): readonly string[] => (options.includes(saved) ? options : [...options, saved]);
const TRADITIONS = ['arcane', 'divine', 'occult', 'primal'] as const;
const WEAPON_CATEGORIES = ['simple', 'martial', 'advanced', 'unarmed'];
const ARMOR_CATEGORIES = ['unarmored', 'light', 'medium', 'heavy'];
const SENSE_ACUITIES = ['precise', 'imprecise', 'vague'] as const;

type Tr = (key: string) => string;

interface FieldsProps {
    effect: CustomEffect;
    /** Replaces the effect with `next` */
    onChange: (next: CustomEffect) => void;
    t: Tr;
}

/**
 * One entry per CustomEffect kind. Adding a new kind = add its union member in types/customPack.ts and ONE entry here
 * (label key, factory, fields, validation).
 */
export interface EffectKindDef {
    kind: CustomEffectKind;
    labelKey: string;
    create: () => CustomEffect;
    Fields: React.FC<FieldsProps>;
    /** i18n key of the problem, or null when the effect is valid */
    validate: (e: CustomEffect) => string | null;
}

const valueOk = (v: unknown) => (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.trim().length > 0);
const REQUIRED = 'customPackUi.valueRequired';

// ---------------------------------------------------------------------------
// Small controls
// ---------------------------------------------------------------------------

/** Localised label of a raw option value (skill, rank, size, damage type…); falls back to the raw value */
const optLabel = (t: Tr, v: string): string => {
    for (const key of [`customPackUi.opt.${v}`, `damage.${v}`]) {
        const label = t(key);
        if (label && label !== key) return label;
    }
    return v;
};

const Select: React.FC<{ label: string; value: string; options: readonly string[]; onChange: (v: string) => void; format?: (v: string) => string }> =
    ({ label, value, options, onChange, format }) => {
        const { t } = useLanguage();
        return (
        <label className="cpm-field">
            <span>{label}</span>
            <select value={value} onChange={e => onChange(e.target.value)} aria-label={label}>
                {options.map(o => <option key={o} value={o}>{format ? format(o) : optLabel(t, o)}</option>)}
            </select>
        </label>
        );
    };

const ValueField: React.FC<{ label: string; value: number | string; onChange: (v: number | string) => void; formula?: boolean }> =
    ({ label, value, onChange, formula = true }) => (
        <label className="cpm-field">
            <span>{label}</span>
            <CustomDraftInput
                type="text" value={String(value)} aria-label={label} aria-invalid={!valueOk(value)}
                onChange={event => {
                    const raw = event.target.value;
                    const n = Number(raw.replace(',', '.'));
                    onChange(raw.trim() !== '' && Number.isFinite(n) ? n : formula ? raw : 0);
                }}
            />
        </label>
    );

const NumberField: React.FC<{ label: string; value: number | undefined; min?: number; max?: number; onChange: (v: number | undefined) => void }> =
    ({ label, value, min, max, onChange }) => (
        <label className="cpm-field">
            <span>{label}</span>
            <CustomNumberInput value={Number.isFinite(value) ? value! : ''} min={min} max={max} aria-label={label} onValue={onChange} />
        </label>
    );

/** Distanza: salvata in piedi; in italiano si digita e si legge in metri (vedi DistanceInput) */
const DistanceField: React.FC<{
    label: string; feet: number | undefined; min?: number; wordValue?: string; showUnit?: boolean;
    onFeetChange: (v: number | undefined) => void; onWord?: (w: string) => boolean;
}> = ({ label, feet, min, wordValue, onFeetChange, onWord, showUnit }) => {
    const { language } = useLanguage();
    return (
        <label className="cpm-field">
            <span>{label}{showUnit && ` (${distanceUnit(language)})`}</span>
            <DistanceInput feet={feet} min={min} ariaLabel={label} wordValue={wordValue} onWord={onWord} onFeetChange={onFeetChange} />
        </label>
    );
};

const TextField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({ label, value, onChange }) => (
    <label className="cpm-field">
        <span>{label}</span>
        <CustomDraftInput type="text" value={value} aria-label={label} onChange={event => onChange(event.target.value)} />
    </label>
);

/** Spell search: pick one spell by name; stores `LoadedSpell.id`. */
export const SpellPicker: React.FC<{ label: string; spellId: string; onChange: (id: string) => void; t: Tr }> = ({ label, spellId, onChange, t }) => {
    const [query, setQuery] = useState('');
    const display = useLocalizedName();
    const translationsReady = useSpellSearchTranslations();
    const findFormer = useFormerNames();
    const current = spellId ? getSpellById(spellId) : undefined;
    const results = useMemo(() => {
        const q = query.trim().toLocaleLowerCase();
        if (!q) return [];
        return searchWithFormerNames(getSpells(), q, sp => matchesText(
            [sp.name, sp.nameIt, translationsReady ? getContentNameIt('spell', sp.name) : ''].join(' '), q),
        'spells', findFormer).slice(0, 20);
    }, [query, translationsReady, findFormer]);
    return (
        <div className="cpm-field cpm-spell-picker">
            <span>{label}: <strong>{current ? display(current) : spellId ? t('customPackUi.missing') : '—'}</strong></span>
            <input type="search" value={query} placeholder={t('customPackUi.spellSearch')} aria-label={t('customPackUi.spellSearch')}
                onChange={e => setQuery(e.target.value)} />
            {results.length > 0 && (
                <ul className="cpm-spell-results">
                    {results.map(sp => (
                        <li key={sp.id}>
                            <button type="button" onClick={() => { onChange(sp.id); setQuery(''); }}>{display(sp)} ({sp.rank})</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

const asBonus = (e: CustomEffect) => e as CustomBonusEffect;

export const EFFECT_KIND_REGISTRY: EffectKindDef[] = [
    {
        kind: 'bonus', labelKey: 'customEffect.bonus',
        create: () => ({ kind: 'bonus', target: 'ac', bonusType: 'status', value: 1 }),
        validate: e => (valueOk(asBonus(e).value) ? null : REQUIRED),
        Fields: ({ effect, onChange, t }) => {
            const e = asBonus(effect);
            return (
                <>
                    <Select label={t('customPackUi.target')} value={e.target} options={BONUS_TARGETS}
                        format={x => t(`customEffect.target.${x}`)}
                        onChange={v => onChange({ ...e, target: v as CustomBonusTarget })} />
                    <Select label={t('customPackUi.bonusType')} value={e.bonusType} options={BONUS_TYPES}
                        format={x => t(`customPackUi.bt.${x}`)}
                        onChange={v => onChange({ ...e, bonusType: v as CustomBonusType })} />
                    {e.target === 'speed' ? (
                        <DistanceField label={t('customEffect.value')} showUnit
                            feet={typeof e.value === 'number' ? e.value : undefined}
                            wordValue={typeof e.value === 'string' ? e.value : undefined}
                            onWord={raw => {
                                if (parseMetersInput(raw) !== undefined) return false;
                                onChange({ ...e, value: raw });
                                return true;
                            }}
                            onFeetChange={feet => onChange({ ...e, value: feet ?? '' })} />
                    ) : <ValueField label={t('customEffect.value')} value={e.value} onChange={v => onChange({ ...e, value: v })} />}
                    {e.target === 'skill' && (
                        <Select label={t('customPackUi.skill')} value={e.skill ?? 'all'} options={['all', ...CUSTOM_SKILLS]}
                            format={x => optLabel(t, x)} onChange={v => onChange({ ...e, skill: v })} />
                    )}
                    {e.target === 'ability' && (
                        <Select label={t('customPackUi.ability')} value={e.ability ?? 'all'} options={['all', ...CUSTOM_ABILITIES]}
                            format={x => (x === 'all' ? t('customPackUi.all') : abilityShortLabel(t, x))}
                            onChange={v => onChange({ ...e, ability: v as AbilityName | 'all' })} />
                    )}
                    {e.target === 'save' && (
                        <Select label={t('customPackUi.saveThrow')} value={e.save ?? 'all'} options={['all', 'fortitude', 'reflex', 'will']}
                            format={x => optLabel(t, x)}
                            onChange={v => onChange({ ...e, save: v as 'all' })} />
                    )}
                    {(e.target === 'damage' || e.target === 'attack') && (
                        <TextField label={t('customEffect.weaponTraits')} value={(e.weaponTraits ?? []).join(', ')}
                            onChange={v => {
                                const list = v.split(',').map(s => s.trim()).filter(Boolean);
                                const { weaponTraits: _drop, ...rest } = e;
                                onChange(list.length ? { ...rest, weaponTraits: list } : rest);
                            }} />
                    )}
                </>
            );
        },
    },
    {
        kind: 'temp-hp', labelKey: 'customEffect.temp-hp',
        create: () => ({ kind: 'temp-hp', value: 5 }),
        validate: e => (valueOk((e as { value: unknown }).value) ? null : REQUIRED),
        Fields: ({ effect, onChange, t }) => (
            <ValueField label={t('customEffect.value')} value={(effect as { value: number | string }).value}
                onChange={v => onChange({ ...effect, value: v } as CustomEffect)} />
        ),
    },
    {
        kind: 'set-proficiency', labelKey: 'customEffect.set-proficiency',
        create: () => ({ kind: 'set-proficiency', category: 'skill', name: 'acrobatics', rank: 'trained' }),
        validate: e => {
            const x = e as { category: Extract<CustomEffect, { kind: 'set-proficiency' }>['category']; name?: string };
            // Attacco/CD incantesimi (SR23): `name` è solo la tradizione e può mancare («Nessuna» = il blocco di lancio, default).
            return (x.category === 'perception' || isSpellProficiencyCategory(x.category) || x.name) ? null : 'customPackUi.fieldRequired';
        },
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'set-proficiency' }>;
            const namesFor = (cat: string): string[] | null =>
                cat === 'skill' ? CUSTOM_SKILLS : cat === 'save' ? ['fortitude', 'reflex', 'will']
                    : cat === 'weapon' ? WEAPON_CATEGORIES : cat === 'armor' ? ARMOR_CATEGORIES : null;
            const names = namesFor(e.category);
            return (
                <>
                    <Select label={t('customPackUi.profCategory')} value={e.category} options={['skill', 'save', 'perception', 'weapon', 'armor', 'spell-attack', 'spell-dc']}
                        onChange={v => {
                            const list = namesFor(v);
                            // Between spell attack and spell DC the tradition (kept in `name`) carries over
                            const keepTradition = isSpellProficiencyCategory(e.category) && isSpellProficiencyCategory(v as typeof e.category);
                            const { name: _n, ...rest } = e;
                            onChange({ ...rest, category: v as typeof e.category, ...(list ? { name: list[0] } : keepTradition && e.name ? { name: e.name } : {}) });
                        }} />
                    {names && <Select label={t('customPackUi.profName')} value={e.name ?? names[0]} options={names} onChange={v => onChange({ ...e, name: v })} />}
                    {isSpellProficiencyCategory(e.category) && (
                        <Select label={t('customPackUi.spellTradition')} value={spellTraditionOf(e)} options={SPELL_TRADITION_OPTIONS}
                            format={o => (o === 'none' ? t('customPackUi.spellTraditionNone') : t(`traditions.${o}`))}
                            onChange={v => onChange(withSpellTradition(e, v))} />
                    )}
                    <Select label={t('customPackUi.rank')} value={e.rank} options={RANKS} onChange={v => onChange({ ...e, rank: v as Proficiency })} />
                </>
            );
        },
    },
    ...(['resistance', 'weakness'] as const).map((kind): EffectKindDef => ({
        kind, labelKey: `customEffect.${kind}`,
        create: () => ({ kind, damageType: 'fire', value: 5 }),
        validate: e => (valueOk((e as { value: unknown }).value) ? null : REQUIRED),
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'resistance' | 'weakness' }>;
            return (
                <>
                    <Select label={t('customPackUi.damageType')} value={e.damageType} options={DAMAGE_TYPES} onChange={v => onChange({ ...e, damageType: v })} />
                    <ValueField label={t('customEffect.value')} value={e.value} onChange={v => onChange({ ...e, value: v })} />
                </>
            );
        },
    })),
    {
        kind: 'size', labelKey: 'customEffect.size',
        create: () => ({ kind: 'size', size: 'large' as CreatureSize }),
        validate: () => null,
        Fields: ({ effect, onChange, t }) => (
            <Select label={t('customPackUi.size')} value={(effect as { size: string }).size} options={SIZES}
                onChange={v => onChange({ ...effect, size: v } as CustomEffect)} />
        ),
    },
    {
        kind: 'ability-modifier', labelKey: 'customEffect.ability-modifier',
        create: () => ({ kind: 'ability-modifier', ability: 'str', value: 1 }),
        validate: e => valueOk((e as { value: number }).value) ? null : REQUIRED,
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'ability-modifier' }>;
            return (
                <>
                    <Select label={t('customPackUi.ability')} value={e.ability} options={CUSTOM_ABILITIES} format={a => abilityShortLabel(t, a)}
                        onChange={v => onChange({ ...e, ability: v as AbilityName })} />
                    <NumberField label={t('customPackUi.valueNumber')} value={e.value} onChange={v => onChange({ ...e, value: v ?? NaN })} />
                </>
            );
        },
    },
    {
        kind: 'max-dex-cap', labelKey: 'customEffect.max-dex-cap',
        create: () => ({ kind: 'max-dex-cap', value: 1 }),
        validate: e => valueOk((e as { value: number }).value) ? null : REQUIRED,
        Fields: ({ effect, onChange, t }) => (
            <NumberField label={t('customPackUi.valueNumber')} value={(effect as { value: number }).value}
                onChange={v => onChange({ ...effect, value: v ?? NaN } as CustomEffect)} />
        ),
    },
    {
        kind: 'focus-point', labelKey: 'customEffect.focus-point',
        create: () => ({ kind: 'focus-point', value: 1 }),
        validate: e => valueOk((e as { value: number }).value) ? null : REQUIRED,
        Fields: ({ effect, onChange, t }) => (
            <NumberField label={t('customPackUi.valueNumber')} value={(effect as { value: number }).value} min={1} max={3}
                onChange={v => onChange({ ...effect, value: v ?? NaN } as CustomEffect)} />
        ),
    },
    {
        kind: 'focus-spell', labelKey: 'customEffect.focus-spell',
        create: () => ({ kind: 'focus-spell', spellId: '' }),
        validate: e => ((e as { spellId: string }).spellId ? null : 'customPackUi.spellRequired'),
        Fields: ({ effect, onChange, t }) => (
            <SpellPicker label={t('customPackUi.spell')} spellId={(effect as { spellId: string }).spellId} t={t}
                onChange={id => onChange({ ...effect, spellId: id } as CustomEffect)} />
        ),
    },
    {
        kind: 'innate-spell', labelKey: 'customEffect.innate-spell',
        create: () => ({ kind: 'innate-spell', spellId: '', tradition: 'arcane', uses: 1 }),
        validate: e => e.kind !== 'innate-spell' || !e.spellId ? 'customPackUi.spellRequired' : valueOk(e.uses ?? 1) ? null : REQUIRED,
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'innate-spell' }>;
            return (
                <>
                    <SpellPicker label={t('customPackUi.spell')} spellId={e.spellId} t={t} onChange={id => onChange({ ...e, spellId: id })} />
                    <Select label={t('customPackUi.tradition')} value={e.tradition} options={TRADITIONS} onChange={v => onChange({ ...e, tradition: v as typeof e.tradition })} />
                    <NumberField label={t('customPackUi.uses')} value={e.uses ?? 1} min={1} onChange={v => onChange({ ...e, uses: v ?? NaN })} />
                    <NumberField label={t('customPackUi.heightenedRank')} value={e.heightenedRank} min={1} max={10}
                        onChange={v => {
                            const { heightenedRank: _h, ...rest } = e;
                            onChange(v === undefined ? rest : { ...rest, heightenedRank: v });
                        }} />
                    <Select label={t('customPackUi.keyAbility')} value={e.keyAbility ?? 'cha'} options={CUSTOM_ABILITIES} format={a => abilityShortLabel(t, a)}
                        onChange={v => onChange({ ...e, keyAbility: v as AbilityName })} />
                </>
            );
        },
    },
    {
        kind: 'sense', labelKey: 'customEffect.sense',
        create: () => ({ kind: 'sense', sense: 'darkvision', acuity: 'precise' }),
        validate: e => e.kind !== 'sense' || !e.sense.trim() ? 'customPackUi.fieldRequired' : null,
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'sense' }>;
            return (
                <>
                    <TextField label={t('customPackUi.sense')} value={e.sense} onChange={v => onChange({ ...e, sense: v })} />
                    <Select label={t('customPackUi.acuity')} value={e.acuity ?? 'precise'} options={SENSE_ACUITIES} onChange={v => onChange({ ...e, acuity: v as typeof e.acuity })} />
                    <DistanceField label={t('customPackUi.range')} feet={e.range} min={0}
                        onFeetChange={v => {
                            const { range: _r, ...rest } = e;
                            onChange(v === undefined ? rest : { ...rest, range: v });
                        }} />
                </>
            );
        },
    },
    {
        kind: 'language', labelKey: 'customEffect.language',
        create: () => ({ kind: 'language', language: '' }),
        validate: e => e.kind !== 'language' || !e.language.trim() ? 'customPackUi.fieldRequired' : null,
        Fields: ({ effect, onChange, t }) => (
            <TextField label={t('customPackUi.language')} value={(effect as { language: string }).language}
                onChange={v => onChange({ ...effect, language: v } as CustomEffect)} />
        ),
    },
    {
        kind: 'trained-skill', labelKey: 'customEffect.trained-skill',
        create: () => ({ kind: 'trained-skill', skill: 'acrobatics' }),
        validate: () => null,
        Fields: ({ effect, onChange, t }) => (
            <Select label={t('customPackUi.skill')} value={(effect as { skill: string }).skill} options={CUSTOM_SKILLS}
                onChange={v => onChange({ ...effect, skill: v } as CustomEffect)} />
        ),
    },
    {
        kind: 'immunity', labelKey: 'customEffect.immunity',
        create: () => ({ kind: 'immunity', immunityType: 'poison' }),
        validate: e => ((e as { immunityType: string }).immunityType.trim() ? null : 'customPackUi.fieldRequired'),
        Fields: ({ effect, onChange, t }) => (
            <TextField label={t('customEffect.immunityType')} value={(effect as { immunityType: string }).immunityType}
                onChange={v => onChange({ ...effect, immunityType: v } as CustomEffect)} />
        ),
    },
    {
        kind: 'speed', labelKey: 'customEffect.speed',
        create: () => ({ kind: 'speed', move: 'fly', value: 'land' }),
        validate: e => { const v = (e as { value: number | 'land' }).value; return v === 'land' || (typeof v === 'number' && v > 0) ? null : REQUIRED; },
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'speed' }>;
            return (
                <>
                    <Select label={t('customEffect.move')} value={e.move} options={['swim', 'fly', 'climb', 'burrow']} onChange={v => onChange({ ...e, move: v as typeof e.move })} />
                    <DistanceField
                        label={t('customEffect.speedValue')}
                        feet={typeof e.value === 'number' ? e.value : undefined}
                        wordValue={typeof e.value === 'string' ? e.value : undefined}
                        onWord={w => { if (w.trim().toLowerCase() !== 'land') return false; onChange({ ...e, value: 'land' }); return true; }}
                        onFeetChange={f => onChange({ ...e, value: f ?? 0 })} />
                </>
            );
        },
    },
    {
        kind: 'extra-damage', labelKey: 'customEffect.extra-damage',
        create: () => ({ kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire' }),
        validate: e => ((e as { diceNumber: number }).diceNumber >= 1 ? null : REQUIRED),
        Fields: ({ effect, onChange, t }) => {
            const e = effect as Extract<CustomEffect, { kind: 'extra-damage' }>;
            return (
                <>
                    <NumberField label={t('customEffect.diceNumber')} value={e.diceNumber} min={1} max={20} onChange={v => onChange({ ...e, diceNumber: v ?? NaN })} />
                    <Select label={t('customEffect.die')} value={String(e.die)} options={['4', '6', '8', '10', '12']} format={d => `d${d}`} onChange={v => onChange({ ...e, die: Number(v) as typeof e.die })} />
                    <Select label={t('customPackUi.damageType')} value={e.damageType} options={withSaved(EXTRA_EFFECT_DAMAGE_TYPES, e.damageType)} onChange={v => onChange({ ...e, damageType: v })} />
                    <TextField label={t('customEffect.weaponTraits')} value={(e.weaponTraits ?? []).join(', ')}
                        onChange={v => { const list = v.split(',').map(x => x.trim()).filter(Boolean); const { weaponTraits: _w, ...rest } = e; onChange(list.length ? { ...rest, weaponTraits: list } : rest); }} />
                </>
            );
        },
    },
];

export const getEffectKindDef = (kind: CustomEffectKind): EffectKindDef | undefined => EFFECT_KIND_REGISTRY.find(d => d.kind === kind);

function EffectTermWarning({ effect: e }: { effect: CustomEffect }) {
    if (e.kind === 'sense') return <CustomTermWarning senses={[e.sense]} />;
    if (e.kind === 'language') return <CustomTermWarning languages={[e.language]} />;
    if (e.kind === 'extra-damage' || (e.kind === 'bonus' && (e.target === 'damage' || e.target === 'attack'))) {
        return <CustomTermWarning traits={e.weaponTraits} />;
    }
    return null;
}

/** First validation problem (i18n key) across a list of effects, or null */
export function validateCustomEffects(effects: CustomEffect[]): string | null {
    for (const e of effects) {
        const problem = getEffectKindDef(e.kind)?.validate(e);
        if (problem) return problem;
    }
    return null;
}

/** Short human description of an effect, for the preview */
export function describeCustomEffect(e: CustomEffect, t: Tr, language = 'en'): string {
    const label = t(getEffectKindDef(e.kind)?.labelKey ?? `customEffect.${e.kind}`);
    const x = e as unknown as Record<string, unknown>;
    const parts: string[] = [];
    if (e.kind === 'bonus') parts.push(t(`customEffect.target.${e.target}`), optLabel(t, String(x.skill ?? x.ability ?? x.save ?? '')),
        e.target === 'speed' && typeof e.value === 'number' ? formatDistance(e.value, language) : String(e.value), t(`customPackUi.bt.${e.bonusType}`));
    else if (e.kind === 'speed' && typeof e.value === 'number') parts.push(formatDistance(e.value, language));
    else if (e.kind === 'innate-spell' || e.kind === 'focus-spell') {
        const spell = getSpellById(e.spellId);
        parts.push(spell ? (language === 'it' && spell.nameIt ? spell.nameIt : spell.name) : e.spellId ? t('customPackUi.missing') : '—');
    }
    else if ('value' in x) parts.push(String(x.value));
    for (const key of ['damageType', 'name', 'rank', 'size', 'ability', 'skill', 'sense', 'language']) {
        if (e.kind !== 'bonus' && typeof x[key] === 'string') parts.push(optLabel(t, String(x[key])));
    }
    if ('weaponTraits' in e && e.weaponTraits?.length) {
        parts.push(`(${e.weaponTraits.map(name => customTraitLabel(name, language, t)).join(', ')})`);
    }
    if (typeof x.condition === 'string' && x.condition) parts.push(`(${x.condition})`);
    if (e.minLevel) parts.push(`${t('customEffect.minLevel')} ${e.minLevel}`);
    return `${label}: ${parts.filter(Boolean).join(' ')}`;
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

interface CustomEffectEditorProps {
    effects: CustomEffect[];
    onChange: (effects: CustomEffect[]) => void;
    /** false quando il riquadro che lo contiene ha già «Effetti» come titolo. */
    showTitle?: boolean;
}

export const CustomEffectEditor: React.FC<CustomEffectEditorProps> = ({ effects, onChange, showTitle = true }) => {
    const { t } = useLanguage();
    const [newKind, setNewKind] = useState<CustomEffectKind>('bonus');
    const replaceAt = (index: number, next: CustomEffect) => onChange(effects.map((e, i) => (i === index ? next : e)));

    return (
        <div className="cpm-effects">
            {showTitle && <h4>{t('customPackUi.effects')}</h4>}
            {effects.length === 0 && <p className="cpm-empty">{t('customPackUi.noEffects')}</p>}
            {effects.map((effect, index) => {
                const def = getEffectKindDef(effect.kind);
                if (!def) return null;
                const problem = def.validate(effect);
                const inactive = inactiveCustomCondition(effect);
                const cond = (effect as { condition?: string }).condition;
                return (
                    <div key={index} className="cpm-effect" data-kind={effect.kind}>
                        <div className="cpm-effect-head">
                            <strong>{t(def.labelKey)}</strong>
                            <button type="button" className="cpm-link-btn" onClick={() => onChange(effects.filter((_, i) => i !== index))}
                                aria-label={`${t('customPackUi.removeEffect')} ${index + 1}`}>
                                {t('customPackUi.removeEffect')}
                            </button>
                        </div>
                        <div className="cpm-grid">
                            <def.Fields effect={effect} onChange={next => replaceAt(index, next)} t={t} />
                            <NumberField label={t('customEffect.minLevel')} value={effect.minLevel} min={1} max={20}
                                onChange={v => {
                                    const { minLevel: _m, ...rest } = effect;
                                    replaceAt(index, (v && v > 1 ? { ...rest, minLevel: v } : rest) as CustomEffect);
                                }} />
                            {supportsCustomCondition(effect) && (
                                <TextField label={t('customEffect.condition')} value={cond ?? ''}
                                    onChange={v => {
                                        const { condition: _c, ...rest } = effect as CustomEffect & { condition?: string };
                                        replaceAt(index, (v.trim() ? { ...rest, condition: v } : rest) as CustomEffect);
                                    }} />
                            )}
                        </div>
                        {inactive ? (
                            <div className="cpm-error" role="alert">
                                {t('customEffect.inactiveCondition')} «{inactive}»{' '}
                                <button type="button" onClick={() => {
                                    if (!('condition' in effect)) return;
                                    const { condition: _c, ...rest } = effect;
                                    replaceAt(index, rest);
                                }}>{t('customEffect.removeCondition')}</button>
                            </div>
                        ) : cond && <span className="form-hint">{t(showsCustomCondition(effect) ? 'customEffect.situationalNote' : 'customEffect.conditionalNote')}</span>}
                        <EffectTermWarning effect={effect} />
                        {problem && <span className="cpm-error" role="alert">{t(problem)}</span>}
                    </div>
                );
            })}
            <div className="cpm-add-effect">
                <select value={newKind} onChange={e => setNewKind(e.target.value as CustomEffectKind)} aria-label={t('customPackUi.addEffect')}>
                    {EFFECT_KIND_REGISTRY.map(d => <option key={d.kind} value={d.kind}>{t(d.labelKey)}</option>)}
                </select>
                <button type="button" onClick={() => { const def = getEffectKindDef(newKind); if (def) onChange([...effects, def.create()]); }}>
                    {t('customPackUi.addEffect')}
                </button>
            </div>
        </div>
    );
};

export default CustomEffectEditor;
