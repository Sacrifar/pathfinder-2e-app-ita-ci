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

## Secondo correttivo (Codex sul correttivo, revisore)

| N. | Vero? | Prova | Classe e correzione |
|---|---|---|---|
| BP1. Finestre in linea confinate nel binario | **vero**, ma **preesistente** (`will-change` del commit `786532d9a`, 2026-11-03; non è una regressione della PR) | browser a 375: velo sotto intestazione e linguette, che restavano toccabili; toccandone una la finestra spariva | A: tolta la riga `will-change: transform` da `.mobile-sheet-track`; test sul CSS, rosso prima |
| 1. Voce orfana con due finestre smontate insieme | vero | è lo stesso difetto dell'hook del rilievo 4, parte B | **B** (come da coordinatore) |
| 2. Esc immediato dipendente dai tempi | vero | il timer del focus poteva scattare prima del ritorno di `act` | A: il test lo trattiene con i timer finti fino a Esc |
| 3. Finestre aperte tra un caso e l'altro | vero | rilascio della voce a timer | A: smontaggio, attesa e profondità 0 dopo ogni caso |
| 4. `popstate` finto con `state` nullo | vero | codice del test | A: passa lo stato della voce |
| 5. Tab attraverso tutte le condizioni | vero | codice | A: un solo punto di ingresso, frecce e Inizio/Fine |
| 6. «Raggiunta con Tab» troppo debole | vero | il selettore accettava anche una riga irraggiungibile | A: punto di ingresso, frecce e focus effettivo verificati |
| 7. Il valore non era provato | vero | rosso togliendo `setValue` | A: «Maldestro» a 3, poi «Spaventato» |
| 8. Manca il controllo su un altro pulsante | vero | rosso togliendo la guardia in `useEscapeToClose` | A: Esc da «+ Condizione» con «+ Effetto» aperto. L'apertura nel test ora dà il focus al pulsante come un clic vero (`click()` da solo non lo dà) |
| 9. Finestra identificata dallo stile | vero | codice | A: titolo atteso per ogni caso |
| 10. Manca lo swipe a finestra chiusa | vero | codice | A: stesso pannello, chiusa cambia tab, aperta no |
| 11. Famiglio incompleto dietro un doppio cast | vero | codice | A: fixture tipizzata (`Pet`) |
| CN1. `aria-current` su `role="button"` | vero | ARIA | A: lista `listbox`, righe `option` con `aria-selected` |

## Terzo correttivo (voci decise dal coordinatore)

| N. | Classe e correzione |
|---|---|
| R2. Contorno di focus delle condizioni forse tagliato dalla lista che scorre | A: `outline-offset: -2px` sulle righe (`condition-browser.css`); visto nel browser a 1440 e 375, «Misure CSS» |
| C1. Lista con lo stesso nome del dialogo, ricerca non collegata | A: lista «Elenco delle condizioni» / «Condition list» (chiave `browser.conditionsList`), `aria-controls` sulla ricerca |
| C1. Ricerca per iniziale, PageUp/PageDown | **B**: facoltative nel modello ARIA; le righe sono circa 40 e si filtrano dalla ricerca |
| C2. La guardia CSS leggeva solo il foglio mobile | A: legge tutti i fogli di `src/styles` (non ce ne sono altrove), per i quattro contenitori della scheda e per ciò che li contiene (`#root`, `body`, `html`); conta anche i selettori con altre classi o stati |
| R1. Un overlay globale (`z-index` 1000) aperto da dentro una finestra in linea (9999) resterebbe sotto | **B**: latente, nessuna delle cinque finestre ne apre uno |

## File e comportamento

