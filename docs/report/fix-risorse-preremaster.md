# Brief V: risorse pre-Remaster nel pannello Risorse

Esito: le quattro risorse (Punti Ki, Canale Energetico, Punti Focalizzazione dello Stregone, Reazione del Campione) erano già state tolte su `lavoro/migliorie-6` dai commit `aae752f5b` e `8958ff695` (revisione #653). Questo lavoro verifica che non resti nulla e chiude l'ultimo residuo.

## Verifica dello stato
- `classResourceTemplates.ts`: resta solo «Fiale Versatili» (Alchimista). Per Chierico, Monaco, Campione e Stregone non c'è nessun template, quindi niente voce da aggiungere né «Carica risorse di classe».
- `classIdText.known.ts`: nessuna voce residua su `classResourceTemplates` (tolte nei due commit sopra).
- Chiavi i18n: `resources.namePlaceholder` già senza «Canale Energetico» in en e it. Nessuna chiave dedicata alle quattro risorse esisteva.
- Le chiavi `champion.reactionDescription` e `champion.auraDescription` non erano lette da nessun componente (grep: nessun accesso diretto né dinamico del tipo `champion.${x}`): per decisione del coordinatore tolte da `en.ts` e `it.ts` insieme.

## Cosa cambia qui
- `ResourcesPanel.tsx`: il testo di ripiego del campo nome («e.g., Channel Energy, Rage, etc.») allineato a `resources.namePlaceholder`.
- Test (`ResourcesPanel.risorseRitirate.dom.test.tsx`): il sorgente del pannello non nomina più le quattro risorse (era rosso prima della correzione); scheda vecchia di Monaco con «Punti Ki» salvati, esportata come JSON, reimportata con `importCharacterFromJSON` e ricalcolata: la risorsa resta identica, nessun tasto «Carica risorse», nessun doppione.

## Secondo giro (richiesta del coordinatore)
- **«Canale Energetico» in `translations.ts`** (righe 1032-1055): le descrizioni brevi di Channel Smite, Selective Energy, Divine Rebuttal, Restorative Channel, Fast Channel ed Ebb and Flow erano righe morte. `pf2e-loader` e `browseData` usano per primi `descriptionIt` per `_id` da `feats.it.json`, dove tutte e sei le descrizioni complete esistono e non nominano il Canale Energetico (usano Guarigione/Danno e fonte curativa/dannosa); il ripiego per nome non scatta mai. Tolte le sei `descriptionIt`, restano i `nameIt` (Colpo Canale, Energia Selettiva, Replica Divina, Canale Restitutivo, Canale Veloce, Flusso e Riflusso). Nessuna riga visibile da riscrivere. Grep su `src` (escluso `pf2e/`): il termine non compare più altrove.
- **Guardia:** `src/data/canaleEnergeticoRitirato.test.ts`: «Canale Energetico»/«Canalizzare Energia» non compare in `translations.ts`, `it.ts` né nei JSON di `src/data/i18n`; i sei talenti non hanno descrizione morta in `featTranslations`. Visto rosso (7 test) prima della correzione.
- **Focalizzazione:** nel test della scheda vecchia con «Punti Ki», `spellcasting.focusPool` è definita, uguale a quella della stessa scheda senza la risorsa e con massimo diverso da quello della risorsa vecchia.

## Scelta sulle schede vecchie
I dati restano nel JSON e nessuna migrazione li tocca: una scheda salvata con quelle risorse le mostra come risorse personalizzate normali (leggibili, usabili, eliminabili). È la via più sicura: niente perdita di dati, nessun codice di migrazione da mantenere, export e import identici a prima. La Riserva di Focalizzazione resta quella unica della scheda (`spellcasting.focusPool`) e non viene mai alimentata da queste voci, quindi nessun doppione.

## Checklist
1. Test rosso prima del fix: sì, il test sul sorgente del pannello era rosso (vedi sotto); il test della scheda vecchia con «Punti Ki» (export, import, ricalcolo) è nato verde perché il comportamento sicuro c'era già dai commit `aae752f5b` e `8958ff695`: serve da prova di non regressione.
2. Stringhe in entrambe le lingue: sì, nessuna chiave nuova; `resources.namePlaceholder` già in en e it.
3. Nomi inglesi nell'interfaccia italiana: n.a., il testo di ripiego inglese non compare mai in italiano (la chiave esiste).
4. Slug e `_id`: n.a.
5. Livello: n.a., le risorse salvate non dipendono dal livello.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: il pannello Risorse è solo desktop; la scheda mobile non legge i template (grep su `classResourceTemplates`: solo ResourcesPanel).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato con grep sul codice consegnato.
11. Regola dal manuale: n.a.; la decisione viene dall'utente (Brief V): nel Remaster Riserva di Focalizzazione unica e reazioni di classe.
12. Advisor: non consultato, lavoro ridotto a una stringa di ripiego e due test.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: lanciati `ResourcesPanel.risorseRitirate.dom.test.tsx`, `monkSenzaKi.test.ts`, `alchemistFixes.test.ts` (62 test verdi, maxForks=2).
15. Lettori seguiti: `getResourceTemplatesForClass` / `getAvailableResources` (solo ResourcesPanel), `customResources` del pannello, `characterExport` (importCharacterFromJSON → migrateCharacter), `monkKiPool.ts` (calcoli del Monaco, non legge le risorse del pannello).
16. Collisioni e doppioni: la Riserva di Focalizzazione è `spellcasting.focusPool`, mai alimentata dalle risorse personalizzate; il test controlla che il pannello mostri solo «Punti Ki» salvato e nessuna voce in più.

## Test visti rossi prima del fix
- `src/components/desktop/ResourcesPanel.risorseRitirate.dom.test.tsx › anche il testo di ripiego del campo nome nel pannello non nomina il Canale Energetico`: rosso con «e.g., Channel Energy, Rage, etc.», verde dopo.
- `… › scheda vecchia con «Punti Ki» salvati: esporta, reimporta da JSON…`: mai rosso (vedi riga 1 della checklist).

test:guardie: esito: VERDE (senza `--skip-audit`, dopo l'unione di `origin/lavoro/migliorie-6` a `19bfc88b8`): principale 83 file / 4752 test (30 saltati), audit 12 file / 160 test, isolata 3 file / 14 test. `check:delegato` con `--base origin/lavoro/migliorie-6`: tsc -b 0 errori, eslint pulito, test dei file cambiati verdi.

## Da ricontrollare nel browser
- Scheda Monaco / Chierico / Stregone / Campione: pannello Risorse senza il tasto «Carica risorse di classe».
- Scheda Alchimista: il tasto c'è e carica le Fiale Versatili una sola volta.
- Aprire «+ Aggiungi»: il suggerimento nel campo nome è «es. Bacchetta, Fiale Versatili, ecc.» (italiano) / «e.g., Wand, Versatile Vials, etc.».
- Importare un JSON vecchio con «Punti Ki» salvati: la risorsa compare e si può eliminare.
