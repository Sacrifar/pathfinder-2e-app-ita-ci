# Fix: riquadro «Effetti» senza stile nell'editor degli oggetti del GM

Branch `claude/fix-effetti-oggetto-gm` da `origin/lavoro/migliorie-6` (290153f8e). Bassa preesistente, «Da decidere» della PR #620. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/624

## Esito
Fatto. Nella finestra dell'oggetto personalizzato (pannello GM e scheda del giocatore) il riquadro «Effetti» ha lo stile dell'editor dei pacchetti, a 1440 e a 375, senza barra orizzontale.

## File e comportamento
- `src/components/desktop/CustomEffectEditor.tsx`: importa `custom-pack-modal.css`. Lo stile arriva ovunque si disegna l'editor, anche sul pannello GM.
- `src/styles/custom-pack-modal.css`: tre regole che partivano solo da `.custom-pack-modal` valgono anche da `.cpm-effects` (bottone «Aggiungi effetto», titolo `h4`, larghezza dei campi). Il solo import non bastava.
- `src/styles/custom-item-modal.css`: tolta la regola della #620 su menu e campi di `.cpm-effects`. Con lo stile caricato non cambia nessuna misura (provato togliendola).
- `src/components/desktop/customEffectEditorStile.dom.test.tsx` (nuovo): l'editor importa lo stile, e nelle due finestre i suoi elementi prendono le stesse regole.
- `src/styles/customItemModal375.css.test.ts`: la prova sulla regola tolta ora fissa le regole che la sostituiscono. Il `min-width: 0` del riquadro resta.
- `src/components/desktop/classiCondiviseModali.test.ts`: guardia nuova, nessun selettore di `custom-pack-modal.css` può colpire fuori dagli editor personalizzati (stesso incrocio coi `className` della #605, tetto a zero senza eccezioni).

## Scelta
Anche la finestra aperta dalla scheda del giocatore cambia: è la stessa finestra, e prima aveva il bottone «Aggiungi effetto» senza forma.

## `/gm/session` (GM connesso)
Lì la Libreria oggetti sta dentro `.gm-session`, le cui regole su `label`, `button`, `input`, `select` battono una classe sola: etichette centrate con margine 8 px e campi con margine 4 px. Il riquadro riafferma allineamento, spazio e margini con due classi. Restano di quella pagina l'imbottitura dei campi (8 px) e il suo font, come nel resto della finestra. La pagina chiede l'accesso: provata aggiungendo la classe a mano su `/gm/monsters` (etichetta 8px/center → 0/stretch, riquadro 500×485 → 500×379 a 1440 e 242×791 → 242×617 a 375, nessuna barra). Le altre 30 misure (GM, pacchetti, scheda) sono identiche.

## Ordine di caricamento
- Nessuna regola dei CSS del GM pareggia in specificità una `cpm-*` sulla stessa proprietà: l'aspetto non dipende dall'ordine.
- Sulla scheda il file era già caricato (barrel `components/desktop`): arriva negli stessi punti.
- Sul pannello GM arriva per la prima volta, prima di `custom-item-modal.css`.
- Tutti i selettori chiedono una classe `cpm-`, `cbl-`, `cco-` o `.custom-pack-modal` / `.custom-buff-library`, che sul pannello GM disegna solo l'editor degli effetti.
- Editor dei pacchetti: misure identiche prima e dopo.

## Comandi eseguiti (con risultato)
- Test nuovo prima del fix: 2 rossi.
- `npx vitest run` su 10 file dell'area (maxForks=2): 177 verdi, 1 rosso nel test nuovo (contava due volte le regole doppie), corretto; poi il test nuovo e `customItemModal375`: 5 verdi.
- `npx eslint` sui file toccati: 0 errori, 6 avvisi `react-refresh` preesistenti in `CustomEffectEditor.tsx`.
- Guardia nuova provata con un selettore `.selected` aggiunto per prova: rossa; selettore tolto.
- `origin/lavoro/migliorie-6` (779a6e4c9) unito, senza conflitti.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (compresi `tsc -b` ed eslint).
- test:guardie: tutto verde in 518 s, dopo l'unione. La correzione per `/gm/session` (due regole CSS) è arrivata dopo: rilanciati solo i test dell'area.

## Checklist
1. Test rosso prima del fix: sì, `customEffectEditorStile.dom.test.tsx`.
2. Stringhe in due lingue: n.a., nessun testo nuovo.
3. Nomi inglesi in italiano: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: sì, misurato a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., solo aspetto.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, file che nominano le classi e l'editor.
15. Tutte le strade dello stesso dato: sì, le quattro finestre che disegnano l'editor (pacchetti, buff, equipaggiamento, oggetto).
16. Collisioni e doppioni: n.a.

Altri lettori controllati: chi disegna classi `cpm-`, `cbl-`, `cco-` (editor `Custom*` e `BuffBrowser`); chi importa `custom-pack-modal.css`.

## Test visti rossi prima del fix
- `customEffectEditorStile.dom.test.tsx` › «l'editor degli effetti importa il proprio stile»
- `customEffectEditorStile.dom.test.tsx` › «nella finestra dell'oggetto personalizzato ogni elemento prende le stesse regole che nei pacchetti»

La guardia in `classiCondiviseModali.test.ts` è verde anche senza il fix (protegge, non riproduce il difetto).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `custom-pack-modal.css` perché è il file che governa le classi `cpm-*` (il file è in `withSheet`, fuori dal tetto delle finestre).
- Elementi toccati: `.cpm-effects` e figli, nella finestra dell'oggetto (pannello GM e scheda). Misure in italiano con un effetto aggiunto, Playwright sul dev server.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| GM, finestra | 560×765 | 560×765 | 302×690 | 302×690 |
| GM, riquadro Effetti | 526×382 | 526×472 | 268×606 | 268×706 |
| GM, menu effetto | 278×48 | 351×48 | 242×48 | 242×48 |
| GM, «Aggiungi effetto» | 121×20 | 143×48 | 121×44 | 143×44 |
| GM, contenuto scroll/client | 558/558 | 558/558 | 300/300 | 300/300 |
| Scheda, riquadro Effetti | 526×454 | 526×472 | 343×638 | 343×656 |
| Scheda, «Aggiungi effetto» | 121×48 | 143×48 | 121×48 | 143×48 |
| Editor pacchetti, riquadro | 826×302 | 826×302 | 301×501 | 301×501 |

Con tutti i 17 effetti e la ricerca dell'incantesimo aperta, in italiano e in inglese: nessuna barra orizzontale (GM 300/300 a 375, 558/558 a 1440).

Differenze che restano rispetto all'editor dei pacchetti, tutte della finestra che ospita il riquadro: colore del testo ereditato, tocco da 44 px sul telefono, testo dei campi a 16 px sulla scheda mobile, titolo «Effetti» col font di sistema sul pannello GM (come gli altri titoli di quella finestra).

## Da ricontrollare nel browser
Pannello GM senza accesso, nessun personaggio. «Riquadro vestito» = bordo attorno al blocco «Bonus», «Rimuovi effetto» rosso a destra, etichetta sopra ogni campo, bottone «Aggiungi effetto» col bordo accanto al menu.
- 1440, `/gm/monsters` → «Libreria oggetti» → «Crea oggetto personalizzato», in fondo alla finestra: menu «Bonus» → «Aggiungi effetto». Atteso: riquadro vestito, campi su due colonne.
- 375, stessi passi. Atteso: riquadro vestito, campi su una colonna, nessuna barra orizzontale.
- 375, stessa finestra: nome «Amuleto», un effetto «Bonus» → «Salva»; poi «Modifica» sulla voce. Atteso: riquadro vestito, nessuna barra orizzontale (è la finestra della n264).
- 1440 e 375, personaggio `BP4-guerriero-senza-talento-L5` → linguetta «Equipaggiamento» → «+ Aggiungi equip.» → «+ Crea oggetto personalizzato» → «Aggiungi effetto». Atteso: riquadro vestito, nessuna barra orizzontale.
- 1440, home → «Pacchetto personalizzato» → «Talenti» → «+ Nuovo» → «Aggiungi effetto». Atteso: riquadro vestito (invariato).

## Non verificato
- Build di produzione (ordine dei CSS nei pezzi): provato solo sul dev server.
- Finestra in modifica di un oggetto salvato e variante da «Dai a…» (serve una sessione).
- Safari/iOS: non richiesto.

## Un solo titolo «Effetti» (aggiunta)
Nella finestra dell'oggetto «Effetti» compariva due volte (legenda del riquadro e titolo dell'editor). `CustomEffectEditor` ha ora `showTitle` (default vero); solo `CustomItemModal` lo spegne. Pacchetti, buff, equipaggiamento e gli altri editor invariati, nessuna modifica ai CSS. La nota qui sopra sul font del titolo sul pannello GM riguarda quindi solo la legenda.

