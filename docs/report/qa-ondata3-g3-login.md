# QA ondata 3, giro 3 mirato: righe con login

- Base: `origin/lavoro/migliorie-6` a `0ca831fc6`, branch `claude/qa-o3-g3-login`.
- Server: 5181 (GM, account con login) e 5182 (giocatore, account con login), `npx vite` sullo stesso worktree, riavviati dopo l'allineamento.
- Browser: pannello del browser dell'app (Chromium), larghezze 1440×900 e 375×812 con `resize_window`. Il pannello era nascosto: gli screenshot escono neri, quindi l'osservato è il testo letto dal DOM della pagina (testo esatto tra virgolette).
- Stato creato solo dalla UI. Fixture importate con «Importa da file» (nuovo id). Dialoghi `window.confirm`: il testo è letto sostituendo `confirm` con una funzione che registra il messaggio e risponde «Annulla» (false) o «OK» (true); il resto del percorso è il codice dell'app.

- Dadi 3D con il pannello nascosto: il totale mostrato subito dopo il clic è provvisorio e quello vero arriva circa 6 s dopo (stesso orario, valore diverso). Le prime prove del mazzo 10 leggevano il provvisorio e sono state scartate. Le righe del mazzo 10 qui sotto leggono il totale 9 s dopo il cambio d'orario. In sessione i dadi sono confermati anche dal registro del GM («1d20+6 [20]», «1d20+6 [1]»).

Legenda: OK = osservato uguale all'atteso. DIF = diverso, con testo esatto. NP = non provato, con motivo. «Ricetta errata» = sbagliata la ricetta, non l'app.

## Esito

