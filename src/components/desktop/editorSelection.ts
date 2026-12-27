import type { FocusEvent, PointerEvent } from 'react';
import { revealEditorField } from './customEditorFocus';

// Keep the textarea still until the browser has finished positioning the caret.
// Native selection may release outside the editor (or lose the window).
const deferred = new WeakMap<HTMLTextAreaElement, (event: FocusEvent<HTMLDivElement>) => void>();

function startSelection({ target, pointerId, pointerType }: PointerEvent<HTMLDivElement>) {
    if (!(target instanceof HTMLTextAreaElement) || pointerType !== 'mouse') return;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const finish = (event: Event) => {
        if ('pointerId' in event && event.pointerId !== pointerId) return;
        deferred.delete(target);
        controller.abort();
        if (document.activeElement === target) reveal();
    };
    let reveal = () => {};
    const onFocus = (event: FocusEvent<HTMLDivElement>) => {
        const { currentTarget, target } = event;
        reveal = () => revealEditorField({ ...event, currentTarget, target });
    };
    deferred.set(target, onFocus);
    document.addEventListener('pointerup', finish, options);
    document.addEventListener('pointercancel', finish, options);
    window.addEventListener('blur', finish, { signal: controller.signal });
}

export const editorFocus = {
    onPointerDown: startSelection,
    onFocus(event: FocusEvent<HTMLDivElement>) {
        const field = event.target;
        const postpone = field instanceof HTMLTextAreaElement && deferred.get(field);
        if (postpone) postpone(event);
        else revealEditorField(event);
    },
};
