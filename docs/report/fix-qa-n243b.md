# Fix QA n243b: Esperto di Spettacoli, nome della copia Élite, tag fra parentesi

Lotto piccolo dai tre fuori lista del QA n243b (`docs/report/qa-n243.md`, sezione n243b, branch `claude/qa-n243`). Branch `claude/fix-qa-n243b` da `origin/lavoro/migliorie-6` (d22903aa9).

## Esito

| Punto | Prima | Dopo |
| --- | --- | --- |
| FL1, talento Well-Versed del bardo | «Esperto Performances» | «Esperto di Spettacoli» |
| FL1, altri testi con «Performance» in maiuscolo | 7 testi | 0; una regola della guardia li blocca |
| FL2, campo «Nome (italiano)» della copia Élite salvata | «Orc Hunter (Élite)» | «Cacciatore Orco (Élite)», lo stesso nome del tavolo e della lista |
| FL3, «Trangugiacervelli (Central Research)» | tag in inglese | «Trangugiacervelli (Ricerca Centrale)», con altri 18 tag fra parentesi |

## FL1: Esperto di Spettacoli e regola `performance-inglese`

- `src/data/translations.ts`:
  - Well-Versed: nome «Esperto di Spettacoli» (scelta consigliata del coordinatore);
  - Martial Performance: «Performance Marziale» → **«Esibizione Marziale»**;
  - descrizioni di Counter Performance, Zoophonic Communication e In Tune: «Performance» (l'abilità) → «Intrattenere». Per Counter Performance, «Tira un tiro di Performance» → «Fai una prova di Intrattenere».
- `src/data/i18n/feats.it.json`: Pack Performance, «Performance di Branco» → **«Esibizione di Branco»**.
- `src/data/classSpecializations.ts:293` (musa Guerriera): «Ottieni il talento Esibizione Marziale».
- `src/data/heritageDescriptionsItParts/part2.ts` (Ambitious Human): «Bardo: Esperto di Spettacoli».
- `src/i18n/glossario-vietati.json`: nuova regola `performance-inglese`, pattern `(?<!#)\bPerformances?\b`, senza `i`.
  - Blocca «Performance» e «Performances» con la maiuscola in tutti i testi che la guardia legge: JSON `*.it.json`, `it.ts`, chiavi `*It` dei moduli, privilegi ed eredità.
  - Il nome comune minuscolo («le tue performance», «Controperformance») resta valido.
  - È esclusa l'etichetta dei tiri in linea `[[/r 1d20+35 #Performance]]{+35}`, in `equipment.it.json`: a schermo si legge «+35», non «Performance».
- Controllo prima della regola: l'ho fatta girare su tutti i testi. Ha trovato 9 casi: i 7 errori qui sopra, Well-Versed nell'eredità Ambitious Human e l'etichetta del tiro. Dopo le correzioni non ne trova più nessuno e la whitelist resta senza voci nuove.
- `src/i18n/glossarioVietati.test.ts`: un test nuovo controlla che la regola trovi «Esperto Performances», «Performance Marziale» e «usando Performance». Controlla anche che lasci passare «Esperto di Spettacoli», il nome comune minuscolo e l'etichetta del tiro.
- `docs/GLOSSARIO-IT.md`: righe per Well-Versed, Martial Performance e Pack Performance, con la regola.

**Decisione da confermare:**
- La regola obbligava a correggere anche Martial Performance e Pack Performance, che avevano lo stesso difetto. Ho usato «Esibizione …», come i talenti già tradotti Esibizione Affascinante, Esibizione Impressionante ed Esibizione Ingannevole.
- Il glossario (revisione #496) vieta «Esibizione» solo nella prosa, dove l'abilità è Intrattenere, non nei nomi dei talenti.

## FL2: la copia Élite/Debole salva il nome italiano tradotto

**Causa:**
- `applyAdjustment` (`src/utils/monsterAdjustments.ts`) componeva `nameIt` come `${monster.nameIt || monster.name} (Élite)`.
- Una creatura dell'archivio non ha un `nameIt`, quindi il risultato partiva dal nome inglese: «Orc Hunter (Élite)».
- La resa (`monsterNameIt` / `autoAdjustedName`) riconosceva quel nome come «composto dall'app» e lo traduceva solo a schermo. Il campo dell'editor invece mostra il valore salvato.

**Correzione:**
- `applyAdjustment`: senza un nome italiano scritto, una copia dell'archivio (con `source`) parte dal nome tradotto delle tabelle (`creatureNameIt`). Il risultato è «Cacciatore Orco (Élite)» o «Cacciatore Orco (Debole)».
- Senza traduzione resta il nome inglese («Goblin (Élite)»), che la resa traduce da sola quando la traduzione arriva.
- Un mostro creato a mano, senza fonte, non si traduce mai. Un nome italiano scritto dal GM vince sempre.
- `autoAdjustedName`: riconosce come «composto dall'app» anche il nome tradotto con il suffisso.
  - Così il registro di sessione continua a ricevere il nome inglese («Electric Eel (Elite)»), come fissa il test esistente.
  - `sessionNames` e la resa trattano la copia come prima.

**Test:**
- Nuovo, in `src/utils/creatureQaN243.test.ts`, sul Cacciatore Orco vero dall'archivio:
  - Élite e Debole;
  - `shownMonsterName` uguale al nome salvato;
  - `autoAdjustedName` riconosce il nome;
  - il nome del GM vince;
  - il mostro creato a mano resta inglese.
- Aggiornati, perché fissavano il valore salvato vecchio che il brief chiede di cambiare (le altre asserzioni degli stessi test non cambiano):
  - `monsterAdjustments.test.ts`: Goblin Warrior → «Guerriero Goblin (Élite)», Aapoph Granitescale → «Aapoph Squamagranito (Debole)»;
  - `GMMonsterStatBlock.resaItaliana.dom.test.tsx`, due righe: Electric Eel → «Anguilla Elettrica (Élite)». Lo stesso test controlla ancora che in sessione vada «Electric Eel (Elite)» e nessun «Élite».

## FL3: tag fra parentesi delle varianti

La convenzione c'è già: `creatureNameIt` traduce i gruppi fra parentesi con la tabella `qualifiers` di `creatures-summon.json`.
- La tabella contiene parole comuni (Adult, Spellcaster), piani e luoghi: Crypt = Cripta, Fey Domain = Dominio Fatato, Sky King's Tomb = Tomba del Re del Cielo.
- I codici restano: BB, PFS 3-99, numeri di grado.
- Il glossario, alla riga 11 (decisione utente 2026-12-02), dice che i luoghi di Golarion si traducono ovunque. PNG e organizzazioni restano in originale.

«Central Research» non è un tag di fonte.
- Lo scenario PFS 6-10 ha due Trangugiacervelli: quello con «(Central Research)» è lo stesso, con in più l'Arco d'Ulna.
- Il tag è quindi il nome dell'area dello scenario in cui compare. È un luogo, e si traduce: **Ricerca Centrale**.
- Non l'ho trovato né nei manuali né in altri dati: la resa è la mia scelta consigliata.

Con lo stesso script ho cercato tutti i tag rimasti in inglese accanto a un nome base già tradotto, e ho applicato la stessa convenzione (`qualifiers`, 19 voci nuove):

| Tag | Resa | Esempio |
| --- | --- | --- |
| Central Research | Ricerca Centrale (nuova) | Trangugiacervelli (Ricerca Centrale) |
| Axan Wood | Bosco Axan (glossario) | Ceppo Arboreo (Bosco Axan) |
| Spring's Path | Sentiero della Primavera (nuova) | Fanciulla del Sentiero (Sentiero della Primavera) |
| Black, Blue, Green, Red, White | Nero, Blu, Verde, Rosso, Bianco (`dragonKinds`) | Mago Draconico Coboldo (Nero, BB) |
| Animal Staff, Staff | Bastone Animale, Bastone (`equipment.it.json`) | Veggente delle Paludi Boggard Élite (PFS 1-24, Bastone Animale) |
| Guns | Armi da Fuoco (nuova) | Squadra di Tiratori Nani (Armi da Fuoco) |
| Evocation | Invocazione (la scuola: evocation = Invocazione nell'app; rev. #521 B1, prima «Evocazione») | Incanto Turbinante (Invocazione) |
| Blood, Chalk, Ink, Oil | Sangue, Gesso, Inchiostro, Olio (nuove) | Graffito Vivente (Gesso) |
| Nightmares | Incubi (nuova) | Guerriero Agile (Incubi) |
| Snared | Intrappolato (nuova) | Tapiro Gigante (Intrappolato) |

- Restano come sono, perché codici di fonte o di grado: BB, PFS …, Q9/Q11/Q19, Quest 22, G4, B5, AoE, 1-2…11-12, Tier 3-4, Level 13.
- Restano anche i tag dei nomi base non ancora tradotti (Arctic, Heretical, Possessed, Azure, Fist, Ashgrip, Holy Hand…). Il nome resta tutto inglese finché il lotto dei nomi base non lo traduce, e lì andranno decisi.
- `docs/GLOSSARIO-IT.md`: riga nuova con la convenzione e le rese.
- Test in `creatureQaN243.test.ts`: tag tradotti e codici invariati. Il caso vecchio «(Central Research)» resta inglese ora è «(PFS 3-99)».

## Revisione #521 (0 alte, 1 media, 1 bassa): correzioni

### M1: segno `nameItAuto` sul nome italiano composto dall'app

**Problema:**
- La copia salvava «traduzione del giorno + (Élite)».
- Se la traduzione della creatura cambiava, `autoAdjustedName` non la riconosceva più e la prendeva per un nome del GM.
- Di conseguenza:
  - in sessione e nel registro andava il nome italiano vecchio, anche a chi gioca in inglese;
  - la resa mostrava il nome vecchio.

**Correzione:**
- `src/data/gmMonsters.ts`: campo facoltativo `nameItAuto?: boolean`.
- `applyAdjustment` mette `nameItAuto: true` quando compone lui il nome italiano, cioè quando il mostro non ne aveva uno, anche per i mostri creati a mano. Con un nome scritto dal GM il segno non c'è.
- `autoAdjustedName`: con il segno (e il nome inglese «… (Elite)/(Weak)»), il nome è dell'app qualunque sia il `nameIt` salvato. Senza segno valgono le due forme di prima, inglese e traduzione corrente, per le copie salvate prima di questa correzione.
- `monsterNameIt` (`summonLocalization.ts`): per un nome dell'app mostra sempre la traduzione corrente con il suffisso, non quella salvata.
- `writtenMonsterName` (`sessionNames.ts`): il tipo accetta il segno, e con il segno in sessione va l'inglese. `logNameIt` dello statblock passa già da `autoAdjustedName`.
- `GMMonsterEditor`: quando il GM scrive nel campo «Nome (italiano)», il segno si toglie e da lì vince il suo nome. Gli altri campi non lo toccano.
- Migrazione ed export/import:
  - `cleanGMMonster` (export/import JSON della libreria) tiene `nameItAuto` solo se è `true`;
  - `isGMMonster`, `normalizeGMMonster`, il localStorage e il cloud tengono l'oggetto com'è, quindi il campo sopravvive;
  - non serve una migrazione: le copie vecchie non hanno il segno e passano per le due forme di prima.

**Test:**
- `creatureQaN243.test.ts`:
  - la copia ha il segno, anche quella fatta a mano, e il nome del GM non lo ha;
  - Orc Hunter con fonte, `nameIt` «Vecchio Nome (Élite)» e `nameItAuto: true` resta un nome dell'app. In sessione va «Orc Hunter (Elite)» e a schermo «Cacciatore Orco (Élite)», sia con `shownMonsterName` sia con `localizeSavedMonster`;
  - le copie senza segno funzionano come prima, con entrambe le forme; senza segno «Vecchio Nome (Élite)» resta del GM;
  - il segno sopravvive a `cleanGMMonster`, a export e import della libreria e a `normalizeGMMonster`; un valore diverso da `true` si scarta.
- `GMMonsterEditor.nameItAuto.dom.test.tsx` (nuovo):
  - scrivere in «Nome (italiano)» toglie il segno e in sessione va il nome del GM;
  - scrivere nei Tratti lascia il segno.
- Aggiornati due test che simulavano la modifica del GM con `{ ...copia, nameIt }`: ora tolgono anche il segno, come fa l'editor.
  - `sessionNames.test.ts`, «Ratto del GM (Élite)»;
  - `GMMonsterStatBlock.resaItaliana.dom.test.tsx`, «Il capo».

### B1: Evocation = Invocazione
- `qualifiers`: `"Evocation": "Invocazione"`, perché nell'app evocation = Invocazione e conjuration = Evocazione (`traitLabel.ts`).
- Corretti anche la riga del glossario e la tabella qui sopra.

### Uniformazione chiesta dal coordinatore
- `feats.it.json`: Anthemic Performance = «Esibizione Inneggiante» e Distracting Performance = «Esibizione Distraente», prima «Intrattenere …».
- Tutti i talenti «… Performance» sono ora «Esibizione …». Fanno eccezione Intrattenimento Versatile e Controperformance.
- Riga del glossario aggiornata. Nessun test o fixture citava i nomi vecchi; li citano solo report storici di QA, lasciati come sono.

## Ricontrollo della revisione #521 (M1 e B1 chiusi)

- **B2:** l'editor toglie il segno `nameItAuto` anche quando il GM cambia «Nome (inglese)».
  - Prima, con il nome inglese «Bob (Elite)», la resa diceva «Bob (Élite)» mentre il campo italiano restava «Cacciatore Orco (Élite)».
  - Ora il nome italiano scritto vince, e schermo, campo e sessione dicono lo stesso nome.
  - Test DOM: nuovo caso in `GMMonsterEditor.nameItAuto.dom.test.tsx`.
- **Nomi**, rese consigliate dal coordinatore:
  - Counter Performance (incantesimo) = «Controesibizione», in `translations.ts:691` e nell'attivazione della spada canterina (`equipment.it.json`, «Attivazione—Controesibizione»). I link `@UUID[…Counter Performance]` di `bard.ts` e di `feats.it.json` prendono il nome dalla tabella.
  - Counter Perform (talento) = «Controesibirsi», in `feats.it.json`.
  - Il grep non trova prerequisiti che citano Counter Perform: nei dati Foundry nessun talento lo richiede. I nomi vecchi non compaiono più fuori dal glossario.
  - Glossario: riga nuova.
  - Nella regola `performance-inglese` e nel suo test, l'esempio «Controperformance» diventa «performance visiva». Ho aggiunto un caso: «Controesibizione / Controesibirsi» non viene segnalato.

## Comandi

- Prova della regola: `npx vitest --run --poolOptions.forks.maxForks=2 src/i18n/glossarioVietati.test.ts -t "nessun termine vietato fuori"`. Prima delle correzioni ha dato 9 casi, elencati sopra.
- Test mirati di FL1 e FL2, con `maxForks=2`, 10 file e 128 test verdi:
  - creatureQaN243, monsterAdjustments, sessionNames, summonLocalization, glossarioVietati, sf2AttiviEffetti;
  - GMMonsterStatBlock.resaItaliana.dom, .eliteNamesIt.dom, .archiveAdjust.dom, .qaN241.dom.
- Test di FL3, con `maxForks=2`, 8 file e 97 test verdi: creatureQaN243, creatureNames.unique, creatureNamesFl, creatureSearch, summonLocalization, creatureQaN241, creatureQaN242, creatureTextGuards. In più luoghiGolarion e creatureShadeAstral: 2 file, 10 test verdi.
- `npm run test:guardie -- --skip-audit`, sullo stato finale: tutto verde in 201 s (72 file, 4.327 test passati e 30 saltati; isolati 1 file, 2 test).
- `npx eslint` sugli 8 file TS toccati: nessun problema.
- Dopo la revisione #521, con `maxForks=2`:
  - 16 file e 163 test, con 2 rossi: i due test che simulavano la modifica del GM lasciando il segno, aggiornati come descritto sopra;
  - dopo la correzione, quei 2 file sono verdi (23 test);
  - altri 10 file che toccano editor, bestiario, storage e statblock: 65 test verdi.
- `npm run test:guardie -- --skip-audit` dopo la revisione: tutto verde in 205 s (72 file, 4.327 test passati e 30 saltati; isolati 1 file, 2 test).
- Ricontrollo (B2 e nomi), con `maxForks=2`: 7 file e 101 test verdi. Erano editor (tre file), creatureQaN243, glossarioVietati, archetypeSpellFeats e slugIgnotiResidui.featId.
- `test:guardie -- --skip-audit` dopo il ricontrollo: tutto verde in 198 s (72 file, 4.327 test; isolati 2). Con eslint sui file toccati: 0 errori.
- `npx eslint` sui 10 file TS toccati dalla revisione: 0 errori. Restano 3 avvisi `react-refresh` che c'erano già in `GMMonsterEditor.tsx`, su righe non toccate.

## Non verificato

- Suite completa, `tsc -b`, lint completo e audit: lasciati alla CI e al coordinatore.
- Le rese nuove di FL1 (Esibizione Marziale, Esibizione di Branco) e di FL3 (tabella sopra) sono scelte consigliate da confermare.
- Non ho provato il campo dell'editor nel browser: il test copre il valore salvato che l'editor legge.

## Da ricontrollare nel browser

1. Giocatore, Sfoglia → Talenti, cerca «Esperto». Atteso:
   - il talento del bardo si chiama «Esperto di Spettacoli»;
   - nella scelta della musa, Guerriera dice «Ottieni il talento Esibizione Marziale».
2. GM → Archivio → Cacciatore Orco → Élite → «Salva Cacciatore Orco (Élite) nel mio bestiario» → Editor Bestiario. Atteso:
   - «Nome (italiano)» = «Cacciatore Orco (Élite)»;
   - «Nome (inglese)» = «Orc Hunter (Elite)».
   - Nel bestiario e nel tavolo il nome resta «Cacciatore Orco (Élite) · Livello 10», come nel QA n243b.
   - Cancella la copia alla fine.
3. GM → Archivio, cerca «trangugiacervelli». Atteso:
   - «Trangugiacervelli (Ricerca Centrale)» e «Trangugiacervelli Potenziato (Ricerca Centrale)»;
   - cercando «mago draconico» compare «Mago Draconico Coboldo (Nero)».

## PR

https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/521 (bozza verso `lavoro/migliorie-6`)
