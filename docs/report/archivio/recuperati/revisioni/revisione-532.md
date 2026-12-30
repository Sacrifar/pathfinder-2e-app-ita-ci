# Revisione #532: uniformazioni D (claude/uniformazioni-d)

Commit `5732c479d` (uguale a `origin/claude/uniformazioni-d`), base `11b8e3aad`, letto nel worktree `uniformazioni-b-4c958e`: 27 file, +730/−387.

La revisione è in sola lettura. Ho usato:
- il diff di codice e tabelle;
- `r535/chk532.cjs`:
  - tutte le gittate e aree degli incantesimi Foundry con mile, radius o cylinder;
  - i valori brevi cambiati nei 6 JSON di contenuto;
  - il confronto numerico «N miglia» → «M km/m» su tutte le voci cambiate;
  - le rese di Merfolk, Lizardfolk e degli altri popoli in `translations.ts` e nel glossario;
- `r535/show532.cjs`, sui casi sospetti;
- grep dei link `{Conoscenza (…)}` nei talenti.

## Esito: 0 alte, 1 media, 3 basse

## Controlli
- **Codice di `spellText.ts`:** è corretto per tutte le forme reali nei dati. Le gittate e aree con miglia presenti sono «1 / 5 / 10 / 15 / 25 / 100 / 1000 miles», «1-mile burst», «1-mile radius circle», «1-mile-radius circle», «8-mile radius circle» e «60 feet; 10-foot radius, 60-foot tall cylinder». Le verifiche:
  - `milesToMetricIt`:
    - sotto 1 km dà metri (0,5 → 750 m);
    - usa la virgola decimale (22,5; 37,5);
    - mette il punto delle migliaia solo sopra le 3 cifre (1.500, 15.000);
    - arrotonda a 2 decimali.
  - La lingua inglese esce prima: `localizeSpellRange` e `localizeSpellArea` restituiscono il testo così com'è se `language !== 'it'`, e il test lo fissa.
  - L'ordine delle sostituzioni è giusto: prima le frasi intere (cerchio, cilindro), poi le miglia sciolte, poi i piedi. Le misure dentro il cerchio e il cilindro passano da `measureIt`, così non vengono convertite due volte.
  - Le funzioni inverse dell'editor (`spellRangeFromItalian` e `spellAreaFromItalian`) leggono solo i metri, e «750 m» torna esatto (2500 feet). Un «1,5 km» scritto a mano resta testo libero, come prima «1 miglio».
  - I plurali spariscono, perché le unità metriche non ne hanno.
- **Conversioni numeriche:** 197 miglia confrontate nelle voci cambiate, tutte giuste (1 miglio = 1,5 km). I 4 casi segnalati dallo script sono falsi allarmi:
  - «1/2 miglio» → 750 m, giusto (2 volte);
  - «migliore» nelle azioni;
  - «mille miglia» → «migliaia di chilometri», che è un modo di dire, quindi va bene.
  - I Fahrenheit sono giusti: 0 °F = −17,8 → −18 °C; −200 °F = −128,9 → −129 °C.
  - I dadi «1d6 × 37,5 km» e le migliaia «1.500 km» stanno nei testi IT e seguono la stessa convenzione.
- **Conoscenze, argomenti e non nomi di talento:**
  - nei 6 JSON l'unico nome breve cambiato è quello dei 4 talenti Block (`names|Dazzling/Destructive/Disarming/Sweeping Fan Block`); nessun nome di talento «Conoscenza …» è stato toccato;
  - l'unico link `{Conoscenza (…)}` nei talenti è `@Check[dueling-lore…]{Conoscenza (Duello)}`, cioè una prova di abilità: va bene;
  - i nomi di talento citati nella prosa restano (elenco del delegato, sezioni 1 e 6).
