import { formatMessage } from '../../utils/formatMessage';
import { lazy, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { ChunkSuspense } from '../common/ChunkBoundary';
import { getConditions, type LoadedCondition } from '../../data/pf2e-loader';
import { getConditionNameIt } from '../../data/translations';
import { DamageFormula } from '../common/DamageFormula';
import { getConditionSlug } from '../../utils/conditionModifiers';
import { conditionKey, maxConditionValue, NEXT_TURN_CONDITIONS, normalizeDamageFormula, PERSISTENT_DAMAGE_ID, PERSISTENT_DAMAGE_TYPES, persistentDamageOutranking, sanitizeConditions, type CombatantCondition, type ConditionOp } from '../../services/gmCombatantConditions';
import '../../styles/gm-session.css';

const ConditionBrowser = lazy(() => import('./ConditionBrowser').then(m => ({ default: m.ConditionBrowser })));

interface CombatantConditionsProps {
    /** Name of the combatant (for the accessible labels) */
    name: string;
    /** `conditions` of the table entry, as stored in the public session document (read defensively) */
    conditions: unknown;
    /** GM only: add or remove a condition. Without it the chips are read-only (players' views). */
    onChange?: (op: ConditionOp) => void;
    /** Player rows (F6 L17-10): Grabbed/Restrained carry the text reminder "until the end of the next turn of whoever caused it"; nothing expires by itself */
    nextTurnReminder?: boolean;
}

let bySlug: Map<string, LoadedCondition> | null = null;
const loadedCondition = (slug: string): LoadedCondition | undefined => {
    bySlug ??= new Map(getConditions().map(c => [getConditionSlug(c.id), c]));
    return bySlug.get(slug);
};

/**
 * F6 L4. The conditions of a table combatant as chips ("Spaventato 2"), with the existing `ConditionBrowser` to add one. Public: players see
 * the chips; only the GM gets the add button and the explicit remove button on each chip. A condition that implies another one (Prone →
 * Off-guard) says so in text and never adds it silently.
 */
export function CombatantConditions({ name, conditions, onChange, nextTurnReminder }: CombatantConditionsProps) {
    const { t, language } = useLanguage();
    const [browserOpen, setBrowserOpen] = useState(false);
    // B476: Persistent Damage needs a formula and a type: the browser hands over to this small form
    const [persistentForm, setPersistentForm] = useState<{ formula: string; type: string; invalid: boolean; kept?: CombatantCondition } | null>(null);
    const list = useMemo(() => sanitizeConditions(conditions), [conditions]);
    if (list.length === 0 && !onChange) return null;

    const conditionName = (slug: string) => {
        const english = loadedCondition(slug)?.name ?? slug;
        return (language === 'it' && getConditionNameIt(slug)) || english;
    };
    const persistentTypeName = (damageType: string | undefined) => (damageType ? (t(`gm.damageType.${damageType}`) !== `gm.damageType.${damageType}` ? t(`gm.damageType.${damageType}`) : damageType) : '');
    const chipLabel = (c: CombatantCondition) => {
        if (c.id === PERSISTENT_DAMAGE_ID) {
            const typeName = persistentTypeName(c.damageType);
            const detail = [c.formula, typeName].filter(Boolean).join(' ');
            return detail ? `${conditionName(c.id)} ${detail}` : conditionName(c.id);
        }
        return c.value !== undefined ? `${conditionName(c.id)} ${c.value}` : conditionName(c.id);
    };
    const submitPersistent = () => {
        if (!persistentForm || !onChange) return;
        const formula = normalizeDamageFormula(persistentForm.formula);
        if (formula === null) { setPersistentForm({ ...persistentForm, invalid: true }); return; }
        // Player Core p. 445: of the same type only the highest persistent damage applies. A lower or equal one changes nothing: say so, keep the form open
        const kept = persistentDamageOutranking(list, formula, persistentForm.type);
        if (kept) { setPersistentForm({ ...persistentForm, formula, kept }); return; }
        onChange({ type: 'add', id: PERSISTENT_DAMAGE_ID, formula, damageType: persistentForm.type });
        setPersistentForm(null);
    };
    const present = new Set(list.map(c => c.id));

    return (
        <div className="gm-conditions-row">
            {list.length > 0 && (
                <ul className="gm-condition-chips" aria-label={`${t('gm.conditionsLabel')}: ${name}`}>
                    {list.map(c => {
                        const label = chipLabel(c);
                        const loaded = loadedCondition(c.id);
                        const implied = (loaded?.grants ?? []).filter(slug => !present.has(slug)).map(slug => {
                            const impliedValue = loaded?.grantValues?.[slug];
                            return impliedValue !== undefined ? `${conditionName(slug)} ${impliedValue}` : conditionName(slug);
                        });
                        return (
                            <li key={conditionKey(c)} className="gm-condition-chip">
                                <span className="gm-condition-chip-label" title={label}>{c.id === PERSISTENT_DAMAGE_ID ? <DamageFormula text={label} language={language} /> : label}</span>
                                {implied.length > 0 && (
                                    <small className="gm-condition-implies">
                                        {t('gm.conditionImplies').replace('{names}', implied.join(', '))}
                                        {onChange ? ` ${t('gm.conditionNotAdded')}` : ''}
                                    </small>
                                )}
                                {nextTurnReminder && NEXT_TURN_CONDITIONS.has(c.id) && (
                                    <small className="gm-condition-implies">{t(onChange ? 'gm.conditionUntilNextTurnGm' : 'gm.conditionUntilNextTurn')}</small>
                                )}
                                {onChange && (
                                    <button
                                        type="button"
                                        className="gm-condition-remove"
                                        title={`${t('gm.conditionRemove')}: ${label}`}
                                        aria-label={`${t('gm.conditionRemove')}: ${label} (${name})`}
                                        onClick={() => onChange({ type: 'remove', id: c.id, ...(c.damageType ? { damageType: c.damageType } : {}) })}
                                    >
                                        <Icon name="close" />
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            {onChange && (
                <button
                    type="button"
                    className="btn btn-ghost gm-condition-add"
                    aria-label={`${t('actions.addCondition')}: ${name}`}
                    title={t('actions.addCondition')}
                    onClick={() => setBrowserOpen(true)}
                >
                    <Icon name="plus" /> <span className="gm-condition-add-label">{t('gm.conditionAdd')}</span>
                </button>
            )}
            {onChange && browserOpen && createPortal(
                <ChunkSuspense fallback={null}>
                    <ConditionBrowser
                        subtitle={formatMessage(t('gm.conditionFor'), { name })}
                        onClose={() => setBrowserOpen(false)}
                        maxValue={condition => maxConditionValue(getConditionSlug(condition.id))}
                        onAdd={(condition, value) => {
                            const slug = getConditionSlug(condition.id);
                            setBrowserOpen(false);
                            if (slug === PERSISTENT_DAMAGE_ID) { setPersistentForm({ formula: '1d6', type: 'fire', invalid: false }); return; }
                            onChange({ type: 'add', id: slug, ...(value !== undefined ? { value } : {}) });
                        }}
                    />
                </ChunkSuspense>,
                document.body,
            )}
            {onChange && persistentForm && (
                <form className="gm-persistent-form" aria-label={`${t('gm.persistent.addTitle')}: ${name}`} onSubmit={event => { event.preventDefault(); submitPersistent(); }}>
                    <label className="gm-persistent-field">
                        <span>{t('gm.persistent.formula')}</span>
                        <input
                            type="text"
                            inputMode="text"
                            autoFocus
                            value={persistentForm.formula}
                            aria-invalid={persistentForm.invalid || undefined}
                            onChange={event => setPersistentForm({ ...persistentForm, formula: event.target.value, invalid: false, kept: undefined })}
                        />
                    </label>
                    <label className="gm-persistent-field">
                        <span>{t('gm.persistent.type')}</span>
                        <select value={persistentForm.type} onChange={event => setPersistentForm({ ...persistentForm, type: event.target.value, kept: undefined })}>
                            {PERSISTENT_DAMAGE_TYPES.map(type => <option key={type} value={type}>{t(`gm.damageType.${type}`)}</option>)}
                        </select>
                    </label>
                    <button type="submit" className="btn btn-primary">{t('gm.persistent.confirm')}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => setPersistentForm(null)}>{t('gm.persistent.cancel')}</button>
                    {persistentForm.invalid && <small className="gm-persistent-invalid" role="alert">{t('gm.persistent.invalid')}</small>}
                    {persistentForm.kept && !persistentForm.invalid && (
                        <small className="gm-persistent-invalid" role="status">
                            <DamageFormula text={t('gm.persistent.outranked').replace('{formula}', persistentForm.kept.formula ?? '').replace('{type}', persistentTypeName(persistentForm.kept.damageType)).replace(/\s+/g, ' ').trim()} language={language} />
                        </small>
                    )}
                </form>
            )}
        </div>
    );
}
