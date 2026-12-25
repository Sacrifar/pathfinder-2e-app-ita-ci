# Revisione PR #768 (seconda): ordine di aumenti di abilità e talenti

Ramo `claude/fix-ordine-aumenti-abilita`, punta `35119c6f6`, diff contro `origin/lavoro/migliorie-6` (dopo `git fetch`).
Metodo: prima il diff e i chiamanti, poi le schede, poi i manuali; solo alla fine il report del delegato.

## Esito

**0 alte, 0 medie, 1 bassa, 2 cosmetiche.** Il giro livello per livello è corretto nelle schede provate; il rilievo basso è una regressione stretta del piano dell'eredità.

## Rilievi

### Basse

**B1. Il piano dell'eredità offre una scelta «se già addestrato» che la scheda non applica più (Vishkanya di Sangue Antico).**
`applyFeatSkillGrants` ora esegue la concessione curata dell'eredità al 1° livello, prima di tutti i talenti (prima del PR veniva *dopo* il ciclo dei talenti). Il piano dell'eredità però (`featurePlanChoices.ts:386-388`) calcola ancora la base con `recalculateCharacter({ ...character, heritageId: '' })`, cioè al livello attuale con tutti i talenti e tutti gli aumenti.
Scheda: Ladro 4° (o qualunque classe) con eredità Old-blood Vishkanya (`trained('Society', { already: … FREE_SKILL })`), Società non addestrata da classe e background, un talento del 2° che addestra Società. Il piano vede Società già addestrata e mostra «un'abilità a scelta»; la scheda, al 1°, vede Società non addestrata: addestra Società e ignora la scelta salvata. Il riquadro chiede una scelta che non fa nulla.
Per le regole la scheda nuova ha ragione (la description: «If you would automatically become trained in Society (from your background or class, for example)», cioè al 1° livello). Lo stesso scarto con gli aumenti c'era già prima del PR (la concessione dell'eredità girava prima degli aumenti); quello con i talenti è nuovo.
Correzione proposta: base del piano dell'eredità al 1° livello, senza talenti né aumenti (`level: 1`, `skillIncreases` solo `[0]`, `extraSkillIncreaseChoices: {}`, `intBonusSkills` solo del 1°), come fa `featPlanChoices` per lo slot. Unica eredità con `already` nell'elenco `HERITAGE_GRANTS`, quindi impatto raro.

### Cosmetiche

**C1. Commento in `applyFeatSkillGrants` (righe 152-153): «this is the order that gives the higher rank» non è sempre vero.** Con un talento «esperto, o un'altra abilità se già esperto» e un aumento sulla stessa abilità allo stesso livello, «prima l'aumento» dà un esperto in più (il delegato lo dice nel report per il Provocatore). Player Core p. 29 conferma che l'ordine dei passi di un livello è libero; la scelta «prima il talento» è una decisione di design legittima, ma il commento dovrebbe dirlo così («regola unica scelta per coerenza fra piano, menu dell'aumento e scheda»), non come «quello che dà di più».

**C2. Ramo divinità di `getFeatChoiceTrainings` irraggiungibile.** Come il report stesso dimostra, `Cleric Dedication` e `Champion Dedication` non hanno un `ChoiceSet` con flag `deity`, quindi `byFlag.deity` è sempre vuoto. Codice morto portato avanti dalla vecchia `applyDeitySkillsFromDedications`; la funzione mancante è già segnalata nel report («Visto di passaggio»). Va tolto o sostituito quando si modella la scelta.

## Schede provate sul codice (reggono)

