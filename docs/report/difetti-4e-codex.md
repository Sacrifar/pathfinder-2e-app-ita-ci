# Appartenenza dei talenti agli archetipi

## Esito

**4h2** (`claude/codex-4h`, base `e32d76259`). Corretti i tre difetti delle catene personali. Nessun atteso preesistente cambiato. Nessun commit, push o PR.

**4h** (`claude/codex-4h`). Corretto il seguito personale di un Additional Feat. Nessun atteso esistente cambiato. Nessun commit, push o PR.

Corrette entrambe le regressioni sul ramo `claude/codex-4e2`, senza commit, push o PR. Aggiunte cinque prove. Nessun atteso preesistente modificato.

**4e3** (ramo `claude/correzione-4e3`): corretti i quattro difetti della seconda revisione e il censimento rosso in CI. Nessun atteso preesistente modificato, tranne il numero di letture del censimento. Catalogo ufficiale invariato.

**4e4** (ramo `claude/correzione-4e4`): quattro ritocchi dopo la terza revisione. Nessun atteso preesistente modificato. Catalogo ufficiale invariato.

## File e comportamento

- **4h2.** `dedicationRequirements.archetypesForPick` risolve ciascun requisito al livello della presa, anche per i talenti aggiuntivi senza tratto archetipo. Eliminati il limite a un solo archetipo di `inheritedAdditionalOwner` e la lettura separata di `declaredArchetypes`. Per contare una sola volta, `archetypeDedication` privilegia le appartenenze ordinarie rimaste (Archer per Doppio Filo), poi quelle ereditate. «Rimuovi» fissa le prese da riesaminare e ricalcola le appartenenze sui superstiti dopo ogni perdita. Player Core 2 pp. 173 e 222, Wrestler offre Snagging Strike al 4°. Il JSON lo indica come talento del Guerriero. In posto di classe del Guerriero rimane nativo. Nessuna modifica agli effetti ufficiali.
- Altri lettori controllati: `getSlotFeats`, `isFeatAvailableForCharacter`, `checkSlotFeatPrerequisites`, `getChoiceOptions`, `getUnmetDedicationFeats`, `getEffectiveFeats`, bonus CA dopo ricalcolo, `findIrregularDedications`, `prepareStoredCharacter` e `removeFeat`.

- **4h.** In `dedicationRequirements.ts` solo la catena personale senza Dedizione esplicita né cartella segue la presa aggiuntiva in gioco. `additionalPickOwner` verifica posto, classe e livello anche per il conteggio. `pf2e-loader` fornisce i tratti di classe. Se manca un anello torna la Dedizione d'origine. Player Core 2 p. 173, Additional Feats, attribuisce la presa all'archetipo offerente al livello indicato. Il diario Foundry Mammoth Lord elenca «12th … Trampling Charge», il talento richiede «Cavalier Dedication». La continuità personale segue il brief. Provati il piano al 2° del brief e quello al 4° con Ride del JSON.
- Altri lettori controllati: `archetypeDedication` (conteggio e rimozione), `featAvailability`, `featOffers`, `featChoiceOptions` e `FeatBrowser` passano la scheda. `getUnmetDedicationFeats`, `getFeatsInPlay`, `getSetAsideFeats` e `customEffects` ricevono lo stesso esito. Verificati anche `prepareStoredCharacter`, `applyFeatSelection` e `removeFeat`.

