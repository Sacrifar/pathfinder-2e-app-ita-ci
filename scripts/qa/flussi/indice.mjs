// I percorsi di `npm run qa:flussi`, nell'ordine in cui girano. Per aggiungerne uno: un file con `nome`, `titolo`, `esegui(t)` e,
// se non gira alle due larghezze, `vps`; poi una riga qui. Facoltativi: `vpsCompleti` (le larghezze con AUDIT_FULL=1, se sono di
// più) e `perModo: true` (il percorso prova più casi con AUDIT_FULL=1: i casi dell'elenco noto sono per modo). Vedi
// docs/QA-PLAYBOOK.md.
import inventario, { statiInventario } from './inventario.mjs';
import rune from './rune.mjs';
import riposo from './riposo.mjs';
import mutaforma, { tipiMutaforma } from './mutaforma.mjs';
import json from './json.mjs';
import livelli from './livelli.mjs';
import gm from './gm.mjs';
import colpo from './colpo.mjs';
import gmScorrimento from './gm-scorrimento.mjs';

export const FLUSSI = [livelli, json, inventario, statiInventario, rune, riposo, mutaforma, tipiMutaforma, gm, gmScorrimento, colpo];
