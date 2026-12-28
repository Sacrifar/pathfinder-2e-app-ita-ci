# Piano: creature in italiano (T22 e T24)

Analisi e piano, nessuna traduzione e nessun codice. Base: `origin/lavoro/migliorie-6` (`adb5e84e0`). Decisione dell'utente: «tutto in italiano», prima le 388 evocazioni e i due Monster Core, poi il resto del bestiario a lotti.

## In breve

- **Le capacità dei 388 animali evocabili sono già tradotte** (testi mancanti: 0; nomi di capacità mancanti: 2). A quelle creature mancano nomi, descrizioni, parte dei Colpi, qualche tratto e pezzi inglesi nelle righe della scheda.
- Prima tranche (388 animali + Monster Core 1 e 2, sovrapposti per 134): **1191 creature**, circa **1,98 milioni di caratteri inglesi** (325.000 parole), più nomi e frammenti. Le descrizioni sono quasi due terzi.
- Prima di tradurre serve un **lotto di codice**: oggi parte delle schede non applica nessuna traduzione, e i testi delle creature si scaricano tutti all'avvio in italiano.
- Totale stimato: **44 sessioni** (2 di codice, 42 di traduzione) più le revisioni. Un **primo taglio di 4 sessioni** chiude le righe di traduzione note di T22 e T24.

## 1. Come arrivano oggi i testi a schermo

La creatura resta in inglese nei dati: `foundryCreatureToGMMonster` produce un `GMMonster` inglese (piedi, `descriptionIt: ''`, `nameIt: ''`); l'italiano si applica solo alla resa. L'indice (`creature-index.generated.js`) e i 154 shard sono generati e caricati a richiesta, e contengono solo l'inglese.

| Parte | Fonte italiana | Chiave | Ripiego |
|---|---|---|---|
| Nome della creatura | `creatures-summon.json` (`names` 614, `dragonKinds`, `qualifiers`), `creatureNameIt` | nome inglese | inglese |
| Nome del Colpo | `creatures-summon.json` `strikes` (162), poi `equipment.it.json` | nome inglese | inglese |
| Nome di capacità | `creatures-summon-abilities.json`, regole (`bestiaryFamilies.ts`), glossario mostri, azioni e talenti, `names` dei lotti (≈ 8.300) | nome inglese | inglese |
| Testo di capacità | regole (`actionTextFamilyIt`), poi `creatures-summon-texts/lotto-1…4` (923 voci) e `creatures-bestiary-texts/lotto-1…2` (856 tradotte su 858) | **testo inglese intero** normalizzato | inglese |
| Danno, sensi, difese, linguaggi, abilità, velocità | `monsterTextIt.ts` (tabelle e regole) | pezzo di stringa | il pezzo resta inglese |
| Descrizione (blurb + note pubbliche) | **nessuna** | — | inglese (T24) |
| Note CA, PF, TS e note degli incantesimi | **nessuna** | — | inglese |
| Tratti | `traitNameIt` | slug | inglese |

Chi applica cosa:

| Schermata | Funzione | Cosa traduce |
|---|---|---|
| Carta evocata (`SummonCard`) e anteprima di `SummonPickerModal` | `localizeSummonMonster` | nome, Colpi, nomi e testi delle capacità (non la descrizione) |
| Elenco del selettore evocazioni | `localizedCreatureName`, `sortByShownName`, `creatureNameMatches` | nome (ricerca in due lingue) |
| Archivio creature del GM (`GMCreatureBrowser`) | `localizeArchiveMonster` | **solo** capacità; nomi e Colpi restano inglesi (decisione B25, avviso `gm.archive.englishContent`) |
| Mostri salvati e tavolo del GM (`GMMonstersPage`) | **nessuna** | solo le righe composte fatte da `GMMonsterStatBlock`: una copia dall'archivio mostra capacità inglesi anche quando la traduzione esiste |

Caricamento: `loadSummonTexts` è richiamato da `loadContentTranslations`, che `gameDataLoader.ts` esegue all'avvio. In italiano i sei lotti (circa 1,5 MB su disco) si caricano per tutti, anche per chi non apre mai una creatura. I nomi (`creatures-summon*.json`) sono import statici.