- **4e4, elenchi di classi.** Un elenco senza la parola «Dedication» che contiene una classe («Fighter or Monk») non chiede Dedizioni. Vale anche per le classi del pacchetto, i cui nomi arrivano da `registerDedicationCatalog`. «Celebrity or Dandy» resta un elenco di Dedizioni.
- **4e4, catena.** Prerequisito, appartenenza e catena dei talenti richiesti cercano il nome con la stessa funzione, `currentName`.
- **4e4, condizioni in minuscolo.** «member of the guild and Ghost Dedication» chiede Ghost. La parte si stacca se è minuscola, senza separatori e davanti a un nome che inizia con la maiuscola. Tutto in minuscolo resta intero, come le parti che iniziano con la maiuscola («Elf, Ghost Dedication»). Un testo libero non si valuta come livello o caratteristica e, se non è verificabile, diventa un avviso. «or higher» e «or more» fanno parte della condizione, ma «Double Slice or Greater Ghost Dedication» e «Double Slice and Greater Mercy, …» si separano, perché lì comincia un nome.
- **4e4, talento solo aggiuntivo.** Resta se la Dedizione che rimane lo offre ancora, non è stata presa dopo quella tolta e l'archetipo tolto non lo dichiara. Prima decideva l'ordine delle voci, e con la scheda abbassata al 1° usciva anche quando la Dedizione rimasta era stata presa prima.

- **4e3, posto.** `getPickedFeatSource` registra «class» per un talento personale di categoria `archetype` scelto da un posto di classe. Da «tutti» resta «bonus». Le voci salvate non si convertono.
- **4e3, condizioni prima della Dedizione.** `parseRequirement` stacca talento esistente, competenza anche in elenco, caratteristica e livello. Un nome sconosciuto resta intero. Il requisito di tipo «talento» valuta anche la condizione. Con «or» un talento con il tratto archetype vuole comunque la Dedizione, come «in gioco».
- **4e3, grafie.** Chiave unica `featNameKey` per `getUnmetCustomRequirements` e per l'indice delle Dedizioni. Vince il nome esatto, le lettere accentate e non latine contano.
- **4e3, stesso livello.** `removeDedicationAndArchetypeFeats` riesamina ogni presa che dichiara l'archetipo tolto. Chi ha un'altra Dedizione che lo dichiara resta.
- **4e3, censimento.** `prereqValidator.ts` ha 14 letture di `getActiveFeats`. La nuova passa dalla scheda al livello del posto (`getPrerequisiteCharacter`), provata con una Dedizione pianificata più in alto.

- **4e2, rimozione.** In `removeDedicationAndArchetypeFeats` tolto il controllo unico dei superstiti dopo la sola Dedizione. Si fissano le prese dell'archetipo iniziale, poi si ripete il piano delle concessioni sulle copie originali finché nessuna presa perde l'ultima Dedizione che la dichiara. Una seconda fonte indipendente conserva la presa. I talenti della sola Alter Ego restano nel piano. Player Core 2 p. 219, Social Purview, «You gain that archetype's dedication feat». Firebrands p. 81 e `system.prerequisites` di It Was Me All Along! indicano «Alter Ego Dedication or Vigilante Dedication».

- **4e2, Pacchetto personale.** In `dedicationRequirements.ts` tolti il taglio preventivo su «and» e punto e virgola e il caso speciale per Celebrity e Dandy. Il nome completo prevale sulle alternative abbreviate. `pf2e-loader.ts` fornisce il catalogo corrente anche per copie, avvisi ed effetti in catena. `featOffers.ts` include nel posto di classe anche la categoria archetipo del pacchetto. `prereqValidator.ts` verifica le alternative sul nome attuale, compreso l'eventuale requisito di competenza.
- `src/utils/dedicationRequirements.ts` risolve insieme i nomi richiesti per gli effetti e gli archetipi dichiarati per l'appartenenza. L'ordine è Dedizioni nominate anche abbreviate, cartella con ingresso unico, catena dei talenti, tratto. Ogni ingresso ferma la risalita. La ricerca è memorizzata per catalogo. Il loader mantiene separato l'indice ufficiale. Restano esclusi dagli avvisi i destini mitici e gli ingressi degli oggetti.
- Nel primo intervento (4e1) `src/utils/archetypeDedication.ts` è passato al lettore comune. Rimossi la regex sul prefisso, `namesDedication`, i due indici separati per cartella e nome e la risalita limitata a tre passi. Conservato il parametro posizionale di profondità per compatibilità con i chiamanti a quattro argomenti.
- L'ordine dei livelli decide il conteggio anche in anteprima, a parità vale l'ordine del piano. Le offerte Additional Feats mantengono le regole di posto, classe e livello. Per «Rimuovi» si controllano le Dedizioni del piano dopo la perdita delle concessioni della Dedizione rimossa, compresi i posti gratuiti spenti. Una dichiarazione presente al livello della presa o prima la conserva. La sola offerta aggiuntiva non basta se l'archetipo tolto dichiara il talento (regola completata nel 4e4). I contatori vengono ricostruiti anche senza figli rimossi. Nessuna cancellazione in apertura o al cambio di livello.
- Nel primo intervento (4e1) la coppia Ghoul / Grave Sight è passata da `archetypeDedication.removal.test.ts` a `archetypeMembership.test.ts`, che ne prova la rimozione nei due versi e copre l'intero catalogo.
- Altri lettori controllati: `featAvailability.hasDedicationFor`, `featOffers.additionalOfferFor`, `getSlotFeats`, `checkSlotFeatPrerequisites`, classificazione e ordinamento in `FeatBrowser`, filtro di `featChoiceOptions.getChoiceOptions`, `prereqValidator`, `findIrregularDedications`, `featActions.removeFeat`, `customSlotRemoval`, `grantOwnership`, `prepareStoredCharacter`, `featSlotUsage`, `unmetFeatPrereqs` e l'audit della matrice. Aggiornata la sezione 2.9 di `docs/MAPPA-APP.md`.

