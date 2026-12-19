# Testi creature, lotto 1, sotto-lotto 1a (T22)

Seconda parte del compito «testi creature» (la prima è `docs/report/lotti-testi-creature.md`: misura, divisione in 6 lotti da 3 sotto-lotti, guardie, brief). Qui: traduzione del **sotto-lotto 1a** (Monster Core, creature fino al livello 3).

## Esito

- **152 descrizioni di creature tradotte in italiano** (28.990 parole inglesi), in 4 file nuovi: `src/data/i18n/creatures-descriptions/n1a-01.it.json` (46), `n1a-02.it.json` (45), `n1a-03.it.json` (45), `n1a-04.it.json` (16).
- Sotto-lotto 1a **chiuso**: `src/data/i18n/creature-text-lots/lotto-1.json` ora ha `"chiusi": ["a"]`. La guardia pesante conferma 1a: 171 descrizioni, 0 da tradurre; 0 testi di capacità da tradurre.
- Restano nel lotto 1: **1b** (148 descrizioni, 33.099 parole) e **1c** (207 descrizioni, 33.754 parole + 1 testo di capacità). Nessun file dei lotti 2-6, né di `creatures-tranche-texts` / `creature-names` (PR #539), è stato toccato.
- Metodo: ogni descrizione è tradotta a mano da me (nessuna traduzione automatica); i paragrafi che si ripetono identici in più creature (famiglie: xulgath, gnomi, orchi, kobold, goblin, boggard, bugbear, dero, kholo, lupi, felini, dinosauri, zombie, scheletri, melme, elementali, ninfe, uomini serpente…) sono tradotti una sola volta e riusati, quindi identici fra le voci. Misure in metri e chili, «su Tempra/Riflessi/Volontà», condizioni e azioni maiuscole, nomi di incantesimo maiuscoli, nomi delle creature coerenti con le tabelle `creature-names`.

## Comandi eseguiti

| Comando | Esito |
|---|---|
| `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts` (maxForks=2) | 3 file, 27 test verdi |
| `TESTI_LOTTO=1a npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts` (maxForks=2) | 2 file, 7 test verdi (1a: 0 da tradurre; nessuna chiave orfana) |
| `npm run test:guardie -- --skip-audit` (stato finale) | **verde**: principale 74 file, isolati 2 file, 441 s, exit 0 |

Nota: una prima corsa di `test:guardie` aveva due rossi, entrambi corretti: `glossarioVietati` (necromanzia/«negromantici», «status», «a conoscenza di» in 5 voci) e `loadSites` (un commento in `creatureTextLotsExtract.ts` con la chiamata `loadContentTranslations()` scritta per intero; ora riformulato). Controlli aggiuntivi fatti con script nello scratchpad (non nel repo): 168 frasi inglesi condivise fra voci diverse tradotte in modo identico (dopo aver allineato sprigjack/twigjack, sprite/draxie, tooth fairy), nessun residuo inglese né unità imperiali nel campo `it`, nomi delle creature delle tabelle confrontati con il testo.

Numeri: le descrizioni nuove sono 152; le altre 19 del sotto-lotto 1a (171 in totale) erano già tradotte da lotti precedenti. La rilettura di `n1a-01` dopo le ricerche di glossario è stata fatta solo per termini mirati (protean, May, licantropo, rattoide, parassiti, Fratture Esterne), non integrale.

## Correzioni dopo la revisione della #541 (0 alte, 3 medie, 1 bassa)

- **M1 (chunk)**: `creatureChunkName` (`vite-plugins/creature-texts-compact.ts`) dava ai file `n<lotto><sotto>-NN` il chunk del numero finale: ~70 file in `creature-descriptions-0.it`. Ora un chunk per lotto per le descrizioni (`creature-descriptions-n1.it` … `-n6.it`) e **uno solo** per i testi di capacità (`creature-tranche-n.it`: con uno per lotto i chunk `.it` sarebbero 49 su un limite di 48 della cache del service worker). `creatureChunks.test.ts`: caso per `n1a-01` / `n1c-04` / `n6c-04` e i file `n…` previsti in `PLANNED_FILES` (totale sotto 48, margine 8 incluso).
- **M2 (Heaven)**: «Paradiso» → «Cielo» nei file 1a (zoaem, 5 volte; pitborn-adept); nessun altro «Paradiso» nei file `n1a`.
- **B1**: Halfling Street Watcher: «sorveglianti di strada» → «sentinelle di strada» (2 punti); i «sorveglianti» degli hryngar restano (altro ruolo).
- **M3 (frasi condivise)**: 1a allineato a d01 (23 frasi in 8 voci: riding-dog, velociraptor, giant-monitor-lizard, giant-viper, centipede-swarm, giant-eagle, hyaenodon, pachycephalosaurus; vince d01). Nuovi: `src/utils/creatureSentences.ts` (logica pura), guardia `src/utils/creatureDescriptionsShared.test.ts` (suite principale; whitelist vuota), strumento `scripts/allinea-creature-lot.mjs` (allinea, `--prefill`, `--verifica`), sezione «Frasi condivise» e passo obbligatorio nel manuale `lotti-testi-creature.md`. Limite noto: le voci con un numero diverso di frasi fra inglese e italiano (oggi 21: 9 in d01, 12 in 1a) non si possono confrontare né allineare; la guardia ne limita il numero (≤ 40).
- **Termini ricorrenti**: sezione nel manuale; in `glossario-vietati.json` tre regole nuove con il nuovo campo `fileFilter` (vale solo per i file `creatures-*`): `creature-heaven-cielo` (Paradiso), `creature-grande-aldila` (Grande Oltre), `creature-piano-materiale` (Piano Materiale, solo `creatures-descriptions/`). Fuori dai testi delle creature le stesse parole sono usate dall'app (talenti, incantesimi, background: 14 «Piano Materiale»; Jalmeray, eidolon angelico e Oracolo: «Paradiso»), perciò non sono vietate lì. Una whitelist motivata («Sfida di Cielo e Paradiso», `creatures-tranche-texts/l30`). Riga 408 di `GLOSSARIO-IT.md` precisata: l'app ha **due rese** di Heaven («Paradiso» nelle descrizioni di classe, «Cielo» in `translations.ts` e nei testi delle creature): da una decisione.
- **Altri termini (revisioni 2b e 3a)**: nel manuale (fey = fata/fatato, Earthfall, Terre Tombali, Cocito, Zannaferro, Oltretomba, niente «allineamento», folletto/spiritello, nessari, uccello del tuono, famiglie di draghi da `dragonKinds`, unità abbreviate). Tre regole nuove in `glossario-vietati.json`: `creature-fey` (tutti i file `creatures-*`), `creature-allineamento` e `creature-unita-abbreviate` («9 metri», «2 chili»; solo file `creatures-descriptions/n*`). I dati esistenti non hanno violazioni; test aggiunto in `glossarioVietati.test.ts`.
- **Revisione #541b**: il tetto delle voci non allineabili è ora **per sotto-lotto** (≤ 25; `dNN` insieme come un gruppo; il totale è solo informativo e `--verifica` lo stampa per sotto-lotto) al posto di ≤ 40 sul totale; nuovo `allinea --tutti` (riallinea tutti i file in `fileOrder`, vince il primo) e sequenza dell'unione scritta nel manuale (il coordinatore unisce in ordine e lancia `--tutti` + `--verifica` dopo ogni unione); `testoItLib` (audit a schermo, `file: 'schermo'`) ora esclude in modo esplicito le regole con `fileFilter` (prima le saltava in silenzio); `merge-bestiary-names.mjs` rispetta `fileFilter`; nuova guardia `creatureDragonKinds.test.ts` (famiglie di draghi con la resa di `dragonKinds`; forme sbagliate: sussurranti, di brace, delle rune, urlanti, di palude, del sottomondo, di mare, del diletto…), sezione nel manuale.
- Nei comandi del manuale ora c'è sempre `--poolOptions.forks.minForks=1` con `vitest.isolated.config.ts`.

## Cosa NON è verificato

- **Nessun controllo nel browser**: le descrizioni non sono state viste nella scheda del GM (vedi «Da ricontrollare nel browser»).
- **Peso dei chunk in italiano**: i 152 testi nuovi finiscono nei chunk esistenti (`creatureChunks.test.ts` verde), ma il peso complessivo delle descrizioni (circa 540.000 parole a lotti finiti) non è misurato; da guardare a fine T22 con `npm run build`.
- La revisione linguistica è mia, non di un secondo lettore: possibili preferenze di stile da uniformare dal revisore.
- Build, `tsc -b` completo, suite completa e audit degli effetti non sono stati lanciati qui (restano alla CI / al coordinatore, come da regola).

## Da ricontrollare nel browser

- Archivio mostri del GM in italiano: aprire una creatura di 1a con testo lungo (ad esempio Chupacabra, Ogre Warrior, Cockatrice, Centaur Herbalist, River Drake) e verificare che la descrizione sia in italiano, senza testo inglese né segnaposto, e che i paragrafi lunghi non rompano il layout della scheda.
- Una creatura con paragrafo condiviso (Zyss Serpentfolk e Aapoph Serpentfolk; Orc Veteran e Dromaar Mountaineer): stesso testo comune nelle due schede.

## DA DIRE (termini nuovi o scelte provvisorie; inglese → proposta)

Nomi di creature senza voce nelle tabelle (`creature-names`): nel testo sono lasciati **in originale, invariabili** (articolo e plurale all'italiana: «i pusk», «gli ankhrav»). Se si decide di tradurli, la sostituzione è meccanica.

| Inglese | Proposta | Nota |
|---|---|---|
| Pipefox, Pusk, Slurk, Warg, Ankhrav, Chupacabra, Draxie, Grothlut, Hyaenodon, Twigjack, Raktavarna, Herexen | invariati | senza nome italiano nelle tabelle |
| Reefclaw | **chela di barriera** (nel testo) | la tabella nomi non ha la voce; da allineare quando si decide il nome |
| Sedacthy, Athamaru | invariati («i sedacthy», «gli athamaru») | nomi di popoli |
| Bleaching (gnomi) | **Sbiancamento** | |
| Outer Rifts | **Fratture Esterne** | già nel glossario |
| Great Beyond | **Grande Aldilà** | nuovo |
| Lady of Graves (Pharasma) | **Signora delle Tombe** | nuovo |
| Mother of Monsters / Old Mother (Lamashtu) | **Madre dei Mostri / Antica Madre** | nuovo |
| Outer Sphere | **Sfera Esterna** | nuovo |
| planar scion | **discendente planare** | nuovo |
| the Pit (Hell Hound) | **l'Inferno** | scelta per non inventare «Fossa» |
| rampage (gruppo di drake) | **scorribanda** | nuovo |
| soul focus gem | **gemma focale dell'anima** | nuovo |
| fleshwarp / fleshcrafter | **carnedeforme / modellatore di carne** | «fleshwarper» del glossario è «deformatore di carne» |
| sinspawn, runelord (Envyspawn) | **progenie del peccato, signore delle rune** | coerenti con «Progenie dell'X» |
| fey dragonet | **draghetto fatato** | da «Dragonet = Draghetto» |
| sprite / pixie | **spiritello / folletto** | come da glossario |
| dream may, slag may, callow may, brine may | **Maggio Sognante / Scoria / Inesperto / Salmastro** | nomi dei retaggi già in `translations.ts`; nel testo «i Maggio Sognante, figli delle megere cuculo» |
| werecreature (prosa) | **licantropo** | glossario; i nomi restano «X Mannaro» |
| Daeodon | **daeodonte** (plurale «daeodonti») | dal nome «Daeodonte» |
| ratfolk | **rattoide** | glossario |
| vermin | **parassiti** | glossario («cacciatore di parassiti») |
| tooth fairy | **fata dei denti** | già nel nome del mostro |

## Lezione nuova

- `docs/lezioni/testi-creature.md` — Per tradurre testi lunghi con paragrafi ripetuti conviene un generatore `.mjs` nello scratchpad con costanti per i paragrafi condivisi (riletti dai file già tradotti con una funzione `tail(id, frase)`): costa meno e garantisce identità fra le voci; poi `scripts/merge-creature-lot.mjs` scrive nel file del lotto.

## Candidato hook

- Nessuno nuovo (gli avvisi W4/B3 degli hook sono scattati solo su script nello scratchpad e su `Get-Process` in Bash).
