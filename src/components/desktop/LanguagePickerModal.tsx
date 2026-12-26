/**
 * Single-slot language picker: alphabetical list in the current UI language with search, rarity chips and a
 * "hide known languages" switch. Known languages (automatic ones, or chosen in another slot) stay listed but disabled,
 * so the same language can never be picked twice. The stored value is the English display name, as before.
 */
import { Icon } from '../common/Icon';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useLanguage } from '../../hooks/useLanguage';
import { getPlannedLanguageChoices } from '../../utils/recalcMovementSenses';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    LANGUAGE_RARITY_ORDER, applyLanguageSlot, buildLanguagePickerRows, filterLanguagePickerRows, tallyLanguages,
    type LanguageRarityFilter,
} from '../../utils/languagePicker';
import { languageSlug } from '../../data/languages';
import type { Character } from '../../types/character';
import '../../styles/language-picker-modal.css';

interface LanguagePickerModalProps {
    title: string;
    /** Automatically known languages: listed, never selectable */
    fixed: string[];
    /** Languages chosen in the other free slots: listed, never selectable */
    takenElsewhere: string[];
    /** Free language slots of the character (all of them, this one included): enables the known / capacity counter */
    totalSlots?: number;
    /** Value currently stored in this slot ('' when empty) */
    current: string;
    /** Called with the picked language, or '' to empty the slot */
    onApply: (value: string) => void;
    onClose: () => void;
}

export function LanguagePickerModal({ title, fixed, takenElsewhere, totalSlots, current, onApply, onClose }: LanguagePickerModalProps) {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const id = useId();
    const listRef = useRef<HTMLDivElement>(null);
    const [search, setSearch] = useState('');
    const [rarity, setRarity] = useState<LanguageRarityFilter>('all');
    const [hideKnown, setHideKnown] = useState(true);
    const [selected, setSelected] = useState(current);

    const rows = useMemo(() => buildLanguagePickerRows({ fixed, takenElsewhere, current, language }), [fixed, takenElsewhere, current, language]);
    const visible = useMemo(() => filterLanguagePickerRows(rows, { search, rarity, hideKnown }), [rows, search, rarity, hideKnown]);
    const selectedSlug = selected ? languageSlug(selected) : '';
    // The language can become automatic, or be taken by another slot, while the window is open
    const canConfirm = rows.some(r => r.state === 'free' && languageSlug(r.value) === selectedSlug);
    // Live "known / capacity" counter: automatic languages (Common included) + slots filled, previewing the pending pick
    const tally = useMemo(() => totalSlots === undefined ? undefined
        : tallyLanguages({ fixed, chosen: [...takenElsewhere, selected], totalSlots }), [fixed, takenElsewhere, selected, totalSlots]);

    // The slot's current language can be far down the alphabetical list: bring it into view when the modal opens
    useEffect(() => {
        listRef.current?.querySelector<HTMLElement>('.language-picker-item.selected')?.scrollIntoView?.({ block: 'center' });
    }, []);

    /** Arrow keys move between the rows (search box included), so the list is usable without the mouse */
    const onListKey = (e: React.KeyboardEvent) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button.language-picker-item:not(:disabled)') ?? []);
        if (!items.length) return;
        e.preventDefault();
        const at = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.key === 'ArrowDown' ? (at < 0 ? 0 : Math.min(items.length - 1, at + 1)) : Math.max(0, at - 1);
        items[next].focus();
    };

    const rarityChips: Array<{ value: LanguageRarityFilter; label: string }> = [
        { value: 'all', label: t('filters.all') },
        ...LANGUAGE_RARITY_ORDER.map(r => ({ value: r as LanguageRarityFilter, label: t(`languagePicker.rarity.${r}`) })),
    ];

    return <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="selection-modal plan-choice-modal language-picker-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
            <div className="modal-header">
                <h2 id={`${id}-title`}>{title}</h2>
                <button type="button" className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
            </div>
            <div className="browser-filters language-picker-filters">
                {tally && <div className="language-picker-count" role="status" aria-live="polite">
                    <span className="language-picker-count-label">{t('languagePicker.count')}:</span>
                    <span className="language-picker-count-total">{tally.known}/{tally.capacity}</span>
                    <span className="language-picker-count-detail">{t('languagePicker.countDetail')
                    .replace('{auto}', String(tally.automatic)).replace('{picked}', String(tally.picked)).replace('{slots}', String(tally.slots))}</span>
                </div>}
                <input type="search" className="search-input" value={search} autoFocus={typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches}
                    aria-label={t('actions.search')} placeholder={t('languagePicker.search')} onChange={e => setSearch(e.target.value)} onKeyDown={onListKey} />
                <div className="category-filters language-picker-chips" role="group" aria-label={t('languagePicker.rarity')}>
                    {rarityChips.map(chip => <button type="button" key={chip.value} className={`filter-btn${rarity === chip.value ? ' active' : ''}`}
                        aria-pressed={rarity === chip.value} onClick={() => setRarity(chip.value)}>{chip.label}</button>)}
                </div>
                <label className="language-picker-hide">
                    <input type="checkbox" checked={hideKnown} onChange={e => setHideKnown(e.target.checked)} />
                    <span>{t('languagePicker.hideKnown')}</span>
                </label>
            </div>
            <div className="modal-content language-picker-list" ref={listRef} role="group" aria-label={title} onKeyDown={onListKey}>
                {visible.map(row => {
                    const disabled = row.state !== 'free';
                    const isSelected = !disabled && languageSlug(row.value) === selectedSlug;
                    return <button type="button" key={row.value} disabled={disabled} aria-pressed={isSelected}
                        className={`browser-item language-picker-item${isSelected ? ' selected' : ''}${disabled ? ' already-owned' : ''}`}
                        data-testid={`language-${languageSlug(row.value)}`}
                        onClick={() => setSelected(row.value)} onDoubleClick={() => { if (!disabled) onApply(row.value); }}>
                        <span className="item-header">
                            <span className="item-name">{row.label}</span>
                            <span className="item-meta">
                                {row.state === 'fixed' && <span className="item-level">{t('languagePicker.known')}</span>}
                                {row.state === 'taken' && <span className="item-level">{t('languagePicker.otherSlot')}</span>}
                                {row.state === 'free' && languageSlug(row.value) === (current ? languageSlug(current) : '') && <span className="item-level">{t('languagePicker.current')}</span>}
                                {row.rarity !== 'other' && <span className={`item-rarity language-rarity-${row.rarity}`}>{t(`languagePicker.rarity.${row.rarity}.one`)}</span>}
                            </span>
                        </span>
                    </button>;
                })}
                {!visible.length && <p className="empty-state">{t('languagePicker.noMatch')}</p>}
            </div>
            <div className="modal-footer">
                {current && <button type="button" className="modal-btn modal-btn-secondary language-picker-remove" onClick={() => onApply('')}>{t('languagePicker.remove')}</button>}
                <button type="button" className="modal-btn modal-btn-secondary" onClick={onClose}>{t('actions.cancel')}</button>
                <button type="button" className="modal-btn modal-btn-primary" disabled={!canConfirm} onClick={() => onApply(selected)}>{t('choice.confirm')}</button>
            </div>
        </div>
    </div>;
}

