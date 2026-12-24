# Appartenenza dei talenti agli archetipi

## Esito

Implementato sul ramo `claude/codex-4e1`, senza commit, push o PR. Tutte le 25 nuove prove sono verdi. Restano quattro confronti rossi in due fixture storiche, più due file di test e il controllo tipi bloccati dalla dipendenza mancante `fast-check`.

## File e comportamento

- `src/utils/dedicationRequirements.ts` risolve insieme i nomi richiesti per gli effetti e gli archetipi dichiarati per l'appartenenza. L'ordine è Dedizioni nominate anche abbreviate, cartella con ingresso unico, catena dei talenti, tratto. Ogni ingresso ferma la risalita. La ricerca è memorizzata per catalogo, compreso quello aggiornato dal Pacchetto personale. Il loader continua a indicizzare per l'avviso solo i talenti ufficiali col tratto archetipo. Restano esclusi i destini mitici e gli ingressi degli oggetti.
- `src/utils/archetypeDedication.ts` usa il lettore comune. Rimossi la regex sul prefisso, `namesDedication`, i due indici separati per cartella e nome e la risalita limitata a tre passi. Conservato il parametro posizionale di profondità per compatibilità con i chiamanti a quattro argomenti. Sui due moduli di produzione il diff è di 132 righe aggiunte e 180 tolte, saldo −48.
- L'ordine dei livelli decide il conteggio anche in anteprima, a parità vale l'ordine del piano. Le offerte Additional Feats mantengono le regole di posto, classe e livello. Per «Rimuovi» si controllano le Dedizioni del piano dopo la perdita delle concessioni della Dedizione rimossa, compresi i posti gratuiti spenti. Una dichiarazione presente al livello della presa o prima la conserva. La sola offerta aggiuntiva non basta. I contatori vengono ricostruiti anche senza figli rimossi. Nessuna cancellazione in apertura o al cambio di livello.
- `src/utils/archetypeDedication.removal.test.ts` perde solo la coppia Ghoul / Grave Sight. `src/utils/archetypeMembership.test.ts` ne prova a parte la rimozione nei due versi e copre l'intero catalogo. Aggiornata la sezione 2.9 di `docs/MAPPA-APP.md` e lasciata la matrice rigenerata dall'audit.
- Altri lettori controllati: `featAvailability.hasDedicationFor`, `featOffers.additionalOfferFor`, `getSlotFeats`, `checkSlotFeatPrerequisites`, classificazione e ordinamento in `FeatBrowser`, filtro di `featChoiceOptions.getChoiceOptions`, `prereqValidator`, `findIrregularDedications`, `featActions.removeFeat`, `customSlotRemoval`, `grantOwnership`, `prepareStoredCharacter`, `featSlotUsage`, `unmetFeatPrereqs` e l'audit della matrice. I lettori usano la funzione corretta o la stessa indicizzazione senza modifiche ai componenti.

### Fonti della regola

Player Core 2 p. 173, Dedication Details, richiede altri due talenti dell'archetipo per completare la Dedizione ordinaria. Knights of Lastwall p. 79 indica per Grave Sight «Lastwall Sentry Dedication» e «Grave Sense». World Guide p. 47 indica per Necromantic Resistance «Lastwall Sentry Dedication». Nei JSON questi dati sono in `system.prerequisites`. La versione con suffisso «(Undead Slayer)» richiede invece «Undead Slayer Dedication». Per Ghost Strike il requisito è «Ghost Hunter Dedication». Le descrizioni riguardano gli effetti, che non sono stati modificati. La priorità fra fonti, la conservazione nel piano e la gestione delle offerte seguono il brief.

## Comandi eseguiti

Un comando di verifica alla volta. Per Vitest `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`, dopo il primo giro anche `--silent --no-cache`.

- Base, `npm test -- --run --config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts` con generazione dati invariata. 13/13 in 119,94 s, matrice invariata, correzione di Form Lock già presente. Uscita 1 dopo i test per EPERM su `node_modules/.vite/vitest/results.json`.
- Dopo il primo intervento, 53/59 nei tre file mirati. Il talento rimaneva ma senza concessioni da rimuovere mancava il trasferimento del conteggio. Dopo la correzione, 200/200 su 10 file. Dopo il giro di critica, 96/96 su 4 file.
- Finale, `node node_modules/vitest/vitest.mjs run` con configurazione normale e 169 file mirati (Dedizioni, archetipi, selettore anche DOM, offerte, prerequisiti, rimozioni, copie, concessioni, fixture e guardie richieste). 166 file verdi, 7.255 prove superate, 4 fallite e 32 saltate in 248,76 s. Incluse `rawFeatsReads.audit.test.ts` 11/11, `eccezioni.test.ts` 170/170, `archetypeMembership.test.ts` 25/25, `formLock.test.ts` 5/5, `featOffers.test.ts` 11/11 e `FeatBrowserAdditionalFeats.test.tsx` 5/5. Altri 14 file trovati dai nomi dei talenti, 313/313 in 22,42 s. Totale dei due giri disgiunti 7.568 verdi.
- Finale, `node node_modules/vitest/vitest.mjs run --config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts` 13/13 in 90,49 s, uscita 0. I 237 archetipi con Dedizione e i 2.211 talenti rimangono tutti senza anomalie.
- `npx tsc -b` ha segnalato anche EPERM per la cache. Ripetuto con configurazione temporanea che estende quella del progetto e sposta la sola cache in TEMP. Restano 11 errori in `RestModal.risorse.dom.test.tsx`, `__fixtures__/sequenzeCasuali.ts`, `copieConcessioni.test.ts` e `grantOwnership.sequenze.test.ts` per il modulo mancante e i relativi tipi. Nessun errore nei file toccati.
- `npx eslint` sui quattro file TypeScript modificati o nuovi, uscita 0. `git diff --check` pulito.
- test:guardie: non eseguito per istruzione del brief.

