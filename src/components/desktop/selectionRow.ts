import type { FocusEvent, KeyboardEvent } from 'react';

// A dialog may move focus to a row while the opener's Space key is still down.
const spacePressed = new WeakSet<HTMLDivElement>();

// Rows contain block markup. Keep their click handler as the single selection path.
function activateRow(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    const row = event.currentTarget;
    const disabled = row.getAttribute('aria-disabled') === 'true';
    if (event.key === ' ') {
        if (event.type === 'keydown') {
            if (!event.repeat && !disabled) spacePressed.add(row);
            return;
        }
        if (!spacePressed.delete(row)) return;
    } else if (event.type !== 'keydown') return;
    if (!event.repeat && !disabled) row.click();
}

export function selectionRow(selected?: boolean, disabled = false) {
    return {
        role: 'button',
        tabIndex: disabled ? -1 : 0,
        'aria-disabled': disabled || undefined,
        'aria-pressed': selected,
        onKeyDown: activateRow,
        onKeyUp: activateRow,
        onBlur: (event: FocusEvent<HTMLDivElement>) => { spacePressed.delete(event.currentTarget); },
    } as const;
}
