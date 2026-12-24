import { useLayoutEffect, type RefObject } from 'react';

/**
 * Riporta a 0 lo scrollTop dell'elemento ogni volta che `selectionKey` cambia
 * (es. pannello dettaglio dei browser incantesimi/equipaggiamento: il pannello resta
 * montato tra una selezione e l'altra e senza reset il nuovo dettaglio parte a metà).
 */
export function useResetScrollOnChange(ref: RefObject<HTMLElement | null>, selectionKey: string | number | null | undefined): void {
    useLayoutEffect(() => {
        if (ref.current) ref.current.scrollTop = 0;
    }, [ref, selectionKey]);
}