**Righe del brief:** 15. **OK:** 14. **DIF:** 1, bassa (f1-5 FL-A2: nomi inglesi nell'anteprima Élite).

Due parti non sono provate:
- f1-7 passo 4: facoltativo, serve un terzo account.
- G-7: il messaggio «Codice copiato!» non si vede, perché il pannello del browser nega gli appunti. Il resto di G-7 è OK.

| Fonte | Riga | Esito |
|---|---|---|
| fix-qa-o3-g2-f1 | 1 DIF-A1 | OK (375 e 1440) |
| fix-qa-o3-g2-f1 | 2 DIF-A2 | OK (375 e 1440) |
| fix-qa-o3-g2-f1 | 3 FL-A5 | OK (375 e 1440) |
| fix-qa-o3-g2-f1 | 5 FL-A2 | **DIF bassa**: anteprima Élite con «Jaws», «Tail», «Stunning Shock»; selettore d'iniziativa e copia salvata OK |
| fix-qa-o3-g2-f1 | 6 FL-A1 | OK |
| fix-qa-o3-g2-f1 | 7 FL-A3 | OK (passi 1-3); passo 4 facoltativo, NP: terzo account |
| fix-qa-o3-g2-f1 | 8 FL-A4 | OK |
| fix-qa-o3-g2-f1 | 9 Elimina mostro | OK |
| mazzo-naturali | 6 suggerimento GM | OK |
| mazzo-naturali | 9 CD 17 | OK |
| mazzo-naturali | 10 regola del livello | OK (sessione spenta/accesa, senza sessione) |
| fix-giro-o3-g2 | 1 «Nota» | OK (1440 e 375) |
| fix-qa-o3-g2-r1 | Seugathi / Shade | OK |
| qa-ondata3-g2-G | 3 FL-3 | OK |
| qa-ondata3-g2-G | 7 FL-2 | OK su righe, misure e testo nascosto; messaggio di copia non osservabile (appunti negati) |

## Righe

| Riga | Larghezza | Esito | Osservato |
|---|---|---|---|
| f1-8 FL-A4 | 1440 | OK | `/gm/session` in italiano: pulsante «Apri il Pannello GM completo». |
| f1-9 Elimina mostro | 1440 | OK | «Crea mostro» → nome «QA da cancellare» → «Salva mostro» («Mostro salvato.») → selezionato → «Elimina mostro»: dialogo «Eliminare «QA da cancellare»? Non si può annullare.». Con «Annulla» il mostro resta in elenco («QA da cancellare · Livello 0»); con «OK» sparisce. Nota: «Crea mostro» salva subito una voce «Mostro senza nome · Livello 0», che poi ho rinominato «QA da cancellare». |
| f1-5 FL-A2 | 1440 | DIF | Archivio → «Anguilla Elettrica» → «Élite». Righe giuste: «Abilità e bonus: Atletica +6, Furtività +7 → Atletica +8, Furtività +9», «Danno: … 1d6+3 perforante → 1d6+5 perforante». Righe con nomi inglesi: «Bonus di attacco: Jaws +6 → +8», «Danno: Jaws 1d6+3 perforante → 1d6+5 perforante», «Bonus di attacco: Tail +6 → +8», «Danno: Tail 1d4+1 contundente più 1d4 elettricità più stunning shock → 1d4+3 contundente più 1d4 elettricità più stunning shock», «Testo di Stunning Shock CD 17 → CD 19». Atteso: «Fauci», «Scossa Stordente». Lo statblock sopra dice invece «Fauci +6 (Senz'armi)», «Coda +6 (Agile)», «Scossa Stordente». Selettore «Prova usata per l'iniziativa del mostro»: «Percezione +4», «Atletica +6», «Furtività +7» (OK). Copia salvata («Anguilla Elettrica (Élite) è stato aggiunto al tuo bestiario come copia modificabile.») → «Editor Bestiario»: campi «Jaws», «Tail», «Stunning Shock» in inglese (OK). |
| G-3 FL-3 | 1440 | OK | Sessione attiva 286E71BA; copia dell'Anguilla dall'archivio, «Creatura» → «Cerca nel Bestiario» «anguilla» → «Aggiungi» due volte: righe «Anguilla Elettrica 1» e «Anguilla Elettrica 2». «Livello del gruppo» 8: «Anguilla Elettrica 1 (livello 1) è più di 4 livelli sotto il gruppo: non dà PE. Non entra nel conteggio.» e la stessa per «Anguilla Elettrica 2». In inglese: «Electric Eel 1 (level 1) is more than 4 levels below the party: it gives no XP. It is not counted.» (e «Electric Eel 2»). |
| fix-giro-o3-g2 «Nota» | 1440 | OK | `/gm/monsters` → «Incontri» → «Nuovo incontro»: modulo largo 680 (116→796). «Nota (facoltativa)» 116→610, «Aggiungi creatura» 618→796, sulla stessa riga in fondo a destra. Pericolo: «Nome (facoltativo)» 370→612, «Aggiungi pericolo» 620→796. |
| fix-giro-o3-g2 «Nota» | 375 | OK | Modulo largo 268 (54→322); «Creatura del bestiario», «Quante», «Nota (facoltativa)» e «Aggiungi creatura» ciascuno largo 268, uno sotto l'altro; pericolo uguale («Nome (facoltativo)» largo 268). `scrollWidth` 375. Il menu con «QAO2 creatura dal nome piuttosto lungo per la tendina (Livello 0)» scelto resta 54→322. |
| mazzo 6 suggerimento GM | 1440 | OK | `title` dell'interruttore «Mazzo dei critici»: testo identico all'atteso, da «Carte del colpo critico e del fallimento critico sui tiri per colpire dei mostri…» a «…In una sessione il mazzo è unico per tutto il tavolo.». In inglese identico a `criticalDeck.gmHint` di `en.ts` («Critical hit and critical fumble cards on the attack rolls of the monsters: … In a session the deck is one for the whole table.»). |
| mazzo 9 CD del mostro | 1440 | OK | Anguilla Elettrica, «Tira colpire: 1° attacco +6» → «Colpo» ripetuto (9 pescate) con «Mostra le altre righe»: carta n. 42 «Botta allo Scudo», «Effetto critico: Il bersaglio deve superare un Tiro Salvezza Riflessi CD 17 o lasciar cadere uno scudo che tiene.» |
| mazzo 10 regola del livello, sessione, Variante spenta | 1440 | OK | Sessione F3394477, giocatore su 5182 con «QA3 Guerriero armi L8» (livello 8, importato dalla UI nel giro 2 dalla fixture `O3S1-guerriero-armi-L8.json`), «Livello del gruppo: Auto: 8». Anguilla Elettrica (livello 1), «Tira colpire: 1° attacco +6» ripetuto. 20 naturale (00:50:06, totale 26): banner «NATURALE 20!», nessun `.critical-deck-suggest`, solo «Mazzo dei critici, pesca: Colpo Fallimento Ultima carta». 1 naturale (00:44:32, totale 7): banner «NATURALE 1!», nessun pulsante, stessa riga a mano. |
| mazzo 10, GM senza sessione, Variante spenta | 1440 | OK | «Esci (resta aperta)» (la pagina mostra «Crea sessione», «Sessione recente: F3394477»). 20 naturale (00:59:07): «NATURALE 20!», nessun pulsante evidenziato, solo «Colpo» / «Fallimento». 1 naturale (00:52:31): «NATURALE 1!», nessun pulsante. |
| mazzo 10, sessione, Variante mortale accesa | 1440 | OK | Interruttore «Variante mortale» nel riquadro «Carte rimaste» acceso (salvato `deadly: true`). 20 naturale (00:42:28): «NATURALE 20!» e pulsante «Pesca la carta del colpo critico» (`critical-deck-suggest is-hit`). 1 naturale (00:43:00): «NATURALE 1!» e «Pesca la carta del fallimento critico» (`is-fumble`). Dadi confermati dal registro della sessione del GM: «1d20+6 [20]» e «1d20+6 [1]». |
| f1-1 DIF-A1 | 375 | OK | Sessione F3394477, «Creatura» → nome «QA Goblin», iniziativa 30 → «Aggiungi al combattimento»; dettagli → «Rinomina»: `.gm-rename-input` (aria-label «Nome del combattente», valore «QA Goblin») 93×44; `scrollWidth` 375. |
| f1-1 DIF-A1 | 1440 | OK | Stesso campo 76×23, come prima. |
| f1-2 DIF-A2 | 375 | OK | Mostro «QAO2 creatura dal nome piuttosto lungo per la tendina» già presente nel bestiario (creato da un giro precedente, dalla UI): non ricreato. «Incontri» → «Nuovo incontro»: `select` 54→322 (largo 268, alto 44), anche con quel mostro scelto (`scrollWidth` del select 266 = `clientWidth`); pagina `scrollWidth` 375. Il menu nativo aperto non si legge dal DOM: misurato il riquadro. |
| f1-2 DIF-A2 | 1440 | OK | `select` largo 452 come prima. |
| f1-3 FL-A5 | 375 | OK | Archivio → «adept» → «Liv. -1 Adepto»: «Stordimento», «Individuazione del Magico», «Mano Telecinetica» alti 45; testo «Trucchetti (1°)Stordimento, Individuazione del Magico, Mano Telecinetica» con le virgole; la riga va a capo una volta (top 1203 e 1222, passo normale di 19 px), `scrollWidth` 375. |
| f1-3 FL-A5 | 1440 | OK | Stessi link alti 19, come prima. |
| G-7 FL-2 | 375 | OK, salvo il messaggio di copia (vedi sotto) | Vista «Sessione», sessione F3394477, mazzo acceso, «Carte rimaste» chiuso. Righe tra le linguette (64-145) e il pannello: 1 «Carte rimaste» / «Mazzo dei critici»; 2 «F3394477» con le due copie; 3 «Chiudi sessione»; 4 «Esci (resta aperta)»; 5 «Sessione | Libreria oggetti | Incontri | Tesoro»; 6 «Giocatori 1 (1 online) | Note | Difficoltà». Codice (top 211) e copie (top 205) sulla stessa riga; copie 44×44, testo «Copia codice» / «Copia link invito» solo per lettore di schermo (`.gm-ctl-label` `position: absolute`, `clip: rect(0 0 0 0)`). **Messaggio «Codice copiato!» / «Link copiato!» non osservabile qui:** il pannello del browser nega gli appunti (console: «NotAllowedError: Failed to execute 'writeText' on 'Clipboard': Write permission denied.»), quindi `handleCopyCode` non arriva a `setCopiedCode(true)`; il pulsante resta icona. |
| f1-6 FL-A1 | 1440 | OK | Fixture `A-guerriero-rune-incorporate-L5.json` importata su 5182 («Personaggio importato come nuovo personaggio.»). GM: sessione nuova F3394477, «QA Goblin» iniziativa 30. Giocatore: `/join` → codice → «Avventuriero sconosciuto (Livello 5)» → «Entra nella sessione» → «Apri scheda». Riquadro dell'iniziativa (era già aperto all'apertura della scheda: la pillola non è servita): «Iniziativa ¦ Round 1 ¦ — ¦ QA Goblin: 30Mostro ¦ Anguilla Elettrica: 0Mostro ¦ Avventuriero sconosciuto: 0Tu»; etichetta «Tu» con fondo `rgba(59, 130, 246, 0.2)` e testo `rgb(147, 197, 253)` (blu). «Menu» → «Passa a Inglese»: «Initiative ¦ Round 1 ¦ — ¦ QA Goblin: 30Monster ¦ Electric Eel: 0Monster ¦ Unknown Adventurer: 0You». |
| f1-7 FL-A3 passi 1-3 | 1440 | OK | Giocatore in inglese, GM in italiano. 1) `/characters`: carta «Unknown Adventurer / LV. 5»; scheda aperta: in testa «Unknown Adventurer». 2) `/join`: «Select your character:» con «Unknown Adventurer (Level 5)» → «Join session»: «Connected as: Sacrifar» e sotto «Unknown Adventurer» (prima riga = account, seconda = scheda). 3) GM `/gm/session`: elenco giocatori «Sacrifar» / «· Avventuriero sconosciuto»; `/gm/monsters` → «Iniziativa»: riga «Avventuriero sconosciuto» («Condizione: Avventuriero sconosciuto», «…iniziativa…: Avventuriero sconosciuto (0)»). Tiro del giocatore (riga «Athletics», «Roll Athletics»): sul GM «Tiri della sessione» due carte nuove firmate «Avventuriero sconosciuto» (`.gm-roll-who`), «· Prova di Atletica», «PUBBLICO». Dopo due «Passa al successivo» il pulsante dice «Passa al successivo Avventuriero sconosciuto» e il suo `title` è «Prossimo: Avventuriero sconosciuto». Mai «Unknown Adventurer», «Personaggio» o il nome dell'account sul GM. |
| f1-7 FL-A3 passo 4 | — | NP (facoltativo) | Serve un terzo account, che non c'è: chiuso con il test di SessionQueue come dice la ricetta (decisione utente 2026-12-02). |
| r1 Seugathi Servant | 1440 | OK | Archivio → «seugathi servant» → «Seugathi Servant»: «+1 di stato a tutti i tiri salvezza contro la magia · Passiva» e la riga della nota dei TS «+1 di stato a tutti i tiri salvezza contro la magia». In inglese: «+1 status to all saves vs. magic». |
| r1 Shade (Astral Plane) | 1440 | OK | «Linguaggi: (una lingua parlata in vita (come il Comune))». In inglese: «Languages: (any one spoken in life (such as common))». |
| G-7 FL-2 | 1440 | OK | Pulsanti a parole «Copia codice» (128×26) e «Copia link invito» (146×26), etichetta `position: static`. |

