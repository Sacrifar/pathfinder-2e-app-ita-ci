# Banco L6, quattro scelte mancanti

## Terzo correttivo PR #804

Corretto su `claude/bug-banco-2` a partire da `d2c945899`, senza commit. **Anche l’Animista di classe aveva lo stesso difetto della Dedizione.** La finestra ricostruiva i gradi prima dell’aumento, ma vi sovrapponeva già quelli della sintonia.

In `src/utils/recalcAbilitiesSkills.ts` la funzione `skillForIncrease` trova la competenza permanente o crea la Conoscenza non addestrata. La usano sia la spesa dell’aumento sia l’anteprima. In questo modo Agricoltura resta tra le scelte anche quando la fornisce solo il Custode. Sul personaggio ricalcolato resta il maggiore fra il grado dopo gli aumenti e quello della sintonia.

Altri lettori controllati: `SkillIncreaseModal` usa `getIncreasableSkills`, `getSkillRank` e `getNextProficiency` per l’offerta e la conferma. `CharacterSheetPage` passa la scelta a `applySkillIncrease` o `applyExtraSkillIncrease`. Percorso aggiunto in `docs/MAPPA-APP.md` §2.9.

### Test visti rossi prima del fix

`src/utils/featPlanChoices.test.ts` › «Guerriero con Dedizione in sintonia» e «Animista in sintonia», entrambi con il Custode. Prima della modifica entrambe le prove fallivano nei due passaggi. Dopo la modifica sono verdi anche le prove sul rilievo 2 del primo correttivo.

| Aumento di Agricoltura | Vecchia anteprima | Nuova anteprima | Dopo Applica |
|---|---|---|---|
| 7°, nessun aumento precedente | Addestrato → Esperto | Non addestrato → Addestrato | Addestrato |
| 9°, aumento del 7° già speso | Esperto → Maestro | Addestrato → Esperto | Esperto |

Player Core p. 138, il Guerriero può spendere un aumento per addestrarsi o avanzare dal grado già ottenuto. War of Immortals pp. 17 e 56, Apparition Attunement «you forget its apparition skills» e Animist Dedication «while attuned to it». La sintonia è temporanea. Il brief specifica che per gli aumenti conta il grado permanente.

