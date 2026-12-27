# Nomi italiani ufficiali, lotto 1: abilità e condizioni

## Esito

Fatto, ramo `claude/nomi-lotto1` (base `d892a277f`), niente commit come da brief. Dodici termini allineati ai manuali italiani in dati, codice, guardie, glossario e mappa.

| Inglese | Prima | Ora | JSON | codice | banco, audit, fixture | test | totale |
|---|---|---|---|---|---|---|---|
| Lore | Conoscenza | Sapienza | 1389 | 258 | 35 | 479 | 2161 |
| Stupefied | Stupefatto | Sbigottito | 1310 | 38 | 1 | 5 | 1354 |
| Drained | Prosciugato | Risucchiato | 1255 | 43 | 1 | 27 | 1326 |
| Enfeebled | Infiacchito | Indebolito | 1092 | 36 | 16 | 46 | 1190 |
| Intimidation | Intimidire | Intimidazione | 442 | 126 | 18 | 41 | 627 |
| Performance | Intrattenere | Esibizione | 441 | 71 | 10 | 36 | 558 |
| Recall Knowledge | Ricordare Conoscenza | Ricordare Conoscenze | 362 | 68 | 2 | 16 | 448 |
| Quickened | Velocizzato | Accelerato | 205 | 5 | 0 | 2 | 212 |
| Encumbered | Sovraccarico | Ingombrato | 75 | 0 | 0 | 0 | 75 |
| Helpful | Disponibile | Collaborativo | 47 | 0 | 0 | 0 | 47 |
| Unfriendly | Scortese | Maldisposto | 39 | 0 | 0 | 0 | 39 |
| Persistent damage (condizione) | Danni Persistenti | Danno Persistente | 18 | 2 | 0 | 6 | 26 |
| **Totale dello script** | | | **6675** | **647** | **83** | **658** | **8063** |

I conteggi sono dello script; le correzioni a mano (sotto) si aggiungono. Nel codice gli zeri di Ingombrato, Collaborativo e Maldisposto vogliono dire che le poche voci (`translations.ts`, `it.ts`) sono state cambiate a mano.

## File e comportamento

**Conteggi per file (i maggiori).**
- JSON, 130 file: `feats` 998, `equipment` 897, `backgrounds` 757, `spells` 528, `equipment-combat` 186, `actions` 114, `conditions` 19; il resto sono i file delle creature (`l63` 68, `l56` 61, `bestiary/lotto-1` 53, `lotto-2` 49, `e07` 48, `l43` 48 e via a scendere).
- Codice, 122 file: `translations.ts` 106, `it.ts` 100, `animist.ts` 31, `ritualTextsIt.ts` 26, `classSpecializations.ts` 24, `weaponRunes.ts` 20, `classSpecializationDescriptionsIt.ts` 19, `thaumaturge.ts` 17, `heritageDescriptionsItParts/part4.ts` 16, `sorcerer.ts` 13.
- Banco, audit e fixture, 35 file (`atteso.schema.ts` 11, `situazioni.ts` 6, nove file di fixture 29 in tutto); test, 151 file.

**Strumento.** `scripts/rename-skills-conditions-it.mjs` (`--dry` per la prova): decide dal testo inglese della stessa voce, sistema articoli, preposizioni e accordi, elenca i dubbi. Test: `src/utils/renameSkillsConditionsIt.test.ts`.

**Schede salvate.** «Conoscenza (X)», «Conoscenza: X», «X Conoscenza» si ritrovano come prima; in più le stesse forme con «Sapienza». Anche «Intimidire» e «Intrattenere» salvati restano validi (`FORMER_SKILL_NAMES_IT` in `src/data/skills.ts`). I dati salvati non vengono riscritti: cambia solo la lettura.

**Altri lettori controllati:** `loreNames.ts`, `loreIncreases.ts`, `loreSources.ts`, `knownLore.ts`, `kreightonCrossover.ts`, `monsterConditionRolls.ts`, `featChoiceDisplay.ts`, `prerequisiteFixedIt.ts`, `prerequisitePhrasesIt.ts`, `planOptionOrder.ts`, `planChoiceSummaryLabel.ts`, banco (`scelteTesto.ts`, `copioneBrowser.ts`, `sessione.ts`, `comandi.ts`), oracolo.

