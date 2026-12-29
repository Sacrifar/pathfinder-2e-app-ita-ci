# QA L16/L17: voci «Da ricontrollare nel browser» raccolte dai report

Base per la lista chiusa del QA finale (desktop 1440/1920 + mobile 375). Una sezione per lotto.

## L17-10 condizioni sui PG (riserva-03)
- (a) Rimozione con × e Spaventato 2→3, Morente max 4 sul PG.
- (b) Il giocatore (desktop SheetInitiativePanel e mobile Iniziativa) vede chip e testo «La rimuove il GM» senza pulsanti, anche per i mostri su desktop.
- (c) Firestore reale: scrittura del GM su gmSessions/{code}.playerConditions accettata dalle regole; chip che arrivano ai giocatori.
- (d) Rimozione di un giocatore dal tavolo: le sue chip spariscono e non ricompaiono al rientro.
- (e) Riga PG con più chip + promemoria (1440 diventa alta; GM mobile 375).
- (f) Sessione gmless: nessun «+» né chip sulle righe PG.

## L17-8 tiro di Atletica (riserva-01)
- Avviso «CD non valida» a 375 e 1440 (scrivere 0 nel campo).
- Mostro con «plus Push 10 feet»: in IT esito «spinto di 3 m».

## L16-6 «+ Creatura» e icone (riserva-06)
- Fallimento reale dell'aggiunta (Firestore) → nessun «Aggiunto».
- Barra del turno a 375: sticky sotto l'intestazione fissa, popover non sotto la barra delle viste.

## L16-10 mobile (riserva-06)
- Sessione reale: riordino ▲▼ (solo a riga espansa), righe con condizioni e salute visibile a 375, safe area reale; 8 combattenti ≤ 560 px.

## L17-9 «Applica a…» (riserva-02)
- Scrittura reale su Firestore a mostro e a PG; omonimi riconoscibili nel menu; menu con Esc/clic fuori.

## Dal piano precedente (HANDOFF)
- 50 tiri dei giocatori e 30 dello statblock contenuti; popover non tagliati dall'overflow; tiri 3D nella colonna destra; «Rinnova PF temporanei» su mobile senza perdita dei buff.
- Cheat sheet: gruppi, schede d'azione da tastiera, «Testo completo» con Esc, gruppo Mostri (ricerca 'grab'/'afferrare').
