# Revisione PR #799: banco L2 (aumenti, abilità e scelte estratte in utils)

Punta `5f79840e0` (ramo `claude/cert-l2`), diff contro `250aed13a`. Revisore in sola lettura sul codice.

## Esito

**Approvabile.** Nessun rilievo alto o medio. Ho confrontato ogni blocco spostato, lato vecchio e lato nuovo: rami, condizioni, ordine, valori di ritorno e chiamate a `recalculateCharacter` e `handleCharacterUpdate` sono gli stessi. Le uniche differenze sono quelle che il delegato dichiara (niente più mutazione della scheda in ingresso, tolti i `console.log`) più due dettagli di tempistica che non si vedono (sotto, «basse»).

**Prova indipendente dell'equivalenza:** ho montato un worktree temporaneo alla punta, con **pagina e cinque finestre riportate a `250aed13a`** (le utils e il test restano quelli nuovi). Comando: `npm test -- --run src/pages/CharacterSheetPage.statActions.dom.test.tsx --poolOptions.forks.maxForks=2`. Risultato: **33/33 verdi**. Quindi il codice di prima dà gli stessi valori offerti e la stessa scheda, mostrata e salvata, delle funzioni estratte, su tutti i casi del confronto. Questo conferma quello che il report dice del commit `854be17a8`. Il worktree è stato rimosso; `node_modules` era un collegamento a quello di questo worktree, non alla versione esatta della punta.

## Rilievi

### Alte
Nessuno.

### Medie
Nessuno.

### Basse

