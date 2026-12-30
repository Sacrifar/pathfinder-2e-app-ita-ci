# Secondo giro

## Esito
Corretti B980–B985 su `claude/codex-z3sch`, base `0f1404d12`. Nessun commit, push o PR.

## File e comportamento
- B980. `customEffects` ricostruisce attive e sospese per posizione nell'istanza. Spunta anche in `ActiveConditions` su computer. Un contatore comune, fermo se tutte le righe sono spente. A zero si può ancora premere + come per un bonus normale.
- B981. `sheetCharacterActions`, `customBuffLibrary` e `turnEffects` conservano in Buff e customBuffs[] i campi facoltativi initialDuration e seenTurn. Soglia 10 round dopo inizio o fine turno, ultimo round anche senza turno per i brevi. Durate iniziali più lunghe restano. Vecchi bonus senza durata iniziale come prima. Player Core p. 435 per il conto a inizio turno, decisione del progetto per la chiusura dell'incontro.

- B982. `conditionModifiers` consuma 4800 round. Lette le 43 descrizioni del catalogo generato e il Player Core pp. 442–447. Spaventato «at the end of each of your turns, the value of your frightened condition decreases by 1». Stordito «reduce your stunned value by the number of actions you lost». Resta una durata esplicita più lunga per i round residui. Senza termine certo restano anche Nauseato, In Fuga e Danno Persistente (p. 445, durata decisa dal GM). Le fonti attive continuano a concedere condizioni.
- B983. `longRest` e `RestModal` usano PF attuali e massimi delle carte, solo da 1 PF in su. Player Core p. 439, Costituzione (minimo 1) × livello per l'animale, livello per il famiglio su indicazione del coordinatore. Fast Recovery «You regain twice as many Hit Points from resting» e Hillock Halfling «add your level to the Hit Points regained» riguardano il padrone. Nessuna cura a evocazioni ed eidolon.
- B984. `classResources` ripristina le risorse Per incontro e le loro spese nascoste. Bloodline Conduit «Frequency once per minute» mantiene Reset incontro. Nessuna modifica alle risorse manuali o del giorno.
- B985. `sheetCharacterActions` confronta e aggiorna la copia più alta (Player Core p. 447). Le durate indipendenti restano.

## Test visti rossi prima del fix
`customBuffLibrary.test.ts` › sospende solo la CA, zero round, Fine incontro dopo un turno, durata iniziale di 12 round. Poi 59 verdi su 5 file.
`CharacterSheetPage.gestiScheda.dom.test.tsx` › riposo e condizioni, recupero dei compagni, risorse a Fine incontro e aggiunta con id e slug. `conditionModifiers.test.ts` › durata esplicita. `turnEffects.test.ts` › sole risorse per incontro. Giro di critica in `customBuffLibrary.test.ts` › Velocità, cambio livello e carta condizionata. Il test esistente di `RestModal.test.tsx` ha trovato un famiglio senza dati, ora considerato a PF pieni come sulla carta.

## Comandi eseguiti
- Vitest mirato, senza cache e massimo due fork. Su 58 file, 4541 prove verdi e 32 escluse, un rosso sul famiglio e due file senza `fast-check`. Dopo la correzione, rieseguiti quei tre e altri due, 49 verdi. Le due dipendenze di test mancanti sono state risolte in sola lettura dal worktree vicino tramite alias temporaneo (fast-check 5.0.1, pure-rand 8.4.2 come da lockfile).
- TypeScript mirato sui 17 file e dipendenze (ES2022, DOM, DOM.Iterable) e `git diff --check` verdi. ESLint senza errori, due avvisi preesistenti (Fast Refresh e BonusType).
- Audit mirati `testoIt` e `testoItEn` verdi, 17 prove superate e 4 escluse.
- Chromium locale, fixture A-guerriero-rune-incorporate-L5 con modello doppio, condizioni, risorse e famiglio ferito. A 1440 in italiano e 375 in inglese verificate le due carte dopo la pausa e la ricarica, Benedizione e modello dopo il turno e Fine incontro, riepilogo e salvataggio dei PF del famiglio (3 → 8 / 25) e delle condizioni. Nessun CSS modificato.

Altri lettori controllati: `MobileBuffCards`, `getCustomSpeedModifiers`, `BuffBrowser`, `useTurnEffects`, `TurnControls`, `ResourcesPanel`, `getEffectiveConditions`, `PetsPanel`, `getSessionMinions`, migrazione e ricalcolo.

## Checklist
1. Sì, rossi sopra. Le prove aggiuntive delle spunte sulla pagina sono successive al test rosso sul ricalcolo.
2. Sì, riuso etichette IT/EN.
3. Sì, Lupo e Wolf verificati.
4. Sì, id e slug della condizione.
5. Sì, discesa e risalita con carta spenta.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, inventario invariato.
8. Sì, computer e telefono con riapertura.
9. Sì, una cura per carta e una sola applicazione della Velocità.
10. Sì, verificati diff e registro.
11. Sì, riferimenti sopra.
12. Sì, tre casi aggiuntivi corretti.
13. Non applicabile, nessuna estensione a talenti.
14. Sì, test vicini e lettori, incluse fixture QA.
15. Sì, lettori elencati sopra.
16. Sì, chiavi per istanza e posizione, condizioni doppie su vecchia scheda.

## Non verificato
`test:guardie` non avviato, altri processi Node attivi e accesso a Win32_Process negato. `check:delegato` non eseguito perché non passa `--no-cache` e la cache del worktree non è scrivibile. Verifiche mirate separate. Nessuna suite completa, build, CI o app pubblicata.

## Lezione nuova
`docs/lezioni/dev-server-browser.md` — cache di Vite nello scratchpad in caso di EPERM.
