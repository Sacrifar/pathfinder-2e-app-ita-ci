# cert-l2: estrazione di aumenti, abilità e scelte

## Esito

Le tre voci di L2 sono funzioni che la pagina e le cinque finestre chiamano. Il correttivo di Codex conserva alla riapertura la posizione degli aumenti del background. Le regole di gioco restano invariate.

Ramo `claude/cert-l2`, da `origin/lavoro/migliorie-6` (`250aed13a`, contiene #794, #795, #796).

Dopo la prima consegna (punta `5f79840e0`) Codex ha dato 48 rilievi: la sezione «Correttivo» sotto dice quali erano già nel codice di prima (non toccati) e quali sono corretti qui. Il correttivo **cambia codice** (non solo test): vedi «Differenze».

## File cambiati e comportamento

| File | Cosa fa |
|---|---|
| `src/utils/boostActions.ts` (nuovo) | Aumenti al 1°: fonti e limiti (`getBoostSources`), clic (`toggleBoostSource`, `toggleVoluntaryFlaw`, `buildAncestryBoostSource`), valori (`boostsFromSources`, `previewBoostScores`), `applyAbilityBoosts`. Livelli successivi: `getLevelUpBoostRules`, `toggleLevelUpBoost`, `applyLevelUpBoosts` |
| `src/utils/skillActions.ts` (nuovo) | Addestramento: `getSkillTrainingOffer`, `isSkillAlreadyTrained`, `toggleSkillPick`, `buildSkillTraining`, `applySkillTraining`. Aumenti di abilità: `getIncreasableSkills`, `getSavedSkillIncrease`, `getSkillRank`, gradi e tetto, `applySkillIncrease`, `applyExtraSkillIncrease` |
| `src/utils/choiceActions.ts` (nuovo) | Finestra delle scelte: `getChoiceSlots`, `narrowChoiceOptions`, `getVisibleChoiceFlags`, `canConfirmChoice`, `applyCharacterChoice`; il tipo `CharacterChoiceKind` (la finestra lo riesporta) |
| `src/pages/CharacterSheetPage.tsx` | I cinque comandi chiamano le funzioni; restano guardie e chiusura delle finestre |
| `AbilityBoostModal`, `LevelUpBoostModal`, `SkillTrainingModal`, `SkillIncreaseModal`, `CharacterChoiceModal` | Chiamano le funzioni; JSX, stato e momento del calcolo invariati |
| `src/pages/CharacterSheetPage.statActions.dom.test.tsx` (nuovo) | Finestre vere: stessi valori offerti e stessa scheda (mostrata e salvata) delle funzioni |
| `src/utils/boostActions.test.ts`, `skillActions.test.ts`, `choiceActions.test.ts` (nuovi) | Test delle funzioni, con la scheda in ingresso congelata per gli `apply*` |

## Come è stata provata l'equivalenza

1. Commit `854be17a8`: funzioni scritte, **pagina e finestre intatte**, confronto verde (31 casi). È il confronto col codice vecchio.
2. Commit `149e36c63`: pagina e finestre chiamano le funzioni; stesso confronto verde. I test esistenti collegati (finestre, piano, pagina, classi: 15 file, 160 test prima del lotto) restano verdi senza modifiche.
3. Dopo, il caso degli aumenti di abilità è stato esteso da una a tre schede (prova solo il collegamento, come ogni caso aggiunto dopo il passaggio).
4. Titoli, descrizioni, etichette, valori e **ordine** delle opzioni della finestra delle scelte, in italiano e in inglese, contro una copia del codice di prima: identici, per tutti i tipi (un test temporaneo, poi tolto). Il confronto con la pagina guarda i valori in inglese, non i testi.

Guasti di prova, poi tolti:

- l'abilità di Intelligenza non tolta ai livelli successivi, la casella 0 passata dalla pagina all'aumento aggiunto a mano, il livello non passato dalla finestra delle scelte: 11 test rossi;
- il taglio delle abilità di Intelligenza al 1° non salvato: 2 test rossi;
- il ritorno a «non addestrata» tolto (aumenti al 1° e ai successivi): **nessun test rosso, e non può esserci**. `recalculateCharacter` ricostruisce le abilità da zero, quindi quel ramo non ha effetto sulla scheda salvata. Copiato com'era, con un commento; i test sull'abilità «non addestrata» descrivono l'esito, non quel ramo.

Il confronto non vede un errore che stia **dentro** una funzione usata da tutte e due le parti del confronto: per quello ci sono i test delle funzioni.

Schede per funzione nel confronto con pagina e finestre:

| Funzione | Schede |
|---|---|
| aumenti al 1° | investigatore, guerriero/mago, psichico, cavaliere dell'unicorno (più investigatore con elfo, tre liberi, abilità da tagliare) |
| aumenti successivi | investigatore, cineta, guerriero/mago |
| addestramento | investigatore, guerriero/mago, cavaliere |
| aumento di abilità e aggiunto a mano | investigatore, guerriero/mago, psichico |
| finestra delle scelte | ogni tipo su una scheda sola; dopo il correttivo il monaco gira su una scheda di Monaco al 15° (cavaliere con classe cambiata) e l'ABP su guerriero/mago al 20° con variante accesa |

Schede: `Q19b-investigatore-L9`, `DC2-guerriero-mago-L5`, `Q21d-psichico-L14`, `A-guerriero-unicorn-rider-L2`, `E-cineta-weapon-infusion-L5`, `I4e-sangue-di-drago-forma-L18`, con campi aggiunti nel test dove nessuna fixture li ha (ABP, difetti volontari, stirpe elfo, background di tre aumenti liberi).

## Differenze rispetto al codice di prima (invisibili)

- La pagina **modificava la scheda in ingresso**: scriveva `proficiency = 'untrained'` su un oggetto di `character.skills` (aumenti al 1°) e faceva `delete` su `character.intBonusSkills` (livelli successivi). Le funzioni copiano, come chiede il brief (pure e immutabili). Il risultato salvato è lo stesso.
- Tolti i quattro `console.log` di `handleApplySkillIncrease` (in produzione erano già rimossi).
- Correttivo (rilievi 25 e 26): `toggleBoostSource` e `toggleLevelUpBoost` ora **rifiutano** i clic che i pulsanti della finestra già spegnevano (abilità che la fonte non offre, fissi, caratteristica già usata nel blocco graduale); il codice di prima, chiamato direttamente, li accettava. A schermo nulla cambia (i pulsanti erano spenti con le stesse condizioni). Le funzioni di offerta restituiscono copie invece di riferimenti ai dati. Secondo correttivo: anche `originChoicesOf` (esportata dall'estrazione, era privata) restituisce una copia di `stored`; a schermo nulla cambia.
- I casi di test aggiunti nel correttivo **non sono mai girati sul codice intatto di prima**: provano le funzioni e il collegamento, non l'equivalenza (quella è dei 31 casi originali, che restano verdi).

## Difetti dell'app trovati (copiati com'erano, non corretti)

1. **Aumenti al 1° e difetto volontario nella stessa conferma** (`src/utils/boostActions.ts:262`, `applyAbilityBoosts`; prima `CharacterSheetPage.tsx:288`): per decidere se un'abilità di Intelligenza di un livello resta, i posti sono calcolati con gli aumenti nuovi ma con `voluntaryFlaws` e `alternateAncestryBoosts` **vecchi**. Scenario: un difetto su Intelligenza messo insieme agli aumenti può cambiare se un mezzo aumento (18+) dà un posto. Trovato leggendo il codice, non riprodotto.
2. **Blocco inerte** (`src/utils/skillActions.ts:84`, `toggleSkillPick`; prima `SkillTrainingModal.tsx:78`): confronta il nome («Society») con le abilità di classe in minuscolo («society»), quindi sulle schede provate non scatta mai. A schermo non si vede: il pulsante è spento da un altro controllo.

## Correttivo: i 48 rilievi di Codex sulla punta `5f79840e0`

Divisione chiesta dal coordinatore: i rilievi 1-23 e 27-29 sono difetti dell'app, **non corretti qui**; ho solo controllato se il codice di `250aed13a` (base del ramo) faceva già lo stesso, leggendo i file di allora. L'esistenza del difetto descritto da Codex (la regola di gioco, lo scenario) **non l'ho riprodotta**: ho verificato soltanto che la logica era già lì, riga per riga. Nessuno di questi è stato introdotto dall'estrazione.

### Preesistenti (nel codice di `250aed13a`), per il lotto di bug a parte

| # | Dove stava prima (file:riga a `250aed13a`) | Riga a `5f79840e0`, come la cita Codex (dopo il correttivo le righe di `boostActions.ts` e `skillActions.ts` si sono spostate) | Introdotto dall'estrazione? |
|---|---|---|---|
| 1 | `CharacterSheetPage.tsx:288` (`handleApplyBoosts`: posti di Intelligenza con le regole facoltative vecchie) | `boostActions.ts:253` | No, identico |
| 2 | `AbilityBoostModal.tsx:249-256` (la casella libera controlla solo la prima, non l'ordine inverso) | `boostActions.ts:151-156` | No |
| 3 | `SkillTrainingModal.tsx:62-66,72-73` e il pulsante spento `:190-205` (le abilità «già addestrate» includono gli aumenti dei livelli dopo) | `skillActions.ts:64-65,79` | No |
| 4 | `AbilityBoostModal.tsx:152-184` (aumento di classe: solo le caratteristiche chiave dei dati; il Ladro ne ha una) | `boostActions.ts:97-125` | No |
| 5, 6, 7 | `AbilityBoostModal.tsx:118-148` (background: le due liste dei dati lette come «opzioni + libero») | `boostActions.ts:68-91` | No |
| 8 | `AbilityBoostModal.tsx:161-169` (mente subconscia proposta ma modificabile; commento «still editable» già lì) | `boostActions.ts:105-123` | No |
| 9 | `LevelUpBoostModal.tsx:57-74` (`usedAbilitiesInBlock` guarda solo i livelli prima) | `boostActions.ts:314-318` | No |
| 10 | `CharacterSheetPage.tsx:280-300` (validazione delle abilità di Intelligenza su tutti i livelli, graduali spenti compresi) | `boostActions.ts:245-280` | No |
| 11 | `AbilityBoostModal.tsx:210-216` (anteprima senza aumenti personalizzati né Custom Pack) | `boostActions.ts:206-212` | No |
| 12 | `LevelUpBoostModal.tsx:82-94` (calcolo «prima» che sottrae 1 a 18+) | `LevelUpBoostModal.tsx:49-68` | No |
| 13 | `SkillTrainingModal.tsx:41-43,72-73` e il pulsante spento `:190-205` (`classSkillChoice` salvata vale anche per la classe nuova) | `skillActions.ts:59,75` | No |
| 14 | `SkillTrainingModal.tsx:62-66,69` (`bonusSkill`) e il pulsante spento `:190-205` | `skillActions.ts:66,77` | No |
| 15 | `SkillTrainingModal.tsx:35-38,62-66` e il pulsante spento `:190-205` | `skillActions.ts:61-67` | No |
| 16, 17, 18 | `SkillIncreaseModal.tsx:64-81,95-105` (Conoscenze solo quelle già in `ranksBefore`, gradi dal ricalcolo) | `skillActions.ts:162-176` | No |
| 19 | `SkillIncreaseModal.tsx:57-61,107-116` (aumento salvato diventato illegale resta confermabile) | `skillActions.ts:148-151`, `SkillIncreaseModal.tsx:48-55,127` | No |
| 20 | `CharacterChoiceModal.tsx:136-147` (ogni gruppo di armi per il Guerriero della Leggenda) | `choiceActions.ts:51-56` | No |
| 21 | `CharacterChoiceModal.tsx:232-238` (la scelta ABP non più valida si rimette fra le opzioni) | `choiceActions.ts:98-102,115-117` | No |
| 22 | `CharacterChoiceModal.tsx:267-273` (si salvano solo i `ChoiceSet` con opzioni statiche) | `choiceActions.ts:144-149` | No |
| 23 | `CharacterChoiceModal.tsx:260-264` (`filter(Boolean).concat(...)` delle lingue) | `choiceActions.ts:135-138` | No |
| 24 | già dichiarato sopra (difetto 2) | `skillActions.ts:83` | No (lasciato) |
| 27 | `SkillIncreaseModal.tsx:57-61,155` (preselezione con uguaglianza esatta) | `skillActions.ts:148-151`, `SkillIncreaseModal.tsx:96` | No |
| 28 | `LevelUpBoostModal.tsx:191` («Regola Gradual» nel testo italiano) | `LevelUpBoostModal.tsx:148` | No |
| 29 | `SkillIncreaseModal.tsx:145` («Max livello a N») | `SkillIncreaseModal.tsx:86` | No |

### Corretti qui (25, 26, 30-48), ognuno verificato

| # | Verdetto | Cosa è cambiato | Prova |
|---|---|---|---|
| 25 | Vero: i vincoli dei pulsanti stavano nel JSX, non nelle funzioni | `toggleBoostSource` non muove un'abilità che la fonte non offre (classe con scelte, classe con una sola caratteristica, fissi) e `toggleLevelUpBoost` non aggiunge una caratteristica già usata nel blocco (`usedInBlock`, quarto parametro; la finestra lo passa). A schermo nulla cambia: quei pulsanti erano già spenti | rossi prima: «i clic fuori dalle regole della fonte non cambiano nulla», «una caratteristica già usata nel blocco…»; nel confronto con la finestra i pulsanti spenti coincidono con i clic che la funzione non muove |
| 26 | Vero: elenchi dei dati o costanti restituiti per riferimento (`WARRIOR_OF_LEGEND`, `skillChoices` del background, `classChoiceOptions` della classe, `choices`/`boosts` delle fonti, le voci di `allSkills` in `getIncreasableSkills`) | Tutte le funzioni di offerta restituiscono copie | rossi prima: «le fonti restituite sono copie», «le caselle restituite sono copie», «l'offerta restituita è una copia», «le abilità offerte sono copie» |
| 30 | Vero: l'aumento aggiunto a mano era provato su caselle che non esistono | I casi DOM e unitari usano `extraSkillIncreases: { 5: 2 }` e controllano che il grado salga | guasto: slot sbagliato in `applyExtraSkillIncrease` → rossi |
| 31 | Vero: l'aumento ordinario era provato solo sul nome salvato | I casi controllano il grado nella scheda (unitario) e nella scheda mostrata (DOM) | guasto: `applySkillIncrease` senza ricalcolo → rossi |
| 32 | Vero: Dragonblood non ha scelte nascoste | Prova con Magical Experiment (caselle nell'ordine dei dati: beneficio, energia 1, senso, energia 2), visibili con i benefici e salvate solo quelle visibili, atteso scritto a mano | guasto: tolto il filtro sulle visibili → rossi |
| 33 | Vero: `choose` saltava le caselle assenti con la stessa funzione della finestra | Prova DOM dedicata su Magical Experiment: il numero di caselle in finestra cambia col beneficio (1 → 3 → 2) e si salva ciò che si vede | idem |
| 34 | Vero: i tre casi del Guerriero confrontavano due volte la stessa funzione | Aggiunta l'asserzione sul campo cambiato (`fighterWeaponGroup`, `fighterWeaponLegendGroup`, `fighterWarriorOfLegend`) | guasto: `fighterWeaponLegendGroup` non salvato → rosso |
| 35 | Vero: monaco e ABP erano provati su un Guerriero/Mago di 5° con ABP spenta | Monaco: scheda di Monaco al 15°, si controllano le salvezze (maestra/leggendaria) e che ce ne sia una per grado; ABP: variante accesa, bonus per abilità calcolati con `computeAbpSkillPotency` (unitario con atteso a mano) | guasto: `applyCharacterChoice` senza ricalcolo → rossi i tre casi del monaco e quello unitario. Nel secondo correttivo (9 e 10) l'ABP si legge anche dal bonus di oggetto che il foglio calcola, con letterali in unitaria |
| 36 | Vero: i background con opzioni erano saltati | Il confronto controlla ora anche le due caselle del background (pulsante selezionato) e c'è un caso con Acolyte (opzioni `int`/`wis`, libero) | guasto: `hasFreeBoost` falso → rossi i casi di aumenti al 1° |
| 37 | Vero: l'Umano non ha fissi | Prova unitaria con l'Elfo: fissi `dex`, `int`, un libero, difetto `con`, scelte e fissi non sostituibili | guasto: `locked: []` → rosso |
| 38 | Vero: non si controllava lo stato spento | Il confronto controlla che ogni pulsante spento sia uno che la funzione non muove; caso Elfo/Guerriero con i pulsanti spenti scritti a mano (`dex`,`int` / `con`,`int`,`wis`,`cha`) e clic su pulsanti spenti | guasto: `disabled` tolto dai pulsanti della fonte → rossi |
| 39 | Vero: la prova scelse una caratteristica già usata al 5° | Sceglie una caratteristica libera in tutto il blocco; l'elenco delle spente del 4° è scritto a mano (livelli 2 e 3 della scheda) | nuovo (la controprova del 9, preesistente, resta non corretta) |
| 40 | Vero | Caso con *Scout*: Sopravvivenza gratuita, non scelta, addestrata dopo «Applica» | guasto: `backgroundSkills` vuoto → rosso |
| 41 | Vero | Caso nei due sensi (Intelligenza → Carisma con *Wandering Reverie* → Intelligenza) con atteso a mano, unitario e DOM | guasto: aumento di classe non seguito → rossi |
| 42 | Vero | Caso con aumenti salvati (`Athletics` al 3°, una abilità offerta nella casella aggiunta del 5°) e preselezione letta dalla finestra, atteso scritto a mano; test unitario di `getSavedSkillIncrease`. Non coperto: Conoscenza salvata in italiano | guasto: `getSavedSkillIncrease` sempre `null` → rossi (DOM e unitario) |
| 43 | Vero | `applySame` forza la scrittura (`flushCharacterStorage`) e confronta il testo scritto in `localStorage` | nuovo, senza guasto di prova. Limite dichiarato: legge il testo scritto, **non** la scheda ricaricata attraverso la migrazione (il caso di Codex, con una sola casella libera del background); quello resta non provato |
| 44 | Vero | Aggiunto un blocco in italiano (dizionario e nomi italiani veri): titoli dal dizionario, opzioni senza chiavi grezze, salvezze e abilità col nome italiano. Gruppi di armi, menti subconsce e lingue sono confrontati con le tabelle italiane dei dati. Non coperto con atteso a mano: i nomi delle scelte di retaggio e background e i titoli oltre quelli provati (solo «non è una chiave grezza»). Le etichette erano già state confrontate col codice vecchio in IT ed EN (test temporaneo) | guasto: lingua forzata a inglese nella finestra delle scelte → rosso |
| 45 | Vero | `IS_REACT_ACT_ENVIRONMENT` impostato in `beforeAll` e ripristinato in `afterAll` | n.a. |
| 46 | Vero | L'offerta si costruisce in ogni prova, non una volta alla raccolta | n.a. |
| 47 | Vero (commento) | Il commento dice la regola vera: l'aumento libero può essere una delle due opzioni, purché non sia quello già scelto | n.a. |
| 48 | Vero (commento) | Il commento dice quello che il codice fa: le scelte ABP non più valide non si tolgono | n.a. |

Cosa non è coperto dalle nuove prove: una Conoscenza salvata in italiano (42); la persistenza non ha un guasto di prova (43).

## Secondo giro di Codex sul correttivo: 30 rilievi (`5f79840e0`..`0ebbf3777`)

Per ogni numero: regressione / preesistente / vero / falso. Il confronto con la pagina di prima è sulle copie di `250aed13a` (`LevelUpBoostModal.tsx`, `AbilityBoostModal.tsx`, `CharacterChoiceModal.tsx`, `SkillTrainingModal.tsx`), non sulle affermazioni di Codex sulle regole del gioco. Le **riproduzioni** di 1-4, 7 e 14 sono gli scenari di Codex confermati **leggendo** il codice di prima e quello di ora: non li ho eseguiti nel browser. Le righe di `boostActions.ts` e `choiceActions.ts` sono quelle citate da Codex a `0ebbf3777`; dopo il correttivo possono slittare di una. Commit: le prove e le correzioni sono nella serie `02928701e` (prove e codice), `2fe093522` (tipi e report), più l'ultimo commit (rifiniture dopo l'advisor); la punta finale è nel messaggio.

### 1-5: funzionali

| # | Verdetto | Prova nel codice di prima | Esito |
|---|---|---|---|
| 1 | **Preesistente** (non una regressione) | `LevelUpBoostModal.tsx:57-73` (`usedAbilitiesInBlock`): il ciclo va da `blockStart` a `l < level`, i livelli dopo nel blocco non contano; ora `boostActions.ts:323-326` (`getLevelUpBoostRules`) fa lo stesso | Non corretto. **Riproduzione**: scheda `E-cineta-weapon-infusion-L5` (aumenti graduali), Destrezza già scelta al 5°; aprire il 4°, togliere Saggezza, scegliere Destrezza: due aumenti di Destrezza nello stesso blocco 2-5, il ricalcolo li applica entrambi. Per bug-banco-2 |
| 2 | **Preesistente** | `AbilityBoostModal.tsx:249-256`: la casella 0 controlla solo che l'abilità sia un'opzione, mai la casella 1 (la 1 controlla la 0); ora `toggleBoostSource`, stessi due controlli | Non corretto. **Riproduzione**: background Acolyte (opzioni Int/Sag + una libera), prima casella Int, seconda Sag, poi prima casella Sag: resta `['wis','wis']`, la seconda Sag sparisce dalle opzioni a schermo e i due aumenti si applicano. Per bug-banco-2 |
| 3 | **Preesistente** | `CharacterChoiceModal.tsx:232-236`: `if (values[i] && !ids.includes(values[i])) ids.push(values[i])`; ora `choiceActions.ts` (`narrowChoiceOptions`) fa lo stesso (il commento del modale lo dichiara) | Non corretto. **Riproduzione**: ABP con 3°→Acrobazia, 6°→Atletica, 9°→Acrobazia; sostituire il 3° con Furto: il 9° mostra ancora Acrobazia selezionata e confermabile, ma `computeAbpSkillPotency` la ignora (niente +2) e il piano la mostra compilata. Per bug-banco-2 |
| 4 | **Preesistente** | `LevelUpBoostModal.tsx:84-104`: `currentScores` toglie 1 se il punteggio è ≥ 18 e 2 altrimenti; non distingue 16→18; la nuova finestra ha lo stesso codice (non estratto) | Non corretto. **Riproduzione**: `DC2-guerriero-mago-L5`, riaprire il 5°, l'Intelligenza (16→18) viene ricostruita a 17 e l'anteprima mostra 19 invece di 18. Per bug-banco-2 |
| 5 | **5a: residuo del 26 sulle API estratte** (non una regressione secondo la definizione: il comportamento era lo stesso, ma la funzione era privata e ora è esportata). **5b: vero, ma nasce fuori dal diff** (`originGrants.ts`) | `CharacterChoiceModal.tsx:44-47`: `originChoicesOf` era privata e restituiva `character.heritageChoices || {}` come `stored` (stesso riferimento); l'estrazione l'ha esportata | **Corretto** `stored` (copia, `choiceActions.ts`): è un buco della consegna sulle copie (26 di prima). Test: `choiceActions.test.ts` «le scelte di retaggio e background lette sono copie» (rosso con il riferimento). I predicati di `getOriginChoices` vengono da `originGrants.ts:254` (`r.predicate` dai dati del gioco): `originGrants.ts` non è toccato. **Aggiornato dopo la verifica di Codex (sezione «Verifica Codex», sotto):** `originChoicesOf` copia anche le scelte (opzioni e predicato), perché è lei la funzione esportata dall'estrazione |

### 6-30: prove, commenti

| # | Verdetto | Cosa è stato fatto | Rosso con guasto |
|---|---|---|---|
| 6 | Vero | Tolta l'asserzione che esigeva «solo 2° e 3°» (`toEqual` → `arrayContaining`, con commento che rimanda a bug-banco-2); i pulsanti spenti si confrontano con la regola come insieme, senza la lista letterale | n.a. (si toglie un'esigenza) |
| 7 | Vero | Tolto `toggleSkillPick(offer, [], 'Survival')`; commento. Di fondo: la funzione di clic non guarda le abilità del background (il pulsante sì: `SkillTrainingModal.tsx:205`, `disabled={isAlreadyTrained…}`), com'era già nel codice di prima (`toggleSkill`, `:78`: guardia solo sulle abilità di classe; ora `skillActions.ts:84`). **Preesistente, per bug-banco-2** (riproduzione: scheda con Scout, clic su Sopravvivenza dalla funzione → la aggiunge a `manualSkillTraining`; dalla finestra il pulsante è spento) | n.a. |
| 8 | Vero | Il caso Scout (la scheda dell'investigatore ha già Scout) toglie Sopravvivenza da aumenti, bonus d'Intelligenza e gradi in scheda, applica con `applySkillTraining` (ricalcolo) e legge il grado, anche passando Sopravvivenza non addestrata; controllo con un altro background (Acolyte): 0 | nessun guasto dedicato; il controllo prova che la concessione viene dal background |
| 9 | Vero | L'ABP del confronto legge i bonus di oggetto che il foglio calcola (`calculateSkills`), non solo `computeAbpSkillPotency`; le scelte degli altri livelli devono restare identiche. (Superato dalla «Verifica Codex»: l'atteso ora è letterale.) | `abpBonus` azzerato in `sheetStats.ts` → rossi i quattro ABP |
| 10 | Vero | Prova unitaria con variante accesa a 20° e a 9°, bonus d'oggetto letterali (`{acrobatics:3, athletics:2, arcana:2, nature:1, society:1}`; `{acrobatics:1, athletics:2}`) e senza variante `{}` | stesso guasto |
| 11 | Vero | Gradi attesi per regola: terzo cammino leggendario, primo e secondo maestri, l'altra esperta; al 15° la salvezza scelta è proprio leggendaria | nessun guasto dedicato (rafforzata) |
| 12 | Vero | Aggiunta `back.psychicSubconsciousMind === 'gathered-lore'` | nessun guasto dedicato (rafforzata) |
| 13 | Vero | I pulsanti delle caselle del background si confrontano per caratteristica mostrata e scelta; aggiunto il caso «l'altra opzione vincolata (Int) come aumento libero» | etichetta sbagliata nel pulsante della prima casella → rosso |
| 14 | **corretto alla causa** | Con Acolyte, `migrateCharacter` conserva `['', 'cha']` alla riapertura. Vedi «Correttivo (Codex)». | Prima della correzione Carisma passava alla casella vincolata |
| 15 | Vero | Due prove: unitaria (entrambi gli ordini e cambio della prima) e DOM (seconda casella, poi prima: `['A','B']`) | `applyExtraSkillIncrease` che riparte da `[]` → rossi |
| 16 | Vero | L'abilità da preselezionare si ricava dalla scheda come si apre davvero (3° già con Atletica) | nessun guasto dedicato |
| 17 | Vero | `increaseWindow` accetta il grado di partenza; al 7° scelta un'abilità Esperta (scheda investigatore) e il risultato è Maestro | nessun guasto dedicato |
| 18 | Vero | Il 20° parte con le tre scelte già fatte; dopo la seconda casella restano la prima e la terza e gli altri livelli | nessun guasto dedicato |
| 19 | **Vero (manca la copertura), ma di codice fuori dal diff: non aggiunta** | `LanguageSlotModal` sta in `LanguagePickerModal.tsx`, che non è nel diff (`git diff 250aed13a..HEAD --stat`); il percorso con `slotIndex` delle lingue non è toccato dall'estrazione (il piano che lo apre è in `src/components/desktop/levelSections.ts`, non toccato). Il percorso con `slotIndex` delle scelte generiche (ABP 20°) è provato (18) | n.a. |
| 20 | Vero | Dopo ogni modifica si controllano i valori delle caselle (compresi Fuoco e Freddo prima del cambio) | nessun guasto dedicato |
| 21 | Vero | `rawKey` ora accetta l'iniziale maiuscola (`PF2E.SpecificRule…`) | n.a. |
| 22 | Vero | Magical Experiment: i tre benefici hanno esattamente i nomi di `translations.ts`; retaggio: più di dieci voci, `Adamantino` presente e `Adamantine` no; Guerriero Leggendario: i quattro nomi del dizionario | nessun guasto dedicato; limite: i nomi di retaggio sono provati solo per un caso noto e per «non è una chiave» |
| 23 | Vero | Niente ripiego sull'inglese: ogni gruppo deve avere la voce in `WEAPON_GROUP_NAMES_IT`, ogni lingua il `nameIt` | n.a. |
| 24 | Vero | Mente subconscia: stringa intera «Nome (Attributo chiave: sigla)» con regex ancorata; Guerriero Leggendario: nomi esatti | testo `choice.keyAttribute` letterale nella finestra → rosso |
| 25 | Vero | Le prove delle copie ripristinano (in `finally`) le liste e gli oggetti dei dati condivisi anche se rosse | n.a. |
| 26 | Vero | Nuova prova: le opzioni ristrette (`fighterWeaponGroup`, lingue, ABP) sono copie; la lista in ingresso non cambia | `return options` → rosso |
| 27 | Vero | Si cambia l'elenco passato dopo la costruzione: `manualSkillTraining` resta | `manualSkillTraining: selected` → rosso |
| 28 | Vero | Fonti congelate e copiate prima dei clic vietati, sia nell'unitaria sia nel confronto con la finestra | funzione che muove e restituisce la fonte → rosso |
| 29 | Vero | Commento corretto: `bgBoosts[0]` va scelto tra le opzioni (lo impone la funzione), la seconda è libera e può essere l'altra opzione | n.a. |
| 30 | Vero | Tolte le tre copie di `keyAbility` (la funzione restituisce una lista nuova a ogni chiamata e `boosts` e `choices` non la usano mai insieme); un commento dice dove sta la separazione dai dati. La prova «le fonti restituite sono copie» resta e rimette a posto le liste anche se rossa | n.a. |

## Verifica Codex a elenco chiuso (`0ebbf3777..7e1538827`): 26 chiusi su 30, 4 aperti, 2 difetti nuovi

Tutto vero; sono tutte prove e una copia in più nel codice. Il confronto con la pagina non cambia (la schermata resta uguale).

| # | Verdetto | Cosa è stato fatto | Rosso con guasto |
|---|---|---|---|
| 5 | Vero (la mia esclusione non reggeva: `originChoicesOf` è una funzione esportata dall'estrazione) | `originChoicesOf` restituisce **copie** anche delle scelte: opzioni (oggetto per oggetto) e predicato (`structuredClone`); `originGrants.ts` non toccato. Prova: il predicato di `energy1` (Magical Experiment) svuotato e un'opzione aggiunta sulla copia non cambiano né la lettura successiva né la visibilità della scelta (nascosta senza Pelle Resistente, visibile con); il predicato condiviso si ripristina in `finally` (`isolate: false`) | `copy` che restituisce le scelte del loader com'erano → rosso |
| 9 | Vero | I bonus di oggetto attesi dei quattro casi ABP della finestra sono **letterali** (scritti a mano dalle regole, verificati uno a uno), non più `computeAbpSkillPotency`; le scelte fatte dalla finestra sono pure letterali. Il caso del 17° sceglie Arcano, che **non** è la prima abilità idonea (lo è Acrobazia): `{acrobatics:2, athletics:2, arcana:3, nature:1, thievery:1}`. Lo stesso caso è anche nella prova unitaria (`['arcana','thievery']` al 17°) | nessun guasto dedicato sulla tabella (i letterali si guastano da sé se cambia un valore) |
| 14 | **corretto alla causa** | `migrateCharacter` conserva le caselle del background. Dopo la riapertura `applySame` confronta con `toEqual` ogni campo cambiato, inclusa tutta la lista `abilityBoosts.background`. | Con la vecchia migrazione il confronto falliva su `['cha']` al posto di `['', 'cha']` |
| 24 | Vero | Le sigle delle quattro menti subconsce sono scritte a mano (`CAR`, `INT`, `INT`, `CAR`) e il testo intero si confronta con `toBe` (nessuna regex con `[^.\s]+`); l'elenco delle menti deve avere esattamente quelle quattro | `m.keyAbility.toUpperCase()` (sigla inglese `CHA`) nella finestra → rosso |
| N1 | Vero | Nel test dei blocchi graduali, oltre a `arrayContaining`, ogni caratteristica della regola deve appartenere agli altri livelli del blocco (2°, 3°, 5°). Compatibile con il difetto 1 (che conta solo i livelli prima) | nessun guasto dedicato |
| N2 | Vero | Ripristinati i due conteggi indipendenti dalle scelte restituite: una salvezza Maestra e una Leggendaria (con `[fortitude, fortitude, fortitude]` non tornerebbero) | nessun guasto dedicato |

Guasti: 5 e 24 messi apposta (`copy` che non copia; sigla `CHA` nella finestra): 2 test rossi, poi tolti con Edit; `git diff` sui due file di codice pulito.

## Correttivo (Codex)

PR #799, ramo `claude/cert-l2`, base del correttivo `bc2db391a`. Modifiche nel worktree, commit al coordinatore.

| Rilievo | Esito | Prova |
|---|---|---|
| 14 | **corretto alla causa** | In `src/types/character.test.ts` la migrazione conserva `['', 'cha']` e `['wis', '']`, scarta le voci invalide e riduce `['xyz', 'cha']` a `['cha']`. Stirpe, aumenti liberi, aumenti di livello e Amnesiac restano liste compatte. |
| N3 | **chiuso** | In `src/pages/CharacterSheetPage.statActions.dom.test.tsx` il confronto esatto comprende anche le caselle vuote. Il caso Acolyte sceglie solo Carisma, applica, smonta la pagina, azzera la cache e riapre da `localStorage`. Verifica `['', 'cha']`, Carisma 12, 8/9 aumenti al 1° livello e 1/2 nel background. |
| N4 | **chiuso** | In `src/types/character.test.ts`, Magical Experiment con `['', 'con']` dava Costituzione 14 su `39aa61b0c`. Ora `migrateCharacter` restituisce `['con']` e `recalculateCharacter` dà 12. La migrazione conserva i segnaposto solo nelle caselle a scelta di una lista compatibile. Le prove coprono Acolyte con `['', 'cha']` invariato, liste troppo lunghe, una sola scelta (Feral Child) e un aumento fisso più uno libero (Energy Scarred), anche con il fisso duplicato. |

### N5 · PR #799, base `2fcc11481`

**Chiuso nel worktree** sul ramo `claude/cert-l2`. Nessun commit o push.

In `src/types/character.ts` la migrazione conserva le posizioni scritte dalla finestra, compreso il secondo `''` dopo una scelta singola. Con Energy Scarred, `['', 'cha']` resta identico e il ricalcolo completa Costituzione una sola volta. Per le liste anomale la migrazione recupera l'opzione ammessa, dà precedenza al libero già in posizione 1 e scarta doppioni ed eccedenze. Se resta solo `['cha']` e la prima casella impone Costituzione, recupera `['con', 'cha']`. Gli aumenti tutti liberi restano una lista compatta. Per background sconosciuto o dati non ancora caricati, conserva i segnaposto senza dedurre i vincoli. Tipo pubblico invariato.

In `src/types/character.test.ts` una prova per ciascuno dei **547 background** usa `getBoostSources`, `toggleBoostSource` e `boostsFromSources`. Confronta la lista prima e dopo `migrateCharacter` e tutti e sei i punteggi di `recalculateAbilityScores` con i valori attesi dalle scelte (base 10, 12 per ogni caratteristica aumentata). I casi di importazione mirati passano per `recalculateCharacter`. Le liste valide restano identiche. Il doppione che può produrre il clic in ordine inverso (rilievo 2 preesistente) è verificato fra le anomalie, perché lasciarlo identico darebbe 14. La finestra prima dell'importazione resta fuori area.

| Forma degli aumenti | Background |
|---|---:|
| Due liberi | 7 |
| Tre liberi | 2 |
| Un obbligato e un libero | 8 |
| Una scelta fra due e un libero | 525 |
| Un solo obbligato | 1 |
| Una scelta fra due | 1 |
| Una scelta fra tre | 2 |
| Due scelte fra gli stessi tre (The Hunted) | 1 |

Per The Hunted il loader appiattisce due gruppi uguali e la finestra offre una sola scelta. La migrazione conserva anche due attributi distinti già importati fra Des, Cos e Sag, come prescrive la descrizione di *Feybound*. Modificare la finestra o il loader esula dal brief. Due attese precedenti sono cambiate per i requisiti del brief. Feral Child conserva `['dex', '']` come lo scrive la finestra. Per Acolyte l'importazione troppo lunga `['', 'cha', 'wis']` recupera `['wis', 'cha']`, con Saggezza nella posizione vincolata e i due punteggi a 12.

Fonti verificate nei manuali e nei JSON di gioco. *Player Core*, p. 19, richiede attributi distinti per aumenti simultanei. *Secrets of Magic*, p. 30, Magical Experiment («You gain one ability boost. It must be to Constitution.») e p. 219, Energy Scarred («Choose two attribute boosts. One must be Constitution and one is a free attribute boost.»). Citazioni dai JSON. Advisor indisponibile, nessuna consultazione.

Altri lettori controllati: `getBoostSources` e `AbilityBoostModal` distinguono gli indici 0 e 1 e la finestra conta le sole scelte compilate. `recalculateAbilityScores` ignora la casella vuota e applica l'eventuale aumento obbligato. `getLevelOneBoostProgress`, usato da `levelSections` su desktop e mobile, conta i valori presenti. `buildAncestryBoostSource` e `getAncestryFreePicks` ricostruiscono le scelte di stirpe senza posizioni vuote.

Limite del contatore, verificato nel codice. Per Energy Scarred con `['', 'cha']`, `getLevelOneBoostProgress` conta una sola voce salvata per il background finché la finestra non conferma il fisso proposto. I punteggi includono già entrambi gli aumenti. Il contatore è fuori dai file assegnati.

## Comandi eseguiti

- N5 · `npm run check:delegato -- --base 2fcc11481 --allow "src/types/character.ts,src/types/character.test.ts,docs/report/cert-l2.md" --shared` verde. TypeScript, ESLint, fixture QA e test del file modificato superati. I due avvisi di area riguardano solo `docs/report/qa-n264-U.md` e `docs/report/qa-n265-U.md`, già presenti e lasciati intatti.
- N5 · `npx vitest --run` con `--poolOptions.forks.maxForks=2 --silent` sui quattro file del brief e altri 24 collegati (ricalcolo, selezioni, origini, esportazione e fixture). 28 file verdi in 111,47 s, 4852 prove superate di cui 580 in `character.test.ts`, 32 saltate dagli `it.skipIf` delle fixture QA. Altre 2 verdi in `src/gameDataModuleScan.test.ts` con `--config vitest.isolated.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Totale 4854/4854 eseguite. Candidato hook: segnalare la mancanza di `minForks=1` nella configurazione isolata, che al primo avvio ha fermato Vitest prima dei test per conflitto fra minimo e massimo.
- N5 · `npx tsc -b --noEmit`, `npx eslint src/types/character.ts src/types/character.test.ts` e `git diff --check` senza errori. Per il correttivo sulla PR già aperta non ho rilanciato `test:guardie`, suite completa, build, audit o QA browser.

- Correttivo (Codex) — `npm run check:delegato -- --shared --no-tsc --allow "src/types/character.ts,src/types/character.test.ts,src/pages/CharacterSheetPage.statActions.dom.test.tsx,docs/report/cert-l2.md"` verde. Sul codice finale ha rieseguito ESLint, fixture QA e i due file di test modificati, compresa la lettura diretta dei pulsanti di Acolyte (nessuna selezione nella prima casella, `CHA` nella seconda). TypeScript eseguito a parte. I due avvisi di area riguardano i report preesistenti `qa-n264-U.md` e `qa-n265-U.md`, lasciati intatti.

- Correttivo (Codex) — `npx vitest --run` con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Prima del fix, 2 prove selezionate e 2 fallimenti. Dopo il fix, 19 file verdi con 3744 prove superate e 32 saltate dagli `it.skipIf` esistenti di `qaFixtures.test.ts`. Inclusi i test di migrazione con aumenti, pagina, azioni, conteggi, selezioni e cicli di import. Con `--config vitest.isolated.config.ts src/gameDataModuleScan.test.ts` altre 2 prove superate. Totale di 3746 prove superate su 3746 eseguite.
- Correttivo (Codex) — `npx tsc -b --noEmit`, `npx eslint` sui tre file TypeScript e `git diff --check` senza errori. Nessuna consultazione Advisor, strumento indisponibile. Per questo correttivo della PR già aperta non ho rilanciato `test:guardie`, suite completa, build, audit o QA nel browser.
- Verifica Codex (sezione sopra): i quattro file di test (boostActions, skillActions, choiceActions e il confronto con le finestre) 78 verdi.
- Prima di toccare: 15 file di test collegati, 160 verdi.
- Confronto su pagina intatta e poi collegata: 31 verdi.
- Dopo il collegamento: 16 file (i 15 più il confronto), 191 verdi; i tre file di test delle funzioni, 21 verdi.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi (quanti ce n'erano).
- `npm run test:guardie` su `149e36c63`: verde (principale 95 file e 5872 test in 295 s, audit 14 file in 183 s, isolati 3 file in 66 s). Le funzioni `apply*` nuove non fanno scattare l'audit dei talenti concessi. Rilanciato sul codice del correttivo (punta `4d5a7ce4f`, prima di questa riga di report): verde (principale 95 file e 5872 test in 396 s, audit 14 file in 147 s, isolati 3 file in 70 s). Dal primo giro la punta ha cambiato codice in tre utils e due finestre (correttivo).
- `npm run check:delegato -- --base lavoro/migliorie-6` (senza `--audit`): **verde** anche sulla punta del correttivo `4d5a7ce4f` (16 file cambiati; `tsc -b` 0 errori, eslint 0 problemi su 13 file, fixture QA e 9 file di test cambiati verdi; «area» saltata, manca `--allow`).
- Correttivo: i quattro file di test (tre delle funzioni e il confronto con le finestre) 74 verdi; 18 file collegati (finestre, piano, pagina, importCycles, audit dei talenti concessi) 372 verdi.
- Secondo correttivo (30 rilievi): i tre file delle funzioni, il confronto con le finestre e 18 file collegati (finestre, piano, pagina, importCycles, audit dei talenti concessi): 22 file e 457 test verdi. `test:guardie` **non rilanciato** dopo il secondo correttivo (cambi di codice: due commenti, una copia in meno di `keyAbility`, `stored` copiato in `originChoicesOf`): lo fa la CI della PR; l'ultimo giro verde è sulla punta `4d5a7ce4f` (sotto).
- Advisor: quattro consultazioni (prima del codice, prima della consegna, prima della consegna del primo correttivo, prima della consegna del secondo; l'ultima ha chiesto di riscrivere i verdetti 5 e 19, dichiarare le riproduzioni come lette e non eseguite, ripristinare le fonti nella prova delle copie e togliere due copie superflue). La seconda ha chiesto i due guasti al 1°, il giro del caso esteso, il tipo unico e la prova delle etichette.

## Checklist

Per N5 le voci 1, 9, 11, 14, 15 e 16 sono coperte dai due confronti storici, dai manuali, dai test sulle otto forme e dalle prove di idempotenza e di non raddoppio. Per la voce 12 Advisor non era disponibile. Il resto della checklist riguarda l'estrazione iniziale.

1. Test rosso prima del fix: **sì per il correttivo** (25 e 26: 7 test rossi prima delle correzioni); **n.a.** per l'estrazione, i cui test di equivalenza nascono verdi (visti rossi con guasti di prova, sotto).
2. Stringhe EN e IT: **n.a.** Nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: **n.a.** Nessun testo a schermo cambiato.
4. Slug e `_id`: **n.a.** Nessun confronto di identificativi nuovo.
5. Livello: **n.a.** La regola dei blocchi graduali e il tetto dei gradi sono spostati come erano.
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati salvati nell'inventario: **n.a.**
8. Desktop e mobile: **sì** per il codice (stesse finestre e stessi comandi); **non** visto nel browser.
9. Doppia applicazione: **n.a.**
10. Il report dice quello che fa il codice: **sì**, conteggi presi dai giri.
11. Regola dal manuale: **n.a.** Nessuna regola.
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**, i file di test che montano le cinque finestre e la pagina.
15. Tutte le strade dello stesso dato: **n.a.** Nessun valore cambiato.
16. Collisioni e doppioni: **n.a.**

## Test visti rossi prima del fix

N4 e N5, `src/types/character.test.ts`. Verifiche separate con Vitest, cambiando solo il blocco di migrazione per riprovare la versione storica, senza cambiare branch.

| Test | `39aa61b0c` | `2fcc11481` | Correttivo N5 |
|---|---|---|---|
| `applies the fixed Constitution boost of Magical Experiment only once after import` | Rosso, Cos 14 | Verde, Cos 12 | Verde, Cos 12 |
| `keeps the forced Constitution and free Charisma of Energy Scarred after import` | Verde, Cos 12 e Car 12 | Rosso, Cos 10 e Car 12 | Verde, Cos 12 e Car 12 |

Correttivo (Codex), entrambi rossi sulla migrazione di `bc2db391a` prima della modifica. In entrambi i casi mancava `''` davanti a `'cha'`.

- `src/types/character.test.ts` › `keeps empty background slots in place and discards invalid boosts`
- `src/pages/CharacterSheetPage.statActions.dom.test.tsx` › `Acolyte: alla riapertura il solo Carisma resta nella casella libera`

Estrazione iniziale, prove viste rosse guastando apposta il codice, poi ripristinato:

- `CharacterSheetPage.statActions.dom.test.tsx`: i due casi «tolta l'Intelligenza, va via l'abilità che pagava», «aumento di abilità di un livello, e quello aggiunto a mano», `monkPath` 11 e 15, `abpSkill` 9, 13, 17 e «seconda del 20°»
- `boostActions.test.ts`: i due casi sull'abilità tolta ai livelli successivi

Secondo correttivo (guasti su 8 punti insieme, 23 test rossi in 4 file, poi tolti; `git status` pulito dopo): `originChoicesOf` senza copia, `narrowChoiceOptions` che restituisce la lista in ingresso, `manualSkillTraining: selected`, un clic vietato che muove e restituisce la fonte, `abpBonus` azzerato in `sheetStats.ts`, `applyExtraSkillIncrease` che riparte da `[]`, l'etichetta della prima casella del background sbagliata, il testo `choice.keyAttribute` letterale nella mente subconscia. Non guastati: rilievi 8, 11, 12, 16, 17, 18, 20, 22 (prove rafforzate senza un guasto dedicato, dichiarato nella tabella).

Correttivo, secondo giro (guasti su 5 punti insieme, 15 test rossi, poi tolti): `getSavedSkillIncrease` sempre `null`, `hasFreeBoost` falso, `disabled` tolto dai pulsanti della fonte, `applyCharacterChoice` senza ricalcolo, lingua forzata a inglese nella finestra delle scelte.

Correttivo, primo giro (guasti su 7 punti insieme, 12 test rossi, poi tolti): `applySkillIncrease` senza ricalcolo, `applyExtraSkillIncrease` sulla casella sbagliata, `backgroundSkills` vuoto, `fighterWeaponLegendGroup` non salvato, l'aumento di classe dello Psichico non seguito, il filtro sulle scelte visibili tolto, `locked` vuoto. Per 25 e 26 i test nuovi erano rossi prima delle correzioni (7 rossi su 34).

## Cosa NON è verificato

- Nessuna prova nel browser (la fa il QA).
- Suite completa, build e audit completi: li fa la CI.

## Da ricontrollare nel browser

Da importare in `#/characters`. A 1440 e 375, in IT ed EN; il risultato deve essere quello di prima del lotto.

1. `Q19b-investigatore-L9`, «Aumenti di caratteristica»: cambia un aumento libero e applica. Atteso: i punteggi in finestra sono quelli che compaiono sulla scheda.
2. `DC2-guerriero-mago-L5`, stessa finestra: come aumento di classe si scelgono solo Forza o Destrezza.
3. `Q19b`, aumento del 7° (graduale): togli Intelligenza, scegline un altro. Atteso: l'abilità presa con quel +1 (Artigianato) va via.
4. `Q19b`, «Addestramento»: togli una scelta, mettine un'altra, applica e riapri. Atteso: la scelta nuova è selezionata; quelle di classe e background sono spente.
5. `Q19b`, aumento di abilità del 3°: l'elenco non offre abilità già al tetto del livello; applica e riapri, la scelta è preselezionata.
6. `Q21d-psichico-L14`: cambia la mente subconscia dal piano. Atteso: l'aumento di classe segue la caratteristica della mente.
7. `Q19b`, lingue (scelta di tutte le caselle): una lingua presa in una casella non compare nelle altre.
8. `I4e-sangue-di-drago-forma-L18`, scelte del retaggio: cambia una scelta, conferma e riapri.

## Per chi usa le funzioni (L6)

- Sulle scelte di retaggio e background la finestra ordina le opzioni con `originOptionList`, `getChoiceSlots` no: stesso insieme, ordine diverso.
- Gli `apply*` non controllano la legalità: prima si chiede l'offerta (`getBoostSources`, `getLevelUpBoostRules`, `getSkillTrainingOffer` + `isSkillAlreadyTrained`, `getIncreasableSkills`, `getChoiceSlots` + `narrowChoiceOptions`).
- `toggleSkillPick` non blocca un'abilità già addestrata (difetto 2): controllare `isSkillAlreadyTrained`. Le funzioni di clic degli aumenti (`toggleBoostSource`, `toggleLevelUpBoost` con `usedInBlock`) invece rispettano i vincoli dei pulsanti, e tutte le funzioni di offerta restituiscono copie.
- Le caselle ABP di `getChoiceSlots` non hanno valori propri: li dà `narrowChoiceOptions`. Le scelte non controllano la classe della scheda.
- Restano fuori, perché già pure e in file non miei: Intelligenza (`applyIntBonusSkills`) e una sola lingua (`applyLanguageSlot` + `recalculateCharacter`, in `LanguagePickerModal.tsx`).

## Decisioni

- Nomi `apply*` per le funzioni di applicazione, come nel progetto; la guardia dei talenti concessi è stata rilanciata con le altre.
- `CharacterChoiceKind` vive in `choiceActions.ts`, la finestra lo riesporta: chi lo importa dalla finestra (`DesktopCharacterLayout`, fuori riga) non cambia.
