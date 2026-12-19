# Seconda classe (Dual Class), PR 7: un solo helper per i privilegi, gradi dei TS, Lore delle apparizioni, CD della seconda classe

## Esito
Branch `claude/seconda-classe-privilegi-unici` da `origin/lavoro/migliorie-6` (857962b56). Regola: Gamemastery Guide p. 192, «add everything from each class [...] class features». Un solo meccanismo: il sistema di una classe gira sul personaggio come lo vede quella classe (il personaggio per la prima, la vista della seconda per la seconda), con l'helper `classFeatureOf.ts`. Fatto:
- miglioramenti di grado dei tiri salvezza (Evasione, Tenacia del Ladro, Coraggio...) di tutte e due le classi;
- Lore delle apparizioni dell'Animista come seconda classe: era già presente, ora passa dall'helper unico;
- CD di classe della seconda classe nei sistemi che la leggono: nella finestra della seconda classe e dal personaggio intero (Debilitazioni del Ladro sul Colpo, Soffio del Draghetto, Colpo Stordente del Guerriero e gli altri lettori).

## File e comportamento
- `src/utils/classFeatureOf.ts` (nuovo): `activeSecondClassView` (vista della seconda classe attiva, mai di una proiezione), `classViews` (personaggio, poi vista), `classViewOf(character, className)`, `viewForClass` (la vista della classe o il personaggio, per i lettori dei numeri di una classe, come la CD), `hasClassFeatureOf`. Sostituisce `hasClassOrActiveSecondClass` e la vista privata di `secondClassSkills.ts` (i due chiamanti di `recalcAbilitiesSkills.ts`, divinità del Chierico e del Campione, ora usano `hasClassFeatureOf`). Guardia: dentro una proiezione la «seconda» classe è la prima, quindi una proiezione risponde solo per la sua classe (niente vista della vista, niente miglioramenti contati due volte).
- `src/utils/secondaryClassView.ts`: le due viste (`secondaryClassView` degli incantatori e `secondaryClassModalView`) portano la CD della seconda classe: `classKeyAbility` e `classDCProficiency` dalla voce `dedicated` di `classDCs` con il nome della classe; senza la voce giusta (seconda classe appena cambiata, la voce vecchia resta fino al ricalcolo) restano vuoti e la CD si ricava dalla progressione. `fromProjection` (tutte e due le strade di ritorno) rimette quelli del personaggio. Prima nella finestra della seconda classe la CD usava caratteristica e grado della prima (Guerriero + Ladro: Forza e grado del Guerriero nella RogueModal).
- `src/utils/saveDegreeUpgrades.ts`: `getSaveDegreeAdjustments` calcola ogni classe sul suo risultato (`classSaveAdjustments` sulla sua vista, così la guardia di Rogue Resilience e Divine Health vedono solo la loro classe) e unisce: un miglioramento di una delle due classi vale, fonti e condizionali senza doppioni. Il mutageno Juggernaut resta una volta sola, sul personaggio.
- `src/utils/animistApparitionCasting.ts`: `getApparitionLoreProficiencies` usa `hasClassFeatureOf(character, 'Animist')` invece del suo cancello (che non escludeva la seconda classe uguale alla prima).
- Lettori della CD di classe, sulla vista della loro classe con `viewForClass`: `getRogueClassDC` (`rogueDebilitations.ts`), `getRangerClassDC`, la CD delle esplosioni del Barbaro, `getInvigoratingCounteract` e `calculatePoisonDC` (Alchimista), gli epiteti dell'Esemplare, Dazing Blow del Guerriero (`fighterStrikeModifiers.ts`), il mortaio dell'Inventore, `getRuneDC` (Fabbro delle Rune). Con la classe come prima classe, o senza quella classe (talento preso con un archetipo), il risultato è quello di prima.
- Punti d'ingresso dal personaggio intero con un cancello di classe: `weaponOptionalModifiers.ts` passa la vista del Ladro a `getDebilitatingStrikeModifiers` (il cancello `isRogue` sulla vista legge classe e racket del Ladro); `getItemRowStats` (`spellPanelStats.ts`) usa la vista del Cineticista per elementi, attacco d'impulso e CD; `getDragonetBreathDC` prende la più alta tra le CD di classe e degli incantesimi di tutte e due le classi («your class DC or spell DC, whichever is higher»).
- `src/utils/situationalEffects.ts`: le regole condizionali di grado dei privilegi di classe (Bravery, Mental Wards, Guardian Mastery: le spunte del pannello che arrivano all'esito del tiro salvezza) si leggono per tutte e due le classi, ciascuna sulla sua vista; un privilegio presente in tutte e due conta una volta. Prima la seconda classe aveva la condizione nel tooltip ma nessuna spunta (Mago + Guerriero 3: «Bravery contro la paura» non attivabile).
- Test: `classFeatureOf.test.ts` (6), `classFeatureOfDC.test.ts` (4: Debilitazione Critica, Dazing Blow, Ranger, Soffio), casi nuovi in `saveDegreeUpgrades.test.ts` (4, passano da `buildSaveRollDegree`/`saveRollOutcome`), `saveRollDegree.test.ts` (1: la spunta Bravery della seconda classe armata porta il successo a critico) e `animistAudit.test.ts` (1, dalla scheda ricalcolata).

### Correzione dopo la revisione (media)
`weaponOptionalModifiers.ts` passa la vista del Ladro (`viewForClass(character, 'Rogue')`) anche ad Attacco Furtivo, alla specializzazione critica e ai modificatori manuali del Ladro, oltre che alle Debilitazioni. Prima Guerriero + Ladro al 12 mostrava «Colpo Debilitante» con la CD del Ladro, ma non Attacco Furtivo. Test nuovo in `classFeatureOfDC.test.ts`: Attacco Furtivo 3d6 sullo stocco; rosso col personaggio intero, verde con la vista. Il JSDoc di `viewForClass` ora spiega che dentro la proiezione di un'altra classe ricade su quella proiezione. Controlli: `classFeatureOfDC`, `weaponOptionalModifiers` e `rogueSneakAttack` verdi (24); `eslint` sui 3 file pulito.

### Controlli nel turno del PC (base `lavoro/migliorie-6` 68f7468bc unita)
- test:guardie: esito rosso solo nella corsa audit (526 s in tutto).
  - Principale: 83 file verdi (4746 test).
  - Isolata: 3 file verdi.
  - Audit: `featSlugUnknown` scambiava per slug di talento il nome di classe passato a `hasClassFeatureOf` (Animist, Champion, Cleric). L'ho corretto in `featSlugUnknownLib.ts`, con un test nello scanner (fcdd9c0ae). La corsa audit ripetuta è verde: 12 file, 160 test.
- `check:delegato --base origin/lavoro/migliorie-6`: verde.
  - `tsc -b`: 0 errori.
  - eslint: 0 problemi.
  - fixture QA verdi; 16 file di test cambiati verdi.
  - Unico rosso: mancava la sezione «Checklist» di questo report, ora aggiunta.

## Checklist
1. Test rosso prima del fix: sì. Ogni test nuovo è stato visto rosso (sezione «Test visti rossi prima del fix»). Fa eccezione il test della Lore delle apparizioni, dichiarato come unificazione.
2. Stringhe in entrambe le lingue: n.a. Nessun testo nuovo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a. Nessuna riga nuova a schermo.
4. Slug e `_id`: n.a. I rilevatori nuovi sono di classe e passano dal nome della classe (`getClassNameById`), non da id di talento. Critical Debilitation nei test è passato col `_id`.
5. Livello: sì. Le CD sono calcolate al livello del personaggio. Bravery ha la sua soglia nel test di `saveRollDegree`.
6. Righe inerti nel pannello situazionale: sì. La spunta Bravery della seconda classe porta davvero il successo a critico, e non c'è una seconda riga: un privilegio presente in tutte e due le classi conta una volta.
7. Dati calcolati non salvati: sì. La vista non si salva mai: `fromProjection` rimette classi, specializzazioni e CD del personaggio (test della scrittura di ritorno).
8. Desktop e mobile: n.a. Nessun componente toccato. Le spunte arrivano dallo stesso lettore nelle due schede.
9. Doppia applicazione: sì. I miglioramenti dei TS sono uniti senza doppioni. Il mutageno Juggernaut resta una volta sola. Mai la vista della vista.
10. Il report dice quello che fa il codice: sì. File e test elencati dal diff.
11. Regola dal manuale: sì. Gamemastery Guide p. 192, «add everything from each class [...] class features». Soffio del Draghetto: «your class DC or spell DC, whichever is higher».
12. Advisor: sì. Consultato prima di scrivere e prima di chiudere la PR.
13. Estensione ad altri oggetti: sì. I lettori della CD di classe sono elencati uno per uno in «File e comportamento». Quelli senza un test della Classe Doppia sono in «Cosa NON è verificato».
14. Test di tutta l'area: sì. Area a gruppi di 4 (20 file) e test:guardie.
15. Tutte le strade dello stesso dato: sì. CD della seconda classe seguita in:
    - finestra della seconda classe;
    - Colpo (Debilitazioni, Attacco Furtivo, Dazing Blow);
    - Soffio del Draghetto;
    - scrittura di ritorno.
16. Collisioni e doppioni: sì. Privilegi uguali nelle due classi deduplicati per slug. Le chiavi delle spunte sono le stesse della prima classe.

## Comandi eseguiti (con risultato)
- `vitest` mirati (`maxForks=2`): `classFeatureOf`, `classFeatureOfDC`, `saveDegreeUpgrades`, `saveRollDegree`, `animistAudit`, `importCycles`, `projectionMark`, `secondClassStats`, `secondClassSkills`: verdi.
- area, a gruppi di 4 file (il coordinatore ha chiesto di non lanciare un giro largo mentre giravano le guardie di un'altra sessione; un primo giro largo è stato fermato e i suoi processi chiusi): `rogueSneakAttack`, `dragonetBreath`, `spellPanelStats`, `projectionMark`, `barbarianRageBlasts`, `exemplarEpithets`, `fighterStrikeModifiers`, `inventorLightMortar`, `rangerFeatEffects`, `runesmithRunes`, `weaponOptionalModifiers`, `clericDivineFont`, `focusCalculator`, `secondClassSkills`, `secondClassStats`, `classFeatureOf`, `classFeatureOfDC`, `saveDegreeUpgrades`, `saveRollDegree`, `animistAudit`: 20 file, 270 verdi. Non ci sono test propri di `alchemistElixirs` / `alchemistPoisons`.
- dopo la revisione dell'advisor: `saveRollDegree` (21 verdi), `classFeatureOfDC` + `importCycles` (9 verdi), `qaFixtures` da solo (2502 verdi, 30 saltati).
- `eslint` sui 22 file toccati, poi su `situationalEffects.ts`, `saveRollDegree.test.ts`, `classFeatureOfDC.test.ts`, `fighterStrikeModifiers.ts`: pulito.
- `tsc -p tsconfig.json --noEmit`: 0 errori, ma prima di `classFeatureOfDC.test.ts`, `situationalEffects.ts` e dei test nuovi: da ripetere nel turno del PC.
- giro largo dell'area, `test:guardie`, `check:delegato`: nel turno del PC.

## Cosa NON è verificato
- Senza un test con la Classe Doppia: `getItemRowStats` (vista del Cineticista), le CD di Barbaro (esplosioni dell'Ira), Alchimista (elisir e veleni), Esemplare (epiteti), Inventore (mortaio), Fabbro delle Rune (rune). Sono lo stesso `viewForClass` dei lettori provati; i loro test esistenti (prima classe) sono verdi. Per Barbaro, Alchimista, Esemplare, Inventore e Fabbro delle Rune il lettore si raggiunge solo dalla finestra della classe (che riceve già la vista) o da un cancello sulla prima classe.
- Nessuna prova nel browser.
- `test:guardie`, `check:delegato`, suite completa, audit, build: non lanciati (aspettano il turno del PC).

## Test visti rossi prima del fix
- senza la CD nella vista: 3 test di `classFeatureOf.test.ts` (vista della vista, CD del Ladro, voce di un'altra classe); senza il ripristino in `fromProjection`: il test della scrittura di ritorno;
- `getSaveDegreeAdjustments` sulla sola prima classe: 3 test nuovi rossi;
- senza la vista del Ladro in `weaponOptionalModifiers`, senza `viewForClass` in `getRangerClassDC` e col Soffio sulla sola prima classe: i 3 test di `classFeatureOfDC.test.ts` rossi;
- Lore delle apparizioni: il test nuovo era già verde prima della modifica (il ramo della seconda classe c'era): unificazione, nessun cambio di comportamento.

## Da ricontrollare nel browser
1. **Guerriero + Ladro (racket del ladro) livello 12, Classe Doppia accesa, talento Critical Debilitation e debilitazione «critica» scelta nella finestra del Ladro.** Carta della spada lunga: la spunta «Debilitating Strike» con «(CD X)», dove X = 10 + Destrezza + 12 + grado della CD del Ladro (lo stesso valore della riga «Ladro» tra le CD di classe della scheda). Spenta la variante, la spunta sparisce.
2. **Stesso personaggio, finestra del Ladro (bottone della seconda classe), linguetta delle debilitazioni.** La CD di Master Strike / Critical Debilitation è quella della riga «Ladro» della scheda, non quella del Guerriero.
3. **Mago + Ladro livello 9, tiro salvezza su Riflessi contro una CD uguale al totale.** Esito: successo critico, «Evasive Reflexes». Su Tempra: «Rogue Resilience». Spenta la variante: successo.
3b. **Mago + Guerriero livello 3, tiro salvezza su Volontà.** Nel pannello del tiro c'è la spunta «Bravery»; armata, con la CD uguale al totale l'esito è successo critico. Spenta la variante la spunta non c'è.
4. **Guerriero + Animista livello 8 con un'apparizione legata.** Le Lore dell'apparizione sono esperte nelle abilità.

## Decisioni e limiti (per il coordinatore)
- **Punti d'ingresso non coperti** (i privilegi della seconda classe letti dal personaggio intero con un cancello sulla sola prima classe). Verificati uno per uno: Attacco Furtivo (`hasSneakAttack` → `isRogue`, solo la prima classe), velocità del Monaco (`getClassSpeedBonus`, `classId`), Velocità Vivace dello Spadaccino in `situationalEffects.ts` (`classId`), e più in generale le regole dei privilegi di classe che non sono condizionali di grado (`getReachedClassFeatures` in `activeRules.ts` legge solo la prima classe). Gli altri sono **candidati da grep** (file con un confronto su `classId`), da verificare voce per voce nel lotto:
  - Ladro: Attacco Furtivo (`getSneakAttackStrikeModifiers`), specializzazione critica (`getRogueCriticalSpecializationModifiers`), `getRogueManualStrikeModifiers` (`weaponOptionalModifiers.ts`);
  - Barbaro: Ira e danni dell'Ira (`barbarianRage.ts`, `barbarianFeatEffects.ts`), le carte delle esplosioni sulla scheda;
  - Spadaccino: Panache e finalizzatori (`swashbucklerStrike.ts`, `swashbucklerStylishTricks.ts`, `swashbucklerSimpleFeats.ts`);
  - Pistolero (`gunslingerPrecision.ts`, `gunslingerWay.ts`), Monaco (`monkStrikeAlterations.ts`, `fistStrike.ts`), Esemplare (`exemplarStrikes.ts`), Guerriero (`fighterCombatFlexibility.ts`), Guardiano (`guardianTaunt.ts`), Comandante (`commanderTactics.ts`);
  - Cineticista: pannello degli impulsi (`impulsePanelState.ts`); Taumaturgo (`thaumaturgeImplement.ts`); Evocatore (`summonerEidolon.ts`); Oracolo (`oracleCurse.ts`); Inventore (`inventorSimpleFeats.ts`); Alchimista (`alchemistResearchField.ts`, `bombOwnDamage.ts`); Strega (`witchClass.ts`);
  - statistiche: velocità di classe (`classSpeedBonus.ts`, `recalcMovementSenses.ts`), aure accese di partenza (`auraDefaultOn.ts`), effetti situazionali per classe (`situationalEffects.ts`, `strikeOutcomeTicks.ts`), scheda delle armi (`WeaponsPanel.tsx`, `SheetTabContent.tsx`);
  - dalla PR 5: rilevatori che contano solo gli slot `class` (`championSimpleFeats.ts`, `investigatorSimpleFeats.ts`, `thaumaturgeSimpleFeats.ts`, `wizardSimpleFeats.ts`), archetipo di classe della seconda classe (`classArchetypeDedication.ts`), filtro degli impulsi del Cineticista come seconda classe (`FeatBrowser.tsx`), `computeClassGrantedPrerequisite`.
  Il rimedio è lo stesso per tutti: al punto d'ingresso, la vista della classe (`classViewOf` / `viewForClass`); i cancelli `isX` restano come sono.
- **Fonti dei miglioramenti con due classi**: Guerriero + Ladro al 9 mostra «Battle Hardened, Rogue Resilience» sulla Tempra (ogni classe sul suo risultato): stesso effetto, due fonti.
- **Soffio del Draghetto**: conta anche la CD degli incantesimi della seconda classe se incantatrice (la sua vista ha il suo blocco).

## Lezioni / candidati
Nessuna lezione nuova.

## Advisor
1. Prima di scrivere. Cambiato:
   - un solo helper: `hasClassOrActiveSecondClass` e la vista privata di `secondClassSkills.ts` sono passati nel file nuovo;
   - guardia della proiezione in `classViews` con un test dedicato;
   - la CD nella vista cerca la voce col nome della classe, e la ripristina in tutte e due le strade di ritorno;
   - lettori dal personaggio intero: la vista al punto d'ingresso (Debilitazioni, righe degli oggetti del Cineticista, Soffio), test dai consumatori;
   - TS: ogni classe sul suo risultato, `getDivineHealthSaveUpgrade` sulla vista, prova da `saveRollDegree` anche con la variante spenta;
   - Lore delle apparizioni: prima il test, che era verde: «già presente, solo unificato»;
   - punti non coperti: elenco concreto nel messaggio al coordinatore.
2. Prima della PR. Cambiato:
   - Bravery della seconda classe: il getter lo annunciava, ma la spunta del pannello nasce dalle regole dei privilegi della sola prima classe; corretto al punto d'ingresso (`situationalEffects.ts`) con un test dal tiro salvezza armato;
   - `qaFixtures` e `importCycles` rilanciati da soli dopo le modifiche: verdi;
   - test di Dazing Blow dal Colpo (con le due CD che differiscono, provato rosso);
   - report: `tsc` dichiarato da ripetere, «cosa NON è verificato», elenco dei non coperti diviso tra verificati e candidati da grep.