## Fuori lista

- **FL-G3-1, bassa.**
  - Se la copia del codice o del link non riesce, la UI non mostra niente: `handleCopyCode` / `handleCopyLink` scrivono solo in console («Failed to copy code: NotAllowedError…»).
  - Visto qui perché il pannello nega gli appunti. Su un telefono senza permesso il GM non saprebbe che la copia non è avvenuta.
- **Nota, non difetto.** «Crea mostro» salva subito una voce «Mostro senza nome · Livello 0» («Mostro salvato.») prima di dare il nome. Va segnalato solo se non è voluto.

## Non verificato

- **Screenshot:** non disponibili, perché il pannello è nascosto e la cattura esce nera. Le prove sono i testi del DOM riportati sopra.
- **G-7, «Codice copiato!» / «Link copiato!»:** non osservabili (appunti negati dal pannello). Da riprovare su un browser vero o con il pannello visibile.
- **f1-2:** il menu nativo del `select` aperto non si legge dal DOM. Ho misurato il riquadro del `select` con il nome lungo scelto.
- **f1-6:** il riquadro dell'iniziativa era già aperto all'apertura della scheda, quindi il clic sulla pillola `.sheet-initiative-toggle-btn` non è stato provato.
- **FL-3 (G-3) a 375:** non rifatto. La ricetta non dà una larghezza ed è OK a 1440.

