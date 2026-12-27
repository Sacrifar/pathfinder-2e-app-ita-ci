# Revisione #660 — testi: KO1, F-9, F-16, F-17 (BRIEF V)

Branch `claude/fix-qa-testi` (bd3ee4cdc), base `lavoro/migliorie-6` a 7c9d8e523. Un commit, 14 file (testi, nomi, glossario, guardie, 3 test).

## Esito

**Approvabile per il codice: 0 alte, 0 medie, 0 basse.** Prima dell'unione serve però l'approvazione dell'utente su due nomi nuovi (F-17) e su un termine nuovo (Signature Trick). L'elenco è sotto.

## Termini italiani nuovi (non presenti in translations.ts né nel glossario a 7c9d8e523)

| Inglese | Prima | Proposta della PR | Dove |
|---|---|---|---|
| Aloof Firmament (studio ibrido del Magus) | Firmamento Aloof | **Firmamento Distaccato** | `classFeatureNamesIt.ts`, `classSpecializations.ts`, `magusHybridStudy.ts`, descrizione Studio Ibrido, `feats.it.json` |
| Laughing Shadow (studio ibrido del Magus) | Ombra Ridens | **Ombra Ridente** (già così in `feats.it.json`, secondo il delegato) | stessi file |
| Aloof Firmament Leap (riga del pannello situazionale, derivata) | Salto del Firmamento Aloof | **Salto del Firmamento Distaccato** | `situationRowNamesIt.ts` |
| Signature Trick (circo, Esegui un Numero: Additional Circus Trick ecc.) | trucco caratteristico | **trucco distintivo** | `feats.it.json` (HCEKLGrnvu8RbfzM e altri), guardia `incantesimo-caratteristico` |