### Verifiche del terzo correttivo

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent`, 1.370/1.370 verdi in 39 file (190,12 s), compresi gli 8 test di `importCycles`, `skillActions`, `boostActions` e la famiglia `featPlanChoices`. Per `recalcAbilitiesSkills` e `SkillIncreaseModal` non ci sono file omonimi. Inclusi `skillIncreaseOrder`, `CharacterSheetPage.statActions.dom` e `modalFocus.dom`.
- test:guardie: verde in 694 s. Principale 6.034 superati e 32 saltati, audit 195 superati e 3 saltati, isolati 14/14. Conteggio separato perché alcuni test sono anche tra i mirati. Lettura CIM negata e richiesta di autorizzazione fallita. Con `Get-Process` ho atteso la fine degli altri processi Node fino a vedere solo il runtime di Codex.
- `npx tsc -b --noEmit` e `npx eslint src/utils/recalcAbilitiesSkills.ts src/utils/featPlanChoices.test.ts` superati.
- `npm run check:delegato -- --base d2c945899 --no-tsc` verde con `--allow` sui quattro file sopra e `VITEST_MIN_FORKS=1`, `VITEST_MAX_FORKS=2`. Verificati area, dizionari, fixture QA e il file di test modificato. TypeScript eseguito a parte. Superato anche `git diff --check`.

### Checklist del terzo correttivo

1. Sì, entrambi i casi rossi prima del fix.
2. N.a., nessun nuovo testo dell’interfaccia.
3. N.a., localizzazione invariata.
4. N.a., riconoscimento del talento invariato.
5. Sì, prove al 7° e 9° e prove esistenti sulle soglie della sintonia.
6. N.a., nessuna spunta.
7. Sì, nessun nuovo dato salvato.
8. Verificato il percorso comune della finestra. Nessun controllo visivo.
9. Sì, Agricoltura compare una volta e la sintonia non aggiunge un aumento.
10. Sì, confrontati diff ed esiti.
11. Sì, fonti e casi sopra.
12. N.a., advisor non disponibile.
13. Sì, stessa correzione per classe e Dedizione con prove distinte.
14. Sì, test pertinenti e guardie sopra.
15. Sì, seguita la scelta dalla finestra fino alla scheda ricalcolata.
16. Sì, il grado permanente e quello temporaneo condividono la stessa voce.

Non verificato nel browser. Le nuove prove usano le funzioni della finestra e il ricalcolo di Applica. Suite completa e audit autonomo esclusi. Nessuna decisione richiesta.

## Secondo correttivo PR #804

Solo rilievo 4, su `claude/bug-banco-2` a partire da `51fb746ca`. Rimossi il campo del personaggio, la scelta nel piano e la pulizia al cambio di classe. La CD del Ladro come seconda classe usa sempre Destrezza. La Dedizione dello Psichico legge l’aumento di classe solo per il Truffatore Mistico come prima classe. L’etichetta «Attributo chiave» resta in entrambe le lingue perché serve alla mente subconscia dello Psichico.

### Test visti rossi prima del fix

- `boostActions.test.ts` › Guerriero For, seconda classe Ladro, CD sempre su Des. Con la vecchia scelta salvata su Forza, Rissoso e Vendicatore davano For al posto di Des. Ripetuta la stessa prova dopo la correzione, 6/6 verdi. Rimossa la scelta dai dati del test definitivo, che verifica entrambe le chiavi dopo il ricalcolo per tutti e sei i racket.

### Verifiche del secondo correttivo

- Vitest con massimo due processi, 247/247 verdi in 27 file, inclusi gli 8 test di `importCycles`. Per `classKeyAbility` la copertura è in `abilityBoostSelections` e `boostActions`, per le dedizioni in `dedicationSpellcastingList`.
- test:guardie: verde in 734 s. Principale 6.034 superati e 32 saltati, audit 195 superati e 3 saltati, isolati 14/14. Conteggi separati dai test mirati per le sovrapposizioni. Prima dell’avvio, `Get-Process` mostrava solo il Node di Codex. CIM ha negato l’accesso e la richiesta di autorizzazione è fallita.
- `npx tsc -b --noEmit`, ESLint sui sei file TypeScript e `git diff --check` superati. `check:delegato` verde con base `51fb746ca`, elenco degli otto file, `--no-tsc` e limite di due processi Vitest. Verificati anche i dizionari, le fixture QA e sette file di test vicini.
- Altri lettori controllati: `classProficiency`, `secondClassDCEntries`, `refreshSecondClassDCAbility`, `getDedicationSpellcastingList` e `CharacterChoiceModal`. Aggiornati la mappa §2.9 e i passi QA di DC2 sotto. Browser non eseguito.

## Primo correttivo PR #804

Base di lavoro `4440cd58f` su `claude/bug-banco-2`. Questa sezione aggiorna il rapporto originale conservato sotto. Conteggio per rilievo distinto. C1, C2 e C4 della revisione Claude coincidono con 1, 15 e 13 di Codex. C3 è aggiuntivo.

### Classificazione e prove del correttivo

| N. | Esito | Motivo e prova |
|---|---|---|
| 1 + C1 | Vero | Q29 con For salvata e Mente Criminale dava 9/9, selezione vuota e Des 18. Ora 8/9 finché la scelta non è confermata, Des 19 in anteprima e dopo Applica, 9/9 alla conferma. |
| 2 | Vero | Guerriero addestrato al 3°, sintonia al 6°, secondo aumento al 7°. Prima risultava esperto al 6° e maestro all’8°. La sintonia va confrontata con il grado permanente dopo gli aumenti. |
| 3 | Vero | Con Int 16 e Car 14 il Truffatore otteneva magia su Int anche scegliendo Car. La Dedizione usa ora la chiave mentale scelta. Se si sceglie Des resta il criterio precedente del punteggio più alto. |
| 4 | Vero | Guerriero con Forza e Ladro come seconda classe. La CD del Ladro usa sempre Destrezza con tutti e sei i racket (correzione minima, la scelta della chiave del Ladro come seconda classe va in docs/report/seguiti-in-attesa.md). |
| 5 | Vero | L’offerta predefinita escludeva Liana Aggrovigliante e Protector Tree, entrambi segnalati fuori lista. Ora il filtro e gli avvisi usano gli stessi ID, solo per la voce dell’Animista e per i ranghi accessibili. Prove sul blocco principale e sulla voce separata del Mago. |
| 6 | Vero | Medicina esperto senza Artigianato non apriva Creazione. Prova con ID e slug di Graft Technician al 2° e 3° e quattro inserimenti dal pannello. |
| 7 | Vero | Le scelte senza ChoiceSet non arrivavano a Talenti. Prove con il Custode anche in sintonia, Arcano e Società in italiano. |
| 8 | Vero | La reazione non riportava le scelte. Controllate descrizione semplice e formattata, entrambe le lingue e innesco Ricordare Conoscenza nel piano. |
| 9 | Vero | Il piano accettava Lore senza argomento. Ora la casella resta vuota. |
| 10 | Vero | Il numero 42 sopravviveva alla migrazione e causava un errore in trim. Ora viene ignorato in lettura. |
| 11 | Vero | La scheda importata con il racket in array offriva Int senza magia del Mago. La migrazione riduce a stringa il solo racket singolo di entrambe le classi. |
| 12 | Vero | I pulsanti Manette (Buone) e (Superiori) erano indistinguibili per livello e nome. Il test confronta rarità e prezzo visibili con ciascun ID di catalogo. |
| 13 + C4 | Vero | La ricerca vuota menzionava uno slot. Test del messaggio del libro in italiano e inglese. |
| 14 | Vero | Attese indipendenti in 16 combinazioni di Q29 al 1°, partendo dai punteggi 14/16/12/14/10/10 prima dell'aumento di classe. Copertura già verde sul codice iniziale. |
| 15 + C2 | Vero | Esteso il test del cambio di racket alla catena della finestra, anteprima e Applica. Rosso insieme al n. 1. |
| 16 | Vero | Il testo del trucchetto non provava l’offerta. Verificati ID nel filtro e nell’elenco dopo l’aggiunta, avviso e seconda Conoscenza. |
| 17 | Vero | Le righe nascoste non provavano la cancellazione. Controllati i campi salvati e il ritorno alle vecchie opzioni. Il codice di cancellazione esistente superava già le nuove prove. |
| 18 | Vero | I test del catalogo saltavano il pannello. Azionato Avanti e verificati tutti gli ID della pagina 2 e l’aggiunta del 51°. Paginazione già verde, ingresso da Graft Technician rosso. |
| 19 | Vero | Aggiornati entrambi i commenti sulla scelta del racket e sulla Dedizione. Controllo di lettura. |
| C3 | Vero | Le soglie 8 e 16 erano duplicate. Un solo calcolo per classe e Dedizione, con prove ai due passaggi di grado. |

### Test visti rossi prima del fix del correttivo

- `boostActions.test.ts` › cambio di racket, Truffatore importato, Truffatore Psichico, Guerriero con secondo Ladro Rissoso e Mente Criminale. Cinque rossi, poi 35/35 verdi.
- `featPlanChoices.test.ts` › Guerriero con aumenti, Protector Tree (due ID), riepilogo del legame, trucchetto del Truffatore, specialità importata, Lore generica, due abilità e reazione (due ID). Nove rossi.
- `CraftingPanel.test.tsx` › Medicina esperto (due ID), Manette (due gradi), nessun risultato (due lingue). Sei rossi.
- `featPlanChoices.test.ts` › anche la sintonia di classe promuoveva erroneamente a maestro all'8°. Riprodotto prima di spostare il confronto dei gradi dopo gli aumenti per entrambe le fonti.

### Regole e file aggiuntivi

- War of Immortals p. 17, Apparition Attunement «Your attuned apparitions each grant you knowledge in the form of Lore skills» e «you forget its apparition skills». Classe e Dedizione conferiscono un grado solo durante la sintonia. Il confronto con il grado permanente conserva quello più alto. Il test copre anche un grado permanente superiore a quello della sintonia.

- Dark Archive Remastered, p. 48, Psychic Dedication «Your key spellcasting attribute for psychic archetype spells is the attribute you used to qualify for the archetype». Verificato anche il [Truffatore Mistico su Archives of Nethys](https://2e.aonprd.com/Rackets.aspx?ID=4). [Classe Doppia, Gamemastery Guide pp. 192–193](https://2e.aonprd.com/Rules.aspx?ID=1328).
- War of Immortals p. 56, Basic Animist Spellcasting «you can prepare your bonded apparition's apparition spells in your spell slots of the appropriate level from the animist archetype». Il txt indica per errore la Dedizione del Chierico come prerequisito. [Archives of Nethys](https://2e.aonprd.com/Archetypes.aspx?ID=280) conferma quella dell’Animista. Custode «Farming Lore, Herbalism Lore», «Tangle Vine», «Protector Tree». La sintonia determina solo le Conoscenze. Le altre frasi delle description e le fonti sono nel rapporto originale.
- File aggiuntivi per il Ladro. `levelOneBoosts.ts` conta le scelte valide. `dedicationSpellcasting.ts` risolve la magia leggendo le scelte salvate per evitare un ciclo attraverso le viste di classe. `types/character.ts` normalizza l'importazione. In `rogueEldritchTrickster.ts` cambiato solo il commento.
- Gli altri file aggiuntivi sono i lettori necessari. `spellOffers.ts` filtra, `spellPanelStats.ts` e `ArchetypeSpellEntry.tsx` mostrano gli avvisi di lista. `featChoiceDisplay.ts` compone il riepilogo, `characterActions.ts` la reazione, `kreightonCrossover.ts` condivide validazione e nomi dei due lati. `sheetTabs.ts` apre Creazione sia su desktop sia su mobile.

- `docs/MAPPA-APP.md` §2.9 documenta i percorsi aggiunti e i rispettivi lettori, come richiesto dalla guida di delega.

Altri lettori controllati: `levelSections`, `secondaryClassModalView`, `secondClassDCEntries`, `recalcDefenses`, `printSheet`, `recalcSpells`, `spellRowTraditionMismatch`, `addBrowserSpellTo`, `loreSources`, `featChoiceMigration`, `getCharacterActions`, `hasCraftingTab` e i relativi pannelli. Nessuna modifica al numero di trucchetti, ai talenti sopra livello o alle formule già salvate.

### Da ricontrollare nel browser per il correttivo

Ripetere a 1440 e 375 px anche le quattro ricette del rapporto originale. Nessun CSS modificato. Letta CSS-MAPPA.

- `Q29-ladro-rissoso-L5` → Aumenti di caratteristica, scegliere For e applicare. Nel piano sostituire Rissoso con Mente Criminale. Attesi 8/9, Des 19 nell’anteprima, Classe 1/1 con Des proposta. Premere Applica senza cambiare la classe. Attesi Des 19 e 9/9.
- `DC2-guerriero-mago-L5` → nel piano del 1° sostituire la seconda classe con Ladro, scegliere Rissoso e poi Mente Criminale. In entrambi i casi verificare che sotto il racket manchi la scelta «Attributo chiave» e che la CD del Ladro usi Des mentre quella del Guerriero resta su For.
- `QLV-18-ladro-magical-trickster-L3` → seguire la ricetta del Custode sotto. Con sintonia spenta verificare Custode di Boschi e Giardini in Talenti. In Incantesimi aprire il selettore dei trucchetti, cercare Liana Aggrovigliante col filtro predefinito e aggiungerla. Attesa riga senza avviso di tradizione.
- `Q45-ladro-trap-finder-undead-slayer-L4` → dopo la ricetta di Kreighton sotto, controllare Arcano e Società in Talenti e «Arcano ↔ Società» nella reazione in Azioni.
- `QLV-02-alchimista-L4` → Creazione, Libro delle formule, Aggiungi formula. Cercare Manette (Buone). Attesi due pulsanti di livello 9, uno non comune da 350,00 mo e uno comune da 250,00 mo. Cercare zzz-no-match. Atteso «Nessuna formula trovata.»

### Verifiche del correttivo

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui file di prova adiacenti, sui lettori e sui file trovati per ID, slug e nomi dei talenti. 79 file, 3.158 test superati e uno condizionale non attivo in 112,49 s. Rieseguita la sola prova condizionale di `classFeatureDescriptionsIt.test.ts` con `CF_REQUIRE_COMPLETE=1` e filtro `-t CF_REQUIRE_COMPLETE`, verde in 22,56 s. Totale mirato 3.159/3.159, senza doppio conteggio delle prove ripetute.
- `importCycles.test.ts` prima rosso per il percorso Dedizioni → viste di classe → slot preparati → Sacred Spells → Dedizioni. Rimossi gli import circolari, 8/8 verdi senza modificare la baseline. Corretto anche il test nuovo del prezzo per usare «mo» come fa `getCurrencyUnits`.
- test:guardie: `npm run test:guardie` verde in 711 s. Principale 96 file, 6.034 superati, 32 saltati. Audit 14 file, 195 superati, 3 saltati. Isolati 3 file, 14/14. Nessuna fase esclusa. Le guardie si sovrappongono in parte ai test mirati e sono conteggiate a parte.
- `npx tsc -b --noEmit` e `npx eslint` sui 29 file TS/TSX della PR e del correttivo superati.
- `npm run check:delegato -- --base 5f5303ee8 --no-tsc` con `--allow` sui 31 file della PR e del correttivo, `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2`. Esito verde, incluse fixture QA, 36 file di test vicini alle modifiche e parità delle chiavi IT/EN. TypeScript eseguito a parte. Resta la verifica visiva indicata sopra.
- `git diff --check` superato. Controllo processi con `Get-Process` per indisponibilità di CIM nel sandbox. La richiesta di autorizzazione per la lettura CIM è fallita. Prima delle guardie era presente solo il processo Node inattivo dal 13 dicembre.

### Checklist del correttivo

1. Sì per le correzioni di logica. Le verifiche di copertura inizialmente verdi sono indicate in tabella.
2. Sì, nuovi testi in italiano e inglese, verifica di entrambe le lingue.
3. Sì, nomi localizzati e rarità dal dizionario, prezzi in mo.
4. Sì, identificatori Foundry e slug, compreso l’apostrofo di Kreighton.
5. Sì, aumenti ai livelli 3 e 7, soglie 8 e 16, riduzione e ripristino del livello.
6. Non applicabile, nessuna nuova spunta.
7. Sì, si salvano le scelte. Elenco degli incantesimi ammessi e gradi sono derivati.
8. Parziale, verificati i percorsi comuni. Controllo visivo da fare alle due larghezze.
9. Sì, una sola Conoscenza per nome al grado più alto. Nessun aumento in più per il secondo Ladro.
10. Sì, tabella e verifiche separate dal rapporto storico.
11. Sì, regole e fonti sopra e nel rapporto originale.
12. Non applicabile, advisor non disponibile.
13. Sì, lo stesso difetto della sintonia è stato riprodotto per Animista di classe e Dedizione prima della correzione.
14. Sì, selezione dei 79 file descritta sopra.
15. Sì, lettori elencati sopra. Il secondo tiro di Kreighton resta manuale.
16. Sì, coppia di abilità distinte, cancellazione dei campi dipendenti, omonimie delle formule e chiave della seconda classe.

Nessuna decisione richiesta per il correttivo. Restano esclusi browser, suite completa, audit autonomo e certificazione L6. Nessun commit, push o cambio di branch.

---

# Rapporto originale prima della revisione

I risultati delle verifiche e le limitazioni da qui in avanti si riferiscono alla punta originaria. In particolare i lettori esterni per il libro, la magia e le azioni sono inclusi nel correttivo sopra.

## Esito

Corrette le quattro offerte mancanti nel worktree `claude/bug-banco-2` su `origin/lavoro/migliorie-6`. I numeri tra parentesi vengono dal rapporto L6. Le 40 schede non sono state rieseguite. Nessun commit, push o modifica alla certificazione.

## File e comportamento

| Difetto | Causa | Correzione (file e riga) | Prova vista rossa |
|---|---|---|---|
| Attributo del Ladro (18) | La classe elenca solo Des e la finestra scartava il racket. | `classKeyAbility.ts:11`, `boostActions.ts:99`, `AbilityBoostModal.tsx:60` passano racket e Dedizione. `characterSelections.ts:142` evita di sovrascrivere una chiave valida riselezionando la classe. `recalcAbilitiesSkills.ts:133` e `classProficiency.ts:56` ignorano la scelta divenuta invalida e usano Des. | 16 combinazioni senza alternative e 1 aumento For rimasto attivo. |
| Kreighton (5) | Zero ChoiceSet. | `featPlanChoices.ts:85,323` salva due abilità distinte e chiede la specialità solo per Conoscenza. Ogni riga indica quando usare l'altra abilità. | Due identificativi senza caselle e nessuna Conoscenza selezionabile. |
| Dedizione dell’Animista (1) | Il sistema di classe legge solo la preparazione dell’Animista. | `featPlanChoices.ts:303` propone il legame, mostra trucchetto e Conoscenze e offre la sintonia separata. `animistApparitions.ts:778` legge il talento effettivo. `recalcAbilitiesSkills.ts:437` integra i gradi nel calcolo già presente, tenendo il più alto. | 0 caselle invece di 1 e nessun dettaglio del trucchetto sul Ladro al 1°. |
| Libro delle formule (16) | Il pannello troncava a 50 gli oggetti non posseduti. | `craftingFormulaBook.ts:9,19` ricerca su nome EN e IT, pagina e conferma solo ID di catalogo nuovi. `CraftingPanel.tsx:239,936` usa le stesse funzioni. | 5 rossi con il taglio originale estratto, compresi i quattro inserimenti per ciascuna fonte. |

Altri lettori controllati: `classChange` pulisce la specializzazione al cambio di classe. `recalcDefenses` salva la chiave risolta, `sheetStats.getClassDC` serve scheda e `printSheet.buildPrintPage1`. `formulaEvaluator` legge il risultato. Il catalogo delle classi non ha un racket scelto. `getCharacterActions` mostra già la reazione di Kreighton sopra la soglia.

## Regole

- War of Immortals p. 56, Animist Dedication «Choose a single apparition from those available to the animist.» e «including the cantrip listed in your apparition's apparition spells». `dedicationSpellcasting` e `recalcSpells` danno già due trucchetti divini preparabili e Sag. Il legame consente di scegliere quel trucchetto, non concede automaticamente un terzo trucchetto, gli incantesimi di rango o l’incantesimo del vaso. La sintonia, inizialmente spenta, aggiunge le due Conoscenze con grado addestrato, esperto dall’8°, maestro dal 16°. Cambiare il legame interrompe la sintonia. Il giorno di pausa per farlo resta al tavolo.

- Howl of the Wild p. 97, Graft Technician «four common grafts of 3rd level or lower». Impossible Magic p. 241, Tattoo Artist «four common magical tattoos of 2nd level or lower», altri quattro fino al 7° con Artigianato maestro. Player Core p. 258, Magical Crafting «four common magic items of 2nd level or lower». Scelta del catalogo intero paginato come previsto dal brief. Il libro ammette anche formule apprese per altre vie, senza contatore per fonte.

- Pathfinder Society Guide p. 119, Kreighton. «When you gain this feat, choose two of the following skills» e «You immediately reattempt the triggering check using the other chosen skill.» Se Ricordare Conoscenza non dà informazioni si può ritentare con l'altra abilità. Nessun addestramento o bonus permanente.

- Player Core p. 166, Rissoso, Mente Criminale e Canaglia. «You can choose Strength as your key attribute.» Per gli altri due la stessa frase indica Intelligence e Charisma. War of Immortals p. 58, Avenger, «You can choose Strength as your key attribute modifier.» Des resta possibile.
- Truffatore Mistico legacy, assente nei txt cercati, confermato su [Archives of Nethys, Advanced Player’s Guide p. 134](https://2e.aonprd.com/Rackets.aspx?ID=4). JSON «You can choose the spellcasting ability score for the multiclass archetype you chose as your key ability score.» Uso il registro delle Dedizioni ammesse, compreso Evocatore prima degli slot e Psichico con entrambe le alternative di qualificazione.

## Uso nel banco

- `getBoostSources(personaggio)` riceve anche `classSpecializationId` ed `eldritchTricksterArchetype`. La scelta si applica con le funzioni del banco esistenti.
- `getFeatPlanChoices` espone `crossoverSkill1` e `crossoverSkill2` (valori come `arcana`, `society`, `lore`). Per `lore` compare `crossoverLore`. La Dedizione usa `apparition` e, solo dopo il legame, `apparitionAttunement` facoltativa. Passare alla funzione `select` il valore di una delle opzioni.
- `getFormulaBookPage(personaggio, ricerca, pagina)` restituisce `{ items, page, pages }` da pagina 1. `confirmFormulaBookChoice(personaggio, id)` restituisce la scheda aggiornata oppure quella di partenza se l’ID è ignoto o già posseduto.

## Test visti rossi prima del fix

- `featPlanChoices.test.ts` › Dedizione dell’Animista, legame permanente (slug e ID) e Truffatore Mistico al 1°. Tre prove rosse e poi verdi. La successiva verifica del cambio livello su sintonia già attiva è stata aggiunta dopo la correzione.
- In un secondo passaggio sono falliti i tre controlli sul testo del secondo tentativo e il suggerimento in `boostActions.test.ts`. Dopo gli interventi in `en.ts` e `it.ts` e nel piano, 9/9 e 31/31.

- `craftingFormulaBook.test.ts` › raggiunge e conferma quattro formule comuni (graft, tattoo, magical), pagina tutto il catalogo, ricerca in entrambe le lingue. 5/5 dopo la correzione, 26/26 nel pannello.

- `featPlanChoices.test.ts` › Kreighton, due abilità distinte e reazione (slug con apostrofo e ID), una Conoscenza specifica. Da 3 fallimenti a 6/6 nel file.

- `boostActions.test.ts` › Ladro … offre … e la usa per la CD in stampa, al cambio di racket o Dedizione ignora la vecchia chiave anche nei punteggi. Da 17 fallimenti a 30/30.

## Comandi eseguiti

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui test vicini, sui lettori e sui file trovati per nome, slug e ID, compreso `src/utils/importCycles.test.ts`. 1.072/1.072 in 65 file, 72,13 s. Le esecuzioni parziali e i controlli ripetuti non si sommano a questo conteggio.
- `npx tsc -b --noEmit`, `npx eslint` sui 15 file TS/TSX e `git diff --check` superati.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "…"` con elenco dei 16 file, senza audit, verde in 151 s. Area, dizionari, tsc, lint, fixture QA e 25 file di test vicini verdi. I comandi Vitest diretti hanno usato due fork al massimo. Lo script di consegna imposta internamente un massimo di tre per i test vicini.
- test:guardie: `npm run test:guardie -- --skip-audit` rosso in 355 s, isolati 14/14 verdi. Il controllo processi via CIM ha dato accesso negato e la richiesta di autorizzazione non è andata a buon fine. Prima dell’avvio, `Get-Process` mostrava solo un processo Node fermo a 0,25 s CPU dal 13 dicembre.
- Ripetuta la corsa principale con `--silent` per identificare l’errore (96 file, 6.033 verdi, 32 saltati, 1 rosso). `archetypeFixtureScan.test.ts` ha rilevato che `featPlanChoices.test.ts` ora ricalcola ma non esplicitava la variante dello slot archetipo. Ho attivato Archetipo Libero nella fixture Aldori senza cambiare le attese, e provato che spegnerlo disattiva le Conoscenze della Dedizione senza perdere il legame. Ripetuti i due file interessati, 11/11 verdi. Non ripetute tutte le guardie dopo questa modifica ai soli test.