- `src/hooks/useEscapeToClose.ts` (**hook condiviso**): quando il gestore di pagina chiude la finestra in cima, ora chiama `preventDefault()`. Le finestre sotto con un ascolto proprio (finestra di dettaglio, scelta talenti) non si chiudono più, ovunque sia il focus, anche sul body. **Vale per ogni finestra con × aperta sopra una di queste**, non solo per il servitore.
- `src/hooks/useEscapeToClose.ts`, secondo cambio (correttivo): un tasto premuto sul pulsante che ha aperto la finestra in cima chiude quella finestra, anche se il focus non ci è ancora entrato. Negli altri casi un tasto premuto in un overlay sottostante resta a quell'overlay, come prima.
- `src/components/desktop/ConditionBrowser.tsx` e la finestra «+ Effetto» in `MinionEffects.tsx`: `role="dialog"`, `aria-modal`, `aria-label`. «+ Effetto» aveva lo stesso buco del browser delle condizioni.
- `ConditionBrowser`, lista: è un `listbox` con un solo punto di ingresso per Tab (la riga col focus, se no la scelta, se no la prima mostrata). Frecce su/giù, Inizio e Fine spostano il focus senza scegliere; Invio o Spazio scelgono. Vale ovunque si apre il browser: servitore, scheda, tracker GM. Su touch il focus iniziale va alla prima riga e non più alla × (dal codice di `focusIntoOverlay`, non visto in un browser).
- `src/styles/mobile-character-sheet.css`: senza `will-change` il binario della scheda non fa più da riferimento agli elementi `position: fixed`. Le finestre in linea delle linguette ora coprono tutto lo schermo.
- `src/components/desktop/MinionEffects.tsx`: `useBackToClose` solo per la finestra «+ Effetto»; il browser delle condizioni ha già il suo.
- `src/components/mobile/MobileCharacterSheet.tsx` (`onSwipeStart`, `isInWindow`): il tocco non avvia lo swipe se nasce fuori dal riquadro della scheda (finestra portata sul body), in un overlay o in un elemento `position: fixed` (le finestre in linea di Compagni ed Equipaggiamento). A larghezza telefono nessun contenuto normale delle linguette è `fixed`: il pannello dell'iniziativa lì è `static`.

Due cose non coincidevano con il brief:
- Il solo `role="dialog"` non bastava per il punto 1: dopo un clic su una riga della lista (un `div`) il focus va sul body e la finestra di classe si chiudeva lo stesso.
- Al punto 2, «Indietro» con la finestra aperta funzionava già. Il difetto compare chiudendola dall'interfaccia (× o «Aggiungi»): il «Indietro» successivo non faceva niente.

**Altri lettori controllati** di `defaultPrevented` su Esc (in `components` e `hooks`; in `pages`, `contexts`, `utils` e `services` non ce ne sono altri): `DetailModal`, `FeatBrowser` (ha una sola ×: ora si chiude una volta sola), `GMQuickLookup` (la tendina della ricerca resta aperta se Esc ha chiuso una finestra), `GMCheatSheet` (non ha `.modal-close`, il gestore di pagina non lo tocca). Le finestre di Ranger, Druido, Comandante, Campione e Inventore sono tutte `DetailModal`, senza un ascolto di Esc proprio.

