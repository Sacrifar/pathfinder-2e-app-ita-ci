// Audit harnesses write their raw JSON here (gitignored); see docs/EFFECTS-AUDIT.md.
import { mkdirSync } from 'fs';
// Dati di gioco (fase 8): impostati in modo sincrono, vedi src/gameDataTestSetup.ts
import '../gameDataTestSetup';
import { loadContentTranslations } from '../data/i18n';

// Traduzioni italiane dei contenuti prima di ogni file, come in src/testSetup.ts: i loader fissano nameIt/descriptionIt alla prima chiamata e con
// isolate:false la cache resta nel processo. Un file che li chiama senza le traduzioni lascerebbe i dati solo in inglese a chi gira dopo, e
// l'esito dipenderebbe da quali file condividono il processo. Nessun audit ha bisogno dei dati senza traduzioni. `vi.resetModules()` non le
// toglie (le mappe stanno su globalThis, data/i18n/index.ts): serve solo a ricostruire le cache dei loader, come in testoIt.
await loadContentTranslations();

mkdirSync(process.env.AUDIT_OUT ?? 'audit-out', { recursive: true });
