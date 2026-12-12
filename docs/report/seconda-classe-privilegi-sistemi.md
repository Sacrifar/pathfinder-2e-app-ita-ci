# Seconda classe (Dual Class), PR 8: privilegi e sistemi delle classi su tutte e due le classi

## Esito
Branch `claude/seconda-classe-privilegi-sistemi`, base `claude/seconda-classe-privilegi-unici` (PR 7). Regola: Gamemastery Guide p. 192, «add everything from each class [...] class features»; per i gradi vale il più alto. Il metodo è lo stesso della PR 7 (`classFeatureOf.ts`):
- gli effetti al tavolo (Colpo, pannello situazionale, tasti) passano da `hasClassFeatureOf` / `viewForClass` al punto d'ingresso;
- la contabilità per classe (concessioni, numero di abilità, gradi, caratteristica chiave), che gira già una volta per vista, resta per una classe sola.

Fatto, a gruppi:
- privilegi raggiunti e fatti della scheda (`getReachedClassFeatures`, `getClassFeatureRules`, `SheetFacts.classSlugs`) su tutte e due le classi;
- Ladro e Ranger: Attacco Furtivo, racket, Vendicatore, vantaggio del cacciatore;
- Barbaro: istinto, Brutality, Bestial Rage, tasto dell'Ira;
- velocità: velocità del Monaco, Velocità Vivace;
- concessioni: Eldritch Trickster e talento della furia, una volta sola;
- classi marziali: colpi e sistemi di Monaco, Guerriero (Combat Flexibility), Spadaccino, Pistolero, Esemplare, Guardiano, Comandante;
- Shield Block concesso dal privilegio della seconda classe (Guerriero, Guardiano, Campione...);
- Dediche degli archetipi di classe della seconda classe;
- lettori dei talenti di classe nella finestra della seconda classe;
- aure accese di partenza;
- Interruzione dell'Implemento.

Due oracoli generali tengono insieme il lavoro:
- **sul consumatore** (voci del Colpo e del pannello situazionale);
- **sulla scheda ricalcolata** (talenti, gradi, competenze, CD di classe).

Regola dei due oracoli: A + B vale quanto il massimo per voce di A da sola e B da sola, nei due ordini. Una voce in più o in meno fa fallire il test.

## File e comportamento

### Commit già presenti sul branch
- `56565a4ee`: nucleo.
  - `activeRules.ts` (`getReachedClassFeatures`, `getClassFeatureRules`, `hasClassSlug`, `classSlugs`, `rageInstinct`), `strikePropertyRules.ts`, `situationalEffects.ts` (regole di grado dei privilegi).
  - Test: `activeRulesDualClass.test.ts`.
- `309fab0d0`: Ladro e Ranger.
  - `rogueRacket.ts` (`isRogue`, `hasArchetypeSneakAttack`, racket dalla vista), `rogueAvenger.ts` (`hasAvengerRacket` per il personaggio intero; `isAvenger` resta per classe), `weaponRange.ts`, `rangerHuntersEdge.ts`, `prereqValidator.ts` (requisito «Avenger»), `initiativeSkill.ts`.
  - Test: `rogueDualClass.test.ts`.
- `8f26b54c2`: Barbaro.
  - `barbarianRage.ts`, `barbarianFeatEffects.ts`, tasto dell'Ira in `DesktopCharacterLayout.tsx`.
  - Test: `barbarianDualClass.test.ts`, `DesktopCharacterLayout.dualClass.dom.test.tsx`.
- `3e697cb79`: velocità del Monaco (`classSpeedBonus.ts`) e Velocità Vivace (`situationalEffects.ts`).
  - Test: `speedDualClass.test.ts`.
- `46acfeafb`: Eldritch Trickster della seconda classe (`rogueEldritchTrickster.ts`).
  - Test: `grantsDualClass.test.ts`.