/**
 * Picker for slot `slotIndex` of the character's free languages (`level`: the level of its card in the plan, which can be still to
 * reach): saves into `chosenLanguages` and recalculates.
 */
export function LanguageSlotModal({ slotIndex, level, character, onCharacterUpdate, onClose }: {
    slotIndex: number; level?: number; character: Character; onCharacterUpdate: (character: Character) => void; onClose: () => void;
}) {
    const { t } = useLanguage();
    const choices = useMemo(() => getPlannedLanguageChoices(character, level), [character, level]);
    const slots = choices.languageSlots;
    // A synced sheet can change under the open window: it stays on the language it was opened on, or on an empty slot, never on another pick
    const [opened] = useState(slots[slotIndex] ?? '');
    const same = opened ? slots.findIndex(l => languageSlug(l) === languageSlug(opened)) : -1;
    const target = same >= 0 ? same : slots[slotIndex] === '' ? slotIndex : slots.indexOf('');
    useEffect(() => {
        if (target < 0) onClose();
    }, [target, onClose]);
    const takenElsewhere = useMemo(() => slots.filter((l, i) => l && i !== target), [slots, target]);
    if (target < 0) return null;
    const apply = (value: string) => {
        onCharacterUpdate(recalculateCharacter({ ...character, chosenLanguages: applyLanguageSlot(character, choices, target, value) }));
        onClose();
    };
    return <LanguagePickerModal title={`${t('choice.languages')} ${target + 1}`} fixed={choices.fixedLanguages} takenElsewhere={takenElsewhere} totalSlots={choices.totalSlots}
        current={slots[target]} onApply={apply} onClose={onClose} />;
}
