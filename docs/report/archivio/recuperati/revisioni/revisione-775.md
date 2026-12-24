# Revisione PR #775 — concessioni di abilità preesistenti

- Branch `claude/fix-concessioni-preesistenti` → `lavoro/migliorie-6`, punta `218318a5f` (17 file, +1316 −35).
- Revisore: sola lettura sul codice. Prove in una copia temporanea (worktree staccato nello scratchpad, rimosso alla fine).
- Gravità secondo la scala di docs/QA-PLAYBOOK.md: bloccante | alta | media | bassa | cosmetica.

## Esito

**Nessun rilievo bloccante, alto o medio.** Il fix fa quello che dichiara, le regole coincidono con JSON e manuali, e i test nuovi reggono la prova dei guasti: 22 mutazioni su 22 fanno fallire almeno un test. Restano 8 rilievi bassi o cosmetici. Tre sono scelte di comportamento che spettano al coordinatore (R3, R1, R2).

## Comandi eseguiti

| Comando | Esito |
| --- | --- |
| `git fetch origin` + `git diff origin/lavoro/migliorie-6...218318a5f` | letto tutto il diff di `src/` |
| `npm run generate:pf2e-data` (copia temporanea) | ok |
| `npx vitest run src/utils/concessioniPreesistenti.test.ts --poolOptions.forks.maxForks=2` | 157/157 verdi |
| 22 mutazioni, una alla volta, stesso file di test (script `mutanti.mjs` nello scratchpad) | 22/22 intercettate |
| `npx vitest run src/utils/revisore775.test.ts` (10 sonde del revisore, file temporaneo) | eseguite; risultati sotto |

Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie` (spettano alla CI e al coordinatore), browser.

## Regole verificate

- **Dedizione dell'Oracolo** (JSON e Player Core 2, r. 11087): «trained in Religion and the mystery's skill; if you were already trained, a skill of your choice». **Mistero della Conoscenza** (JSON `class-features/lore.json`, PC2 r. 8423): «Occultism and one Lore skill of your choice». La regola generale dei misteri (PC2 r. 8303) dice «A few mysteries make you trained in more than one skill»: «the mystery's skill» comprende quindi anche la Lore. JSON e manuale coincidono, quindi AoN non è servito.
- **Dedizione dello Stregone** (JSON, PC2 r. 11136-11137): le due abilità della stirpe, e incantesimi «of your bloodline's tradition». **Stirpe draconica** (JSON `bloodline-draconic.json`): «Tradition variable», «Intimidation and one other skill», tutte e due dipendono dall'esemplare. L'esemplare va quindi chiesto anche alla Dedizione.
- **Evocatore**: «a different skill of your choice» → `excludeGranted` è corretto. **Cronista del Falò**: le sostitutive di Religione e Sopravvivenza; `excludeGranted` è innocuo e coerente.
- **Hedge Mage** (JSON): la tradizione è quella dell'abilità scelta. `offerRaised` è giustificato.
- **Psychic Dedication** (JSON): la scelta spetta solo a chi è già addestrato in Occultismo, quindi il difetto della nota 1 è confermato.
- **Colpi Incantati** (JSON): «the trait of your bloodline's magical tradition». Per la draconica è quella dell'esemplare.

## Le due scelte del delegato

1. **Schede vecchie senza il campo dell'Oracolo (niente default `''`)**: **d'accordo**. Sonda P6: una scheda col mistero `mystery_lore` (id reale) e senza `oracleMysteryLore` passa da JSON e `migrateCharacter` senza che il campo compaia. La casella del piano è vuota, nessuna Lore entra in scheda, Occultismo è addestrato. Scritta la Lore, compare «Library Lore». Il campo è opzionale e ogni lettore usa `?? ''`, quindi un default non serve.
2. **Pulizia al cambio di mistero nel piano, `classChange` solo al cambio di classe**: **nessuna Lore stantia in scheda**. L'unico scrittore di `classSpecializationId` / `secondaryClassSpecializationId` per l'Oracolo è il piano. Le altre scritture trovate con grep sono Ladro, Cinetista e le proiezioni della seconda classe. Il valore rimasto viene comunque letto solo se il mistero è quello della Conoscenza (`loreOfChoice`). Il campo però può sopravvivere «morto» (R4), e la politica è diversa da quella della Dedizione (R3).

## Prova dei guasti (test nuovi)

Ogni riga è una modifica che annulla una parte del fix. Il conteggio è quello dei test rossi in `concessioniPreesistenti.test.ts`.

| Mutazione | Rossi |
| --- | --- |
| tolto `excludeGranted` da Evocatore / Cronista | 2 / 2 |
| tolto `offerRaised` da Hedge Mage | 2 |
| niente limite alle scelte delle Dedizioni non curate (`offeredPickCount`) | 22 |
| tolto `oracleMysteryLore` da `CLASS_OWNED_FIELDS` | 2 |
| niente azzeramento al cambio di mistero, prima / seconda classe | 1 / 1 |
| Colpi Incantati di nuovo su `c.sorcererExemplar` | 6 |
| tradizione della Dedizione senza esemplare | 5 |
| esemplare non tolto al cambio di stirpe | 1 |
| niente pulizia in `migrateCharacter` | 1 |
| Lore della classe senza `loreWithSubject` / Lore della Dedizione senza | 8 / 17 |
| niente «non attiva» per le scelte non offerte | 18 |
| niente etichetta della Lore e dell'esemplare | 2 |
| niente filtro del menu / filtro senza i gradi `after` | 8 / 1 |
| niente `addLore` nel ricalcolo | 8 |
| `isSorcererClass` senza Doppia Classe | 1 |
| esemplare non limitato alle tradizioni | 1 |
| regex dell'Investigatore tolta | 1 |
| niente passo `@mysteryLore` | 15 |

## Funzioni cambiate × scenari provati

| Funzione | Scenari (test del delegato + sonde del revisore) |
| --- | --- |
| `getDedicationExemplar` / `isSorcererClass` | classe Stregone, seconda classe Stregone (P1), non Stregone con campo di classe rimasto, valore non tradizione, ricarica JSON |
| `setFeatPlanChoice` (esemplare) | cambio stirpe e ritorno, talento tolto e rimesso |
| `getDedicationSpellcastingList`, `getBespellTradition` | draconica con/senza esemplare, altra stirpe con esemplare rimasto, classe Stregone |
| `walkSkillGrant` (filtro menu) | Old Soul, Hedge Mage maestro, Dual Studies, Alkenstar con entrambe le Lore maestre (P9: casella nascosta), vecchia scelta in minuscolo (P10: resta selezionata), menu in italiano |
| `getFeatChoiceTrainings` / `offeredPickCount` | 20 Dedizioni, fonte tolta e rimessa, livello giù e su, incremento dopo, Archetipo Gratuito + Doppia Classe, ordine diverso allo stesso livello (P4), seconda casella sola (P8), tempi (P5) |
| `getSpecializationTrainedSkills` + `addLore` | Lore uguale a quella del background, fissa della seconda classe, Lore Aggiuntiva, incremento, «Stealth» scritto, «Lore» da solo |
| azzeramenti nel piano + `classChange` | cambio mistero, stesso mistero, cambio classe, seconda classe cambiata (P2b), Doppia Classe spenta e prima classe → Oracolo (P2) |
| Dedizione dell'Oracolo `@mysteryLore` | Lore già addestrata (P3), Occultismo già addestrato (P3: la sostitutiva c'è), mistero cambiato e ritorno |

## Rilievi

### R1 — bassa — Ordine dei talenti allo stesso livello: la scelta salvata della Dedizione Psichica vale o no secondo la posizione nell'array
`src/utils/featSkillEffects.ts:42-47` (`offeredPickCount` → `without` → `characterWithoutEntry`, `src/utils/recalcAbilitiesSkills.ts:219-226`, `judgedLater`).
Scheda (P4): livello 2, Dedizione della Strega con patrono occulto (Occultismo) nello slot d'archetipo e Dedizione Psichica nello slot di classe, con scelta salvata «Medicine». Strega prima nell'array → Medicina addestrata. Psichica prima → Medicina non addestrata. Prima del fix valeva in tutti e due i casi.
Per le regole dipende da quale talento si prende prima, e l'array è l'ordine di scelta: il comportamento è difendibile. Però una scheda salvata può perdere un'abilità solo per l'ordine di inserimento, e l'utente non vede perché. **Da ricontrollare nel browser**: nel caso «Psichica prima», il piano mostra la casella? (non verificato: se la mostra, piano e scheda divergono e la gravità sale a media).

### R2 — bassa — Le scelte delle Dedizioni non curate contano per posizione, non per casella: una scelta fatta nella seconda casella si spegne quando resta solo la prima
`src/utils/featSkillEffects.ts:78-81` (`after.slice(0, count)`).
Scheda (P8): Bard Dedication, addestrato in Occultismo e Performance → due caselle (`conditionalSkill_0`@1, `conditionalSkill_1`@2). Riempita solo la seconda con Società → addestrata. Tolta una delle due fonti (l'una o l'altra) → resta la casella `conditionalSkill_0`, vuota, e Società torna non addestrata.
Piano e scheda sono coerenti (casella vuota, abilità assente), ma la scelta del giocatore non segue la casella rimasta: va rifatta. Prima del fix contava. Il caso è raro: bisogna riempire la seconda casella senza la prima.

### R3 — bassa (coerenza: decide il coordinatore) — Tre politiche diverse per una scelta che dipende da un'altra
- Lore del mistero, classe o seconda classe: **cancellata** al cambio di mistero (`src/utils/featurePlanChoices.ts:116-119`, `:134-137`).
- Lore del mistero, Dedizione: **conservata** (`choiceMap.mysteryLore`, nessuna pulizia in `setFeatPlanChoice`). Tornando alla Conoscenza «si ritrova» (test del delegato).
- Esemplare della Dedizione dello Stregone: **cancellato** al cambio di stirpe (`src/utils/featPlanChoices.ts:85`).

Nessuna delle tre lascia effetti stantii in scheda, perché la lettura è sempre condizionata al mistero o alla stirpe. L'invariante del builder in AGENTS.md («never delete feats or choices») favorisce la conservazione. In alternativa la si cancella ovunque. Suggerisco una regola sola, per esempio conservare dappertutto, visto che le letture sono già condizionate.

### R4 — cosmetica — `oracleMysteryLore` è un campo solo, condiviso tra prima e seconda classe, e può restare «morto» o vuoto
`src/types/character.ts:1919`, `src/utils/featurePlanChoices.ts:116-137`.
Scheda (P2): Bardo con seconda classe Oracolo della Conoscenza, Lore «Library». Doppia Classe spenta (il pannello delle varianti cambia solo `variantRules`) → in scheda nessuna Lore, ma `oracleMysteryLore: 'Library'` resta. Prima classe → Oracolo: il campo c'è ancora. Scelto il mistero della Conoscenza dal piano, si azzera (`''`), quindi nessuna Lore stantia.
Inoltre l'azzeramento scrive `''` e non cancella la chiave: `''` resta nella scheda (e nell'export JSON) fino alla prossima `migrateCharacter`. Nessun effetto visibile.

### R5 — bassa (regole, interpretazione) — Dedizione dell'Oracolo: la Lore del mistero già addestrata non dà la sostitutiva
`src/data/featSkillGrants.ts:139` (`trained('@mysteryLore')` senza `already`).
Scheda (P3): Lore Aggiuntiva «Library Lore» al 1°, Dedizione dell'Oracolo della Conoscenza con Lore «Library» → righe `mystery`, `mysteryLore`, nessuna `grantPick`. Letteralmente la Dedizione dà «a skill of your choice» per l'abilità del mistero già posseduta. La Lore però è a scelta, e il giocatore può nominarne un'altra: l'interpretazione del delegato (nessuna scelta, così le sostitutive non cambiano posizione) è ragionevole. La segnalo solo perché la decisione sia esplicita. Con Occultismo già addestrato la sostitutiva c'è (P3).

### R6 — bassa (in parte preesistente) — Esemplare della Dedizione e retaggi Sangue di Drago
`src/utils/featPlanChoices.ts:589-595` (casella con le quattro tradizioni) e `src/data/innateSpellSources.ts:326-333` (`getDraconicExemplarTradition`, non toccato dalla PR).
Player Core 2 (retaggi del sangue di drago, r. 2892-2904): «If you choose a draconic exemplar, you must choose an arcane / divine / occult / primal dragon». Un non Stregone con quel retaggio e la Dedizione dello Stregone draconica può scegliere un esemplare d'altra tradizione: la casella non ha il vincolo. In più, `getDraconicExemplarTradition` (incantesimi innati da sangue di drago) legge solo `sorcererExemplar` e ignora l'esemplare nuovo salvato sul talento. Il caso è raro e il secondo punto è preesistente: fuori ambito, da mettere in coda.

### R7 — bassa — Seconda classe Stregone + Dedizione dello Stregone draconica: niente casella, niente seconda abilità
`src/utils/bloodlineSkills.ts:75-77`, `src/utils/featPlanChoices.ts:589`.
Scheda (P1): Guerriero con seconda classe Stregone di stirpe imperiale, poi Dedizione dello Stregone draconica. `checkPrerequisites` la rifiuta («Not already a member of this class»), quindi si arriva qui solo con una scheda fatta prima di attivare la Doppia Classe, o ignorando l'avviso. In quel caso l'esemplare è quello della classe (vuoto), la casella non c'è e la Dedizione dà solo Intimidazione. Basterebbe usare l'esemplare della classe solo quando la stirpe della classe è draconica, ma dato il prerequisito è un caso limite.

### R8 — cosmetica — Costo del ricalcolo con scelte salvate sulle Dedizioni non curate
`src/utils/featSkillEffects.ts:42-47`.
Sonda P5: livello 8, tre Dedizioni (Psichica, Bardo, Mago) con due scelte salvate ciascuna. `recalculateCharacter` passa da 6,4 a 7,6 ms (+19%), per la scheda «senza il talento» calcolata per ogni Dedizione. Il costo non è percepibile e la scheda «senza» è già condivisa con le concessioni curate: lo segnalo solo per tenerlo d'occhio.

## Visto di passaggio (non rilievi)

- P9: Alkenstar Agent con Underworld e Legal Lore entrambe maestre: la casella sparisce, non resta vuota e «da rispondere». Corretto.
- P10: una vecchia scelta libera salvata in minuscolo (`stealth`) resta selezionata nel menu filtrato.
- Nessun altro lettore di `choiceMap.draconicExemplar` (grep) e nessuna ChoiceSet con flag `exemplar` nei dati: niente collisioni di chiave né etichette doppie.
- `SkillTrainingModal.tsx:56` riceve ora anche «… Lore» dalla specializzazione: lo usa solo come insieme di esclusione, senza effetti visibili.

## Da ricontrollare nel browser

- R1: Strega + Psichica allo stesso livello, nei due ordini. La casella della sostitutiva compare nel piano quando la Psichica viene prima?
- R2: Bardo, seconda casella sola, poi tolta una fonte: la casella vuota rimasta è chiara per il giocatore?

## Non verificato

Suite completa, `tsc -b`, lint, `test:guardie`, build, browser. AoN non consultato, perché JSON e manuali coincidono.

ELENCO COMPLETO: 8
