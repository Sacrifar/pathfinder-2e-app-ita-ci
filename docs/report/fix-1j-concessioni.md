# Lotto 1J: concessioni doppie (N19)

## Esito

**N19 chiusa** (BE-06, BE-07, ST-07, ST-09). Le due chiavi K16 indicate dal brief (`concessione:breath-control`, `concessione:energized-spark`) hanno **un'altra causa** e restano aperte. Branch `claude/fix-1j-concessioni`.

## La regola (una per tutte le fonti)

Prima ce n'erano tre: le regole dell'eredità davano sempre, il talento del background si fermava davanti a una copia di qualsiasi livello, quello dato dall'abilità guardava solo lo slug.

1. La copia **presa dal giocatore** copre la concessione dell'origine solo se è già attiva al **1° livello** (è la regola di `ensureGrantedFeats`, usata da 1C).
2. Presa **più in alto**, resta (builder-mode); l'origine dà il talento al 1° e la riga del giocatore dice «Già concesso da «{origine}»: qui puoi sceglierne un altro.»
3. **Fra origini** resta una voce sola, in qualsiasi ordine di scelta. La scelta fatta sulla voce che sparisce passa a quella che resta.
4. **L'effetto vale una volta sola.** Di un talento non ripetibile che almeno un'origine concede contano tante copie quante ne dà la fonte che ne dà di più (Nano dell'Incudine: due). Restano quelle con una scelta fatta, poi quelle di livello più basso, poi quelle dell'origine.

Provato prima del fix: con la copia a mano e quella dell'eredità la Velocità passava da 30 a 35 piedi (Veloce) e Robustezza dava i PF due volte (65 → 70).

## Decisione che cambia M

- **Regola vecchia** (fix-qa-e1-4, «M»): un talento non ripetibile non si raddoppia mai; il background non lo dà se la scheda lo ha già, a qualsiasi livello.
- **Regola nuova:** non si raddoppia l'**effetto**. La voce sì, quando la copia del giocatore è sopra il 1° livello.
- **Motivo (ST-09):** con la regola vecchia, al 1° livello il personaggio restava senza il talento, perché una voce sopra il livello non vale.
- Approvata dal coordinatore il 2026-11-29.
- **Attese rovesciate:**
  1. `src/utils/backgroundRepeatableFeats.test.ts`, «un talento non ripetibile già posseduto…»: la copia di prova era al 2° e il test voleva una voce sola. Ora quel test usa una copia al 1° (stessa attesa di prima) e un test nuovo chiede due voci con la copia al 2°.
  2. `src/audit/backgroundHeritageChecks.ts`, controllo «già posseduto»: voleva una voce per ogni talento non ripetibile. Ora vuole quelle dell'origine più una (copia al 2°) e ha un controllo nuovo con la copia al 1° (`gia-posseduto-al-1-…`).

## File e comportamento

- `utils/redundantFeatCopies.ts` (nuovo, senza dipendenze): fonti automatiche, copia del giocatore, copie in più. Vi stanno ora i quattro prefissi di `grantedBy`.
- `utils/repeatableFeat.ts` (nuovo): `isRepeatableFeat`, spostata per non chiudere un ciclo di import; `featAvailability` la riesporta.
- `utils/originGrants.ts`: `playerCopiesAtLevelOne`; eredità e regole del background seguono la regola; `getAdoptedAncestrySlugs` legge i talenti effettivi.
- `utils/backgroundItemFeats.ts`, `utils/backgroundSkillFeat.ts`: stessa regola. L'abilità del background ora gira **dopo** le regole di eredità e background.
- `utils/featSlotUsage.ts` (`getEffectiveFeats` scarta le copie in più), `data/pf2e-loader.ts` (il risolutore dice anche se il talento è ripetibile).
- `utils/characterRecalculator.ts`: le copie in più stanno fuori dalla vista del ricalcolo, come i talenti inattivi, e tornano al loro posto nell'elenco.
- `utils/activeRules.ts`, `getActiveRules`: legge i talenti effettivi (pannello situazionale e modificatori dei tiri non mostrano due volte le regole).
- `components/desktop/levelSections.ts`: `isAlreadyGrantedByClass` di 1C è diventata `alreadyGrantedNote`, **una sola funzione e una sola nota per riga**. Se concede solo la classe resta il testo di 1C; con un'eredità o un background il testo nuovo con il loro nome.
- `i18n/it.ts`, `en.ts`: `featChoice.alreadyFromOrigin`.
- `docs/MAPPA-APP.md`: una riga fra le trappole dei talenti.

Oltre a questi, `utils/activeRules.ts` (`buildSheetFacts`) e `utils/craftingSlots.ts` (`@item.timesTaken`) leggono i talenti effettivi.

File approvati dal coordinatore oltre a quelli del brief. `featSelection.ts` e `featPlanChoices.ts`, indicati dal brief, **non sono stati toccati**.

## Altri lettori controllati: che cosa fanno con le copie scartate

| Lettore | Comportamento | Come l'ho controllato |
|---|---|---|
| Ricalcolo | La copia in più sta fuori dalla vista e torna al suo posto nell'elenco | test «Veloce», «Robustezza», «sotto il livello della copia a mano» |
| Piano dei livelli (desktop e telefono, `buildLevelSections`) | Legge l'elenco completo: due righe; una nota sola sulla riga del giocatore | test delle note, audit C21 completo |
| Stampa (`getFeatsByLevel`) | Elenca tutte e due le copie; nessuna nota | test «la stampa elenca tutte e due» |
| Export e ricarica JSON | Salva tutte le voci | test «il file salvato» |
| Azioni, offerte per gli alleati, stirpi contate, lingue | Come con una copia sola | confronto temporaneo (sotto) |
| Numeri, modificatori dei tiri, pannello situazionale, campi visibili della scheda | Come con una copia sola | confronto temporaneo |
| Colpi | Come con una copia sola | confronto temporaneo, **solo la prima coppia di ogni talento** |
| Formule dell'Alchimista (`getAlchemicalCraftingFormulaRules`) | Uguali. Resta su `getActiveFeats`, perché tiene anche le scelte sopra il livello | confronto temporaneo |
| `getCraftingEntryValue` | Ora conta le copie effettive | letto nel codice |
| Scelte dei talenti (`featPlanChoices`) | Ogni copia ha la sua casella, anche quella scartata. Una copia con una scelta vince su una senza | letto nel codice, test «due scelte diverse»; **escluse** dal confronto temporaneo |
| Stirpe Adottiva, fatti e regole | Una stirpe sola | test |
| «Rimuovi», selettore dei talenti, prerequisiti | Leggono l'elenco completo per chiedere «ce l'ha?»: la risposta non cambia | letto nel codice |

**Confronto temporaneo** (sonda in `src/audit`, poi cancellata): per le 413 coppie origine / talento non ripetibile, la scheda di 20° con la copia presa al 2° contro quella con la sola origine. Con la correzione **0 differenze**; spegnendo `redundantFeatCopies` **85** (Velocità, PF, modificatori dei tiri, pannello). Spegnendo solo il passo del ricalcolo restavano 0: su quelle coppie basta il filtro di `getActiveRules`. Il passo del ricalcolo copre i lettori che non passano da lì.

Gli altri lettori di `getActiveFeats` che chiedono «ce l'ha?» (`some`/`find`) **non** li ho riletti uno per uno.

## I tre casi chiesti dal coordinatore

- **Talento ripetibile:** non si scarta mai (Esperienza del Terreno del Minatore più quella presa a mano: due copie effettive).
- **Due copie con scelte diverse:** vince quella di livello più basso, cioè quella dell'origine al 1°, perché è quella che il personaggio ha per prima. Se una sola ha una scelta fatta, vince quella, per non ignorare una scelta con una voce vuota.
- **Sotto il livello della copia a mano:** vale quella dell'origine; risalendo l'elenco torna identico.

## Manuale

Cercato nei .txt di Player Core 1 e 2 con più formulazioni: **non ho trovato** una frase che parli di un talento posseduto due volte; ci sono le note «Special» dei talenti ripetibili. Il passo più vicino riguarda le abilità addestrate da più fonti (`PF 2e - Player Core 1.txt`, righe 17432-17445): il beneficio ridondante non ha effetto. Coincide con «l'effetto vale una volta».

## Chiavi: prima → dopo

| Elenco | Chiave | Prima | Dopo |
|---|---|---|---|
| `backgroundHeritage.known.ts` | `BE-06` (ordine di scelta) | 152 chiavi (completo) | tolta |
| `backgroundHeritage.known.ts` | `BE-07` (già posseduto) | 40 chiavi | tolta |
| `backgroundHeritage.known.ts` | eccezione Nano dell'Incudine, `…gia-posseduto-volte-3-attese-1…` | 1 | tolta (è la nuova attesa); resta `…volte-2…` |
| `sceltaTalenti.known.ts` | `ST-07` (`KNOWN_SILENT`) | 79 / 413 casi (normale / completo) | 0 |
| `sceltaTalenti.known.ts` | `ST-09` (`KNOWN_BLOCKED`) | 68 / 372 | 0 |
| `sceltaTalenti.known.ts` | `KNOWN_CASES` | 147 / 785 | 0 / 0 |
| `k16Occorrenze.known.ts` | `concessione:breath-control` | 1 | **1, aperta** |
| `k16Occorrenze.known.ts` | `concessione:energized-spark` | 7 | **7, aperta** |

### Perché le due chiavi K16 restano

Sono talenti che **non vengono dati affatto** su una scheda pulita (è quello che il gruppo di K16 misura), non talenti dati due volte:

- **Breath Control:** lo concede `ancestry-features/lizardfolk/aquatic-adaptation.json` («You gain the Breath Control general feat as a bonus feat»). L'app non legge i `GrantItem` delle capacità di stirpe (`originGrants` legge eredità e background; dalle capacità di stirpe `activeRules` prende solo difese, Colpi e Velocità). È una concessione mancante, famiglia N12.
- **Energized Spark:** lo concedono sette epiteti dell'Esemplare, ciascuno «for your choice of» due tratti. Manca la voce, e servirebbe anche la casella della scelta. Il talento è ripetibile e `exemplarSpark.ts` ne applica già l'effetto: aggiungere la voce senza collegarli rischia il doppio effetto. È un lotto suo.

### Il talento che ridà un talento della classe (Herbalist Dedication, Defender's Grit)

Le due righe gratuite **restano** (il revisore di 1C le ha giudicate estetiche). Con questa regola l'effetto vale comunque una volta.

## Limiti noti

- Una scelta passata dalla voce del background a quella dell'eredità si perde se poi si toglie l'eredità: il background ridà il talento senza scelta.
- Se tutte e due le voci hanno una scelta diversa (copia a mano e origine, es. Stirpe Adottiva) vale quella dell'origine, di livello più basso; quella del giocatore resta salvata e la sua riga ha l'avviso.
- Le concessioni **da un talento** (`applyGrantedFeats`) continuano a fermarsi davanti a una copia di qualsiasi livello: non sono nelle chiavi del lotto.
- **Origine più copia già concessa da un talento** (es. una dedica al 2° che dà Medico di Battaglia, poi un background che lo dà): prima restava una voce, ora sono due righe gratuite **senza nota**, con l'effetto una volta sola (fissato da un test). Se invece si sceglie prima il background resta una voce sola. È la stessa famiglia di Herbalist.
- La copia presa al 1° che copre l'origine non ha nota (come in 1C).
- La nota non c'è nella stampa (come quella di 1C).
- **Schede già salvate:** al caricamento chi ha preso a mano, sopra il 1°, il talento della propria origine riceve anche la voce dell'origine, che **può avere una scelta da fare** (Fabbricazione Specializzata, Stirpe Adottiva); chi aveva le due voci delle origini ne tiene una.
- **Due casi in cui la voce a mano non ha la nota:** la copia presa al 1° che copre l'origine, e il talento scelto dentro la scelta di un altro talento (voce `bonus` con `grantedBy`).

## Test visti rossi prima del fix

`src/utils/originDuplicateFeats.test.ts`, prima versione (16 test, 10 rossi): «al 1° livello la copre», «Veloce (Fleet)», «Robustezza», i due di ordine e scelta, «Nano dell'Incudine», i due delle note con il nome dell'origine, e i due «talento del background». Questi ultimi erano rossi per un'attesa sbagliata mia (Fortuna Protetta dà il talento da una regola, non come talento del background): li ho riscritti su Guardia **dopo**, quindi in questa forma non sono stati visti rossi. La prova di ST-09 prima del fix è il vecchio test di `backgroundRepeatableFeats`, che con la copia al 2° voleva (e otteneva) una voce sola, più i 372 casi di C21 passati a 0. Verdi anche prima, perché guardie: «sopra il 1° non blocca» dato dal retaggio, «togliendo l'origine», «il background ridà la copia», «senza l'origine non c'è nota».
Aggiunti **dopo** il codice, quindi non visti rossi: i casi con la copia al 1° per regola e abilità del background, quello dell'abilità con lo slug, le regole lette a schermo, Stirpe Adottiva, la nota unica con classe e retaggio, la sola nota di classe, i tre casi del coordinatore, export e stampa, il talento dato da un talento e i 14 di stabilità con i moduli di classe (Warrior of Legend, Guerriero, Custode, Esemplare, Comandante, Druido, Taumaturgo, con le origini che danno Duro a Morire, nei due ordini: l'elenco non cresce; cambia solo `choiceMap`, copia delle `choices` scritta al ricalcolo successivo).

