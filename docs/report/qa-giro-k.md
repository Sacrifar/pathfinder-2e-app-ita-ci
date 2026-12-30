# QA giro K (con login)

Base: `origin/lavoro/migliorie-6` a 9c6fe9644 (contiene #224 J1, #226 K3, #227 K4, #228 K1, #229 K2). Branch `claude/qa-giro-k`.
Porte: 5181 (GM, account «Fabio Gatti») e 5182 (giocatore, account «Sacrifar»), Vite del worktree, dati rigenerati. Viewport 1440 (pannello a 1024 di larghezza reale per la 5182) e 375, lingua IT. Solo report: nessun fix al codice. Metodo: browser del pannello con script JS (nessun Playwright), PG di prova seminati in `localStorage` da `scripts/qa/fixtures/` con `id` nuovo `qa0k-*`.

## Tabella

| # | Riga | Esito | Larghezza | Osservato |
|---|---|---|---|---|
| 1a | K1: arma con rune e specializzazione (Q01 Spada Lunga +1 Colpitore) | OK | 1440 | carta «2d8+7»; finestra «2d8 + 7 tagliente», critico «(2d8+7)×2», triplo «(2d8+7)×3»; tiri 22 / 42 / 42 coerenti con i dadi |
| 1b | K1: senz'armi (Pugno) e Colpo di Scudo | OK | 1440 | carta «1d4+7» e «1d6+7», uguali alla finestra, ×2 e ×3 coerenti |
| 1c | K1: bomba con dadi di regola e danno extra (Fiala di Acido con extra 1d6 fuoco + 2 acido) | OK | 1440 e 375 | carta «1+2 +1d6» con icone acido e fuoco (aria-label), finestra «1+2 acido (+2 acido +1d6 fuoco)», critico «(1+2)×2 (+4 acido +1d6 fuoco ×2)» |
| 1d | K1: bomba con bonus manuale «1+3» | OK | 1440 e 375 | carta «1+3», finestra «1 + 3 acido», critico «(1+3)×2» |
| 1e | K1: bomba senza extra | OK | 1440 e 375 | carta «1», finestra «1 acido», nessuna differenza |
| 2a | K2: Armor of the Holy Warrior con resiliente superiore | OK | 375 (letto dalla tab Difesa) | TS +24 / +23 / +22 contro Half Plate con le stesse rune +23 / +22 / +21: +1 su ogni TS (resiliente +2 → +3) |
| 2b | K2: Untrained Improvisation (B7) | OK | 1440 | Fighter L12: abilità non addestrate +13 / +15 con il talento, +1 / +3 senza: +12 (livello), non doppio |
| 2c | K2: Colpo di postura del Monaco con Bendaggi (Handwraps +2, Colpo superiore, rune di fuoco) | OK | 1440 | Pugno 3d6+7 +27; Posizione del Drago: Coda del Drago 3d10+7 (+26) con dado e icona fuoco; Posizione della Tigre: Artiglio della Tigre 3d8+7 (+27) con icona fuoco; rune giuste in entrambe |
| 3a | K3: Colpo del giocatore, critico ×2, triplo ×3 nel registro del GM | OK | 1440 | «Attacco: Spada Lunga = 14 / 1d20+1», «(2d8) ×2 = 16 [5,3]», «(2d8) ×3 = 12 [2,2]», icona «tagliente» (aria-label) |
| 3b | K3: 20 naturale (pillola) | non provato | – | i dadi 3D non si forzano (`Math.random` non governa i dadi) |
| 3c | K3: danno persistente con tipo, incantesimo, bacchetta | OK | 1440 | «1d6 fuoco persistente [3]», «Tiro del danno: Palla di Fuoco 6d6 fuoco = 23 [4,5,3,3,2,6]» (somma esatta), bacchetta con il nome completo. Il tipo del persistente e del fuoco è nel testo, non in un'icona (nessuna icona per il fuoco nel registro: coerente con le righe già presenti) |
| 3d | K3: prova secca (pubblica) | OK | 1440 | «Bacchetta … : Prova secca CD 10 = 10 / 1d20 [10]» PUBBLICO. Prova secca segreta: non provata |
| 3e | K3: iniziativa di giocatore | OK | 1440 | «Iniziativa (Percezione) = 32 / 1d20+28 [4]», il tracker mostra «QA-K Mago: 32» |
| 3f | K3: tiro di mostro dal GM | OK | 1440 | «Pitborn Adept · Staff - Tira colpire (1° attacco) = 19 / 1d20+6 [13]» e «Tira danno = 4 / 1d6 [4]» (contundente), entrambi «SOLO GM» |
| 3g | K3: iniziativa di mostro | dubbio | 1440 | vedi anomalia 1 |
| 3h | K3: tiri della sessione vecchia E86D9732 (7 tiri QA-I) | OK | 1440 | la sessione esiste ancora; i tiri vecchi si leggono (persistente triplo/critico ×2 «(2d6 acido persistente) ×3 = 12 [1,3]», prova secca, Palla di Fuoco 26) e convivono con i nuovi: totale 19 voci |
| 4a | K4: Punti Focalizzazione | OK | 1440 e 375 | Bardo L20: «PUNTI FOCALIZZAZIONE» con le gemme nella sottotab Incantesimi di focalizzazione, incantesimi (Controperformance, Inno Coraggioso) con «Lancia» |
| 4b | K4: buff attivi | OK | 1440 e 375 | desktop: «Benedizione +1, Stato, 3r» (`active-effect-card`); mobile: `.mobile-buff` «Benedizione +1» nella tab Difesa; nessun overflow orizzontale (scrollWidth 375) |
| 4c | K4: console | OK | 1440 e 375 | nessun errore in console sulle schede Bardo/Monaco/Fighter/Bombardiere (le uniche righe rosse sono del mio errore di fixture, anomalia 2) |
| 5a | J1: rimandi «Effetto: …» con i nomi nuovi | OK | 1440 e 375 | Carne Secca d'Uro → «Effetto: Resistenza dell'Uro»; Dadao Furia Tonante → «Effetto: Danza Tonante»; Arco Corto Canoro → «Effetto: Canzone Lenitiva»; Bastone di Liana → «Effetto: Avanti, Marsch!» |
| 5b | J1: stessi nomi nella libreria Effetti (+Bonus → Effetti) | non verificabile | 1440 | la libreria ha 408 effetti e nessuno dei nomi nuovi (cerca «Lenitiv», «Marsch», «Tonante», «Uro», «Manomess» → solo «Tonico Lenitivo», «Scudo Danzante», «Piuma della Baldanza Infondata» e 7 con «Uro» non di J1): quegli effetti esistono solo come rimandi; la parità si vede nei test (`effectNamesIt.test.ts`), non a schermo |
| 5c | J1: rimando «Manomettere» (Armatura/Arma Manomessa) | non provato | – | verificato solo con la funzione `parseUUIDAnnotation` («Armatura Manomessa (Successo)», «Arma Manomessa (Successo critico)»), non nella scheda del talento |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Iniziativa di mostro dal GM: dopo aver cambiato la selezione con il menu «Mostro selezionato» (evento `change` sintetico del mio script) il tiro «Tira iniziativa» è finito nel registro come «Mostro senza nome» (1d20+0 = 15) invece di «Pitborn Adept». Può essere un artefatto del mio cambio di selezione, da rifare con clic reale prima di dichiararlo un difetto.
2. Una scheda con un talento salvato con `choices: {}` (oggetto invece di array) manda l'app in «Qualcosa è andato storto» (`featChoiceMigration.ts:33`, `migrateFeatPlanChoices`: `(entry.choices || [])` non iterabile). Errore della mia fixture; i salvataggi dell'app scrivono array. Solo robustezza.
3. Descrizione del Dadao Furia Tonante: nel testo italiano resta «Infondi al thundering fury dadao la velocità del fulmine…» (nome inglese minuscolo nella frase).
4. Nell'intestazione del Carne Secca d'Uro compare «f (concentrazione)»: il simbolo dell'azione libera è reso come lettera «f» nel testo (può essere un glifo dell'icona).

