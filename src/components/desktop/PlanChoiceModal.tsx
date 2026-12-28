import { matchesText } from '../../utils/searchText';
import { getSpecializationById } from '../../data/classSpecializations';
import { catalogNameMatches } from '../../data/formerCatalogNames';
import { Icon } from '../common/Icon';
import { choiceTestId } from '../../utils/choiceTestId';
import { useBackToClose } from '../../hooks/useBackToClose';
import { RichDescription } from '../common/RichDescription';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Character } from '../../types';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { useLanguage } from '../../hooks/useLanguage';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import '../../styles/plan-choice-modal.css';

/** Opened from a single child slot in either plan. Parent detail modals never edit these choices. */
export function PlanChoiceModal({ choice, character, onCharacterUpdate, onClose }: {
    choice: PlanChoice; character: Character; onCharacterUpdate: (character: Character) => void; onClose: () => void;
}) {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    // Free text with suggestions: the box shows (and the datalist offers) the option's label, a suggestion typed or picked
    // by its label is stored as the option's value (Italian "Sapienza (Guerra)" -> "Warfare Lore"); other text is kept as typed
    const [value, setValue] = useState(() => choice.text ? choice.options.find(o => o.value === choice.value)?.label ?? choice.value : choice.value);
    const resolveText = (text: string) => { const typed = text.trim().toLocaleLowerCase(); return choice.options.find(o => o.label.toLocaleLowerCase() === typed)?.value ?? text.trim(); };
    const [search, setSearch] = useState('');
    const id = useId();
    const sorted = useMemo(() => {
        const collator = new Intl.Collator(language, { numeric: true, sensitivity: 'base' });
        return [...choice.options].sort((a, b) => collator.compare(a.label, b.label));
    }, [choice.options, language]);
    const options = sorted.filter(o => {
        if (matchesText(o.label, search)) return true;
        if (choice.id !== 'classSpecialization' && choice.id !== 'wizard-school') return false;
        const spec = getSpecializationById(o.value);
        return spec && spec.source !== 'Custom Pack' && catalogNameMatches('specializations', spec, search);
    });
    const descriptive = !choice.text && !!(choice.description?.trim() || choice.options.some(o => o.description?.trim()));
    const selected = choice.options.find(o => o.value === value);
    const selectedRow = useRef<HTMLButtonElement>(null);
    // A long preview can shrink the list after the tap, leaving only part of the row in view.
    useEffect(() => {
        selectedRow.current?.scrollIntoView?.({ block: 'nearest' });
    }, [value]);
    const canAccept = choice.text ? !!value.trim() : !!selected;
    const description = selected?.description || choice.description;
    return <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className={`selection-modal plan-choice-modal${descriptive ? ' plan-choice-modal-descriptive feat-browser-modal' : ''}`} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
            <div className="modal-header">
                <h2 id={`${id}-title`}>{choice.label}</h2>
                <button type="button" className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
            </div>
            {descriptive ? <>
                <div className="browser-filters">
                    <input type="search" className="browser-search" value={search} aria-label={t('actions.search')} placeholder={t('actions.search')} onChange={e => setSearch(e.target.value)} />
                    <BrowserFiltersToggle />
                </div>
                <div className="browser-content">
                    <div className="browser-list plan-choice-list" role="group" aria-label={choice.prompt}>
                        {options.map(option => <button type="button" key={option.value}
                            ref={value === option.value ? selectedRow : undefined}
                            className={`browser-item${value === option.value ? ' selected' : ''}`}
                            aria-pressed={value === option.value} aria-controls={`${id}-detail`}
                            autoFocus={value === option.value || !value && option === options[0]}
                            data-testid={`option-${choiceTestId(option.value)}`}
                            onClick={() => setValue(option.value)}>
                            <div className="item-header"><span className="item-name">{option.label}</span></div>
                        </button>)}
                        {!options.length && <p className="empty-state">{t('choice.noOptions')}</p>}
                    </div>
                    <section className="browser-detail plan-choice-detail" id={`${id}-detail`} aria-live="polite" tabIndex={0} key={value}>
                        {selected ? <>
                            <h3>{selected.label}</h3>
                            {description && <RichDescription className="plan-choice-description" html={description} language={language} />}
                        </> : <>
                            {/* Nothing picked yet: show the choice's own description (background, heritage...) instead of an empty pane */}
                            {choice.description && <RichDescription className="plan-choice-description" html={choice.description} language={language} />}
                            <p className="empty-state">{t('choice.selectToPreview')}</p>
                        </>}
                    </section>
                </div>
            </> : <div className="modal-content">
                {choice.description && <RichDescription className="plan-choice-description" html={choice.description} language={language} />}
                <div className="feat-choice">
                    <label className="choice-label" htmlFor={id}>{choice.prompt}</label>
                    {choice.text ? <>
                        <input autoFocus id={id} className="choice-select" value={value} onChange={e => setValue(e.target.value)} list={choice.options.length ? `${id}-suggestions` : undefined} />
                        {/* Free text with suggestions (Natural Skill: the Lores that already exist); any other name is accepted */}
                        {sorted.length > 0 && <datalist id={`${id}-suggestions`}>{sorted.map(o => <option key={o.value} value={o.label} />)}</datalist>}
                    </> : <>
                        {choice.options.length > 20 && <input type="search" value={search} aria-label={t('actions.search')} placeholder={t('actions.search')} onChange={e => setSearch(e.target.value)} />}
                        <select autoFocus id={id} className="choice-select" value={value} onChange={e => setValue(e.target.value)}>
                            <option value="">{t('choice.select')}</option>
                            {value && !options.some(o => o.value === value) && <option value={value}>{choice.options.find(o => o.value === value)?.label || (value === choice.value && choice.valueLabel) || value}</option>}
                            {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </>}
                </div>
            </div>}
            <div className="modal-footer">
                {choice.optional && (choice.grantsFeat || choice.text) && choice.value && <button type="button" className="modal-btn modal-btn-secondary"
                    onClick={() => { onCharacterUpdate(choice.select(character, '')); onClose(); }}>{t('feats.clear')}</button>}
                <button type="button" className="modal-btn modal-btn-secondary" onClick={onClose}>{t('actions.cancel')}</button>
                <button type="button" className="modal-btn modal-btn-primary" disabled={!canAccept} onClick={() => { onCharacterUpdate(choice.select(character, choice.text ? resolveText(value) : value.trim())); onClose(); }}>{t(descriptive ? 'choice.accept' : 'choice.confirm')}</button>
            </div>
        </div>
    </div>;
}