**Guardie ribaltate:** `glossario-vietati.json` (nuove `abilita-nomi-precedenti` e `condizioni-nomi-precedenti`, altre aggiornate), `glossario-whitelist.json`, `enfeebledTermScan`, `drainedTermScan`, `creatureSkillNamesItScan`, `condizioniAccordateScan` (baseline 88 → 87), `creatureConditionCase`, `condizioniMaiuscole.*`. Aggiornati anche `GLOSSARIO-IT.md` e `MAPPA-APP.md`.

### Nomi di talenti e oggetti cambiati

- **Talenti:** Accedere alla Sapienza (Access Lore), Sapienza Aggiuntiva (Additional Lore), Ricercatore di Sapienza Determinato, Sapienze dei Fauni, Sapienza delle Leggende Popolari, Carpire la Sapienza (Glean Lore), Sapienza dei Pettegolezzi, Sapienze dei Gremlin, Cercatore di Sapienza (Lore Seeker), Sapienze delle Ninfe, Sapienze degli Spiritelli, Sapienza Inconfondibile (Unmistakable Lore), Sapienza Diversa (Diverse Lore), Sapienza dei Non Morti, Esibizione Versatile (Versatile Performance, era «Intrattenimento Versatile»), Sapienza Esoterica (Esoteric Lore), Sapienza Alchemica.
- **Talenti di stirpe «X Lore»** → Sapienza Anadi, Androide, Athamaru, Automa, Animale Risvegliata, Azarketi, Felina, Centauro, Conrasu, di Clan, Nanica, Elfica, Fetchling, Ghoran, Kholo, Goblin, Goloma, Tripkee, Halfling, Hobgoblin, Nata dai Jotun, Kitsune, delle Squame di Drago, Kobold, Leshy, Lucertoloide, Marinide, Minotauro, Nagaji, Orchesca, dei Rattoidi, Samsarana, Sarangay, Elementale, Shisk, Shoony, Strix, Surki, Tanuki, Tengu, Vanara, Cangiante, Vampiro, del Drago, del Camminatore del Crepuscolo, Assiomatica, Nefilim, del Progenitore, Vishkanya, Wayang, Bugbear.
- **Oggetti:** Stendardo Accelerato (Quickened Standard).
- **Creature e loro voci:** Troll Risucchiato Incatenato, Risucchiato dal Cottage, Sapienza (Scheletri), Sapienza (Vogorond), i due bonus lunghi del bestiario che elencano le condizioni, il bonus contro le prove di Intimidazione.
- **Altro:** Sapienza (Mutageno), riga del Mutageno Cognitivo.

### Frasi riscritte a mano

