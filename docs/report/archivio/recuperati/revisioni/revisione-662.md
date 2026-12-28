# Revisione #662 — Stregone: F-1, F-3, F-10 (BRIEF U)

Branch `claude/fix-qa-stregone` (69497b225), base `lavoro/migliorie-6` a 7c9d8e523. Un commit: 6 file di codice, 3 di test, 5 fixture QA, report.

## Esito

**Da correggere: 0 alte, 0 medie, 1 bassa (B1).** F-1 e F-3 sono corretti e conformi al manuale. La Riserva resta unica con tetto 3 anche con la Classe Doppia. F-10 è corretto nei casi ordinari; B1 è un caso limite del nuovo `spentBeyondMax`.

## Rilievi

### B1 (bassa) — F-10: `spentBeyondMax` resta dopo il ritorno da massimo 0 e toglie un punto alla crescita successiva

`recalcSpells.ts`, `updateFocusPool`: nel ramo `maxFocusPoints <= 0` e nel ramo `wasEmpty` (il massimo torna da 0) `beyond` resta quello di prima e viene riscritto. Al ritorno da 0 però i punti spesi sono già contati in `dormantCurrent`. Così il ricordo diventa vecchio e alla crescita successiva toglie un punto che non era stato speso.

Ricetta (logica del codice, da fissare con un test):
1. Riserva 2/2 da due fonti (per esempio due talenti di focalizzazione d'archetipo al 2° e al 4°). Spendi 1 → 1/2.
2. Livello 3: massimo 1 → 1/1, `spentBeyondMax = 1` (giusto).
3. Livello 1: massimo 0 → `dormantCurrent = 1`, `spentBeyondMax` ancora 1.
4. Livello 4: ramo `wasEmpty` → `current = min(1, 2) = 1` → 1/2 (giusto), ma `spentBeyondMax` resta 1.
5. Livello 6 con un terzo talento di focalizzazione: `grown = 1`, `backSpent = 1` → 1/3. Atteso 2/3: il punto nuovo deve partire disponibile, perché lo speso vero è solo uno ed è già fuori.

Rimedio: nel ramo `wasEmpty` azzerare `beyond`, perché `dormantCurrent` porta già lo speso. Oppure, più semplice, tenere un solo numero (punti spesi) invece di due ricordi che possono contare due volte la stessa cosa. Aggiungere il test con la ricetta.
Il Riposo e il Rifocalizzare cancellano il campo (`withFocusCurrent`), quindi l'errore dura fino al primo riposo. Per questo è bassa.

## Punto per punto

### F-1 — prerequisito «<incantesimo> sorcerer bloodline spell»

- Causa giusta: «s**orc**erer» faceva scattare il controllo delle ascendenze («Requires orc ancestry»). Il gestore nuovo sta prima di quel controllo e confronta il nome dell'incantesimo con `getSorcererBloodlineFocusSpells`: l'iniziale sempre, l'avanzato con Stirpe Avanzata, il superiore con Stirpe Superiore, solo i talenti fino al livello attuale (builder ok).
- Classe Doppia: la funzione legge `classId`, ma `checkPrerequisites` riprova ogni prerequisito non soddisfatto sulla vista della seconda classe (`secondClassPrereqView`). Con lo Stregone come seconda classe il prerequisito è quindi soddisfatto lo stesso. Non c'è un test per questo caso: è facoltativo, ma utile (Mago + Stregone draconico, Ali Possenti).
- Regex delle ascendenze con `\b`: «half-elf», «half-orc», «elven», «dwarven» continuano a funzionare. I 22 prerequisiti che cambiano esito (elenco nel report del delegato: exorcist, enforcer, sorcerer…) erano tutti falsi positivi.
- Discepolo del Drago (APG) non è nei .txt: il delegato l'ha verificato sulla `description` JSON. Lo accetto.
- Non considerato, dichiarato: Dedica dello Stregone più talento d'archetipo per l'incantesimo di lignaggio. Fuori dal caso del QA.

### F-3 — Riserva dello Stregone fino a 3

- Regola: Player Core, druido (~riga 9882): «maximum Focus Points your focus pool can hold is equal to the number of focus spells you have, but can never be more than 3». Player Core ~22870, «Focus Points from Multiple Sources»: «you have just one focus pool, counting all your focus spells». Player Core 2 ~9119/9130: lo Stregone parte con 1 punto e ottiene gli incantesimi avanzato e superiore con Stirpe Avanzata e Superiore. Quindi 1/2/3 è corretto. Per l'Oracolo vale lo stesso meccanismo (Rivelazione Avanzata e Superiore).
- Doppioni: il delegato ha controllato che Stirpe/Rivelazione Avanzata non diano già un punto da altre liste (`FOCUS_FEAT_NAMES`, devozione, archetipo). Coerente con il codice letto.
- **Riserva unica, tetto 3, Classe Doppia:** `calculateMaxFocusPoints` somma il contributo della prima classe e quello della vista della seconda (`secondaryClassModalView`: lo Stregone secondo ha `classId` Stregone e il suo lignaggio come specializzazione, quindi `classExtraFocusPoints` e `getSorcererBloodlineFocusSpells` funzionano). Il totale passa dal tetto `Math.min(3, …)`. Una sola `focusPool`. Il test copre Stregone primo + Campione (resta 3) e Guerriero + Stregone secondo con i talenti nello slot della seconda classe (2, poi 3). OK.
- Fixture QA rigenerate (O3S4 Oracolo con Rivelazione Avanzata: massimo 2; Psichico, Bardo, Mago + Stregone: `current` uguale al massimo): sono la conseguenza diretta di F-3 e F-10.

### F-10 — punti nuovi disponibili

- Casi ordinari verificati a mano sul codice: 1/1 → 2/2; 0/1 → 1/2; 0/2 giù a 1 e su → 0/2; 1/2 giù e su → 1/2; 2/2 giù e su → 2/2. Corretti.
- `spentBeyondMax` passa da `migrateCharacter` (solo numeri finiti > 0) e da `spellcastingInitializer` (il blocco viene tenuto), e Riposo e Rifocalizza lo cancellano. Il test esistente cambiato («current 2 e massimo che scende a 1» ora torna 2/2) è corretto: nessun punto era speso.
- Resta B1.

### Import e chunk di avvio

`prereqValidator → sorcererBloodlineSpells`: il modulo importa solo `classMetadata`, `classFeatureFiles`, `spellSlotProgression`, `pf2e-loader`, `featSlotUsage`, e lo importavano già `focusCalculator`, `classSpellExtras`, `archetypeSpellFeats`. Legge i dati delle classi dentro le funzioni (`getParsed`). Non ci sono cicli possibili verso `prereqValidator`. `test:guardie` non è stato lanciato (lo dichiara il delegato), da fare al giro del coordinatore.

## Test

Significativi. Prerequisiti con e senza il talento che dà l'incantesimo; Riserva 1/2/3 e builder; Oracolo; Classe Doppia nei due ordini; F-10 nei casi di crescita e di discesa e risalita. Mancano il caso B1 e, facoltativo, il prerequisito con lo Stregone come seconda classe. Non ho lanciato test.

## Delta 69497b225..2361a7c9e (1 commit)

**B1 risolto solo in parte: resta 1 bassa (B1-bis), con il caso opposto.** Il test del prerequisito con lo Stregone come seconda classe è a posto.

- Fix: nel ramo `wasEmpty` ora `beyond = 0`. Il caso della ricetta (1/2 → massimo 1 → 0 → di nuovo 2 → terza fonte) dà 2/3, e il test nuovo lo fissa.
- **B1-bis (bassa)**: azzerare `beyond` va bene quando il massimo torna da 0 direttamente al valore di prima. Se torna a un valore più basso, si perde un punto speso che non entra ancora:
  1. Due fonti, 1/2 (un punto speso).
  2. Livello tra le due fonti: massimo 1 → 1/1, `spentBeyondMax = 1`.
  3. Livello sotto la prima fonte: massimo 0, `dormantCurrent = 1`.
  4. Di nuovo tra le due fonti: ramo `wasEmpty` → 1/1, `beyond = 0` (con il fix).
  5. Di nuovo sopra la seconda fonte: `grown = 1`, `backSpent = 0` → **2/2**. Atteso 1/2: il punto speso torna pieno, e l'invariante «scendere e risalire non riempie la riserva» si rompe.
  Prima del fix questo caso dava 1/2 (corretto) e sbagliava l'altro. Il motivo: `dormantCurrent` tiene solo i punti rimasti, non il massimo da cui erano calcolati.
- Rimedio proposto: quando il massimo scende a 0, aggiungere a `beyond` i punti spesi del pool che sparisce (`pool.max - pool.current`, solo se `!wasEmpty`). Al ritorno da 0, togliere da `beyond` quelli che il pool nuovo mostra già: `beyond = max(0, beyond - (maxFocusPoints - current))`. I due casi danno allora 2/3 e 1/2. Serve un test anche per il ritorno a 1 e poi a 2 (sequenza 8 → 5 → 3 → 5 → 8 con lo stesso Listener's Boon del test nuovo).
- Prerequisito con la Classe Doppia: Guerriero più Stregone draconico come seconda classe, Advanced Bloodline nello slot della seconda classe. Respiro del Discepolo soddisfatto; senza il talento, non soddisfatto. Va bene.

## Delta 2361a7c9e..417810f7f (1 commit)

**B1-bis risolto. Resta 1 bassa (B1-ter): il ritorno da 0 a un massimo più alto di quello che c'era prima di scendere a 0.**

Codice letto: quando il massimo scende a 0, `beyond += pool.max - pool.current` (solo se `!wasEmpty`); al ritorno, `current = min(dormantCurrent, max)` e `beyond = max(0, beyond - (max - current))`. Ho seguito i casi a mano, con le soglie del test (Listener's Boon ×2: massimo 1 al 5°, 2 all'8°, 0 al 3°):

| Sequenza | Risultato | Atteso | |
|---|---|---|---|
| 1/2 → 5° (1/1, ricordo 1) → 3° → 8° (1/2) → terza fonte | 2/3 | 2/3 | ✓ (test) |
| 1/2: 8 → 5 → 3 → 5 → 8 | 1/1 con ricordo 1, poi 1/2 | 1/2 | ✓ (test) |
| 0/1 al 4°, giù al 3°, fonte tolta, rimessa al 4° | 1/1, nessun ricordo | 1/1 | ✓ (test aggiornato) |
| 1/2 → 5° (1/1, ricordo 1) → Riposo (1/1, ricordo cancellato) → 8° | 2/2 | 2/2 (il Riposo riempie tutto) | ✓ |
| 1/2 → 3° (0) → Riposo (cancella `dormantCurrent` e il ricordo) → 8° | 2/2 | 2/2 | ✓ |
| **1/1 pieno al 5° → 3° (0, `dormantCurrent` 1, ricordo 0) → 8°** | **1/2** | **2/2** | ✗ B1-ter |

### B1-ter (bassa)

Nel ramo `wasEmpty` la riserva riparte da `dormantCurrent`, che si riferisce al massimo di prima (1). Così, se il massimo torna più alto (2), il punto nuovo parte speso anche se nessun punto è stato speso. È lo stesso difetto di F-10 («il punto nuovo parte disponibile»), ma passando per il massimo 0. Il percorso diretto 5° → 8° dà invece 2/2, quindi il risultato dipende dal percorso.
- Ricetta: Mago + Campione, oppure il personaggio del test (Listener's Boon ×2). Riserva 1/1 piena al 5°, livello al 3°, poi all'8°: 1/2 invece di 2/2.
- Prima della PR era uguale anche sul percorso diretto. È un resto di F-10, non una regressione.
- Rimedio: quando il massimo scende a 0 conservare anche il massimo di prima (`dormantMax = pool.max`, solo se `!wasEmpty`) e lasciare il ricordo com'era. Al ritorno da 0, trattare la riserva come `{ max: dormantMax, current: dormantCurrent }` e passarla agli stessi rami di crescita o discesa. Ho rifatto i conti: le tre sequenze danno 2/3, 1/2 e 2/2. Senza `dormantMax` (dati salvati prima) si resta sul calcolo di adesso.
  - Il campo va aggiunto anche a `migrateCharacter`, a `spellcastingInitializer` (il blocco va tenuto se c'è) e a `withFocusCurrent` (che lo cancella), come `dormantCurrent`.
  - Test: 5° → 3° → 8° partendo pieno = 2/2, più le due sequenze già presenti.

## Delta 417810f7f..65b56968b (1 commit)

**Approvata: B1-ter risolto, 0 rilievi.**

Codice letto (`updateFocusPool`):
- quando il massimo scende a 0 si salvano `dormantCurrent = pool.current` e `dormantMax = pool.max`. Il ricordo dei punti spesi resta com'era: niente più `beyond += max - current`. Se la riserva era già a 0, i due campi passano invariati. Se la fonte è sparita, spariscono tutti e tre;
- al ritorno da 0 la riserva di partenza è `{ max: dormantMax ?? maxNuovo, current: dormantCurrent }` e passa negli stessi rami di crescita e discesa del percorso diretto. Senza `dormantCurrent` la riserva parte piena;
- dati salvati senza `dormantMax` (prima della PR): si usa `max: maxNuovo`, quindi `current = min(dormantCurrent, max)`, come prima. Nessuna regressione.

Rifatti i conti a mano (soglie del test: massimo 0 al 3°, 1 al 5°, 2 all'8°):

| Sequenza | Risultato | Atteso | |
|---|---|---|---|
| 1/1 pieno al 5° → 3° → 8° | 2/2 | 2/2 (= 5 → 8) | ✓ (test) |
| 1/2 → 5° (1/1, ricordo 1) → 3° → 8° → terza fonte | 1/2, poi 2/3 | 2/3 | ✓ |
| 1/2: 8 → 5 → 3 → 5 → 8 | 1/2 | 1/2 | ✓ |
| 1/2 → 3° → 8°, oppure 8° con terza fonte | 1/2, oppure 2/3 | 1/2, 2/3 | ✓ (test) |
| 0/1 al 4° → 3° → fonte tolta → rimessa al 4° | 1/1, nessun ricordo | 1/1 | ✓ (test) |
| 1/2 → 3° → Riposo → 8° | 2/2 (`withFocusCurrent` toglie anche `dormantMax`) | 2/2 | ✓ |
| 2/2 all'8° → 3° → 5° → 8° | 2/2 | 2/2 (= 8 → 5 → 8) | ✓ |

Dove passa `dormantMax`:
- **migrateCharacter**: conservato se è un numero finito > 0. Non può valere 0, perché si salva solo da una riserva con massimo > 0. ✓
- **spellcastingInitializer**: il blocco salvato si tiene anche se c'è solo `dormantMax`. ✓
- **withFocusCurrent**: lo toglie insieme agli altri due campi. ✓
- **Export/import JSON**: l'export scrive il personaggio così com'è e l'import passa da `migrateCharacter` (`characterExport.ts:76`). ✓ La ricarica è coperta da `focusPoolReload.test.ts`, che ora attende `dormantMax: 1` dopo la ricarica e l'assenza del campo dopo che la fonte è stata tolta.
- Nessun altro file `src` legge o scrive i tre campi (`git grep` a 65b56968b). Chi cambia `current` con uno spread lo fa solo con il massimo > 0, quando `dormantMax` non c'è.

**Test a tabella**: genera tutti i percorsi di 3 e 4 livelli tra 3, 5 e 8. Tiene quelli che partono da 5 o 8, passano per il 3 e non finiscono al 3, e li prova sia a riserva piena sia con un punto speso. Ogni caso confronta `run(percorso)` con `run(percorso senza i 3)` sullo stesso personaggio di partenza, quindi confronta davvero il passaggio per lo 0 con quello diretto. Il confronto da solo non vede un errore che colpisca allo stesso modo i due percorsi, ma i valori assoluti sono fissati dai test singoli (2/2, 1/2, 2/3). Va bene così.

Nota (non rilievo): uno stato salvato con 417810f7f (`spentBeyondMax` gonfiato al passaggio per lo 0) verrebbe letto male, ma quel commit non è mai stato unito né pubblicato.

Non ho lanciato test: il coordinatore riferisce le guardie verdi.

## Comandi eseguiti

`git fetch`, `git diff 7c9d8e523...origin/claude/fix-qa-stregone`, `git show`/`git grep` su focusCalculator, sorcererBloodlineSpells, prereqValidator, recalcSpells; grep nei manuali (Player Core ~9882 e ~22870, Player Core 2 ~9119-9222).

## Da ricontrollare nel browser

- Stregone draconico 18° con Dedica del Discepolo del Drago, Stirpe Avanzata e Superiore: classFeat18-0 → «Ali Possenti», «Respiro del Discepolo», «Nube Deviante» selezionabili; togliendo Stirpe Superiore, «Ali Possenti» torna «Manca: …Ali di Drago». 1440 IT.
- Stesso personaggio → Incantesimi → focalizzazione: 3 incantesimi e riserva 3/3; al 6° 2, al 5° 1 e risalendo 3. 1440 e 375 IT.
- Guerriero + Stregone (draconico) secondo 10° con Stirpe Avanzata e Superiore nello slot della seconda classe: una sola riserva da 3.
- Mago + Campione 5° con divinità: la riserva passa da 1 a 2 e parte 2/2. Spendi un punto, scendi sotto il livello della seconda fonte e risali: resta 1/2.
- (delta 65b56968b) Personaggio con una fonte al 5° e una seconda all'8°: riserva 1/1 piena al 5°, livello al 3° (riserva sparita), poi all'8°: 2/2. Ricarica la pagina mentre è al 3° e risali: stesso risultato. 1440 IT.