### Ultimo commit
- **Colpo dei privilegi** (`classFeatureStrikes.ts`): viste dell'Esemplare (Spirit Striking, energizzazione, effetti delle icone) e del Pistolero (Slinger's Precision, Spellshot / Sniper). Prima, con la seconda classe, mancavano 1d4 di precisione e +2 di Spirit Striking.
- **Spunte opzionali del Colpo** (`weaponOptionalModifiers.ts`): `getSwashbucklerStrikeModifiers` riceve la vista dello Spadaccino. Prima i Finalizzatori e i talenti dello Spadaccino seconda classe non comparivano.
- **Rilevatori di classe** (ora `hasClassFeatureOf`, la classe o la seconda classe attiva):
  - Spadaccino: `isSwashbuckler` in tre file, `isSwashbucklerClass`, `getSwashbucklerPanache`. Lo stile si legge dalla vista.
  - Pistolero: `isGunslinger`, `isGunslingerClass` in due file. La via si legge dalla vista.
  - Monaco: `hasPowerfulFist`, `isMonk` di `monkStrikeAlterations`.
  - Guardiano: `isGuardian`.
  - Comandante: `isCommander`.
  - Esemplare: `isExemplarCharacter`.
  - Guerriero: `hasCombatFlexibility`, `hasImprovedFlexibility`.
  - Rischio di contare due volte: lo esclude l'oracolo sulla scheda (sotto).
