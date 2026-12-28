// Dati di gioco per test e audit (fase 8): il loader non importa piu' il blob, lo legge da gameDataStore. In produzione lo carica
// loadGameData() (asincrona, src/data/gameDataLoader.ts); qui import statico + setGameData SINCRONO (nessun await), idempotente:
// il blob e il modulo dello store restano in cache nel worker (isolate:false), quindi costa solo la prima volta.
// Un test che importa il loader senza questo setup avrebbe GameDataNotReadyError invece di `[]`.
// Importato da src/testSetup.ts, src/audit/setup.ts e da vitest.isolated.config.ts (setupFiles; li' non ci sono le traduzioni).
import { data } from './data/generated/pf2e-data.generated.js';
import { setGameData } from './data/gameDataStore';
import { en } from './i18n/en';
import { it } from './i18n/it';
import { registerDictionary } from './i18n/dictionaries';

setGameData(data);

// Dizionari UI (avvio leggero, passo 2): in produzione si caricano su richiesta (src/i18n/dictionaries.ts); nei test sono registrati
// in modo sincrono, cosi' il primo render del LanguageProvider resta sincrono come prima.
registerDictionary('en', en);
registerDictionary('it', it);