`recalcAbilitiesSkills.recalculateSkills` / `applyFeatSkillGrants` (giro per livello):
- Guerriero 10°, aumenti su Intrattenere al 3° e 7°, Dedizione del Provocatore al 10°: al 10° il talento vede esperto, alza a esperto (nessun doppio conteggio); l'aumento dell'11° porta a maestro. Regge.
- Livello abbassato sotto un talento (builder): il ciclo arriva a `character.level`, talenti, addestramenti (`trainings`) e `later` oltre quel livello non si applicano; risalendo tornano. Regge (invariante del builder rispettata).
- Intelligenza al 5° su Inganno con aumento del 3° su Inganno: l'aumento lo addestra al 3°, l'Intelligenza al 5° non cambia nulla. Regge (test «Intelligenza del 5°…»).
- Umano Esperto: `resolveHeritageSkillRanks` chiamato per ogni livello, push ripetuti innocui (`raiseSkill` non abbassa). Talento del 4° non vede l'esperto del 5°. Regge.
- Porta cinetica con Conoscenza scelta: `addLore` la crea non addestrata, addestrata al livello della porta, che è sempre ≤ livello attuale. Regge.
- Thaumaturge: Esoteric Lore creata addestrata prima di `train(1)`, progressione 3/7/15 come `trainings`; Dual Class con Necromante idem per Undead Lore. Regge.
- Regole di grado che crescono (Acrobat, Brilliant Crafter, Fan Dancer, Operatic Adventurer): valore `@actor.level` letto con `atLevel`; rilette a ogni livello dopo il proprio. Aumento del 3° sull'abilità già esperta per il talento del 2°: limite esperto al 3°, l'aumento non sale (come prima). Regge.
- Regole «se già» a predicato su grado (Shieldmarshal, Zephyr Guard `skill:society:rank:1`): non in `growing`, lette una volta al livello del talento con l'elenco di quel livello, prima dell'aumento dello stesso livello. Coerente con la regola unica. Regge.
- Conoscenza definita dalla regola (Maestro di Sapere, Mimo Selvaggio): `applyRuleSkillRanks` valuta predicato e rango con `{ ...character, skills: updated }`, e l'ultima chiamata dopo il ciclo vede gli aumenti dell'ultimo livello. Regge.
- Regole a percorso di grado con valore che legge `@actor.system.skills.*`: `evaluateRuleNumber(raw, character)` usa ancora l'elenco di partenza, ma nei dati (feats + class-features) nessuna regola `system.skills.*.rank` ha un valore così (solo `@actor.level`). Regge (preesistente, senza casi).
- Expert/Master/Legendary Overdrive: `source.level` del privilegio (7/…) da `reachedOfClass`, applicati al loro livello. Regge.
- Talento senza `level` (concessi, vecchie schede): `levelOf` → 1. Regge.
- Bardo 18° con Conoscenza Bardica, Occultismo leggendario per aumenti: Conoscenza Bardica calcolata per ultima, `initializeBardicLore` imposta il grado esatto (anche se un aumento «Bardic Lore» la creasse, viene sovrascritta: rispetta «can't increase … by any other means»). Regge; fixture QFA-27 a esperto corretta (description del JSON verificata).
- Aumento su una Conoscenza assente: creata al suo livello (regex `\slore$`); è una decisione dichiarata nel report; per le regole un aumento può addestrare una Conoscenza nuova. Regge.

`featSkillGrantWalk.walkSkillGrant`:
- `already` senza più `withIncreases`: gli aumenti precedenti sono già nell'elenco al momento del talento. Regge.
- `after` con livello futuro → `later`, applicato da `train(level)`; con `ctx.level` ≥ livello → grado subito. L'eredità gira con `level = 1` (Lorekeeper Shisk esperto al 5° arriva al 5°). Regge.
- Xun della Lega Aurea: nessuna esperta → quattro opzioni; tutte esperte → due abilità addestrate a esperto (`extraOptions` esclude quelle già esperte); una sola da salire → quella, poi (dopo l'`override`) il ripiego. Coincide con la description («or in two other skills of your choice in which you're trained, if you were already an expert in the listed skills»). Regge.
- Scelta Xun salvata prima del PR su un'abilità ora esclusa: `takePick` non filtra, il grado resta applicato. Regge (nessuna perdita di dati).
- Altri chiamanti del walk: `getCuratedGrantChoices` (piano) e piano dell'eredità; `ctx.level` è usato solo da `afterRank`. Regge, salvo B1.

`featPlanChoices` (base dello slot):
- Aumenti, aumenti Custom, Trucchi Eleganti e aumenti del Taumaturgo solo dei livelli < slot; `skillIncreases[0]` (bonus di sovrapposizione) mantenuto. Coerente con «prima il talento» della scheda. Regge.
- Due talenti allo stesso livello (classe + archetipo gratuito) che toccano la stessa abilità: la base esclude solo il talento stesso, la scheda li legge in ordine d'array. Scarto possibile ma **preesistente** (stesso comportamento prima del PR), non contato.

`getSkillProficienciesBeforeIncrease` (menu dell'aumento): talenti del livello già applicati, aumenti dello stesso livello esclusi, Taumaturgo e Trucchi esclusi da quel livello in su. Coerente con l'ordine di `spendIncreases`. Regge.

`getFeatChoiceTrainings` (ex `applyAdditionalSkillChoices` + `applyDeitySkillsFromDedications`): stessa condizione di prima (`feat.rules`, niente concessioni curate, niente Natural Skill), senza il tetto di 11 voci; abilità della divinità con l'attributo giusto via `raiseSkill`. Regge (vedi C2).

Funzioni rimosse: nessun altro importatore nel ramo (`git grep`). `SkillTraining` arriva tramite `export *` di `featChoices.ts`.

## Regole verificate

- Player Core p. 29: «You can perform the steps in the leveling-up process in whichever order you want» (ordine libero): la regola unica è una scelta, vedi C1.
- Bardic Lore (JSON): esperto con Occultismo leggendario, nessun altro modo di salire.
- Golden League Xun Dedication (JSON): ripiego sulle abilità addestrate se già esperto nelle elencate.
- Old-blood Vishkanya (dati curati + description): «automatically become trained … from your background or class», cioè al 1° (B1).

## Confronto con il report del delegato

- Dichiarato e fatto: giro per livello, `later`, Xun, Bardica per ultima, piano senza Trucchi/Taumaturgo dello stesso livello, creazione della Conoscenza dall'aumento, conteggio `featLevelReaders` 4 → 3.
- Fatto ma non detto: la concessione curata dell'eredità ora gira **prima** dei talenti invece che dopo (da qui B1); il piano dell'eredità non è stato riallineato.
- Detto e coerente: eccezione del Provocatore (C1), divinità delle dedizioni mai letta (C2), Animista/Conoscenza Aggiuntiva/Conoscenza di classe ancora al grado del livello attuale (preesistente: risultato uguale nelle schede provate, perché anche prima si applicavano all'inizio).
- Fixture Q19b: cambia solo l'ordine delle Conoscenze (la Conoscenza della Società Pathfinder arriva dalla Pathfinder Agent Dedication del 2°, dopo le Conoscenze di Natural Skill del 1°). Da guardare nel browser se la scheda le mostra in quell'ordine.

## Non verificato

- Nessun test eseguito da me (il ramo non è in questo worktree e non ho cambiato branch); niente suite, audit, build.
- Costo: `applyRuleSkillRanks` ora gira fino a 41 volte per ricalcolo (con `buildSheetFacts` per ogni regola a predicato), e il piano ricalcola per ogni slot. Non misurato; da guardare se il piano dei livelli rallenta a 20°.

## Da ricontrollare nel browser

- Eredità Vishkanya di Sangue Antico + talento che addestra Società: il riquadro dell'eredità non deve chiedere «un'abilità a scelta» (dopo la correzione di B1).
- Investigatore Q19b: ordine delle Conoscenze nella scheda, IT ed EN, 1440 e 375.
