# Revisione: lotto fuori lista testi C

Branch `claude/fuori-lista-testi-c`, commit `65951a9f7`. La base è `c6fd8f8a2`, con il 4c unito. La PR non è ancora aperta. La revisione è in sola lettura.

L'ultimo push annunciato (D'ziriak in `n2a-03`, Oltretomba) **non c'è ancora** sul branch: ne descrivo lo stato attuale sotto.

## Esito: 0 alte, 0 medie, 1 bassa (più D'ziriak, che aspetta il push)

## Metodo
- Letto il diff completo, anche parola per parola:
  - glossario, lezioni, `glossario-vietati.json`, `glossario-whitelist.json`;
  - `summoner.ts`, `classSpecializationDescriptionsIt.ts`;
  - `spells`, `equipment`, `equipment-combat`, `feats`, `lotto-2`, `creatures-summon-abilities`.
- **`r535/rulescan.cjs`** con le regole di `65951a9f7` (`creature-heaven-cielo`, `outer-rifts-fratture`, `cavaliere-aquila`):
  - su tutte le stringhe dei JSON di `src/data/i18n`;
  - con `fileFilter`, flag, lookbehind e whitelist come `glossarioLib`.
- **Due regole ora valgono su tutti i file:** `outer-rifts-fratture` è nuova e senza filtro; `cavaliere-aquila` ha perso il suo. La guardia legge anche `it.ts`, le chiavi `*It` di `src/utils`, `src/data` e `src/components`, e le pagine. Per questo ho cercato i due pattern anche con `git grep -P` su tutto `src` (escluso `src/data/pf2e`).
- **`r535/shadow.cjs`:** controlla Shadow Plane, Netherworld, «Piano delle Ombre» e «Oltretomba» in tutti i testi delle creature.

## Controlli puliti
- **`creature-heaven-cielo` allargata** a `spells.it.json` ed `equipment*.it.json`:
  - 2 riscontri, entrambi in whitelist e giusti, perché l'inglese dice *Paradise*, non *Heaven*: `names/Paradise Light` («Luce del Paradiso») e `names/Part the Mists to Paradise`;
  - 0 riscontri fuori whitelist.
- **Lookbehind `(?<!Cielo e )`:** copre i 4 «Sfida / Posizione di Cielo e Paradiso» rimasti in `spells`, `equipment` e `l30`. Per questo la voce di whitelist `l30` `entries/156` si poteva togliere: la regola non la segnala più, e la guardia l'avrebbe data per obsoleta.
- **«paradiso» minuscolo:** resta nelle descrizioni di *Paradise Light* e *Part the Mists to Paradise*, e in due creature (`n3b-01`, `n4c-01`). Sono usi comuni («un idilliaco paradiso pastorale», «qualcosa di simile al paradiso») e la regola, che distingue le maiuscole, giustamente non li vede.
- **Le 4 voci Heaven → Cielo:**
  - «la luce del Cielo» (forma angelica);
  - «se hai scelto il Cielo» (sintonia planare);
  - «trasloca tra i piani verso il Cielo» (montagna fino al cielo);
  - lo stesso per `equipment-combat`.
  - Articoli e maiuscole giusti.
- **`outer-rifts-fratture`** (senza filtro, flag `iu`): 0 «Fenditure Esterne» in tutto `src`. L'unico riscontro è il `motivo` della regola stessa, che la guardia non scansiona. Le 13 correzioni sono:
  - 4 nel testo dell'eidolon demone in `summoner.ts`, compreso il «Piano d'Origine»;
  - 2 in `classSpecializationDescriptionsIt`;
  - 2 in `lotto-2` (Violare le Fratture Esterne);
  - 1 in `feats` (pitborn);
  - 2 in `spells` (forma demoniaca, squarcio immondo).
- **`cavaliere-aquila`** (ora senza filtro): 0 riscontri in tutto `src`. Resta solo il commento di `allyBuffCatalogC1.test.ts:2`, che la guardia non legge. «Cavalieri Aquila» in `equipment` ed `equipment-combat`: 3 occorrenze, uniformi.
- **Mauler = Sbranatore** in `creatures-summon-abilities.json`: è coerente con i nomi già esistenti (Sbranatore di Pietra, Sbranatore Gurgist, Sbranatore Vincolato all'Anima, Sbranatore Assassino…). Non resta nessun «Maciullatore» nei testi delle creature.
- **Glossario:**
  - righe 167, 195 e 257 tutte con Shadow Plane = Piano delle Ombre e Oltretomba = Netherworld;
  - la contraddizione segnalata nella #560 è chiusa.
- **Lezioni:** due righe nuove in `docs/lezioni/testi-creature.md` (voce doppia con `it` vuoto, citazioni che spezzano le frasi). Sono chiare e non duplicate.
- **Shadow Plane nei testi:** `shae` e `leiko` (*Plane of Shadow*) ora dicono «Piano delle Ombre», quindi il rilievo M1 della #560b è chiuso nella base. Tutte le altre voci sono allineate.

## Rilievi

### In attesa del push: D'ziriak (`n2a-03` `dziriak`)
- **Cosa:** l'inglese dice due volte *Netherworld*, ma la prima frase italiana ha «Queste strane creature sono native **del Piano delle Ombre**». La seconda frase («nell'altrimenti cupo Oltretomba») è già giusta.
- **Correzione attesa:** «sono native dell'Oltretomba». Dopo il push conviene rilanciare `shadow.cjs` / `allinea --verifica`.

### B1: «la loro Oltretomba nativa» (`n2a-02` `wayang-whisperblade`)
- **Cosa:** l'inglese dice *their native Netherworld*, quindi «Oltretomba» è giusto, ma la parola è maschile.
- **Correzione:** «lasciando il loro Oltretomba nativo».
  - È lo stesso giro di frase della variante `n3a-03`, «lasciando il loro nativo Piano delle Ombre».
  - È l'unico «la … Oltretomba» in `src/data/i18n`.

## Note
- `classSpecializations.ts:391` ha «Maciullatore Titanico». È l'istinto del barbaro (*Titan Mauler*), non una creatura, e la regola non lo tocca. Se si vuole uniformare Mauler anche lì serve una decisione a parte. Non è un difetto del lotto.
- In `feats.it.json` resta «Cercatore del Paradiso di Jalmeri»: è il nome di Jalmeray, ed è giusto che la regola lo escluda.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git diff` (anche `--word-diff`), `git show`, `git grep` (anche `-P`);
- gli script node `r535/rulescan.cjs`, `shadow.cjs`, `showLot.cjs`.

## Non verificato
- Nessun test eseguito: né `glossarioVietati.test.ts` né le guardie. La simulazione segue `glossarioLib`, ma non salta i link `@UUID` come fa l'opzione `testoDeiCollegamenti`.
- Ho controllato le chiavi `*It` nei `.ts` con un `git grep` dei pattern, non con l'estrattore della guardia.
- Non ho confrontato con l'inglese di Foundry le 4 voci Heaven → Cielo, perché non posso leggere `src/data/pf2e`. Il contesto (montagna celeste, forma angelica, piano dei tratti buono e legale) è quello di Heaven.
- Nessuna prova nel browser.
