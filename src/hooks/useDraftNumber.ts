import { useEffect, useRef, useState } from 'react';

/**
 * A number field that saves only the final value (Enter, leaving the field, closing the window): the values in between
 * («1» on the way to «17») would be saved as real ones, and whatever follows the number (Rage's temporary HP, the Hit Points
 * under a new maximum) would take them for changes. `onCommit` is not called when the value did not change.
 * An emptied field commits `emptyValue`; with no `emptyValue` it goes back to the saved value.
 */
export function useDraftNumber(value: number, onCommit: (next: number) => void, { min = 0, emptyValue }: { min?: number; emptyValue?: number } = {}) {
    const [draft, setDraft] = useState<string | null>(null);
    // The ref carries the same draft as the state, so that Enter followed by blur saves once
    const draftRef = useRef<string | null>(null);
    const edit = (text: string | null) => {
        draftRef.current = text;
        setDraft(text);
    };
    const commit = () => {
        const text = draftRef.current;
        if (text === null) return;
        edit(null);
        const parsed = parseInt(text);
        const next = Number.isNaN(parsed) ? emptyValue : Math.max(min, parsed);
        if (next !== undefined && next !== value) onCommit(next);
    };
    // Esc and the back button close the window without a blur
    const commitRef = useRef(commit);
    commitRef.current = commit;
    useEffect(() => () => commitRef.current(), []);

    return {
        /** Drop what is being typed (a button of the window sets the value itself) */
        discard: () => edit(null),
        inputProps: {
            value: draft ?? value,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => edit(e.target.value),
            onBlur: commit,
            onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Enter') commit();
            },
        },
    };
}