## Checklist

1. Sì, test rossi sopra prima di ciascuna correzione.
2. Sì, stringhe IT ed EN, nomi italiani e indicazioni nel piano verificati.
3. Sì, etichette dalle traduzioni, controlli automatici dei menu verdi.
4. Sì, ID e slug compreso l’apostrofo di Kreighton. Le formule usano ID di catalogo.
5. Sì, ritorno al livello e soglie 8 e 16, con scelte conservate.
6. N.a., nessuna riga situazionale.
7. Sì, nel libro si salvano solo ID.
8. Parziale, componenti condivisi e piano verificati nel codice, QA visuale da fare.
9. Sì, i gradi usano il massimo e non si sommano. Nessuna seconda voce di classe o formula duplicata.
10. Sì, conteggi dalla corsa integrata e limiti sotto.
11. Sì, testi e fonti indicati. Il GM decide se la prova segreta ha dato informazioni.
12. N.a., advisor non disponibile.
13. N.a., nessuna estensione ad altri talenti.
14. Sì, 65 file pertinenti.
15. Parziale, lettori e limiti sotto.
16. Sì, caselle distinte per indice, flag e selezione. ID già nel libro esclusi.

## Da ricontrollare nel browser

Per ogni riga provare a 1440 e 375 px partendo dalla fixture in `scripts/qa/fixtures`. Letta CSS-MAPPA. Nessun CSS modificato, il pannello riusa le classi di `crafting-formula-modal.css`.

