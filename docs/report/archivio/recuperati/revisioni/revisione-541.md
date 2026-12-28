# Revisione #541: testi delle creature, divisione in lotti + sotto-lotto 1a (claude/testi-creature-1-11172a)

Commit `9c381b1a0` (testa), base `fc9f38cc0`. I commit sono due: `75a0f4a57` (divisione, guardie e script) e `9c381b1a0` (152 descrizioni del sotto-lotto 1a). 24 file, +1034/−3.

La revisione è in sola lettura. Ho usato:
- il diff del codice, degli script e delle configurazioni vitest, e il manuale `lotti-testi-creature.md`;
- `vite-plugins/creature-texts-compact.ts`, `creatureTextLoaders.ts` e `summonTexts.ts`, per capire in quali chunk finiscono i file;
- `r535/chkLot.cjs` su tutte le 152 voci. Controlla:
  - misure imperiali;
  - «di Tempra / Riflessi / Volontà»;
  - termini pre-Remaster;
  - inglese residuo;
  - cifre dell'inglese assenti nell'italiano;
  - tutte le regole di `glossario-vietati.json`;
  - nomi di incantesimo a più parole scritti in minuscolo;
  - nome e ruolo della creatura confrontati con le tabelle `creature-names` e `creatures-summon.json`;
- un **campione di 25 voci** sparse nei 4 file, letto per intero inglese contro italiano;
- `r535/showLot.cjs` sui casi segnalati, e grep dei piani (Cielo, Inferno, Fratture Esterne).

## Esito: 0 alte, 3 medie, 1 bassa
(M3 aggiunta dopo il confronto con 1b e 2a: vedi sotto.)

## Codice: controlli
- **`creatureTextLots.ts`** è una foglia senza import.
  - Il sotto-lotto si ricava contando le soglie raggiunte. È giusto anche per i pack del lotto che vengono dopo l'ultima soglia: `npc-gallery` livello 1 va in 1c, e il test lo fissa.
  - Il test della tabella pretende che b venga prima di c e che ogni pack sia in un lotto solo e presente nell'archivio.
- **`creatureTextLotsExtract.ts`** ordina l'indice nell'ordine di lavoro prima di scandirlo, quindi una descrizione condivisa va alla prima creatura (regola 3). Non è importata dall'app.
- **Script:**
  - `extract-creature-lot.mjs` è idempotente: non ripete le voci già tradotte o già in un altro file `n…`, si ferma su un JSON illeggibile e non cancella le voci sparite;
  - `merge-creature-lot.mjs` si ferma su un id sconosciuto o su un testo vuoto e non tocca `en`, `id` e `name`;
  - `extract-creature-descriptions.mjs` ora conta anche i file `n…`.
  - I `d…` hanno 0 voci vuote, quindi non esiste il caso «d con `it` vuoto ripetuto in un n».
- **Guardie:**
  - la tabella, leggera, è nella suite principale;
  - `creatureTextLots.test.ts` è esclusa dalla principale, entra nella isolata e in `GUARDIE_ISOLATED` di `test-guardie.mjs`;
  - nel test isolato la chiusura (`chiusi`) pretende 0 testi e 0 descrizioni in inglese;
  - la regola «stesso inglese in due file di lotto» c'è.
- **loadSites:** `9c381b1a0` riformula il commento di `creatureTextLotsExtract.ts`. Alla testa i chiamanti di `loadContentTranslations()` fuori dai test sono gli stessi dell'elenco (CustomItemModal, gameDataLoader, useLanguage, più `index.ts`, `testSetup.ts` e `audit/`, che il test esclude). Il rosso è risolto, e la lezione è scritta in `docs/lezioni/testi-creature.md`.
- **Avvio:** i file `n…` entrano per glob solo in `creatureTextLoaders.ts`, che si carica con `import()`, e in `creatureTextSources.ts`, usato solo da test e audit. Nessun import statico: l'avvio non si appesantisce.

## Traduzioni 1a: controlli
- 152 voci, 0 vuote.
- Le misure sono convertite bene; ricontrollate quelle segnalate: 6-1/2 feet → 2 m, 15 feet / 1.400 pounds → 4,5 m / 700 kg, 30 feet / 500 pounds → 9 m / 250 kg, 7 inches → 18 cm. Le due «misure» trovate sono idiomi: «mettere piede», «dove mettono i piedi».
- 0 «di Tempra», 0 termini pre-Remaster, 0 inglese residuo, 0 violazioni di `glossario-vietati`.
- Le cifre mancanti sono giustificate: «(page 210)» tolto dalla nota, «6-1/2» arrotondato.
- «deformare la mente» (Grothlut) è prosa, non l'incantesimo.
- I nomi seguono le tabelle: furtivi caligni, draghetti fatati, squali di salamoia, ratti di cenere, dionee azzannatrici, maghi delle caverne coboldi, uomini serpente zyss, capi xulgath, arbitri, leshy foglia, zombie della peste. I 14 nomi senza voce nelle tabelle (Pusk, Slurk, Warg…) sono invariati, come dice il DA DIRE.
- **Campione di 25 voci:** la traduzione è fedele e naturale, senza errori di senso. Paragrafi e registro sono conservati, e i paragrafi di famiglia sono identici fra le voci (hryngar, xulgath, uomini serpente, chupacabra).

## Rilievi