1. **Il test DOM, alla punta, è in parte tautologico.** La pagina e le finestre ora chiamano le stesse funzioni a cui il test le confronta. Così un errore dentro `applyAbilityBoosts`, `applyLevelUpBoosts`, `applySkillTraining`, `applyCharacterChoice`, `getBoostSources`, `getChoiceSlots`, `narrowChoiceOptions`… finisce in entrambi i lati e il test resta verde. Alla punta il test prova il collegamento (quale funzione, con quale livello e quale casella), non l'equivalenza. L'equivalenza vale perché lo stesso file è verde anche sul codice vecchio (prova sopra e commit `854be17a8`). Il delegato lo scrive («Il confronto non vede un errore che stia dentro una funzione usata da tutte e due le parti»). Nessuna correzione richiesta. Per le estrazioni future del banco suggerisco di far girare la prova «test nuovo su pagina vecchia» anche alla revisione (costa un comando).
2. **Finestra delle scelte: alla conferma le chiavi di retaggio e background si ricalcolano sulla scheda attuale.** Lato vecchio: `initial.slots` (chiavi prese all'apertura) e `visibleOriginFlags` (memo). Lato nuovo: `applyCharacterChoice` le ricalcola da `originChoicesOf(kind, character)`. La differenza esiste solo se `heritageId` o `backgroundId` cambiano mentre la finestra è aperta (per esempio con una sincronizzazione dal cloud a metà scelta). In quel caso il codice vecchio salvava le chiavi del retaggio vecchio e il nuovo quelle del nuovo, con i valori allineati per posizione. Caso marginale, nessuno dei due comportamenti è più giusto dell'altro: lo segnalo solo per completezza.
3. **I clic leggono `prev`, non la chiusura del render.** Riguarda `toggleLevelUpBoost` e `toggleSkillPick`. Il vecchio decideva con `selectedBoosts`/`selectedSkills` della chiusura e poi applicava con `prev`. Differisce solo con due clic nello stesso batch di React, e il nuovo è più corretto. Invisibile.

### Cosmetiche

4. La mutazione della scheda in ingresso è sparita: il vecchio `existingSkill.proficiency = 'untrained'` (aumenti al 1°) e il `delete updatedIntBonusSkills[level]` sull'oggetto della scheda (livelli successivi). È dichiarata nel report e i test con la scheda congelata la fissano. Il risultato salvato è identico, perché `recalculateCharacter` ricostruisce le abilità. Va bene così.
5. `freelyTrainedSkills` e tutto il ramo «torna non addestrata» non hanno effetto sul risultato (lo dice il commento a `boostActions.ts:216-217`). È codice morto conservato apposta. Va bene per una rifattorizzazione; da togliere in un lotto a parte, se si vuole.

## Confronto blocco per blocco, con le schede che potrebbero rompere ogni funzione

| Funzione | Schede/scenari provati a mente sul diff | Esito |
|---|---|---|
| `getBoostSources` | background con una sola opzione fissa (proposta in `[0]`); background a tre liberi (Amnesiac: `boosts ['free']`, `required 3`, niente `backgroundOptions`); background con solo `'free'` (`backgroundOptions []` resta «vero», quindi rendering speciale come prima); psichico senza aumento di classe salvato e con una mente (proposta la caratteristica della mente); guerriero con aumento salvato non valido per la classe dopo un cambio di classe | regge: rami e ordine identici; `psychicSuggested` ora calcolato dentro, con le stesse dipendenze (`classId`, `psychicSubconsciousMind`) |
| dipendenze dell'effetto in `AbilityBoostModal` | vecchie `[ancestry, background, classData, abilityBoosts, alternate, psychicSuggested, language, t]`, nuove `[ancestryId, backgroundId, classId, abilityBoosts, alternateAncestryBoosts, psychicSubconsciousMind, language, t]` | regge: i memo vecchi erano chiavati sugli stessi id, e `psychicSuggested` era una stringa che dipende da `classId` e dalla mente |
| `toggleBoostSource` | stirpe con aumenti fissi (clic sul bloccato: nessun cambio); fonte piena (sostituisce la più vecchia); casella 1 del background uguale alla casella 0 (rifiutata) | regge: copia esatta |
| `boostsFromSources` / `handleApply` | classe senza scelta (`''`, non `'str'`); `levelUp` conservato; `|| []` diventato `?? []` (`selected` è sempre un array) | regge |
| `previewBoostScores` | aumenti alternativi accesi con difetti volontari; livelli successivi già presenti | regge: stessa chiamata a `recalculateAbilityScores` |
| `applyAbilityBoosts` | `intBonusSkills` vuoto (nessuna validazione, `intBonusSkills` non toccato); livello con 0 posti (abilità tolte); `options` assente (regole facoltative non toccate) | regge; unica differenza la copia al posto della mutazione |
| `getLevelUpBoostRules` | graduale al 5° (blocco 2-4); all'8° (solo 7); al 12° (vuoto); al 6°/11°/16° (pausa saltata); standard (4, nessun blocco) | regge: `blockStartLevel` equivale a `getBlockForLevel` più la mappa degli inizi |
| `applyLevelUpBoosts` | Intelligenza tolta con `newIntBoosts` 0 (chiave cancellata, ora su una copia); ridotta da 2 a 1 al 18+ (mezzo aumento); nessun `intBonusSkills` (`{}` come prima) | regge |
| `getSkillTrainingOffer` / `isSkillAlreadyTrained` | guerriero con `classSkillChoice` (Acrobazia/Atletica); stregone con abilità della discendenza; Doppia Classe con le abilità della seconda classe | regge: stessi insiemi e stesso confronto in minuscolo; l'offerta è memorizzata su `[character]` come lo erano `specializationSkills` e `otherTrainedSkills` (il resto prima si ricalcolava a ogni render, con lo stesso risultato) |
| `buildSkillTraining` | classe senza opzioni di scelta (`classSkillChoice` undefined); aumento bonus `skillIncreases[0]`; nome del background in maiuscolo | regge |
| `getIncreasableSkills` | Sapienza specifica (id in minuscolo, `nameIt` da `getLoreNameIt`); abilità leggendaria; tetto al 6° rispetto al 7° | regge: `legendary` porta a `next null` quindi esclusa, come il vecchio `return false` |
| `getSavedSkillIncrease` | Sapienza salvata col nome italiano; casella extra oltre la lunghezza; nessun salvataggio (`null`) | regge: copia esatta |
| `applySkillIncrease` / `applyExtraSkillIncrease` | casella 1 senza la 0 (`['', x]`); livello nuovo; sovrascrittura | regge; la pagina chiude la finestra come prima (l'aumento extra non chiamava `setSelectionType` neanche prima) |
| `getChoiceSlots` | chiavi `s0`/`lang{i}`/`abp{i}`/flag come il vecchio `key ?? s${i}`; cammino del monaco al 15° (solo le due salvezze già scelte); guerriero leggendario `'none'` | regge |
| `narrowChoiceOptions` | lingue con maiuscole diverse; ABP con un valore salvato fuori dall'elenco (aggiunto in coda; prima con `push`, ora con una copia); casella 1 del 20° | regge: stesso elenco e stesso ordine |
| `applyCharacterChoice` | lingue con scelte oltre le caselle attive (conservate in coda); retaggio con tutte le caselle vuote (`undefined`); mente psichica vuota (`undefined` e aumento allineato) | regge; `fixedLanguages` ora calcolato alla conferma dalla stessa `character` che alimentava il memo vecchio |
| etichette in `CharacterChoiceModal` | IT/EN delle opzioni psichiche (ricerca per id con `!`, sicura perché le opzioni vengono dalla stessa lista); abilità del background (`skillName` = `skillOptions([id])[0].label`); ABP con `ABP_KIND_KEY[kinds[i]]` | regge; il delegato dice di aver confrontato titoli, etichette e ordine IT/EN contro una copia del codice vecchio (test temporaneo). Non l'ho rifatto |

## Test: guasti che resterebbero verdi

- **`CharacterSheetPage.statActions.dom.test.tsx`:** qualunque guasto dentro una funzione chiamata da entrambi i lati. Esempio: `narrowChoiceOptions` che smette di escludere le lingue delle altre caselle. La finestra e l'atteso usano la stessa funzione, quindi resta verde. Lo coglie solo `choiceActions.test.ts` («ogni casella esclude quelle delle altre»). Altro esempio: `getLevelUpBoostRules` con il blocco sbagliato. Il test DOM confronta i pulsanti spenti con `rules.usedInBlock` calcolato dalla stessa funzione: verde. Lo coglie `boostActions.test.ts`.
- **`boostActions.test.ts`:** se `freelyTrainedSkills` o l'intero ramo «non addestrata» venissero tolti, resterebbe verde: `recalculateCharacter` ricostruisce le abilità. Il delegato l'ha provato e dichiarato. Restano verdi anche un `toggleBoostSource` che ignora le caselle del background (slotIndex 0/1) o i fissi bloccati della stirpe (nessun test unitario; li copre in parte il DOM sul codice vecchio), e un `getBoostSources` che non propone la mente psichica.
- **`skillActions.test.ts`:** se `getIncreasableSkills` perdesse le Sapienze specifiche, resterebbe verde (nessuna scheda di prova con una Sapienza ai gradi controllati). Idem per `getSavedSkillIncrease` con una Sapienza salvata in italiano, e per `buildSkillTraining` con `classSkillChoice` di un guerriero (il test usa l'investigatore, senza opzioni).
- **`choiceActions.test.ts`:** se `applyCharacterChoice` per `fighterWarriorOfLegend` salvasse `'none'` invece di `undefined`, resterebbe verde. Idem per le lingue che perdono quelle oltre le caselle attive (`chosen.slice(values.length)`): il test DOM controlla solo `slice(0, values.length)`, e l'atteso usa la stessa funzione.

Nessuno di questi guasti esiste oggi: il codice è una copia del vecchio e il confronto sul codice vecchio è verde. Sono buchi per le modifiche future, utili a L6.

## Confronto con il report del delegato (`docs/report/cert-l2.md`)

Coerente con quanto ho trovato: le differenze dichiarate (mutazione, `console.log`), il ramo «non addestrata» senza effetto, il limite del confronto sulle funzioni condivise. Il report non menziona i miei rilievi 2 e 3 (bassi, invisibili).

I due difetti segnalati dal delegato sono **preesistenti davvero**:

1. `boostActions.ts:253`: `getIntBonusSkillSlots({ ...character, abilityBoosts: boosts }, level)` usa `voluntaryFlaws` e `alternateAncestryBoosts` vecchi. È identico alla riga 992 di `CharacterSheetPage.tsx` a `250aed13a` (lato `-` del diff). Non è stato introdotto dall'estrazione.
2. `skillActions.ts:83`: `offer.autoTrainedSkills.includes(skillName)` è sensibile alle maiuscole. È identico alla riga 882 di `SkillTrainingModal.tsx` a `250aed13a` (`if (autoTrainedSkills.includes(skillName)) return;`). Preesistente; a schermo il pulsante è già spento da `isAlreadyTrained`.

## Comandi eseguiti

- `git fetch origin`; `git diff 250aed13a 5f79840e0` (componenti, pagina, utils, test) e `git show` dei file alla punta e alla base.
- Worktree temporaneo alla punta con pagina e finestre riportate a `250aed13a`: `npm test -- --run src/pages/CharacterSheetPage.statActions.dom.test.tsx --poolOptions.forks.maxForks=2` → 1 file, **33/33 verdi** (24 s, generazione dei dati compresa). Worktree rimosso.

## Non verificato

- Test unitari, `tsc`, lint e guardie alla punta: non rilanciati (li dichiara il delegato; li fa la CI).
- Etichette IT/EN della finestra delle scelte contro il codice vecchio: non rifatto, mi baso sul test temporaneo del delegato (il confronto DOM gira solo in inglese con `t` finto).
- Nessuna prova nel browser.
