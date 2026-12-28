# Testi italiani delle creature: divisione in 6 lotti (18 sotto-lotti)

Branch `claude/testi-creature-1-11172a`, da `lavoro/migliorie-6` (fc9f38cc0). **I lotti 2-6 partono dal commit di questa divisione** (o dal branch base dopo il suo merge): le tabelle, le guardie e gli script nascono qui.

## Conteggio (2026-12-06, 6.121 creature dell'archivio GM)

Misura con le funzioni di resa vere dell'app (`foundryCreatureToGMMonster`, `actionTextFamilyIt`, `summonTextIt`, `creatureDescriptionIt`) dopo `loadContentTranslations()` e `loadSummonTexts()`. «Mancante» = la resa restituisce ancora l'inglese. Un testo identico già tradotto altrove, o reso a regola, non conta; un testo usato da più creature conta una volta.

| Cosa | Distinti mancanti | Parole | Caratteri inglesi |
|---|---|---|---|
| **Descrizioni** (`monster.description`) | **3.776** (su 4.607 creature con descrizione; 406 sono condivise da più creature) | **542.209** | 3.379.104 |
| Testi di capacità | **33** | 2.110 | 12.179 |
| Nomi di capacità dei 33 testi, senza resa | 23 distinti | — | — |

- **I testi di capacità sono quasi finiti**: la tranche 1 (T1-T15) e la tranche 2 (l01-l76) hanno chiuso tutto ciò che aveva già il nome italiano. Restano 33 testi, di 45 creature di bestiari e avventure, 32 con il nome della capacità ancora inglese («Battle Reek», «Berserk», «Overclock», «Isqulugia»…): il sotto-lotto che li contiene traduce anche il nome (campo `names` del file).
- **Il grosso sono le descrizioni**: Monster Core 1 e 2 (nessuna descrizione tradotta: i lotti DM1-DM18 del piano non sono mai partiti) e tutti i bestiari e le avventure. Sono già tradotte solo le 74 di `d01`.
- 382 delle 3.776 descrizioni contengono misure imperiali (feet, pounds, miles…): vanno convertite (guardia `creatureTextGuards`).
- Nessuna descrizione ha markup residuo (`@UUID`, `<p>`…): il convertitore le dà già in chiaro.

## Criterio di divisione

**Il bestiario/avventura (`pack` Foundry) della creatura**, non l'iniziale del nome come per i nomi:
- chi traduce un'avventura tiene gli stessi nomi di PNG, luoghi e organizzazioni per tutte le sue descrizioni (sono quasi tutte «uniche» e piene di nomi propri);
- i nomi delle creature sono già decisi nelle tabelle `creature-names`, quindi la coerenza delle famiglie non dipende dal lotto;
- bilancia bene: 6 lotti di 85.000-96.000 parole (±6 %), ciascuno in 3 sotto-lotti di 28.000-34.000.