Dove l'italiano non usava la parola attesa e lo script non poteva vederla:
- **Performance** detta «Intrattenimento», «Spettacolo» o «prove di Esibirsi»: 12 voci di `equipment` (`vl5dww56cbXo9QnP`, `kScHu3XS3XPvN9Db`, `8rQ7HkUtSa8so0Et`, `Wv0ck7AMP0s0jIue`, `3AjyXlvLUx4c2RCi`, `5nqxkc2OlZAPpU4t`, `rpJkRikW4wYibApn`, `idZvtwLg0E3AWnur`, `CNkugF5infTbBDsF`, `yUSrm2I9aygMeME6`, `yw1kPxsdCoDUzOaE`, `EKYjF0GuuBkmMD1J`), 3 di `feats` (`9tXGk4h9Bw3Wcnra`, `8x3wqCZgYzJiSyR1`, `d26S1yVaOlNgayuX`), 2 di `spells` (`p6ebe2PliRkGbmiV`, `CuRat8IXBUu9C3Yw`).
- **Recall Knowledge** detta «Ricordare Nozioni» o simili: `WTVLL9xk0Tk87w93`, `mbmjj0LKVuI4Zl81`, una voce di `bestiary/lotto-1`.
- **Lore** rimasta in inglese o al plurale sbagliato: `wJOW9YfEp5RDYHc1`, `GjQZMmw2sz8OyLxj`, `G4luLo1IEtDben39`, `z8lwQLmqyhjcvibq`, `zZwpFG8FY0Qwgz7e`, `49TMxb8OA1Pp7AiF`, `OyOpHPOXC08bffVR` (×2), `APDrC83QljsyHenB`, «Sapienza (Astronomia)», «(Sport)», «(Gilde)», «(Katapesh)», «(Mercantile)».
- **Quickened** detta «rapido» o «veloce»: Colpo Magico Supremo e Fiale Abbondanti (`it.ts`), Paragone della Rapidità (×3), runa Colpo Rapido, Automazione Completa dell'Inventore.
- **Stupefied** detta «Stupito»: Mente Insondabile dell'eidolon (`eidolonTemplates.ts`, `petAreaDamage.ts`).
- **Encumbered** detta «appesantito»: `bh2jHyyYrkLMsIdX`; più 3 «prima di essere Ingombrato».
- **Unfriendly** detta «ostile» o «non amichevole»: Demagogue's Calling, Hunter's Calling (`_concesse.ts`); Comandare un Animale in `l27`.
- **Costrutto della frase**: `l11` («può usare Esibizione, recitando, per Impersonare»), `t05`, `l24`, `l40`, `l67`, `t09`, `ogE04B74e90cyCUz`, 9 voci di `feats` (`BBj6jrdyff7QOgjH`, `C0Tcelg3BAPhML6J`, `SfBXPmADMFiZIBQt`, `lk80TBn933RECRD7`, `OYrcbyaV3v8ycksj`, `DqPZCCbWzfMMGFI8`, `bVng7Mkrj4UnQzLo`, `EBqnbiuVL0ULFJWX`, `BnBGDllQDfbOTBhZ`), 4 di `spells` (`ES6FkwXXqYr4ujQH`, `wZ4lIsrswCpyD7oI`, `cGGEi67G1RStR9cD`, `89Hj5QuqvcwVXcqj`).

### Parole vecchie rimaste, e perché

- **Conoscenza** quando l'inglese è *Knowledge*: Conoscenza Automatica, Dubbia, Assicurata, Magica, Illecita, Inquietante, Sanguigna, Comune, La Conoscenza È Potere, Conoscenza dell'Enigma, Dono, Rito, Fonte e Cerimonia della Conoscenza, Consumare, Disfare e Rubare la Conoscenza, dominio Conoscenza, Maledizione della Conoscenza Torrenziale, punti di Conoscenza Segreta; e «conoscenza» come parola comune.
- **Sovraccarico** quando l'inglese è *Overdrive*, *overcharge* o *overloaded*.
- **Intimidire la Folla** (Overawe Crowd), **Intrattenere di Jumping Jenny** e **Intrattenere Impennata** (Display): l'inglese non nomina l'abilità.
- **Mente Prosciugata** e **Sovraccarico Olfattivo** (mazzo dei critici): nomi delle carte, non condizioni.
- **danni persistenti** per il danno: cambia solo il nome della condizione.
- **drained**, **helpful**, **unfriendly**, **quickened** in senso comune («foreste ostili agli umanoidi», «priva di potere», «versione velocizzata»).
- **`FORMER_SKILL_NAMES_IT`** e i test delle schede salvate, apposta.
- **`src/audit/ruleCoverage.json`** ha ancora «Conoscenza» nelle note: dato d'archivio dell'audit, mai a schermo.

### Campione riletto

Circa 330 frasi (due estrazioni sparse fra creature, talenti, oggetti, incantesimi, testi di classe e codice), più tutte le combinazioni di articolo o preposizione davanti ai nomi nuovi e tutti i plurali «Sapienze». Errori trovati: 7 punti in 6 voci, tutti «Sapienze» plurale dove l'inglese è singolare, corretti. Nessun articolo o accordo sbagliato.

Confronti automatici inglese/italiano, voce per voce: dati JSON, `en.ts` contro `it.ts`, testi di classe e retaggio (1443 voci, 97 senza inglese abbinabile), coppie nel codice. Le differenze rimaste sono tutte usi in senso comune.

## Comandi eseguiti (con risultato)

