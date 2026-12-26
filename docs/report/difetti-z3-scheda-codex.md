# Gesti della scheda

## Esito
Corretti i quattro flussi su `claude/codex-z3sch` (B940–B946), senza commit, push o PR.

## File e comportamento
- B940. Player Core p. 447, condizioni ripetute con valore. Nella scheda conta il massimo. `sheetCharacterActions` confronta anche gli slug, aggiorna la voce esistente tramite il comando dei pulsanti ± e applica Ferito solo al primo ingresso in Morente. `DesktopCharacterLayout` passa a `ConditionBrowser` la stessa verifica. Una scelta ridondante mostra «Già nel personaggio».
- `frightened.json` «You take a status penalty equal to this value to all your checks and DCs.» `wounded.json` «If you gain the dying condition while wounded, increase your dying condition value by your wounded value.»

- B941. `customBuffLibrary` copia descrizioni e durata nell'istanza. `customEffects`, `ActiveConditions` e `BuffBrowser` le rileggono. `turnEffects` conta i round dopo la prima fine turno (Player Core p. 435), anche per le resistenze. `sheetCharacterActions`, `mobileSheetUpdates` e `RestModal` aggiornano l'istanza per evitare ripristini al ricalcolo. Modelli senza durata permanenti.
- B942. `DefensePanel` accetta solo interi positivi, verifica nel pulsante e nel comando. Immunità indipendenti, riparazioni invariate.
- B943–B946. Player Core pp. 236–237, Fabbricare. `craft.json` «You must supply raw materials worth at least half the item's Price.» e «After any of these downtime days, you can complete the item by spending the remaining portion of its Price in materials.» `CraftingPanel` e `sheetCharacterActions` usano il prezzo digitato in mo e calcolano in rame. Metà arrotondata per eccesso al rame, resto per differenza. `deductCurrency` all'avvio e al saldo, nessuna spesa al ritiro. Lavoro come prima (successo, nessun nuovo tiro o grado). Rimborso di quanto pagato prima di lavorare, poi conferma senza rimborso. Nessuna spesa o restituzione sui progetti vecchi.
- `types/character.ts` aggiunge campi opzionali a `customBuffs[]` (description, descriptionIt, duration, ownTurnEnded) e `crafting.projects[]` (paidCopper). Nuove etichette in `en.ts` e `it.ts`. Solo classi esistenti, nessun CSS toccato.

Altri lettori controllati: `ActiveConditions`, le due schede mobili, `turnEffects`, `MinionEffects` (il confronto è già in `addMinionCondition`), `CombatantConditions` (il GM può impostare anche valori inferiori, come da test di `gmCombatantConditions`), `customPack`, `mobileBuffCards`, `recalcDefenses`, `alchemistQuickAlchemy`, `findCraftingProjectItem`, `GearPanel`.

## Comandi eseguiti
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. 47 file verdi, 4.143 prove superate e 32 escluse nelle fixture. Primo giro di 39 file (3.969) con `qaFixtures`, `turnEffects`, `CraftingPanel`, `customPack`, condizioni, mobile e difese. Secondo giro di 8 file (174) con le 16 nuove prove, raccolta, formule, GM, cambio di livello e seconda classe.
- `vitest run --config vitest.audit.config.ts` con gli stessi limiti su `testoIt` e `testoItEn` verdi, 17 superate e 4 escluse.
- `tsc -p` mirato ai 16 file TS/TSX, dipendenze e dichiarazioni, con `--lib ES2022,DOM,DOM.Iterable` verde. Con ES2020, 11 errori fuori area per API successive. Configurazione nello scratchpad.
- ESLint mirato e `git diff --check` senza errori. Tre avvisi preesistenti (due import di `BonusType`, Fast Refresh in `DesktopCharacterLayout`).

## Test visti rossi prima del fix
`CharacterSheetPage.gestiScheda.dom.test.tsx` › Aggiungi condizione (tre casi, inclusa CA 13 invece di 11), Libreria dei bonus (CA, condizione e resistenza), Difesa (zero), Progetti di creazione (anteprima, fondi, livello e rimborso, solo lavoro). La compatibilità con i vecchi progetti era già verde. A correzione fatta ho aggiunto telefono, riposo, inglese e frazioni di rame e verificato la scadenza con i pulsanti del turno.

## Checklist
1. Sì, rossi sopra. Compatibilità e approfondimenti aggiunti separatamente.
2. Sì, cinque chiavi EN/IT e riuso delle altre.
3. Sì, nomi tradotti e abbreviazioni delle monete locali.
4. N.a. per i talenti. Provati slug e id delle condizioni.
5. Sì, livello su e giù dopo la spesa.
6. N.a. per il pannello. Un bonus condizionato non modifica la CA sempre.
7. Sì, inventario scritto solo al ritiro.
8. Sì, pannelli condivisi. Misure da verificare.
9. Sì, nessun secondo addebito al ritiro e Ferito contato una volta.
10. Sì, confronto con diff e prove.
11. Sì, regole sopra. Gradi di successo fuori dal comando di spesa.
12. Sì, ripresa dopo ricarica, importazione, mancanza di fondi e prezzo dispari.
13. N.a. per oggetti e talenti specifici.
14. Sì, test mirati delle aree coinvolte.
15. Sì, lettori sopra.
16. Sì, condizione unica, istanze e progetti distinti.

## Da ricontrollare nel browser
Ogni volta ripartire da `O3S3-alchimista-bomba-progetti-L5.json` a 1440 e 375 px (mobile classica, «Difesa» per i comandi e «Equipaggiamento» → «Creazione» per i progetti). Verificare anche la leggibilità dei pulsanti.

- «+Condiz.» (mobile «Aggiungi condizione») → Spaventato 1, poi 3. CA 21 → 20 → 18. Riaprire con 1, pulsante «Già nel personaggio».
- «+Bonus» (mobile «Aggiungi bonus personalizzato») → Bonus personalizzato → Riparo, +2, Circostanza, Classe armatura, 3 round, fonte «Scudo» → Salva come modello → Applica. CA 23, durata 3. Fine turno e Inizio turno portano la durata a 2.
- Difesa → Resistenze e immunità → Aggiungi → Fuoco, 0. Resistenza disabilitata, immunità disponibile. Con 1 appare Fuoco 1.
- Creazione → Formulario → Aggiungi formula → cercare Torcia e selezionarla. Progetti di creazione → Nuovo progetto → Torcia, 4 mo. Materiali iniziali 2 mo. Avviare e annullare, saldo 15 mo. Ripetere, pagare 2 mo, raccogliere. Saldo 11 mo e una Torcia.

## Decisioni richieste
Nessuna. Il comando del GM resta distinto dalla scheda del giocatore.

## Non verificato
- test:guardie non avviato. Accesso negato a `Get-CimInstance` per il controllo preliminare dei processi, richiesta di autorizzazione fallita. Altri processi Node non identificabili.
- `check:delegato` impone tre fork nei test vicini. Eseguiti a parte con due fork i test richiesti e le fixture, oltre a tipi e lint. Nessuna suite completa, build, `tsc -b` completo o QA nel browser.

## Candidato strumento
Rendere configurabili cache e numero massimo di fork in `check:delegato`.
