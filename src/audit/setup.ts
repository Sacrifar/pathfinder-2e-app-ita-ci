// Audit harnesses write their raw JSON here (gitignored); see docs/EFFECTS-AUDIT.md.
import { mkdirSync } from 'fs';
// Dati di gioco (fase 8): impostati in modo sincrono, vedi src/gameDataTestSetup.ts
import '../gameDataTestSetup';
import { loadContentTranslations } from '../data/i18n';

// Traduzioni italiane dei contenuti prima di ogni file, come in src/testSetup.ts: i loader fissano nameIt/descriptionIt alla prima chiamata e con
// isolate:false la cache resta nel processo. Un file che li chiama senza le traduzioni lascerebbe i dati solo in inglese a chi gira dopo, e
// l'esito dipenderebbe da quali file condividono il processo. Nessun audit ha bisogno dei dati senza traduzioni: se servisse, il file fa
// vi.resetModules() e importa i moduli dopo (come testoIt)
await loadContentTranslations();

mkdirSync(process.env.AUDIT_OUT ?? 'audit-out', { recursive: true });
