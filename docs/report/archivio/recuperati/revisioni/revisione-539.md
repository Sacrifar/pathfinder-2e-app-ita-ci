# Revisione #539: organizzazioni tradotte (claude/organizzazioni → lavoro/migliorie-6)

Commit `36af756e7` (testa della PR), base `fe17be59b`, letto nel worktree `uniformazioni-a-b83e4e`.

La revisione è in sola lettura. Ho usato:
- il diff di guardia, `translations.ts`, `backgroundLoreNames.test.ts` e glossario;
- il report del delegato `docs/report/organizzazioni.md`;
- `r535/chk539.cjs`: applica la regola `org-organizzazioni-in-inglese` come `glossarioLib.ts` (solo valori, senza `en`/`name`/`creatures`, testo dei collegamenti compreso), e cerca in tutti i `*.it.json` altri nomi inglesi di organizzazioni non coperti dalla guardia;
- `r535/find539.cjs`: description e blurb Foundry dei casi dubbi.

## Esito: 0 alte, 3 medie, 2 basse

## Controlli
- **Elenco delle rese:**
  - le rese sono coerenti tra loro e con quelle già in uso (Cavalieri Infernali, Società dei Pathfinder, Legione Pura, Lama del Leone, Lega Aurea, Artiglio del Crepuscolo, Giardinieri Grigi);
  - genere e articoli sono giusti: la Triade Scarlatta, l'Alleanza d'Onice, gli Spazzini di Diobel, le Strisce Blu, gli Scuoiatori, le Figlie del Cocito, il Mezzogiorno Nero;
  - i nomi propri restano (Consorzio Aspis / «agente dell'Aspis», Cento di Hana, Spazzini di Diobel);
  - le sette rese del lotto 5 coincidono.
  - Unica incoerenza: Bright Lions (M2).
- **Testi:** la guardia, applicata ai soli valori italiani di tutti i `*.it.json`, dà **0 violazioni**. Le chiavi `en`, `name` e `creatures` sono intatte, come dice il delegato.
- **Guardia:**
  - non ho trovato falsi positivi: è sensibile alle maiuscole (flag `u`), quindi «firebrand» minuscolo non scatta;
  - «campagna organizzata Pathfinder Society» e «organized play della Pathfinder Society» passano, mentre «la Società dei Pathfinder» non scatta;
  - le tabelle dei nomi (`creature-names`, `creatures-summon.json`) non sono `*.it.json`, quindi l'unione dei lotti 1-6 non la rende rossa.
- **Conoscenze dei background:** Firebrand = Incendiari e Roseguard = Guardia della Rosa sono in `loreSubtypeTranslations`. Sono tolte dai `PROPER_NAMES` del test, e i due background hanno ognuno il suo caso. Va bene.
- **Glossario:** la riga 12 nuova supera in modo esplicito le vecchie «organizzazioni in originale», e le righe delle tranche rimandano a lei. Restano tre frasi superate (B1).
- **Restano in originale, giustamente:**
  - Bellator Mortus (latino, non inglese);
  - Stag Lord: è il titolo di un solo PNG e un titolo da solo resta, regola 4.

## Rilievi

### M1: Gilded Gunner, Powderkeg Punk e Bloody Blade sono bande, non titoli di PNG
- **Dove:**
  - il report (`organizzazioni.md:70`) li mette tra i «titoli e soprannomi di PNG»;
  - testi `creatures-tranche-texts/l41.it.json` voci 66 e 113 («Il Powderkeg Punk subisce…», «Il Gilded Gunner effettua…») e `l25.it.json` voci 85 e 86 («il mercenario Bloody Blade»);
  - glossario riga 205 («Bloody Blade Mercenary = mercenario Bloody Blade»).
- **Perché:** i dati Foundry mostrano più creature per ogni nome, quindi non si tratta di persone.
  - Gilded Gunner Assassin / Goon / Safecracker, *Cradle of Quartz*; il blurb dice «Veteran Gilded Gunner», «Various criminals».
  - Powderkeg Punk Bombardier / Gunner, *Punks in a Powder Keg*; il blurb dice «Various arsonists», «Various gang toughs».
  - Bloody Blade Mercenary, *Hellknight Hill*, è un mercenario della compagnia Bloody Blades.
  - Con la decisione del 2026-12-06 si traducono.
- **Correzione (rese consigliate):**
  - Gilded Gunners = **Pistoleri Dorati** («l'assassino dei Pistoleri Dorati», «Assassino / Scagnozzo / Scassinatore dei Pistoleri Dorati»);
  - Powderkeg Punks = **Teppisti della Polveriera** («il teppista della Polveriera»; Bombardiere / Pistolero dei Teppisti della Polveriera);
  - Bloody Blades = **Lame Insanguinate** («il mercenario delle Lame Insanguinate», anche alla riga 205 del glossario).
  - Vanno aggiunte alla riga 12 e alla guardia (`Gilded Gunners?|Powderkeg Punks?|Bloody Blades?`). Le tabelle si allineano nel secondo passo.

### M2: Bright Lions = «Leoni Luminosi» contro la resa già in uso «Leone Splendente»
- **Dove:**
  - `backgrounds.it.json`: il nome «Bright Lion» = «Leone Luminoso» (c'era già) e la nuova prosa «Sei un membro dei Leoni Luminosi…»;
  - glossario riga 12 e tabella del report, riga 63.
- **Perché:**
  - l'archetipo ha già un nome visibile: Bright Lion Dedication = «Dedizione del Leone Splendente» (`feats.it.json`, 2 voci);
  - la regola del lotto stesso dice che «le rese già in uso vincono»;
  - oggi la stessa organizzazione ha due nomi, uno nel background e uno nell'archetipo.
- **Correzione:**
  - **Leoni Splendenti** nella prosa e nella riga 12;
  - nome del background «Bright Lion» = «Leone Splendente», da segnalare come nome DA DIRE;
  - nella guardia non cambia nulla.

### M3: organizzazioni dei background ancora in inglese e fuori dalla guardia
- **Dove:** `backgrounds.it.json`, per esempio:
  - «dal Sisterhood of the Golden Erinyes… dalla Sisterhood» (`cgtz9HOuikwxSWaK`, anche al genere sbagliato: «dal Sisterhood»);
  - «la Export Guild» (`vmdhw37F22FCMm50`, 2 volte);
  - «Sandpoint Mercantile Guild» e «Scarnetti Consortium» (`dxWY1emPz8Jr0fyG`);
  - «la Ironfang Legion» (`lqjmBmGHYRaSiglZ`).
  - In tutto il report ne elenca circa 25 (`organizzazioni.md:152-156`: logge, guardie, Envoy's Alliance, Circle of Open Hands, Lonely Army…).
  - Testi delle creature: Oaksteward (lotto-1), Rustsworn (l63), Bloodshot Eye (glossario 185).
- **Perché:**
  - la decisione dell'utente vale per tutte le organizzazioni traducibili;
  - il delegato le rimanda a un «prossimo passo» che nessuno ha ancora deciso;
  - la guardia non le conosce, quindi niente impedisce che restino così.
- **Correzione:** il minimo è decidere dove vanno, non necessariamente in questa PR:
  - o un lotto successivo, scritto in HANDOFF;
  - oppure qui, almeno per le 5 dei background citate sopra: Sorellanza dell'Erinni d'Oro, Gilda delle Esportazioni, Gilda Mercantile di Sandpoint, Consorzio Scarnetti, Legione Zannaferro. Poi vanno aggiunte alla guardia.

### B1: tre frasi del glossario dicono ancora «in originale»
- riga 175: «eccezione alla regola dei clan in originale»;
- riga 185: Sister of the Bloodshot Eye, «l'organizzazione resta in originale»;
- riga 205: «mercenario Bloody Blade» (vedi M1).

La riga 12 le supera, ma chi legge una riga sola trova la regola vecchia. **Correzione:** toglierle o rimandare alla riga 12.

### B2: l'eccezione della guardia per il prodotto è stretta
Il lookbehind ammette solo «organizzata » e «organized play della ». Un titolo di libro come «Pathfinder Society Guide», o una nota con «della Pathfinder Society Organized Play», farebbe scattare la guardia. Lo stesso vale per «Hellknight Hill» come titolo d'avventura. Oggi non c'è nessun caso. **Correzione:** se capita, usare `ignoreMatches` o la whitelist della guardia invece di allargare l'espressione.

## Caso aperto: «Discepoli del Dispaccio»
**Resa consigliata: «Discepoli del Colpo di Grazia».** Il membro è «Discepolo del Colpo di Grazia»: Novizio, Apprendista, Veterano e Capitano dei Discepoli del Colpo di Grazia.

I motivi:
- I Dispatch Disciples vengono da *Under the Eye of the Mantis* (PFS #6-99). Sono combattenti con il mantello cremisi, legati all'ambiente dei Red Mantis.
- Qui «dispatch» vuol dire «finire, uccidere» (*to dispatch a foe*), non «messaggio». «Dispaccio» (e anche «Messaggeri» o «Corriere») prende il senso sbagliato.
- Scarto «Esecuzione», perché nel progetto Esecutore = Enforcer.
- Alternativa: «Discepoli dell'Eliminazione».

Nei testi non cambia nulla, perché dicono solo «il discepolo». La resa va nella riga 12, nella guardia (già c'è `Dispatch Disciples?`) e nelle tabelle dei lotti 5 e 6 nel secondo passo.

## Comandi eseguiti
- `git diff fe17be59b 36af756e7` su guardia, `translations.ts`, test e glossario; `git grep` sulle rese.
- `node r535/chk539.cjs <wt>`: 0 violazioni della guardia, più l'elenco dei residui (sezione M3).
- `node r535/find539.cjs <wt> …`: legge soltanto i dati Foundry.

## Non verificato
- Nessun test eseguito: il delegato riporta i test pertinenti e `test:guardie` verdi.
- Non ho riletto voce per voce le circa 45 modifiche di testo. Ho controllato la guardia su tutti i valori e i campioni del report.
- Non ho controllato la parte 2 (testi allineati ai lotti) oltre ai campioni.
- Il conflitto atteso con la #532 (backgrounds, equipment, spells) va risolto con un rebase: non l'ho provato.
- Nessuna prova nel browser.
