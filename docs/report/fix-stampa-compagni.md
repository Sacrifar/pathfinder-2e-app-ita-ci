# Compagni nella stampa

## Esito

Fatto. Sulla punta `2d4d63274`: `check:delegato` VERDE (`tsc -b` e `eslint` compresi) e `test:guardie` tutto verde; il commit successivo sui dadi dell'indomabile ha solo i test mirati e `eslint` (controlli al via del coordinatore). Nessuna verifica nel browser. Branch `claude/fix-stampa-compagni` da `origin/lavoro/migliorie-6` (17b867e14), con la base riunita a 31391cb82. Dopo la revisione, in commit separati: il rinoceronte della megafauna indomabile fa +1d8 con la Carica, non +2d8; danni d'area, cura e supporto dei compagni nella stampa (da rivedere).

## File e comportamento

La scheda stampabile (`/sheet/:id/print`) ha una **pagina 5 «Famigli & Compagni»**, presente solo se il personaggio ha almeno un compagno. Una carta per ogni compagno animale (di classe compresi), famiglio, eidolon, costrutto ed evocazione attiva, nell'ordine della scheda Compagni:

- PF (spazio per i punti attuali e massimo; l'eidolon solo il massimo, condiviso), CA, Percezione, tiri salvezza, Velocità con i nomi (volo, nuoto, scalata, scavo);
- Colpi con i tre tiri per colpire, danno, tratti e, sotto, le spunte delle capacità (cariche, Dilaniare…);
- capacità con il costo in azioni e il testo accorciato quando serve; manovra compresa;
- sensi, resistenze, immunità, abilità, portata, note dell'eidolon, incantesimi delle evocazioni;
- sotto i Colpi, i danni d'area (nome, dadi e tipo, tiro salvezza, CD, area e limiti; col Soffio Potenziato i dadi raddoppiati a fianco; senza tiro salvezza base «Fallimento (½), Fallimento critico (…)») e la guarigione di Nobiltà Rinvigorente;
- il beneficio di supporto, col testo intero della carta anche quando le altre capacità sono accorciate.

I numeri vengono dalle stesse funzioni delle carte a schermo (`calculate*Stats`, `computeFamiliarEffects`, `petStrikeExtras`, `petAttackBonuses`, `getPetAreaDamage`, `getPetHealing`, `calculateConstructStats`, `localizeMonsterForDisplay`).

| File | Cosa |
|---|---|
| `src/utils/printCompanions.ts` (nuovo) | carte e disposizione in due colonne; testo delle capacità da 4 righe a 0, poi «+N altri» |
| `src/components/print/PrintPage5.tsx` (nuovo) | la pagina |
| `src/components/print/PrintSheet.tsx` | monta la pagina 5; in italiano la stampa automatica aspetta i testi delle creature evocate |
| `src/styles/print-sheet.css` | classi `.ps-cmp*` |
| `src/utils/petStrikeText.ts` (nuovo), `src/components/common/PetAttackRolls.tsx` | testi di spunte, Dilaniare e danno comuni a carta e stampa (la carta non cambia) |
| `src/utils/inventorConstructLabels.ts` (nuovo), `src/components/desktop/InventorModal.tsx` | nomi italiani del costrutto spostati, comuni a finestra e stampa |
| `src/utils/petStrikeOptions.ts`, `PetsPanel.tsx`, `ClassCompanionPanel.tsx` | correzione dopo la revisione: lo stadio del compagno arriva alla Carica del Rinoceronte (1d8 da indomabile); carta, tiro e stampa |
| `src/utils/petHealing.ts` (nuovo), `PetHealingRoll.tsx` | testo e formula della guarigione comuni a pulsante e stampa (la carta non cambia) |
| `src/utils/petAreaDamage.ts`, `PetAreaDamageRolls.tsx` | la chiave del tiro salvezza (`areaSaveKey`) è comune a carta e stampa |
| `scripts/qa/print-pdf.mjs` | il famiglio di D-strega porta le pagine attese da 4 a 5 |
| `docs/MAPPA-APP.md` §2.14 | la stampa come lettore dei dati dei compagni |
| `src/audit/testoItComponenti.ts`, `src/utils/localizedEntityTextScan.test.ts` | guardie: l'audit del testo italiano monta la pagina 5 (DCP16, DCP17, DCP18); i nomi già tradotti a monte sono dichiarati |
| `src/utils/printCompanions.test.ts`, `src/components/print/PrintPage5.test.tsx` (nuovi), `src/utils/spellDamageLocalizeScan.test.ts` | test; la guardia ha le eccezioni dei due moduli nuovi |

## Comandi eseguiti (con risultato)

Tutti con vitest su singoli file, un fork:

- i due file nuovi prima del codice: 4 rossi e 1 verde, modulo `printCompanions` mancante;
- stampa, `PetAttackRolls`, `InventorModal`, `importCycles`, guardia `localizeSpellDamage` (31 file, 280 test): 279 verdi, 1 rosso della guardia, poi corretto (9/9);
- `PetsPanel*`, `ClassCompanionPanel`, modali di classe, `petStrikeOptions`, `petDamageRoll`, metri (18 file, 191 test): verdi;
- `classiCondiviseModali`, `slugComponenti.featId`, `lotto2i`/`lotto2j`, `inventorSimpleFeats.featId`, `SummonCard` (6 file, 246 test): verdi;
- `src/audit/tipiDanno.audit.test.ts` (config audit, 14 test): verde;
- ultimo giro sui due file nuovi e la guardia (38 test): verde;
- `eslint` sui file toccati: pulito;
- dopo la correzione del rinoceronte: `petStrikeOptions`, `PetAttackRolls*`, `printCompanions`, `PrintPage5`, `PetsPanel*`, `ClassCompanionPanel*`, `petDamageRoll`, `importCycles`, guardia `localizeSpellDamage` (20 file, 211 test): verdi; `eslint` pulito;
- **Controlli finali, al via del coordinatore** (punta `2d4d63274`, base riunita a 31391cb82):
  - `npm run generate:pf2e-data`, `npx tsc -b`: 0 errori (il primo giro ne aveva 2, corretti);
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (25 file, `eslint` 0 problemi, 18 file di test verdi);
  - `npm run test:guardie` senza `--skip-audit`: principale 94 file / 5716 test, audit 14 file / 195 test, isolati 3 file / 14 test, tutto verde. Il primo giro era rosso su due guardie (pagina 5 non dichiarata e non montata), corrette;
  - la base ha poi un commit in più (2199754c5, solo `ci.yml`), non riunito.

## Checklist

1. Test rosso prima del fix: in parte. I test principali sì; due sono nati dopo il codice (sotto).
2. Stringhe in entrambe le lingue: sì. Nessuna chiave nuova; test in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: sì per le fixture provate (test «nessun feet/ft/piercing/slashing»); le evocazioni reali solo con una sonda temporanea.
4. Slug e `_id`: n.a. Nessun rilevatore o registro nuovo.
5. Livello: sì. Il rinoceronte ricalcolato al 3° esce giovane e senza carica.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì. La pagina legge soltanto.
8. Desktop e mobile: n.a. per la scheda; la rotta di stampa è unica. Da guardare a 1440 e 375.
9. Doppia applicazione: sì. Il dado di Apocalypse Rider e la specializzazione stanno già in `attack.damage`; il +1 fuoco è aggiunto una volta (`petStrikeExtras.always`).
10. Il report dice quello che fa il codice: sì, controllato su test e diff.
11. Regola dal manuale: la gittata del Lanciatore (Guns & Gears: «the range increment increases to 60 feet», quindi quella di base è un incremento) e l'avanzamento indomabile (World Guide, Varisia, «Megafauna Minions»: il compagno megafauna «instead can choose to become a savage or indomitable companion»). Casi limite del rinoceronte: agile, selvaggio, indomabile e maturo nei test.
12. Advisor: sì, 2 consultazioni.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì per quelli che nominano i componenti toccati; la suite completa no.
15. Tutte le strade dello stesso dato: sì. Lettori sotto.
16. Collisioni e doppioni: sì. Chiavi React per id del compagno; nessuno spazio condiviso nuovo.

## Test visti rossi prima del fix

- `PrintPage5.test.tsx` › DCP6 in italiano, DCP6 in inglese, eidolon (DCP9), «la pagina dei compagni viene dopo le altre».
- `printCompanions.test.ts`: rosso l'intero file per il modulo mancante (i singoli casi non sono stati visti rossi uno per uno).
- `printCompanions.test.ts` › «costrutto con Lanciatore (DCP12)»: `['Propulsiva', '9 m']` prima della correzione.
- `spellDamageLocalizeScan.test.ts`: rosso su `printCompanions.ts:288` prima dell'eccezione.
- `printCompanions.test.ts` › «danni d'area, cura e supporto» (dopo l'unione della base): sette test visti rossi, fra cui la CD dell'eidolon (19 sulla stampa, 17 sulla carta con Spaventato 2), il testo del supporto tagliato e gli esiti del Campo di Radici mancanti.
- **Errore trovato da `tsc -b` ai controlli, presente nella #723 approvata**: `printCompanions.ts` importava `monsterSpellNoteIt` da `monsterTextIt` invece che da `monsterRowsIt`. Con un'evocazione i cui incantesimi hanno una nota la stampa in italiano andava in errore (`monsterSpellNoteIt is not a function`), e nell'app il modulo con un export mancante non si carica. Test «evocazione con incantesimi annotati…» visto rosso, poi verde.
- Rinoceronte indomabile, i tre rossi prima della correzione: `petStrikeOptions.test.ts` › «rinoceronte «Carica del Rinoceronte»…», `PetAttackRolls.spunte.dom.test.tsx` › «rinoceronte della megafauna indomito nel pannello dei compagni» (`2d8+8+2d8` invece di `+1d8`), `printCompanions.test.ts` › «rinoceronte indomito: la Carica stampata è +1d8» (rosso sulla parola dello stadio, «Indomabile», corretta nell'attesa; il `+1d8` della stampa non è stato visto rosso da solo).
- Mai rossi, perché scritti dopo il codice: famiglio con Resistenza/Elementale/Evitare Danni; «pagina piena … +N altri».
- Attese corrette dopo il primo giro, sulle parole delle stesse funzioni della carta: `feet` → `ft` (`formatDistance`), `scurovisione` → `Scurovisione` (chiave del senso), `Volante` → `Volatore` (nome dell'abilità nel catalogo).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `print-sheet.css` perché valgono solo per la pagina stampabile.
- Elementi toccati: solo classi nuove `.ps-cmp*` (pagina 5). Nessuna regola esistente cambiata.
- Conto in mm, non misurato: 280 utili = 10 di intestazione + circa 8 di riquadro e titolo + 260 di colonne.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .ps-page-5 | non esiste | non misurato: nessun browser | non esiste | non misurato: nessun browser |
| .ps-cmp-cols | non esiste | non misurato: nessun browser | non esiste | non misurato: nessun browser |
| .ps-cmp | non esiste | non misurato: nessun browser | non esiste | non misurato: nessun browser |

## Da ricontrollare nel browser

Fixture di `scripts/qa/fixtures`; aprire la scheda e poi `/sheet/:id/print`.

1. **DCP6 druido, IT.** Ultima pagina «Famigli & Compagni» con Squalo, Corno, Rollo su due colonne. Corno: «PF ____ / 96 · CA 24 · Percezione +15», «Tempra +17 · Riflessi +16 · Volontà +15», «Velocità: 9 m», «Corno +15/+10/+5 2d8+7 perforante», sotto «Magico, Carica del Rinoceronte (+2d8)». Squalo: «Velocità: nuoto 12 m», «Dilaniare: 2d8 tagliente». I numeri coincidono con le carte della scheda Compagni.
2. **DCP6, EN.** «Animal Companion · Rhinoceros · Large · Nimble», «HP ____ / 96», «Speed: swim 40 ft».
3. **DCP9 evocatore, IT.** «PF 68 · CA 21» senza spazio da riempire; «Pugno +13/+8/+3 1d8+4 contundente + 1 fuoco»; «Sensi: Scurovisione»; «Resistenze: fuoco 2».
4. **D-strega, IT.** 5 pagine. Mimì: «PF ____ / 25 · CA 17 · Percezione +8», «Velocità: 7,5 m, volo 7,5 m», capacità «Volatore», «Fiuto».
5. **DCP12 inventore, IT.** «Compagno costrutto», «PF ____ / 34 · CA 18», «Lanciatore +8/+3/-2 1d4+1 contundente», «Propulsiva, Incremento di gittata 9 m».
6. **DCP11 alberello, IT.** «Roccia +14/+9/+4 2d6+5 contundente»; «Manovra Avanzata: Lancio di Roccia» con «Reazione».
7. **AR1 cavalcatura, IT.** Pallido: «Velocità: 12 m, volo 12 m». Sulla carta scegliere lo Zoccolo per il dado di Apocalypse Rider e ristampare: il danno dello Zoccolo sale di un dado anche sul foglio.
8. **Pagina piena, IT.** Aggiungere 5 o più evocazioni con testi lunghi (per esempio scheletro, formica gigante, un celestiale) e stampare: in ogni `.ps-cmp-col` `scrollHeight` non supera l'altezza di `.ps-cmp-cols` (260 mm); ciò che non entra è «+N altri», niente tagliato a metà. Testi delle capacità in italiano.
9. **Stampa automatica con un'evocazione, IT**, a cache vuota: il dialogo si apre con nomi e testi italiani già nella pagina 5.
10. **PDF A4.** `PRINT_MODE=route`, `PRINT_CHARS=DCP6-druido-squalo-rinoceronte-L8.json`, `PRINT_PAGES=5` con `scripts/qa/print-pdf.mjs`: 5 pagine, nessuna vuota, nessun contenuto tagliato.
11. **1440 e 375.** La pagina 5 si ridimensiona come le altre.
12. **Personaggio senza compagni (G-chierico).** Nessuna pagina 5.
14. **DCP16 evocatore del drago, IT.** Pagina 5, carta dell'eidolon: «Soffio del Drago», «9d6 … · Tiro salvezza base su Riflessi, CD» uguale alla carta a schermo, sotto l'area e «Soffio Potenziato (dadi e area raddoppiati): 18d6».
15. **DCP17 draghetto di classe, IT.** «Soffio di Fuoco 4d6 fuoco · Tiro salvezza base su Riflessi, CD 24», «cono di 9 m; una volta all'ora».
16. **DCP18 unicorno, IT.** «Nobiltà Rinvigorente Guarigione 2d8+10» con «Creatura adiacente; poi immune per 10 minuti…».
17. **DCP15 supporti, IT e EN.** In ogni carta «Beneficio di Supporto» ha lo stesso testo della scheda Compagni, fino all'ultima frase.
18. **Eidolon vegetale di livello 17, IT.** «Campo di Radici»: «Fallimento (½), Fallimento critico (…)» con la formula del Colpo più forte.
19. **Pagina piena con supporti, IT.** DCP15 più 4 evocazioni: nessuna carta tagliata sul fondo delle colonne (il testo del supporto non ha altezza fissa, l'impaginazione è stimata).
13. **Rinoceronte della megafauna, IT.** Personaggio di livello 8 con Dedizione del Signore dei Mammut, Compagno Megafauna Maturo e Incredibile; compagno rinoceronte aggiunto come megafauna, stadio indomabile. Sulla carta la spunta «Carica del Rinoceronte» aggiunge 1d8 al danno del Corno (2d8 scegliendo selvaggio); la pagina 5 scrive «Carica del Rinoceronte (+1d8)».

## Non verificato

- Suite completa, `test:isolated` e build: non eseguiti.
- Altezze in mm: stima prudente nel modulo, mai misurata in un browser.
- Evocazioni con creature reali: controllate con una sonda temporanea (poi cancellata), non da un test della suite.
- Il testo del compagno rinoceronte (Pathfinder #177) non è fra i manuali: la regola «1d8, or 2d8 if your rhino is nimble or savage» viene dal testo della carta.

## Visto di passaggio
- Lo stesso senso si chiama «Visione in penombra» sull'eidolon e «Visione crepuscolare» su famiglio e compagni animali (preesistente).
- `inventorConstruct.ts` non nomina Turret Configuration (Guns & Gears: il lanciatore passa a 1d6 e a 60 piedi): non ho verificato se vada applicata.
- Il costrutto a schermo mostra la gittata del Lanciatore senza etichetta («9 m»); sulla stampa è «Incremento di gittata 9 m».

## Altri lettori controllati

`PetAttackRolls` (stesse stringhe, test verdi), `InventorModal` (stesse costanti), `print-pdf.mjs`, la schermata «stampa» di `qa:lingua-layout` (fixture senza compagni, non cambia), gli audit k9 (usano solo le pagine 1 e 4).

## Decisioni

- Spunte delle capacità e Dilaniare: righe sotto il Colpo, non sommate al danno (sulla carta partono spente). Le regole sempre attive (+1 fuoco) sono nel danno.
- Solo le evocazioni attive; quelle bandite o a 0 PF no.
- Rinoceronte indomabile (dopo la revisione, decisione del coordinatore): la Carica fa +1d8. Il testo dà 2d8 solo ad agile e selvaggio, e indomabile è un avanzamento distinto (World Guide, Varisia; description di «Incredible Megafauna Companion»). Sostituisce la scelta «2d8 fisso» di fix-danni-compagni.
- **Compagno indomabile: dadi base anche nel supporto e nella Posizione del Cavaliere da Guerra** (richiesta del coordinatore dopo i controlli; commit a parte). Rovescia una scelta già testata della #721 (`fix-supporto-compagni.md`, righe 30 e 39: «dadi doppi se indomito», senza testo di regola a sostegno). Testi: i benefici di supporto raddoppiano «if … is nimble or savage»; la Posizione prende «the damage listed under the dragon's support benefit» (Draconic Codex; description del talento); il riquadro «Megafauna Minions» della World Guide elenca ciò che dà l'indomabile (caratteristiche, +3 danni, Atletica, taglia, attacchi magici, manovra) e non dice che conta come agile o selvaggio. Howl of the Wild non definisce lo stadio (unica occorrenza: il talento «Indomitable Beast», che non c'entra). Restano com'erano manovra, attacchi magici e specializzazione. Predicato comune: `isNimbleOrSavage` (`companionStage.ts`). Due test visti rossi: `companionSupport.test.ts` e `petAreaDamage.test.ts` (`2d4` invece di `1d4`).
- «Benefici di supporto» (richiesta del coordinatore): ho inteso il testo sulla carta del compagno, non la spunta temporanea sui Colpi del personaggio (dura un turno: la stampa non riporta stati temporanei). Il testo non viene mai accorciato: con la pagina piena ci entrano meno carte, e la prova di capienza ora ammette il supporto intero.
- Soffio Potenziato: a schermo è una spunta, sul foglio i dadi raddoppiati stanno a fianco di quelli normali.
- CD delle capacità dell'eidolon con le condizioni dell'evocatore, come sulla carta della base.
- Testi delle evocazioni stampati (accorciati): la stampa automatica aspetta che arrivino.
- `PrintSheet` usa `useCreatureTexts()`, che in italiano carica i testi anche senza evocazioni (l'app li precarica già a riposo).
- Pagina 5 solo con compagni, come la pagina 4 con gli incantesimi. Nessun termine italiano nuovo.
- Quattro percorsi di dati (compagno ed eidolon, famiglio, costrutto, evocazioni) in un solo lotto: stanno nello stesso modulo e nella stessa pagina.
- `printCompanions.ts` importa `familiarLabels` da `components/`: nessun ciclo (`importCycles` verde).

## Advisor

Tre consultazioni. La terza, sui pezzi aggiunti dopo la base: ha trovato gli esiti mancanti del Campo di Radici e chiesto di dichiarare la scelta sul supporto. La prima sull'impostazione (modulo puro, pagina solo se serve). La seconda prima del report: commit subito, firme da controllare senza `tsc`, test che mancavano («+N altri» a schermo, famiglio con resistenze), file di test non ancora lanciati, conto dell'altezza della colonna, etichetta della gittata del Lanciatore. Tutto fatto.

## Lezione nuova / Candidato hook / Candidato strumento

Candidato strumento: l'audit dei compagni (`compagniPgLib`) confronta le carte; potrebbe confrontare anche la pagina 5.
