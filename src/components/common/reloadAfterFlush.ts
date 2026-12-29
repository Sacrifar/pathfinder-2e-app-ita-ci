import { flushCharacterStorage } from '../../utils/characterStorage';

/** «Ricarica» dei contenuti mancanti: prima si salvano le modifiche in sospeso; se non si possono salvare non si perde nulla (non si ricarica, l'avviso resta) */
export function reloadAfterFlush(): void {
    if (flushCharacterStorage().ok === false) return;
    window.location.reload();
}
