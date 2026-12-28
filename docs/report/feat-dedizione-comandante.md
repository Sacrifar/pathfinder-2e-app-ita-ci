# Tattiche e folio con la sola Dedizione del Comandante (B751)

Da unire dopo #762 (questo ramo parte da `claude/fix-stendardo-dedizione`).

## Esito

**Non consegnati: dadi delle tattiche e offerte agli alleati**, chiesti dal brief. Non esistono nemmeno per il Comandante di classe (i testi `@Check`/`@Damage` diventano testo semplice), e mancano anche i conteggi per giorno e la stampa. È una funzione da aggiungere per classe e archetipo insieme: va decisa e assegnata.

Il resto c'è: con la sola Dedizione del Comandante la scheda mostra il folio e le tattiche, con gli stessi componenti della classe, e il raggio di 9 m dello stendardo. Vale anche in Classe Doppia: se una delle due classi è il Comandante resta la finestra di classe, altrimenti c'è quella dell'archetipo.

## Lo stendardo

Con la sola Dedizione torna la riga dello stendardo nel pannello situazionale (in #762 era stata tolta perché non cambiava niente), se nel folio c'è almeno una tattica che chiede l'aura. Ora spegnerla si vede: nel pannello Tattiche e accanto alle armi le tattiche che chiedono l'aura dello stendardo dicono «Stendardo spento: serve la sua aura». Sono 32 su 37; restano senza avviso Double Team, Mountaineering Training, Naval Training, Pincer Attack e Reload!. Preparare resta possibile, perché si fa nei preparativi giornalieri. L'avviso vale solo per la Dedizione: per il Comandante di classe lo stesso interruttore mette in pausa il +1, e l'aura per le tattiche resta.

## La regola (Battlecry!, archetipo Comandante)

| Cosa | Dedizione (2°) |
|---|---|
| Folio | 2 tattiche comuni di mobilità od offensive |
| Preparate | 1 |
| Eccellenza Tattica (4°; di nuovo dall'8°) | +2 nel folio, +1 preparata; la seconda volta apre anche le tattiche esperte (al massimo 2) |
| Espansione Tattica / Preparazione Efficiente | +2 nel folio / +1 preparata |
| Stendardo | aura di 9 m solo per le tattiche, senza bonus contro la paura |
| Compagni di squadra | 2 + Intelligenza |

Addestramento Base e Avanzato sul Campo danno talenti del Comandante: li gestisce il resto dell'app, qui non sono stati toccati né ricontrollati.

## File cambiati e comportamento

- `src/utils/commanderTactics.ts`: dimensione del folio, preparate, gradi aperti e folio utilizzabile per la Dedizione; `hasTactics`, `hasDedicationTactics`. Le funzioni della classe danno gli stessi risultati di prima.
- `src/utils/sheetCharacterActions.ts`: preparare e togliere una tattica conta solo quelle del folio utilizzabile.
- `src/utils/commanderSimpleFeats.ts`: Diversione Prolungata (da Tattiche Ingannevoli) e Addestramento Medico dell'Ufficiale funzionano anche con le tattiche della Dedizione.
- `levelSections.ts`: riga «Tattiche» nel piano al livello della Dedizione, di ogni Eccellenza Tattica e di ogni Espansione Tattica.
- `CharacterSheetPage.tsx`, `TacticBrowser.tsx`: la scelta del folio offre solo i gradi aperti.
- `SheetTabContent.tsx`, `DesktopCharacterLayout.tsx`, `TacticsPanel.tsx`: pannello Tattiche nella scheda Azioni, con la nota del raggio di 9 m.
- `WeaponsPanel.tsx`: «Tattiche giornaliere» anche con la Dedizione; ora usa la stessa funzione di preparazione del pannello.
- `ClassModalHost.tsx`, `CommanderModal.tsx`: finestra «Archetipo Comandante». Rispetto alla classe non ha Reazioni Addestrate, il +1 contro la paura né il testo della classe; lo stato dello stendardo compare solo con il talento per piantarlo.
- `tactics-panel.css`, `commander-modal.css`: bersagli di 44 px sotto i 768 px.
- `src/utils/tacticBannerAura.ts` (nuovo): dice quali tattiche chiedono l'aura (dal testo dei dati) e se l'aura è spenta.
- `situationalEffects.ts`, `SituationalEffectsPanel.tsx`: la riga dello stendardo per la sola Dedizione, con il suo testo.
- `tactics-panel.css`, `desktop.css`: l'avviso «stendardo spento», accanto alle regole delle due sezioni.
- `src/i18n/en.ts`, `it.ts`: testi nuovi (`commander.archetype.*`, `commander.bannerOffTactic`, `situational.kind.damage-alteration-banner-tactics-aura`).
- `fix3dDefaultOn.test.ts`, `situationalToggleCoverage.audit.test.ts`, `qaFixturesO3S2.ts`: la riga c'è di nuovo, quindi via l'eccezione.
- `TacticsPanel.localized.dom.test.tsx`: il personaggio di prova ora ha davvero la classe Comandante (vedi Decisioni).
- `featPlanChoices.ts`: sotto Eccellenza Tattica ed Espansione Tattica non ci sono più due scelte vuote obbligatorie (B756, anche per il Comandante di classe).
- `docs/BUG-REGISTRO.md`: B751 chiuso, B754 (il massimo «3» fisso nel pannello), B755 (Conoscenza (Guerra) dell'Ufficiale) e B756 (scelte vuote), tutti corretti. Rinumerati dopo il push: nei messaggi dei commit precedenti B752 → B754, B753 → B755, B754 → B756 (B752 e B753 sono della #761).
- **Ufficiale** (`featSkillGrants.ts`, `featSkillGrantWalk.ts`, `featSkillEffects.ts`): Competenza e Maestria portano la Conoscenza (Guerra) a esperto e maestro. Se lo è già, il piano chiede un'altra Conoscenza (esperto: addestrata, o esperta se già addestrata; maestro: un grado in più, fino a maestro). «Già esperto» conta anche gli aumenti di abilità spesi prima del livello del talento. Le concessioni di abilità dei talenti ora si applicano in ordine di livello.
- Il Comandante di classe era già a posto (Conoscenza (Guerra) esperta al 3°, maestra al 7°, leggendaria al 15°, anche come seconda classe): c'è il test, verde senza modifiche.
- `docs/audit/archetype-commander.md` e il suo override: Dedizione, Eccellenza Tattica, Competenza e Maestria dell'Ufficiale passano a A.
- Test: `commanderDedication.test.ts` e `CommanderArchetype.test.tsx` nuovi; in `commanderSimpleFeats.test.ts` è cambiata un'attesa (vedi Decisioni).

## Comandi eseguiti

- Test nuovi visti rossi prima del codice: modello 11 falliti su 14, interfaccia 10 su 10.
- `npx tsc -b`: pulito. ESLint sui file toccati: nessun errore (restano avvisi `react-refresh` che c'erano già).
- `featLevelReaders.audit.test.ts`: `commanderTactics.ts` passa da 1 a 2 letture, con il motivo scritto.
- Test collegati (comandante, tattiche, piano, finestre di classe, armi, fixture, traduzioni, cicli, pannello situazionale, guardie sulle letture dei talenti, offerte): 152 file, 5018 test. Nel giro completo 7 rossi in 2 file (una riga persa in un test e il conteggio di `featLevelReaders`), corretti; quei file rilanciati: 62 verdi.
- Dopo la correzione delle scelte vuote (B756), i test sulle scelte del piano e dei talenti: 78 file, 1235 verdi.

- Ufficiale (B755): 6 test visti rossi prima del codice, quello della classe verde da subito. Dopo il codice, i test collegati alle abilità e ai talenti: 105 file, 5024 verdi, 32 saltati; `tsc -b` pulito, ESLint sui file toccati senza rilievi.

## Cosa NON è verificato

- Niente nel browser: né aspetto né misure dei bersagli a 375 px.
- I 44 px sono nel CSS solo per le schede della finestra e per tasto e filtri del pannello. Non ho controllato i filtri della finestra di scelta del folio né le caselle delle tattiche accanto alle armi.
- Suite completa, audit, guardie e build: li fa la CI. In `src/audit` gli unici riferimenti allo stendardo sono in `ruleCoverage` (auree degli stendardi magici); nessuna lista di casi noti nomina la Dedizione o l'Eccellenza Tattica. In `docs/audit/archetype-commander.md` la riga di Advanced Field Training non l'ho ricontrollata. `src/utils/__fixtures__/qaFixturesE.ts` e `src/audit/testoItScenari.ts` leggono l'elenco delle finestre di classe: da guardare nel giro di CI.

## Da ricontrollare nel browser

Fixture: `scripts/qa/fixtures/O3S2-campione-aure-L14.json` (Campione 14° con la Dedizione del Comandante al 2°). Ogni riga a 1440 e a 375, in IT ed EN.

1. **Piano.** Aprire la scheda, al livello 2 c'è la riga «Tattiche» / «Tactics» con `0/2`. Toccarla: la finestra di scelta offre solo tattiche base (nessuna esperta). Sceglierne due: la riga segna `2/2`, la terza non si può selezionare.
2. **Scheda Azioni.** Pannello «Tattiche»: due tattiche, «Preparate (1/1)» / «Prepared (1/1)», nota con «9 m» / «30-foot aura». Toccare il tasto di preparazione dell'altra: con il posto pieno non cambia nulla; togliere la prima e preparare la seconda funziona. A 375 il tasto e i tre filtri misurano almeno 44 px.
3. **Accanto alle armi.** «Tattiche giornaliere» / «Daily Tactics» con `1 / 1`, stesse tattiche del pannello.
4. **Finestra.** Tra le finestre di classe c'è «Archetipo Comandante» / «Commander Archetype». Panoramica: la tattica preparata, nessun testo sulla classe. Tattiche: filtro dei gradi con «Tutti» e «Base» soltanto. Stendardo: aura di 9 m, niente +1 contro la paura, niente «Reazioni Addestrate», niente stato dello stendardo. A 375 le schede della finestra misurano almeno 44 px.
5. **Eccellenza Tattica.** Aggiungere il talento (slot d'archetipo, 4°): sotto il talento nessuna riga «scelta» vuota e nessun avviso di scelte mancanti per quelle; riga al livello 4 con `2/4`; dopo aver aggiunto due tattiche, «Preparate (2/2)» quando se ne preparano due.
6. **Controprova, Comandante di classe:** `scripts/qa/fixtures/Q21a-comandante-L5.json`, salire al livello 7. Righe del piano ai livelli 1 e 7, pannello con «Preparate (n/4)» / «Prepared (n/4)» (prima restava `n/3`), finestra «Gestione Comandante» con «Reazioni Addestrate» e il +1 contro la paura nella scheda Stendardo.
7. **Classe Doppia.** Con la variante Classe Doppia accesa, un Guerriero di 4° con seconda classe Ranger e la Dedizione del Comandante al 2°: finestra «Archetipo Comandante», riga «Tattiche» al livello 2, «Preparate (0/1)». Cambiando la seconda classe in Comandante: resta solo «Gestione Comandante», con le righe della classe.

8. **Stendardo spento.** Fixture O3S2 dopo la ricetta 1, con «Colpire Forte!» / «Strike Hard!» nel folio (a folio vuoto, o con la sola «Reload!», la riga non c'è). Nel pannello situazionale c'è la riga dello stendardo, accesa: «Aura di 9 m per le tue tattiche…» / «30-foot aura for your tactics…». Spegnerla: nel pannello Tattiche e in «Tattiche giornaliere» la tattica mostra «Stendardo spento: serve la sua aura» / «Banner off: this tactic needs your banner's aura». Con «Ricaricare!» / «Reload!» nel folio l'avviso non compare. Riaccendendo sparisce. A 375 e a 1440 l'avviso si legge sia sulla carta chiara sia accanto alle armi.

9. **Ufficiale.** Fixture O3S2 al 18°: aggiungere Competenza dell'Ufficiale (12°) e Maestria dell'Ufficiale (18°). Nelle abilità «Conoscenza (Guerra)» / «Warfare Lore» è maestro (esperto se si scende al 17°). Poi, su una copia senza la Maestria e con un aumento di abilità speso su Conoscenza (Guerra) al 7°: sotto Competenza dell'Ufficiale il piano chiede un'altra Conoscenza; scelta «Sailing Lore», nelle abilità compare addestrata e la Conoscenza (Guerra) resta esperta. A 1440 e 375, IT ed EN.

10. **Righe dei livelli futuri.** Fixture O3S2 portata al 2°, con due tattiche nel folio e «Eccellenza Tattica» al 4° e all'8°: le righe segnano `2/2`, `2/4`, `2/6`. Nella riga del 4° scegliere una tattica: la finestra la segna scelta, le righe passano a `3/4` e `3/6`, la preparata resta una.
11. **Preparate dopo essere scesi.** Stessa fixture all'8° con le due Eccellenze e quattro tattiche base nel folio: prepararne tre, poi scendere al 4° (restano segnate le prime due, «Preparate (2/2)»). Togliere la seconda: ne resta segnata una sola, la terza non ricompare, e si può preparare la quarta.
12. **Esperte.** Con la seconda Eccellenza (8°) pannello, caselle accanto alle armi e finestra di scelta dicono «Esperto (livello 8+)» / «Expert (Level 8+)»; con due esperte nel folio, la terza ha «Seleziona» spento e la nota sul massimo di 2. A 1440 e 375, IT ed EN.
13. **Comandante di classe.** `Q21a-comandante-L5.json` con «Colpire Forte!» nel folio: spegnendo lo stendardo nessuna tattica mostra l'avviso.

## Dopo la revisione (Gemini e Claude)

- Folio per livello: le righe del piano e la finestra di scelta contano le tattiche di quel livello; un folio pieno non ne accetta altre e nessuna preparata resta nascosta (B757).
- Togliere o preparare riscrive la lista dalle preparate visibili (B758). Le preparate oltre il massimo si perdono al primo tocco: sono scelte giornaliere, il folio resta intero.
- Etichetta «livello 8+» e nota sul tetto di 2 esperte per la Dedizione (B759).
- Riga dello stendardo solo con una tattica che chiede l'aura (B760); avviso solo per la Dedizione, decisione del coordinatore (B761).
- I punti 2 e 3 di Gemini (aumenti e concessioni) sono nel lotto `fix-ordine-aumenti-abilita`.
- Sei test nuovi, visti rossi prima del codice.
- Comandante di classe sceso di livello: le preparate oltre il massimo erano mostrate («4/3»). Vero, visto rosso con un test: ora sono nascoste e tornano risalendo, come per la Dedizione (B762). Ricetta: `Q21a-comandante-L5.json` portata al 7°, preparare 4 tattiche, scendere al 5°: «Preparate (3/3)» / «Prepared (3/3)»; risalendo al 7° tornano 4.
- Attese allineate a B760: in `fix3dDefaultOn.test.ts` e nella fixture QA `O3S2-campione-aure-L14` (controllo, non il file salvato) la riga dello stendardo c'è solo con una tattica nel folio che chiede l'aura; `situationalToggleCoverage` registra il motivo; in `sheetCharacterActions.test.ts` il personaggio di prova è un Comandante (prima non aveva classe: il test era rosso già alla punta a589c703b).

## Visto di passaggio

- Il Comandante di classe mostra in ogni riga «Tattiche» il totale del folio, non quello del livello (preesistente, non toccato).
- Le concessioni di abilità dei talenti si applicano prima degli aumenti di abilità: un talento preso tardi che dice «esperto se già addestrato» (non «un'altra abilità») può finire un grado sopra, se l'aumento era stato speso prima. Lo deduco dal codice, non l'ho provato. Ho corretto solo il caso «se sei già esperto».
- `DesktopCharacterLayout.tsx` ha un blocco `TacticBrowser` che non viene mai aperto.

## Decisioni

- Nome della finestra: «Archetipo Comandante», per distinguerla dalla finestra di classe.
- Con la sola Dedizione lo stato dello stendardo (piantato o no) compare solo con il talento che permette di piantarlo.
- La riga dello stendardo per la sola Dedizione c'è perché ora spegnerla cambia qualcosa sulle tattiche (regola del 2026-11-13, richiesta del coordinatore).
- Lo stendardo spento non toglie né blocca le tattiche preparate: mostra un avviso su quelle che chiedono l'aura. La scheda non sa chi è dentro l'aura.
- L'avviso vale solo per la Dedizione: l'interruttore del Comandante di classe mette in pausa il +1, non l'aura.
- Ho letto la frase che fa scattare l'avviso in tutte le 32 tattiche: chiedono compagni o bersaglio dentro l'aura. Il caso al limite è Radunarsi a Me! (Gather to Me!): segnala tutti, anche fuori dall'aura, ma li fa muovere dentro. L'avviso l'ho lasciato, perché senza aura non c'è dove andare.
- In `TacticsPanel.localized.dom.test.tsx` il personaggio chiamato `commander()` non aveva classe: il pannello ora mostra solo il folio di chi ha le tattiche, quindi gli ho dato la classe Comandante. Le attese sono le stesse.
- Nessun dado né offerta per le tattiche dell'archetipo soltanto: sarebbe diverso dalla classe.
- Cambiata un'attesa in `commanderSimpleFeats.test.ts`: diceva che con la Dedizione l'elenco dei talenti del Comandante non c'era. La finestra dell'archetipo ora lo usa; resta vuoto per le altre classi.
