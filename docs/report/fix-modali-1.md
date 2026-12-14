# fix-modali-1: tre difetti delle finestre sopra la carta del servitore

## Esito

Fatto, tutti e tre i punti. Branch `claude/fix-modali-1`, base `origin/lavoro/migliorie-6` (`50f8cb198`).

| Punto | Commit |
|---|---|
| 1. Esc chiude solo la finestra in cima | `bb8db516e` |
| 2. Niente voce orfana nella cronologia | `a2733ef8a` |
| 3. Lo swipe dentro una finestra non cambia tab | `20031a440` |

## Correttivo dopo le due revisioni (Codex e revisore Claude)

Classe A = corretta qui. Classe B = rimandata. **Unica voce aperta: il rilievo 4, parte B.** Il rilievo 1 è stato riprodotto con un test DOM sui pannelli veri (finestre in linea, stile `position: fixed`), non in un browser: la prova a 375 è la ricetta 10.

| N. | Gravità | Vero? | Prova | Classe e correzione |
|---|---|---|---|---|
| 1. Swipe nelle finestre in linea | media | **vero** (cinque finestre; il revisore non le aveva viste, e nemmeno io) | cinque test rossi con i pannelli veri: compagno, abilità del famiglio, risorsa, formula, progetto | A: lo swipe non parte in un elemento `position: fixed` (`4c059d2bd`) |
| 2. Esc prima che il focus entri | media | **vero** per «+ Effetto»; «+ Condizione» mette subito il focus nella ricerca (con tastiera) | test rosso: la finestra di classe si chiudeva | A: il tasto premuto sul pulsante che ha aperto la finestra in cima la chiude (`bebc7ff2a`) |
| 3. Condizioni non raggiungibili da tastiera | media | **vero** (preesistente, ma il file è della PR) | due test rossi (Invio, Spazio) | A: righe con `role="button"`, Tab, Invio/Spazio, `aria-current` (`180d1f6ff`) |
| 4. Cronologia finta sincrona | bassa | **vero** | `useBackToClose.ts`, `release`: confronta il marcatore corrente, che nel browser cambia solo al `popstate` | A per il test (la finta arretra al `popstate`). **B** per l'hook: due rilasci prima del `popstate` lasciano una voce orfana; è preesistente, `useBackToClose.ts` non è toccato dalla PR ed è condiviso da tutte le finestre; serve che due finestre si chiudano entro pochi millisecondi |
| 5. Il teardown nasconde voci rimaste | bassa | **vero** | il `reset()` precedeva il controllo del test dopo | A: profondità letta dopo lo smontaggio, prima del `reset` |
| 6. `IS_REACT_ACT_ENVIRONMENT` lasciato nel worker | bassa | **vero** (è l'uso di molti test DOM) | riga 16 del file | A nel file nuovo: ripristinato in `afterAll`. Nessun test dedicato: non è osservabile dal file stesso |
| 7. Swipe controllato solo alla fine | bassa | **vero** | il test non guardava tra `touchmove` e `touchend` | A: controllata la trasformazione di `.mobile-sheet-track` a dito giù |
| 8 = B1. × di «+ Effetto» senza nome | bassa | **vero** (preesistente) | test rosso | A: `aria-label` «Chiudi» |
| 9. Nome con `$&` | bassa | **vero** | test rosso: «Effetto su Lupo {name}» | A: sostituzione con funzione, titolo e nome accessibile |
| 10. Test di aggiunta troppo debole | bassa | **vero** | controllava solo che ci fosse una riga | A: sceglie «Spaventato» e verifica «Spaventato 1» |
| C1. Nota in ARCHITETTURA | cosmetica | **vero** | l'ordine dei listener conta | A: precisata; aggiunta la riga sullo swipe |

## File e comportamento

- `src/hooks/useEscapeToClose.ts` (**hook condiviso**): quando il gestore di pagina chiude la finestra in cima, ora chiama `preventDefault()`. Le finestre sotto con un ascolto proprio (finestra di dettaglio, scelta talenti) non si chiudono più, ovunque sia il focus, anche sul body. **Vale per ogni finestra con × aperta sopra una di queste**, non solo per il servitore.
- `src/hooks/useEscapeToClose.ts`, secondo cambio (correttivo): un tasto premuto sul pulsante che ha aperto la finestra in cima chiude quella finestra, anche se il focus non ci è ancora entrato. Negli altri casi un tasto premuto in un overlay sottostante resta a quell'overlay, come prima.
- `src/components/desktop/ConditionBrowser.tsx` e la finestra «+ Effetto» in `MinionEffects.tsx`: `role="dialog"`, `aria-modal`, `aria-label`. «+ Effetto» aveva lo stesso buco del browser delle condizioni.
- `ConditionBrowser`, righe della lista: si raggiungono con Tab e si scelgono con Invio o Spazio. Vale ovunque si apre il browser: servitore, scheda, tracker GM. Su touch il focus iniziale ora va alla prima riga e non più alla × (dal codice di `focusIntoOverlay`, non visto in un browser).
- `src/components/desktop/MinionEffects.tsx`: `useBackToClose` solo per la finestra «+ Effetto»; il browser delle condizioni ha già il suo.
- `src/components/mobile/MobileCharacterSheet.tsx` (`onSwipeStart`, `isInWindow`): il tocco non avvia lo swipe se nasce fuori dal riquadro della scheda (finestra portata sul body), in un overlay o in un elemento `position: fixed` (le finestre in linea di Compagni ed Equipaggiamento). A larghezza telefono nessun contenuto normale delle linguette è `fixed`: il pannello dell'iniziativa lì è `static`.

Due cose non coincidevano con il brief:
- Il solo `role="dialog"` non bastava per il punto 1: dopo un clic su una riga della lista (un `div`) il focus va sul body e la finestra di classe si chiudeva lo stesso.
- Al punto 2, «Indietro» con la finestra aperta funzionava già. Il difetto compare chiudendola dall'interfaccia (× o «Aggiungi»): il «Indietro» successivo non faceva niente.

**Altri lettori controllati** di `defaultPrevented` su Esc (in `components` e `hooks`; in `pages`, `contexts`, `utils` e `services` non ce ne sono altri): `DetailModal`, `FeatBrowser` (ha una sola ×: ora si chiude una volta sola), `GMQuickLookup` (la tendina della ricerca resta aperta se Esc ha chiuso una finestra), `GMCheatSheet` (non ha `.modal-close`, il gestore di pagina non lo tocca). Le finestre di Ranger, Druido, Comandante, Campione e Inventore sono tutte `DetailModal`, senza un ascolto di Esc proprio.

**Effetto di `aria-modal`:** con il browser delle condizioni (o «+ Effetto») aperto, il tasto `/` del GM non porta più il focus alla ricerca rapida (`GMQuickLookup` lo sospende quando c'è un dialogo modale), come per le altre finestre modali.

## Regole e casi limite

Nessuna regola di gioco toccata. Tabella: 26 casi, 22 rossi prima del fix, 4 di controllo verdi anche prima. Sotto, i 16 del primo giro; i 10 del correttivo sono nella tabella dei rilievi.

| Caso | Prima | Dopo |
|---|---|---|
| Esc dal campo di ricerca e dal body, browser condizioni (2) | rosso | verde |
| Esc dalla × e dal body, «+ Effetto» (2) | rosso | verde |
| Le due finestre sono dialoghi modali, senza il gestore di pagina (2) | rosso | verde |
| × sul browser condizioni, poi un solo «Indietro» chiude la finestra di classe | rosso | verde |
| Condizione aggiunta: cronologia come prima | rosso | verde |
| × su «+ Effetto», poi «Indietro» | verde | verde |
| «Indietro» a finestra aperta, poi ancora (2) | verde | verde |
| Swipe su finestra sul body (con e senza classe), in linea, finestra PF (4) | rosso | verde |
| Swipe sulla pagina: cambia tab | verde | verde |

## Test visti rossi prima del fix

- `src/components/desktop/MinionEffects.windows.dom.test.tsx` (nuovo): 8 rossi su 11, cioè i sei casi di «Esc closes the window on top only», «condition window closed with ×…» e «a condition added from the window…».
- `src/components/mobile/MobileCharacterSheet.nav.dom.test.tsx` › «uno swipe dentro una finestra non cambia tab»: «portal», «bare», «inline», «hp».
- Correttivo, stesso file di swipe (5): «aggiunta di un compagno», «abilità del famiglio», «nuova risorsa», «nuova formula», «nuovo progetto».
- Correttivo, `MinionEffects.windows.dom.test.tsx` (5): «effect window, Esc before the focus has moved into it», «chosen with «Enter»», «chosen with « »», «the × of the effects window is named «Chiudi»», «keeps a name with «$&»».

## Comandi eseguiti

- `npm run generate:pf2e-data`: ok.
- `npx vitest run` sui file pertinenti (cartella `mobile`, hook di Esc e Indietro, finestre toccate, `GameDataGate`, `ShareQrModal`, `GM*`, `FeatBrowser*`, `modalFocus`, `keyboardControls`), `maxForks=2`: 44 file, 485 test verdi.
- Dopo l'ultima modifica al test: `MinionEffects*` e `classiCondiviseModali`, 3 file, 144 test verdi.
- Dopo il correttivo: `MinionEffects*`, `ConditionBrowser`, `CombatantConditions*`, `modalFocus`, `keyboardControls`, `BrowserTabOrder`, `PlayerConditionsRow`, hook di Esc, cartella `mobile`: 18 file, 219 test verdi.
- Sull'ultima punta, lo stesso giro del primo più `touchTargets.dom` e `classiCondiviseModali`: 46 file, 633 test verdi.
- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori, 60 avvisi.
- `test:guardie: esito`: **non eseguito, vietato dal brief comune** (lo fa la CI). Lo stesso per `check:delegato`.

## Checklist

1. Test rosso prima del fix: sì (vedi sopra).
2. Stringhe nelle due lingue: n.a., nessun testo nuovo (gli `aria-label` usano chiavi già presenti).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, ricette sotto a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: sì (sotto).
13. Estensione ad altri oggetti: sì, il `preventDefault` vale per tutte le finestre; provato sulle due del servitore.
14. Test di tutta l'area: sì, 44 file.
15. Strade dello stesso dato: sì, i lettori di Esc elencati sopra.
16. Collisioni e doppioni: sì, è il punto 2 (due voci di cronologia per una finestra).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Fixture: `scripts/qa/fixtures/DCP10-ranger-precisione-lupo-L5.json` (Ranger 5 con lupo). Finestra del Ranger: a 1440 si apre dal nome della classe nella barra in alto; a 375 dal pulsante «Privilegi e scelte di classe» (EN «Class features and choices») in «Creazione». Poi linguetta «Compagno» (EN «Companion»).

1. **1440, IT.** Finestra del Ranger › «Compagno» › «+ Condizione», clic su «Spaventato» nella lista (senza aggiungere), premi Esc. Atteso: si chiude solo il browser «Condizioni», la finestra del Ranger resta. Un secondo Esc la chiude.
2. **1440, IT.** Come sopra, ma premi Esc con il cursore nel campo di ricerca appena aperto. Atteso identico.
3. **1440, EN.** «+ Effect», clic sul titolo «Effect for …», Esc. Atteso: si chiude solo «Effect for …», la finestra del Ranger resta.
4. **375, IT.** Finestra del Ranger › «Compagno» › «+ Condizione», chiudi con ×, poi un solo «Indietro» del browser. Atteso: si chiude la finestra del Ranger, la scheda resta.
5. **375, IT.** Come sopra, ma scegli «Spaventato» e «Aggiungi condizione», poi un solo «Indietro». Atteso: si chiude la finestra del Ranger; riaprendola c'è «Spaventato 1».
6. **375, EN.** «+ Condition», «Back» a finestra aperta. Atteso: si chiude solo il browser; un secondo «Back» chiude la finestra del Ranger.
7. **375, IT.** Linguetta «Compagni» della scheda › «+ Condizione» sul lupo, swipe orizzontale sul dettaglio della finestra (verso sinistra, poi verso destra). Atteso: la finestra resta aperta e la linguetta resta «Compagni». Ripeti con «+ Effetto».
8. **375, IT, controllo.** A finestre chiuse, swipe orizzontale sulla linguetta «Compagni». Atteso: passa alla linguetta accanto, come prima.
9. **1440, IT, scheda.** Apri il browser «Condizioni» dal pulsante «Aggiungi condizione» della scheda, poi premi Esc. Atteso: si chiude il browser, nessuna condizione aggiunta. Il browser aperto dal tracker GM non ha una fixture di sessione: vale la ricetta del tracker nel playbook, con lo stesso atteso.

10. **375, IT, finestre in linea.** In ogni riga: swipe orizzontale sul titolo della finestra. Atteso ogni volta: la finestra resta, le scelte restano, la linguetta non cambia.
    - `D-strega-famiglio-L5`, «Compagni» › «+ Aggiungi famiglio o compagno», scegli un tipo.
    - `D-strega-famiglio-L5`, «Compagni» › «Modifica» sul famiglio Mimì (abilità del famiglio).
    - `D-strega-famiglio-L5`, «Equipaggiamento» › Risorse › «+ Aggiungi».
    - `O3S3-alchimista-bomba-progetti-L5`, «Equipaggiamento» › apri la sezione «Creazione» › «+ Aggiungi formula».
    - Stessa fixture, linguetta «Progetti di creazione» › «+ Nuovo progetto».
11. **375, IT, controllo.** `DCP10-ranger-precisione-lupo-L5`, linguetta «Attacco»: uno swipe su un Colpo cambia linguetta come prima.
12. **1440, IT, tastiera.** `DCP10-ranger-precisione-lupo-L5`, finestra del Ranger › «Compagno» › «+ Condizione», scrivi «Spaventato», Tab fino alla riga, Invio, Tab fino ad «Aggiungi condizione», Invio. Atteso: «Spaventato 1» sul lupo; la riga col focus ha il contorno di focus del browser.
13. **375, IT.** Apri il browser «Condizioni» toccando «+ Condizione». Atteso: nessun contorno di focus fuori posto sulla prima riga.

## Non verificato

- Nessuna prova in un browser vero (il brief la lascia al QA): in happy-dom la cronologia è simulata e i tocchi sono eventi sintetici.
- Lo swipe sul riquadro dell'iniziativa in «Attacco» (serve una sessione GM, nessuna fixture): dal CSS è `static` a larghezza telefono, quindi non blocca.
- `test:guardie`, `check:delegato`, suite completa e build: da CI.

## Decisioni

- Punto 1: aggiunto `preventDefault` nel gestore di pagina invece di dare `tabIndex` al contenitore, perché non dipende da dove il browser mette il focus.
- Punto 3: lo swipe ignora anche le finestre disegnate dentro la scheda, non solo quelle portate sul body.

## Visto di passaggio

- In `MinionEffects.tsx` i nomi degli alleati entrano nelle scritte con `replace` a stringa (offerte, «da {name}»): un nome con `$&` verrebbe alterato come al rilievo 9. Non toccato (fuori dall'elenco).
- `useBackToClose`: vedi il rilievo 4, parte B.
- Le finestre in linea di Compagni ed Equipaggiamento non hanno `role="dialog"` né la classe degli overlay: Esc e il focus non le gestiscono come le altre.

## Advisor

- 1ª, prima di scrivere: il colpevole di Esc è l'ascolto di `DetailModal`; il focus sul body va provato a parte; il difetto di «Indietro» nasce chiudendo dall'interfaccia; lo swipe va filtrato anche con `contains`.
- 2ª, prima di toccare l'hook condiviso: confermato `preventDefault` nel gestore di pagina al posto del `tabIndex`.
- 3ª, prima di consegnare: chiesti il controllo delle finestre di classe e dei lettori di Esc fuori da `components`, la verifica della ricetta 7 e il ripristino di `window.history` nel test nuovo (ora fatto a mano, senza `vi.spyOn`). La ricetta 7 regge: il lupo di `rangerCompanion` compare in «Compagni» con «+ Condizione».
- 4ª, sul correttivo: i secondi cambi a `useEscapeToClose` e a `onSwipeStart` li ho fatti **senza consultarlo prima**; li ha rivisti qui e li ritiene corretti. Ha chiesto il giro completo sull'ultima punta, il controllo del contorno di focus, e conteggi, ricette e PR aggiornati.