### Fonti della regola

Player Core 2 p. 173, Dedication Details, richiede altri due talenti dell'archetipo per completare la Dedizione ordinaria. Knights of Lastwall p. 79 indica per Grave Sight «Lastwall Sentry Dedication» e «Grave Sense». World Guide p. 47 indica per Necromantic Resistance «Lastwall Sentry Dedication». Nei JSON questi dati sono in `system.prerequisites`. La versione con suffisso «(Undead Slayer)» richiede invece «Undead Slayer Dedication». Per Ghost Strike il requisito è «Ghost Hunter Dedication». Le descrizioni riguardano gli effetti, che non sono stati modificati. La priorità fra fonti, la conservazione nel piano e la gestione delle offerte seguono il brief.

## Comandi eseguiti

- **4h2.** Vitest con un solo fork e `--no-cache`. 356 prove verdi in 14 file (incluse `rawFeatsReads`, `featLevelReaders` e 10 sequenze con seme 4202), poi 5.655 in 102 file vicini, 32 saltate in `qaFixtures`. Con `--config vitest.audit.config.ts` e `AUDIT_OUT` in TEMP, matrice 13/13 in 93,61 s, 237 Dedizioni e 2.211 talenti senza anomalie. Totale 6.024 verdi in 117 file.
- **4h2.** Impronta SHA-256 invariata (`33611b13c75b0c3c…`) sulle 6.486 definizioni ufficiali. Requisiti e appartenenze di catalogo, poi disponibilità al 14°, contatori, avvisi, effetti e rimozione di Mammoth Lord su Ladro 20 con Mammoth Lord, Trampling Charge, Wrestler e Snagging Strike. Sonda rimossa. Nessuna variazione alle fixture o alla matrice salvata.
- **4h2.** `npx.cmd tsc -b` verde spostando solo la cache in TEMP dopo EPERM in `node_modules/.tmp` e richiesta di accesso non riuscita. Configurazione temporanea rimossa. `npx.cmd eslint` sui tre file TypeScript senza errori o avvisi. `git diff --check` pulito.

Un comando di verifica alla volta. Per Vitest `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`, dopo il primo giro anche `--silent --no-cache`.

