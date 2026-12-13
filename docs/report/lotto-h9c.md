# Lotto H9c: boundary per tab sul layout mobile; spazio sotto la home pari all'altezza vera degli avvisi

## Esito

Branch `claude/lotto-h9c` da `origin/lavoro/migliorie-6` (8cd55cd0f), dai difetti a 375 px del QA di H9b (`docs/report/qa-h9b.md`). Nessuna prova nel browser: le altezze e il comportamento a 375 px sono da QA.

| Difetto QA | Esito |
|---|---|
| 1 (media). Mobile: tab Azioni senza chunk, il riquadro «Questa parte non si è caricata» prende il posto di tutta la scheda | **Corretto**: `ChunkBoundary` (`resetKey` = tab attiva) dentro il pannello della tab di `MobileCharacterSheet`; intestazione e barra delle tab restano, le altre tab si aprono |
| 2 (bassa). Home a 375 px con due avvisi: Custom Pack coperto di ~60 px; selettore lingua sotto l'avviso | **Corretto**: spazio = altezza reale dello stack, misurata (ResizeObserver); pulsante lingua nel flusso mentre un avviso c'è |

## 1. Layout mobile: dove carica le tab e i modali lazy (controllato)

- **Tab**: `MobileCharacterSheet` rende `renderTab(tab)` in un `Suspense` per ogni pannello (attivo e «peek» durante lo swipe). Mancava il boundary per tab (c'è in `SheetTabContent`, solo desktop): l'errore saliva al `RouteChunkBoundary` di App.tsx e il ripiego prendeva il posto di tutta la scheda. Ora il pannello attivo è `ChunkBoundary resetKey={tab}` > `Suspense`; il pannello «peek» ha la **stessa struttura** (`ChunkBoundary silent` > `Suspense`: stessi tipi di elemento, quindi nessun rimontaggio quando diventa l'attivo; test dello swipe in `MobileCharacterSheet.nav.dom` verdi).
- **Modali lazy di `DesktopCharacterLayout`** (lo stesso componente rende il layout mobile e il desktop): già coperti dal lotto H9b (`Suspense` importato come `ChunkSuspense`), nessun lazy fuori da quel punto.
- **`ClassModalHost`** (tasto «Meccaniche di classe» di Creazione, montato dal layout mobile): aveva un `Suspense` semplice, quindi un modale di classe con chunk mancante saliva al boundary delle rotte e prendeva tutta la scheda. Ora è `ChunkSuspense` con `resetKey` = modale scelto. **Test rosso prima** (con il `Suspense` semplice la scheda spariva), verde dopo.
- **Già a posto, nessuna modifica**: `HPManageModal` e `DetailModal` della scheda mobile non sono lazy (import statici in `MobileCharacterSheet`).
- **Non toccati, da seguire** (non sono nella scheda mobile): `CombatantConditions` (browser lazy in portale, pagina sessione: coperto dal boundary delle rotte, la navigazione resta) e `SessionQueueGate` (sta in App.tsx fuori dai boundary di rotta: un chunk mancante di `SessionQueue` arriverebbe all'ErrorBoundary di primo livello; ha già il proprio ripiego «riprova» per il modulo della sessione, non per questo chunk).
- Test DOM (`MobileCharacterSheet.chunk.dom.test.tsx`, 2): (a) tab Azioni attiva con il pannello lazy mancante dentro un `ChunkBoundary` di rotta come in App.tsx: riquadro locale dentro `.mobile-sheet-content`, intestazione col nome, barra delle tab (>3), poi si apre un'altra tab e il riquadro sparisce; (b) `ClassModalHost` con il chunk del modale del Guerriero mancante: la scheda resta, nessun riquadro intero. `reportChunkFailure` è finto a `'notice'` (la pagina non è «appena aperta»).

## 2. Spazio sotto la home = altezza vera dello stack

- `utils/noticeClearance.ts`: `installNoticeClearance(stack)` osserva `.pwa-notice-stack` con un `ResizeObserver` e scrive su `document.documentElement` **altezza + `bottom` calcolato + 16 px** (`NOTICE_CLEARANCE_GAP_PX`) in **`--pwa-notice-clearance` e `--pwa-notice-clearance-two`** (la regola dei due avvisi legge la seconda: scrivere solo la prima lasciava il difetto). `getComputedStyle(stack).bottom` contiene già l'area sicura: non si somma `env()` due volte. Altezza 0 (nessun avviso), smontaggio o niente `ResizeObserver`: le proprietà sono tolte/non scritte e valgono i **rem del CSS come ripiego**.
- App.tsx: `<NoticeClearance />` (componente senza uscita, trova lo stack dopo il montaggio) subito dopo il `div` dello stack, **dentro** `NoticeBoundary`: il markup dello stack non è cambiato (i due test sul sorgente di App.tsx restano com'erano).
- Con i numeri del QA (due avvisi, 317 px, `bottom` 16 px): 317 + 16 + 16 = **349 px** (servivano ≥ 333 per toccare Custom Pack; prima 272).
- Test (`noticeClearance.dom.test.tsx`, 5, visti rossi: modulo assente; `noticeStack.test.ts` +1): con lo stack misurato (317 px, `bottom` 16) la variabile vale 349 px in tutte e due; cambio altezza → riscrive; altezza 0 → tolta; smontaggio → disconnette e toglie; senza `ResizeObserver` non lancia; il componente trova lo stack e lo osserva.
- **Pulsante lingua** («Italiano»): è `position: fixed` in basso al centro (components.css), quindi il padding non lo liberava mai. Mentre un avviso c'è, entra nel flusso (`position: static`, regola in `pwa-update-notice.css`): lo stesso spazio lo libera e scorre sopra gli avvisi.
- **Solo sotto i 1024 px (rilievo della revisione, corretto)**: le tre regole (padding con uno e con due avvisi, pulsante lingua nel flusso) stanno dentro `@media (max-width: 1023px)`. A 1440 px l'avviso (x 1008-1424) e il pulsante lingua (intorno a 720) non si toccano, e il contenuto centrato della home non salta più quando compare un avviso; si sovrappongono solo sotto i 1000 px circa. Questo **sostituisce** la nota di H9b («il margine a ogni larghezza è voluto»): da H9c lo spazio vale solo sotto i 1024 px. Test `noticeStack.test.ts` (+1): le tre regole stanno dentro la media query e non fuori; visto rosso prima.
- **Facoltativo non fatto**: il `ref` allo stack al posto di `querySelector` in `NoticeClearance` richiederebbe di cambiare il markup di App.tsx (un wrapper o un `ref` sul `div`) che due test sul sorgente fissano; `querySelector('.pwa-notice-stack')` dopo il montaggio resta.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `pwa-update-notice.css` (il file che governa gli avvisi e lo spazio sotto la home), riga della mappa aggiornata.
- Elementi toccati: `.language-toggle-container` (home; solo con un avviso presente), token `--pwa-notice-clearance` / `--pwa-notice-clearance-two` (ora scritti in px dal ResizeObserver, rem come ripiego), `.home-page-minimal` (invariato: legge i token).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.home-page-minimal` padding-bottom, due avvisi | non misurato (272 px) | invariato (le regole valgono solo sotto i 1024 px) | 272 px (misura QA H9b) | atteso 349 px = 317 + 16 + 16 (calcolo dai numeri del QA, non misurato) |
| `.home-page-minimal` padding-bottom, un avviso | non misurato (160 px) | invariato (solo sotto i 1024 px) | 160 px (misura QA H9b) | atteso 173 + 32 = 205 px (calcolo, non misurato) |
| `.language-toggle-container` con un avviso | non misurato (fisso, in basso) | invariato: fisso (nel flusso solo sotto i 1024 px) | fisso a 738-788 px, sotto l'avviso (QA) | nel flusso, non misurato |

Non misurato: nessun browser aperto. Le altezze sono quelle riportate dal QA di H9b; i valori «dopo» sono calcolati, non letti in un browser.

## Comandi eseguiti

- Test mirati: `MobileCharacterSheet.chunk.dom` (2), `MobileCharacterSheet.nav.dom` (32), `MobileCharacterSheet` (31), `noticeClearance.dom` (5), `noticeStack` (4), `NoticeBoundary.dom` (3), `ChunkBoundary.dom` (4), `actionNoticeClearance`: verdi. `tsc -b` pulito; eslint senza errori (un avviso preesistente in `ClassModalHost.tsx`).
- `test:guardie`, i quattro file e `check:delegato`: verdi (sezione «Controlli pesanti»).

## Test visti rossi prima del fix

- `MobileCharacterSheet.chunk.dom.test.tsx` (la scheda spariva: «tab Azioni attivo» undefined; il modale di classe: «la scheda c'è ancora» null con il `Suspense` semplice), `noticeClearance.dom.test.tsx` (modulo assente).

## Da ricontrollare nel browser

1. Mobile 375 px, scheda aperta da più di 20 s, build nuova servita, chunk Azioni mancante: riquadro «Questa parte non si è caricata» dentro il pannello; intestazione e barra delle tab visibili; si passa a un'altra tab. Lo stesso con il tasto «Meccaniche di classe» (modale con chunk mancante: solo l'avviso).
2. Home a 375 px con due avvisi insieme: si scorre fino in fondo, «Custom Pack» e il pulsante lingua sono sopra l'avviso (il padding vale ~349 px); con uno solo, ~205 px; senza avvisi la home è come prima. **Cambio visibile sotto i 1024 px**: con un avviso presente il pulsante lingua non è più fisso in basso ma in fondo alla pagina. A 1440 px nulla cambia: la home centrata non salta e il pulsante lingua resta fisso dov'era.
3. Le proprietà `--pwa-notice-clearance(-two)` su `<html>` (DevTools) seguono l'altezza dello stack quando un avviso sparisce.

## Checklist

1. Test rosso prima del fix: **sì**.
2. Stringhe en/it: n.a. (riuso di `chunk.partFailed`).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: da ricontrollare (sopra); CSS letto da CSS-MAPPA.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: **sì**; altezze «dopo» dichiarate calcolate, non misurate.
11. Regola dal manuale: n.a.
12. Advisor: **sì**, una consultazione a metà (dopo il fix della tab mobile, prima della parte 2).

## Controlli pesanti

- `test:guardie`: esito **verde** (87 s). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file verdi. `check:delegato --base origin/lavoro/migliorie-6`: **verde** (nota «aspetto toccato»: da controllare a 1440 e 375 px).

## Decisioni richieste

- Pulsante lingua della home nel flusso mentre un avviso c'è, solo sotto i 1024 px: approvato dal coordinatore; da guardare nel QA.
- `SessionQueueGate` e `CombatantConditions` non toccati (fuori dalla scheda mobile): servono un lotto o va bene così?

## Advisor

- Una consultazione. Ha cambiato: eseguire i test mobile esistenti (swipe/peek: stessa struttura dei due rami); controllare i modali lazy del layout mobile (`ClassModalHost`); scrivere il valore in tutte e due le variabili (la regola dei due avvisi legge `-two`); non sommare `env()` due volte (`bottom` calcolato); markup di App.tsx invariato (`NoticeClearance` dopo il `div`); pulsante lingua nel flusso invece di alzarlo con la variabile; guardia senza `ResizeObserver`.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: un test che elenchi i `Suspense` con componenti `lazy` fuori da un `ChunkBoundary`/`ChunkSuspense` (oggi: `CombatantConditions`, `SessionQueueGate`).