## 2. Volumi

Misura del 2026-12-01 con il convertitore e le funzioni di resa veri dell'app (script di sola lettura nello scratchpad, non nel repo). «Mancante» = la funzione di resa restituisce ancora l'inglese. Parole = pezzi separati da spazi, sul testo inglese distinto.

### Per insieme (le colonne MC contano solo ciò che è nuovo rispetto alle precedenti)

| | Animali evocabili | Monster Core 1 | Monster Core 2 | **Tranche 1 (unione)** |
|---|---|---|---|---|
| Creature del pacchetto | 388 | 492 | 445 | **1191** |
| Nomi di creatura mancanti | 107 | 283 | 299 | **689** |
| Testi di capacità distinti mancanti | 0 | 967 | 1228 | **2195** |
| — parole / caratteri | 0 | 49.648 / 289 k | 70.269 / 415 k | **119.917 / 704 k** |
| Descrizioni da tradurre | 337 | 407 | 390 | **1134** |
| — parole / caratteri | 44.865 / 278 k | 92.180 / 576 k | 68.149 / 425 k | **205.194 / 1.279 k** |
| Nomi di capacità mancanti (nuovi) | 2 | 4 | 1 | 7 |
| Descrizioni con piedi o libbre (nell'intero insieme della colonna, con le sovrapposizioni) | 71 | 78 | 41 | 155 |

Altri nomi sull'unione: **192 Colpi** su 363, **73 tratti** su `traitNameIt`, **4 incantesimi** senza nome italiano. Colonne per Monster Core, Colpi mancanti: 77 su 203 (MC1) e 100 su 202 (MC2), conteggi che si sovrappongono. I numeri di nomi e tratti sono **limiti superiori**: una parte deve restare in originale (nomi propri di Golarion, ghoul, troll…).

### Frammenti inglesi nelle righe composte (tranche 1, stima per pattern)

| Riga | Frammenti distinti | Parole |
|---|---|---|
| Effetti in coda al danno dei Colpi | 278 | 593 |
| Parentesi delle abilità («+4 to Climb or Swim») | 73 | 325 |
| Sensi | 50 | 192 |
| Parentesi delle velocità | 40 | 95 |
| Note PF / TS / CA | 65 / 47 / 25 | 327 / 405 / 113 |
| Note degli incantesimi | 50 | 203 |
| Note dei linguaggi | 36 | 218 |
| **Totale** | **664** | **≈ 2.470** |

Molti effetti dei Colpi sono il nome di una capacità della stessa creatura («flame of justice»): da risolvere nel codice con `abilityNameIt`, prima di scrivere tabelle.

### Cosa si può riusare

- **Testi interi: quasi niente.** Misura fatta su una base diversa dalla tabella sopra, cioè solo i testi non già presenti in **tutte** le evocazioni: per MC1 525 testi che, tolti dadi e numeri, restano 520 schemi; per MC2 653 che restano 633. Quasi ogni testo è unico. Sulla stessa base, in MC1 e MC2 solo 57 e 98 testi mancanti si ripetono almeno due volte.
- **Formule: molto.** Etichette (Innesco, Requisiti, Effetto, stadi di veleni e malattie), CD, tiri salvezza, condizioni, azioni, metri. Sono le regole 1-17 di [trad-evocati.md](trad-evocati.md) e la sezione «Bestiario del GM» del glossario: ogni traduttore parte da lì.
- **Glossario obbligatorio:** distanze in metri (5 ft = 1,5 m), cold = «freddo», spirit = «spirituale», void = «vuoto», focus = «Focalizzazione», condizioni e manovre come nell'app, nomi di creature come in `creatures-summon.json`.
- **Tratti, sensi, condizioni:** `traitNameIt`, chiavi `senses.*`, `getConditionNameIt`, `parseAttackEffects`. I tratti mancanti si aggiungono in un punto solo.
- **Nomi già usati nei testi degli animali:** i nomi comuni scelti nei lotti 1-4 per creature senza voce (pescatore del cielo, becco di ferro, stella di terra mammut…, approvati il 2026-11-20 secondo `trad-evocati.md`) vanno **riportati** in `creatures-summon.json`, non riproposti.

## 3. Righe note: cosa chiude cosa

### `src/audit/testoIt.known.ts` (T22, 32 righe)

| Righe | n. | Cosa le chiude | Dove |
|---|---|---|---|
| GMCheatSheet «Cheat sheet», «Cheat sheet del GM»; GMCheatSheetContent «Cerca nel cheat sheet» | 3 | stringhe UI → «Bigino» (già approvato) | **correzione UI, nessun lotto** |
| GMCheatSheetContent: due righe «# azione…» (Constrict, Pull) e «Ricarica su evento… Draconic Moment» | 3 | nomi italiani dentro le stringhe UI | correzione UI |
| GMCreatureBrowser: segnaposto «es. goblin warrior o dragon -ancient» | 1 | stringa UI | correzione UI |
| GMCreatureBrowser «Astral»; SummonPickerContent «Dinosaur» (2), «Minion» (1) | 4 | tratti | N1 |
| SummonPickerContent: Fading Fox, Tough Small Opossum, Two Tusk, Whippoorwill Piranha Swarm | 4 | nomi di creature (animali) | N1 |
| GMMonsterStatBlock «Dagger»; «Mostra i dettagli di Daze / Detect Magic / Telekinetic Hand»; WeaponsPanel «Fist» (`title`) | 5 | codice: nomi di Colpi e incantesimi già disponibili ma non applicati in quel punto («Fist»: da confermare, è attribuito a un altro componente) | L0a |
| «(+# to Climb or Swim)» (testo e `title`), «più stunning shock» (testo e `title`) | 4 | righe composte (codice + piccola tabella) | N1 (solo questi casi; il resto in N4) |
| Descrizioni: ratto gigante, aquila, anguilla elettrica | 3 | descrizioni di animali | **D1** |
| «Adepts have unlocked…», «(Concentrate) The adept…» | 2 | creatura **fuori tranche** (Adept, NPC Core) | micro-lotto in D1 |
| «The ruffian hasn't acted…», «Thrown Bottle», «Conoscenza (Gambling)» | 3 | creatura **fuori tranche** (Abberton Ruffian, Extinction Curse; «Thrown Bottle» compare anche in un'altra creatura fuori tranche) | micro-lotto in D1 |
| «If abyssal drool critically hits…» | 1 | creatura **fuori tranche** (Abyssal Drool, PFS) | micro-lotto in D1 |

Somma: 33, contro le 32 righe di T22 nel piano a ondate: la riga «Fist» sta sotto `WeaponsPanel` e va considerata a parte (32 + 1).

Le **sei righe delle creature fuori tranche** non si chiudono con la tranche 1. Abberton Ruffian, Abyssal Drool e Adept sono le prime tre righe dell'Archivio in italiano (livello −1, ordine alfabetico; verificato con `searchCreatures`), ed è lì che l'esplorazione dell'audit clicca (`audit-out/testoIt.json` le colloca in `pagina /gm/monsters` per ruffian e drool). **Consiglio:** tradurre quelle tre creature intere dentro D1, senza cambiare gli scenari dell'audit. Dopo la modifica l'esplorazione può mostrare testi nuovi: l'esito esatto si conosce solo lanciando `testoIt` completo (non lanciato qui).

### Eccezioni in `testoIt.eccezioni.ts`

**Condizione per N1:** le 4 righe dei nomi nel selettore si chiudono solo se ogni nome riceve una resa italiana, oppure se l'audit legge il marcatore «resta in originale» (§ 4). `evocazioni-nome-creatura` copre solo la regola `sconosciuta`: un nome lasciato in originale (probabili candidati «Two Tusk» e «Whippoorwill…») resterebbe segnalato da `inglese`. Il marcatore va quindi letto anche dall'audit (L0b).

**Condizione per il micro-lotto:** le tre creature fuori tranche sono le prime righe finché l'Archivio mantiene l'ordine di oggi (livello, poi nome inglese). L0a non deve riordinarlo in base al nome italiano, altrimenti l'esplorazione dell'audit clicca altre creature.

`archivio-nome-creatura`, `scheda-nome-creatura` (marcate «da decidere») ed `evocazioni-nome-creatura`: la decisione ora c'è, ma restano circa 4.000 nomi fuori tranche. Si possono **restringere** (creature fuori tranche e nomi che restano in originale), non togliere. Vanno aggiornati anche B25 e l'avviso `gm.archive.englishContent`.

### Altri elenchi

- `compagni.known.ts`, `testo:evocazione-piedi-in-italiano` (T24, 3 casi): il campione deterministico di `compagniEvocazioniLib.ts` trova **Bison** (MC2), **Cave Fisher** (Bestiary 2) e **Deinonychus** (MC1), con «feet» nella descrizione. Si chiude con le loro tre descrizioni in **D1**: togliere la riga in `TEXT_KNOWN` e in `KNOWN_CASES`. La regex dell'audit non vede «4-foot» (Sea Snake, stesso campione) né le libbre: la guardia nuova del § 4 li deve vedere. La chiusura piena di T24 (tutte le descrizioni degli animali) arriva con D5.
- `docs/audit/lingua-layout-noti.json`: 8 voci `gm-archivio-creatura` (due testi del Goblin Warrior, MC1) si chiudono con il lotto T della fascia −1…3 che lo contiene: metterlo in T1.

## 4. Lotto 0: codice prima delle traduzioni (2 sessioni)

### L0a: una sola strada di resa, a schermo

1. Una funzione comune per `SummonCard`, anteprima, Archivio **e `GMMonstersPage`** (oggi senza localizzazione). Le copie salvate restano in inglese: si traduce solo la copia di visualizzazione. Da proteggere: l'editor del mostro e i testi scritti dal GM (hanno la precedenza); un mostro creato a mano con un nome che coincide con uno della tabella non va ribattezzato.
2. **Descrizioni cercate al momento della resa, mai salvate** sul mostro o sul compagno. Chiave consigliata: impronta del testo inglese normalizzato. Così funziona anche per copie ed evocati salvati, e un testo cambiato dai dati torna in inglese invece di mostrare una traduzione vecchia.
3. Nell'Archivio: nomi, Colpi e incantesimi italiani (supera B25). Effetti dei Colpi risolti con i nomi delle capacità; «Dagger» e i `title` degli incantesimi.
4. Da decidere nel lotto: nomi nel tracciato dell'iniziativa e nel registro della sessione (testi salvati e condivisi): qui sono fuori ambito finché non si controllano i lettori.

### L0b: caricamento, file, guardie, strumenti

1. **Caricamento a richiesta.** Con lo stesso formato la tranche 1 aggiungerebbe circa 4 MB (italiano più la copia dell'inglese) all'avvio in italiano. Proposta: togliere `loadSummonTexts` dal gate di avvio e caricare i testi quando si apre una scheda di creatura; in italiano, precaricarli a riposo dopo l'avvio, perché al tavolo servano anche senza rete. Nei chunk spediti non serve l'inglese intero: un generatore produce coppie «impronta → italiano» (i sorgenti con `en` restano per chi traduce).
2. **Limite della cache PWA.** La regola `pf2e-it-translations` ha `maxEntries: 24` e i file `.it.json` sono già 20 (stima dall'elenco dei file, non verificata sulla build). Un file per sessione non deve diventare un chunk per file: il generatore li unisce in pochi chunk, oppure le creature hanno una regola di cache propria.
3. **File nuovi senza toccare codice a ogni lotto.** Oggi cartelle ed elenchi sono scritti a mano: esenzione di `en`/`name`/`creatures` in `src/i18n/glossarioLib.ts` (circa riga 157), i sei import di `summonTexts.ts`, `summonTexts.test.ts`, i due test delle chiavi orfane, `BATCHES = 2` in `extract-bestiary-texts.mjs`, i quattro lotti fissi degli evocati. Passare a cartelle lette con un glob (nei test e nel generatore).
4. **Un file per sessione di traduzione:** `creatures-mc-texts/tNN.it.json` (formato attuale) e `creatures-descriptions/dNN.it.json` (`{ id, name, en, it }`). I nomi restano in `creatures-summon.json`: i lotti N vanno **in sequenza**, uno scrittore alla volta.
5. **Estrazione** che prepara il file del lotto già diviso (per fascia di livello e insieme di creature), con `it` vuoto.
6. **Guardie per le descrizioni** (il controllo di dadi e CD non basta): nell'italiano niente `ft`, `feet`, `foot` (anche «4-foot»), `pound`, `lb`, «piedi»; misure presenti in `en` convertite; nessun resto di annotazioni; chiavi orfane nella suite isolata; copertura a cricchetto per insieme. Guardia dei nomi: nessun nome italiano uguale per due creature diverse della tranche senza motivo scritto.
7. **Marcatore «resta in originale»** per nomi, Colpi e tratti (voce con valore uguale all'inglese o elenco dedicato): distingue «deciso» da «manca».

## 5. Lotti di traduzione e ordine

Regole: i **nomi** (creature, Colpi, tratti) si approvano **prima** dei testi, perché i testi li citano. Un lotto = una sessione = un file, circa **55.000 caratteri inglesi** (lo storico dei lotti 1-4 è circa 48.000 per traduttore). Una sessione al giorno; revisione in una sessione separata. Testi di capacità prima delle descrizioni: al tavolo servono di più.

| Ordine | Lotto | Contenuto | Sessioni | File | Chiude |
|---|---|---|---|---|---|
| 1 | L0a | strada di resa, § 4 | 1 | `summonLocalization.ts`, `monsterTextIt.ts`, `GMMonsterStatBlock.tsx`, `GMMonstersPage.tsx`, `GMCreatureBrowser.tsx`, `SummonCard.tsx`, `SummonPickerModal.tsx`, `en.ts`, `it.ts` | 5 righe |
| 2 | L0b | caricamento, formato, guardie | 1 | `summonTexts.ts`, `data/i18n/index.ts`, `vite.config.ts`, `scripts/*`, `glossarioLib.ts`, test | — |
| 3 | N1 | nomi animali: 107 creature, 20 Colpi, 5 tratti (+ «Astral»), 2 capacità, 3 incantesimi, i 4 frammenti noti | 1 | `creatures-summon.json`, `traitLabel.ts`, `monsterTextIt.ts` | 10 righe (2 delle 12 chiuse da L0a) |
| 4 | D1 (**dopo N1**) | descrizioni: ratto gigante, aquila, anguilla elettrica, bisonte, cave fisher, deinonychus e il primo blocco di animali; Adept, Abberton Ruffian e Abyssal Drool interi (descrizioni, testi di capacità, Colpi, Conoscenze) | 1 | `creatures-descriptions/d01.it.json`; `creatures-extra-texts/x01.it.json` (testi di capacità delle tre creature, tra cui Concentrate dell'Adept, Requirements del Ruffian e critico del Drool); nomi delle Conoscenze («Gambling», `getLoreNameIt` in `data/translations.ts`) | 8 righe («Thrown Bottle» chiusa da L0a) e T24 (3 casi) |
| 5-6 | N2, N3 | nomi MC1 e MC2: ≈ 582 creature, ≈ 170 Colpi, ≈ 68 tratti (al netto di quelli in originale) | 2 | come N1 | eccezioni ristrette |
| 7 | N4 | righe composte: 664 frammenti | 1 | `monsterTextIt.ts` e una tabella dati | — |
| 8-22 | T1-T15 | testi di capacità MC per fascia: −1…3 (132 k, 3 lotti, con il Goblin Warrior in T1), 4…7 (165 k, 3), 8…11 (141 k, 3), 12…15 (130 k, 3), 16+ (136 k, 3) | 15 | `creatures-mc-texts/t01…t15` | 8 voci LL con T1 |
| 23-26 | D2-D5 | resto delle descrizioni degli animali (278 k in tutto con D1) | 4 | `creatures-descriptions/d02…d05` | T24 pieno |
| 27-44 | DM1-DM18 | descrizioni del solo MC (≈ 1.001 k), per fascia di livello | 18 | `creatures-descriptions/d06…d23` | tranche 1 completa |

Le 7 righe di sole stringhe UI (§ 3) non appartengono a nessun lotto: una correzione breve, anche subito, se nessun lotto dell'ondata 3 le ha già assegnate. La riga «Fist» è nelle 5 di L0a.

**Taglio di priorità** (consigliato):

| Taglio | Lotti | Sessioni | Risultato |
|---|---|---|---|
| P1 | L0a, L0b, N1, D1 | **4** | righe di traduzione T22 e T24 chiuse; copie del GM in italiano dove la traduzione esiste; avvio alleggerito |
| P2 | N2-N4, T1-T15 | **18** | schede di MC1 e MC2 con nomi, Colpi e capacità in italiano: ciò che serve al tavolo |
| P3 | D2-D5, DM1-DM18 | **22** | descrizioni: testo di contorno, si può rimandare quando manca quota |

Ci si può fermare dopo P1 o P2 senza lavori a metà: ciò che non è tradotto resta in inglese per intero, voce per voce.

### Approvazione dei nomi in blocco

Come per le carte del mazzo, ogni lotto mette nel suo report una tabella **«inglese → proposta»**, che il coordinatore porta all'utente in una domanda sola, con le coppie dentro la domanda:

| inglese | proposta | tipo | nota |
|---|---|---|---|
| (esempio di formato) Fading Fox | … | creatura | nome dai dati / già usato nei lotti / nuovo / resta in originale |

- N1-N4: tabella completa, approvata **prima** di scrivere nei file. N2 e N3 sono grandi (circa 400 coppie l'uno con i Colpi): presentare a parte i casi dubbi e in blocco le famiglie regolari («Drago X adulto», «Sciame di X»).
- T e D: solo i termini nuovi comparsi nei testi. Si può procedere con la proposta consigliata e correggere dopo l'approvazione, se l'utente non è disponibile.

## 6. Stima di sessioni e token (grezza, ±50 %, non misurata)

La base misurata è solo il volume. I token per sessione sono un'ipotesi: non ho i consumi dei lotti precedenti. L'italiano è circa il 13 % più lungo dell'inglese (rapporto misurato sui lotti esistenti).

| Voce | Sessioni | Token per sessione | Totale |
|---|---|---|---|
| L0a, L0b (codice) | 2 | 300-600 k | 0,6-1,2 M |
| N1-N4 (nomi e frammenti) | 4 | 150-250 k | 0,6-1 M |
| T1-T15 | 15 | 150-300 k | 2,25-4,5 M |
| D1-D5 | 5 | 150-300 k | 0,75-1,5 M |
| DM1-DM18 | 18 | 150-300 k | 2,7-5,4 M |
| Revisioni (nomi: tutte; testi: una ogni 3-4 lotti, a campione) | ≈ 12 | 100-200 k | 1,2-2,4 M |
| **Tranche 1** | **44 + ≈ 12** | | **≈ 8-16 M** |
| di cui P1 (con 1-2 revisioni) | 4 + 2 | | ≈ 1,3-2,4 M |

- A un lotto al giorno: P1 in 4 giorni, P2 in 18, P3 in 22. Due traduttori in parallelo su file diversi (solo T e D) dimezzano il calendario, non i token.
- **Calibrare dopo D1 e T1**, con i consumi veri, prima di promettere date.
- Per spendere meno: il traduttore scrive il file del lotto a blocchi con Write/Edit di sole voci nuove, senza ripetere il testo inglese più del necessario (da provare in L0b).

### Fuori dalla tranche 1

| Insieme | Creature | Testi distinti mancanti | Descrizioni | Nomi di creatura | ≈ sessioni di soli testi e descrizioni |
|---|---|---|---|---|---|
| **Altre evocazioni** | 701 | 1.457 (78 k parole, 457 k car.) | 592 (111 k parole, 690 k car.) | 370 | ≈ 21 |
| Intero bestiario (6.121 creature, per confronto: contro il solo stato di oggi) | 6.121 | ≈ 14.600 (771 k parole) | ≈ 4.700 (711 k parole) | ≈ 5.100 | — |

«388 evocazioni» sono quelle di **Evoca Animale**. Il selettore serve 15 incantesimi e 1.506 creature: 701 non stanno né tra gli animali né nei Monster Core (anche non morti, draghi, elementali, folletti…).

## Decisioni richieste

1. **Le 701 altre evocazioni.** Consiglio: fuori dalla tranche 1 (come da decisione), primo blocco della tranche 2, prima del resto del bestiario perché un giocatore le può evocare. In alternativa aggiungere subito solo i 370 nomi (circa una sessione).
2. **Pesi nelle descrizioni** (pound). Il glossario non ha una regola (nei file esistenti compare «libbre» in pochi punti). Consiglio: chilogrammi arrotondati con 1 lb = 0,5 kg (2.000 pounds → «1.000 kg»), coerente con la scelta dei metri.
3. **Ordine:** capacità MC prima delle descrizioni (P2 prima di P3). Consiglio: sì.
4. **Tre creature fuori tranche** (Adept, Abberton Ruffian, Abyssal Drool) in D1. Consiglio: sì.
5. **B25 superata:** nell'Archivio nomi e Colpi diventano italiani man mano che sono tradotti. La decisione «tutto in italiano» lo implica; va solo registrata.

## Esito

Fatto: analisi e piano. Branch `claude/piano-creature` da `origin/lavoro/migliorie-6`. Cambia solo questo file.

## Comandi eseguiti

- Misure: script di sola lettura con `vite-node` (`foundryCreatureToGMMonster` e funzioni di resa veri), nessun file del repo scritto. Copie in `C:\Users\sacri\AppData\Roaming\Claude\side-session-notes\local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d\piano-creature-misure\`: `measure.json` (primo giro: animali, tutte le evocazioni, MC1, MC2, intero bestiario, ciascuno contro i precedenti), `measure2.json` (tranche 1, altre evocazioni, fasce di livello, frammenti), `measure.mjs` (versione del secondo giro; per il primo cambia solo il blocco finale degli insiemi), `verify.mjs` (campione T24 e prime righe dell'Archivio; esito solo a schermo). Si lanciano dalla radice del worktree: `npx vite-node <script> -- <uscita.json>`.
- Goblin Warrior: il file sta in `pathfinder-monster-core` (controllato).
- Lettura di `audit-out/testoIt.json` già presente (di un giro precedente, non rigenerato: parziale e forse non aggiornato).
- `test:guardie`: **non lanciato** (cambia solo un file di documentazione e sul PC lavorano altre sessioni; il brief vieta i comandi pesanti). Per lo stesso motivo niente `check:delegato`, `tsc`, lint, audit o CI.

## Non verificato

- Nessun browser. Nessuna build: numero e peso dei chunk, e il rischio sul limite di 24 voci, sono stimati dai file.
- Le righe che ogni lotto chiude sono ricavate dai testi e dai file delle creature, non da un giro di `testoIt`; la riga «Fist» e il conteggio 32 + 1 vanno confermati da quel giro.
- Frammenti delle righe composte, tratti e Colpi mancanti: conteggi per pattern o dalle funzioni di resa, limiti superiori o approssimazioni.
- I conteggi «piedi o libbre» sulle descrizioni usano una regex (`feet`, `foot`, `ft`, `-foot`, `pound`): non vede pollici e miglia.
- L'approvazione dei nomi di creatura dei lotti 1-4 è riportata da `trad-evocati.md`; N1 deve ricontrollare quali sono coperti.
- Stime di token: non misurate.

## Advisor

Due consultazioni. La prima (prima di scrivere) ha fatto verificare le creature fuori tranche e le tre di T24, evidenziare le 701 evocazioni escluse e aggiungere il lotto 0, il caricamento e la cache PWA. La seconda ha corretto i file di D1, le condizioni su N1 e sull'ordine dell'Archivio, la dimensione dei lotti T (da 13 a 15) e la riproducibilità delle misure.

## Candidato hook

- B5 ha bloccato un heredoc destinato allo scratchpad perché il percorso era relativo dopo un `cd` → l'hook dovrebbe risolvere il `cd` (o il messaggio chiedere il percorso assoluto).