- **Sottotipi nuovi (37):** coerenti con le stirpi di `translations.ts` (Androide, Automa, Centauro, Minotauro, Lucertoloide → plurali), con il glossario 226 (ratfolk = rattoidi, lizardfolk = lucertoloidi) e con i nomi di talento (Conoscenze degli Spiritelli, dei Fauni, delle Ninfe, dei Pettegolezzi). Ratfolk = Rattoidi va bene. Unica eccezione: Merfolk (M1).
- **Block → Blocco:** segue Shield Block = Blocco con lo Scudo; Parry resta «Parata». Va bene.
- **Guardie:** non ho trovato falsi positivi. Le regole elencano forme precise, non nomi di talento esistenti («Conoscenza del Drago» al singolare non scatta), e la regola delle miglia richiede un numero o una quantità, quindi «raviolo di miglio» non scatta. Il delegato le riporta verdi su tutti i testi.

## Rilievi

### M1: Merfolk = «Tritoni» contro il glossario
- **Dove:** `src/data/translations.ts:4277`, `'Merfolk': 'Tritoni'`, e il test `backgroundLoreNames.test.ts` (`['Merfolk Lore', 'Tritoni']`).
- **Perché:**
  - Il glossario lo esclude esplicitamente (riga 14): «Marinide (merfolk, non "Tritone", che in D&D è un'altra razza)».
  - In tutta l'app Merfolk è «Marinide»: la stirpe (`translations.ts:51`), le eredità (Marinide Pelagico…), Idratazione (Marinide), il nome del talento Merfolk Lore = «Conoscenza Marinide» (`:1905`) e Merfolk Wavecaller = «richiamaonde marinide» (glossario 178).
  - Con questa resa lo stesso talento si chiamerebbe «Conoscenza Marinide» e darebbe «Conoscenza (Tritoni)».
- **Correzione:**
  - `'Merfolk': 'Marinidi'`;
  - nel test, `['Merfolk Lore', 'Marinidi']`;
  - controllare con un grep che la prosa non dica «Conoscenza (Tritoni)».

### B1: le miglia con il punto decimale inglese non sono gestite
- **Dove:** `spellText.ts:81` (`MEASURE`) e `:94`.
- **Perché:** `(\d[\d,]*)` non accetta il punto. «1.5 miles» diventerebbe «1.7,5 km», perché converte solo il «5». Oggi nei dati non c'è nessun caso del genere, ma succederebbe con un dato nuovo o una creatura.
- **Correzione:**
  - `(\d[\d,]*(?:\.\d+)?)` nei due punti, aggiungendo il caso al test;
  - eventualmente anche «1/2 mile».

### B2: copertura delle guardie
- `conoscenza-forma-estesa` e `conoscenza-aggettivale` hanno solo il flag `u`, senza `i`: non vedono le forme minuscole a inizio frase o dentro un link («conoscenza della guerra»).
- `miglia-in-italiano` riconosce le cifre e alcune parole (un, mezzo, cento, mille…), ma non «due / tre / dieci / venti miglia».
- Oggi non ci sono casi del genere: è solo un rinforzo.
- **Correzione:** aggiungere `i` alle due regole delle Conoscenze, dopo aver verificato che restino verdi, e i numerali in lettere più comuni alla regola delle miglia.

### B3: il report del delegato ha parti superate
- **Sezione 4** (§«Preesistenti e non toccati»): dice che i cerchi escono «1,5 km radius circle centrato su di te». La sezione 7 l'ha corretto.
- **«Nomi DA DIRE», ultima frase:** dice che i popoli «andrebbero aggiunti a `loreSubtypeTranslations`». Il terzo giro lo ha fatto.
- **Sezione «Guardie», secondo giro:** il rosso instabile di `nomiDuplicati` («Luce Rivelatrice») non è spiegato. Va tenuto d'occhio nel giro completo del coordinatore.
- **Cave Worm** resta senza resa: è una sola citazione e una decisione aperta.

## Comandi eseguiti
- `git diff 11b8e3aad 5732c479d` sui file di codice, guardie e tabelle.
- `node r535/chk532.cjs <wt>` e `node r535/show532.cjs <wt>`: leggono soltanto.
- Grep dei link e delle frasi «talento/dedizione + Conoscenza (».

## Non verificato
- Nessun test eseguito: lo stato del delegato è 140 test pertinenti verdi più `test:guardie` verde. `tsc -b` e la suite completa toccano al coordinatore.
- Non ho controllato voce per voce le circa 230 Conoscenze della prosa: ho controllato i nomi, i link e i campioni del report.
- Nessuna prova nel browser (ricette 1-16 del delegato).