## Dati lasciati nel cloud (da cancellare)
Account GM («Fabio Gatti», 5181), personaggi con `id` `qa0k-q01`, `qa0k-q05`, `qa0k-q05h`, `qa0k-bomba`, `qa0k-ahw`, `qa0k-hp`, `qa0k-ui`, `qa0k-bardo` (nomi «QA-K …»).
Account giocatore («Sacrifar», 5182): personaggio `qa0k-mago` («QA-K Mago»), collegato alla sessione E86D9732; tiri nel registro della sessione (12 voci nuove: QA-K Mago ×10, Pitborn Adept ×2, «Mostro senza nome» ×1).
Sessione E86D9732: il GM è ancora dentro, il giocatore è ancora connesso.
Nessuna modifica ai personaggi reali (Horatio, Taren Voss, Shamal Whitecloud).

## Non verificato
- 20 naturale e pillola «critico» nel registro (dadi non forzabili); prova secca segreta; danno persistente con critico ×2/×3 nuovi (letti solo quelli vecchi); K3 a 375.
- Libreria Effetti con i nomi nuovi (non presenti nella libreria, vedi 5b).
- Nessun `check:delegato`, nessun test: questo giro è solo QA nel browser.
- Il pannello del browser era nascosto durante le prove: nessuno screenshot, tutto letto dal DOM.
