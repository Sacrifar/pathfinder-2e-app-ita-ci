# Effetti L-E5b-2: effetti subiti applicati dal GM

Branch `claude/effetti-LE5b-2` (da `lavoro/effetti-stampa-forme` 668e00da9 + merge di `claude/effetti-LE5b-1`). Esito: il GM trova gli effetti subiti nel tracker («Applica effetto…») e li applica a un PG (regalo con effetto, si accende da solo sulla scheda) o a una creatura (riga nel commento). Test mirati verdi, `tsc -b` 0, eslint pulito. **Le regole Firestore sono modificate ma NON deployate** (le deploya il coordinatore).

## Cosa è cambiato

1. **Selettore GM** (`src/components/desktop/GMEffectApplyPopover.tsx` nuovo, `src/utils/gmEffectApply.ts` nuovo, `GMSessionManager.tsx`, `gm-session.css`, i18n en/it `gm.effectApply.*`): pulsante «Applica effetto…» nella barra del tracker accanto a «+ Creatura» (a icona sotto 768 px). Pannello con ricerca su `getReceivedEffects()` (nome EN/IT, senza accenti), elenco (40 voci, «Altri N: restringi»), grado (se la voce è `rankable`) e scelte (come il picker: `visibleEffectChoices`/`normalizeEffectChoices`), poi un clic sul bersaglio: giocatori (tutti i membri non usciti, anche offline: il regalo aspetta) e creature (righe-mostro, «Lupo (2) · 14» come «Applica a…»). Stato per riga (inviato / aggiunto al commento / non più nel tracker / errore). **Nascosto con `session.gmless`.**
2. **Al PG: gift con `effect`** (`sessionGift.ts`, `sessionGiftDelivery.ts`, `SessionQueue.tsx`, `gmSession.ts` `sendSessionEffectGift`): documento in `members/{uid}/gifts` con `{id, effect: {effectId, rank?, choices?}, fromName, createdAt, updatedAt}`, **nessuna regola nel payload**. Il ricevente (`applyGiftToCharacter`): risolve `effectId` con `getEffectById`, accetta solo voci `received`, riduce grado a `[level, maxRank]` e scelte a quelle valide (`normalizeEffectChoices`), costruisce l'effetto con `createActiveEffect` e lo accende con `activateEffect` con id `gm:<giftId>`. Idempotente due volte: l'id dell'istanza e la ricevuta in `receivedSessionGiftIds` (se il giocatore lo toglie, una riconsegna non lo rimette). Forma sconosciuta, `effectId` ignoto, effetto non «subito», `item` + `effect` insieme: `sessionGiftKind` → `ignored`, `receiveSessionGift` risponde `null` (nessuna scheda toccata, nessuna ricevuta) e `SessionQueue` cancella il regalo senza banner d'errore (prima un regalo senza `item` faceva `TypeError` in ciclo). Banner «Effetto applicato dal GM: <nome> (GM → PG)».
3. **Alla creatura: nota** (`gmCombatantStats.ts`): nuova `StatsOp` `note-append` + `appendToNote`, applicata al valore letto al momento della scrittura (due applicazioni in parallelo si sommano, serializzate da `enqueueStats`). Riga «Effetto: <nome localizzato> », unita al commento con « · »; nessun doppione (confronto senza maiuscole); tetto 200 (`MAX_NOTE_LENGTH`): il commento del GM non si taglia mai, si taglia la riga aggiunta (finisce con «…», niente mezza coppia surrogata); se non c'è posto per almeno 4 caratteri, non cambia nulla.
4. **`firestore.rules`** (`gifts` create del GM): `hasOnly(['id','item','effect','fromName','createdAt','updatedAt'])` e **esattamente uno** tra `item` (map) ed `effect` (map con solo `effectId` string 1..64, `rank` int 0..30 opzionale, `choices` map ≤ 20 opzionale). Le altre regole dei gift (monete, read, delete, update) non toccate.

## Decisioni prese (da cambiare se non vanno)

- Solo gli effetti con flag `received` sono applicabili da un regalo (un buff mandato a mano a un client è ignorato): il regalo è «effetto subito».
- Niente durata/round nel regalo (l'effetto resta finché il PG non lo toglie, come l'attivazione a mano).
- Etichetta nel commento: «Effetto: <nome>» (EN «Effect: …»), senza grado.
- Gli effetti applicati a una creatura sono solo testo nel commento (il tracker non ha effetti attivi: ha condizioni e commento).

## Non toccato (come da brief)

`effect-library.json`, `effectLibrary.ts`, `effectSuggestions.ts`, `EffectLibraryPicker.tsx`. Nessun cambio necessario lì: `getReceivedEffects()` bastava.

## Test

- `sessionGiftEffect.test.ts` (nuovo, 10): payload valido → una volta sola (anche dopo salvataggio/migrazione), id `gm:<id>`, ricevuta; effetto tolto + riconsegna → non torna; due regali = due effetti; id ignoto, non «subito», payload con `rules` estranee (ignorate), grado e scelte fuori limite, forme sconosciute: ignorati.
- `sessionGiftDelivery.test.ts` (+2): effetto consegnato una volta anche ricevuto due volte; id ignoto/forma ignota → `null`, nessuna scheda toccata, nessun salvataggio né evento.
- `gmSessionEffectGifts.test.ts` (nuovo, 4): documento scritto con soli campi ammessi, niente grado/scelte vuoti né campi estranei, errore di autenticazione, rifiuto propagato.
- `gmCombatantStats.test.ts` (+4) e `gmSession.test.ts` (+1): `note-append` (separatore, doppione, troncamento sicuro, due applicazioni in parallelo).
- `gmEffectApply.test.ts` (nuovo) e `GMEffectApplyPopover.test.tsx` (nuovo, 4): ricerca, payload, scrittura giocatore/creatura, errore sulla riga.
- **Regole Firestore: nel progetto non ci sono test né emulatore** (nessun test importa `firestore.rules`): non verificate automaticamente. Da provare dopo il deploy con login GM (vedi sotto).

