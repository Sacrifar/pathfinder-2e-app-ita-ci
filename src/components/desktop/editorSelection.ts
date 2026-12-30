import type { FocusEvent, PointerEvent } from 'react';
import { revealEditorField } from './customEditorFocus';

// Keep the textarea still until the browser has finished positioning the caret.
// Native selection may release outside the editor (or lose the window).
const deferred = new WeakSet<HTMLTextAreaElement>();

function startSelection({ currentTarget, target, pointerId, pointerType }: PointerEvent<HTMLDivElement>) {
    if (!(target instanceof HTMLTextAreaElement) || pointerType !== 'mouse') return;
    // Both events bubble from the gear dialog to the surrounding Custom Pack.
    if (target.closest('.modal-content') !== currentTarget) return;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const finish = (event: Event) => {
        if ('pointerId' in event && event.pointerId !== pointerId) return;
        deferred.delete(target);
        controller.abort();
        if (document.activeElement === target) revealEditorField({ currentTarget, target });
    };
    deferred.add(target);
    document.addEventListener('pointerup', finish, options);
    document.addEventListener('pointercancel', finish, options);
    window.addEventListener('blur', finish, { signal: controller.signal });
}

export const editorFocus = {
    onPointerDown: startSelection,
    onFocus(event: FocusEvent<HTMLDivElement>) {
        const field = event.target;
        if (field.closest('.modal-content') !== event.currentTarget) return;
        if (field instanceof HTMLTextAreaElement && deferred.has(field)) return;
        revealEditorField(event);
    },
};