## Comandi eseguiti

Vitest con 2 processi, un comando pesante alla volta; nessun'altra sessione pesante sul PC.

- `npm run generate:pf2e-data`: ok.
- `originDuplicateFeats.test.ts`: 10 rossi su 16 prima del fix; 29 su 29 alla fine.
- Test della zona (concessioni, retaggi, background, piano, talenti effettivi, Fabbricazione, fatti della scheda, `situationalNoChange`): primo giro 133 file, 5641 verdi, 12 saltati; **sul codice finale 153 file, 5765 verdi, 12 saltati**.
- `AUDIT_FULL=1`, `sceltaTalenti.audit`: prima dell'aggiornamento dell'elenco, spariti tutti i 785 casi di C21 e nessuna chiave nuova.
- `AUDIT_FULL=1`, `backgroundHeritage`: primo giro, solo chiavi «non più trovati» (BE-06, BE-07, eccezione del Nano); dopo aver aggiornato l'elenco **7 su 7**. Un primo avvio fermato a metà per cambiare `getActiveRules` (processi rimasti chiusi).
- `npm run audit:effects` (sul primo commit): 684 verdi, 5 saltati, **1 rosso** (`obsidianEsporta`: aspettava la zona di ST-09); corretto, e di nuovo verde dentro `--audit`.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "docs/MAPPA-APP.md,docs/report/fix-1j-concessioni.md,src/audit/**,src/components/desktop/levelSections.ts,src/data/pf2e-loader.ts,src/i18n/en.ts,src/i18n/it.ts,src/utils/**" --audit` (codice finale, `41bd294e4`): **ESITO VERDE** in 696 s: `tsc -b` 0 errori, eslint 0 problemi su 21 file, schede di prova, 888 test di audit in 64 file (`audit:effects` + i 3 `*.audit.test.ts` di `src/utils`).
- Dopo `check:delegato` è cambiato solo `originDuplicateFeats.test.ts` (i 14 casi di stabilità; il file è a 43 su 43; dopo l'aggiunta `tsc -b` 0 errori ed eslint pulito sul file). Su `ea2949e76`, `AUDIT_FULL=1`: `sceltaTalenti.audit` **8 su 8**, `backgroundHeritage` **7 su 7**.
- K16: le chiavi `concessione:breath-control` ed `energized-spark` sono confermate dal giro a cricchetto di `audit:effects` (verde con le due righe in elenco, cioè i talenti mancano ancora).

## test:guardie: esito

test:guardie: verde sul codice finale, 211 s (63 + 12 + 1 file; 3709 + 159 + 2 test, 11 saltati). Verde anche sul primo commit (222 s).

## Fotografie riscritte

Nessuna.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese:
- Umano Ambizioso di 5° con Veloce preso nel posto di talento generale del 3°: due voci di Veloce, Velocità 30 piedi (9 m), una sola nota sotto la riga del 3° con il nome dell'eredità, leggibile anche sul telefono.
- Background che dà un talento (es. Guardia) con lo stesso talento preso al 2°: al 1° livello il talento c'è; la riga del 2° ha la nota con il nome del background.
- Androide Artigiano scegliendo prima il background e poi l'eredità: una sola Fabbricazione Specializzata, con la scelta fatta prima.
- Scheda dei talenti con le due voci: «Rimuovi» sulla copia a mano toglie solo quella.
- Scheda salvata di un Androide Artigiano (o Umanoide con Stirpe Adottiva dall'eredità) con lo stesso talento preso a mano sopra il 1°: la nuova voce dell'origine chiede la sua scelta; controllare che la casella si capisca e che l'avviso stia solo sulla riga a mano.

## Non verificato

Browser, build, suite completa (la lancia il coordinatore), `test:isolated` (del suo contenuto è girato solo `gameDataModuleScan`, dentro le guardie), `test:shuffle`, CI. La stampa è provata solo sui dati (`getFeatsByLevel`). I test aggiunti dopo il codice non sono stati visti rossi.

## Modifiche sotto `src/audit`

- `backgroundHeritageChecks.ts`: attesa «già posseduto» rovesciata e controllo nuovo con la copia al 1°.
- `backgroundHeritage.known.ts`: tolte BE-06, BE-07, i loro due costruttori di chiavi e la chiave `…volte-3-attese-1…` del Nano.
- `sceltaTalenti.known.ts`: tolte ST-07 e ST-09, `KNOWN_SILENT` e `KNOWN_BLOCKED` vuoti, `KNOWN_CASES` a 0.
- `obsidianEsporta.audit.test.ts`: le note delle scelte dei talenti hanno ora una sola zona.
- `scripts/obsidian/` non cambia (le due righe di `fonti.mjs` su ST-07 e ST-09 restano inerti).

## Checklist

1. Test rosso prima del fix: **sì**, con le eccezioni dichiarate.
2. Stringhe in entrambe le lingue: **sì**, l'unico testo nuovo, provato sulla riga nelle due lingue.
3. Nomi inglesi nell'interfaccia italiana: **sì**, la nota usa il nome italiano di retaggio e background (testato).
4. Slug e `_id`: **sì** (concessioni del retaggio, del background e dell'abilità con entrambi).
5. Livello: **sì**, sotto e sopra la copia a mano e ritorno.
6. Righe inerti nel pannello situazionale: **sì**, il confronto sulle 413 coppie non trova righe in più.
7. Dati calcolati nell'inventario: **n.a.**
8. Desktop e mobile: **non verificato a schermo**; stesse righe del piano.
9. Doppia applicazione: **sì**, è il centro del fix (confronto sulle 413 coppie).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **parziale**, non trovata una frase sul talento doppio (sezione «Manuale»).
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **sì**, le coppie sono generate dai dati e coperte dai due audit completi.
14. Test di tutta l'area: **sì** (153 file).
15. Tutte le strade dello stesso dato: **sì**, tabella dei lettori.
16. Collisioni e doppioni: **sì**, una nota per riga; casi senza nota dichiarati nei limiti.

## Decisioni richieste

Nessuna.

## Advisor

Consultato tre volte. All'inizio: una sola regola per tutte le fonti, provare il raddoppio dei numeri prima di tutto, avvisare del rovesciamento di due attese. A lavoro committato: confronto doppia/singola su tutte le coppie, audit di `src/utils`, file fuori elenco da dichiarare, manuale. Prima della consegna: provare i moduli di classe che concedono dentro il ricalcolo (nessuna crescita), rilanciare gli audit completi sul codice finale, correggere «Test visti rossi» e i limiti, controllare i chiamanti di `buildLevelSections` (computer e telefono ricevono le righe da `DesktopCharacterLayout`, e `useLevelChangeNotice` usa gli stessi nomi tradotti).

## Candidato hook / Candidato strumento

- Candidato hook (lezione già scritta in LEZIONI-AGENTI, errore ripetuto): `vitest --config vitest.audit.config.ts` con il solo `maxForks=2` (RangeError minThreads/maxThreads) → aggiungere `--poolOptions.forks.minForks=1`.
- Candidato strumento: un audit permanente che confronti la scheda con il doppione e quella con la sola origine (la sonda cancellata): oggi nessun controllo vede un effetto sommato due volte da una voce doppia.
