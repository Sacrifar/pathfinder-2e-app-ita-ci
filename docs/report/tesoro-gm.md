# Tesoro del GM

## Esito
Fatto (da provare in browser con login). Commit sul branch `claude/infallible-babbage-cd5a6d`, nessun push.

## File e comportamento
- Nuova scheda **Tesoro** (4ª linguetta del pannello GM, `GMSessionManager.tsx`) = `src/components/desktop/GMTreasurePanel.tsx`.
- **Monete**: un campo per mp/mo/ma/mr, destinatari (tutti i connessi di default, deselezionabili, max 15 per le `exists()` delle regole), due modi: «per ogni destinatario» o «dividi in parti uguali» (parti in rame, resto mostrato e spiegato, non consegnato). Anteprima «a testa / totale / resto». Consegna con `sendSessionCoinGifts` (già esistente: batch atomico, id `coin_<id>` deterministico, ritentare lo stesso invio con lo stesso id non raddoppia). Il giocatore le riceve già cambiate nei tagli più grandi (`cpToCoins`): 50 ma arrivano come 5 mo.
- **Oggetti**: ricerca bilingue (nome EN o IT, senza accenti, per parti) su armi, armature, scudi, equipaggiamento dei dati (`src/utils/treasureItems.ts`) oppure scelta dalla libreria oggetti del GM; quantità; un giocatore. Consegna con `sendSessionGift` (già esistente): l'oggetto entra nell'inventario (non indossato, senza contenitore).
- **Riepilogo**: registro per sessione in `localStorage` del GM (`pf2e-gm-treasure-<codice>`), scritto solo dopo consegna confermata; totale in mo, confronto con il tesoro per livello (`src/data/treasureByLevel.ts`, livello e n. giocatori modificabili). Oggetti senza prezzo contano 0 e sono segnalati. Per PG oltre/sotto il quarto si aggiunge/toglie la sola valuta per PG aggiuntivo (gli oggetti extra non sono stimati).
- **Regole** (`firestore.rules`): nuovo `allow create` su `members/{uid}/gifts/{id}` per il GM con la forma dei doni di monete (`coin_…`, `copper` 1..100000000, `fromUid` = GM). Il GM non ha un documento membro, quindi la regola dei doni tra membri non lo copriva. Ricezione/cancellazione/ritentativo usano le regole esistenti. Gli oggetti non hanno bisogno di regole nuove (`item is map`).
- Giocatore: **nessun codice nuovo**. I doni si applicano da soli con un avviso (`SessionQueue`), come per gli effetti: non c'è un pulsante «accetta». Idempotenza garantita dalle ricevute `receivedSessionGiftIds`.
- Testi: `gm.tabTreasure`, `gm.treasure.*` in `it.ts` ed `en.ts`.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/treasure.test.ts src/components/desktop/GMTreasurePanel.test.tsx`: 18 verdi.
- `npx vitest run --config vitest.isolated.config.ts src/services/gmSessionCoinGifts.test.ts`: 7 verdi (aggiunto il caso «il GM manda»).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base main --allow … --audit`: vedi sotto (esito nel messaggio al coordinatore).

## Revisione del coordinatore (alta 1, medie 3, basse 5)
1. ALTA: `perExtraPcGp` era sbagliata a tutti i livelli. Ora la tabella (totale, valuta, valuta per PG aggiuntivo, 20 livelli) è estratta da `src/data/pf2e/journals/gm-screen.json` (pagina «Treasure», tabella «Party Treasure by Level»), citata nel commento di `treasureByLevel.ts`; tolti `TREASURE_VERIFIED_LEVELS` e l'avviso «da ricontrollare». Il test confronta tutte e tre le colonne con i valori attesi; livello 3 con 3 giocatori = 470 mo.
2. MEDIA: livello 7 `currencyGp` 750 → 720 (stessa fonte).
3. MEDIA: id di ritentativo ora per destinatario e importo (`uid|rame`), persistito in `localStorage` (`pf2e-gm-treasure-pending-<codice>`) finché l'invio non è confermato; nuovo `sendSessionCoinGiftsWithIds` (un `coin_<id>` per destinatario; `sendSessionCoinGifts` resta com'era per la vendita). Ritentativo con un destinatario uscito o pannello rimontato riusa gli id di chi resta. Le regole accettano già ogni id (`coin_[A-Za-z0-9-]{8,64}`). Resta fuori: gli OGGETTI usano id automatici di Firestore, quindi un timeout arrivato davvero seguito da un nuovo invio può duplicare l'oggetto (non richiesto, da decidere).
4. MEDIA: `catalogEntryToEquipped` passa da `withBaseRunes` (armi/armature/scudi con rune proprie) e copia le `baseRunes` dell'equipaggiamento in `runes`, come l'aggiunta normale.
5. BASSE: registro con il livello del gruppo al momento del dono, confronto solo sul livello scelto, pulsante «Azzera il registro»; livello vero delle armi; una voce per id (equipaggiamento prima di armi/armature/scudi); `style` inline → classi in `gm-item-library.css`; niente `role="status"` su anteprima e stato del confronto (restano sugli esiti di invio); il previsto dice «N giocatori».

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `src/styles/gm-item-library.css` (stesso gruppo GM del dono di oggetti; importato anche da `GMTreasurePanel`, regola 7).
- Elementi toccati: `.gm-treasure fieldset` (`min-width: 0`), `.gm-treasure-results` (reset lista: `list-style: none; padding: 0; margin: 8px 0`, identico al vecchio `style` inline) nella linguetta «Tesoro» del pannello GM.
- Larghezze 1440 / 375 non misurate (la linguetta richiede una sessione con login): la lista ha esattamente gli stessi valori di prima; `min-width: 0` sui fieldset può solo ridurre la larghezza minima. Voce in «Da ricontrollare nel browser con login».