- **4h.** Vitest in quattro gruppi disgiunti, 7.717 prove verdi in 193 file (1.444 + 2.276 + 497 + 3.500), 32 saltate in `qaFixtures`. Inclusi `dedizioneTolta`, `rawFeatsReads` e `featLevelReaders`. Matrice con `vitest.audit.config.ts` e `AUDIT_OUT` in TEMP, 13/13 in 104,95 s, 237 Dedizioni e 2.211 talenti senza anomalie.
- **4h.** Identica impronta SHA-256 prima e dopo (`5602f6bae69064ba…`) sulle 6.486 definizioni ufficiali. Confrontati requisiti e appartenenze ordinate, poi disponibilità al 14°, avvisi, prese in gioco, conteggi e rimozione sul Ladro 20 con Mammoth Lord 4 e Trampling Charge 12. Sonda rimossa.
- **4h.** `npx.cmd tsc -b` verde con la sola cache spostata in TEMP dopo EPERM in `node_modules/.tmp`. Configurazione temporanea rimossa. ESLint sugli otto file TypeScript, zero errori e cinque avvisi preesistenti per `any` in `pf2e-loader` e `featChoiceOptions`.
- **4h.** Isolati `gameDataModuleScan` e `gameDataStore.loader`, 3/3. `git diff --check` pulito. `check:delegato --no-tsc` con `VITEST_MAX_FORKS=1` rosso nei due comandi Vitest. Riprodotto EPERM scrivendo `node_modules/.vite/vitest/results.json`. Con `--no-cache` passano le fixture QA e tutti i 14 file vicini (366 prove ripetute, già conteggiate sopra). Verdi gli altri controlli dello script.

- 4e4, stesso comando su 98 file (gli stessi del 4e3, più `archetypeDedication*`, selettore reale, loader e altri lettori delle stesse funzioni). 2.204 prove verdi. Matrice 13/13 in 207 s. Catalogo, zero differenze su 6.486 definizioni. `gameDataModuleScan` e `gameDataStore.loader` con la configurazione isolata. `check:delegato` senza `--audit`, con `VITEST_MAX_FORKS=1`.
- 4e3, stesso comando su 65 file (archetipi, offerte e posti, prerequisiti, Pacchetto personale, concessioni, censimenti, `piano.test.ts` del banco). 1.526 prove verdi. Matrice 13/13 in 218 s con `AUDIT_OUT` in TEMP. Catalogo a confronto con la base, zero differenze su 6.486 definizioni. `check:delegato` senza `--audit`, con `VITEST_MAX_FORKS=1`.
- 4e2, `node node_modules/vitest/vitest.mjs run` con configurazione normale in cinque gruppi disgiunti. 200 file verdi, 7.416 prove superate e 32 saltate. Dedizioni e offerte 949 in 54 file, prerequisiti e scelte 1.122 in 62, rimozioni, copie e concessioni 1.381 in 54, componenti 304 in 27, controlli finali 3.660 in 3 (`eccezioni.test.ts` 170, `rawFeatsReads.audit.test.ts` 11, `qaFixtures.test.ts` 3.479 e 32 saltate).
- 4e2, confronto temporaneo delle liste ordinate di `getRequiredDedications` e `declaredArchetypes` con il codice iniziale. Zero differenze su 6.486 definizioni ufficiali. Sonda rimossa.
- 4e2, `node node_modules/vitest/vitest.mjs run --config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts` 13/13 in 114,03 s. Dopo EPERM sul JSON in `audit-out`, ripetuto con `AUDIT_OUT` in TEMP. Matrice invariata, 237 archetipi con Dedizione e 2.211 talenti senza anomalie.
- `npx.cmd eslint` sui sei file TypeScript modificati, zero errori e tre avvisi preesistenti per `any` in `pf2e-loader.ts` (505, 682, 778). `git diff --check` pulito.
- 4e2, `npx.cmd tsc -b` verde dopo ogni punto con configurazione temporanea che estende quella del progetto e sposta la sola cache in TEMP per EPERM su `node_modules/.tmp`.
- test:guardie: non eseguito per istruzione del brief.

### Tempi prima e dopo il primo intervento (4e1)

Guerriero 20 con Ghost 2, Ghost Hunter 4 e Ghost Strike 8. Su dati caldi, 15 chiamate di riscaldamento e 7 serie da 30, mediana dei tempi medi per chiamata. Misura locale indicativa, sonda rimossa. L'elenco usa `getSlotFeats(getFeats(), …)` nel posto di archetipo di 4°, senza rendering.

