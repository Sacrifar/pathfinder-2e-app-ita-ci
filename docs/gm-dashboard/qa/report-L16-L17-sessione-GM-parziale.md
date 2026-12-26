# QA L16/L17 con sessione GM (parziale, 2026-11-16)

Coord-A, browser integrato: GM su localhost:5173 (sessione A0C38A44), giocatore su localhost:5198 («QA Guerriero», id cc93b750-…). Punta bdcd7937. Lista: `docs/gm-dashboard/qa-L16-L17-da-ricontrollare.md`.

Nota ambiente: il dev server avviato il giorno prima serviva codice vecchio (SessionPanel senza `onPlayerConditions`); riavviati 5173 e 5198 prima del QA. `.claude/launch.json`: `qa-giocatore-b` ora sulla porta 5198.

| Voce | Esito | Osservato |
|---|---|---|
| L17-10 (a) Spaventato 2→3, Morente max 4 sul PG | OK | 2 poi 3 sostituisce; Morente 6 scritto a mano → «Morente 4», con «Implica anche: Privo di Sensi». Rimozione con × non ancora provata |
| L17-10 (b) giocatore vede chip senza pulsanti | OK | Mobile 375 (Iniziativa) e desktop 1440 (SheetInitiativePanel): chip PG e mostro, nessun pulsante di rimozione |
| L17-10 (c) Firestore reale | OK | Scrittura del GM accettata, chip arrivano al giocatore |
| L17-10 (d) rimozione dal tavolo | OK | Riga e chip spariscono; al rientro col codice il PG torna senza condizioni |
| L17-10 (e) riga PG con più chip a 1440 | OK | Righe 102/118 px, scrollWidth = clientWidth. GM mobile 375: DA FARE |
| L17-10 (f) sessione gmless | OK (lato giocatore) | Nella sessione 2ACAF102 nessun «+» sulle righe PG |
| L16-6 «+ Creatura» | OK (successo) | «Aggiunto: Giant Anaconda × 2»; omonimi numerati 1/2. Fallimento reale e barra a 375: DA FARE |
| L17-8 «CD non valida» a 1440 | OK | «CD non valida: scrivi un numero da 1 a 99». 375 e Push 3 m: DA FARE |
| L17-9 «Applica a…» | DA FARE | Ultimo passo: Atletica (Afferrare) dell'anaconda 2 con CD 25, totale 38, esito da leggere nel riquadro |

## Osservazioni (bassa, da valutare)
- O1: tiro di Atletica con CD non valida e 1 naturale: pannello dadi e registro dicono «Fallimento critico» senza CD (totale 22). Senza CD l'esito non dovrebbe comparire. File sospetto: etichetta nat 1 nel registro/pannello dadi (comportamento forse preesistente).
- O2: il giocatore vede ▲▼ «Sposta su/giù nell'iniziativa» anche sulle righe dei mostri in una sessione con GM (mobile e desktop). Da verificare se è voluto (ordine solo locale?).

## Decisioni del coordinatore su O1/O2 (2026-11-16)
- O1: comportamento preesistente (dal primo commit delle sessioni GM, `SessionPanel` mostra la pillola su `isCritFailure` = 1 naturale, a prescindere dalla CD). Nessun fix in questa fase; registrato in BUG-REGISTRO come bassa (la pillola dovrebbe dire «1 naturale» o comparire solo con una CD).
- O2: voluto. `firestore.rules` («Manual initiative order: any member (GM or player) may reorder the shared table»): il riordino condiviso è permesso a tutti i membri. Nessun fix.

## Seconda tornata (2026-11-16 mattina, Coord-A, punta 5f96c6b2)
Nota ambiente: anche dopo il riavvio delle 01:06 il dev server NON aveva il codice di L17-6b (unito dopo): `GMMonsterStatBlock.tsx` servito senza `gm-recharge-row`. Riavviati di nuovo 5173 e 5198. Regola: dopo ogni merge riavviare i dev server prima del QA.

