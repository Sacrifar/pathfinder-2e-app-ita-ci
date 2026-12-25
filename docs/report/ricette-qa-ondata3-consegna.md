# Ricette QA dell'ondata 3: consegna

## Esito

Fatto: **92 ricette in 6 gruppi** (A con login, B-F senza login) in [ricette-qa-ondata3.md](ricette-qa-ondata3.md), con 41 fixture nuove `O3S*` (specifiche in `src/utils/__fixtures__/qaFixturesO3S1.ts … O3S6.ts`, JSON in `scripts/qa/fixtures/`). Branch `claude/ricette-qa-ondata3-a88708`, PR in bozza verso `lavoro/migliorie-6`. Nessun codice dell'app è stato corretto.

| Gruppo | Ambiente | Righe | N. |
|---|---|---|---|
| A | login 5181 GM / 5182 giocatore | MT-A, MT1, MT2, MT3, CC1-CC6, CA3, CA4, 3D6, 3A1, 3A2, 3A4, 3A6, 3C3, FA7 | 19 |
| B | senza login | 3D2-3D5, 3E1-3E4, 3E7, 3F2, 3F3, FA6, FB3, ST2, 3E5, 3E6, FA4 | 17 |
| C | senza login | 3B2, 3C1, 3C2, 3T2, 3T3, FA1, FA5, FB1, FB2, FB4a-d, 3A3, 3B3, 3B5, 3B6 | 17 |
| D | senza login | VA1-VA6, VB1-VB7, VC1-VC5 (VC1 rifatta: Torcia contro la Clava della stessa scheda) | 18 |
| E | senza login | MC1-MC6, SR1, ST1, ST3, CD1, CN1, CA1, CA2, FA2, FA3, 3A5, 3B4 | 17 |
| F | build di produzione / comando | CB1, CB2, CB3 (L0b), 3A7 | 4 |

Le ricette descrivono il comportamento **dopo** i fix della PR #430 (`claude/fix-qa-ondata3-cc6917`, `docs/report/fix-qa-ondata3.md`): DIF-1, DIF-2, FL-1…FL-5. Il branch è stato portato su `origin/lavoro/migliorie-6` a `44845267d` (che contiene già la #430): la PR mostra solo i miei file.

## Correzioni dopo la revisione (3 rilievi bassi)

