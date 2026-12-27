import type { FocusEvent } from 'react';

/** Native Tab scrolling ignores the sticky bar, whose height depends on validation text. */
export function revealEditorField({ currentTarget, target }: FocusEvent<HTMLDivElement>) {
    const bar = target.closest('.cpm-editor')?.querySelector('.cpm-editor-actions');
    if (!bar || bar.contains(target) || !currentTarget.contains(bar)) return;

    const field = target.getBoundingClientRect();
    if (!field.height) return;
    const clearance = 5; // Outer focus ring plus one pixel for fractional positions.
    const top = currentTarget.getBoundingClientRect().top + clearance;
    const bottom = bar.getBoundingClientRect().top - clearance;
    if (field.top < top) currentTarget.scrollTop -= Math.ceil(top - field.top);
    else if (field.bottom > bottom) currentTarget.scrollTop += Math.ceil(field.bottom - bottom);
}