## Da ricontrollare nel browser con login
1. **Prima di tutto: deployare `firestore.rules`** (regola GM sulle monete). Senza, le monete del GM danno permission-denied (il pannello mostra l'errore e non scrive il riepilogo).
2. Con due account (GM + giocatore): GM → Tesoro → 10 mo «dividi» fra 3: ognuno riceve 3 mo 3 ma 3 mr, il GM vede resto 1 mr; il giocatore vede l'avviso «Monete ricevute» e la scheda ha le monete in più, una volta sola anche ricaricando.
3. Oggetto dal catalogo (cercare «spada» e «longsword»): compare nell'inventario del giocatore, quantità giusta.
4. Linguetta Tesoro a 375 e 1440 px: nessuno scroll orizzontale, 4 linguette della barra su una riga (il testo «Libreria oggetti» può andare a capo), campi leggibili.
5. Riepilogo: dopo aver dato 100 mo cambia «Dato finora», livello/giocatori cambiano il previsto.
6. Il riepilogo è solo del dispositivo del GM che ha consegnato: da un altro dispositivo parte da zero.

## Non verificato
- Regole Firestore: nessun harness di test delle regole nel repo (nessun `rules-unit-testing`); la regola nuova è solo rilettura, non provata.
- Nessuna prova in browser (richiede due account).
- (Sostituito dalla revisione, vedi «Revisione del coordinatore») La tabella ora è letta dai dati Foundry, non più a memoria.
- DOM test con DOM finto (`fakeReactRoot`): niente misura vera della larghezza.

## Decisioni richieste
- «Accettazione»: i doni si applicano in automatico con avviso, come gli effetti, senza pulsante di conferma. Se serve un «Accetta/Rifiuta» è un lavoro a parte (cambia `SessionQueue` e il flusso di cancellazione).
- Riepilogo solo locale al dispositivo del GM (Firestore cancella i doni alla consegna). Un `gmState/treasure` condiviso richiederebbe un'altra regola.
- Nessuna aperta sul ritentativo degli oggetti (vedi «Oggetti con id stabile»).

## Oggetti con id stabile
`sendSessionGift(code, uid, item, giftId?)`: con `giftId` (`gm-item-<uuid>`, per destinatario+oggetto+quantità, persistito in `localStorage` come per le monete fino a conferma) il documento ha id deterministico; al rinvio, se esiste già non si riscrive (le regole non permettono di aggiornare un dono di oggetti), se il giocatore l'ha già applicato e cancellato lo riconosce dalla ricevuta con quell'id. Nessuna modifica alle regole (l'id dei doni di oggetti non ha vincoli di forma, `data.id == id` è rispettato). Test: `gmSessionEffectGifts.test.ts` (rinvio dopo timeout) e pannello (stesso id a pannello rimontato). Limite residuo: se la prima scrittura arriva DOPO la lettura del rinvio, la scrittura sul documento già esistente verrebbe rifiutata dalle regole (errore visibile, nessun duplicato).

## Advisor
1 consultazione (prima del codice): ha portato a riusare `sendSessionCoinGifts` con una sola regola nuova, id deterministico per ritentativi, riepilogo locale, nessun harness regole, test delle monete GM nel file isolato esistente.

## Lezione nuova / Candidato strumento
- Candidato strumento: tabelle dei manuali che sono immagini (Party Treasure by Level) → un controllo/elenco dei dati di manuale non estraibili dai .txt, da inserire a mano con verifica.