| Voce | Esito | Osservato |
|---|---|---|
| L17-9 «Applica Afferrato a…» | OK | Anaconda 2, CD 25, totale 34 «Successo: Afferrato». Menu: «Goblin Warrior · 0», «Giant Anaconda 1 · 0» (la riga che attacca è esclusa, omonimi numerati), «QA Guerriero». Esc e clic fuori chiudono. Scrittura reale su mostro e PG: chip «Afferrato» con «Implica anche…» nelle righe |
| L17-10 (a) × sul PG | OK | Il chip sparisce dalla riga del PG |
| L17-6b 1 «Usa (1d4)» | OK | White Dragon (Young) 2: tiro «Breath Weapon - Ricarica» nel registro (Solo GM), a dadi fermi «In ricarica: 2 round» con − / + e «Ricarica ora» |
| L17-6b 2 tick e avviso | OK | Turno del drago nel round 1: resta 2 (usato nel round); round 2: 1; indietro + avanti: resta 1; round 3: chip «Breath Weapon ✓», «Pronta» nello statblock, avviso «Breath Weapon ora disponibile» sotto la barra |
| L17-6b 3 clic sul chip | OK | Con il Goblin selezionato, il clic porta a White Dragon (Young) + riga 2; a 375 apre la vista Mostro |
| L17-6b 4 due draghi | OK | Drago 1 senza chip né contatore mentre il 2 ricarica |
| L17-6b 5 frequenza | OK | Frost Drake: «Usi: 0/3» → 1/3, 2/3, 3/3 con «Usa» disattivo; «Azzera usi» → 0/3 |
| L17-6b 6 ricarica su evento / giorni | NON PROVATO | Nessun mostro adatto già nel bestiario; coperto solo dai test (`monsterRechargeUi`) |
| L17-6b 7 offline | NON PROVATO | Rete non disattivabile nel browser integrato; coperto dai test |
| L17-6b 8 nessun «Usa» dall'archivio | OK | Archivio creature (White Dragon): nessun pulsante «Usa» |
| L17-6b 8 a 375 | DIFETTO | Vedi D1-D3 |
| L17-8 «CD non valida» a 375 | OK | Messaggio sotto il campo, nessuno sbordo. «Push 10 feet → 3 m»: NON PROVATO (nessun mostro con distanza nel tavolo; coperto dai test) |
| L16-6 barra a 375 | OK | Barra del turno sticky sotto l'intestazione; il pannello «+ Creatura» finisce a 751 px, esattamente sopra la barra delle viste (751) |
| L16-6 fallimento reale | NON PROVATO | Firestore non rifiuta nulla nella sessione di prova |
| Cheat sheet | OK | Ricerca «afferrare»: gruppi In combattimento + Mostri; schede `<summary>` (tastiera nativa); «Testo completo» si chiude con Esc lasciando aperto il cheat sheet |
| Tiri 3D | OK | Pannello dadi globale dell'app (centrato), come per gli altri tiri |
| 50/30 tiri, «Rinnova PF temporanei» su mobile | NON PROVATO | Fuori tempo in questa tornata |

### Difetti (375x812, /gm/monsters?tab=combat, 7 combattenti)
- D1 (media): nomi dei mostri nel tracker larghi 15-22 px («G o.», «Gi a…», «W h…»); il PG ha 95 px. File: `src/styles/gm-mobile.css:178` e riga del tracker in `SessionPanel.tsx`.
- D2 (media): nella riga del combattente di turno il chip di ricarica «Breath Weapon ✓» (127 px) si sovrappone a checkbox, ▷, iniziativa e «passa»; nome a 0 px.
- D3 (bassa): vista Mostro, «Combattente in tabella:» + select sborda (right 385, scrollWidth 385). File: `src/styles/gm-creatures.css:175`.
Fix delegati a riserva-01 (`local_45d789d7`), 2026-11-16.
