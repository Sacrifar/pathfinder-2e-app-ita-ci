# Divinità: descrizione lunga rimossa (correzione del coordinatore)

Esito: fatto. La descrizione lunga non appare in nessuna lingua.
- `DeityBrowser.tsx`: tolti stato, caricamento e blocco `deity-description`.
- `ContentBrowser.tsx`: tolti stato e caricamento; per le divinità il testo è '' e il `<p>` non si rende (nessun titolo/spazio vuoto).
- `deities.ts`: rimossa `loadDeityDescriptions` (e l'import dinamico).
- `src/data/deityDescriptions.json` cancellato con `rm` (non più importato da nessuno).
- La ricerca testuale non cercava nelle descrizioni (in browse `description: ''`): nulla da cambiare.
- Nessun CSS toccato (resta la classe `.deity-description` ora inutilizzata nei CSS: pulizia fuori ambito).

`scripts/generate-deities.mjs`: tolti scrittura di `deityDescriptions.json`, estrazione `intro` e `descriptions` (servivano solo a quello). Non rilanciato; `node --check` ok.

Test: `src/data/deityDescription.test.ts` (verifica che loader e funzione non esistano più). `npx tsc -b` 0, eslint 0 errori. Nessun test DOM (i componenti non ne hanno).

## Da ricontrollare nel browser (1440 e 375 px, it e en)
- Selettore divinità della scheda e /browse/deities: in nessuna lingua compare testo descrittivo, nessuno spazio vuoto sotto edicts/anathema.
