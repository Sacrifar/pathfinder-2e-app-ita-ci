# Revisione della PR #478 (lotto N5: nomi delle altre 701 evocazioni)

Branch `claude/evocazioni-n5` (fino a `853b26eea`, compreso il commit «Lurker In Light Logorato dal Viaggio»), base `origin/lavoro/migliorie-6`. Revisione in sola lettura (`git show`, `git diff`, `git grep`, script node nello scratchpad).

## Esito

**0 alte, 0 medie, 2 basse.**

## Controlli fatti

1. **Nomi scritti = tabella approvata.** Uno script nello scratchpad legge le tabelle A-D del report e le confronta con le voci aggiunte ai JSON (base contro branch):
   - `qualifiers`: 17 su 17 aggiunti, valori identici;
   - `names` di `creatures-summon.json`: 181 su 181, identici (Travel Worn Lurker In Light = «Lurker In Light Logorato dal Viaggio» dopo `853b26eea`, come la decisione del coordinatore);
   - `strikes`: 102 su 102, identici;
   - `names` di `creatures-original.json`: 102 su 102 della tabella B, nessuno in più; `traits` + `ghul`;
   - nessuna voce in più rispetto alle tabelle e nessuna voce già esistente modificata.
   - Tra `606adde40` (proposte) e la versione finale le proposte del report non cambiano, salvo la grafia di Lurker decisa dal coordinatore.
2. **Doppioni.**
   - Nelle tabelle di `creatures-summon.json` le uniche rese doppie sono Flame of/Of Justice e Hunk Of/of Meat: stessa voce inglese con altre maiuscole e stesso valore, volute (D12, test).
   - Nessuna resa nuova coincide con un nome lasciato in originale.
   - Contro i `names` di tutti i `*.it.json`: due coincidenze, entrambe sulla stessa voce inglese e quindi coerenti: Storm Lord = «Signore della Tempesta» (incantesimo omonimo), Razor's Edge = «Filo del Rasoio» (talento omonimo).
   - Ho fatto anche il controllo per chiave inglese, senza maiuscole, sulle 300 chiavi nuove: nessuna chiave di nomi o Colpi esiste già con un'altra resa. Le sole differenze sono due qualificatori, Crushing (D8: «Schiacciamento»; la runa è «Schiacciante») e Underwater («Subacquea», al femminile per la Spugna; l'oggetto è «Subacqueo»). Sono contesti e tabelle diversi, approvati: non sono rilievi.
   - Chiavi contro i dati veri: le 181 chiavi nuove di `names` e i 102 nomi nuovi in originale sono tutti nomi base delle creature dell'elenco generato (701 righe, gruppi tra parentesi tolti). Ogni nome base dell'elenco, draghi esclusi (tabella dei tipi), trova una resa in `names` o in originale: 0 irrisolti.
   - Ho cercato le chiavi inglesi nuove (nomi e Colpi) nei campi `it` dei testi e delle descrizioni delle creature. Ci sono solo le 4 frasi di Cairn Wight ed Erinys, che il branch allinea. La scansione gira sulla copia del mio worktree (`6c53aa312`, un po' più vecchia della base).
3. **File giusti.**
   - Nomi tradotti, qualificatori e Colpi stanno in `creatures-summon.json`; nomi e tratto in originale in `creatures-original.json`.
   - `TRAIT_IT`: inevitable = Inevitabile, wraithvine = Liana dei Wraith.
   - Armi dei Colpi coerenti con `equipment.it.json` (Spada Bastarda, Arco Lungo Composito, Ascia Bipenne, Fioretto, Main-Gauche, Glaive al femminile come nei testi degli oggetti, Abisio, Oricalco, Inubrix, Pietra dell'Eone, Colpo Potente).
4. **Le 4 frasi del bestiario** (`creatures-bestiary-texts/lotto-1.it.json`: 4150, 4173, 4308; `lotto-2.it.json`: 4208).
   - Le sostituzioni sono solo «cairn wight» → «wight dei tumuli», «erinys» → «erinni» e «tiro salvezza di» → «su», con concordanze giuste.
   - Nelle cartelle dei testi non resta nessun «erinys» o «cairn wight» nei campi `it`. Anche la riga 4196 dice già «dell'erinni».
   - In `equipment.it.json:9439` resta solo un `@UUID[…Actor.Erinys]`, che è un'annotazione.
5. **Regola «su».** Nessun «tiro salvezza di …» aggiunto nel diff. Le occorrenze nelle righe aggiunte sono solo citazioni nel report.
6. **Glossario.** La riga «Creature N5» è coerente con le tabelle: casi D, qualificatori, Colpi, tratti e Lurker con la grafia nuova. Anche «Veleno di Web Lurker» (riga 305) resta coerente con Web Lurker in originale.
7. **Script `extract-mc-texts.mjs`.**
   - Con `--set mc` (il valore di partenza) cartella, prefisso `t`, criterio `MC_PACKS`, `_nota` e `fascia` sono identici a prima, verificato leggendo il codice. Le esclusioni `elsewhere` non cambiano per i lotti T: i lotti E escludono già i testi presenti nei file T.
   - Il calcolo `spellsOf` gira anche con `mc`, ma serve solo all'elenco.
   - I lotti E sono riproducibili: criterio deterministico, `--expect-first` sul confine, elenco generato con 701 righe. L'avvertenza sui confini che si spostano quando `abilityNameIt` cambia è scritta nel report.
   - Non ho rilanciato i `--dry`: niente controlli pesanti, e servono i dati generati nel worktree.
8. **Test.**
   - `creatureN5.test.ts` copre i casi D, i qualificatori, una sigla (D16), i nomi in originale, i Colpi con le due maiuscole e i tratti. Le attese coincidono con i JSON, compresa la grafia Lurker dopo `853b26eea`.
   - `creatureChunks.test.ts`: 13 chunk, conto giusto.

## Rilievi

### Bassa

- **B1 — `scripts/extract-mc-texts.mjs:10`.** L'esempio d'uso dice `--set evocazioni --min-level -1 --max-level 25`, mentre il report (sezione 2) e l'intestazione dell'elenco generato usano `--max-level 15`. Il risultato è lo stesso, perché al rango 10 non ci sono creature oltre il livello 15. Chi copia l'esempio ottiene però un comando diverso da quello della tabella dei lotti, e senza `--expect-first`. **Proposta:** `--max-level 15` nell'esempio, come nel report.

- **B2 — `docs/GLOSSARIO-IT.md:157`.** «Restano in originale **altri** 102 nomi», ma la frase subito prima nomina già Web Lurker, Lurker In Light e Grimstalker in originale, e anche quei tre sono fra i 102 della tabella B del report. **Proposta:** «Restano in originale in tutto 102 nomi», oppure «altri 99».

## Non verificato

- Per i Colpi non c'è un elenco indipendente nel branch: le chiavi coincidono con il report, ma non le ho confrontate con i Colpi veri del bestiario.

- Non ho rieseguito i `--dry` T13-T15 ed E1-E10, né le guardie: niente controlli pesanti da revisore. L'invarianza di `--set mc` viene dalla lettura del codice; gli esiti dei `--dry` sono quelli del report.
- Niente prova nel browser: valgono le ricette del report.
- Le rese approvate non le ho rigiudicate: sono decisioni dell'utente. Ho controllato solo che siano scritte come approvate e che non si scontrino con nomi esistenti.