- `customItemModalTitoloEffetti.dom.test.tsx` (2 test): visto rosso prima del fix (2 titoli invece di 1).
- 7 file di test dell'area: 132 verdi. ESLint sui 3 file toccati: 0 errori, 6 avvisi `react-refresh` sulle esportazioni di `CustomEffectEditor.tsx` (preesistenti).
- Non lanciati `test:guardie` e `check:delegato` per questa aggiunta (il PC è di un'altra sessione); non rivista nel browser.
- Da ricontrollare nel browser: 1440 e 375, `/gm/monsters` → «Libreria oggetti» → «Crea oggetto personalizzato», in fondo. Atteso: «Effetti» una volta sola, sul bordo del riquadro; sotto, la riga di spiegazione e poi «Nessun effetto…» o gli effetti. In «Pacchetto personalizzato» → «Talenti» → «+ Nuovo» il titolo «Effetti» resta.

## Advisor
1 consultazione prima di scrivere: le regole limitate a `.custom-pack-modal` vanno estese, il solo import non basta; misurare anche la scheda.

---

# Aggiunta (QA n265, bassa): «Elimina» in Libreria oggetti senza conferma

Commit separato sullo stesso branch.

## Esito
Fatto. «Elimina» chiede «Eliminare «nome»? Non si può annullare.» con «Elimina» e «Annulla», come la libreria degli incontri.

## File e comportamento
- `src/components/desktop/GMDeleteConfirm.tsx` (nuovo): la conferma, prima scritta dentro `GMEncounterLibrary`, ora in comune. Importa `gm-encounters.css`, così ha lo stile anche in Libreria oggetti.
- `src/components/desktop/GMEncounterLibrary.tsx`: usa il componente, markup invariato.
- `src/components/desktop/GMItemLibrary.tsx`: «Elimina» apre la conferma al posto dei comandi della voce. Se il salvataggio fallisce la conferma resta aperta.
- Testi: le chiavi esistenti degli incontri (`gm.enclib.deleteConfirm`, `gm.enclib.deleteYes`), nessuna stringa nuova. Nome accessibile del riquadro: «Elimina».

## Comandi eseguiti (con risultato)
- Test nuovo prima del fix: 3 rossi.
- `npx vitest run` su `GMItemLibrary.dom`, `localizedEntityTextScan`, `gmLibrariesStorageQuota`, `classiCondiviseModali`: 130 verdi; con `layoutAlte2r` e `gmTouchTargets`: verdi.
- `npx eslint` sui quattro file: pulito.
- Browser (Playwright, `/gm/monsters`, senza accesso) a 1440 e 375: «Annulla» lascia la voce, la conferma la toglie, nessuna barra orizzontale (riquadro 718×46 e 289×97), nessun errore in console.

## Test visti rossi prima del fix
- `GMItemLibrary.dom.test.tsx` › «Annulla» non cancella, la conferma cancella, in inglese la domanda è quella degli scontri

## Da ricontrollare nel browser
- 1440 e 375, `/gm/monsters` → «Libreria oggetti» → «Crea oggetto personalizzato», nome «Amuleto», salva → «Elimina». Atteso: «Eliminare «Amuleto»? Non si può annullare.»; «Annulla» lascia la voce; «Elimina» → «Elimina» la toglie.
- 1440, `/gm/monsters` → «Incontri» → «Nuovo incontro», «Nome dell'incontro» = «Imboscata» → «Salva» → «Elimina». Atteso: «Eliminare «Imboscata»? Non si può annullare.» con «Elimina» e «Annulla».

## Non verificato
- La conferma degli incontri nel browser (stesso markup di prima).