- `Q29-ladro-rissoso-L5` → piano, livello 1, Aumenti di caratteristica, Classe. Scegliere Forza al posto di Destrezza e applicare. Attesi For 18, Des 18, CD di classe 21 anche in stampa.
- `QLV-18-ladro-magical-trickster-L3` → Ladro, Racket, Archetipo del Truffatore Mistico, cambiare Mago in Animista. Nel piano al 1° scegliere Apparizione legata → Custode di Boschi e Giardini. Attesi Liana Aggrovigliante e la scelta Sintonia giornaliera. Scegliere il Custode anche lì e verificare Conoscenza (Agricoltura) e Conoscenza (Erboristeria) addestrate. Con Nessuno devono scomparire.
- `Q45-ladro-trap-finder-undead-slayer-L4` → piano, livello 4, Talento di abilità, cercare Kreighton e selezionare Crossover Cognitivo di Kreighton. Scegliere Arcano e Società. Ciascuna abilità sparisce dalle opzioni dell’altra casella. In Azioni verificare il costo di reazione.
- `QLV-02-alchimista-L4` → Creazione, Libro delle formule, Aggiungi formula, Avanti. Attesa pagina 2. Cercare `Bewitching Bloom (Lilac)`, scegliere Fiore Ammaliante (Lilla), livello 2, e riaprire la ricerca. Il libro ha una copia e la ricerca non ne offre altre.