### M1: tutti i file `nNX-NN` finiscono nel chunk `creature-descriptions-0.it`
- **Dove:** `vite-plugins/creature-texts-compact.ts:36-39` (`creatureChunkName`). Il numero del gruppo è `(\d+)\.it\.json`, cioè l'ultimo numero del nome.
- **Perché:**
  - Per `n1a-01` … `n6c-04` il numero è 01-05, quindi i 18 sotto-lotti, circa 70 file e circa 3,8 milioni di caratteri italiani a lavoro finito, cadono **tutti nello stesso chunk** insieme a `d01`.
  - Lo stesso succede ai `nNX-01` dei testi di capacità, in `creature-tranche-0.it` con l01-l10.
  - Il manuale dice «cadono nei chunk esistenti» e il test `creatureChunks` resta verde, ma solo perché conta i chunk e non il loro peso. `PLANNED_FILES` non prevede i file `n…`.
  - Il risultato è un solo file JS di diversi MB, scaricato come una richiesta sola quando si apre la prima creatura in italiano. Si perde la divisione a gruppi di 5 file che il plugin vuole.
- **Correzione:**
  - in `creatureChunkName` riconoscere `n([1-6])[abc]-\d{2}` e dare `creature-descriptions-n<lotto>.it`: 6 chunk, uno per lotto, circa 600.000 caratteri l'uno;
  - per `creatures-tranche-texts` basta un `creature-tranche-n.it`;
  - nel test, un caso per `n1a-01` / `n6c-04` e i file `n…` aggiunti a `PLANNED_FILES` (18×4). Il totale resta sotto `IT_TRANSLATIONS_MAX_ENTRIES` = 48: oggi 13 chunk delle creature + 8 altri, più 7.
  - Va fatto prima che i lotti 1b-6c si uniscano. Il nome del chunk non dipende dal contenuto, quindi non serve toccare i file tradotti.

### M2: Heaven = «Paradiso» contro il glossario (Heaven = Cielo)
- **Dove:** `n1a-02.it.json`, `zoaem`, 5 volte: «servire il Paradiso», «guardiani del Paradiso», «già in Paradiso», «la montagna del Paradiso a sette livelli», «destinate al Paradiso».
- **Perché:**
  - `translations.ts:4218` ha `'Heaven': 'Cielo'`, e la riga «Nomi propri» del glossario dice «Heaven = Cielo».
  - Le altre voci del lotto usano già «Ricerca del Cielo», «l'Inferno» e «Fratture Esterne».
- **Correzione:** «il Cielo», «del Cielo», «nel Cielo», «la montagna del Cielo a sette livelli», «destinate al Cielo». Va controllato anche negli altri sotto-lotti (vedi le revisioni #543 e #542).

### M3: paragrafi di famiglia diversi da quelli già tradotti in `d01` (regola 9)
- **Dove:** 12 coppie di voci di 1a e `d01` (già nel repo) hanno almeno 2 frasi inglesi identiche ma frasi italiane diverse:
  - riding-dog ~ guard-dog;
  - vampire-bat-swarm ~ netherworld-vampire-bat-swarm;
  - velociraptor e pachycephalosaurus ~ deinonychus e compsognathus;
  - giant-monitor-lizard ~ giant-gecko;
  - giant-viper ~ viper e python;
  - centipede-swarm ~ giant-centipede (due voci);
  - hyaenodon ~ hyena.
- **Perché:**
  - La regola 9 del manuale dice «se la stessa frase compare in due file, copia la resa». Il delegato ha uniformato le frasi dentro 1a (168), ma non quelle di `d01`.
  - Il GM vede due versioni diverse dello stesso paragrafo di famiglia (dinosauri, cani, lucertole, serpenti, centopiedi).
  - Lo strumento: `r535/shared.cjs` cerca le coppie di voci con almeno 2 frasi inglesi uguali e conta le frasi italiane uguali.
- **Correzione:**
  - in 1a, copiare la resa di `d01` per le frasi condivise, perché `d01` è già unito;
  - in futuro, una guardia leggera che, per le voci con almeno 2 frasi inglesi identiche, pretenda le stesse frasi italiane, con una whitelist per le eccezioni. Senza guardia, i 18 sotto-lotti in parallelo non possono vedersi tra loro: la stessa cosa succede tra 1a e 1b, 84 coppie su 84 (revisione #543).

### B1: Halfling Street Watcher: «sorveglianti di strada» contro la tabella «Sentinella di Strada»
- **Dove:** `n1a-01.it.json`, `halfling-street-watcher`: «ottimi sorveglianti di strada», «la maggior parte dei sorveglianti».
- **Perché:** la tabella del lotto 2 dà «Sentinella di Strada Halfling». Per la regola 2 il tipo nella prosa va in minuscolo con la stessa resa.
- **Correzione:** «ottime sentinelle di strada», «la maggior parte delle sentinelle» (femminile: «si coprono…»).

## Comandi eseguiti
- `gh pr view 541`, `git log` e `git diff fc9f38cc0 9c381b1a0` su codice, script e configurazioni; `git show` di `loadSites.test.ts`; `git grep` dei chiamanti.
- `node r535/chkLot.cjs <repo> 9c381b1a0 1a [--sample 25]`; `node r535/showLot.cjs …`: leggono soltanto.

## Non verificato
- Nessun test eseguito: il delegato riporta `test:guardie` verde (74 + 2 file) e i test del manuale verdi.
- Ho letto per intero 25 voci su 152. Le altre le ho controllate solo con le scansioni.
- Nessuna build, quindi il peso reale del chunk di M1 è stimato e non misurato; nessuna prova nel browser.
