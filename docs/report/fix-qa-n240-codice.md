# Fix QA n240: codice, parser e testi di incantesimi e classi

Lotto «fix-qa-n240-codice». Branch `claude/fix-qa-n240-codice`, nato da `origin/lavoro/migliorie-6` (`59593acde`). PR in bozza verso `lavoro/migliorie-6`.
Fonte: `docs/report/qa-n240-evocazioni.md` sul branch `claude/qa-creature-n234`, punti 1-15 della lista finale e righe KO E-6, E-10 e FL-6/7/8.
Non ho toccato i testi delle creature (`src/data/i18n/creatures-*`).

## Esito per fix

| # | Riga QA | Esito | Cosa è cambiato |
|---|---|---|---|
| 1 | FL-6 (attivazioni di Sfoglia) | corretto | `BrowseItemDetailModal` ora mostra la descrizione con `RichDescription`, come la scheda. Le icone d'azione sostituiscono le cifre «2», «R», «A» e i paragrafi restano separati. Si usa l'HTML italiano grezzo (`descriptionItRaw`, da `rawDescriptionIt`) per talenti, incantesimi, equipaggiamento e azioni. Le divinità mantengono il testo semplice. |
| 2 | FL-7 / punto 15, Corno della Ruggine | corretto, in generale | La causa non era il parser delle creature. Sfoglia mostrava il testo semplice del loader (`cleanCheckReferences`), che perdeva la CD e la parola «base» e attaccava i paragrafi. Ora Sfoglia usa la vista ricca. Anche il testo semplice (elenchi, anteprime) porta CD e «base», in inglese e in italiano, nella stessa forma della vista ricca. |
| 3 | E-10 / punto 9, Poltergeist Pernicioso | corretto | Non c'è più «salvezzasu» e non ci sono spazi prima di «,» e «)» (`tightenAfterAnnotation`). I dadi scritti con `@item.rank` si calcolano al rango con la nuova prop `itemRank` di `RichDescription`: Sfoglia usa il rango base, la scheda il rango a cui si lancia, poi il selettore e il blocco del GM. La resa è «4d10» / «4d8» al rango 4. «Spaventate 2» è al femminile perché il soggetto è «Le creature». |
| 4 | punto 10, Taumaturgo | corretto | Il badge del grado adept dice «Adepto» invece di «Esperto», come il privilegio «Adepto dell'Implemento». |
| 5 | punto 11, Fabbro delle Rune | corretto | «Danno di Ottimizzazione Runica (colpo potente / maggiore / superiore)»: tutto minuscolo, come la regola «+N colpo potente». |
| 6 | punto 12, «Afferrare (Grab)» | corretto | Nel blocco del GM l'etichetta del glossario mostra solo il nome italiano: «Afferrare», «Afferrare Migliorato», «Sgambettare». |
| 7 | punto 13, «tiro puro» | corretto in tutta l'app | Il flat check è «prova semplice» ovunque, come nei testi delle creature. I punti toccati: <br>• parser: `checkTypeName`, `normalizeFlatCheckHead` con articoli al femminile e intestazione «Prova semplice CD N»; <br>• dizionario della UI (`itemAct.flat` = «Prova semplice»); <br>• descrizioni scritte a mano: eidolon Melma, eredità, privilegi concessi, specializzazioni, Inventore, Ordine del druido; <br>• JSON di traduzione: talenti, equipaggiamento, incantesimi, azioni, condizioni, background, mazzo dei critici. <br>Sono 340 occorrenze. Ho voltato al femminile articoli, possessivi e aggettivi (es. «un tiro puro immediato» → «una prova semplice immediata», «dei tuoi tiri puri» → «delle tue prove semplici») e il pronome di «oppure lo tira il GM» → «la tira». |
| 8 | punto 14, Castigazione Divina | corretto, in generale | Nella vista ricca ogni link `@UUID` a un incantesimo è in corsivo (`italicSpellLinks`), quindi «Danno» e «Guarigione» hanno lo stesso stile in entrambe le menzioni. |
| 9 | punto 8, Il Sangue Si Gela | corretto | «ed è Rallentato 1 finché i danni persistenti da freddo non terminano». |
| 10 | punto 5 / FL5, Folla di Leshy (Mais), «segment» | **non riprodotto** nell'anteprima dell'evocazione; corretto nell'anteprima Élite / Debole | L'anteprima di Evoca Pianta o Fungo usa lo stesso statblock del GM, con `localizeMonsterForDisplay`. Sulla base la nota dei PF esce già «(4 segmenti); Soglie 36 (3 segmenti), 18 (2 segmenti)». La coprono due test: `troopSegmentsIt.test.ts` (stessa copia dell'anteprima) e un nuovo test di resa dello statblock in `GMMonsterStatBlock.test.tsx`. L'inglese c'era invece nell'**anteprima Élite / Debole** (`MonsterAdjustmentBar`), che mostrava grezzo il dettaglio «La nota sui PF contiene numeri che non vengono aggiustati: …». Ora quel dettaglio passa da `monsterHpNoteIt`, come nello statblock. Il dettaglio della nota dei sensi passa da `monsterSensesTextIt`, con le distanze in metri. |
| 11 | aggiunta, FL2, Bestia Intagliata | corretto, in generale | Nuova regola della nota della CA «N while X» → «N mentre <stato>», con la tabella `WHILE_STATE_IT` (`monsterRowsIt.ts`). «(24 while Dug In)» diventa «(24 mentre ha Rafforzato la Posizione)», dato che Dig In = Rafforzare la Posizione. Nella tabella ci sono anche altri stati «while» delle note di CA presenti nei dati: <br>• forma di Apoteosi Corazzata; <br>• ritirato nel guscio; <br>• zuppo d'acqua; <br>• tocca il metallo; <br>• Abita un Corpo; <br>• abita un corpo di centauro (vermlek centauro); <br>• pilota Solar Jian II (Yoh Souran; il nome del mezzo resta in originale). <br>Le rese sono approvate dall'utente (2026-12-05) e scritte nel glossario. Uno stato ignoto resta invariato. Anche l'anteprima Élite / Debole rende la nota della CA in italiano. |
| 12 | aggiunta, eidolon non morto | corretto | Drain Life = «Prosciugare la Vita» (come in azioni e talenti): in `eidolonTemplates.ts` e nella descrizione della specializzazione dell'Evocatore (`classSpecializationDescriptionsIt.ts`). Prima era «Risucchiare Vita». `EFFECT_NAME_IT_OVERRIDES` non è stato toccato. |
| 13 | decisione utente 2026-12-05, «prova secca» | corretto, ovunque | Anche «prova secca / prove secche» diventa «prova semplice / prove semplici» (stesso genere, sostituzione diretta). File: `armorRunes.ts` (7 rune), `weaponRunes.ts` (Animata), `it.ts` (sovraccarico della bacchetta, pulsante «Prova semplice CD 10», pietra runica del Fabbro delle Rune), `equipment.it.json` (12 righe), `creatures-evoc-texts/e05.it.json` e `e06.it.json` (5 testi di evocazioni: toccati perché la decisione dice «ovunque»; sono solo sostituzioni di parola, da tenere presente se l'altra sessione dei testi lavora sugli stessi file), un commento in `itemActivations.ts` e le descrizioni di 4 test. Glossario: riga nuova «Flat check = Prova semplice» in Meccaniche, riga 175 (bacchette) aggiornata, riga nuova con le note di CA «mentre …». |

### Rilievi della revisione (`revisione-485.md`: 0 alte, 1 media, 3 basse), tutti corretti

| Rilievo | Correzione |
|---|---|
| M1, dadi al rango dentro `floor(...)` | `resolveItemRankInDice` (`itemRankDice.ts`) prende anche il nome della funzione davanti alla parentesi e valuta l'espressione intera: `floor(@item.rank/2)d6` al rango 9 → 4d6 (prima «floor4.5d6», letto 5d6). Corregge la vista ricca e il tiro dei danni (`spellDescriptionDamage`, dove l'errore era preesistente) di Presa Acida, Tacky Pine Sap, Worm's Repast, Sawtooth Terrain e Unravel Existence. Test in `spellDescriptionDamage.test.ts`: Presa Acida ai ranghi 3 e 9, `ceil`, formule annidate. |
| B1, «Tiro salvezza tiro salvezza» nel testo semplice | In `parseCheckAnnotation` il controllo «dopo un'etichetta in grassetto» toglieva i tag senza lasciare uno spazio: «…Mantide</h2><p><strong>Tiro salvezza» si leggeva «MantideTiro salvezza» e il controllo falliva. Ora i tag diventano uno spazio. Respiro del Dio Mantide (spell `ExQk8AwDphmckEmZ`) e l'oggetto `ChIhgRwtnhTukICY` escono «Tiro salvezza su Tempra CD N». |
| B2, «CD 25 con CD 25» | Tolto «con CD 25» dalla traduzione di `4CnzS57PB3Em02YN`. |
| B3, «… CD 19 su Riflessi» | Nuova funzione comune `italianSaveWordsAfter` (`pf2eAnnotationParser.ts`), usata dal loader e da `processAnnotations`: dopo un'annotazione di tiro salvezza consuma «tiro salvezza», poi «base» se il tiro è base, poi «su/di <stessa caratteristica>». I 6 testi di equipaggiamento non ripetono più la caratteristica. |

La guardia `descriptionSaveTextScan` ora segnala anche le parole ripetute: «salvezza tiro salvezza», «su X (CD N) su X», «CD N (con) CD N» e, in inglese, «DC N (with a) DC N». Ha un autocontrollo sui tre difetti, un caso negativo (doppia prova legittima «CD 20 o … Acrobazia CD 20») e un test sui testi reali di B1, B2 e B3 nelle due rese.

## Test e guardie

- **Nuova guardia `src/utils/descriptionSaveTextScan.test.ts`** (in `test:guardie`):
  - copre incantesimi, talenti, equipaggiamento e azioni, in inglese e in italiano, nelle due rese (testo semplice e vista ricca);
  - controlla che la CD numerica ci sia, che non compaia `salvezza(su|base)` e che non ci siano spazi prima della punteggiatura;
  - fissa soglie minime sui testi letti e contiene un autocontrollo: riconosce i vecchi difetti.
- **Nuova guardia `src/i18n/flatCheckTermScan.test.ts`** (in `test:guardie`):
  - nessun «tiro puro / tiri puri» in `src` (esclusi i dati Foundry grezzi e generati, i test e il parser, che riscrive ancora le vecchie forme);
  - nessuna «prova secca / prove secche» (né «tiro secco»), dalla decisione dell'utente del 2026-12-05;
  - niente articoli o aggettivi al maschile davanti o dopo «prova semplice».
- **Nuovi test:**
  - `BrowseItemDetail.qaN240.dom.test.tsx`: Corno della Ruggine IT/EN e Poltergeist;
  - `troopSegmentsIt.test.ts`;
  - `src/i18n/fixQaN240Testi.test.ts`: runicOpt, Rallentato, Spaventate;
  - casi nuovi in `richDescription.test.ts` (corsivo dei link agli incantesimi, rango e spazi) e in `SF2Qa1eModals.dom.test.tsx` (badge «Adepto»).
- **Attese cambiate perché è cambiato il requisito, non per avere verde:**
  - `pf2e-loader.stripHtml.test.ts` e `pf2eAnnotationParser.test.ts`: il testo semplice ora porta la CD e «base»; «Prova semplice» al posto di «Tiro Puro»;
  - `GMMonsterStatBlock.test.tsx`: niente più «(Grab)» / «(Knockdown)»;
  - `criticalDeck.test.ts`: solo un commento.

## Comandi eseguiti

- Test mirati con `--poolOptions.forks.maxForks=2`:
  - primo commit: 27 file sulle descrizioni, 549 test verdi;
  - fix 7: 8 file, 210 test verdi.
- `npx tsc --noEmit -p tsconfig.json`: nessun errore.
- `npx eslint` sui file toccati: 0 errori. I 4 avvisi sono preesistenti.
- Parsing di tutti i `src/data/i18n/*.it.json`: validi.
- Aggiunte FL2/FL5: `monsterRowsIt.test.ts`, `GMMonsterStatBlock.test.tsx` (nuovo test dell'anteprima Élite su Folla di Leshy Mais e Bestia Intagliata), `troopSegmentsIt.test.ts`, `flatCheckTermScan.test.ts`: 99 test verdi.
- `npm run test:guardie`:
  - verde in 249 s sullo stato con il fix 7, prima delle aggiunte;
  - sullo stato finale: verde in 236 s, isolati compresi.
- La scansione `monsterRowsItScan` (config isolata, ratchet a lista chiusa) era esclusa dalla corsa delle guardie. L'ho lanciata a parte dopo `WHILE_STATE_IT`: verde, 2 test.
- Dopo la revisione finale:
  - guardia `flatCheckTermScan` estesa ai casi con una parola in mezzo; ha trovato «della suo prossima prova semplice», corretto in «sua»;
  - test di resa dello statblock per Folla di Leshy Mais e Bestia Intagliata;
  - i 2 file verdi (86 test).
- Dopo le decisioni dell'utente (fix 13 e le due note di CA):
  - `flatCheckTermScan`, `monsterRowsIt`, `sessionRollPayload`, `gmTurnEnd`, `h8Bacchetta`, `i3Bacchette`: 6 file, 93 test verdi;
  - guardie del glossario e del dizionario (`glossarioVietati`, `glossarioControbilanciare`, `caratteriSospetti`, `nomiDuplicati`, `scansioneIt`, `itDictionaryEnglishScan`, `i18nParity`): 7 file, 87 test verdi;
  - `test:guardie` completo non rilanciato: il coordinatore ha chiesto la guardia mirata.
- Dopo la revisione (M1, B1-B3):
  - `spellDescriptionDamage`, `richDescription`: 29 test verdi;
  - `descriptionSaveTextScan`, `pf2eAnnotationParser`, `pf2e-loader.stripHtml`, `richDescription`: 182 test verdi;
  - gli altri 45 file di test che leggono testi dei tiri salvezza (`stripHtml`, `parseDescriptionBlocks`, «tiro salvezza»): 1897 test verdi, 1 saltato;
  - `npx tsc --noEmit -p tsconfig.json`: nessun errore; eslint sui file toccati: 0 errori.

## Cosa NON è verificato

- Nessuna verifica nel browser: i controlli nel browser sono le ricette qui sotto.
- Suite completa, `test:isolated`, build e audit non sono stati lanciati sul PC (regola dei controlli pesanti): li fa la CI o il coordinatore.

## Da ricontrollare nel browser

1. **Corno della Ruggine, IT** (fix 1-2).
   - Passi: Sfoglia → Equipaggiamento → cerca «Corno della Ruggine» → aprilo.
   - Atteso:
     - «Attivazione» seguita dall'icona delle due azioni, non dalla cifra 2, poi «visualizzazione, Interagire»;
     - «(tiro salvezza base su Riflessi CD 19)»;
     - il blocco del Tetano su paragrafi distinti, con «Tiro salvezza su Tempra CD 19» su una riga sua;
     - «Effetto: Corno della Ruggine» separato da «Tetano».
2. **Corno della Ruggine, EN.**
   - Passi: come la ricetta 1, con la lingua inglese.
   - Atteso: l'icona delle due azioni al posto di «2» e «DC 19» nel Tetano.
3. **Anello dei Controincantesimi** (fix 1).
   - Passi: Sfoglia → Equipaggiamento → «Anello dei Controincantesimi».
   - Atteso: l'icona della reazione e quella dell'azione singola al posto di «R» e «A».
4. **Poltergeist Pernicioso** (fix 3).
   - Passi: Sfoglia → Incantesimi → «Poltergeist Pernicioso».
   - Atteso:
     - «infliggendo 4d10 danni da vuoto (tiro salvezza base su Tempra).»;
     - «subiscono 4d8 danni da forza (tiro salvezza base su Riflessi).»;
     - «tiro salvezza su Volontà, diventando Spaventate 2»;
     - nessuna formula «rango dell'incantesimo», nessun «salvezzasu», nessuno spazio prima di «,» o «)».
5. **Taumaturgo** (fix 4).
   - Passi: scheda di un Taumaturgo → finestra della classe → Implementi.
   - Atteso: il badge del secondo grado dice «ADEPTO», non «ESPERTO».
6. **Fabbro delle Rune** (fix 5).
   - Passi: finestra della classe → Panoramica.
   - Atteso: «Danno di Ottimizzazione Runica (colpo potente / maggiore / superiore)».
7. **Afferrare** (fix 6).
   - Passi: GM → blocco di un mostro con Grab (es. Lupo per Knockdown, o una creatura con Afferrare Migliorato).
   - Atteso: le etichette del glossario dicono «Afferrare», «Afferrare Migliorato», «Sgambettare», senza parentesi inglesi.
8. **Eidolon Melma** (fix 7).
   - Passi: Evocatore → Compagni → eidolon Melma → Fisiologia della Melma.
   - Atteso: «La prova semplice per far cessare il sanguinamento persistente è CD 10 (5 con aiuto).».
9. **Prova semplice nei testi degli oggetti** (fix 7).
   - Passi: Sfoglia → Equipaggiamento → «Elisir Occhio di Gatto».
   - Atteso: «riduci la CD della prova semplice per bersagliare le creature Nascoste» e «non devi effettuare una prova semplice per bersagliare creature Occultate»; nessun «tiro puro» nella finestra.
10. **Castigazione Divina** (fix 8).
    - Passi: Chierico → Talenti → «+ Sfoglia talenti» → «Castigazione Divina».
    - Atteso: «Danno» e «Guarigione» in corsivo in tutte e due le menzioni.
11. **Il Sangue Si Gela** (fix 9).
    - Passi: Sfoglia → Incantesimi → «Il Sangue Si Gela».
    - Atteso: «Rallentato 1» con la maiuscola in tutti e due gli esiti.
12. **Folla di Leshy (Mais)** (fix 10).
    - Passi, prima parte: scheda di un incantatore con Evoca Pianta o Fungo, a un rango che la permette → evoca → anteprima della «Folla di Leshy Mais».
    - Atteso: nella riga dei PF «(4 segmenti); Soglie 36 (3 segmenti), 18 (2 segmenti)».
    - Passi, seconda parte: GM → Archivio delle creature → «Folla di Leshy Mais» → pulsante «Élite».
    - Atteso:
      - nell'anteprima, la nota «La nota sui PF contiene numeri che non vengono aggiustati: (4 segmenti); Soglie 36 (3 segmenti), 18 (2 segmenti)»;
      - nello statblock la stessa nota dei PF;
      - nessun «segment» né «Thresholds».
13. **Bestia Intagliata** (fix 11).
    - Passi: GM → Archivio delle creature → «Bestia Intagliata».
    - Atteso: accanto alla CA «(24 mentre ha Rafforzato la Posizione)». Con «Élite», nell'anteprima la riga della nota della CA va da «(24 mentre ha Rafforzato la Posizione)» a «(26 mentre ha Rafforzato la Posizione)».
14. **Eidolon non morto** (fix 12).
    - Passi: Evocatore con eidolon non morto, livello 7 o più → Compagni.
    - Atteso: la capacità di Simbiosi si chiama «Prosciugare la Vita».
15. **Bacchetta, sovraccarico** (fix 13).
    - Passi: scheda con una bacchetta nell'inventario → scheda Innati → lancio dalla bacchetta → lancia una seconda volta nello stesso giorno (Sovraccarica).
    - Atteso: il suggerimento dice «poi prova semplice CD 10» e il pulsante del tiro «Prova semplice CD 10»; nessun «secca».
16. **Rune e pietra runica** (fix 13).
    - Passi: Sfoglia → Equipaggiamento → runa d'armatura «Estinzione» o «Emostatico (Maggiore)» (oppure le stesse rune nella scelta delle rune di un'armatura in inventario); poi Fabbro delle Rune → finestra della classe → invocazioni.
    - Atteso: «La prova semplice per terminare i danni persistenti…» nella runa; «Pietra runica N PF, prova semplice CD 11 per bloccare» nella finestra.
17. **Vermlek centauro e Yoh Souran** (fix 11).
    - Passi: GM → Archivio delle creature → cerca «Vermlek» (variante centauro) e «Yoh Souran».
    - Atteso: accanto alla CA «(23 mentre abita un corpo di centauro)» (26 nella variante 5-6) e «42 mentre pilota Solar Jian II».
18. **Presa Acida al rango 9** (revisione M1).
    - Passi: scheda di un incantatore arcano o primevo con Presa Acida → incantesimo intensificato al rango 9 → dettaglio e tiro dei danni. Solo sulla scheda: Sfoglia non permette di scegliere il rango e mostra solo quello base (QA n241).
    - Atteso: «4d6 danni persistenti da acido» nella descrizione e nel tiro (non 5d6); al rango 3, 1d6.
19. **Respiro Cremisi** (Crimson Breath; revisione B1).
    - Passi: Sfoglia → Incantesimi → cerca «Respiro Cremisi»; guarda anche l'anteprima nell'elenco.
    - Atteso: «Tiro salvezza su Tempra CD 29», mai «Tiro salvezza tiro salvezza».

## Decisioni richieste

- Nessuna aperta. L'utente ha approvato il 2026-12-05 le quattro rese delle note di CA, le due rese nuove (centauro, Solar Jian II) e «prova secca» → «prova semplice» ovunque.
- Resta in inglese la nota dei tiri salvezza di Yoh Souran «+4 to all saves while piloting Solar Jian II»: è un altro campo (note dei TS), fuori da `WHILE_STATE_IT`. Possibile lotto successivo.

## Note e possibili lotti successivi

- Molte condizioni negli incantesimi italiani sono ancora minuscole («rallentato 1», «spaventato 2»…): fuori dall'ambito di questo lotto, che ha corretto solo Il Sangue Si Gela. Possibile lotto con una guardia.
- Nella vista ricca inglese il nome del tiro salvezza resta minuscolo («basic reflex save»). È preesistente.
- I documenti storici (`docs/BUG-REGISTRO.md`, `docs/MAPPA-APP.md`, `docs/audit/…`) dicono ancora «prova secca» dove raccontano fix passati: non sono testi dell'app e la guardia non li legge.
- «Colpo Punitivo (Retributive Strike)» nel Promemoria del GM: lasciato così, il QA lo dà OK.
- `SpellsPanel` ora calcola i dadi al rango mostrato (`getSpellDamageRank`). Prima si vedeva la formula grezza.