Mai più di due processi di test insieme, un fork ciascuno.

| Comando | Esito |
|---|---|
| Test toccati, 151 file in due metà | 4091 verdi, 4 rossi, tutti corretti e rilanciati verdi |
| Guardie dei testi, `importCycles`, oracolo e lettori dei file corretti dopo, 94 file | 2708 verdi |
| Audit del testo (`testoIt`, `testoItEn`, `testoItLib`, `testoItOriginale`), `loader.fidelity`, `archetype-testmatrix` | 111 verdi |
| Resto delle guardie principali, 61 file | 5364 verdi, 1 rosso corretto (`qaFixtures`, rilanciato: 3479 verdi) |
| Altri audit di `test:guardie`, 11 file | tutti verdi |
| Scansioni isolate, 3 file | 14 verdi |
| File `.cert` toccati (`comandi`, `numeri`, `sessione`) | giro **non finito**, fermato su richiesta del coordinatore (lo rifà in CI). `sessione` finito: 80 verdi; `numeri` finito: 44 verdi; `comandi` interrotto: 5 PG completi (`rogue-01`…`rogue-05`) e `rogue-06` fino al 14° livello, nessun rosso fin lì |
| `npx tsc -b` | exit 0 |
| `npx eslint` sui file toccati | 0 errori, solo avvisi già presenti |
| Integrità dei JSON (130 file, 3647 testi) | chiavi, `@UUID`, `@Check`, tag e numeri identici, tranne 7 voci corrette a mano apposta |

`test:guardie`: tutte le sue guardie sono state eseguite, ma a pezzi e non con il comando unico; durata complessiva non misurata. `check:delegato` non lanciato: tipi, lint e `qaFixtures` sono stati eseguiti a parte, il controllo d'area no.

## Checklist

1. Test rosso prima del fix: sì per le schede salvate (`nomiAbilitaPrecedenti.test.ts`, 7 rossi su 8).
2. Stringhe in entrambe le lingue: n.a., nessuna chiave nuova; l'inglese non cambia.
3. Nomi inglesi nell'interfaccia italiana: sì, tre resti trovati e tradotti («Warfare Lore», «Tengu Lore»…).
4. Slug e `_id`: n.a., chiavi e slug non toccati.
5. Livello: n.a.
6. Righe inerti: n.a., nessuna riga nuova.
7. Dati calcolati non salvati: sì, le schede non vengono riscritte.
8. Desktop e mobile: stessi testi nelle due schede; vedi «Da ricontrollare nel browser».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi presi dalle uscite dello script.
11. Regola dal manuale: n.a.; la fonte dei nomi è nel brief, il sito non è stato riaperto.
12. Giro di critica: sì, ha trovato i resti «rapido», «veloce», «Stupito», «ostile» e i plurali sbagliati.
13. Estensione ad altri oggetti: sì, elenchi sopra.
14. Test di tutta l'area: sì, tutti i file di test toccati e quelli che leggono i file corretti dopo.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì, `nomiDuplicati` fra le guardie.

## Test visti rossi prima del fix

- `src/utils/nomiAbilitaPrecedenti.test.ts`: 7 rossi su 8 prima, 8 verdi dopo.
- `src/certificazione/oracolo/maschera.test.ts` e collegati: 3 rossi per una costante rinominata a metà in `maschera.ts`; corretta.
- `src/certificazione/banco/piano.test.ts`: 1 rosso, il controllo vietava «Sapienza»; ora vieta «Conoscenza».
- `src/utils/qaFixtures.test.ts` (`O3S4-guerriero-pietra-L5`): 1 rosso, elenco alfabetico; «Sapienza Elementale» ora viene dopo «Saldo sulla Pietra».

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

- Una fixture con una Sapienza e una condizione (scheda, Abilità e Condizioni) a 1440 e 375 px: «Intimidazione» è più lunga di «Intimidire», «Risucchiato» e «Sbigottito» sono lunghe come prima; atteso nessun testo tagliato.

## Non verificato

