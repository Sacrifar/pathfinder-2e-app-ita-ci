import type { KeyboardEvent } from 'react';

// Rows contain block markup. Keep their click handler as the single selection path.
function activateRow(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    const trigger = event.key === ' ' ? 'keyup' : 'keydown';
    if (event.type !== trigger) return;
    if (!event.repeat && event.currentTarget.getAttribute('aria-disabled') !== 'true') event.currentTarget.click();
}

export function selectionRow(selected?: boolean, disabled = false) {
    return {
        role: 'button',
        tabIndex: disabled ? -1 : 0,
        'aria-disabled': disabled || undefined,
        'aria-pressed': selected,
        onKeyDown: activateRow,
        onKeyUp: activateRow,
    } as const;
}