1. **3D2:** il `check` di `O3S2-guerriero-ostilli-L8` asserisce ora la frase intera del dettaglio come la mostra l'app («Il tuo ostilli lampeggia di rosso … Questi danni aumentano di 1d6 al 6° livello e ogni 4 livelli successivi.», con spazi normalizzati); la stessa frase è nell'atteso della ricetta, con la nota che il «tiro salvezza @Check…» di `actions.it.json:822` a schermo diventa «Tiro Salvezza Riflessi base».
2. **ST2:** tolta l'asserzione `row(c, 'rejoin-in-flight')` indefinita (resta un commento, come per VA6). L'ikon era sbagliato: Uccelli Accoppiati in Volo va in un ikon d'arma che ammette un'arma da lancio (`ikonAdmitsWeapon`: ammette il Giavellotto per gli ikon `sheath` (Fodero d'Ombra), `bow` e `starshot`, non per `blade`, la Lama Scintillante). La fixture ora ha il **Fodero d'Ombra** impresso e legato al Giavellotto; con l'ikon legato il dado in più non è una spunta ma un dado aggiunto al danno del Colpo (`result.dice`): il `check` asserisce `[{ name: 'Mated Birds in Paired Flight', dice: '1d6' }]` sul Giavellotto con l'interruttore acceso, `[]` senza e `[]` sulla Spada lunga; la ricetta ST2 passo 5 e l'atteso sono riscritti di conseguenza.
3. **JSON di 3F3:** spostato da `docs/report/ricette-qa-ondata3-parti/` a `scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json` (cartella nuova, non scansionata dai test delle fixture); percorso aggiornato nella specifica, nelle ricette e nel README.
4. **Regola Edit/Write:** l'unica scrittura Python dichiarata (su `qaFixturesO3S2.ts`) è stata seguita da molte modifiche con Edit/Write; nessun'altra scrittura da shell su file del repo è nota. Il documento `ricette-qa-ondata3.md` è l'unico file nato da uno script (concatenazione dei file di area scritti con Write), dichiarato più sotto.

## File e comportamento

- `docs/report/ricette-qa-ondata3.md`: l'unico documento da dare ai QA (regola unica di importazione, premesse per area, gruppi, difetti sospetti e dubbi per area).
- 41 fixture `O3S*` e 6 file di specifiche; `src/utils/__fixtures__/qaFixtures.ts` le registra. I numeri attesi di ogni ricetta escono da un `check` della specifica che chiama la stessa funzione della UI.
- `scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json`: salvataggio vecchio per 3F3 (stesso compagno nei due posti), fuori da `scripts/qa/fixtures` perché `migrateCharacter` lo ripulisce e perché molti test scansionano quella cartella; il `check` di `O3S2-ranger-compagno-L16` lo legge da lì (spostato fuori da `docs/report/` dopo la revisione).
- `scripts/qa/fixtures/README.md`: sezione «Fixture O3S1…O3S6». `docs/lezioni/test-tipi-lint.md`: una riga di lezione.

## Comandi eseguiti (con risultato)

- `git reset --hard origin/lavoro/migliorie-6` (00e218cbb), `npm run generate:pf2e-data`.
- `npx vitest run src/utils/qaFixtures.test.ts` (maxForks=2) dopo il merge dei fix: 2246 test, **tutti verdi dopo la correzione del `check` di 3D2** (prima: 1 rosso atteso, vedi sotto).
- `npx tsc -b` e `npx eslint` sui file delle specifiche: eseguiti dai sottoagenti sui propri file (verdi); `tsc -b` completo e `check:delegato`: vedi in fondo.
- **test:guardie: esito verde in 180 s** (principale 63 file / 4155 test, audit 12 / 160, isolati 1 / 2), alla seconda esecuzione: la prima era rossa per `spellDamageLocalizeScan.test.ts` (mia asserzione `localizeSpellDamage` in `qaFixturesO3S2.ts`), tolta; poi rilanciato `qaFixtures.test.ts` + `spellDamageLocalizeScan.test.ts` (2225 verdi) e l'intera guardia (verde).
- `strikeDamageCaratterizzazione.test.ts -u`: istantanea `src/utils/__snapshots__/strikeDamage.json` con le sole 41 voci `fixture:O3S*` (2373 righe aggiunte, zero tolte); gli altri 13 test che scorrono `scripts/qa/fixtures` (PetsPanel.classCompanion, SpellsPanel.arrivalDamage, PrintSheet, classCompanionUnified, classFeatureGrantedFeats, featPlanCache.recalc, originFirstLevelNote, printLayout, printPages, printSheet, printSpellsPanelParity, recalcIdempotent, statBlock): 14 file, 228 test verdi.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`, dopo il merge di `origin/lavoro/migliorie-6` a `44845267d`, che contiene la #430): **ESITO VERDE** (area, residui, stili, sezioni di consegna, i18n, `tsc -b` 0 errori, eslint, `qaFixtures.test.ts`).

## Checklist

1. Test rosso prima del fix: n.a. (nessun fix di codice; i `check` delle specifiche descrivono il comportamento esistente; due sono stati visti rossi, vedi sotto).
2. Stringhe in entrambe le lingue: n.a. (nessuna stringa dell'app; le ricette citano chiavi e file:riga).
3. Nomi inglesi nell'interfaccia italiana: n.a.; le ricette segnalano i residui noti (Shade, Outer Rifts, Planar).
4. Slug e `_id`: le fixture usano lo slug come le Q; per 3F3 il salvataggio vecchio ha lo stato che `migrateCharacter` ripulisce.
5. Livello: ricette 3D2 (4°, 8°, 10°), VA6, VC2 provano sotto e sopra soglia dove la regola lo chiede.
6. Pannello situazionale: segnalato in ST2 un interruttore senza riga raggiungibile (`rejoin-in-flight`).
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: ogni ricetta dice a quale larghezza (1440 / 375) si riferisce.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: i conteggi (92 ricette, 41 fixture) sono verificati con `grep -c "^### "` sul file assemblato e con `ls scripts/qa/fixtures | grep -c O3S`.
11. Regola dal manuale: citata nelle ricette dove serve (CD del dardo dell'Ostilli: 10 + livello + competenza + For; −2 delle armi improvvisate, Player Core).
12. Advisor: 2 consultazioni (prima dell'approccio, prima della chiusura).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: `qaFixtures.test.ts` intero; i sottoagenti hanno lanciato anche i test di stampa, statBlock, recalcIdempotent e featPlanCache.recalc che scansionano la cartella delle fixture.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: `no` per area in intervalli disgiunti (400-699), file con prefisso `O3S<n>-`.

## Test visti rossi prima del fix

Nessun fix di codice. Due `check` sono stati visti rossi prima del merge di `claude/fix-qa-ondata3-cc6917` e verdi dopo, e provano che le ricette descrivono il comportamento corretto:
- `qaFixtures.test.ts › O3S2-guerriero-ostilli-L8 › numeri chiave` (dardo dell'Ostilli: il dettaglio dell'azione aveva la formula a parole, ora «2d6»; aggiornato dopo il merge con dadi, CD 24 e tipo).
- `qaFixtures.test.ts › O3S3-alchimista-bomba-progetti-L5 › numeri chiave` (nome della bomba nelle righe del persistente: da inglese a italiano).

## Da ricontrollare nel browser

**Tutto**: nessuna ricetta è stata eseguita in un browser (il brief lo escludeva). I passi e le etichette sono verificati sul codice (`it.ts`, `feats.it.json`, componenti); dove un valore non si poteva ricavare dal codice la ricetta lo dice («da registrare», «Dubbi» di area). È il QA con la ricetta a verificarli: i gruppi sono pronti da mandare.

## Non verificato

- Le ricette non sono state eseguite nel browser; i nomi dei chunk `creature-*` (CB2, CB3) vengono dal codice, non da una build.
- MT-A, MT1, MT2, MT3 richiedono le regole Firestore `/decks` pubblicate: la ricetta ha i due esiti (A pubblicate, B non pubblicate).
- Misure in pixel a 375 dove l'origine non ne dà: la ricetta chiede di registrarle (non di confrontarle).
- CA2 e CC2/3A-GM: l'archivio e il tracciato locale non hanno un cancello di accesso (`App.tsx:96`), le righe con scrittura sul cloud sono nel gruppo A.
- La suite completa, `test:isolated`, gli audit e la build: sono del coordinatore.

## Difetti sospetti (da confermare, non corretti)

- **Bastoni (FA5): sospetto separato**, evidenza in `ricette-qa-ondata3.md` area S3: `spellGrantingItemsFixed.ts:10-13` «Not modelled: … staves»; Staff of Fire (`_id` `opfpl1JmKgrfds9P`) non compare in nessun registro né in `recalcSpells.ts` / `itemGrantedSpellList.ts`; `MagicalItemsPanel.tsx` è codice morto (`src/audit/testoItComponenti.ts:42`).
- ST2: l'interruttore `rejoin-in-flight` («Ricongiungersi in Volo») non ha riga nel pannello situazionale (da confermare a schermo).
- VA6: il prerequisito «you have a spellcasting class feature» non è soddisfatto da un Mago (`prereqValidator.ts` confronta l'id Foundry della classe con i nomi).
- VC5: la prima opzione del menu di Occhio Tagliente si legge «ac» senza etichetta «CA».
- VA3: in stampa le eccezioni delle resistenze escono con gli slug inglesi (già noto da V02-a).
- 3E4: il tratto `envision` resta «Envision» in italiano (manca nel glossario: decisione terminologica).
- 3A1/3A5: il nome lungo del combattente a 375 sembra troncato (clamp a due righe) mentre il QA d'origine scriveva «senza taglio»; l'altezza del campo «Valore» nel browser delle condizioni a 375 non è fissata dal CSS.

## Advisor

Due consultazioni. Prima: inventario delle righe su file, fixture come specifiche (non JSON a mano), numeri dall'atteso solo dal `check`, righe con salvataggio vecchio fuori dalle spec, attenzione a login e importazione. Seconda (a lavoro assemblato): base della PR e `check:delegato` con il branch dei fix, risoluzione dei punti «da determinare» (nomi italiani, larghezza del Pacchetto, CA3-F, VA3), una sola regola di importazione, tracker senza cancello di accesso, frasi vecchie sul rosso dei `check`, README delle fixture.

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — fixture QA non ripetibili (`oracleCurse.lastReset`), Berretto del Trovatore investito che rompe «aumenti legali», test dei PF che ignora le stirpi non in tabella.
- Eccezione alla regola Edit/Write dichiarata: il file `ricette-qa-ondata3.md` è stato assemblato da uno script Node (`assembla.cjs` nello scratchpad) che concatena i sei file di area scritti con Write dai sottoagenti, senza modificarne il testo (il documento è ~400 KB); le modifiche successive sono Edit. Un sottoagente (S2) ha una volta modificato `qaFixturesO3S2.ts` con uno script Python (poi tornato a Edit/Write). Candidato hook: `python … open(file,'w')` su file del repo → Edit/Write.
- Candidato strumento: `QA_FIXTURES_WRITE=1 … -t "<file>"` riscrive tutti i JSON (cambia l'`mtime` anche delle fixture fuori filtro) → limitare la scrittura ai file selezionati.
- Candidato strumento: un controllo che segnali le `RollOption` attivabili dei talenti senza nessuna riga di UI raggiungibile (come `rejoin-in-flight`).
- Candidato strumento: `qaFixtures.test.ts` non controlla gli oggetti che cambiano i punteggi quando investiti né i talenti che cambiano i PF massimi.
- Candidato strumento: un controllo che elenchi le azioni con `@Damage` senza carta né tasto di tiro (18 oggi, vedi `fix-qa-ondata3.md` «Non verificato»).