- Niente suite completa, banco intero o CI, come da brief. Nessun controllo nel browser.
- `src/certificazione/strati/comandi.cert.test.ts` non è arrivato in fondo: i PG dopo `rogue-06` non sono stati provati in locale, li copre il giro in CI del coordinatore.
- Due fixture QA (`A-guerriero-rune-incorporate-L5`, `stampa-molte-righe-L5`) contengono un testo salvato con «Ricordare Conoscenza»: sono schede salvate, lasciate com'erano. Non ho verificato se quel testo salvato compare a schermo.

## Decisioni richieste

Scelte già applicate, da confermare o cambiare:
1. «Intrattenere di Jumping Jenny» e «Intrattenere Impennata» (Display) e «Intimidire la Folla» (Overawe Crowd) restano: sembrano abilità ma l'inglese non le nomina.
2. «Tradizione Bardica» (Bardic Lore), «Tradizione Profonda» (Deep Lore), «Maestro di Sapere», «Condividere il Sapere», «Sapere Accumulato» restano: sono altri nomi già approvati per *Lore*, non dicevano «Conoscenza».
3. Il mistero *Lore* dell'oracolo ora è «Sapienza».
4. `status.overloaded` resta «Sovraccarico» (carico oltre il massimo, non è la condizione Encumbered).
5. Know It All: «Knowledge check» reso «prova per Ricordare Conoscenze».
6. «Sapienze sulla Cartomanzia / sull'Harrow» (`Ze64YjceQqnwRCsU`): deciso dal coordinatore, ora «Sapienza (Predizione del Futuro)» e «Sapienza (Harrow)» (vedi «Correttivo»).

## Correttivo

Ramo `claude/nomi1-correttivo` sopra `claude/nomi1-unione` (`ea2215f54`). I 13 rilievi del revisore sono tutti corretti; ogni frase è stata confrontata con l'inglese.

| N. | Voce | Esito |
|---|---|---|
| 1 | Pwnco (`n1c-01`) | «per Esibirsi con una canzone propria». Cercato in tutte le coppie: nessun altro «Perform» azione reso con l'abilità |
| 2 | Pristine Epaulets (`SoafdwQVWhs26qsk`) | «Sapienza (Guerra)». Nessun altro «X Lore» in inglese nella prosa: restano solo le etichette tecniche dei tiri `[[/r … #Warfare Lore]]` |
| 3 | Ghost Rush (`En8nopUHntFw68tk`) | «non Ingombrato» |
| 4 | Wrestler Dedication (`5npovgLMUlvtot2J`) | «quando non sei Ingombrato». Nessun altro «unencumbered» fuori posto |
| 5 | `checkTypeName` | Il nome viene da `getLoreNameIt(getLoreNameFromId(…))`, come la riga della scheda; l'inglese non cambia. Vale anche per le attivazioni degli oggetti. Rese controllate: i 7 casi elencati, più Liar's Board «Sapienza (Giochi) CD 30» e Seven-Color Raw Fish Salad «Sapienza (Cucina) CD 20» |
| 6 | «prosciugamento», 25 punti in 20 voci | Tutti corretti; la ricerca in tutti i testi non ne trova altri. La guardia `drainedTermScan` ora vieta il sostantivo |
| 7 | Beast of Burden (`ra23dnNfwyIE3vTY`) | Formula comune («limite di Ingombro prima di essere Ingombrato») |
| 8 | Embodied Dreadnought Subjectivity (`4RUTJC42ZaENYh9T`) | Formula comune |
| 9 | Weight of Guilt (`2c9awqDem5OLK47S`) | «Sbigottita 2». Cercato lo stesso errore di genere con le cinque condizioni rinominate: nessun altro |
| 10 | Alghollthu Lash (`QyzNxesxaSdPo3Pd`) | «la condizione Risucchiato». Nessun'altra «condizione …a» |
| 11 | Masterful Quickened Casting | «Lancio Accelerato Magistrale» |
| 12 | Prerequisiti | «Sapienza (Non Morti)», «Sapienza (Orchi)», «Sapienza (Elfi)». Il privilegio «Sapienza dei Non Morti» resta. In più `Cave Worm` entra fra gli argomenti noti: la scheda diceva «Sapienza (Cave Worm)», il prerequisito «Sapienza (Verme delle Caverne)». Effetto: Cave Worm Lore compare anche fra le Lore proposte negli elenchi; un test di `SkillIncreaseModal.newLore` contava una sola riga scrivendo «Caverne», ora controlla le due righe per nome |
| 13 | Harrow Mat (`Ze64YjceQqnwRCsU`) | «Sapienza pertinenti (come Sapienza (Predizione del Futuro) o Sapienza (Harrow))» |

