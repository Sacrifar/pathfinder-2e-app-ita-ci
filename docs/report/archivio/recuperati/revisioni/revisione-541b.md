# Revisione #541b: seguito della #541 (strumento di allineamento, chunk, regole con fileFilter)

Intervallo `9c381b1a0..2a4e80b98`, branch `claude/testi-creature-1-11172a`, commit `9866d4f4a` e `2a4e80b98`.

La revisione è in sola lettura. Ho usato:
- il diff;
- due simulazioni nello scratchpad, con la stessa logica di `creatureSentences.ts`, su `d*` + i sotto-lotti delle PR aperte:
  - `simAlign.cjs`: d + 1a (2a4e80b98), 1b (e78f03e1f), 1c (af38b039f), 2a (3a07e4621), 2b (c41811be0), 3a (284c80024), 3c (d760d9637), in fileOrder;
  - `unaligned.cjs`: voci non allineabili per sotto-lotto;
- la lettura dei consumatori di `glossario-vietati.json`.

## Esito: 0 alte, 2 medie, 3 basse

## Cosa va bene
- **Strumento `allinea` sicuro.**
  - `alignEntries` cambia solo `it`.
  - `write()` riscrive una voce per riga e conserva le chiavi di testa; `en`, `id` e `name` restano intatti.
  - Il vincitore è il primo in fileOrder (`d` prima, poi lotto, lettera, numero), mai la voce stessa.
  - Simulazione su tutti i sotto-lotti oggi nelle PR: **1040 frasi riscritte, 0 sospette** (rapporto di lunghezza fuori 0,6-1,7 o cifre diverse).
  - `MIN_SENTENCE_LENGTH` 20 e il controllo dello stesso numero di frasi tengono fuori i casi ambigui. Le voci in cui le virgolette `"` spostano la divisione restano solo non allineate: nessuna riscrittura sbagliata.
- **Chunk e limite 48.**
  - `creatureChunkName`: un chunk per lotto, da `creature-descriptions-n1.it` a `-n6.it`, più un chunk unico `creature-tranche-n.it` per i testi di capacità.
  - `creatureChunks.test.ts` con i 18 nomi pianificati verifica 6 chunk di descrizioni, dentro 48 con il margine di 8. Corretto.
- **Regole nuove e whitelist.**
  - `glossarioLib.findViolations` applica `fileFilter` sul percorso del file; le scansioni JSON di `glossarioVietati.test` passano percorsi veri.
  - Le sei regole hanno filtri coerenti con lo scopo (`creatures-`, `creatures-descriptions/`, `creatures-descriptions/n`).
  - La whitelist di `creature-heaven-cielo` su l30 `entries/156/it` («Sfida di Cielo e Paradiso») è giustificata: lì «Paradiso» non è Heaven.
- **Manuale:** «Termini ricorrenti già decisi» coincide con le decisioni (Cielo, Grande Aldilà, Universo, fata/fatato, niente allineamento, unità abbreviate).

## Rilievi

### M1: il tetto della guardia (≤40 voci non allineabili) salta dopo 2-3 unioni
- **Dove:** `src/utils/creatureDescriptionsShared.test.ts`, `expect(unalignedEntries(...).length).toBeLessThanOrEqual(40)`.
- **Perché:** con la stessa divisione delle frasi, i sotto-lotti già pronti nelle PR danno già **84** voci non allineabili.

  | Sotto-lotto | d | 1a | 1b | 1c | 2a | 2b | 3a | 3c |
  |---|---|---|---|---|---|---|---|---|
  | Voci non allineabili | 9 | 12 | 7 | 9 | 10 | 6 | 8 | 23 |

  - d + 1a fanno 21, cioè il valore di oggi. Con 1b e 1c si arriva a 37; con 2a la guardia è rossa.
  - Con 18 sotto-lotti la proiezione è intorno a 200-250.
  - La guardia diventerebbe rossa per un motivo che non è un errore: una frase spezzata in due in italiano è una scelta legittima.
- **Correzione**, una delle due:
  - tetto **per sotto-lotto** (per esempio ≤25 voci, o ≤8% delle voci del sotto-lotto), così ogni PR risponde solo delle sue voci;
  - oppure togliere il tetto assoluto e tenere solo il conteggio come informazione nel report del lotto.

  Se si vuole davvero spingere i traduttori a tenere lo stesso numero di frasi, va scritto nel manuale (passo 2), e il tetto per sotto-lotto lo fa rispettare.

