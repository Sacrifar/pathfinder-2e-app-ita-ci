# Cambio di classe, Guardiano e gestione PF

## Esito

Corretti C1–C4, G1 e P1 sul ramo `claude/codex-z2a`, senza commit, push o PR. Aggiornata `docs/MAPPA-APP.md`.

## File e comportamento

Le prime quattro prove sono in `CharacterSheetPage.cambioClasse.dom.test.tsx`. Al cambio di classe `spellcastingInitializer` passa tutte le voci salvate a `buildDedicationEntries` in `recalcSpells`. Il ricalcolo le ridistribuisce per slug, compresa quella che occupava il blocco principale. Player Core p. 215 riserva gli slot dell'archetipo ai suoi incantesimi.

## Test visti rossi prima del fix

| Difetto | Causa e correzione | Prova sulla scheda |
|---|---|---|
| C1 | Il mago adottava il blocco divino senza `builtForClassId`. `archetypeCasting` identifica la Dedizione anche senza quel campo. | Guerriero → mago → stregone → guerriero. Mago arcano, Guida e Benedizione solo del chierico. |
| C2 | Si copiava solo la prima voce. Si conservano anche le successive. | Seconda Dedizione da bardo con Frastornare e Lenire. |
| C3 | Si scartavano le voci sospese. Restano anche se la nuova classe coincide con la Dedizione. | Mago → chierico → ricarica → mago. |
| C4 | Gli slot ripartivano pieni e si copiava solo il libro. La voce porta preparazioni e spese, comprese quelle dei ranghi sospesi. | Mago → guerriero → ricarica → mago, uno slot 0/1 e Benedizione preparata. |
| G1 | `GuardianModal` confrontava solo lo slug. Risolve gli ID tramite `getFeatById` e verifica il livello delle posizioni con `hasFighterStance`. | `CharacterSheetPage.provocazione.dom.test.tsx` · Posizione Intralciante appena scelta, 2° → 1° → 2° e ricarica, conteggio 1 e attivazione al 2°. |
| P1 | `HPManageModal` inviava zero come cura. Ora solo un numero positivo avvia la cura. | `CharacterSheetPage.finestraPf.dom.test.tsx` · Invio e Applica a 30 PF, zero conserva Privo di sensi anche alla riapertura, +1 sveglia e lascia Prono. |

**Schede salvate.** Formato invariato. Una vecchia scheda del mago senza marcatore mantiene incantesimi e preparazioni, verificato con riapertura. Le scelte già cancellate in passato non sono ricostruibili. Nessuna riassegnazione automatica di incantesimi già mescolati nel libro di una classe.

**Giro di critica.** In `spellcastingInitializer.test.ts` erano rossi anche il cambio con abilità bonus e anello, due Dedizioni con spese e preparazioni diverse ai livelli 1, 3 e 8 e la riapertura con la sola preparazione. Quest'ultima ora basta a tenere il blocco. La prima soluzione trasferiva una spesa anche alla Dedizione sostitutiva (`dormantSlots.test.ts`) e contava il talento omonimo di Knight Vigilant nel Guardiano. Corretto il recupero per fonte e verificato il tratto Guardiano prima del confronto.

La prova sui nomi con punto esclamativo ha dato zero righe anziché quattro. La finestra usa ora `foundrySlug` per ricavare le chiavi della tabella di Not So Fast!, Get Behind Me!, Clang! e Never!. Cambia solo il riconoscimento nell'elenco.

Altri lettori controllati: entrambe le selezioni di classe, `prepareStoredCharacter`, `prepareCharacterUpdate`, `processSpellGrantingItems`, `dormantSlots`, `SpellsPanel`, `getActiveStanceDetails`, `applyHpChange` e `restoreHitPoints`.

Nelle altre finestre nessun altro confronto diretto col solo slug confermato. Animista, Comandante, Cineticista, Necromante e Fabbro delle Rune controllano entrambi i formati. L'Inventore usa anche `featIdMatches`. Il Druido confronta gli ID restituiti dagli elenchi degli ordini, che conservano il formato salvato. Controllati anche gli elenchi di Campione, Esemplare, Tiratore, Canaglia, Convocatore, Spadaccino, Ranger e Oracolo. Il Guerriero legge la scelta temporanea di Flessibilità.