| Operazione | Prima | Dopo |
|---|---:|---:|
| `recalculateCharacter` | 3,38 ms | 2,84 ms |
| `getSlotFeats` | 37,99 ms | 10,71 ms |

### Differenze in docs/audit/archetype-testmatrix.md nel primo intervento (4e1)

La matrice sceglie un gruppo per ogni talento. Cambiano 29 conteggi e sparisce il gruppo residuo di quattro talenti condivisi. Invariati esiti e totale.

(senza-dedizione:shared-archetype-feats) 4 → gruppo eliminato, Acrobat 10 → 16, Archaeologist 7 → 6, Cavalier 23 → 22, Celebrity 11 → 14, Dandy 19 → 17, Familiar Master 13 → 6, Ghost 22 → 13, Ghost Eater 1 → 4, Ghost Hunter 1 → 6, Ghoul 18 → 17, Gladiator 11 → 8, Guardian 8 → 7, Halcyon Speaker 1 → 16, Jalmeri Heavenseeker 1 → 7, Knight Vigilant 20 → 21, Lastwall Sentry 24 → 25, Magaambyan Attendant 34 → 19, Mind Smith 10 → 11, Pathfinder Agent 29 → 24, Psychic 10 → 7, Psychic Duelist 1 → 4, Scion of Domora 1 → 8, Sentinel 5 → 4, Snarecrafter 16 → 11, Starlit Sentinel 5 → 6, Student of Perfection 14 → 8, Trapsmith 1 → 6, Undead Master 2 → 3, Venture-Gossip 1 → 7.

## Test visti rossi prima del fix

**4h2**, `archetypeMembership.test.ts`. Rosse sulla base le cinque prove deterministiche (Doppio Filo e Dandy, Rimuovi con Archer, Sneak Attacker e Cavalier, Snagging Strike) e la catena casuale (seme 4202, caso minimo Wrestler e Mammoth Lord, dopo aver corretto import e attesa di fast-check). Nel giro di critica ho corretto un atteso della sola prova casuale nuova. Archer’s Aim dichiara Archer anche dopo la rimozione della Dedizione. Il test distingue l’appartenenza di catalogo dal possesso e verifica di nuovo la disponibilità a ogni passaggio.

4h, `archetypeMembership.test.ts`, «catena personale dopo un Additional Feat». Tre prove rosse sulla base (classe, archetipo, modifica del pacchetto). Offerta rifiutata, due avvisi Cavalier, bonus CA assente, contatore 2 anziché 4 e due prese rimaste alla rimozione. Alla revisione una quarta prova rossa per anteprima e scelte filtrate. Già verde la rimozione e il reinserimento della Carica dopo il primo intervento. Per la sospensione si spegne Archetipo Gratuito, perché il ricalcolo elimina un conflitto di posto simulato senza la relativa Dedizione obbligatoria.

4e4, tutti in `archetypeMembership.test.ts`

- Elenchi di classi: nove su nove, sospesi e con Dedizioni inventate.
- Catena: sei grafie del talento richiesto e una catena di due passi. Con «Cool Move» scritto giusto mancava solo il secondo passo.
- Condizioni in minuscolo: visti rossi i primi tre dei sei requisiti nuovi, gli altri passano dalla stessa lettura.
- Talento solo aggiuntivo: 144 confronti, a pari livello o con la scheda al 1°.
- Dedizioni personali «Greater …», «Higher …», «More …», «Better …» e «Above …» dopo una condizione (ricontrollo del revisore): cinque prove rosse su cinque. Già corretti la virgola e «Ghost Dedication or Greater Ghost Dedication».
- Giro di critica sui quattro ritocchi insieme, tre semi (2026, 77, 412) e un controllo scritto a parte: 5.188 requisiti, 7.500 nomi cancellati, 4.497 elenchi, 11.040 rimozioni con talenti aggiuntivi per seme, 54.085 rimozioni su 18.000 piani. Zero differenze a fine lavoro. Ha trovato due difetti del rimedio, visti rossi e corretti: «4th level or higher; level 21; Ghost Dedication» sempre soddisfatto e «The sword and Ghost Dedication», cancellata, letta come Ghost.