## Non verificato e limiti

- Browser, suite completa, audit completo e certificazione L6 esclusi. La rimozione delle eccezioni spetta all’integrazione.
- `SkillActionsModal.tsx` e `characterActions.ts` fuori elenco. La reazione è già elencata. Le due direzioni sono esplicite nel piano, il secondo tiro si fa con l’abilità indicata. Non c’è un pulsante di ritentativo nel modale.
- `spellOffers.ts` fuori elenco. Per il trucchetto dell’apparizione esterno alla lista divina serve ancora il filtro di tutte le tradizioni. `animistApparitionCasting.ts` e `loreSources.ts` continuano a descrivere le sole apparizioni di classe. I gradi della Dedizione sono integrati nel ricalcolo delle abilità. La sintonia si aggiorna manualmente nel piano.
- `dedicationSpellcasting.ts` assegna già allo Psichico l’attributo più alto, con Int a parità. La chiave di classe scelta non cambia quell’automatismo per la magia. `sheetTabs.ts` non include Graft Technician da solo tra le condizioni di apertura di Creazione se il personaggio non ha Artigianato né altre fonti.

## Decisioni richieste

Per estendere la correzione ai lettori esterni sopra indicati serve ampliare il perimetro del brief.

## Advisor

Nessuna consultazione, strumento assente.

## Candidato strumento

Verificare automaticamente che ogni concessione con quattro scelte abbia almeno quattro ID distinti raggiungibili passando dalla stessa offerta e conferma della UI.
