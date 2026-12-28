# Revisione #559: fuori lista testi B

Branch `claude/fuori-lista-testi-b`, commit `261e99de0`, con il merge della base `e7b81530c`. Il diff è calcolato rispetto a `c6e4fd1a8`, il punto in cui il branch si stacca da `lavoro/migliorie-6`.

Commit:
- `0fbb78d35`: Heaven = Cielo, Cavaliere Aquila, gabbiere, melma staccata, regole nuove;
- `4ea273ec7`: regole redcap / aeon / ennositi / allineamenti vecchi; redcap → berretto rosso nei testi di capacità;
- `ff0dbc361`: bomba di colla in `l28`, versione velocizzata in `l04`, regola tanglefoot, righe del manuale.

La revisione è in sola lettura.

## Metodo
- Letto il diff completo di:
  - `glossario-vietati.json`, `glossario-whitelist.json`, `GLOSSARIO-IT.md`;
  - `lotti-testi-creature.md`;
  - `allyBuffCatalog.ts`;
  - le classi (`oracle.ts`, `summoner.ts`, `classSpecializationDescriptionsIt.ts`);
  - i testi delle creature e `feats.it.json`, parola per parola.
- **Script nuovo `r535/rulescan.cjs`:** applica le regole nuove, prese da `261e99de0`, a tutte le stringhe italiane di `src/data/i18n`. Lo fa sui dati della PR e sui lotti ancora aperti: 5c (`1b9de28f4`) e 5b (`46eb098e5`). Segue `glossarioLib.findViolations`: `fileFilter`, flag e whitelist.
- Controllo dei duplicati: id e pattern di tutte le regole `terms` e `chars`.

## Esito: 0 alte, 1 media, 1 bassa

## Controlli puliti
- **Duplicati:** nessun id duplicato fra `terms` e `chars`. Nessuna regola nuova ripete una regola esistente:
  - `creature-allineamenti-vecchi` copre le coppie di indole («legale buono»…);
  - la regola già esistente `creature-allineamento` copre la parola «allineamento», solo nei file `n*`.
  - Le due si completano, non si sovrappongono.
- **Regole nuove senza `fileFilter`:** nessuna.
  - Le 6 regole sulle creature hanno `creatures-[^/]*-texts/|creatures-descriptions/`.
  - `cavaliere-aquila` ha `feats\.it\.json`.
- **Unica estensione in `chars`:** `testi-allineati-ai-nomi`, che resta senza filtro come prima. Aggiunge eco del segugio, hieracosphinx e hellcrown: 0 riscontri nei dati della PR, nessun falso positivo.
- **Falsi positivi sui dati della PR:**
  - 0 riscontri per gabbiere, bomba di colla, redcap, aeon, ennositi, Cavaliere Aquila;
  - `creature-allineamenti-vecchi`: 6 riscontri, tutti in whitelist (`e05` entries/118, `l22` entries/49 e 84). Ho verificato che sono rese fedeli di un inglese che usa ancora gli allineamenti.
- **Testi:**
  - Heaven = Cielo nelle classi (Oracolo «Battle», eidolon angelico), in `classSpecializationDescriptionsIt` e in 4 talenti;
  - redcap → berretto rosso nei testi di capacità, con il cappello reso «copricapo» per non confondere creatura e oggetto: scelta sensata. Il nome dell'effetto resta «Berretto Rosso Perduto»;
  - «melmainfligge / melmasubisce» staccati;
  - «gabbiere»;
  - «Bomba di Colla (Superiore)» in `l28`;
  - «versione velocizzata» in `l04`;
  - «Cavaliere Aquila» in tutti i talenti, coerente con «Dedizione del Cavaliere Aquila».
  - Nessun testo perso.
- **Quickened Casting / «Lancio Accelerato»:** non segnalato, come chiesto.

## Rilievi

### M1: la regola `creature-allineamenti-vecchi` farà andare in rosso il 5c (#556) dopo l'unione
- **Dove:** `n5c-02` `soulbound-mauler-chaotic-evil` (entries/80). Contiene l'elenco degli incantesimi per indole: «Legale Buono: Guarigione Neutrale Buono: Salto … Caotico Malvagio: Danno». La regola lo segnala 8 volte.
- **Le indoli lì servono:** le varianti della creatura si chiamano proprio *Soulbound Mauler (Chaotic Evil)* ecc., e l'inglese dà la tabella per indole. È lo stesso caso delle due voci già in whitelist.
- **Correzione**, una delle due:
  1. *(consigliata)* una voce in `glossario-whitelist.json` per `n5c-02.it.json` `entries/80/it`, con lo stesso motivo di `e05`, quando il 5c entra;
  2. oppure riscrivere l'elenco senza le indoli. Non lo consiglio: perde l'informazione che collega le varianti agli incantesimi.
- Nella #556 avevo proposto solo la punteggiatura (B3: «Legale Buono, Guarigione; Neutrale Buono, Salto; …»). Va bene lo stesso, ma serve anche la whitelist.
- Gli altri lotti aperti sono puliti: 5b ha 0 riscontri; 6c è già unito.

### B1: nome della postura di Jalmeray non uniforme (preesistente, fuori lista)
- **Cosa:** in `feats.it.json` lo stesso nome compare in tre forme:
  - «Posizione di Cielo e Paradiso» (nome del talento *Sky and Heaven Stance*);
  - «Postura del Cielo e del Paradiso» (2 volte nelle descrizioni);
  - «Posizione del Cielo e del Paradiso» (1 volta).
- **Correzione:** nelle descrizioni «Posizione di Cielo e Paradiso», come il nome del talento. Lo stesso per «Sfida del Cielo e del Paradiso» in `spells.it.json` ed `equipment.it.json`.
- Il glossario la lascia già in whitelist come caso da decidere per Jalmeray (Sky = Cielo, Heaven = Paradiso): non è un difetto della PR, va solo messo in lista.

## Note
- Il glossario ora dice «Heaven = Cielo ovunque», ma `creature-heaven-cielo` resta limitata ai testi delle creature. Restano 5 «Paradiso» in `spells.it.json`, 4 in `equipment.it.json` ed `equipment-combat`. Il glossario li dichiara fuori lotto: va bene, ma servirà un lotto e poi l'allargamento del `fileFilter` della regola.
- `allyBuffCatalogC1.test.ts:2` ha ancora «Fiducia del Cavaliere dell'Aquila» in un commento: è innocuo, e la regola guarda solo `feats.it.json`.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git diff` (anche `--word-diff`), `git show`, `git grep`;
- `node r535/rulescan.cjs` sui commit `261e99de0`, `1b9de28f4`, `46eb098e5`.

## Non verificato
- Nessun test eseguito: né `glossarioVietati.test.ts` né `caratteriSospetti.test.ts`. La simulazione con `rulescan.cjs` segue la libreria, ma non salta i link `@UUID` come fa l'opzione `testoDeiCollegamenti`.
- Le stringhe di `it.ts` non le ho passate allo script. Il grep di hellcrown, hieracosphinx ed eco del segugio in `it.ts` e `src/data/*.ts` dà 0.
- Nessuna prova nel browser.