4e3

- `customArchetypeSlot.test.ts`: tre rosse su quattro, una per posto (classe, Archetipo Gratuito, seconda classe). In `CharacterSheetPage.featActions.dom.test.tsx` due rosse, tipo automatico e «archetipo», dal selettore reale.
- `archetypeMembership.test.ts`, condizioni prima della Dedizione: dodici requisiti liberi su quattordici, il requisito di tipo «talento», la parte non riconoscibile e il nome personale che contiene una condizione. Già corretti «expert in Stealth, Ghost Dedication» e «expert in Stealth or Warfare Lore; Ghost Dedication».
- Grafie: undici rosse su dodici, già corretta «Ghost Dedication.». Aggiunti dopo la correzione «Double Slice or Ghost-Dedication» e il nome accentato, quest'ultimo visto rosso nella prova casuale.
- Stesso livello: rosse tutte le disposizioni con Alter Ego prima di Vigilante, slug e ID Foundry.
- `featLevelReaders.audit.test.ts`: 14 letture contro 13. La prova sulla Dedizione pianificata più in alto era già verde: è una guardia.
- Giro di critica con nomi e piani casuali e un controllo scritto a parte: 3.591 requisiti e 36.010 rimozioni su 12.000 piani (semi 2026 e 77), in tre ordini ciascuna, zero differenze sul codice consegnato. Trovati e corretti i nomi accentati con segni diversi e la lettura esponenziale di requisiti molto lunghi. Prova rimossa.

4e2 in `archetypeMembership.test.ts`

- «tolta Vigilante, It Was Me All Along! segue Alter Ego concessa da Social Purview» e «riesamina anche le Dedizioni concesse da una presa condivisa che esce al passaggio successivo». Restavano rispettivamente It Was Me All Along! e tre righe della catena sintetica.
- «Bash Twice e la sua catena seguono la Dedizione anche cambiando pacchetto a scheda aperta» e «nomi composti, requisiti misti e alternative anche sulle copie del selettore». Conteggio 1 invece di 3, nome troncato, elenco e rimozione errati. Provati slug e ID Foundry nelle alternative, ID `custom:` per le voci personali, riapertura, 20 → 1 → 20, rinomina e rimozione a scheda aperta.
- Giro di critica, «una Dedizione rimossa dal pacchetto non viene sostituita da un suo suffisso ufficiale». Ghost attivava il talento di Sword and Ghost dopo la rimozione della definizione. Corretto. Il confronto ufficiale ha anche rilevato tre abbreviazioni di classe da conservare, ora identiche alla base.

`src/utils/archetypeMembership.test.ts` sulla base, 19 rossi e 3 verdi su 22 in 24,89 s.

- «tolta … resta il talento di …» per Ghost Strike, Dualistic Synergy, Guardian's Embrace, Recycled Cogwheels, Grave Sight e Necromantic Resistance, inclusa la disponibilità con la sola Dedizione sbagliata.
- «con … da completare il selettore non anticipa la Dedizione di …» per Psychic Duelist e Halcyon Speaker. «Le scelte filtrate per Ghost escludono Ghost Strike».
- «Riapertura corregge il conteggio e l’avviso» e «al 1° conserva Skill Mastery».
- «Contano … una volta e lo perdono solo all’ultima rimozione» per Perfect Pitch, Tempo Shift, Skill Mastery, Evasiveness, Storyteller's Mask e More Real Than Real, con entrambi gli ordini di presa e rimozione.
- «Pacchetto personale» e «catalogo completo». Già verdi la versione di Undead Slayer, la Dedizione successiva alla presa e l'assenza dell'avviso per Echoing Fury.

## Differenze sul catalogo nel primo intervento (4e1)