## Dati creati in questo giro

Tutti creati dalla UI; nulla cancellato tranne la voce di prova «QA da cancellare».

**GM:**
- Sessione nuova F3394477, lasciata aperta con «Esci (resta aperta)».
- Nella sessione 286E71BA (già aperta dal giro 2): «Anguilla Elettrica 1» e «Anguilla Elettrica 2» nel tracciato e 9 carte pescate dal mazzo del tavolo.
- Nella sessione F3394477:
  - «Anguilla Elettrica» e «QA Goblin» nel tracciato, turno avanzato di due;
  - circa 160 tiri «Solo GM» dell'Anguilla nel registro;
  - due «Prova di Atletica» del giocatore.
- Bestiario:
  - una copia «Anguilla Elettrica (Élite)» (livello 2);
  - una copia «Anguilla Elettrica» (livello 1);
  - «QA da cancellare», creata e poi eliminata con «Elimina mostro».
- Interruttore «Variante mortale» del GM rimesso spento.

**Giocatore (5182):**
- Seconda scheda «Avventuriero sconosciuto» importata da `A-guerriero-rune-incorporate-L5.json`, collegata alla sessione F3394477.
- Lingua dell'interfaccia lasciata in **inglese**: si rimette in italiano dal «Menu» della scheda.

Shamal, Taren e Horatio non sono stati toccati.