## Comandi eseguiti

`npm install`, `npm run generate:pf2e-data`; `npx vitest run` sui file toccati e collegati (gift, gmSession*, gmCombatantStats, allyEffects, i18n, SessionPanel, GMSessionManager.memberActions); `npx tsc -b` (0 errori); `npx eslint` sui file toccati (pulito). `gmSession.test.ts` e il nuovo `gmSessionEffectGifts.test.ts` vanno in «Hook timed out» se lanciati insieme a molti file: passano da soli con `--hookTimeout=90000` (lezione aggiunta).

## Non verificato

- Browser: non provato (serve login GM + giocatore su due browser; il login vive sui dev server del coordinatore).
- Regole Firestore (vedi sopra) e consegna reale GM → PG su sessione viva.
- Layout del pannello su schermo stretto/mobile (CSS scritto sul modello di «+ Creatura», non visto).

## Da ricontrollare nel browser (login GM + giocatore, dopo il deploy delle regole)

1. GM, sessione con giocatore collegato: «Applica effetto…» → cerca «Stumbling» → scegli → clic sul PG → riga «Inviato al giocatore». Sul browser del PG: banner «Effetto applicato dal GM», effetto attivo nella scheda (Atletica −2), una sola volta anche ricaricando la pagina o riaprendo la sessione.
2. GM: effetto con grado/scelte (se ce n'è tra i 34) → il PG lo riceve con grado e scelta fatti dal GM.
3. GM: stesso effetto su una creatura → commento della riga «… · Effetto: Maledizione dell'inciampo»; applicarne un secondo si aggiunge; lo stesso due volte non si duplica; commento lungo non sfora 200.
4. Sessione senza GM (gmless): il pulsante «Applica effetto…» non c'è.
5. PG che toglie l'effetto: non ricompare (regalo già cancellato; ricevuta).
6. Mobile (< 768 px) del GM: il pulsante è a icona, il pannello a tutta larghezza, i bersagli sono ≥ 40 px.
7. Rifiuto delle regole: dopo il deploy un regalo-oggetto del GM (già esistente) continua a funzionare (stessa regola, esteso solo con `effect`).

## Ritocchi (revisione pf2e-reviewer, 2026-11-16)

1. **Regali `item`** (`sessionGift.ts`): `sessionGiftKind` torna a ricevere come «item» ogni `item` che sia un oggetto, anche senza `name` (stesso esito di prima del lotto: arriva nell'equipaggiamento). Solo un `item` non-oggetto (stringa, null) resta «ignored». Ogni regalo ignorato ora lascia un `console.warn` con l'id (`sessionGiftDelivery.ts`); il banner usa `item?.name ?? ''`. Test: item senza name non scartato (`sessionGiftEffect.test.ts`).
2. **Note-append** (`gmCombatantStats.ts`): doppione = riga intera (commento diviso su « · »), uguale ignorando le maiuscole, alla riga o a una delle `alternatives` dell'operazione. Scelta: l'effetto si riconosce per entrambe le rese EN/IT (`effectNoteLines` in `gmEffectApply.ts`: riga nella lingua del GM + resa nell'altra lingua come alternativa, prefissi presi da `en`/`it`, non da `t()`), invece di una forma fissa in una lingua: così il GM italiano continua a leggere «Effetto: Maledizione…» e non si somma nulla. Il confronto case-insensitive resta come nel test di prima. Test: «X» si aggiunge con «X Curse» già presente; EN poi IT (e viceversa) = una sola riga.
3. **Popover** (`GMEffectApplyPopover.tsx`): l'effetto scelto si trova per id su tutto il catalogo (`all`), non sull'elenco filtrato: cambiare la ricerca non lo deseleziona. Test aggiunto.
4. **`sessionGiftEffect.test.ts`**: tolti gli `if (rankable)`/`if (withChoices)` (ora `expect(...).toBeDefined()`), tetto confrontato con `effectMaxRank` invece di 10.

Verifiche: test mirati (sessionGift*, sessionGiftDelivery, gmCombatantStats, GMEffectApplyPopover, gmEffectApply: 84 verdi; `gmSession*`: 13 file / 212 verdi con `--hookTimeout=90000`), `tsc -b` 0 errori, eslint sui file toccati 0, `check:delegato --base lavoro/effetti-stampa-forme` VERDE (avviso `style={{` in `SessionQueue.tsx` preesistente al ritocco).

### Limiti (accettati senza codice)

- `effectId` assente nel catalogo del giocatore → scartato in silenzio (con `console.warn`) mentre il GM vede «Inviato».
- Client vecchi che ricevono un gift con `effect` → banner d'errore in loop finché non si aggiornano: regole Firestore e app vanno pubblicate insieme.
- `note-append` senza transazione, come per i punti ferita.
- Una riga di commento che il troncamento ha accorciato («…») non è più uguale alla riga intera: riapplicare lo stesso effetto a un commento già al limite può aggiungerne un'altra copia troncata.
