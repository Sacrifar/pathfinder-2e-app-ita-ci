# Iniziativa con abilità alternative — 2026-11-03

## Comportamento implementato

La scheda conserva l'abilità scelta, il contesto, la conferma dei requisiti e l'eventuale risultato preparato di Battle Planner. I vecchi personaggi continuano a usare Percezione. Scelte e talenti sopra il livello corrente restano memorizzati: se un'opzione non è più disponibile, il tiro usa temporaneamente Percezione.

Desktop e mobile condividono calcolo, bonus opzionali, etichetta e invio del tiro. Su mobile l'iniziativa è disponibile anche senza sessione; il dado fisico si può inserire su entrambe le interfacce. Le condizioni delle fonti alternative richiedono una conferma esplicita; Solo Dancer non la richiede perché il permesso è incondizionato. Il contesto GM rende selezionabili tutte le abilità concrete, comprese le Conoscenze presenti nel personaggio. Il contesto duello aggiunge Inganno e Intimidazione.

Il modificatore riusa i valori della scheda, comprese competenza, caratteristiche, armatura, condizioni, ABP ed equipaggiamento. Bonus della stessa tipologia per abilità e iniziativa condividono lo stesso limite; le penalità tipizzate usano la peggiore. I modificatori opzionali vengono letti senza consumarli nell'anteprima e applicati una volta sola al tiro. I bonus di Percezione non passano a un tiro di Furtività.

Battle Planner richiede il totale già ottenuto e la conferma che il piano sia ancora valido. Registra quel totale esatto senza generare un nuovo d20 e senza riapplicare bonus. Il tracciamento degli implementi del Thaumaturge non distingue l'implemento che ha ricevuto il beneficio esemplare: l'opzione del tomo richiede quindi anche la conferma di quella scelta, oltre a impugnare il tomo e affrontare creature o infestazioni. Il +3 di circostanza viene applicato solo con tale conferma.

Il campo facoltativo `initiativeSkill` attraversa il tiro virtuale/fisico, l'outbox, la serializzazione Firestore e l'ordine della sessione. Le tabelle mostrate da SessionPanel (quindi anche SharedInitiativeTable e GMSessionManager), SheetInitiativePanel e il pannello mobile mostrano l'abilità. I vecchi tiri senza campo sono interpretati come Percezione. Un totale sostituito manualmente dal GM non eredita l'etichetta di un tiro precedente, perché la sua abilità non è nota. Ordinamento, spareggi e priorità degli override restano quelli esistenti.

## Fonti verificate e integrate

Ricerca con `rg` nei manuali `.txt` locali, lettura dei passaggi pertinenti e delle descrizioni JSON complete. Nessun testo dei manuali è stato copiato nel repository.

| Fonte / sezione | Risultato |
| --- | --- |
| GM Core — Starting the Encounter / Alternative Initiative Skills | Abilità alternative secondo situazione e autorizzazione del GM; selezione generale esplicita. |
| GM Core — Initiative with Hidden Enemies | Furtività per Evitare l'Individuazione, disponibile a tutte le classi. |
| GM Core — Duels / Initiative | Percezione, Inganno o Intimidazione nel contesto del sottosistema duelli. |
| Player Core — Rogue / Surprise Attack | Suggerisce Inganno oltre a Furtività; il permesso di usarle dipende comunque dall'approccio all'incontro. |
| Player Core 2 — Assassin / Surprise Attack | Stesse opzioni per chi possiede il talento; Assassin Dedication da sola non le concede. |
| Player Core — Ranger / Swift Tracker | Opzione Sopravvivenza con conferma del tracciamento della preda e del permesso del GM. |
| Player Core 2 — Skill Feats / Battle Planner | Riutilizzo esplicito del risultato precedente di Conoscenza Bellica. |
| Battlecry! — Commander / Warfare Expertise | Conoscenza Bellica dal livello della capacità, osservando almeno un avversario. |
| Battlecry! — Aldori Duelist / Dueling Acumen | Conoscenza dei Duelli con conferma del duello o della visibilità di esattamente una creatura. |
| Lost Omens Tian Xia Character Guide — Fan Dancer / Solo Dancer | Esibizione sempre utilizzabile per iniziativa. |
| Dark Archive (Remastered) — Thaumaturge / Tome / Paragon Benefit | Conoscenza Esoterica e +3 di circostanza con conferma delle condizioni e della scelta del beneficio esemplare. |