82 definizioni. In ciascuna riga i talenti passano dall'insieme di archetipi della prima colonna a quello della seconda. Confronto di tutte le coppie con `allowAdditional=false`, ricavando le attese dai nomi delle voci d'ingresso, dai requisiti e dalle cartelle del catalogo, senza usare il lettore di produzione. Le offerte Additional Feats restano separate. Un talento già assegnato ai due archetipi corretti, come Skill Mastery, cambia comportamento alla rimozione ma non compare nella tabella.

| Prima | Dopo | Talenti |
|---|---|---|
| ghost, ghost eater | ghost eater | Ghost Eater Dedication, Reach Beyond, Disrupting Strikes, Cross the Threshold |
| ghost, ghost hunter | ghost hunter | Ghost Hunter Dedication, Grave's Voice, Investigate Haunting, Spirit Spells, Ghost Strike, Peer Beyond |
| — | sanguimancer | Sanguimancer Dedication |
| aldori duelist, duelist | aldori duelist | Duelist's Edge, Duelist's Form |
| snarecrafter, trapsmith | trapsmith | Gear Gnash, Trapsmith Dedication, Propeller Attachment, Recycled Cogwheels, Repurposed Parts, Finessed Features |
| ghost, mind smith | mind smith | Ghost Blade |
| jalmeri heavenseeker, student of perfection | jalmeri heavenseeker | Jalmeri Heavenseeker Dedication, Heaven's Thunder, Sky and Heaven Stance, Skyseeker, Steal the Sky, Speaking Sky, Cross the Final Horizon |
| lastwall sentry, undead slayer | lastwall sentry | Necromantic Resistance, Necromantic Tenacity, Withstand Death |
| psychic, psychic duelist | psychic duelist | Psychic Duelist Dedication, Duel Spell Advantage, Supreme Psychic Center, Instigate Psychic Duel |
| familiar master, scion of domora | scion of domora | Scion of Domora Dedication, Guided Skill, Spiritual Strike, Invigorating Breath, Spiritual Flurry, Spiritual Aid, Spirit Guide Form |
| pathfinder agent, venture-gossip | venture-gossip | Venture-Gossip Dedication, Hey! Over Here!, Verbose Distraction, A Little Bird Told Me..., Define “Report”, Catch and Kill, Muckraking |
| archaeologist, pathfinder agent | pathfinder agent | Archaeologist's Warning |
| halcyon speaker, magaambyan attendant | halcyon speaker | Halcyon Speaker Dedication, Dualistic Synergy, Persistent Creation, Halcyon Spellcasting Initiate, Shared Synergy, Charged Creation, Flexible Halcyon Spellcasting, Halcyon Spellcasting Adept, Shattered Sacrament, Speak for the Gravelands, Fulminating Synergy, Vellumis Excision, Halcyon Spellcasting Sage, Tripartite Omen, Synergistic Spell, Vigil's Palisades |
| guardian, undead master | undead master | Guardian Ghosts |
| familiar master, guardian, scion of domora | scion of domora | Guardian's Embrace |
| cultivator, ghost | cultivator | Ghost-Path Epiphany, The Bitter Scholar's Promotion |
| ghoul, lastwall sentry | lastwall sentry | Grave Sight |
| cavalier, knight vigilant | knight vigilant | Stalwart Standard |
| — | acrobat, celebrity, dandy, gladiator | Operatic Adventurer, Costume Change, More Real Than Real |
| dandy | celebrity, dandy | Perfect Pitch |
| dandy | acrobat, dandy | Fit for the Role |
| gladiator | celebrity, gladiator | It's Not Over |
| sentinel, starlit sentinel | starlit sentinel | Sentinel's Orbit |
| gladiator | acrobat, gladiator | Tempo Shift, Fight Choreography |
| — | celebrity, dandy | Tragic Lament |
| clockwork reanimator, zombie | clockwork reanimator | Zombie Horde |

## Checklist

