# B828 – Abilità divina già addestrata

## Esito

PR #816 su `claude/fix-b828`, base `lavoro/migliorie-6` a `f3d0655e5`. Prima correzione in `3e0bc57d5`, correttivo 1 in `1a67d94e9`. Il correttivo 2 aggiunge prove e documentazione nel worktree.

## Correttivo 2

**M1 rifiutato con prova.** Il Guerriero Orco da Battaglia con Ulfen Raider ha diritto a **un posto sostitutivo**. Il *Player Core*, pp. 24 e 92, spiega cosa fare quando la classe ripete un addestramento. La regola generale del [capitolo 4, Skills, p. 225](https://2e.aonprd.com/Rules.aspx?ID=2134) si applica a ogni fonte indipendente. Per ogni addestramento successivo al primo nella stessa abilità, si sceglie un'altra abilità. Una Conoscenza si sostituisce solo con un'altra Conoscenza. La regola si applica solo al grado addestrato.

Ho verificato le righe 2363, 7446–7449 e 17446–17458 del file locale `PF 2e - Player Core.txt` e la stessa regola su Archives of Nethys. Il caso classe e background è un esempio. L'assenza di una frase di sostituzione nel retaggio non costituisce un'eccezione. Filtrare i retaggi in base alla descrizione toglierebbe al Guerriero una scelta legittima.

### Fonti e lettori controllati

- *Player Core*, p. 71, Battle-Ready Orc, «You become trained in Intimidation». *Lost Omens World Guide*, p. 118, Ulfen Raider, «You're trained in the Intimidation skill and the Sailing Lore skill.» I due JSON concedono Intimidire separatamente. La sovrapposizione riguarda l'abilità, indipendentemente dal talento Intimidating Glare presente in entrambi.
- Lette per intero le descrizioni dei retaggi segnalati e confrontate con i manuali. Anche Winter Orc, Keeper Jotunborn e Scavenger Strix concedono Sopravvivenza, Weaver Jotunborn e Respite of a Thousand Roofs concedono Artigianato, Shoreline Strix concede Atletica. Tra i 28 retaggi con grado fisso ce n'è un ottavo senza la frase di sostituzione, Sage Jotunborn (Società, *Battlecry!*, p. 12). Nessuno vieta la sostituzione. Goloma Terrificante e Androide Artigiano la ricordano esplicitamente nelle frasi riportate in «Regola verificata».
- Altri lettori controllati: `getSkillTrainingOffer` fornisce il totale alla finestra, `getFeaturePlanChoices` crea le caselle del piano e `recalculateCharacter` applica la scelta. Invariati `getHeritageSkillPick`, il conteggio e il codice dell'app. R1 e R3 restano nei seguiti.

### Test visti rossi prima del fix

In `src/utils/classDeitySkill.test.ts` ho aggiunto due prove sull'Orco e mantenuto quella sul Goloma. Per il confronto ho caricato con Vitest in memoria il solo `skillTrainingSlots.ts` da `3e0bc57d5` tramite `git show`. I tre casi sono rossi con quel modulo e verdi con `1a67d94e9`. Nessun cambio di branch o modifica temporanea al codice dell'app.

| Personaggio con Int +0 | Posti prima del correttivo 1 | Posti attuali |
|---|---:|---:|
| Guerriero Orco da Battaglia con Ulfen Raider | 3 | 4, Medicina scelta nel piano e addestrata dopo il ricalcolo |
| Campione di Iomedae Orco da Battaglia con Artisan | 2 | 3 nella finestra e nel piano |
| Campione di Iomedae Goloma Terrificante con Artisan | 2 | 3, Medicina scelta nel piano e addestrata dopo il ricalcolo |

Il Guerriero con Artisan ha zero sovrapposizioni. Il Campione Orco con Ulfen Raider riceve Intimidire da tre fonti e ottiene due posti in più, quattro in totale.

### Verifiche del correttivo 2

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, 423 prove superate in 13 file in 46,02 s. Inclusi i test del piano e delle finestre.
- test:guardie: verde in 480 s con `npm.cmd run test:guardie`. Principale 96 file, 6.048 prove superate e 32 saltate. Audit 14 file, 195 superate e 3 saltate. Isolati 3 file e 14 prove superate.
- ESLint su `src/utils/classDeitySkill.test.ts`, `tsc --noEmit -p <scratchpad>/tsconfig-b828.json --lib ES2022,DOM,DOM.Iterable` e `git diff --check` superati.
- `npm.cmd run check:delegato -- --base 1a67d94e9 --no-tsc --allow "src/utils/classDeitySkill.test.ts,docs/report/fix-b828.md"` verde, incluse fixture QA e prove del file modificato. Usato lo stesso limite di due fork del correttivo 1. Tipi controllati separatamente. Nessuna suite completa o build locale.
- Il confronto storico è riproducibile con `node <scratchpad>/vitest-b828-prima-di-r2.mts`. La configurazione esterna con `--config` falliva durante la lettura delle directory da parte di esbuild. Lo script usa `startVitest` con la configurazione del progetto e il modulo storico in memoria.
- Candidato hook: in PowerShell, quando `npm.ps1` viene bloccato perché privo di firma, usare `npm.cmd` come indicato in `docs/lezioni/shell-comandi.md`.

## Correttivo 1

- **R2.** `skillTrainingSlots.ts` usa `resolveHeritageSkillRanks` al 1° livello come il ricalcolo. Ogni abilità del retaggio conta una volta, anche quando deriva da una scelta. Le sostituzioni di `HERITAGE_GRANTS` restano nel piano del retaggio. Con Iomedae, Goloma Terrificante, Artisan e Int +0 il Campione ha tre posti. Il test spende il terzo per Medicina e verifica il grado dopo il ricalcolo.
- **R4.** `getFreeSkills` ricava le abilità gratuite da `getTrainingGrants` e aggiunge la sostituzione del piano. Entrambi usano la scelta validata da `resolveBackgroundSkillChoice`. Il Chierico con Artisan conserva il valore residuo `intimidation`. Con Iomedae ha due posti. Senza divinità può spendere un posto per Intimidire. Due prove preesistenti ora indicano i background che offrono davvero le scelte usate, Friend of Greensteeples e Martial Disciple, a parità di attese.
- **R5.** Sulla vecchia scheda con Arcano e Intimidire e senza `manualSkillTraining`, prima e dopo `prepareStoredCharacter`, `getSkillTrainingSlotPicks` dà due caselle vuote e `getInitialSkillTrainingPicks` un elenco vuoto. La divinità addestra Intimidire. La ricostruzione di Arcano dai gradi esiste solo nel ramo di compatibilità di `getSkillTrainingPicks`.
- **R6.** Il test parte da `recalculateCharacter` e usa due volte `prepareCharacterUpdate`. Senza divinità Furtività è in eccedenza e restano salvate tutte e tre le scelte. Ripristinando Iomedae, Furtività torna in `class-training-2` con grado addestrato.
- **R7.** Uniformati titoli e report a «Intimidire» secondo il glossario. Rimossi i commenti che descrivevano il conteggio ridotto in Classe Doppia.
- **C1.** In `3e0bc57d5` i tipi `SkillSourceCharacter` e `PickingCharacter` erano stati allargati con `Partial<Character>`. I chiamanti passano già la scheda intera. Ora le funzioni richiedono `Character` e non serve più la conversione forzata in `getSpecializationGrants`.

### Prove del correttivo

Prima delle modifiche alla logica, 4 test rossi e 41 verdi su `3e0bc57d5` con i nuovi test. I controlli di copertura e di testo per R5, R6, R7 e C1 fallivano sui file originali.

| Rilievo | Prova rossa | Risultato atteso |
|---|---|---|
| R2 | `classDeitySkill.test.ts` › Campione Goloma Terrificante, 2 posti | 3 posti, Medicina addestrata dopo la scelta nel piano |
| R2 | `skillTrainingSlots.test.ts` › Androide Artigiano, Artigianato occupava la prima casella | Casella libera, un posto in più se Shelyn concede Artigianato |
| R4 | Stesso file › Artisan ignorava la validazione della scelta residua, 3 posti | 2 posti, valore originale conservato |
| R4 | Stesso file › senza divinità la finestra scartava Intimidire | Scelta manuale presente |
| R5 | Stesso file › con ricostruzione simulata nel piano, Arcano occupava la prima casella | Nessuna scelta ricostruita |
| R6 | Stesso file › simulando il taglio dell’elenco dopo l’aggiornamento, mancava Furtività in eccedenza | Furtività conservata e recuperata nella terza casella |
| R7 | Sei occorrenze fuori glossario fra due test e il report | Zero occorrenze |
| C1 | Il report negava il commit e ometteva i due tipi allargati | Punta della PR e variazione dei tipi documentate |

R5 e R6 riguardavano la copertura. I test passavano sulla logica della PR. Ho verificato che fallissero con le due regressioni simulate, poi ho rimosso entrambe le simulazioni.

### Verifiche del correttivo

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, 707 prove superate in 22 file in 47,01 s. Inclusi i tre file del brief, le prove di retaggi, origini, sostituzioni, Dedizioni, seconda classe, piano e finestre.
- test:guardie: verde in 478 s con `npm run test:guardie`. Principale 96 file, 6.048 prove superate e 32 saltate. Audit 14 file, 195 superate e 3 saltate. Isolati 3 file e 14 prove superate.
- `tsc --noEmit -p <scratchpad>/tsconfig-b828.json --lib ES2022,DOM,DOM.Iterable` verde sui file della PR e relative dipendenze. La configurazione mirata usa le dichiarazioni ES2022 per `replaceAll` e `hasOwn`. Il controllo completo `tsc -b` resta in CI.
- ESLint mirato e `git diff --check` superati.
- `npm run check:delegato -- --base 3e0bc57d5 --no-tsc --allow …` verde sui sei file del correttivo. ESLint sui quattro file TypeScript, fixture QA, tre file di test vicini, area, residui e parità EN/IT superati. Tipi verificati separatamente. Usato `vitest-max2-b828.cjs` dello scratchpad tramite `NODE_OPTIONS` per limitare a due i fork di Vitest.
- Aggiornata anche la mappa in §1.1 con il percorso comune dei gradi del retaggio e della scelta del background.

### Fuori ambito, seguiti

- **R1.** In Classe Doppia, Chierico e Campione di Iomedae con Ulfen Raider perdono una delle due concessioni divine indipendenti. Anche con il Vendicatore la coincidenza dell'abilità nasconde una concessione. Il test tutela solo il minimo precedente alla PR.
- **R3.** Guerriero Leggendario con Acrobazia, Chierico di Irori e Artisan. La sovrapposizione di Atletica dipende dall'ordine delle classi. Con il Guerriero per primo manca nel conteggio, con il Guerriero per secondo si può duplicare la scelta ordinaria.

## Regola verificata

Ho letto i manuali locali e le descrizioni complete di `src/data/pf2e/classes/{cleric,champion}.json` e dei due privilegi in `src/data/pf2e/class-features/`. I JSON delle classi elencano Religione fra le abilità fisse. La concessione divina è nel testo del privilegio di 1° livello.

- *Player Core*, p. 92, Skills. Quando la classe addestra in un'abilità già acquisita si può scegliere un'altra abilità.
- *Player Core*, p. 84, Artisan. Il background concede Artigianato e Conoscenza delle Gilde. In `artisan.json` si legge «You're trained in the Crafting skill and the Guild Lore skill.»
- *Lost Omens The Mwangi Expanse*, p. 115, `frightful-goloma.json`. «You are trained in Intimidation (or another skill of your choice if you were already trained in Intimidation)». Il doppione libera una scelta.
- *Lost Omens Ancestry Guide*, p. 71, `artisan-android.json`. «You become trained in Crafting (or another skill if you're already trained in Crafting)». Stessa sostituzione per Artigianato.
- *Player Core*, pp. 109–110, Cleric, Deity. Il Chierico riceve un'abilità dalla divinità. In `deity-cleric.json` si legge «Your deity grants you the trained proficiency rank in one skill and with the deity's favored weapon.»
- *Player Core 2*, p. 88, Champion, Deity, Skill. Per il Campione la sostituzione è esplicita. In `deity-champion.json` si legge «You become trained in the divine skill listed for your deity. As normal, if you're already trained in that skill, you become trained in a different skill of your choice.»

## File e comportamento

- `src/utils/classDeitySkill.ts` risolve l'unica abilità o quella indicata da `deitySkillChoice`. Se la scelta necessaria manca o è estranea alla divinità, non concede nulla. Il ricalcolo usa lo stesso risultato dei contatori.
- `src/utils/skillTrainingSlots.ts` conta la concessione in `getSpecializationGrants`, comune a `getTrainingGrants` e `getFreeSkills`. L'abilità è gratuita. Se coincide con un'altra fonte di 1° si libera un posto. Cambiare divinità può lasciare una scelta oltre il limite, senza cancellarla.
- Le Dedizioni mantengono le proprie scelte sotto il talento. Per la Classe Doppia restano i due limiti indicati nei seguiti.
- `src/utils/championFeatEffects.ts` aggiorna il commento sulla sostituzione. `docs/MAPPA-APP.md` §2.9 documenta il percorso. I tre file di test sono elencati sotto. Questo report è l'ottavo file.

Altri lettori controllati: `recalculateSkills` usa `applyClericDivineSkill` e `applyChampionDivineSkill`. Il piano passa da `getFeaturePlanChoices` a `buildLevelSections`, condiviso fra `LevelSidebar` e `MobileCharacterSheet`. La finestra `SkillTrainingModal` passa da `getSkillTrainingOffer`. Entrambi ricevono il totale di `getSkillTrainingSlots`. Nessun calcolo parallelo da correggere nei componenti. Il banco usa gli stessi dati in `sessione`, `scelte` e `numeri`.

## Test visti rossi prima del fix

Per il correttivo 1 vedi «Prove del correttivo». I risultati seguenti si riferiscono alla prima versione della PR.

Prima della correzione, 9 test falliti su 46 e 37 superati in 45,70 s. Dopo la correzione, tutti e 9 verdi. Le verifiche negative sono abbinate al caso positivo che mancava.

| File e prova | Prima | Dopo |
|---|---|---|
| `src/utils/skillTrainingSlots.test.ts` › Cleric con Iomedae e Ulfen Raider | 2 posti | 3, con Artisan restano 2 |
| Stesso file › Champion con Iomedae e Ulfen Raider | 2 posti | 3, con Artisan restano 2 |
| Stesso file › Shelyn e Artisan | 0 anche scegliendo Artigianato | +1 solo scegliendo Artigianato |
| Stesso file › Guerriero e seconda classe divina | 0 anche con Campione attivo | +1 con Campione attivo, 0 da solo, con Dedizione o variante spenta |
| Stesso file › abilità gratuita | Intimidire consumava un posto | con elenco salvato solo Arcano occupa un posto. Per le vecchie schede vedi R5 |
| Stesso file › rimozione e ripristino | Furtività restava oltre il limite | torna disponibile con Iomedae, elenco conservato |
| Stesso file › Classe Doppia | 1 sovrapposizione per Chierico e Campione | nel correttivo la prova verifica solo che restino almeno i posti precedenti alla PR |
| `src/utils/classDeitySkill.test.ts` › Chierico artigiano di Shelyn | terza scelta assente | Medicina selezionabile e addestrata dopo `recalculateCharacter` |
| `src/components/desktop/skillTrainingOverLimit.dom.test.tsx` › piano e finestra del Campione | 2/2 e nessuna riga di sovrapposizione | 2/3 e +1 nella finestra italiana, massimo 3 nel piano |

## Comandi eseguiti per la prima versione della PR

- `npm test -- --run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui tre file sopra, poi con `--silent` sui 24 file pertinenti. Dopo il fix sono passati 732 test in 67,19 s, compresi Chierico, Campione, Vendicatore, Dedizioni, Classe Doppia, origini, piano e finestre.
- test:guardie: verde in 417 s con `npm run test:guardie -- --skip-audit`. Principale 96 file, 6.048 test superati e 32 saltati. Isolati 3 file e 14 test superati. Esclusa la corsa audit come da brief.
- `npx eslint` sui sei file TypeScript e `git diff --check` superati.
- `npx tsc --noEmit -p tsconfig.json` superato. Il tentativo preliminare con una configurazione ridotta nello scratchpad segnalava TS2550 su `replaceAll` in `errataSystem.ts` e `hasOwn` in `gmCheatSheet.ts`. Con la configurazione originale del progetto entrambi gli errori scompaiono.
- `npm run check:delegato -- --base lavoro/migliorie-6 --no-tsc --allow …` verde sugli otto file elencati. Superati controllo d'area, residui, parità EN/IT, ESLint, fixture QA e quattro file di test vicini. Tipi già verificati separatamente. Per rispettare il limite di due fork anche nello script che ne richiede tre, ho caricato con `NODE_OPTIONS` il file temporaneo `vitest-max2-b828.cjs` dallo scratchpad, limitando solo il parametro `maxForks` di Vitest.

## Checklist

1. Rosso prima del fix — sì, 9 casi nella prima versione. Nel correttivo 4 prove funzionali rosse, due regressioni simulate e controlli sui testi.
2. EN e IT — n.a., nessun nuovo testo a schermo.
3. Nomi inglesi — sì, verificata la riga italiana nel DOM.
4. Slug e ID — n.a., nessun rilevatore di talenti o oggetti modificato.
5. Livello — sì, concessione iniziale al 1°, nessuna nuova soglia. Verificato il ripristino delle scelte.
6. Pannello situazionale — n.a., nessuna voce.
7. Inventario — n.a., nessun dato salvato.
8. Desktop e mobile — sì, stesso piano e stessa finestra. Controllo del codice e prova DOM, senza browser.
9. Doppia applicazione — sì per i retaggi con scelta e sostituzione dedicata. Limiti della Classe Doppia indicati sopra.
10. Corrispondenza report e codice — sì, diff e risultati confrontati.
11. Manuali e descrizioni — sì, riferimenti sopra. Durata, tiri e gradi di successo non pertinenti.
12. Advisor — n.a., non disponibile.
13. Estensione ad altri oggetti — n.a.
14. Area — sì, ricerca dei lettori e 24 file mirati nella prima versione, 22 nel correttivo.
15. Percorso fino alla scheda — sì, piano, finestra e grado dopo il ricalcolo.
16. Collisioni — sì, una sola voce per abilità del retaggio e nessuna nuova chiave.

## Da ricontrollare nel browser

Nessun intervento di layout. Il test DOM copre la finestra italiana e i dati della riga del piano.

## Non verificato

Nessuna sessione browser, suite completa, build, audit completo degli effetti o giro del banco. Invariati la scelta propria del Vendicatore, le Dedizioni e il salvataggio.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Decisioni richieste

Nessuna.

## Candidato strumento

Una verifica del banco potrebbe confrontare le abilità iniziali gratuite con i posti prima e dopo aver sovrapposto il background a ciascuna fonte di classe.

Candidato hook: se la sandbox nega `Get-CimInstance`, verificare i processi Node con due letture di `Get-Process` come in `docs/lezioni/shell-comandi.md`. Prima delle guardie risultava solo un processo inattivo con CPU invariata.

Esito del correttivo 1: rilievi chiusi 6 su 6 (rifiutati con prova 0), varianti R1 R3 nei seguiti sì, guardie verdi sì

ESITO: M1 rifiutato con prova, guardie verdi sì