### M2: «vince il lotto più basso» con unioni fuori ordine
- **Dove:** `scripts/allinea-creature-lot.mjs` (`--lotto`), manuale `lotti-testi-creature.md`, sezione «Frasi condivise».
- **Perché:**
  - Il vincitore è sempre il file con l'ordine più basso. Se si unisce 3c prima di 1b, e poi arriva 1b con una resa diversa della stessa frase, la regola dice che vince 1b: deve cambiare **3c, già unito**.
  - La sequenza del manuale (unione → `--lotto 1b` → `--verifica`) riscrive solo i file del lotto 1 (`targets` filtra `n${lotto}-`). Il conflitto con 3c resta, e `--verifica` esce con 1.
  - La nota del manuale («l'allineamento va fatto dal sotto-lotto con l'ordine più alto (si riscrive lui, mai l'altro)») è giusta, ma non dice il comando: serve `--file n3c-01` … `n3c-04` sui file già uniti, cioè toccare file di un'altra PR già chiusa.
  - Due PR verdi ciascuna da sola possono dare `main` rosso una volta unite entrambe: la guardia gira sullo stato di ogni branch, non sull'unione.
- **Correzione**, una delle tre:
  1. **Unire in fileOrder** (1a, 1b, 1c, 2a, …). Oggi nessun sotto-lotto è unito, quindi è ancora possibile; va scritto nel manuale e in HANDOFF.
  2. Aggiungere `--tutti`, che allinea tutti i file in fileOrder (la simulazione mostra che è sicuro), da lanciare dopo ogni unione, al posto di `--lotto`.
  3. Cambiare la regola in «chi arriva dopo si adegua»: il file che entra non vince mai sui file già uniti. Però l'esito dipende dall'ordine di unione.

  In tutti i casi: `--verifica` dopo **ogni** unione su `lavoro/migliorie-6`, non solo sul branch della PR.

### B1: `testoIt` salta in silenzio le regole con `fileFilter`
- **Dove:** `src/audit/testoItLib.ts:303-370`. I TERMINI sono mappati a `scope 'all'` con il commento «a schermo… ogni regola vale ovunque». Poi `findViolations([{ file: 'schermo', … }])`.
- **Perché:** `'schermo'` non contiene `creatures-`, quindi le sei regole nuove non si applicano mai al testo a schermo. Oggi non è un buco, perché i testi delle creature sono già coperti dalla scansione JSON. Però il commento ora è falso, e una regola futura con `fileFilter` sparirebbe dall'audit senza avviso.
- **Correzione:** escludere in modo esplicito le regole con `fileFilter` (`TERMS.filter(t => !t.fileFilter)`) e aggiornare il commento. In alternativa, passare come `file` il percorso del file di traduzione da cui viene il testo.

### B2: `merge-bestiary-names.mjs` ignora `fileFilter`
- **Dove:** `scripts/merge-bestiary-names.mjs:78-80`, che compila i `.terms` da sé.
- **Perché:** applica ai nomi del bestiario anche le regole limitate alle descrizioni. Oggi le sei regole non scattano sui nomi, ma `creature-fey` (flag `i`) e `creature-heaven-cielo` potrebbero scattare su un nome futuro («Paradiso» in un nome proprio, «fey» in un nome tenuto in originale).
- **Correzione:** saltare le regole con `fileFilter`, o testarle contro il percorso del file di destinazione.

### B3: commento vecchio nella guardia
- **Dove:** `creatureDescriptionsShared.test.ts`, «oggi 21».
- **Correzione:** aggiornarlo insieme a M1, o togliere il numero.

## Comandi eseguiti
Leggono soltanto:
- `git log`, `git diff`, `git show`, `git grep` sull'intervallo e sui consumatori di `glossario-vietati`;
- `node r535/simAlign.cjs <repo>`;
- `node r535/unaligned.cjs <repo>`.

## Non verificato
- Nessun test eseguito: il delegato riporta verdi `creatureDescriptionsShared`, `creatureChunks`, `glossarioVietati`.
- Non ho lanciato `allinea-creature-lot.mjs` davvero: la simulazione ne riproduce la logica, ma non la scrittura su disco.
- Gli altri lettori del glossario (`formeTestiIt`, `descrizioniInglesiConNomeIt`, `obsidian/esporta`) li ho controllati solo a grep: non compilano le regole di `glossario-vietati`, o ne usano una per volta senza `fileFilter`.
- Nessuna prova nel browser.
