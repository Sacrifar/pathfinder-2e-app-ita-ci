# Banco L6, quattro scelte mancanti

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
