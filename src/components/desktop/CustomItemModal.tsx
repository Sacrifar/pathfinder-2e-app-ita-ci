import { foldName } from '../../utils/searchText';
import { CustomDraftInput, CustomNumberInput } from './CustomDraftInput';
import { useBackToClose } from '../../hooks/useBackToClose';
import { Icon } from '../common/Icon';
import React, { useMemo, useState } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { formatAmount, getCurrencyUnits } from '../../utils/currency';
import { getContentNameIt, getSpells } from '../../data';
import { useSpellSearchTranslations } from '../../hooks/useSpellSearchTranslations';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import {
    CUSTOM_BONUS_SELECTORS, CUSTOM_BONUS_TYPES, CUSTOM_MOVE_TYPES, CUSTOM_SENSE_ACUITIES, CUSTOM_SENSES,
    CUSTOM_ACTIVATION_ACTIONS, CUSTOM_ACTIVATION_PERIODS, CUSTOM_MODIFIER_KINDS, CUSTOM_ITEM_LIMITS,
    CUSTOM_SPELL_FREQUENCIES, CUSTOM_SPELL_TRADITIONS,
    type CustomItemGrantedSpell, type CustomItemModifier,
} from '../../types/character';
import {
    CUSTOM_ITEM_CATEGORIES, CUSTOM_ITEM_RARITIES, CustomActivationFormValues, CustomItemFormValues, customItemTotalGp, emptyCustomActivation,
    emptyCustomItemForm, emptyCustomModifier, parseTraitsInput, parseBulkInput, buildScrollFormValues, loreBonusSelector, loreNameFromSelector, hasEmptyLoreBonus,
} from '../../utils/customItems';
import { getKnownLoreNames, getLoreLabel } from '../../utils/knownLore';

/** Value of the target select that stands for "a specific Lore skill" (the name is typed in a text field next to it). */
const LORE_TARGET = '__lore__';
import { CustomEffectEditor, validateCustomEffects } from './CustomEffectEditor';
import { DistanceInput } from './DistanceInput';
import { CustomTermWarning } from './CustomTermWarning';
import { customDamageId } from '../../utils/customTerms';
import { DAMAGE_TYPE_SLUGS } from '../../data/damageTypes';
import '../../styles/custom-item-modal.css';

const SKILL_SELECTORS = [
    'acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine',
    'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery',
].map(skill => `skill-${skill}`);
const DAMAGE_TYPES = [...DAMAGE_TYPE_SLUGS, 'physical'];

interface CustomItemModalProps {
    /** Existing values when editing; defaults to an empty form. */
    initialValues?: CustomItemFormValues;
    /** The GM library can refresh initialValues until the first edit. */
    onFirstEdit?: () => void;
    /** Offer the "pay the price" checkbox (creation only). */
    allowPay?: boolean;
    allowSaveToLibrary?: boolean;
    title?: string;
    saveLabel?: string;
    busy?: boolean;
    error?: string | React.ReactElement;
    onSave: (values: CustomItemFormValues, pay: boolean, saveToLibrary: boolean) => void;
    onClose: () => void;
}

