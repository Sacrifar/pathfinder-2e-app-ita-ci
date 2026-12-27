# Lotto H9b: avviso e ripiego locale per i chunk mancanti; avvisi in basso su mobile

## Esito

Branch `claude/lotto-h9b` da `origin/lavoro/migliorie-6` (643ce1054), dalle due note basse del QA di H9 (`docs/report/qa-h9.md`). Nessuna prova nel browser: l'altezza vera degli avvisi a 375 px e la prova «build A poi B» sono da QA.

| Nota QA | Esito |
|---|---|
| 1. Chunk lazy mancante a scheda aperta da più di 20 s: schermata intera «Qualcosa è andato storto» invece dell'avviso | **Corretto**: boundary locale; avviso sempre visibile; il resto della scheda resta |
| 2. Su mobile l'avviso copre l'ultimo pulsante della home | **Corretto** (contenitore unico + spazio sotto la home); due avvisi non si sovrappongono più |

## 1. Dove si ferma l'errore (advisor)

- **Perché l'avviso spariva**: `PwaUpdateNotice` e `ChunkRecoveryNotice` erano figli dell'`ErrorBoundary` di primo livello: il suo ripiego a tutto schermo li smontava. Ora stanno **fuori** dal boundary (non usano `AuthProvider`).
- **`ChunkBoundary`** (un solo componente nuovo, `components/common/ChunkBoundary.tsx`): ferma solo gli errori di chunk (`isChunkLoadError`); **un errore che non è di chunk si rilancia in `render`** e arriva al boundary di primo livello come prima (test). La segnalazione al coordinatore è in `componentDidCatch`; con `reloading` (la pagina sta per ricaricarsi) mostra il caricamento, altrimenti il ripiego locale «Questa parte non si è caricata — Ricarica» (il pulsante salva prima i personaggi, `reloadAfterFlush`). Niente «Riprova»: `React.lazy` tiene il rifiuto in cache. `resetKey` (pagina, scheda): cambiandola il ripiego sparisce e torna il contenuto buono (test). `silent`: per i modali, ripiego vuoto (basta l'avviso).
- **Dove**: le rotte (`RouteChunkBoundary` con `resetKey` = pathname, **dentro** `ResponsiveLayout` per tenere la navigazione, e attorno alle rotte della scheda); le schede della scheda (`SheetTabContent`, `resetKey` = scheda attiva); i modali e i browser lazy di `DesktopCharacterLayout`: lì `Suspense` è importato come `ChunkSuspense as Suspense` (un solo punto, nessuno dei ~15 siti toccato; i modali sono montati solo mentre sono aperti, quindi chiudere il modale azzera il boundary; l'unico sempre montato, il dettaglio dell'azione, ha `resetKey` = nome dell'azione). Non toccati gli altri `Suspense` (`ClassModalHost`, `CombatantConditions`, `SessionQueueGate`): restano coperti dal boundary delle rotte.
- Test DOM (`ChunkBoundary.dom.test.tsx`, 4): chunk lazy mancante dopo 21 s (orologio fissato prima dell'import, `pageStartedAt` è del modulo): avviso presente, resto della scheda presente, nessuna schermata «Qualcosa è andato storto», nessuna scrittura in `sessionStorage`; errore non di chunk rilanciato; `resetKey`; `silent`. **Rosso prima**: il modulo non esisteva (e prima del fix la scheda spariva dietro l'ErrorBoundary).

- **Rilievo della revisione, corretto**: gli avvisi fuori dall'ErrorBoundary non avevano un boundary proprio (un errore nel loro render avrebbe smontato tutta l'app). `NoticeBoundary` (`components/common/NoticeBoundary.tsx`, minimo: rende `null` e scrive in `console.warn`) avvolge `.pwa-notice-stack` in App.tsx. Test `NoticeBoundary.dom.test.tsx` (3): un avviso che lancia non smonta il resto dell'app; senza errori rende i figli; App.tsx usa il boundary. **Rosso prima**: modulo assente.

## 2. Mobile: avvisi in basso

- Letto `docs/CSS-MAPPA.md` («Prima di toccare un CSS»): regole in `pwa-update-notice.css` (già caricato da `PwaUpdateNotice`/`ChunkRecoveryNotice` in tutta l'app), nessun `!important`, nessuno stile in linea, token invece di numeri.
- **Sovrapposizione dei due avvisi** (la verifica dell'advisor, confermata dal CSS): stessa classe, stessa posizione fissa (basso a destra): dopo un deploy possono comparire insieme e si coprirebbero. Ora stanno in **un contenitore fisso** `.pwa-notice-stack` (App.tsx) che li impila (`flex-direction: column`, gap 0.5rem); dentro il contenitore i figli non sono più fissi; il contenitore lascia passare i clic dove è vuoto. Un avviso da solo fuori dal contenitore resta fisso come prima.
- **La home scorre oltre**: `.home-page-minimal` (la home scorre sul documento) ha `padding-bottom` finché un avviso c'è: `--pwa-notice-clearance` (10rem + area sicura) con uno, `--pwa-notice-clearance-two` (17rem + area sicura) con due. Token **proprio**: `--action-notice-clearance` sta in `action-notice.css`, che la home non carica. Solo la home: le pagine a schermo pieno (scheda) non hanno scroll sul documento.
- Test sul CSS e su App.tsx (`noticeStack.test.ts`, 3): contenitore fisso e a colonna, figli statici, App.tsx lo usa, token e regole della home. Rosso prima.

- **Margine della home a ogni larghezza (decisione del coordinatore)**: lo spazio sotto la home (`padding-bottom` con un avviso presente) vale a tutte le larghezze, non solo su mobile. Resta così, **voluto**: anche a 1440 px l'avviso (fisso in basso a destra) copre l'angolo della home, quindi lo spazio serve ovunque.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `pwa-update-notice.css` (il file dell'avviso e già caricato dalla home) perché è quello che governa l'aspetto e la posizione degli avvisi; riga aggiunta alla mappa.
- Elementi toccati: `.chunk-fallback` (ripiego locale, classe e non stile in linea), `.pwa-notice-stack`, `.pwa-notice-stack > .pwa-update-notice` (basso a destra, tutte le pagine), `.home-page-minimal` (home, solo con un avviso presente), token `--pwa-notice-clearance`, `--pwa-notice-clearance-two`.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.pwa-update-notice` (un avviso) | non misurato: nessun browser (26rem × altezza del testo) | stessa posizione, dentro il contenitore (26rem) | non misurato (343 px di larghezza, fisso) | stessa larghezza (min(26rem, 100vw − 2rem)), dentro il contenitore |
| `.home-page-minimal` padding-bottom con un avviso | non misurato (var(--space-8) = 2rem) | non misurato (10rem + area sicura) | non misurato (2rem) | non misurato (10rem + area sicura; 17rem + area sicura con due) |

Non misurato: nessun browser aperto; i valori sono quelli scritti nel CSS. L'altezza reale dei due avvisi (che decide se 10rem/17rem bastano) va misurata nel QA.

## Comandi eseguiti

- Test mirati: `ChunkBoundary.dom` (4), `ChunkRecoveryNotice.dom`, `ErrorBoundary`, `noticeStack` (3), `actionNoticeClearance`, `SheetTabContent`, `DesktopCharacterLayout*`, `i18n`, `keyboardControls` (24 file): verdi; `tsc -b` pulito; eslint senza errori.
- `test:guardie` e i quattro file chiesti: dopo il via del coordinatore (sezione «Controlli pesanti»).

## Test visti rossi prima del fix

- `ChunkBoundary.dom.test.tsx` (modulo assente; senza boundary la scheda spariva), `noticeStack.test.ts` (nessun contenitore, nessun token).

## Da ricontrollare nel browser

1. Scheda aperta da più di 20 s, build nuova servita, apri una scheda/tab/pagina il cui chunk manca: compare l'avviso in basso a destra e il ripiego locale «Questa parte non si è caricata — Ricarica»; il resto della scheda e la navigazione restano; cambia tab: il contenuto buono torna.
2. Mobile 375 px, home con un avviso (aggiornamento o contenuti mancanti): si scorre fino all'ultimo pulsante («Custom Pack») sopra l'avviso; con i due avvisi insieme sono impilati, non sovrapposti.
3. Un modale lazy che non si carica (browser dei talenti, ecc.): nessuna schermata intera, solo l'avviso.

## Checklist

1. Test rosso prima del fix: **sì**.
2. Stringhe en/it: **sì** (`chunk.partFailed`, riuso di `chunk.reload` e `gameData.loading`; ripiego bilingue nel componente).
3. Nomi inglesi nell'interfaccia italiana: **sì**.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: **sì**.
8. Desktop e mobile: da ricontrollare (sopra); CSS letto da CSS-MAPPA.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: **sì**; altezze e due build dichiarate non misurate.
11. Regola dal manuale: n.a.
12. Advisor: **sì**, una consultazione prima del codice (sotto).

## Controlli pesanti

- `test:guardie`: esito **verde** (98 s). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file verdi. `check:delegato --base origin/lavoro/migliorie-6`: eseguito dopo questo commit (esito nel messaggio al coordinatore).

## Decisioni richieste

- Nessuna.

## Advisor

- Una consultazione prima del codice. Ha cambiato: avvisi fuori dall'ErrorBoundary di primo livello; un solo `ChunkBoundary` (+ `ChunkSuspense`) in pochi punti invece dei ~30 `Suspense`; errori non di chunk rilanciati; segnalazione in `componentDidCatch`; `reloading` = caricamento; niente «Riprova»; `resetKey` e unmount per azzerare; contenitore unico dei due avvisi con token proprio; altezze dichiarate non misurate.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: un avviso globale montato DENTRO un ErrorBoundary scompare insieme alla scheda → un test che cerchi i componenti `*Notice` montati come figli di `<ErrorBoundary>` in App.tsx.