Il [playtest ufficiale Paizo di Battlecry!](https://downloads.paizo.com/042924_Pathfinder_Battlecry_Playtest.pdf) contiene anche il permesso del Commander; per l'implementazione è stato verificato il testo locale del libro pubblicato, anziché usare il playtest come riferimento definitivo.

## Fonti trovate senza automazione specifica

Queste opzioni restano utilizzabili tramite la scelta autorizzata dal GM, ma non ricevono nuovi rilevatori o effetti automatici in questo batch:

| Fonte | Regola trovata / limite |
| --- | --- |
| Kingmaker — Ambush Tactics; Say That Again | Conoscenza appropriata al terreno durante un'imboscata; Intimidazione dopo un particolare fallimento critico avversario. Trovate nelle descrizioni JSON; passaggi corrispondenti non reperiti nei manuali locali disponibili. |
| Pathfinder #163 — Peer Beyond | Conoscenza degli Spiriti o delle Infestazioni in presenza della minaccia pertinente; verificata nel JSON. |
| Hellbreakers — Devil You Know | Conoscenza dei Diavoli o degli Hellknight contro gli avversari pertinenti; verificata nel JSON. |
| Gatewalkers — World-Wise Vigilance; Betraying Shank | Società in assenza di nemici elfi; Inganno dopo l'attività offensiva specifica; verificate nel JSON. |
| Pathfinder #201 — Verduran Shadow Dedication | Sostituzione del modificatore di Furtività con Sopravvivenza nelle foreste; verificata nel JSON. La distinzione fra statistica tirata e modificatore sostitutivo non viene automatizzata. |
| Hell's Destiny — As on the Board, So on the Battlefield | Conoscenza dei Giochi, anche in relazione al comando di una truppa; verificata nel JSON. |
| Pathfinder #192 — The Dance | Attivazione giornaliera con Esibizione e scelta fra tre risultati; descrizione JSON letta, manuale locale non disponibile. Nessuna concessione automatica dal semplice possesso dell'oggetto. |
| Dark Archive (Remastered) — Psychic Duels | Alternative Deception/Diplomacy/Intimidation/Occultism verificate nel manuale; utilizzabili tramite contesto GM. Centri psichici e reazioni del sottosistema esclusi. |
| Lost Omens High Seas — combattimento navale | Conoscenza della Navigazione verificata nei passaggi sull'iniziativa navale; selezionabile tramite contesto GM. Gestione delle navi esclusa. |

Sono stati controllati anche Surprise Attack, Harmlessly Cute, Callow May, Scout's Warning, gli effetti del Gunslinger Sniper e diversi oggetti: un effetto che si attiva quando si tira una certa abilità non concede necessariamente il permesso di usarla sempre. Non è stato introdotto un permesso generale per Ranger o Investigator senza una fonte specifica.

In Treasure Vault (Remastered), la pagina con Blending Brooch e Chain of Stars presenta due colonne: l'attivazione su iniziativa con Furtività appartiene a Blending Brooch; gli shuriken appartengono a Chain of Stars, attivata da un colpo con l'arma. Lo shuriken normale non concede iniziativa alternativa. Le descrizioni JSON complete confermano la distinzione. Blending Brooch e Vanishing Coin hanno attivazioni legate a Furtività, senza concederla in modo incondizionato.

Non sono stati aggiunti gli effetti successivi al tiro: off-guard del primo round di Surprise Attack/Solo Dancer e simili, movimento di Swift Tracker/Tactical Entry, reazioni dei duelli, invisibilità dei talismani, frequenze/fortune di Chronoskimmer o scelta volontaria dell'ultimo posto. Non modificano il bonus dell'iniziativa richiesta e non vengono resi sempre attivi né sostituiti con nuove note di solo testo nella UI. Il sistema situazionale preesistente resta disponibile per gli effetti già supportati.

## File e verifiche

- Modello e calcolo: `src/types/character.ts`, `src/types/dice.ts`, `src/utils/initiativeSkill.ts`, `src/utils/sheetStats.ts`, `src/utils/optionalRollStore.ts`.
- Tiro condiviso: `src/hooks/useInitiativeRoll.ts`, `src/hooks/useDiceRoller.tsx`.
- UI: `src/components/common/InitiativeSkillSelector.tsx`, `InitiativeRollControls.tsx`; desktop `CombatColumn.tsx`, `DesktopCharacterLayout.tsx`, `SessionPanel.tsx`, `SheetInitiativePanel.tsx`; mobile `MobileCharacterSheet.tsx`, `MobileInitiativePanel.tsx`.
- Sessione: `src/services/gmSession.ts`, `gmSessionLogic.ts`. Le regole Firestore esistenti accettano già il campo opzionale: nessuna modifica alle autorizzazioni.
- Traduzioni: sole aggiunte in `src/i18n/en.ts` e `it.ts`.
- Test: `src/utils/initiativeSkill.test.ts`, `optionalRollStore.test.ts`, `src/services/gmSessionLogic.test.ts`.

Verifiche del batch: sei file di test pertinenti, 84 test verdi (iniziativa, sessione, modificatori opzionali, statistiche, condizioni, effetti situazionali). Dopo l'ultima modifica alla costruzione pura del risultato manuale, rieseguito `initiativeSkill.test.ts`: 24/24 verdi. `git diff --check` senza errori. Il pretest rigenera i dati e conferma il file generato invariato.

`npx.cmd tsc -b` fallisce con TS6053 su `src/hooks/useLanguage.tsx`, inaccessibile nell'ambiente già prima delle modifiche. La diagnostica TypeScript parziale sui file leggibili non sostituisce la compilazione completa. UI/browser, console di validazione, dispositivo mobile reale, Firebase remoto e comportamento 3D dal vivo non verificati. Suite completa e lint non eseguiti come richiesto dal brief. Nessun commit, push, cambio branch, reset o stash.

Le modifiche preesistenti a mobile/i18n sono state preservate con edit mirati. Durante il lavoro sono comparsi anche `TopBar.tsx`, `FreeDiceRoller.tsx`, il suo test e il relativo CSS, appartenenti a un'altra sessione: non modificati né inclusi nell'implementazione dell'iniziativa. Nessuna decisione di design richiesta; rimane da ripetere la compilazione completa quando il file inaccessibile sarà disponibile e svolgere QA della UI e della sessione reale.