### Tempi prima e dopo

Guerriero 20 con Ghost 2, Ghost Hunter 4 e Ghost Strike 8. Su dati caldi, 15 chiamate di riscaldamento e 7 serie da 30, mediana dei tempi medi per chiamata. Misura locale indicativa, sonda rimossa. L'elenco usa `getSlotFeats(getFeats(), …)` nel posto di archetipo di 4°, senza rendering.

| Operazione | Prima | Dopo |
|---|---:|---:|
| `recalculateCharacter` | 3,38 ms | 2,84 ms |
| `getSlotFeats` | 37,99 ms | 10,71 ms |

### Differenze in docs/audit/archetype-testmatrix.md

La matrice sceglie un gruppo per ogni talento. Cambiano 29 conteggi e sparisce il gruppo residuo di quattro talenti condivisi. Invariati esiti e totale.

(senza-dedizione:shared-archetype-feats) 4 → gruppo eliminato, Acrobat 10 → 16, Archaeologist 7 → 6, Cavalier 23 → 22, Celebrity 11 → 14, Dandy 19 → 17, Familiar Master 13 → 6, Ghost 22 → 13, Ghost Eater 1 → 4, Ghost Hunter 1 → 6, Ghoul 18 → 17, Gladiator 11 → 8, Guardian 8 → 7, Halcyon Speaker 1 → 16, Jalmeri Heavenseeker 1 → 7, Knight Vigilant 20 → 21, Lastwall Sentry 24 → 25, Magaambyan Attendant 34 → 19, Mind Smith 10 → 11, Pathfinder Agent 29 → 24, Psychic 10 → 7, Psychic Duelist 1 → 4, Scion of Domora 1 → 8, Sentinel 5 → 4, Snarecrafter 16 → 11, Starlit Sentinel 5 → 6, Student of Perfection 14 → 8, Trapsmith 1 → 6, Undead Master 2 → 3, Venture-Gossip 1 → 7.

## Test visti rossi prima del fix

`src/utils/archetypeMembership.test.ts` sulla base, 19 rossi e 3 verdi su 22 in 24,89 s.

- «tolta … resta il talento di …» per Ghost Strike, Dualistic Synergy, Guardian's Embrace, Recycled Cogwheels, Grave Sight e Necromantic Resistance, inclusa la disponibilità con la sola Dedizione sbagliata.
- «con … da completare il selettore non anticipa la Dedizione di …» per Psychic Duelist e Halcyon Speaker. «Le scelte filtrate per Ghost escludono Ghost Strike».
- «Riapertura corregge il conteggio e l’avviso» e «al 1° conserva Skill Mastery».
- «Contano … una volta e lo perdono solo all’ultima rimozione» per Perfect Pitch, Tempo Shift, Skill Mastery, Evasiveness, Storyteller's Mask e More Real Than Real, con entrambi gli ordini di presa e rimozione.
- «Pacchetto personale» e «catalogo completo». Già verdi la versione di Undead Slayer, la Dedizione successiva alla presa e l'assenza dell'avviso per Echoing Fury.

## Differenze sul catalogo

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
14. **Test dell'area**. Parziale, vedere sotto i due file non caricati e i quattro confronti rossi.
15. **Lettori dello stesso dato**. Sì, elenco nella sezione File e comportamento.
16. **Collisioni e doppioni**. Sì, prove su copie, concessioni, due versioni di Necromantic Resistance e Pacchetto personale. Nessuna modifica alle chiavi salvate.

## Da ricontrollare nel browser

Nessuna modifica di layout. Il selettore è stato verificato con i test di elenco e DOM, senza sessione manuale.

## Non verificato

- `copieConcessioni.test.ts` e `grantOwnership.sequenze.test.ts` non si caricano. Mancano `fast-check@5.0.1` e `pure-rand@8.4.2` in node_modules. La sandbox nega la cache e l'accesso a npm. Il tentativo di ottenere l'autorizzazione per l'installazione senza salvataggio dei manifesti è fallito con «approval request failed».
- Nessuna suite completa, CI, giro del banco, build o altro audit oltre a quelli del brief. Nessun `check:delegato` perché lo script imposta fino a tre fork per i file vicini. Eseguiti separatamente i controlli mirati, inclusa `qaFixtures.test.ts`, con un fork.

## Decisioni richieste

Nessuna aperta. Le due fixture di `scripts/qa/fixtures` lasciate rosse sono state riallineate dopo la consegna, con l'autorizzazione del coordinatore e col generatore di `qaFixtures.test.ts`. Cambiano solo i conteggi salvati.

- `FT3-guerriero-spirit-guide-form-L14.json`: Familiar Master 2 → 1, Scion of Domora 1 → 2. Spirit Guide Form richiede la Dedizione di Scion of Domora.
- `I8d-gladiatore-opera-L12.json`: Gladiator 1 → 2. Operatic Adventurer nomina anche Gladiator.

Dopo il riallineamento sono verdi `qaFixtures.test.ts` e i due file che qui sopra risultano non caricati, `copieConcessioni.test.ts` e `grantOwnership.sequenze.test.ts`: 3.548 prove superate e 32 saltate, un fork. Questo supera i rossi e i blocchi di questi file citati in «Esito», «Checklist» e «Non verificato».

## Candidato strumento

Il confronto della matrice per gruppo non mostra tutte le appartenenze multiple. Il nuovo test di catalogo confronta invece ogni coppia talento e archetipo. Per le fixture si potrebbe mostrare a parte la differenza dei soli contatori derivati.
