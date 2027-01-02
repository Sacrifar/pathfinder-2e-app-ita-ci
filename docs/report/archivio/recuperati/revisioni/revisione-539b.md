# Revisione #539b: seguito delle organizzazioni (correzioni e tabelle dei nomi)

Commit `5187b4e41` (testa), intervallo `aef354dc2^..5187b4e41`, letto nel worktree `uniformazioni-a-b83e4e`.

Commit del delegato:
- `aef354dc2`: correzioni della revisione #539;
- `5187b4e41`: secondo passo, tabelle dei nomi.

`d79f4154f` (Bugbear Marauder) e i merge non fanno parte di questa revisione.

La revisione è in sola lettura. Ho usato:
- il diff dei due commit e il report `organizzazioni.md` («Elenco», «Secondo passo», «Nomi DA DIRE (revisione #539)»);
- `r535/chk539.cjs`: la guardia applicata ai valori di tutti i `*.it.json`, più la ricerca larga dei residui;
- `r535/chk539c.cjs`: residui di logge, guardie, compagnie e circoli;
- `r535/chk539b.cjs`: le 73 rese cambiate nelle tabelle rispetto a `5e067ef47`, maiuscole, doppioni e residui inglesi;
- `find539.cjs` e `pron.cjs`: dati Foundry.

## Esito: 0 alte, 1 media, 2 basse

## Correzioni della #539
- **M1 fatto.** Gilded Gunners = Pistoleri Dorati, Powderkeg Punks = Teppisti della Polveriera e Bloody Blades = Lame Insanguinate sono:
  - nei testi l41 e l25;
  - nella riga 12 e nelle righe 176 e 206 del glossario;
  - nella guardia;
  - nelle tabelle (lotti 1, 2, 3 e summon).
- **M2 fatto.** Leoni Splendenti nella prosa, background «Leone Splendente», e anche nel test di `spellText` («background Leone Splendente»).
- **M3 fatto.** Tutte le organizzazioni dei background sono tradotte, e così Oaksteward, Rustsworn e Bloodshot Eye. La ricerca larga non trova più nulla nei valori italiani. Restano solo quelli giusti:
  - Aspis, nome proprio;
  - «campagna organizzata Pathfinder Society»;
  - Stag Lord, titolo di un solo PNG;
  - Bellator Mortus, latino;
  - Clan Tolorr.
- **B1 fatto.** Le righe 175, 186 e 206 del glossario non dicono più «in originale».
- **B2 fatto.** Il `motivo` della guardia spiega l'uso di `ignoreMatches` e della whitelist.
- **Dispatch Disciples** = Discepoli del Colpo di Grazia nelle tabelle dei lotti 2 e 5. Nel glossario non resta «Dispaccio».

## Tabelle dei nomi: controlli
- **73 rese cambiate**, tutte uguali all'elenco centrale per le parti che contano: «della Triade Scarlatta», «dell'Alleanza d'Onice», «della Nona Armata», «dei Barbieri Sanguinari», «degli Spazzini di Diobel», «delle Strisce Blu», «della Larva Urlante», «dei Diavoli d'Argento», «del Serraglio Celeste», «degli Incendiari», «della Legione Pura».
- **Coerenza con i testi:**
  - Il Teppista della Polveriera, il Pistolero Dorato, il mercenario delle Lame Insanguinate, l'iniziato dei Giurati della Ruggine, il Custode della Quercia;
  - Coboldo: vedi B1.
- **Iniziali Maiuscole:** sì. Le sole parole minuscole sono preposizioni ed elisioni («d'Onice», «d'Argento»). Fa eccezione «clan» (B1).
- **Ruolo prima del gruppo:** sì; Veterano resta dopo il ruolo («Esploratore Veterano dell'Alleanza d'Onice», «Legionario Veterano della Legione Pura»).
- **Doppioni nuovi:** nessuno, tra lotti 1-6 e `creatures-summon.json` senza maiuscole.
- **Residui inglesi nelle tabelle:** nessuno, né con la regex della guardia né con la ricerca larga.
- **Cento di Hana:** è in `names` del lotto 4 e non è più in `original`. Va bene.
- **Coboldo:** coerente con l'app («Kobold» = «Coboldi» nelle Conoscenze, «coboldo» nei testi).
- **Guardia nuova** in `creatureNameLots.test.ts`: stessa regex, sui `names` e sugli `strikes` dei lotti e sui `names` di `creatures-summon.json`. Va bene. Gli `strikes` di `creatures-summon.json` non sono letti: oggi non contengono organizzazioni.

## Rilievi

### M1: Grim Rictus reso in due modi
- **Dove:**
  - `creature-names/lotto-3.json:129`, «Grim Rictus Bridge Guard» = «Guardia del Ponte dei Grim Rictus»;
  - `lotto-5.json:88`, «Grim Rictus Robber» = «Rapinatore del Ghigno Torvo», dal lotto 5 originale (`8aa83b292`).
- **Perché:**
  - È una banda: Foundry ha due creature dello stesso gruppo in *PFS #4-02 Return to the Grave*, una guardia («Variant guard») e un rapinatore («Variant commoner», con «Power of the Mob»).
  - Lo stesso nome ha quindi due rese, una tradotta e una no. Il delegato lo lascia «da decidere» senza vedere che il lotto 5 lo aveva già tradotto.
- **Correzione (resa consigliata):**
  - Grim Rictus = **Ghigno Torvo**, la resa già in uso nel lotto 5: «rictus» è il ghigno fisso del teschio, «grim» è torvo o cupo.
  - `lotto-3.json:129`: «Guardia del Ponte del Ghigno Torvo».
  - Riga 12 del glossario e tabella dell'elenco: «Grim Rictus = Ghigno Torvo».
  - Guardia: aggiungere `Grim Rictus`.
  - I testi non cambiano: l69 dice solo «rapinatori».

### B1: «Coboldo del clan Artiglio Oscuro»
- **Dove:** `lotto-4.json`, «Dark Talon Kobold».
- **Perché:**
  - «clan» è minuscolo in una tabella a Iniziali Maiuscole;
  - la forma non segue l'elenco («membro: coboldo dell'Artiglio Oscuro») né i testi l60 («Il coboldo dell'Artiglio Oscuro è adiacente…», «…lancia uno strillo furioso»).
- **Correzione:** «Coboldo dell'Artiglio Oscuro».

### B2: «Sgherro delle Figlie del Cocito» al maschile
- **Dove:** `lotto-3.json`, «Daughter of Cocytus Grunt».
- **Perché:**
  - L'organizzazione è femminile per nome (Figlie).
  - Le altre due rese dello stesso gruppo sono al femminile, «Esecutrice» (lotto 3) e «Dura» (lotto 6). Foundry usa «her» per la Tough. Per la Grunt non ci sono pronomi.
- **Correzione:** «Sgherra delle Figlie del Cocito».

## Fuori lista (preesistente, non organizzazione)
`feats.it.json` `dpkGYM2QObR5QbBH`: alla fine della descrizione c'è «Apocalypse Rider» in inglese, già alla base `fe17be59b`. È un archetipo, non un'organizzazione: va nel lotto dei residui.

## Comandi eseguiti
- `git log` e `git diff --stat` dell'intervallo; `git diff` dei due commit su glossario, guardia, testi e test.
- `node r535/chk539.cjs`, `chk539b.cjs`, `chk539c.cjs`, `find539.cjs` e `pron.cjs` su `<wt>`: leggono soltanto.

## Non verificato
- Nessun test eseguito: il delegato riporta `creatureNameLots`, `creatureNames.unique`, `creatureChunks` e `glossarioVietati` verdi.
- Le circa 30 frasi dei background cambiate da M3 le ho controllate con le scansioni e su campioni, non una per una.
- Nessuna prova nel browser.