Regole (`src/utils/creatureTextLots.ts`, foglia senza import):
1. `CREATURE_TEXT_LOT_PACKS`: i pack di ogni lotto, nell'ordine di lavoro. Un pack nuovo nei dati e non in tabella rompe la guardia: va aggiunto qui (e il report aggiornato).
2. Ordine dentro il lotto: pack della tabella, poi livello, poi nome.
3. **Un testo usato da creature di lotti diversi va al lotto più basso** (la prima creatura in quell'ordine): è l'unico posto dove si traduce, mai due volte.
4. **Sotto-lotti a, b, c**: intervalli di (pack, livello) fissi, `CREATURE_TEXT_SUBLOT_STARTS` (inizio di b e c). Non dipendono da quanto è già tradotto: il sotto-lotto di una descrizione non cambia mai.

## I 18 sotto-lotti

I conteggi sono quelli **ancora da tradurre** (le descrizioni già in `d01`, come le 19 del sotto-lotto 1a, non sono comprese); le parole sono pezzi separati da spazi.

| Lotto | Cosa contiene | Sotto-lotto | Inizia da | Descrizioni | Parole | Caratteri | Testi di capacità |
|---|---|---|---|---|---|---|---|
| **1** | Monster Core 1, Dark Archive, War of Immortals, Battlecry!, blog, one-shot, NPC Gallery | 1a | Monster Core liv. −1 | 152 | 28.990 | 181.000 | 0 |
| | | 1b | Monster Core liv. 4 | 148 | 33.099 | 205.385 | 0 |
| | | 1c | Monster Core liv. 9 | 207 | 33.754 | 209.477 | 1 (273 parole) |
| **2** | Monster Core 2, Bestiary | 2a | Monster Core 2 liv. −1 | 149 | 29.466 | 182.745 | 0 |
| | | 2b | Monster Core 2 liv. 5 | 210 | 32.931 | 206.927 | 0 |
| | | 2c | Monster Core 2 liv. 18 | 125 | 30.890 | 191.503 | 2 (124 parole) |
| **3** | Bestiary 2 e 3, NPC Core, Howl of the Wild, PFS stagioni 1, 2, 7 | 3a | Bestiary 2 | 191 | 30.289 | 187.954 | 1 (92) |
| | | 3b | Bestiary 3 liv. 3 | 194 | 30.636 | 192.392 | 2 (143) |
| | | 3c | NPC Core liv. 2 | 347 | 29.493 | 184.591 | 3 (161) |
| **4** | Lost Omens, Book of the Dead, Rage of Elements, Gatewalkers, Myth-Speaker, Curtain Call, PFS stagioni 4 e 5 | 4a | Lost Omens | 169 | 30.221 | 186.866 | 2 (175) |
| | | 4b | Book of the Dead liv. 9 | 170 | 29.064 | 180.926 | 1 (72) |
| | | 4c | Myth-Speaker liv. 4 | 205 | 30.488 | 190.080 | 4 (195) |
| **5** | Kingmaker, Season of Ghosts, Blood Lords, Extinction Curse, Stolen Fate, Abomination Vaults, Strength of Thousands, Sky King's Tomb, Revenge of the Runelords | 5a | Kingmaker | 194 | 29.242 | 178.562 | 0 |
| | | 5b | Season of Ghosts liv. 13 | 294 | 28.644 | 179.904 | 4 (122) |
| | | 5c | Abomination Vaults liv. 6 | 226 | 29.891 | 188.419 | 3 (108) |
| **6** | le altre avventure (Wardens of Wildwood, Shades of Blood, Spore War, Fists of the Ruby Phoenix, Outlaws of Alkenstar, Age of Ashes, …), PFS stagioni 3 e 6 | 6a | Wardens of Wildwood | 268 | 28.345 | 179.322 | 4 (279) |
| | | 6b | Outlaws of Alkenstar liv. 1 | 271 | 28.426 | 176.122 | 5 (274) |
| | | 6c | Quest for the Frozen Flame liv. 2 | 256 | 28.340 | 176.929 | 1 (92) |
| **Totale** | | | | **3.776** | **542.209** | **3.379.104** | **33 (2.110)** |

Totali per lotto: 1 = 507 descrizioni / 95.843 parole; 2 = 484 / 93.287; 3 = 732 / 90.418; 4 = 544 / 89.773; 5 = 714 / 87.777; 6 = 795 / 85.111.

**Taglia per sessione.** I lotti interi (85.000-96.000 parole, circa 600.000 caratteri inglesi) sono troppo grandi per una sessione: i precedenti erano circa 22.000 parole a sessione (tre file da 45.000 caratteri). Per questo ogni lotto è in **3 sotto-lotti da ~30.000 parole (circa 185.000 caratteri, 4 file da ~55.000 caratteri): una sessione per sotto-lotto**, 18 sessioni in tutto. Se una sessione non ce la fa, chiude un file alla volta (ogni file è un commit pulito) e lo dice al coordinatore.

I sotto-lotti dello stesso lotto toccano file diversi: possono andare **in parallelo** (nessun file in comune). Il solo file condiviso del lotto è `creature-text-lots/lotto-N.json` (vedi sotto): chi chiude un sotto-lotto aggiunge la propria lettera; due sessioni dello stesso lotto producono un conflitto banale, che il coordinatore risolve all'unione.

## File (nessun file in comune tra due sotto-lotti)

| Cosa | File da scrivere |
|---|---|
| Descrizioni del sotto-lotto `NX` | `src/data/i18n/creatures-descriptions/nNX-01.it.json`, `nNX-02…` (es. `n3b-01.it.json`) |
| Testi di capacità e nomi di capacità del sotto-lotto | `src/data/i18n/creatures-tranche-texts/nNX-01.it.json` (solo se il sotto-lotto ne ha: vedi tabella) |
| Chiusura del sotto-lotto | `src/data/i18n/creature-text-lots/lotto-N.json`, campo `chiusi` (es. `["a"]`) |
| Report | `docs/report/testi-creature-NX.md` |

Entrano da soli per glob (`creatureTextLoaders.ts`, `creatureTextSources.ts`): nessuna lista da toccare, e i file `nNX-NN` cadono nei chunk esistenti (il numero in fondo al nome decide il gruppo, come per `dNN` e `lNN`).

**Da NON toccare** (comuni a tutti): i file `dNN`, `lNN`, `tNN`, `xNN`, `eNN` e i lotti di altri sotto-lotti; `creatures-summon.json`, `creature-names/lotto-N.json`, `creatures-original.json`; `docs/GLOSSARIO-IT.md` (le righe nuove le scrive il coordinatore dai «DA DIRE» dei report); il codice. Un nome di creatura che manca o sbagliato va nel report, non nei file dei nomi.

## Come si lavora (comandi)

Prima, in un worktree nuovo: `npm run generate:pf2e-data`.

1. **Preparare i file del sotto-lotto** (scandisce il bestiario, circa 45 s; idempotente; con `--dry` solo le statistiche):
   ```powershell
   npx vite-node scripts/extract-creature-lot.mjs -- --lotto 3b
   ```
   Scrive `creatures-descriptions/n3b-01.it.json` … (circa 55.000 caratteri inglesi l'uno, voci `{ id, name, en, it: "" }`) e, se il sotto-lotto ha testi di capacità, `creatures-tranche-texts/n3b-01.it.json` (con `names: {}` da riempire). Le voci già tradotte o già in un altro file non si ripetono; rilanciarlo dopo una traduzione parziale non cancella nulla.
2. **Elenco di lavoro** (testi inglesi in chiaro, con pack, livello, creatura; i nomi di capacità senza resa in testa):
   ```powershell
   $env:TESTI_LOTTO='3b'; npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2
   ```
   (con `vitest.isolated.config.ts` servono **sempre** `minForks=1` e `maxForks`; i due test isolati dei lotti, lanciati insieme con 2 fork, possono far uscire un worker per memoria: se succede, uno alla volta con `maxForks=1`.)
   Scrive `audit-out/testi-creature-lotto-3b.txt` (`TESTI_LOTTO='3'` = tutto il lotto 3). Senza la variabile stampa solo i conteggi dei 18 sotto-lotti.
2b. **Pre-riempimento delle frasi già rese** (PRIMA di tradurre, dopo `git merge origin/lavoro/migliorie-6`; vedi «Frasi condivise» sotto):
   ```powershell
   npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 3b --prefill C:\percorso\scratchpad\prefill-3b.json
   ```
   Per ogni voce ancora vuota elenca le frasi inglesi che hanno già una resa nei file uniti (`null` = da tradurre). Con `--scrivi` le voci con TUTTE le frasi già rese si scrivono direttamente nel file.
3. **Tradurre senza ripetere l'inglese** (consigliato, risparmia token): scrivere con Write, nello scratchpad, un JSON `{ "<id della creatura>": "<descrizione italiana>" }` a blocchi, e unirlo al file del sotto-lotto:
   ```powershell
   node scripts/merge-creature-lot.mjs --file n3b-01 --from C:\percorso\scratchpad\3b-01.json
   ```
   Lo script non tocca mai `en`, `id`, `name`; non sovrascrive voci già tradotte senza `--force`; ferma tutto se un id non è nel file; a fine corsa dice quante voci sono ancora vuote. Per i pochi testi di capacità e i `names` si usa Edit sul file `tranche-texts`.
4. **Chiudere il sotto-lotto**: quando il conteggio «da tradurre» del sotto-lotto è 0 (descrizioni e testi), aggiungere la lettera a `chiusi` in `creature-text-lots/lotto-N.json`. Da quel momento la guardia `creatureTextLots.test.ts` pretende 0 testi e 0 descrizioni in inglese in quel sotto-lotto.

Nota: l'estrazione ordina per pack, livello, nome; le prime creature di un sotto-lotto sono quindi di livello basso. Un file `nNX-NN` può contenere solo descrizioni del proprio sotto-lotto (guardia).

## Regole di traduzione (per tutti)

Stile e glossario come i lotti già fatti ([trad-evocati.md](trad-evocati.md), [creature-d1.md](creature-d1.md), [docs/GLOSSARIO-IT.md](../GLOSSARIO-IT.md)), in più:

1. **Frase fedele e naturale**, senza aggiungere né togliere informazioni; paragrafi e punteggiatura come nell'inglese. Le descrizioni sono prosa pubblica della creatura (non regole): mantieni il registro del manuale.
2. **Nomi delle creature: quelli delle tabelle** (`creature-names/lotto-N.json`, `creatures-summon.json`, per le famiglie vedi il glossario). Cerca il nome prima di inventare: nel testo i nomi comuni di creatura stanno in minuscolo con l'articolo («i goblin», «un troll»), i nomi propri di PNG, divinità, luoghi e organizzazioni di Golarion restano in originale salvo le traduzioni già in uso (glossario, riga dei luoghi; le organizzazioni traducibili in italiano le sta traducendo la PR #539: non anticiparle).
3. **Distanze in metri** (5 ft = 1,5 m: 10→3; 15→4,5; 20→6; 30→9; 60→18; 100→30; 1 mile = 1,5 km; 1 in = 2,5 cm), **pesi in chili** (1 lb = 0,5 kg; 2.000 pounds → 1.000 kg). Mai «piedi», «ft», «lb» (la guardia `creatureTextGuards` li vede, anche «4-foot»). Attenzione agli idiomi («underfoot» ≠ misura).
4. **Tiri salvezza «su Tempra / su Riflessi / su Volontà»** (mai «di»), prove di abilità con il nome italiano ufficiale dell'app (Acrobazia, Atletica, Furtività, Intimidire…). **CD N**, tiro salvezza **base**, prova semplice.
5. **Condizioni e azioni con la maiuscola** come nei testi esistenti (Impreparato, Prono, Spaventato 2, Muoversi, Colpire, Nascondersi…); concordare il genere con il soggetto. **Nomi di incantesimo sempre maiuscoli** anche in corsivo («Palla di Fuoco», «Dissolvere Magie»); i nomi Remaster (vitalità/vuoto, non energia positiva/negativa).
6. Tipi di danno: freddo (mai «gelo»), spirituale, vuoto, vitalità; «danni persistenti da sanguinamento». Termini fissati dall'utente: Punti Focalizzazione, incantesimo di focalizzazione, Fabbro delle Rune, Colpo Punitivo, Pietra Tonante, Fiala di Gelo, Fiamma Stregata, Celato, Finalizzatore (vedi glossario e memoria del progetto).
7. **Remaster**: nomi dei mostri rinominati come nel glossario (Nessari per Pit Fiend, Verme Bentonico per Azure Worm…); niente allineamento (allineamento = tratti «Caotico/Buono»… solo se nel testo originale e già nel glossario).
8. Dadi, numeri e CD identici all'inglese (la guardia li confronta). Nessun resto di annotazioni Foundry.
9. **Un testo ripetuto** (descrizioni condivise da più creature, famiglie come ratti giganti, dinosauri, ragni) si traduce allo stesso modo ovunque: se la stessa frase compare in due file, copia la resa. **Non regge a mano fra sotto-lotti paralleli** (1a contro d01: 12 coppie su 12 diverse; 1a contro 1b: 84 su 84): vale lo strumento e la guardia di «Frasi condivise»; **vince sempre il file già unito / il lotto più basso** (d01…, poi n1a, n1b, n1c, n2a…). Tieni **una frase italiana per ogni frase inglese**: le voci con un numero di frasi diverso non si possono confrontare né allineare.
10. **Scelte nuove** (parole che non stanno né nel glossario né nei testi già tradotti): nella sezione **«DA DIRE»** del report, con il formato «inglese → proposta»; si procede con la proposta consigliata (il coordinatore la porta all'utente in blocco). Dubbi di regole: manuali .txt (`C:\Users\sacri\Desktop\Pathfinder_RPG\Pathfinder\Manuali txt`, grep e lettura parziale, mai copiare testo nel repo).

## Termini ricorrenti già decisi

Per le descrizioni delle creature (revisioni di 1a, 1b, 2a; i primi tre sono anche regole di `glossario-vietati.json`, solo nei file `creatures-*`):

| Inglese | Italiano | Nota |
|---|---|---|
| Heaven | **Cielo** | mai «Paradiso» (regola `creature-heaven-cielo`; l'unica eccezione è «Sfida di Cielo e Paradiso», Jalmeray) |
| Great Beyond | **Grande Aldilà** | mai «Grande Oltre» (regola `creature-grande-aldila`) |
| Material Plane | **Universo** | nelle descrizioni, mai «Piano Materiale» (regola `creature-piano-materiale`; altrove nell'app resta «Piano Materiale»). Planes: Universe = Universo, Elemental Planes = Piani Elementali |
| rampage (gruppo di drake) | **scorribanda** | |
| Dominion of the Black | **Dominio del Nero** | |
| coven | **congrega** | mai «sabba» |
| alignment degli immondi | **solo «immondi»** | niente «caotici malvagi» (Remaster) |
| ravener (drago umbrale) | **ravener drago umbrale** | «ravener» in originale |
| geniekin | **discendente dei geni** | |
| Outer Rifts | **Fratture Esterne** | |
| Lady of Graves / Mother of Monsters | **Signora delle Tombe / Madre dei Mostri** | |
| fey | **fata / fate, fatato** | mai «fey» in italiano (regola `creature-fey`); i nomi di creatura restano quelli delle tabelle |
| Earthfall | **Earthfall** (in originale) | |
| Gravelands | **Terre Tombali** | |
| Cocytus | **Cocito** | |
| Ironfang | **Zannaferro** | |
| Shadow Plane | **Piano delle Ombre** | Netherworld = **Oltretomba** (come `translations.ts` righe 4155 e 4184; correzione del coordinatore, 2026-12-06) |
| redcap | **berretto rosso / berretti rossi** | mai «redcap» nella prosa |
| aeon | **eone / eoni** | aeon stone = pietra dell'eone |
| ennosite | **ennosite** (invariabile) | mai «ennositi» |
| Bogeyman | **Babau** | Bogey = Spauracchio, Bugaboo = Uomo Nero, bogeymen (la famiglia) = spauracchi; il demone babau (Babau, Gluttondark Babau) si scrive «demone babau» (GLOSSARIO-IT.md riga 208; decisione del coordinatore 2026-12-06 dopo il doppione di `summonLocalization`) |
| necrograft | **necroinnesto** | come Necroguscio |
| haunt | **infestazione** | |
| sinsludge | **melma del peccato** | |
| dragonkin | **discendenti dei draghi** | dragonkind = stirpe dei draghi |
| Antipode | **Antipodo** | (piano astrale degli aeon) |
| Elder Mythos | **Elder Mythos** (in originale) | come Eldest ed Earthfall |
| Winterwall Glacier | **Ghiacciaio del Muro d'Inverno** | |
| quintessivore | **quintessivore** (in originale, anche al plurale) | come nella tabella del lotto 5 |
| Apollyon, Horseman of Pestilence | **Cavaliere della Malattia** | come nel glossario (Rider of Disease) |
| alignment (allineamento) | **non esiste** | regole Remaster: niente «allineamento» (regola `creature-allineamento`); si scrivono i tratti o la natura della creatura |
| pixie / sprite | **folletto / spiritello** | |
| pit fiend | **nessari** | |
| thunderbird | **uccello del tuono** | |
| famiglie di draghi (Whisper, Cinder, Rune, Stormcrown…) | **sempre come `dragonKinds` in `creatures-summon.json`** | es. del Sussurro, di Cenere, Runico, Corona di Tempesta; non inventare altre rese |
| unità abbreviate dopo una cifra | **«9 m», «1,5 km», «2 kg»** | mai «metri», «chili», «chilogrammi» dopo un numero (regola `creature-unita-abbreviate`, solo nei file `n*` delle descrizioni) |
| nomi di creature e ruoli | **sempre dalle tabelle `creature-names`** | es. deep one = abitatore del profondo, nightgaunt = magro notturno, Street Watcher = sentinella di strada: cerca il nome nelle tabelle prima di inventarlo; un nome senza voce in tabella resta in originale e va nel «DA DIRE» |
| Rough Beast | **Bestia Rozza** | |
| sunrod | **bastoncino luminoso** | |
| coven | **congrega / congreghe** | mai «sabba» (regola `creature-coven-congrega`) |
| vermin | **parassiti** | |
| oozes (creature) | **melme** | mai «mucillagini» né «gelatine» (regola `creature-oozes-melma`) |
| allineamenti pre-Remaster (lawful good, chaotic evil…) | **nessuno** | mai «legale buono», «caotico malvagio» ecc. nei testi delle creature (regola `creature-allineamenti-vecchi`; 3 voci fedeli al testo inglese sono in whitelist); per le regole `creature-redcap`, `creature-aeon`, `creature-ennositi` vale lo stesso: la forma vietata fa fallire `glossarioVietati` |
| Rigger | **gabbiere** | mai «manovratore di sartie» nei testi delle creature (regola `creature-rigger-gabbiere`; «Manovratore di Sartie» resta il background) |
| Drow Warrior / Drow Fighter | **combattente drow / guerriero drow** | sono due creature diverse: non scambiarli |
| tanglefoot bag | **Bomba di Colla** (Glue Bomb Remaster) | mai «borsa impigliante», «sacca invischiante», «borsa dell'impaccio» (regola `creature-tanglefoot-bomba-colla`) |
| quickened (condizione) | **Velocizzato** | mai «accelerato» per la condizione e per il senso «veloce» («una versione velocizzata»); i nomi dei talenti Quickened Casting = Lancio Accelerato e Quickened Attunement = Sintonia Accelerata restano come in `feats.it.json` (decisione aperta, vedi PR #559) |
| sickened / enfeebled | **Nauseato / Infiacchito** | non si scambiano mai: sickened = nauseato, enfeebled = infiacchito (controllo: il numero di «sickened»/«enfeebled» in inglese deve tornare con «nause…»/«infiacchit…») |
| Hold (insediamento orchesco o nanico) | **roccaforte** | |
| fleshwarping / fleshwarper | **deformazione della carne / deformatore di carne** | il nome di creatura «Fleshwarp» resta «carnedeforme» (es. Fleshwarp Apprentice = Apprendista Carnedeforme nelle tabelle) |
| Whispering Tyrant | **Tiranno Sussurrante** | |
| City of Smog | **Città dello Smog** | |

## Frasi condivise (passo obbligatorio prima della PR di ogni sotto-lotto)

La regola 9 vale fra tutti i file: la stessa frase inglese ha la stessa resa italiana, vince sempre il file già unito / il lotto più basso (`fileOrder` in `src/utils/creatureSentences.ts`: `dNN`, poi `n1a-01`…`n6c-04`). Strumenti:

- **Guardia** `src/utils/creatureDescriptionsShared.test.ts` (leggera, suite principale): nessuna frase inglese (almeno 20 caratteri) presente in due voci ha rese italiane diverse; whitelist motivata nel test per le eccezioni vere (vuota). Le voci con un numero di frasi diverso fra inglese e italiano non si confrontano né si allineano: la guardia ne limita il numero **per sotto-lotto** (al più 25; i `dNN` contano come un gruppo), contando solo le voci che hanno almeno 2 frasi inglesi (di 20 caratteri o più) in comune con un'altra voce: le altre non hanno niente da allineare. I totali sono solo informativi (`--verifica` stampa entrambi i numeri, per sotto-lotto; `--dir <cartella>` lo prova su un'altra cartella di descrizioni). Tieni una frase italiana per ogni frase inglese. **Eccezione tollerata (titolo)**: molte voci iniziano con un titolo senza punto in inglese («Variant spider swarm Few everyday vermin…», «Male human bard The bard Grigori…»); se la traduzione lo chiude con un punto («Variante dello sciame di ragni. Pochi parassiti…») l'italiano ha una frase in più, la prima, breve (al più 60 caratteri): la guardia e `allinea` la uniscono alla seconda e confrontano la voce come le altre (se riscritta, il titolo resta).
- **Allinea**: `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 3b` riscrive nei file del sotto-lotto le frasi condivise con la resa dei file di ordine più basso (`--dry` = solo il resoconto; `--file n3b-02` per un file; `-- --verifica` elenca i conflitti di tutto il repo ed esce con 1 se ce ne sono).
- **Pre-riempimento**: `--prefill <uscita.json> [--scrivi]` (vedi passo 2b) prima di tradurre.

- **Tutti**: `-- --tutti [--dry]` riallinea **tutti** i file presenti nell'ordine di priorità (vince sempre il primo): serve quando le unioni su `lavoro/migliorie-6` non sono avvenute in ordine.

Sequenza prima di aprire la PR (ogni sotto-lotto): `git merge origin/lavoro/migliorie-6`, `-- --lotto NX`, `-- --verifica`, poi i controlli. Se un sotto-lotto più alto è già stato unito con rese diverse da quelle di uno più basso, l'allineamento si fa dal sotto-lotto con l'ordine più alto (si riscrive lui, mai l'altro).

**Il coordinatore** unisce le PR in `fileOrder` (1a, 1b, 1c, 2a, 2b, 2c, 3a…) e dopo **ogni** unione su `lavoro/migliorie-6` lancia `-- --tutti` e `-- --verifica` (se `--tutti` riscrive qualcosa, lo committa sul branch di integrazione). Così un'unione fuori ordine non lascia conflitti.

## Famiglie di draghi (guardia)

Le famiglie di draghi hanno **una sola resa**, quella di `dragonKinds` in `src/data/i18n/creatures-summon.json` (Whisper = del Sussurro, Cinder = di Cenere, Rune = Runico, Stormcrown = Corona di Tempesta, Wailing = Gemente, Bog = della Palude, Underworld = del Sottosuolo, Sea = del Mare, Delight = della Gioia, Resurrection = della Resurrezione, Brass = d'Ottone…). Nel testo: «drago del Sussurro», «draghi runici», «drago di Cenere», «draghi gementi». La guardia `src/utils/creatureDragonKinds.test.ts` (leggera, suite principale; descrizioni e testi di capacità) segnala le forme sbagliate già incontrate nelle revisioni, con la resa giusta: sussurranti, di brace, delle rune, urlanti, di palude, del sottomondo, di mare, del diletto, della risurrezione, di ottone e altre (tabella `WRONG` nel file: una forma nuova trovata in revisione si aggiunge lì). Prima di tradurre una famiglia nuova di draghi cerca la chiave in `dragonKinds`.

## Guardie

- `src/utils/creatureDragonKinds.test.ts` (leggera, suite principale): famiglie di draghi con la resa di `dragonKinds` (vedi sopra).
- `src/utils/creatureDescriptionsShared.test.ts` (leggera, suite principale): frasi condivise con la stessa resa (vedi sopra).
- `src/utils/creatureTextLots.table.test.ts` (leggera, suite principale): ogni pack in un lotto solo e ogni pack dell'archivio in tabella; soglie dei sotto-lotti coerenti; i nomi dei file nelle cartelle (`dNN`, `lNN`, `nNX-NN`); ogni descrizione di un file di lotto sta nel file del proprio sotto-lotto; lo stesso testo inglese non sta in due file di lotto.
- `src/utils/creatureTextLots.test.ts` (scandisce il bestiario, ~45 s; suite isolata e `npm run test:guardie`): nessun pack fuori tabella; conteggi dei 18 sotto-lotti; elenco di lavoro (`TESTI_LOTTO`); anche i testi di capacità e le descrizioni condivise stanno nel sotto-lotto giusto; **un sotto-lotto in `chiusi` ha 0 testi e 0 descrizioni in inglese**.
- Già in vigore e valide anche per i file nuovi: `creatureTextGuards` (misure, dadi, resti di annotazioni, copie dall'inglese), `creatureDescriptions.orphans` e `summonTexts.orphans` (chiavi orfane, suite isolata), `creatureChunks`, glossario (`glossarioVietati`, `scansioneIt`…).

## Controlli prima della PR (di ogni sotto-lotto)

```powershell
git merge origin/lavoro/migliorie-6
npx vite-node scripts/allinea-creature-lot.mjs -- --lotto NX
npx vite-node scripts/allinea-creature-lot.mjs -- --verifica
npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureDescriptionsShared.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2
npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1
npx vitest --run --config vitest.isolated.config.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1
npm run test:guardie -- --skip-audit
```
(I due test isolati uno alla volta con 1 fork e `NODE_OPTIONS=--max-old-space-size=6144`: insieme a 2 fork il worker può uscire per memoria.)
(`test:guardie` da solo sul PC; se è occupato, aspettare la fine di vitest/tsc.) Poi PR in bozza verso `lavoro/migliorie-6`, report `docs/report/testi-creature-NX.md` con «DA DIRE», «Lezione nuova» / «Candidato hook» e cosa NON è verificato.

## Brief pronto per le sessioni dei lotti (sostituire N e X)

> **Compito: testi italiani delle creature, sotto-lotto N X.** App Pathfinder 2e bilingue (React+TS), piano utente T22: tutte le creature dell'archivio GM in italiano. I nomi delle 6.121 creature sono già tradotti; ora si traducono le **descrizioni** (e i rari testi di capacità) del sotto-lotto N X, circa 30.000 parole.
>
> 1. Branch dal commit della divisione (`claude/testi-creature-1-11172a`, o `lavoro/migliorie-6` dopo il merge). Leggi AGENTS.md, docs/DELEGA.md, docs/LEZIONI-AGENTI.md, **docs/report/lotti-testi-creature.md** (criterio, comandi, regole di traduzione: sono il tuo manuale), docs/GLOSSARIO-IT.md, docs/report/trad-evocati.md e docs/report/creature-d1.md (stile). `npm run generate:pf2e-data` nel worktree nuovo.
> 2. Prepara i file: `npx vite-node scripts/extract-creature-lot.mjs -- --lotto NX`. Poi l'elenco con `TESTI_LOTTO='NX'` (comando nel report). Traduci per file: JSON di appoggio `{id: italiano}` nello scratchpad e `node scripts/merge-creature-lot.mjs --file nNX-01 --from …`; per i testi di capacità e i `names` usa Edit. **Solo Edit/Write per i file del repo** (niente sed, heredoc, redirezioni, nemmeno in bypass).
> 3. Tocca solo: `creatures-descriptions/nNX-*.it.json`, `creatures-tranche-texts/nNX-*.it.json`, `creature-text-lots/lotto-N.json` (la tua lettera in `chiusi` a lavoro finito) e il tuo report `docs/report/testi-creature-NX.md`. Nomi di creatura o termini da cambiare: solo nel report, sezione «DA DIRE» (inglese → proposta). Misure in metri/chili, «su Tempra/Riflessi/Volontà», condizioni e azioni con la maiuscola, nomi di incantesimo maiuscoli, Remaster: regole 1-10 del report.
> 4. Lista dei passi aggiornata passo per passo (`update_plan`). Se il budget sta per finire: un file completo = un commit pulito, e scrivimi subito quanti file/voci mancano. Commit sul tuo branch, push del solo tuo branch, PR in bozza verso `lavoro/migliorie-6`.
> 5. Controlli: quelli del report («Controlli prima della PR»), con `--poolOptions.forks.maxForks=2` e mai due comandi pesanti insieme; `npm run test:guardie -- --skip-audit` da solo prima di aprire la PR.
> 6. Report finale al coordinatore (`local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`): esito, numeri (descrizioni tradotte/mancanti), link PR, comandi con risultato, cosa NON è verificato, «Da ricontrollare nel browser», «DA DIRE».

## Cosa NON è verificato

- Nessun controllo nel browser: nessuna descrizione è tradotta in questo commit (solo la divisione, le guardie e gli script).
- I numeri sono quelli di `creatureTextLots.test.ts` del 2026-12-06 sull'archivio e sui file di quel giorno: un aggiornamento dei dati (pack nuovi, descrizioni cambiate) li sposta, e la guardia lo segnala (pack fuori tabella) o lo lascia scorrere (conteggi).
- Il peso dell'italiano di tutte le descrizioni nei chunk `.it` (circa 3,8 milioni di caratteri, caricati a riposo in italiano) non è misurato su una build: se serve, la guardia `creatureChunks` e `IT_TRANSLATIONS_MAX_ENTRIES` dicono il limite, e i file `nNX-NN` oggi cadono nei chunk `descriptions` 0-1 e `tranche` 0.
- Le descrizioni con misure ambigue o idiomi («underfoot») si vedono solo a lettura.

## Comandi eseguiti per la divisione

- Misura dei mancanti: script di sola lettura con `vite-node` nello scratchpad (descrizioni e testi di capacità per creatura, 6.121 creature, ~45 s), poi la stessa misura dentro `creatureTextLots.test.ts`: i numeri coincidono.
- `npx vitest --run src/utils/creatureTextLots.table.test.ts --poolOptions.forks.maxForks=2`: verde (9 test).
- `TESTI_LOTTO=1a npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts`: verde (5 test); scritto `audit-out/testi-creature-lotto-1a.txt`.
- `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1a --dry`: 152 descrizioni, 28.990 parole, 4 file nuovi.
- `npx eslint` sui file nuovi: pulito.