export const CustomItemModal: React.FC<CustomItemModalProps> = ({ initialValues, onFirstEdit, allowPay = false, allowSaveToLibrary = false, title, saveLabel, busy = false, error, onSave, onClose }) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const allSpells = getSpells();
    const translationsReady = useSpellSearchTranslations();
    const [spellSearch, setSpellSearch] = useState('');
    const findFormer = useFormerNames();
    const spellResults = useMemo(() => {
        const query = foldName(spellSearch.trim());
        return query ? searchWithFormerNames(allSpells, query, sp => foldName([sp.name, sp.nameIt, translationsReady ? getContentNameIt('spell', sp.name) : '']
            .join(' ')).includes(query), 'spells', findFormer).slice(0, 30) : [];
    }, [allSpells, spellSearch, translationsReady, findFormer]);
    const [scrollSearch, setScrollSearch] = useState('');
    const [scrollRank, setScrollRank] = useState<number | ''>('');
    const scrollResults = useMemo(() => {
        const query = foldName(scrollSearch.trim());
        return query ? searchWithFormerNames(allSpells.filter(sp => !sp.isRitual), query, sp => foldName([sp.name, sp.nameIt, translationsReady ? getContentNameIt('spell', sp.name) : '']
            .join(' ')).includes(query), 'spells', findFormer).slice(0, 20) : [];
    }, [allSpells, scrollSearch, translationsReady, findFormer]);
    const editing = !!initialValues;
    const [draft, setDraft] = useState<CustomItemFormValues | undefined>(() => onFirstEdit ? undefined : { ...emptyCustomItemForm(), ...initialValues });
    const values = draft ?? initialValues ?? emptyCustomItemForm();
    const setValues = (change: (previous: CustomItemFormValues) => CustomItemFormValues) => {
        if (!draft) onFirstEdit?.();
        setDraft(previous => change(previous ?? values));
    };
    const [pay, setPay] = useState(false);
    // Lore name as typed (spaces and capitals), per modifier: the selector only keeps its slug
    const [loreText, setLoreText] = useState<Record<string, string>>({});
    const [saveToLibrary, setSaveToLibrary] = useState(false);
    const set = <K extends keyof CustomItemFormValues>(key: K, value: CustomItemFormValues[K]) =>
        setValues(prev => ({ ...prev, [key]: value }));

    const setActivation = (index: number, patch: Partial<CustomActivationFormValues>) =>
        setValues(prev => ({ ...prev, activations: prev.activations.map((a, i) => (i === index ? { ...a, ...patch } : a)) }));
    const setModifier = (index: number, patch: Partial<CustomItemModifier>) =>
        setValues(prev => ({ ...prev, modifiers: prev.modifiers.map((m, i) => (i === index ? { ...m, ...patch } : m)) }));
    const setSpell = (index: number, patch: Partial<CustomItemGrantedSpell>) =>
        setValues(prev => ({ ...prev, grantedSpells: prev.grantedSpells.map((g, i) => (i === index ? { ...g, ...patch } : g)) }));

    const bulkValid = parseBulkInput(values.bulk) !== undefined;
    const spellsValid = values.grantedSpells.every(g => {
        const spell = allSpells.find(sp => sp.id === g.spellId);
        return spell && (g.rank === undefined || (Number.isInteger(g.rank) && g.rank >= spell.rank && g.rank <= 10));
    });
    const loreOptions = useMemo(() => [...new Set(getKnownLoreNames().map(n => getLoreLabel(n, language)))].sort((a, b) => a.localeCompare(b)), [language]);
    const missingActivation = values.activations.some(a => !a.name.trim() && (a.actions !== '1' || a.traits.trim()
        || a.trigger.trim() || a.requirements.trim() || a.freqMax || a.description.trim()));
    const modifierProblems = values.modifiers.map(m => {
        if (m.kind === 'sense') return null;
        const value = m.value ?? 0;
        if (m.kind === 'speed') return Number.isInteger(value) && value > 0 && value <= CUSTOM_ITEM_LIMITS.range
            ? null : 'customItem.invalidSpeed';
        if (!Number.isInteger(value) || !value || Math.abs(value) > CUSTOM_ITEM_LIMITS.value || (m.kind !== 'bonus' && value < 0))
            return m.kind === 'bonus' ? 'customItem.invalidBonus' : 'customItem.invalidDefense';
        return m.kind !== 'bonus' && !customDamageId(m.damageType ?? '') ? 'customItem.invalidDamageType' : null;
    });
    const canSave = !missingActivation && !modifierProblems.some(Boolean) && values.name.trim().length > 0 && bulkValid && spellsValid && !hasEmptyLoreBonus(values.modifiers) && !validateCustomEffects(values.effects);

    return (
        <div className="modal-overlay" onClick={() => { if (!busy) onClose(); }}>
            <div className="selection-modal custom-item-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title ?? (editing ? t('customItem.editTitle') : t('customItem.createTitle'))}</h2>
                    <button className="modal-close" disabled={busy} onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>
                <div className="modal-content">
                    <div className="form-group">
                        <label htmlFor="custom-item-name">{t('customItem.name')}</label>
                        <input id="custom-item-name" type="text" value={values.name} onChange={e => set('name', e.target.value)} autoFocus />
                    </div>
                    {!editing && (
                        <fieldset className="custom-item-section" data-testid="custom-scroll-builder">
                            <legend>{t('customItemUi.scroll.title')}</legend>
                            <span className="form-hint">{t('customItemUi.scroll.hint')}</span>
                            <div className="custom-item-row">
                                <div className="form-group">
                                    <label htmlFor="custom-scroll-search">{t('customItemUi.scroll.search')}</label>
                                    <input id="custom-scroll-search" type="search" value={scrollSearch} onChange={e => setScrollSearch(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="custom-scroll-rank">{t('customItemUi.scroll.rank')}</label>
                                    <CustomNumberInput id="custom-scroll-rank" min={0} max={10} value={scrollRank} placeholder="=" onValue={n => setScrollRank(n ?? '')} />
                                </div>
                            </div>
                            {scrollResults.length > 0 && (
                                <div className="custom-spell-results" aria-live="polite">
                                    {scrollResults.map(spell => (
                                        <button key={spell.id} type="button" className="btn-secondary" title={t('customItemUi.scroll.pick')} onClick={() => {
                                            setValues(prev => ({ ...buildScrollFormValues(spell, scrollRank === '' ? spell.rank : scrollRank, language === 'it' ? 'it' : 'en'), quantity: prev.quantity }));
                                            setScrollSearch('');
                                        }}>{getName(spell)} ({spell.rank})<FormerNameNote find={findFormer} category="spells" item={spell} query={scrollSearch} /></button>
                                    ))}
                                </div>
                            )}
                        </fieldset>
                    )}
                    <div className="custom-item-row">
                        <div className="form-group">
                            <label htmlFor="custom-item-level">{t('equipment.level')}</label>
                            <CustomNumberInput id="custom-item-level" min={0} max={25} value={values.level}
                                onValue={n => set('level', n ?? 0)} />
                        </div>
                        <div className="form-group">
                            <label htmlFor="custom-item-price">{t('browse.price')} ({getCurrencyUnits(t).gp})</label>
                            <CustomNumberInput id="custom-item-price" min={0} step="any" value={values.priceGp}
                                onValue={n => set('priceGp', n ?? 0)} />
                        </div>
                        <div className="form-group">
                            <label htmlFor="custom-item-bulk">{t('browse.bulk')}</label>
                            <input id="custom-item-bulk" type="text" value={values.bulk} aria-invalid={!bulkValid}
                                onChange={e => set('bulk', e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label htmlFor="custom-item-qty">{t('ui.quantity')}</label>
                            <CustomNumberInput id="custom-item-qty" min={1} value={values.quantity}
                                onValue={n => set('quantity', n ?? 0)} />
                        </div>
                    </div>
                    <span className="form-hint">{bulkValid ? t('customItem.bulkHint') : t('customItem.bulkInvalid')}</span>
                    {allowPay && !editing && (
                        <output htmlFor="custom-item-price custom-item-qty">
                            {`${t('gear.total')}: ${formatAmount(customItemTotalGp(values), language)} ${getCurrencyUnits(t).gp}`}
                        </output>
                    )}
                    <div className="custom-item-row">
                        <div className="form-group">
                            <label htmlFor="custom-item-category">{t('browse.category')}</label>
                            <select id="custom-item-category" value={values.isContainer ? 'backpack' : values.category}
                                disabled={values.isContainer}
                                onChange={e => set('category', e.target.value as CustomItemFormValues['category'])}>
                                {CUSTOM_ITEM_CATEGORIES.map(c => (
                                    <option key={c} value={c}>{t(`customItem.category.${c}`)}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label htmlFor="custom-item-rarity">{t('customItem.rarity')}</label>
                            <select id="custom-item-rarity" value={values.rarity} onChange={e => set('rarity', e.target.value)}>
                                {CUSTOM_ITEM_RARITIES.map(r => <option key={r} value={r}>{t(`label.${r}`)}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group custom-item-check">
                        <label htmlFor="custom-item-container">
                            <input id="custom-item-container" type="checkbox" checked={values.isContainer}
                                onChange={e => set('isContainer', e.target.checked)} />
                            {t('customItem.isContainer')}
                        </label>
                    </div>
                    {values.isContainer && (
                        <div className="form-group">
                            <label htmlFor="custom-item-capacity">{t('customItem.capacity')}</label>
                            <CustomNumberInput id="custom-item-capacity" min={0} value={values.capacity}
                                onValue={n => set('capacity', n ?? 0)} />
                        </div>
                    )}
                    <div className="form-group">
                        <label htmlFor="custom-item-traits">{t('ui.traits')}</label>
                        <input id="custom-item-traits" type="text" value={values.traits} onChange={e => set('traits', e.target.value)} />
                        <span className="form-hint">{t('customItem.traitsHint')}</span>
                        <CustomTermWarning traits={parseTraitsInput(values.traits)} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="custom-item-usage">{t('customItem.usage')}</label>
                        <input id="custom-item-usage" type="text" value={values.usage} onChange={e => set('usage', e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="custom-item-description">{t('customItem.description')}</label>
                        <textarea id="custom-item-description" rows={5} value={values.description}
                            onChange={e => set('description', e.target.value)} />
                    </div>
                    <div className="form-group custom-item-check">
                        <label htmlFor="custom-item-investable">
                            <input id="custom-item-investable" type="checkbox" checked={values.investable}
                                onChange={e => set('investable', e.target.checked)} />
                            {t('customItem.investable')}
                        </label>
                    </div>

                    <fieldset className="custom-item-section">
                        <legend>{t('customItem.grantedSpells')}</legend>
                        <span className="form-hint">{t('customItem.spellsHint')}</span>
                        {values.grantedSpells.map((grant, i) => {
                            const spell = allSpells.find(sp => sp.id === grant.spellId);
                            return (
                                <div key={i} className="custom-item-entry" data-testid="custom-granted-spell">
                                    <strong>{spell ? getName(spell) : grant.spellId}</strong>
                                    <div className="custom-item-row">
                                        <div className="form-group">
                                            <label htmlFor={`custom-spell-rank-${i}`}>{t('spell.rank')}</label>
                                            <CustomDraftInput type="number" id={`custom-spell-rank-${i}`} min={spell?.rank ?? 0} max={10}
                                                value={grant.rank ?? spell?.rank ?? 0}
                                                onChange={e => setSpell(i, { rank: e.target.value === '' ? undefined : Number(e.target.value) })} />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor={`custom-spell-frequency-${i}`}>{t('customItem.frequency')}</label>
                                            <select id={`custom-spell-frequency-${i}`} value={grant.frequency}
                                                onChange={e => setSpell(i, { frequency: e.target.value as CustomItemGrantedSpell['frequency'] })}>
                                                {CUSTOM_SPELL_FREQUENCIES.map(f => <option key={f} value={f}>{t(`customItem.spellFrequency.${f}`)}</option>)}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor={`custom-spell-tradition-${i}`}>{t('spellcasting.tradition')}</label>
                                            <select id={`custom-spell-tradition-${i}`} value={grant.tradition ?? ''}
                                                onChange={e => setSpell(i, { tradition: (e.target.value || undefined) as CustomItemGrantedSpell['tradition'] })}>
                                                <option value="">{t('customItem.spellDefaultTradition')}</option>
                                                {CUSTOM_SPELL_TRADITIONS.map(trad => <option key={trad} value={trad}>{t(`traditions.${trad}`)}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div className="form-group custom-item-check">
                                        <label htmlFor={`custom-spell-investment-${i}`}>
                                            <input id={`custom-spell-investment-${i}`} type="checkbox" checked={grant.needsInvestment !== false}
                                                onChange={e => setSpell(i, { needsInvestment: e.target.checked })} />
                                            {t('customItem.spellNeedsInvestment')}
                                        </label>
                                    </div>
                                    <button type="button" className="btn-secondary" onClick={() => set('grantedSpells', values.grantedSpells.filter((_, j) => j !== i))}>
                                        {t('customItem.remove')}
                                    </button>
                                </div>
                            );
                        })}
                        {values.grantedSpells.length < CUSTOM_ITEM_LIMITS.grantedSpells && (
                            <div className="form-group">
                                <label htmlFor="custom-spell-search">{t('customItem.addSpell')}</label>
                                <input id="custom-spell-search" type="search" value={spellSearch} placeholder={t('customItem.spellSearch')}
                                    onChange={e => setSpellSearch(e.target.value)} />
                                {spellSearch.trim() && (
                                    <div className="custom-spell-results" aria-live="polite">
                                        {spellResults.length === 0 && <span className="form-hint">{t('customItem.noSpells')}</span>}
                                        {spellResults.map(spell => (
                                            <button key={spell.id} type="button" className="btn-secondary" onClick={() => {
                                                set('grantedSpells', [...values.grantedSpells, { spellId: spell.id, frequency: 'once-per-day' }]);
                                                setSpellSearch('');
                                            }}>{getName(spell)} ({spell.rank})<FormerNameNote find={findFormer} category="spells" item={spell} query={spellSearch} /></button>
                                        ))}
                                        {spellResults.length === 30 && <span className="form-hint">{t('customItem.refineSpellSearch')}</span>}
                                    </div>
                                )}
                            </div>
                        )}
                    </fieldset>

                    <fieldset className="custom-item-section">
                        <legend>{t('customItem.modifiers')}</legend>
                        <span className="form-hint">{t('customItem.modifiersHint')}</span>
                        {values.modifiers.map((m, i) => (
                            <div key={m.id} className="custom-item-entry" data-testid="custom-modifier">
                                {modifierProblems[i] && <span role="alert" className="form-hint">{t(modifierProblems[i])}</span>}
                                <div className="custom-item-row">
                                    <div className="form-group">
                                        <label>{t('customItem.modifierKind')}</label>
                                        <select aria-label={t('customItem.modifierKind')} value={m.kind} onChange={e => setValues(prev => ({
                                            ...prev,
                                            modifiers: prev.modifiers.map((x, j) => (j === i ? { ...emptyCustomModifier(e.target.value as CustomItemModifier['kind']), id: x.id } : x)),
                                        }))}>
                                            {CUSTOM_MODIFIER_KINDS.map(k => <option key={k} value={k}>{t(`customItem.mod.${k}`)}</option>)}
                                        </select>
                                    </div>
                                    {m.kind === 'bonus' && (
                                        <>
                                            <div className="form-group">
                                                <label>{t('customItem.modifierTarget')}</label>
                                                <select aria-label={t('customItem.modifierTarget')} value={loreNameFromSelector(m.selector) !== undefined ? LORE_TARGET : m.selector}
                                                    onChange={e => setModifier(i, { selector: e.target.value === LORE_TARGET ? loreBonusSelector(loreText[m.id] ?? '') : e.target.value })}>
                                                    {CUSTOM_BONUS_SELECTORS.map(sel => <option key={sel} value={sel}>{t(`customItem.selector.${sel}`)}</option>)}
                                                    {SKILL_SELECTORS.map(sel => { const k = `customPackUi.opt.${sel.slice(6)}`; const label = t(k); return <option key={sel} value={sel}>{label === k ? sel.slice(6) : label}</option>; })}
                                                    <option value={LORE_TARGET}>{t('customItem.selector.lore')}</option>
                                                </select>
                                            </div>
                                            {loreNameFromSelector(m.selector) !== undefined && (
                                                <div className="form-group">
                                                    <label>{t('customItem.loreName')}</label>
                                                    <input aria-label={t('customItem.loreName')} type="text" list="custom-item-lores" maxLength={60} placeholder={t('customItem.loreNamePlaceholder')}
                                                        aria-invalid={loreNameFromSelector(m.selector) === ''}
                                                        value={loreText[m.id] ?? loreNameFromSelector(m.selector) ?? ''}
                                                        onChange={e => { setLoreText(prev => ({ ...prev, [m.id]: e.target.value })); setModifier(i, { selector: loreBonusSelector(e.target.value) }); }} />
                                                    {loreNameFromSelector(m.selector) === '' && <span className="form-hint" role="alert">{t('customItem.loreNameRequired')}</span>}
                                                </div>
                                            )}
                                            <div className="form-group">
                                                <label>{t('customItem.bonusTypeLabel')}</label>
                                                <select aria-label={t('customItem.bonusTypeLabel')} value={m.bonusType} onChange={e => setModifier(i, { bonusType: e.target.value as CustomItemModifier['bonusType'] })}>
                                                    {CUSTOM_BONUS_TYPES.map(b => <option key={b} value={b}>{t(`customItem.bonusType.${b}`)}</option>)}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                    {(m.kind === 'resistance' || m.kind === 'weakness') && (
                                        <div className="form-group">
                                            <label>{t('customItem.damageType')}</label>
                                            <input aria-label={t('customItem.damageType')} type="text" list="custom-item-damage-types" value={m.damageType ?? ''} maxLength={30}
                                                onChange={e => setModifier(i, { damageType: e.target.value })} />
                                        </div>
                                    )}
                                    {m.kind === 'sense' && (
                                        <>
                                            <div className="form-group">
                                                <label>{t('customItem.senseLabel')}</label>
                                                <select aria-label={t('customItem.senseLabel')} value={m.sense} onChange={e => setModifier(i, { sense: e.target.value })}>
                                                    {CUSTOM_SENSES.map(sense => <option key={sense} value={sense}>{t(`customItem.sense.${sense}`)}</option>)}
                                                </select>
                                            </div>
                                            {!['low-light-vision', 'darkvision', 'greater-darkvision'].includes(m.sense ?? '') && (
                                                <>
                                                    <div className="form-group">
                                                        <label>{t('customItem.acuity')}</label>
                                                        <select aria-label={t('customItem.acuity')} value={m.acuity ?? 'imprecise'} onChange={e => setModifier(i, { acuity: e.target.value as CustomItemModifier['acuity'] })}>
                                                            {CUSTOM_SENSE_ACUITIES.map(a => <option key={a} value={a}>{t(`customItem.acuity.${a}`)}</option>)}
                                                        </select>
                                                    </div>
                                                    <div className="form-group">
                                                        <label>{t('customItem.range')}</label>
                                                        <DistanceInput ariaLabel={t('customItem.range')} min={0} max={CUSTOM_ITEM_LIMITS.range} feet={m.range ?? 0}
                                                            onFeetChange={f => setModifier(i, { range: f ?? 0 })} />
                                                    </div>
                                                </>
                                            )}
                                        </>
                                    )}
                                    {m.kind === 'speed' && (
                                        <div className="form-group">
                                            <label>{t('customItem.moveLabel')}</label>
                                            <select aria-label={t('customItem.moveLabel')} value={m.move} onChange={e => setModifier(i, { move: e.target.value as CustomItemModifier['move'] })}>
                                                {CUSTOM_MOVE_TYPES.map(mv => <option key={mv} value={mv}>{t(`customItem.move.${mv}`)}</option>)}
                                            </select>
                                        </div>
                                    )}
                                    {m.kind !== 'sense' && (
                                        <div className="form-group">
                                            <label>{m.kind === 'speed' ? t('customItem.speedFeet') : t('customItem.value')}</label>
                                            {m.kind === 'speed' ? (
                                                <DistanceInput ariaLabel={t('customItem.speedFeet')} feet={m.value ?? 0} onFeetChange={f => setModifier(i, { value: f ?? 0 })} />
                                            ) : (
                                                <CustomNumberInput aria-label={t('customItem.value')} value={m.value ?? 0}
                                                    onValue={n => setModifier(i, { value: n ?? 0 })} />
                                            )}
                                        </div>
                                    )}
                                </div>
                                <button type="button" className="btn-secondary" onClick={() => setValues(prev => ({ ...prev, modifiers: prev.modifiers.filter((_, j) => j !== i) }))}>
                                    {t('customItem.remove')}
                                </button>
                            </div>
                        ))}
                        <datalist id="custom-item-lores">{loreOptions.map(l => <option key={l} value={l} />)}</datalist>
                        <datalist id="custom-item-damage-types">{DAMAGE_TYPES.map(d => <option key={d} value={d} />)}</datalist>
                        {values.modifiers.length < CUSTOM_ITEM_LIMITS.modifiers && (
                            <button type="button" className="btn-secondary" onClick={() => setValues(prev => ({ ...prev, modifiers: [...prev.modifiers, emptyCustomModifier()] }))}>
                                {t('customItem.addModifier')}
                            </button>
                        )}
                    </fieldset>

                    <fieldset className="custom-item-section">
                        <legend>{t('customItem.activations')}</legend>
                        {missingActivation && <p role="alert">{t('customPackUi.activationNameRequired')}</p>}
                        {values.activations.map((a, i) => (
                            <div key={a.id} className="custom-item-entry" data-testid="custom-activation">
                                <div className="custom-item-row">
                                    <div className="form-group">
                                        <label>{t('customItem.activationName')}</label>
                                        <input aria-label={t('customItem.activationName')} type="text" value={a.name} maxLength={CUSTOM_ITEM_LIMITS.name} onChange={e => setActivation(i, { name: e.target.value })} />
                                    </div>
                                    <div className="form-group">
                                        <label>{t('customItem.actionCost')}</label>
                                        <select aria-label={t('customItem.actionCost')} value={a.actions} onChange={e => setActivation(i, { actions: e.target.value as CustomActivationFormValues['actions'] })}>
                                            {CUSTOM_ACTIVATION_ACTIONS.map(c => <option key={c} value={c}>{t(`customItem.act.${c}`)}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>{t('customItem.frequencyUses')}</label>
                                        <CustomNumberInput aria-label={t('customItem.frequencyUses')} min={0} max={CUSTOM_ITEM_LIMITS.uses} value={a.freqMax}
                                            onValue={n => setActivation(i, { freqMax: n ?? 0 })} />
                                    </div>
                                    {a.freqMax >= 1 && (
                                        <div className="form-group">
                                            <label>{t('customItem.frequencyPer')}</label>
                                            <select aria-label={t('customItem.frequencyPer')} value={a.freqPer} onChange={e => setActivation(i, { freqPer: e.target.value as CustomActivationFormValues['freqPer'] })}>
                                                {CUSTOM_ACTIVATION_PERIODS.map(p => <option key={p} value={p}>{t(`customItem.per.${p}`)}</option>)}
                                            </select>
                                        </div>
                                    )}
                                </div>
                                <div className="form-group">
                                    <label>{t('ui.traits')}</label>
                                    <input aria-label={t('ui.traits')} type="text" value={a.traits} onChange={e => setActivation(i, { traits: e.target.value })} />
                                    <CustomTermWarning traits={parseTraitsInput(a.traits)} />
                                </div>
                                <div className="form-group">
                                    <label>{t('customItem.trigger')}</label>
                                    <input aria-label={t('customItem.trigger')} type="text" value={a.trigger} maxLength={CUSTOM_ITEM_LIMITS.short} onChange={e => setActivation(i, { trigger: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>{t('customItem.requirements')}</label>
                                    <input aria-label={t('customItem.requirements')} type="text" value={a.requirements} maxLength={CUSTOM_ITEM_LIMITS.short} onChange={e => setActivation(i, { requirements: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>{t('customItem.activationEffect')}</label>
                                    <textarea aria-label={t('customItem.activationEffect')} rows={3} value={a.description} maxLength={CUSTOM_ITEM_LIMITS.text} onChange={e => setActivation(i, { description: e.target.value })} />
                                </div>
                                <button type="button" className="btn-secondary" onClick={() => setValues(prev => ({ ...prev, activations: prev.activations.filter((_, j) => j !== i) }))}>
                                    {t('customItem.remove')}
                                </button>
                            </div>
                        ))}
                        {values.activations.length < CUSTOM_ITEM_LIMITS.activations && (
                            <button type="button" className="btn-secondary" onClick={() => setValues(prev => ({ ...prev, activations: [...prev.activations, emptyCustomActivation()] }))}>
                                {t('customItem.addActivation')}
                            </button>
                        )}
                    </fieldset>
                    <fieldset className="custom-item-section" data-testid="custom-item-effects">
                        <legend>{t('customItemUi.effects')}</legend>
                        <span className="form-hint">{t('customItemUi.itemEffectsHint')}</span>
                        <CustomEffectEditor effects={values.effects} onChange={effects => set('effects', effects)} showTitle={false} />
                    </fieldset>
                    {allowPay && !editing && (
                        <div className="form-group custom-item-check">
                            <label htmlFor="custom-item-pay">
                                <input id="custom-item-pay" type="checkbox" checked={pay} onChange={e => setPay(e.target.checked)} />
                                {t('customItem.pay')}
                            </label>
                        </div>
                    )}
                    {allowSaveToLibrary && (
                        <div className="form-group custom-item-check">
                            <label htmlFor="custom-item-library">
                                <input id="custom-item-library" type="checkbox" checked={saveToLibrary} onChange={e => setSaveToLibrary(e.target.checked)} />
                                {t('gm.itemLibrarySaveNew')}
                            </label>
                        </div>
                    )}
                </div>
                <div className="modal-footer">
                    {typeof error === 'string' ? error && <p role="alert">{error}</p> : error}
                    <button className="btn-secondary" disabled={busy} onClick={onClose}>{t('actions.cancel')}</button>
                    <button className="btn-primary" disabled={!canSave || busy} onClick={() => onSave({
                        ...values, modifiers: values.modifiers.map(m => m.kind === 'resistance' || m.kind === 'weakness'
                            ? { ...m, damageType: customDamageId(m.damageType ?? '') } : m),
                    }, pay, saveToLibrary)}>
                        {saveLabel ?? (editing ? t('actions.save') : t('customItem.add'))}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CustomItemModal;