1. **Test rosso prima del fix**. Sì per le regressioni sopra. I tre controlli di conservazione erano già verdi.
2. **Stringhe in entrambe le lingue**. Non applicabile, nessuna nuova stringa UI.
3. **Nomi inglesi nell'interfaccia italiana**. Non applicabile, nessuna nuova etichetta.
4. **Slug e _id**. Sì, anche Guardian's Embrace e Storyteller's Mask.
5. **Livello**. Sì, 20 → 1 → 20, presa precedente, contemporanea o successiva alla Dedizione.
6. **Righe inerti nel pannello situazionale**. Non applicabile, nessuna riga aggiunta.
7. **Dati calcolati nell'inventario**. Non applicabile.
8. **Desktop e mobile**. Logica condivisa, test di elenco e del selettore DOM. Nessun browser.
9. **Doppia applicazione**. Sì, conteggio singolo con due Dedizioni e trasferimento alla seconda. Form Lock e Trampling Charge coperti.
10. **Corrispondenza tra report e codice**. Sì, confronto del diff e degli esiti Vitest.
11. **Regola dal manuale**. Sì, riferimenti sopra. Nessun effetto di gioco implementato.
12. **Giro di critica**. Sì. Fallivano il posto spento al 10° che cancellava Skill Mastery dell'8°, l'anteprima con chiavi salvate al contrario e il requisito del Pacchetto personale dopo punto e virgola. Corrette tutte e tre le regressioni. Già verde la sequenza Rimuovi dalla riga al 1°, riapertura, ritorno al 20° con l'altra Dedizione allo stesso livello del talento.
13. **Estensione ad altri talenti**. Sì, elenco completo delle differenze di appartenenza nella tabella. Verifica automatica sui dati dichiarativi, nessun intervento sugli effetti dei singoli talenti.
14. **Test dell'area**. Verifiche mirate elencate sopra.
15. **Lettori dello stesso dato**. Sì, elenco nella sezione File e comportamento.
16. **Collisioni e doppioni**. Sì, prove su copie, concessioni, due versioni di Necromantic Resistance e Pacchetto personale. Nessuna modifica alle chiavi salvate.

## Da ricontrollare nel browser

Nessuna modifica di layout. Il selettore è stato verificato con i test di elenco e DOM, senza sessione manuale.

## Non verificato

- **4h2.** Come da brief, nessuna suite completa, `test:guardie`, banco o CI. Nessun browser manuale. Controlli mirati eseguiti separatamente perché `check:delegato` imposta fino a tre fork per i file vicini. Il confronto del catalogo usa il piano descritto sopra e non esaurisce tutte le combinazioni di personaggi.

- **4h.** Nessun browser manuale, suite completa, `test:guardie`, banco o CI. Le verifiche della scheda e dei selettori sono automatiche.

- **4e2.** Nessuna suite completa, CI, giro del banco, build o altro audit oltre a quelli del brief. Nessun `check:delegato` perché lo script imposta fino a tre fork per i file vicini. Eseguiti separatamente i controlli mirati, inclusa `qaFixtures.test.ts`, con un fork.

## Decisioni richieste

Nessuna aperta. Nella consegna precedente sono stati riallineati i soli contatori di due fixture, con l'autorizzazione del coordinatore e il generatore di `qaFixtures.test.ts`.

- `FT3-guerriero-spirit-guide-form-L14.json`: Familiar Master 2 → 1, Scion of Domora 1 → 2. Spirit Guide Form richiede la Dedizione di Scion of Domora.
- `I8d-gladiatore-opera-L12.json`: Gladiator 1 → 2. Operatic Adventurer nomina anche Gladiator.

## Candidato strumento

Lezione nuova in `docs/lezioni/test-tipi-lint.md` per `npx.cmd`, `AUDIT_OUT` e cache TypeScript in TEMP.

Il confronto della matrice per gruppo non mostra tutte le appartenenze multiple. Il nuovo test di catalogo confronta invece ogni coppia talento e archetipo. Per le fixture si potrebbe mostrare a parte la differenza dei soli contatori derivati.