**Doppioni tolti (dalle note):** «(Ricordare Conoscenze)» in `qpzL9UnTi4cDhy6J` e `pIagOwW8EFBaKW3k`. Stessa famiglia: «(Orientarsi)» e «(Sopravvivere)» in `pIagOwW8EFBaKW3k`, «(Robustezza)» in `COP89tjrNhEucuRW`, «(Estrazione Rapida)» in `JDgFHv334yCrBY38`.

**Causa del rilievo 12 (Familiar Foe):** «expert in Religion or Undead Lore» veniva diviso in alternative e «Undead Lore» da solo era letto come il privilegio del Necromante. Ora un grado seguito da una Lore è sempre l'abilità (`spellText.ts`).

**Non toccati:** i nomi derivati (Stupefy, Enfeebling…), rimandati a un lotto successivo.

**Test rosso della CI dell'unione:** `PrintPages23.test.tsx` aspettava «sovraccarico oltre 5 · max 10». La stampa è giusta: `print.bulkLimits` è «ingombrato oltre {n} · max {m}», in inglese «encumbered above {n} · max {m}». Aggiornato il test. Cercate in tutti i test, i dizionari e il codice, anche in minuscolo, le parole sovraccarico, prosciugato, infiacchito, stupefatto, velocizzato, intimidire, intrattenere: restano solo Overdrive, overcharge delle bacchette, overloaded, verbi comuni e le guardie che vietano i nomi vecchi. Con «conoscenza» sono usciti tre filtri di test (due in `fixedRankLores.test.ts`, uno in `SkillIncreaseModal.newLore.dom.test.tsx`) che cercavano le righe Lore con la sola parola vecchia: non erano rossi, ma non avrebbero visto una riga «Sapienza»; ora cercano entrambe.

**Test visti rossi prima della correzione:** 11 (10 nuovi in `testoMisto.test.ts`, 1 aggiornato in `pf2eAnnotationParser.test.ts`, che si aspettava «Sapienza Warfare CD 15»).

| Comando | Esito |
|---|---|
| Guardie dei testi, `importCycles` e test che leggono il codice cambiato | 148 file verdi: 7298 test passati, 32 saltati |
| Audit dei testi (`testoIt`, `testoItLib`, `loader.fidelity`, `elenchiNoti`) | 4 file verdi: 93 passati, 3 saltati |
| Dopo il messaggio sulla CI: `PrintPages23`, `fixedRankLores`, `SkillIncreaseModal.newLore`, `drainedTermScan`, `glossarioVietati`, `condizioniMaiuscole.feats` | 5 file verdi, 1 rosso in `SkillIncreaseModal.newLore` (effetto di `Cave Worm`, rilievo 12), corretto |
| Poi: i 15 file di test sugli elenchi delle Lore, le finestre e la scheda non ancora lanciati, più `fixedRankLores` | 16 file verdi: 381 passati |
| Scansioni isolate delle creature e `gameDataModuleScan` | 5 file verdi: 17 passati |
| `npx tsc -b` | nessun errore |
| `npx eslint` sui file toccati | nessun errore |

**Non verificato:** nessun controllo nel browser, niente suite completa né banco (li lancia il coordinatore in CI). `explosives-lore` in italiano darebbe «Sapienza (Explosives)»: nei dati compare solo in due pericoli («Pile of Fireworks»), senza testo italiano nell'app, quindi non l'ho aggiunto.

## Lezione nuova / Candidato strumento

- Candidato strumento: una condizione resa con una parola comune («rapido», «veloce», «Stupito») sfugge alle guardie sulle parole vietate → un controllo che, per ogni coppia inglese/italiano, chieda il nome del glossario quando l'inglese nomina la condizione.