**Riferimenti.** Cleric Dedication, «they are divine cleric spells». Hampering Stance, «While you are in this stance» (l'attivazione resta manuale). Unconscious, «You receive healing, other than the natural healing you get from resting». Player Core p. 412 prevede il risveglio per una cura, a 30 PF inserire zero non equivale a riceverla.

## Comandi eseguiti

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Dopo EPERM su `node_modules/.vite/vitest/results.json`, usato `--no-cache`. Ordine dei file variato con semi 42, 1234 e 1. Nel giro di 30 file, 4.368 verdi e 34 saltati preesistenti, un solo rosso sui quattro nomi con «!». Dopo la correzione, 107/107 verdi nei 7 file ripetuti, comprese tutte le prove sulla scheda.
- ESLint sugli otto file TS/TSX e `git diff --check` verdi. `tsc -p <scratchpad>/tsconfig-z2-classe.json --lib ES2022,DOM,DOM.Iterable` verde sui file toccati e dipendenze. Con le sole dichiarazioni ES2020 il controllo mirato segnala nove errori fuori area per `replaceAll`, `Object.hasOwn` e il costruttore di `Error`.

## Checklist

1. Rosso prima del fix — sì per tutti i difetti. Le prove di compatibilità sono controlli aggiuntivi.
2. Stringhe EN/IT — n.a., nessun testo nuovo.
3. Nomi italiani — sì, verificati nella scheda italiana.
4. Slug e ID — sì, scelta e riapertura, inclusi omonimi.
5. Livello — sì, sospensione e ritorno di Dedizioni e posizione.
6. Pannello situazionale — n.a., nessuna riga aggiunta.
7. Inventario — n.a., nessun nuovo valore salvato.
8. Desktop e mobile — parziale, test DOM desktop. La finestra PF è condivisa.
9. Doppia applicazione — sì, innati, rituale, focus e oggetto una volta sola.
10. Report — sì, confrontato con diff e prove.
11. Manuale — sì, riferimenti sopra. Nessun cambio a durata o numeri dei talenti.
12. Critica — sì, casi e regressioni sopra.
13. Estensioni — nessuna nuova regola di gioco.
14. Area — mirati e vicini, escluse le verifiche sotto.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, libri per fonte e talenti omonimi.

## Non verificato

- `test:guardie` non avviato. La sandbox nega `Get-CimInstance` per il controllo preliminare dei processi e la richiesta di autorizzazione è fallita.
- `check:delegato` non avviato. Lo script impone tre fork ai test vicini, oltre il limite di due del brief. Eseguiti separatamente fixture QA, test vicini, tipi e lint.
- Nessuna suite completa, build, audit, `tsc -b` completo o prova in browser. Le altre finestre di classe sono state controllate nel codice, senza una prova DOM per ciascuna.

## Decisioni richieste

Nessuna. Candidato strumento — rendere configurabili il limite di fork e la cache Vitest in `check:delegato`.

## Secondo giro

Corretti i tre punti sul ramo `claude/codex-z2a`, base `d5e099307`, senza commit, push o PR. Test mirati, tipi e lint verdi. Il comando di chiusura resta rosso per la cache di Vitest.

### Test visti rossi prima del fix

- `CharacterSheetPage.cambioClasse.dom.test.tsx` · «Lenire al 2° resta al 2° da mago a guerriero e ritorno». Il Guerriero spendeva il 1° slot, ora spende il 2° e il selettore del Mago torna a 2 dopo la ricarica.
- Stesso file · «distintivo e versione appresa seguono il bardo da guerriero a barbaro, mago e guerriero». Tornano la spunta di Lenire e la riga di Paura al 3°. Provato anche un altro passaggio a Barbaro.
- `spellcastingInitializer.test.ts` · «il grado scelto vale anche per stampa, evocazioni e Colpo Mistico, senza lancio sotto soglia» e «due Dedizioni spontanee mantengono scelte distinte anche togliendo e rimettendo la prima». Entrambi verdi dopo la correzione, con riapertura, livello giù e su, nessuna scelta della classe nella Dedizione.
- C1, rossi «vecchio C1, il libro misto resta al mago fino al cambio di classe e poi raggiunge il chierico una sola volta» (DOM) e «C1 conserva il blocco misto finché non cambia classe, poi unisce solo la voce indicata» (ricalcolo).
- Giro di critica, altri tre rossi. In `spellcastingInitializer.test.ts` «togliere un incantesimo dalla voce separata non lascia evocazioni al ritorno nel blocco principale» e «il rituale concesso resta legato al talento dopo il cambio di classe». In `CharacterSheetPage.cambioClasse.dom.test.tsx` «eliminare Lenire dal blocco principale toglie anche grado e distintivo alla voce del bardo». La rimozione esplicita ora elimina le scelte dell'incantesimo da quella fonte. Il rituale concesso conserva il suo indicatore per poter sparire sotto il 6° (Macabre Virtuoso, «You learn the […] rituals»). Nessuna modifica alle regole del rituale.

### File e comportamento

**Forma di C1.** Confermata in `f818cfdbc`. Senza marcatore e con `archetypeCasting`, il blocco del Guerriero veniva adottato dal Mago. L'inizializzazione aggiungeva `builtForClassId` del Mago, tipo, caratteristica e slot di classe. Manteneva tradizione e libro del chierico. Il ricalcolo creava anche la voce separata dello stesso chierico, inizialmente vuota. Un libro nel blocco può quindi contenere scelte fatte dopo come Mago. Nessuna correzione all'apertura. Al successivo cambio di classe `carriedOver` passa anche questo blocco a `savedDedicationEntries`. Si recupera il libro contrassegnato da `archetypeCasting`, esclusi gli incantesimi dovuti solo a oggetti. Il libro separato del Mago (`wizardSpellbook`) rimane specifico della classe.

| Campo di `spellcasting` o `ArchetypeSpellcastingEntry` | Che cosa succede ora |
|---|---|
| `builtForClassId`, `archetypeCasting`, `archetype`, `archetypeSlug` | Identificano classe e Dedizione. Il collegamento tra posizioni usa lo slug. |
| `archetypeEntry`, `archetypeEntries`, `dormantArchetypeEntries` | Il ricalcolo assegna un posto per fonte e conserva le scelte sospese. |
| `knownSpells` | Libro della fonte. In C1 si parte dalla voce esistente e si aggiungono le novità del blocco, riconoscendo anche slug e ID dello stesso incantesimo. |
| `spellRanks` | Ora anche nel blocco principale. Il rango scelto sostituisce la riga base, senza offrire il grado inferiore quando mancano gli slot. Chiave di classe in `secondaryClassView`. In caso di conflitto C1 prevale la voce esplicita. |
| `signatureSpells`, `heightenedSpells` | Scelte salvate anche nelle voci separate e in sosta. Ritornano quando la stessa Dedizione torna principale. In C1 le versioni si distinguono per incantesimo e rango. |
| `preparedSlots`, `lastPreparedSlots`, `preparedSpells` | Preparazione attuale, ultima preparazione e formato storico seguono il libro. In C1 due copie dello stesso slot si uniscono conservando la spesa. Due preparazioni uguali nello stesso libro restano due. |
| `spellSlots`, `dormantSlotsUsed`, `dormantSlotsFor` | Massimi ricalcolati. Spese per fonte, comprese quelle sospese. In C1 si conserva la maggiore per grado per evitare di contare due volte la stessa spesa. |
| `tradition`, `spellcastingType`, `keyAbility`, `proficiency`, `cantrips`, `baseline`, `archetypeBaseline` | Dati derivati da fonte, classe e livello. |
| `grantedSpells`, `itemGrantedSpells` | Le concessioni della Strega seguono il suo libro. Quelle degli oggetti si ricalcolano dall'equipaggiamento. |
| `restrictedSlots`, `dormantRestrictedUsed` | Slot speciali e spese della vecchia classe restano esclusi dal trasferimento. |
| `focusPool`, `focusSpentSources`, `innateSpells`, `dormantInnateSpells` | Risorse condivise, mantenute sul personaggio. |
| `focusSpells`, `archetypeFocusSpells`, `devotionFocusSpells`, `customFocusSpells` | Il ricalcolo ricostruisce le concessioni delle fonti attive. |
| `rituals`, `reanimatorRitual` | Rituali del personaggio e indicatore del rituale concesso dal talento. |
| `apparitionEntry`, `signature`, `readOnly` | Apparizioni e proprietà derivate, distinte dalle scelte individuali. |
| `classFocusSpells`, `classRituals` | Registri della seconda classe, gestiti dalla proiezione della classe doppia. |

Altri lettori controllati: `applyClassSelection`, `applyClassSelectionWithBonusSkill`, `prepareCharacterUpdate`, `prepareStoredCharacter`, `migrateCharacter`, `processClassSpellExtras`, `parkSlotUses`, `migratePreparedSlots`, `secondaryClassView`, `getArchetypeEntryView`, `ArchetypeSpellEntry`, `SpellRow`, `buildSpellRollData`, `getSpontaneousHeightenedSpells`, `getSummonSpellSources`, `hasSummonSpell`, `getEldritchShotOptions`. `SpellsPanel` e `printSpells` condividono `mainSpellRepertoire`. La voce secondaria mantiene i comandi preesistenti per il grado. Non ha un selettore autonomo dei distintivi o delle versioni aggiuntive.

Player Core pp. 215, 297–298. Ogni archetipo usa gli slot della propria fonte e uno spontaneo deve conoscere il grado richiesto salvo le eccezioni dei distintivi. Bard Dedication «they are occult bard spells». Basic Bard Spellcasting «add a common occult spell of the appropriate rank». Nessuna variazione al numero di slot o di distintivi.

### Comandi eseguiti

- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Prima del fix sei prove rosse fra scheda e ricalcolo. Dopo i primi due punti quattro mirate verdi. Dopo C1, verdi 3.598 prove in cinque file (32 già escluse nelle fixture QA), comprese le 79 di `recalcSpells.baseline.test.ts`.
- Dopo il giro di critica, Vitest su 32 file in 178,51 s. 4.160 verdi, 32 già escluse nelle fixture QA. Comprese le 12 prove DOM di cambio classe e le 19 di `spellcastingInitializer.test.ts`, tutte verdi. Provati anche Rianimatore, offerte e slot del pannello, firme, evocazioni, stampa, classe doppia, Dedizioni e cambio di classe.
- `tsc -p <scratchpad>/tsconfig-z2-classe.json --lib ES2022,DOM,DOM.Iterable` sui file di ingresso e relative dipendenze, ESLint sui 14 file TS/TSX, `git diff --check` verdi.
- `npm run check:delegato -- --no-tsc --base d5e099307 --allow <16 percorsi del diff>`, senza audit. Limite effettivo di due fork tramite `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2` (verificato in Vitest 2.1.9, vedi `docs/lezioni/test-tipi-lint.md`). Area, residui, stili, report, chiavi EN/IT, dati e lint verdi. Il comando segnala rossi sia le fixture sia i 36 file vicini e tronca il log prima dell'errore.
- Ripetuti direttamente i 36 file vicini e `qaFixtures.test.ts` con cache attiva, `--silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. 37 file verdi, 4.691 prove superate e 32 già escluse in 255,53 s. Dopo il riepilogo Vitest esce con codice 1 per `EPERM` su `node_modules/.vite/vitest/results.json`. Richiesta di autorizzazione fallita. Nessun cambiamento ai permessi o agli script.

### Checklist

1. Rosso prima della correzione — sì per i difetti. Due ulteriori prove di conservazione sono nate dopo il fix, C1 in sosta e scelta isolata senza libro.
2. Stringhe EN/IT — n.a., nessun testo nuovo.
3. Nomi italiani — sì, verificati nel DOM.
4. Slug e ID — sì, talenti selezionati e riaperti, libro C1 con entrambe le forme.
5. Livello — sì, 8° → 4° o 1° → 8°, nessun lancio al grado base.
6. Pannello situazionale — n.a.
7. Inventario — n.a.
8. Desktop e mobile — pannello comune, prova DOM su desktop.
9. Doppia applicazione — provata la sovrapposizione di grado, versione e distintivo.
10. Report — verificati diff, file ed esiti.
11. Manuale — riferimenti sopra. Nessun nuovo effetto di gioco.
12. Critica — provati rimozione, riapertura, scelte isolate, C1 in sosta, due fonti e ritorno al livello iniziale.
13. Estensioni — nessuna nuova regola di talento.
14. Area — mirati e vicini, limiti sotto.
15. Lettori — elencati sopra.
16. Collisioni — provati due libri, ripetizioni e omonimia fra classe e Dedizione.

### Non verificato

- `test:guardie` non avviato. Accesso negato a `Get-CimInstance Win32_Process` e richiesta di autorizzazione fallita. Anche `Get-Process` mostra altri processi Node attivi.
- Nessun browser, suite completa, build, audit, `tsc -b` completo o banco di certificazione. Nessuna modifica ai file riservati all'altro ramo.

### Decisioni richieste

Nessuna. Candidato strumento — conservare nel riepilogo di `check:delegato` anche la coda del log di Vitest per distinguere subito le asserzioni fallite dagli errori di scrittura della cache.