- **Piano dei privilegi** (`featurePlanChoices.ts`): la riga di Combat Flexibility compare quando il personaggio ha davvero il talento temporaneo (`getCombatFlexibilityFeatCount > 0`), non solo con il Guerriero come prima classe. La riga della Strega, nello stesso file, non è toccata (lotto di V).
- **Pannello delle Tattiche** sul telefono (`DesktopCharacterLayout.tsx`): compare con `hasClassFeatureOf(character, 'Commander')`. Quello del desktop (`SheetTabContent.tsx:261`) è del lotto di V e il coordinatore ne è avvisato.
- **Concessioni dei privilegi** (`classFeatureGrantedFeats.ts`):
  - i talenti concessi (Shield Block e gli altri dell'elenco) arrivano da tutte e due le classi;
  - lo stesso talento, concesso dallo stesso privilegio di due classi (Guerriero + Guardiano), arriva una volta sola.
  - Prima Mago + Guerriero non aveva Shield Block. Lo ha trovato l'oracolo sulla scheda.
- **Dediche degli archetipi di classe** (`classArchetypeDedication.ts`, sezione C):
  - archetipi coperti: Spellshot, Avenger, Vindicator, Warrior of Legend e gli altri;
  - l'archetipo di classe della seconda classe è letto sulla sua vista;
  - la Dedica va nello slot `secondClass` al 2 e sostituisce il talento già scelto in quello slot; il talento del Mago resta.
  - Prima, Mago + Pistolero (Spellshot) non aveva la Dedica e teneva il talento del livello 2. Lo ha trovato l'oracolo sulla scheda.
- **Slot dei talenti di una classe** (`classFeatureOf.ts`, nuovo `classFeatSlotOf`, sezione C):
  - restituisce `'class'` per la prima classe e `'secondClass'` per la seconda;
  - vale anche sulla vista della finestra della seconda classe, perché la vista scambia le classi ma non gli slot dei talenti.
  - Lo usano `getChampionFeats` (Campione), `getWizardFeats` / `getWizardFeatsByLevel` (Mago), `getInvestigatorFeats` e `getThaumaturgeFeats`.
  - Prima, nella finestra del Campione come seconda classe, comparivano i talenti della prima classe.
- **Aure accese di partenza** (`auraDefaultOn.ts`): l'Aura del Campione e lo Stendardo del Comandante partono accese anche con la classe come seconda.
- **Interruzione dell'Implemento** (`strikeOutcomeTicks.ts`): la spunta del Colpo c'è anche con il Taumaturgo seconda classe (implemento arma dalla vista).
- **Test nuovi:**
  - `consumerOracleDualClass.test.ts`: oracolo sul consumatore. Copre 7 classi al 9, ogni specializzazione, con tutti i talenti di classe e con tutte le spunte accese.
  - `sheetOracleDualClass.test.ts`: oracolo sulla scheda. Copre Mago + 7 classi con ogni specializzazione e 4 coppie di due classi marziali.
  - `martialDualClass.test.ts`: 9 test. Copre:
    - Combat Flexibility, con la riga del piano e il talento scelto una volta;
    - panache;
    - Stylish Tricks sulla scheda;
    - Powerful Fist e via del Pistolero;
    - Comandante, con le tattiche preparate senza scrittura sulla classe;
    - Guardiano ed Esemplare;
    - aure e Interruzione dell'Implemento.
  - `classFeatSlotDualClass.test.ts`: 4 test.
  - In `grantsDualClass.test.ts`: le 4 Dediche più la sostituzione.
  - In `DesktopCharacterLayout.dualClass.dom.test.tsx`: pannello delle Tattiche.

### Correzioni dopo la revisione e nel turno del PC
- **Unione della #654:** contiene la base `lavoro/migliorie-6` (68f7468bc), la correzione della media (Attacco Furtivo con la vista del Ladro, 3e427afe7) e lo scanner `featSlugUnknown` (fcdd9c0ae).
- **tsc** (media della revisione): `getClassSpeedBonus` prende `Pick<Character, 'classId' | 'level'> & Partial<Character>`. Le chiavi dell'oracolo sul consumatore usano i campi veri (`f.name`, `g.toggle`).
- **Guardie `rawFeatsReads` e `featLevelReaders`:** `getWizardFeats`, `getWizardFeatsByLevel`, `getInvestigatorFeats` e `getThaumaturgeFeats` leggono `getActiveFeats`, come `getChampionFeats`. Sono in READERS con il motivo «elenco».
- **Linguetta Impulsi** (`DesktopCharacterLayout.tsx`): `characterHasImpulses` usa `hasClassFeatureOf(character, 'Kineticist')`. Prima il Cineticista come seconda classe non aveva la linguetta. Test Mago + Cineticista (rosso col solo primo, verde dopo).
- **Scanner `featSlugUnknownLib.ts`:** commento del filtro riscritto.
- Formattazione: spazio in `weaponOptionalModifiers.ts:260`.

## Requisito concesso dalla seconda classe (`computeClassGrantedPrerequisite`)
Funzionava già, senza modifiche. Il terzo ramo (regole GrantItem sui fatti della scheda) legge tutte e due le classi dal nucleo. Sei casi passavano anche con i primi due rami limitati alla prima classe:
- Investigatore, tre metodologie;
- Druido, due ordini;
- Spadaccino, uno stile.

La modifica ai primi due rami non era dimostrabile e l'ho tolta. Resta un test di regressione: Mago + Inventore, Shield Block come requisito.

## Comandi eseguiti (con risultato)
- `vitest` mirati con `maxForks=2`:
  - oracolo sul consumatore: 7 verdi (prima 2 rossi: Pistolero, Esemplare; poi, con l'oracolo più severo, rosso lo Spadaccino);
  - oracolo sulla scheda: 11 verdi (prima: Shield Block e Dedica di Spellshot; le CD di classe erano un difetto del test, corretto);
  - `martialDualClass`, `classFeatSlotDualClass`, `grantsDualClass`, test DOM del layout: verdi;
  - `importCycles`: verde.
- Area marziale a gruppi di 4: 49 file verdi. File: `swashbuckler*`, `gunslinger*`, `commander*`, `guardian*`, `exemplar*`, `monk*`, `fighter*`, `fist*`, `featurePlanChoices*`, `weaponOptionalModifiers`, `classFeatureStrikes`, `situationalEffects`.
- Area della sezione C a gruppi di 4: `champion*`, `wizard*`, `investigator*`, `thaumaturge*`, `classArchetypeDedication*`, `classFeatureGrantedFeats*`, `classFeatureOf*`, `prereqValidator*`, i test nuovi, `DesktopCharacterLayout*`. Esito nella sezione «Esito dei controlli finali».
- `eslint` sui file toccati: esito nella sezione «Esito dei controlli finali».
- `tsc -b`: dopo la correzione di `getClassSpeedBonus` e delle chiavi dell'oracolo, 0 errori.
- test:guardie: rosso solo nella corsa audit (538 s in tutto).
  - Principale: 83 file verdi (4746 test).
  - Isolata: 3 file verdi.
  - Audit: `rangeRules` cercava in `weaponRange.ts` il vecchio controllo di Shootist's Edge (`character.classId === gunslinger`), che ora è `hasClassFeatureOf(character, 'Gunslinger')`. Ho aggiornato il token in `rangeRules.known.ts` e nel test della guardia. La corsa audit ripetuta è verde: 12 file, 160 test.
- `check:delegato --base origin/lavoro/migliorie-6`: verde.
  - 55 file cambiati, tutti nell'area consentita.
  - `tsc -b`: 0 errori.
  - eslint: 0 problemi su 54 file.
  - Fixture QA verdi; 46 file di test cambiati verdi.

## Esito dei controlli finali
- Area della sezione C: 11 gruppi, 960 test verdi.
- Aure e tick d'esito: `strikeOutcomeNotes`, `rangerDeadlyAim`, `featLevelReaders.audit`, `auraSelfEffects`, `commanderBanner` (87 verdi) e `martialDualClass` (9 verdi).
- `eslint` sui 33 file toccati: 0 errori. Resta 1 avviso già presente in `DesktopCharacterLayout.tsx:114` (react-refresh).

## Test visti rossi prima del fix
- Oracolo sul consumatore:
  - senza le viste in `classFeatureStrikes`: Pistolero (1d4) ed Esemplare (+2);
  - senza la vista dello Spadaccino in `weaponOptionalModifiers`: 156 voci mancanti (Finalizzatori e talenti).
- `martialDualClass.test.ts`, con `hasClassFeatureOf` limitato alla prima classe: 7 su 7 rossi.
- Oracolo sulla scheda: Shield Block del Guerriero seconda classe (14 casi); Dedica di Spellshot (14 casi).
- Con segnaposti temporanei, tutti tolti (grep `PROVAROSSO` vuoto):
  - Dediche: i 5 test rossi;
  - lettori dei talenti: i 2 test rossi;
  - pannello delle Tattiche: il test DOM rosso;
  - aure accese di partenza e Interruzione dell'Implemento: i 2 test rossi.
- Rimasti verdi anche col segnaposto:
  - requisito concesso: già coperto, vedi sopra;
  - il conteggio dei talenti del Mago era uguale per coincidenza; il test ora confronta gli id.

## Checklist
1. **Test rosso prima del fix:** sì. Ogni correzione è stata vista rossa (sezione «Test visti rossi prima del fix»). Il requisito concesso non ha una correzione: è dichiarato come già funzionante.
2. **Stringhe in entrambe le lingue:** n.a. Nessun testo nuovo: le spunte, i pannelli e la linguetta sono quelli della prima classe.
3. **Nomi inglesi nell'interfaccia italiana:** n.a. Nessuna riga nuova a schermo.
4. **Slug e `_id`:** sì.
   - I rilevatori nuovi sono di classe e passano dal nome della classe (`getClassNameById`).
   - Le concessioni e le Dediche sono contate con slug e `_id` (`getFeatById(f.featId)?.id` nei test).
5. **Livello:** sì. Combat Flexibility al 9, Stylish Tricks al 3, Implement Adept al 7, Dediche al 2. Le Dediche e le concessioni restano nelle voci anche sopra il livello (invariante del builder).
6. **Righe inerti nel pannello situazionale:** sì.
   - L'oracolo sul consumatore confronta le spunte: nessuna in più, nessuna doppia.
   - La spunta del panache dà davvero il panache.
   - Le aure accese sono quelle della prima classe.
7. **Dati calcolati non salvati:** sì. Le viste non si salvano. Talento temporaneo, panache e tattiche scrivono sul personaggio lasciando classe, seconda classe e caratteristica chiave (test di non scrittura).
8. **Desktop e mobile:**
   - Il tasto dell'Ira è provato sul desktop e sul telefono.
   - Il pannello delle Tattiche è provato sul telefono. Quello del desktop è in `SheetTabContent.tsx`, lotto di V.
   - Linguetta Impulsi: un solo lettore per le due schede.
9. **Doppia applicazione:** sì.
   - L'oracolo sulla scheda prova che talenti, gradi, competenze e CD non raddoppiano, anche con due classi marziali.
   - I moduli dedicati che concedono Shield Block (Comandante, Esemplare, Inventore) restano separati; le concessioni dei privilegi sono deduplicate.
10. **Il report dice quello che fa il codice:** sì. File e test sono elencati dal diff.
11. **Regola dal manuale:** sì. Gamemastery Guide p. 192, «add everything from each class [...] class features», e il grado più alto per ogni statistica.
12. **Advisor:** consultato prima del lavoro sui sistemi marziali e della sezione C. Il parere finale non c'è (advisor sovraccarico).
13. **Estensione ad altri oggetti:** sì. Ogni rilevatore cambiato ha una riga in «File e comportamento». Tutti sono coperti dai due oracoli o da `martialDualClass.test.ts`.
14. **Test di tutta l'area:** sì. Area marziale (49 file), area della sezione C (960 test), guardie.
15. **Tutte le strade dello stesso dato:**
    - Colpo: danno dei privilegi e spunte;
    - pannello situazionale;
    - scheda ricalcolata: talenti, gradi, competenze, CD;
    - piano dei privilegi;
    - finestra della seconda classe: lettori dei talenti;
    - layout: Ira, Tattiche, Impulsi.
16. **Collisioni e doppioni:** sì.
    - Concessioni deduplicate per talento e privilegio.
    - Dedica una volta sola, anche dopo un nuovo ricalcolo.
    - Chiavi delle spunte uguali a quelle della prima classe; l'oracolo le conta.

## Cosa NON è verificato
- Nessuna prova nel browser.
- `getInvestigatorFeats`, `getThaumaturgeFeats` e `getWizardFeatsByLevel` non hanno chiamanti nel codice. Sono corretti come gli altri, ma senza un test proprio.
- `getCharacterClassArchetype` non ha chiamanti. Resta sulla prima classe.
- Pannello delle Tattiche del desktop (`SheetTabContent.tsx:261`) e Strega (`featurePlanChoices.ts`): lotto di V.
- Filtro degli impulsi del Cineticista in `FeatBrowser.tsx`: non toccato (lotto di V).
- Suite completa, audit degli effetti e build: non lanciati. Toccano al coordinatore o alla CI.

## Da ricontrollare nel browser
1. **Mago + Spadaccino, livello 9, Classe Doppia accesa, stile Battledancer, talenti Bleeding Finisher e Flamboyant Cruelty.**
   - Carta dello stocco: ci sono le spunte dei Finalizzatori (Bleeding Finisher) e di Flamboyant Cruelty.
   - Con la spunta del panache accesa nel pannello situazionale, il bonus di Precise Strike compare sul danno.
2. **Mago + Pistolero, via del cecchino, livello 9.**
   - Carta del moschetto: c'è il danno di precisione di Slinger's Precision.
   - Con Pistolero + Mago (Pistolero come prima classe), il valore è lo stesso.
3. **Mago + Guerriero, livello 9.**
   - Finestra del piano dei privilegi: c'è la riga «Flessibilità in combattimento» con un talento temporaneo da scegliere.
   - Scelto il talento, compare una volta tra i talenti della scheda.
   - Shield Block è tra i talenti.
4. **Mago + Comandante, livello 1, sul telefono.** Linguetta Azioni: c'è il pannello delle Tattiche e si può preparare una tattica.
5. **Mago + Pistolero (Spellshot), livello 2.** Tra i talenti della seconda classe al 2 c'è la Dedica di Spellshot, al posto del talento di classe del Pistolero.
6. **Mago + Campione, livello 2, finestra del Campione.** Nella linguetta dei talenti compaiono i talenti del Campione, non quelli del Mago. L'Aura del Campione parte accesa nel pannello situazionale.
