import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';

/** Visible «disponibili/totali» counter (2/3) of a spell rank, readable without hover. Nothing when there are no slots. */
export function SpellSlotCount({ max, available }: { max: number; available: number }) {
    const { t } = useLanguage();
    if (max <= 0) return null;
    return (
        <span
            className="slot-count"
            data-testid="slot-count"
            aria-label={`${available}/${max} ${t('spell.slotsLeft')}`}
        >
            {available}/{max}
        </span>
    );
}

/**
 * Slot icons of a spell rank plus a visible «disponibili/totali» counter (2/3), readable without hover.
 * `isAvailable(i)` says whether the i-th slot is still available. Renders a fragment: the caller keeps its `.slot-icons` wrapper.
 * `showCount={false}`: icons only, for a caller that makes the icons clickable and places the counter (`SpellSlotCount`)
 * outside the clickable area.
 * `onActivate`: each icon becomes a real control (role="button", tabIndex 0, Enter / Space like a click, visible focus ring from
 * `.slot-icon[role="button"]:focus-visible`). Its localized aria-label and title say both the state of THAT icon and what
 * activating it does («Slot disponibile: usa» / «Slot usato: ripristina»): the caller's `onActivate(index)` must therefore spend
 * ONE slot when the icon is free and restore ONE slot when it is used.
 */
export function SpellSlotIcons({ max, isAvailable, showCount = true, onActivate }: {
    max: number;
    isAvailable: (index: number) => boolean;
    showCount?: boolean;
    onActivate?: (index: number) => void;
}) {
    const { t } = useLanguage();
    const slots = Array.from({ length: max }, (_, i) => isAvailable(i));
    const available = slots.filter(Boolean).length;
    return (
        <>
            {slots.map((free, i) => {
                const defaultTitle = free ? t('spell.slotAvailable') : t('spell.slotUsed');
                if (!onActivate) {
                    return (
                        <span key={i} className={`slot-icon ${free ? 'available' : 'used'}`} title={defaultTitle}>
                            <Icon name="spell-slot" />
                        </span>
                    );
                }
                const label = free
                    ? (t('spells.slotAvailableUse') || 'Slot available: use')
                    : (t('spells.slotUsedRestore') || 'Slot used: restore');
                return (
                    <span
                        key={i}
                        className={`slot-icon ${free ? 'available' : 'used'}`}
                        role="button"
                        tabIndex={0}
                        title={label}
                        aria-label={label}
                        onClick={() => onActivate(i)}
                        onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onActivate(i);
                            }
                        }}
                    >
                        <Icon name="spell-slot" />
                    </span>
                );
            })}
            {showCount && <SpellSlotCount max={max} available={available} />}
        </>
    );
}