**Effetto di `aria-modal`:** con il browser delle condizioni (o «+ Effetto») aperto, il tasto `/` del GM non porta più il focus alla ricerca rapida (`GMQuickLookup` lo sospende quando c'è un dialogo modale), come per le altre finestre modali.

## Regole e casi limite

Nessuna regola di gioco toccata. Sotto, i 16 casi del primo giro; quelli dei due correttivi sono nelle tabelle dei rilievi. Casi finali: finestre 20, swipe 10, CSS 9 (guardia 7, contorno di focus 2).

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

- Secondo correttivo: «a condition is reached with Tab and the arrows…» (2), «the arrows move the focus and not the choice…», «a search that hides the row…»; `src/styles/mobileSheetTrack.css.test.ts` (nuovo, 1 caso su 3, quello del binario). Gli altri test cambiati sono stati provati guastando il codice: senza `setValue`, senza l'eccezione dell'apritore, senza la guardia, senza il controllo `position: fixed` dello swipe (5 casi) diventano rossi.

- Terzo correttivo, provati guastando il codice: contorno rimesso fuori; `aria-controls` tolto (2 casi; il nome della lista in quel giro era già giusto, quindi non è stato visto rosso); in un altro foglio un `transform` su `.mobile-sheet-host`, poi `will-change` su `#root` e `filter` su `body.x`.

## Comandi eseguiti

- `npm run generate:pf2e-data`: ok.
- `npx vitest run` sui file pertinenti (cartella `mobile`, hook di Esc e Indietro, finestre toccate, `GameDataGate`, `ShareQrModal`, `GM*`, `FeatBrowser*`, `modalFocus`, `keyboardControls`), `maxForks=2`: 44 file, 485 test verdi.
- Dopo l'ultima modifica al test: `MinionEffects*` e `classiCondiviseModali`, 3 file, 144 test verdi.
- Dopo il correttivo: `MinionEffects*`, `ConditionBrowser`, `CombatantConditions*`, `modalFocus`, `keyboardControls`, `BrowserTabOrder`, `PlayerConditionsRow`, hook di Esc, cartella `mobile`: 18 file, 219 test verdi.
- Sull'ultima punta, lo stesso giro del primo più `touchTargets.dom` e `classiCondiviseModali`: 46 file, 633 test verdi.
- Secondo correttivo, sul codice finale: `MinionEffects*`, `ConditionBrowser`, `CombatantConditions*`, cartella `mobile`, hook di Esc e Indietro, `src/styles`, Compagni/Risorse/Creazione, `touchTargets.dom`, `classiCondiviseModali`, `StorageErrorNotice`, `lotto2iDettaglio`, `FeatPrereqLine`: 66 file, 639 test verdi.
- Terzo correttivo, sul codice finale: lo stesso giro più `src/i18n`: 92 file, 836 test verdi. A parte, i file di quel giro rimasti fuori (`modalFocus`, `keyboardControls`, `BrowserTabOrder`, `PlayerConditionsRow`): 4 file, 62 verdi.
- `npx tsc -b`: pulito (ripetuto sul codice finale).
- `npm run lint`: 0 errori, 60 avvisi (ripetuto sul codice finale).
- `test:guardie: esito`: **non eseguito, vietato dal brief comune** (lo fa la CI). Lo stesso per `check:delegato`.

## Checklist

1. Test rosso prima del fix: sì (vedi sopra).
2. Stringhe nelle due lingue: sì, una sola chiave nuova (`browser.conditionsList`); gli altri `aria-label` usano chiavi già presenti.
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
14. Test di tutta l'area: sì, 66 file sul codice finale.
15. Strade dello stesso dato: sì, i lettori di Esc elencati sopra.
16. Collisioni e doppioni: sì, è il punto 2 (due voci di cronologia per una finestra).

## Misure CSS

Letta `docs/CSS-MAPPA.md` (scheda mobile: `mobile-character-sheet.css`, solo `@media (max-width: 767.98px)`). Due regole cambiate: via `will-change: transform` da `.mobile-sheet-track` (secondo correttivo) e `outline-offset: -2px` sulle righe di `.condition-browser-modal` (terzo).

Browser, 375×812, IT (dev server sulla porta 5193). Rettangoli `[x, y, larghezza, altezza]`.

| Finestra | Velo prima → dopo | Riquadro prima → dopo |
|---|---|---|
| Aggiungi famiglio o compagno (strega) | `[0,123,375,689]` → `[0,0,375,812]` | `[19,199,338,538]` → `[19,137,338,538]` |
| Abilità del famiglio (strega) | `[0,123,375,689]` → `[0,0,375,812]` | `[19,224,338,487]` → `[19,162,338,487]` |
| Aggiungi risorsa (alchimista) | `[0,111,375,701]` → `[0,0,375,812]` | `[19,239,338,445]` → `[19,183,338,445]` |
| Aggiungi formula (alchimista) | `[0,111,375,701]` → `[0,0,375,812]` | `[19,137,338,650]` → `[19,81,338,650]` |
| Nuovo progetto (alchimista) | `[0,111,375,701]` → `[0,0,375,812]` | `[19,284,338,356]` → `[19,228,338,356]` |

- Dopo: in tutte e cinque intestazione e barra delle linguette sono coperte (`elementFromPoint`), il riquadro è centrato sullo schermo, i comandi restano alti almeno 44px, nessuna finestra sta dentro una `.card`. Misurato anche dopo aver cambiato linguetta e tornato (risorsa) e con il pannello scorso.
- Perché c'era la riga: è arrivata con il carosello dello swipe (`786532d9a`); il messaggio del commit non cita nessun difetto, quindi era un aiuto alla fluidità. La regola sta nel blocco `@media (max-width: 767.98px)`: oltre quella larghezza non cambia niente.
- Impilamento (`will-change` creava anche un contesto): sulle linguette della strega, a finestre chiuse, nessun elemento posizionato nel binario aveva `z-index` positivo; in `src` l'unico `z-index` negativo è `body::before` (`index.css`), fuori dalle linguette. Pseudo-elementi e finestre aperte dentro altre non scorsi uno per uno.
- Altri `position: fixed` disegnati da una linguetta: sono veli a tutto schermo (`.modal-overlay`, `.hp-modal-overlay`, `.spell-browser-overlay`, le finestre in linea), che migliorano, e il pannello dell'iniziativa, che sotto i 768px è `static`. Quelli ancorati in alto o in basso (avvisi, segnali tattici, menu, dadi, collegamento di sessione) sono montati fuori dalla scheda.
- 1440×900: la scheda desktop non ha `.mobile-sheet-track`; finestra «Aggiungi famiglio o compagno»: velo `[0,0,1440,900]`, riquadro `[470,237,500,426]`.

- Contorno di focus delle condizioni (terzo correttivo; strega, «Compagni» › «+ Condizione»): a 1440 e a 375 è disegnato dentro la riga e si vede sui quattro lati (prima riga e seconda). A 375, all'apertura, la prima riga non ha il contorno.
  - 1440×900: riga `[221,236,271,40]` in lista `[221,236,279,596]`.
  - 375×812: riga `[0,233,367,44]` in lista `[0,174,375,485]`.
  - Ultima riga (Fine, 1440): **solo misurata**, non vista (lo screenshot era ritagliato): finisce dove finisce la lista (832px) e il contorno sta al suo interno.
- Sopra `.mobile-sheet-host` ci sono solo `#root`, `body` e `html`, tutti senza `transform`, `filter` o `will-change` (stile calcolato a 375).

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

10. **375, IT, finestre in linea.** In ogni riga: la finestra oscura tutto lo schermo, intestazione e linguette comprese, ed è centrata; toccare in alto, fuori dal riquadro, la chiude senza cambiare linguetta. Riaprila e fai uno swipe orizzontale sul titolo: la finestra resta, le scelte restano, la linguetta non cambia.
    - `D-strega-famiglio-L5`, «Compagni» › «+ Aggiungi famiglio o compagno», scegli un tipo.
    - `D-strega-famiglio-L5`, «Compagni» › «Modifica» sul famiglio Mimì (abilità del famiglio).
    - `D-strega-famiglio-L5`, «Equipaggiamento» › Risorse › «+ Aggiungi».
    - `O3S3-alchimista-bomba-progetti-L5`, «Equipaggiamento» › apri la sezione «Creazione» › «+ Aggiungi formula».
    - Stessa fixture, linguetta «Progetti di creazione» › «+ Nuovo progetto».
11. **375, IT, controllo.** `DCP10-ranger-precisione-lupo-L5`, linguetta «Attacco»: uno swipe su un Colpo cambia linguetta come prima.
12. **1440, IT, tastiera.** `DCP10-ranger-precisione-lupo-L5`, finestra del Ranger › «Compagno» › «+ Condizione», scrivi «Spaventato», Tab (una volta sola porta alla riga), Invio, Tab fino ad «Aggiungi condizione», Invio. Atteso: «Spaventato 1» sul lupo; la riga col focus ha il contorno di focus del browser.
13. **375, IT.** Apri il browser «Condizioni» toccando «+ Condizione». Atteso: nessun contorno di focus fuori posto sulla prima riga.
14. **1440, EN, tastiera.** «+ Condition» con la ricerca vuota: Tab dalla ricerca alla lista, frecce giù e su, Fine, Inizio. Atteso: il focus si muove di riga in riga e la lista scorre, il dettaglio a destra non cambia finché non premi Invio; un altro Tab esce dalla lista. Dopo Fine il contorno dell'ultima riga è intero.
15. **375, IT, swipe.** `D-strega-famiglio-L5`, a finestre chiuse, swipe tra le linguette avanti e indietro. Atteso: lo scorrimento segue il dito e si chiude fluido come prima.

## Non verificato

- Nel browser è verificato solo il posizionamento delle cinque finestre in linea («Misure CSS»). Esc, «Indietro», swipe e tastiera restano al QA: in happy-dom la cronologia è simulata e i tocchi sono eventi sintetici.
- Telefono vero (iOS Safari): posizione delle finestre e fluidità dello swipe senza `will-change`.
- Lo swipe sul riquadro dell'iniziativa in «Attacco» (serve una sessione GM, nessuna fixture): dal CSS è `static` a larghezza telefono, quindi non blocca.
- `test:guardie`, `check:delegato`, suite completa e build: da CI.

## Decisioni

- Punto 1: aggiunto `preventDefault` nel gestore di pagina invece di dare `tabIndex` al contenitore, perché non dipende da dove il browser mette il focus.
- Punto 3: lo swipe ignora anche le finestre disegnate dentro la scheda, non solo quelle portate sul body.
- BP1: CSS e non portale. Spostando nel browser le finestre sul body i comandi scendevano da 44px a 38-41px (le regole touch dipendono da `.mobile-sheet-host`). L'advisor consigliava un portale dentro `.mobile-sheet-host`; ho preferito togliere la riga CSS: niente si sposta nel DOM, stili e desktop restano com'erano, e vale anche per le altre finestre in linea delle linguette.

## Visto di passaggio

- In `MinionEffects.tsx` i nomi degli alleati entrano nelle scritte con `replace` a stringa (offerte, «da {name}»): un nome con `$&` verrebbe alterato come al rilievo 9. Non toccato (fuori dall'elenco).
- `useBackToClose`: vedi il rilievo 4, parte B.
- Le finestre in linea di Compagni ed Equipaggiamento non hanno `role="dialog"` né la classe degli overlay: Esc e il focus non le gestiscono come le altre.
- Anche le finestre `.modal-overlay` disegnate dentro le linguette (es. dettaglio in Creazione, resistenze in Difesa) stavano nel binario: la stessa riga le libera. Non misurate una per una.
- Il commento a `FeatsPanel.tsx:351` cita ancora il binario con `will-change`: ora è superato (il codice resta valido). Non toccato.

## Lezione nuova

- Dev server sulla porta 5193 (non la 5173): il CSS modificato non si è ricaricato nella pagina finché non ho riavviato il server. Prima di misurare dopo una modifica, controllare che lo stile servito sia quello nuovo.

## Advisor

- 1ª, prima di scrivere: il colpevole di Esc è l'ascolto di `DetailModal`; il focus sul body va provato a parte; il difetto di «Indietro» nasce chiudendo dall'interfaccia; lo swipe va filtrato anche con `contains`.
- 2ª, prima di toccare l'hook condiviso: confermato `preventDefault` nel gestore di pagina al posto del `tabIndex`.
- 3ª, prima di consegnare: chiesti il controllo delle finestre di classe e dei lettori di Esc fuori da `components`, la verifica della ricetta 7 e il ripristino di `window.history` nel test nuovo (ora fatto a mano, senza `vi.spyOn`). La ricetta 7 regge: il lupo di `rangerCompanion` compare in «Compagni» con «+ Condizione».
- 4ª, sul correttivo: i secondi cambi a `useEscapeToClose` e a `onSwipeStart` li ho fatti **senza consultarlo prima**; li ha rivisti qui e li ritiene corretti. Ha chiesto il giro completo sull'ultima punta, il controllo del contorno di focus, e conteggi, ricette e PR aggiornati.
- Secondo correttivo, tre consultazioni (sette in tutto). 5ª, dopo le misure: consigliava il portale e di controllare prima gli stili. 6ª: visto il calo dei 44px, consigliava il portale in `.mobile-sheet-host`; **ho scelto invece la riga CSS** (vedi «Decisioni»). 7ª, prima del push: accettata la scelta; ha chiesto il motivo della riga tolta, il controllo di `z-index` negativi e degli altri elementi `fixed`, e il caso `.mobile-sheet-content` nel test.
- Terzo correttivo, una consultazione (ottava), prima del push: codice confermato; ha chiesto di contare i fogli (95 su 95, nessuna sottocartella), di vedere rossi i casi `#root` e `body`, di rilanciare i quattro file rimasti fuori e di correggere queste righe del report.
