# Fase «Seguiti avviso» (2026-11-17/18)

Sezioni spostate da `docs/HANDOFF.md` alla chiusura della fase (testo invariato), più la chiusura.

**FASE CORRENTE «Seguiti avviso» (Coord-B, 2026-11-17, ok utente)**, branch `lavoro/seguiti` da main 31f5c4eaf. IN CORSO in parallelo (file disgiunti): B556 a riserva-b3 `local_98d8fb6f` (branch `lavoro/b556`, StorageErrorNotice.tsx/CSS: spazio in fondo al contenuto pari all'altezza dell'avviso, prova browser 1440/1024/375); B557 a riserva-b5 `local_c8735a69` (branch `lavoro/b557`, characterExport.ts). DECISIONE da riportare: nome file export `pf2e-<nome ripulito, max 40>-<id8>.json`, senza nome → `pf2e-character-<id8>.json`. Area persistenza (6 regressioni nella fase Affidabilità): pf2e-reviewer obbligatorio su entrambi i diff prima dell'unione.

1. Chiudere «Seguiti avviso» (B557 unito dopo pf2e-reviewer OK; B556 3cd7ed40e: la revisione ha trovato `.main-content-area` scoperto con piano nascosto e `.skills-list` troppo largo (modali Oracle/Rogue): correttivo 5933c7f37 (main-content-area, impulse-panel, gear/details min-height, selettore ristretto); seconda revisione: doppio spazio su Impulsi e Incantesimi con doppio scroll → correttivo 2 a riserva-b3 con principio «uno spazio solo, sull'elemento che scorre davvero» e script scripts/qa/b556-check.mjs su tutte le tab; seguito: pulsante «Mostra/Nascondi piano» coperto in parte).

## Chiusura (Coord-B, 2026-11-18)

- B557 (e1a39d6bc, riserva-b5): `buildCharacterExportFilename`, pf2e-reviewer OK al primo giro. Id vuoto → `noid` (scelta del delegato).
- B556 (3cd7ed40e + 5933c7f37 + 7dfae63b1, riserva-b3): `--storage-notice-h` + `data-storage-notice` su `<html>` dal componente (ResizeObserver), ::after una sola volta sull'elemento che scorre. Tre revisioni pf2e-reviewer: la terza OK. Prova browser: `scripts/qa/b556-check.mjs` (3 PG × 1440×900/1200 × piano visibile/nascosto × avviso ridotto/espanso + 375×812): 0 KO, 27 N/D (a 900 px di altezza con avviso espanso l'area scorrevole del PG L18 è più bassa dell'avviso).
- Verifiche integrate su befd4a879: tsc 0, lint 0 errori (150 warning), test:all 766 file/10891 test + isolati 7/69.
- Regressioni della fase (layout-desktop): 3 (B561-B563), tutte introdotte dai correttivi di B556 e prese dalla revisione prima dell'unione. Scelta (punto 4): per i fix di layout la prova con lo script browser su tutte le tab (`scripts/qa/b556-check.mjs` o simile) è obbligatoria nel brief fin dal primo giro, non solo screenshot dei casi del bug.
- Non verificato: download reale nel browser (B557); 1024 px e modali Rogue/Oracle reali dopo i correttivi (coperti da test e revisione); PwaUpdateNotice insieme all'avviso.