Non sono nuovi: Signature Spell = Incantesimo Distintivo e Versatile Signature = Distintivo Versatile (già nel glossario, riga 438); tutti i nomi di incantesimo messi in maiuscolo, che vengono da `translations.ts` (Muro Cromatico, Inno Coraggioso, Fulmine Vivente, Patto Sacro, Sotto Cieli Senza Sole, Stelle di un Altro Cielo, Velo della Realtà Infranta, Scolpire l'Aspetto `'Sculpt Appearance'`, Parlare con la Magia `'Speak With Magic'`). Restano com'erano: Ferro Inesorabile, Maelstrom Resurgente, Rinforziatore Scintillante, Campitura Stellata, Albero Tortuoso. Il delegato ha aggiunto la riga 440 del glossario con le proposte segnate «da approvare».

## Punto per punto

- **KO1**: «incantesimo/i caratteristico/i» → «distintivo/i» in 6 descrizioni di talenti, compreso Distintivo Versatile. Nuova guardia `incantesimo-caratteristico` in `glossario-vietati.json` (regex su incantesimo/i e trucco/hi seguiti da «caratteristico/i»). «Caratteristico» resta permesso nel senso comune e per l'Arma Caratteristica: la regex non li prende. OK.
- **F-9**: i nomi in `<em>` ora seguono la mappa dei nomi (`getContentNameIt`). «Muro Cromatico rosso»: il colore resta minuscolo, e il test lo accetta come una sola parola in più. Il test nuovo scorre tutte le descrizioni italiane (`src/data/i18n/*.json` tranne equipment, `classFeatureDescriptionsIt`) e confronta ogni `<em>` con i nomi di incantesimo. Va bene; due limiti, non rilievi:
  - il titolo del test dice «in corsivo o tra virgolette», ma controlla solo `<em>`;
  - non scorre `src/i18n/it.ts` né i `descriptionIt` di `translations.ts`.
- **F-16**: «minacia» → «minaccia» in `champion.theChampionIsAnEmissary`. Nuova guardia `minacia-refuso`. OK.
- **F-17**: nomi sostituiti in modo coerente in tutti i punti trovati con grep. Test `magusItalianNames`.
  - Nota (non rilievo): in `src/icons/names.ts` restano le etichette «Firmamento distante» e «Ombra ridente». `iconLabels` non ha lettori fuori dal file, quindi l'utente non le vede. Da allineare se si tocca il file.
- Equipaggiamento (`equipment-combat.it.json`, pettorale del Raggio Prismatico): «caratteristico» → «distintivo» nel senso di incantesimo distintivo. Coerente.

## Test

Significativi. Le due guardie nuove hanno un test (`glossarioVietati`). La scansione F-9 copre più di 500 link e ogni `<em>`. Il delegato non ha lanciato `test:guardie` né `tsc -b`; io non ho lanciato test.

## Delta bd3ee4cdc..380e7c449 (2 commit: 9d7ce09dd più il report di consegna)

**Non approvata: 1 bassa (B1). Il resto va bene.**

### B1 (bassa): l'estensione del test F-9 a it.ts e translations.ts non controlla niente

`nomiIncantesimiNelleDescrizioni.test.ts` aggiunge `src/i18n/it.ts` e `src/data/translations.ts` ai file scansionati. Il titolo del test ora dice «vale anche per it.ts e translations.ts». La scansione però cerca solo `<em>…</em>`, e a 380e7c449 nessuno dei due file contiene un `<em>` (`grep -o '<em>[^<]{4,80}</em>'` dà 0 righe in entrambi). In quei file i testi sono semplici, senza HTML. Per i due file il test non trova niente e quindi non può mai fallire, anche se un nome di incantesimo venisse scritto in minuscolo: dà una copertura che non c'è. Il limite che avevo segnalato al primo giro («non scorre it.ts né translations.ts») resta com'era, ma ora il test dice il contrario.
- Ricetta: in `src/i18n/it.ts` scrivi una stringa con «muro cromatico» in minuscolo e lancia il test: resta verde.
- Oggi non c'è un difetto nascosto. Ho cercato nei due file i testi minuscoli tra «»: nessuno è un nome di incantesimo.
- Rimedio, a scelta:
  - (a) togliere i due file dalla lista e la frase dal titolo, lasciando il limite dichiarato;
  - (b) se si vuole la copertura, per i due file controllare quello che usano davvero: le etichette tra «» confrontate con la stessa mappa dei nomi, con le stesse eccezioni. Aggiungere un controllo che la scansione trovi almeno un'etichetta per file, così il test non torna vuoto.

  Consiglio (a): costa meno e i due file oggi non hanno nomi di incantesimo in minuscolo.

### Il resto

- **Icone** (`src/icons/names.ts`): `aloof-firmament` → «Firmamento Distaccato», `laughing-shadow` → «Ombra Ridente». Il test `magusItalianNames` le fissa. OK.
  - Nota (non rilievo): le altre etichette degli Studi Ibridi nel catalogo restano diverse dai nomi del glossario: «Distesa stellata» (Campitura Stellata), «Targa scintillante» (Rinforziatore Scintillante), «Maelstrom risorgente» (Maelstrom Resurgente), «Ferro inesorabile» in minuscolo. Fuori da `names.ts` il catalogo è importato solo come tipo (`IconName`) e dal test, quindi le etichette non si vedono. Da allineare se il catalogo arriva un giorno in interfaccia.
- **Glossario**: la riga del lotto V ora dice «approvati dall'utente» e aggiunge «Salto del Firmamento Distaccato», l'etichetta dell'icona e Signature Trick = trucco distintivo. Coerente con i quattro termini approvati e con la memoria del progetto.
- Il report di consegna `docs/report/fix-qa-testi-v.md` è solo documentazione.

Non ho lanciato test: il coordinatore riferisce le guardie verdi.

## Delta 380e7c449..3e2ff099b (1 commit)

**B1 risolto. Resta 1 bassa (B2): un'etichetta d'icona non allineata, che l'utente non vede.**

### B1 risolto

Per `it.ts` e `translations.ts` il test cerca le etichette tra `«…»`; per gli altri file cerca `<em>`. Le regole sono le stesse: nome intero, oppure nome più una parola minuscola; confronto con la stessa mappa dei nomi; segnalazione se l'etichetta non comincia con la forma maiuscola. Per i due file c'è anche il controllo che trovi almeno un'etichetta. Oggi ce ne sono diverse, per esempio «per 1 minuto» e «dinamo a percussione». Con «muro cromatico» scritto in `it.ts` il test segnalerebbe l'errore. Il titolo ora dice esattamente quello che fa. OK.

### Etichette delle icone, confronto con translations.ts e con l'app

| Icona | Etichetta | translations.ts / classSpecializations | |
|---|---|---|---|
| hybrid-study | Studio Ibrido | Studio Ibrido | ✓ |
| sparkling-targe | Rinforziatore Scintillante | uguale | ✓ |
| starlit-span | Campitura Stellata | uguale | ✓ |
| aloof-firmament | Firmamento Distaccato | uguale (approvato) | ✓ |
| inexorable-iron | Ferro Inesorabile | uguale | ✓ |
| laughing-shadow | Ombra Ridente | uguale (approvato) | ✓ |
| unfurling-brocade | Vestito Srotolante | uguale (anche `classFeatureDescriptionsIt/magus.ts`) | ✓ |
| resurgent-maelstrom | Maelstrom Resurgente | uguale | ✓ |
| twofold-tine | Doppia Punta | uguale (translations.ts:3206, magusHybridStudy, riga situazionale «Doppia Punta intensificata») | ✓ |
| twisting-tree | Albero Tortuoso | uguale | ✓ |
| **volatile-spark** | **«Scintilla volatile»** | **Scintilla Volatile** (translations.ts:3207, classSpecializations:1030, magusHybridStudy:79) | ✗ B2 |

Nessun nome nuovo: le dieci rese allineate esistevano già nell'app.

### B2 (bassa): «Scintilla volatile» non allineata

Volatile Spark è uno dei 10 Studi Ibridi, e la descrizione dello Studio Ibrido lo elenca come «Scintilla Volatile». Il commit dice di aver allineato tutte le etichette, ma questa (`icons/names.ts:320`) resta in minuscolo e manca anche dalla lista del test `magusItalianNames`.
- Impatto per l'utente: nessuno. Fuori dal file il catalogo è usato solo come tipo e dal test.
- Rimedio: «Scintilla Volatile» a `names.ts:320` e `'volatile-spark': 'Scintilla Volatile'` nella lista del test.

Nota (non rilievo): l'icona `twisting-tree` serve anche come simbolo della sezione Eredità nel pianificatore (`levelSections.ts:81`). Ora la sua etichetta è «Albero Tortuoso», ma l'etichetta non si vede, quindi non cambia niente.

## Comandi eseguiti

`git fetch`, `git diff --word-diff 7c9d8e523...origin/claude/fix-qa-testi`, `git grep` dei nomi in `translations.ts`, `GLOSSARIO-IT.md`, `src/data/i18n` alla base e sul branch, lettura del Foundry `additional-circus-trick.json`.

## Da ricontrollare nel browser

- Bardo (musa Polimata) 4° → classFeat4-0 → «Distintivo Versatile»: la descrizione dice «incantesimi distintivi», mai «caratteristici». 1440 IT.
- Mago 18° → cerca il talento o l'incantesimo che cita Muro Cromatico: «Muro Cromatico rosso» (nome maiuscolo, colore minuscolo).
- Finestra Campione → Panoramica: «…alla minaccia del male».
- Magus → finestra → Studio Ibrido: «Firmamento Distaccato», «Ombra Ridente» (dopo l'approvazione dei nomi); pannello situazionale: «Salto del Firmamento Distaccato».
