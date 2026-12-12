# Lotto 1D: scelte dei talenti (N20; N21 rimandata)

## Esito

- **N20 corretta** (ST-01…ST-06 dell'audit delle scelte dei talenti): finché la casella di un talento è vuota, le regole che la aspettano non agiscono e non compaiono (niente righe «solo se: <opzione>», niente sensi o Velocità «situazionali», niente righe «scelta ancora da fare», niente Colpo senza tipo finché la casella ha qualcosa da offrire). A scelta fatta compare ciò che è stato scelto. **Un'eccezione voluta, da decidere (decisione 2):** il folletto con Sprite's Spark la cui casella non offre niente, cioè con un'eredità versatile **o non ancora scelta**, tiene il Colpo «senza tipo» come prima.
- **N21 rimandata** a un lotto successivo (decisione richiesta, sotto). `ST-08` e `KNOWN_QI_CASES` (4) restano com'erano.
- Difetti `ST-07` e `ST-09` (N19) non toccati.
- Base: `origin/lavoro/migliorie-6`. Il lotto 1C non era ancora unito quando questo ramo è stato consegnato.

## Chiavi: prima → dopo

| Difetto | Chiavi | Casi prima → dopo |
|---|---|---|
| ST-01 (righe «solo se: <opzione>») | 17 | 34 → 0 |
| ST-02 (sensi e Velocità «situazionali») | 20 | 20 → 0 |
| ST-03 (Hold Mark dopo la scelta) | 1 | 1 → 0 |
| ST-04 (righe prima del bersaglio) | 10 | 10 → 0 |
| ST-05 (Colpo «senza tipo») | 2 | 2 → 0 |
| ST-06 (riga «scelta ancora da fare») | 3 | 3 → 0 |
| **Totale** | **53 chiavi sparite, 0 nuove, 0 con casi diversi** | `KNOWN_CASES.normale` 217 → 147, `KNOWN_CASES.completa` 855 → 785 |
| ST-08 (N21) | 4 | `KNOWN_QI_CASES` 4 → 4 |

Le sei voci ST-01…ST-06 sono tolte per intero (l'esportazione Obsidian rifiuta un difetto senza righe).

`testoIt.known.ts`: 20 righe tolte a mano (T01 di Rapidità Animale, T05 «solo se» di Mutazione della Stirpe e le altre «solo se» / «scelta ancora da fare» di Sensi Animali, Sensi Animali Superiori, Sensi Naturali, Sangue di Drago Acquatico e Vetta, Resistenza Draconica e del Benefattore), tutte indicate dall'audit. `testoItEn.known.ts`: 1 riga (segnaposto di Animal Swiftness). I totali nei commenti non sono toccati. Restano le due righe «Resistenza … solo se: non: Bludgeoning, non: Piercing e non: Slashing» (Resistenza Draconica e del Benefattore): leggono il tipo di danno della stirpe (`{actor|…dragonblood.damageType}`), non una casella del talento.

## File e comportamento

Come funziona: due attese distinte.

1. **Opzioni con nome** (`rollOption` dei `ChoiceSet` a elenco fisso dei talenti attivi): finché la casella è vuota, e niente altro decide l'opzione, l'atomo `<opzione>:<valore>` è falso, e anche una regola che lo **nega** non vale.
2. **Regole che leggono la casella del proprio talento** (`{item|flags…rulesSelections.<flag>}`): se nessuna delle caselle lette è riempita, la regola non agisce e non compare.

| File | Cambio |
|---|---|
| `src/utils/activeRules.ts` | `SheetFacts.featChoiceOptions`; l'attesa in `atomOutcome` e nelle negazioni di `evaluateSheetPredicate`. Le scelte chiuse (`enhancement:`, `tsukumogami-poppet:`, `potent-nectar:`) restano false come prima, negazioni comprese |
| `src/utils/ruleValues.ts` | `featRuleAwaitsPick` (i riferimenti in etichette e testi non contano; con due caselle ne basta una: Mated Birds con una sola punta) |
| `src/utils/situationalEffects.ts` | il pannello salta le regole in attesa; a scelta fatta le condizioni già soddisfatte escono dalla riga (`withoutPickedChoices`, ST-03) |
| `src/utils/grantedUnarmedStrikes.ts` | nessun Colpo finché il tipo di danno della casella non è noto (scelto o deciso dall'eredità); `boxOffersNothing`: se la stirpe è quella del talento e la casella non offre nessuna opzione (folletto con eredità versatile o senza eredità), il Colpo resta come prima |
| `src/utils/featPlanChoices.ts` | le caselle si chiedono con i fatti **senza** attesa: il loro predicato dice spesso «non già scelto» e con l'attesa la casella spariva |

**Errore mio trovato prima della consegna** (commit `4420204e7`): la prima versione nascondeva la casella della santificazione di Sister of the Golden Erinys Dedication, cioè rendeva la scelta impossibile. I 112 file di test collegati erano verdi: l'ha preso il solo controllo «C20, copertura» del giro completo. Corretto, con test rosso prima.

Controllo fatto dopo (sonda temporanea, non nel repo): per tutti i talenti con una scelta, 626 schede di prova (umana e della stirpe del talento), con e senza attesa:
- caselle a scheda vuota: **0 differenze**;
- schede dove nessuna casella offre opzioni, attesa 1 accesa e spenta: 0 differenze;
- scheda intera dopo aver riempito le caselle, tutte e due le attese accese e spente: differenze solo su Hold Mark (ST-03), Werecreature Dedication (la condizione `werecreature:<tipo>` già scelta esce dalle righe), Mortal Possibility e Signature Weapon senza niente da scegliere (righe ST-04 sparite) e Sprite's Spark su un umano (talento che un umano non può prendere).

### Frasi delle descrizioni (regola per ogni correzione)

| Talento | Frase |
|---|---|
| Animal Senses | «You gain one of the following senses available to your inherent animal: darkvision, low-light vision, or scent (imprecise) 30 feet.» |
| Natural Senses | «Choose one of the following senses appropriate to your kind of animal» |
| Arcane Locomotion | «You gain either a climb Speed of 20 feet or a swim Speed of 20 feet, your choice.» |
| Elemental Wrath | «When you gain this feat, select acid, cold, electricity, or fire.» |
| Hold Mark | «When you select this feat, choose one of the options from the below table.» |
| Signature Weapon | «Pick a weapon and give it a name; this weapon gains the unique trait.» |
| Mortal Possibility | «Choose a skill you have master proficiency in.» |
| Mated Birds in Paired Flight | «This feat can be imbued in either a single ikon with multiple copies […] or two separate ikons» |
| Eternity-Incinerating Blaze, Infinite Blades Celestial Arrow | «Usage imbued into a (ranged) weapon ikon» |
| Foxfire | «Choose either electricity or fire when you gain this feat.» |
| Sprite's Spark | «The damage type and name of the unarmed attack depend on your heritage, described below» |
| Morphic Strike (Born of Item) | «Damage 1d8 bludgeoning or slashing (chosen when you gain this feat)» |
| Draconic Resistance | «instead of gaining resistance to that type you can choose acid, cold, fire, electricity, or sonic.» |
| Bloodline Mutation | «Choose one of the following.» |

### Altri lettori controllati

`getFeatPlanChoices` (caselle: confronto sopra, 0 differenze), `getRuleGrantedStrikes`, pannello situazionale, spunte sui tiri (`listOptionalRollModifiers`), sensi e Velocità situazionali della barra in alto, caselle delle opzioni (`featChoiceOptions.ts` ha un valutatore suo, non toccato), scelte chiuse dell'Automa, `disabledIf` (nessun dato nomina un'opzione in attesa), regole negate delle capacità di classe (`not sanctification:none` di Campione e Vindicator: con la santificazione decisa dalla divinità si valutano come prima).

### Modifiche sotto `src/audit`

| File | Cambio |
|---|---|
| `sceltaTalenti.known.ts` | tolte ST-01…ST-06 (e i due aiutanti `ones`, `rows`); `KNOWN_CASES` 147 / 785; `mortal-possibility` e `sprite's-spark` tolti da `KNOWN_PROVEN` con il motivo nel commento (`KNOWN_WAITING` 257 invariato). Sulla scheda di prova la loro casella non offre niente: risultavano «provati» solo grazie a ST-04 e ST-05 |
| `sceltaTalenti.audit.test.ts` | cercava la voce `ST-06` con `!`: ora pretende che **nessun** talento mostri una riga «scelta ancora da fare» (`expect(pending).toEqual([])`) |
| `obsidianEsporta.audit.test.ts` | **fuori dagli elenchi del lotto**: le zone attese delle note «Scelte talenti» sono solo «Talenti e archetipi» e «Background, eredità, stirpi» (le altre due venivano da ST-04, ST-05, ST-06) |
| `testoIt.known.ts`, `testoItEn.known.ts` | righe sparite, sopra |

### Test riscritti e fixture

| File | Perché |
|---|---|
| `sf2ColpiStirpe.test.ts` | **il vecchio test voleva apposta il Colpo «untyped»** di Morphic Strike (Born of Item) senza scelta: è il caso ST-05. Verificato prima che la casella c'è (test nuovo). Anche il test dei nomi ora sceglie il tipo |
| `h1ColpiNaturali.test.ts` | Foxfire ora ha il tipo scelto |
| `rollAtomChoiceNames.test.tsx` | l'esempio `hold-mark:burning-sun` è il valore scelto, che non compare più: sostituito con `virtuosic-performer` |
| `situationalToggleCoverage.audit.test.ts` | per i talenti con un ikon il personaggio di prova ne sceglie uno |
| `__fixtures__/qaFixturesF.ts` e `scripts/qa/fixtures/Q10k-kitsune-foxfire-L5.json` | Foxfire con `choices: ['fire']`; rigenerata con `QA_FIXTURES_WRITE=1` (cambia solo questo file) |

`situationalNoChange.baseline.json` e `k16Occorrenze.baseline.json`: vedi «Comandi eseguiti».

## Test visti rossi prima del fix

`src/utils/featChoicePending.test.ts` (nuovo):

- primo giro, prima della correzione di N20: **15 rossi, 4 verdi** (i 4 verdi sono le guardie contro il nascondere troppo);
- Mated Birds con una sola punta: rosso (`expected '' to contain 'rejoin-in-flight'`) prima di «ne basta una»;
- casella di Sister of the Golden Erinys, santificazione decisa altrove, Colpo del folletto con eredità versatile: rossi prima della correzione delle caselle.

I test aggiunti dopo i pareri (copie ripetibili, voci per slug degli otto talenti e di Foxfire, Mortal Possibility con la scelta fatta dalla casella, folletto senza eredità) sono nati verdi: fissano il comportamento che c'è. Quello di Morphic Strike (la casella c'è) è nato verde anche lui. Il file ha 29 test.

Audit rosso prima di aggiornare l'elenco: 53 chiavi «sparite», 0 nuove, `expected 147 to be 217`.

## Comandi eseguiti (con risultato)

Tutti sul PC, uno alla volta, a PC libero.

| Comando | Risultato |
|---|---|
| 112 file di test collegati ai talenti e alle funzioni toccate (compreso `situationalNoChange`) | dopo la correzione delle caselle: 111 file verdi, 4.272 test; l'unico rosso era un test mio sbagliato (Mortal Possibility), poi corretto; `featChoicePending.test.ts` da solo, per ultimo: 29/29. Il codice dell'app non è cambiato dopo |
| `qaFixtures.test.ts` con `QA_FIXTURES_WRITE=1` | 1.773 passati, 11 saltati; riscritta solo `Q10k` |
| `sceltaTalenti` + `sceltaTalentiSelettore`, `AUDIT_FULL=1` | verde, 14/14 |
| gli stessi in modo normale + `obsidianEsporta` | verde, 70 passati, 1 saltato |
| `testoIt` completo (`AUDIT_FULL=1`), una volta, dopo aver tolto le righe | verde, 12 passati, 1 saltato, 581 s |
| test:guardie: esito | **verde**, 232 s (63 file e 3.696 test, 12 file e 159 test di audit, corsa isolata) |
| `npm run audit:effects` | **verde**, 60 file, 684 passati, 5 saltati, 874 s. `k16Occorrenze.baseline.json` e `situationalNoChange.baseline.json` **non riscritti** |
| `check:delegato` (senza `--audit`) e `npm run lint` | `check:delegato` verde (19 file in area, `tsc -b` 0 errori, eslint 0 problemi su 16 file, fixture QA, 22 file di test); `npm run lint` 0 errori, 62 avvisi (il tetto) |

Suite completa, `test:isolated`, build e `tsc -b` completo: non lanciati (CI del coordinatore).

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso | sì, sopra |
| 2 | Stringhe in due lingue | nessuna stringa nuova |
| 3 | Niente inglese nell'interfaccia italiana | nessun testo nuovo; `testoIt` completo qui sopra |
| 4 | Slug e `_id` | provati tutti e due (Animal Senses, gli otto talenti senza scelta, Foxfire) |
| 5 | Livello sotto e sopra | talento sopra il livello: niente; salendo torna. Nessuna scelta cancellata |
| 6 | Niente righe inerti nel pannello | tolte (ST-01, ST-04, ST-06) |
| 7 | Dati calcolati non salvati | `featChoiceOptions` vive solo nei fatti della scheda |
| 8 | Desktop e telefono | stessa logica per tutti e due; **non verificato nel browser** |
| 9 | Nessuna doppia applicazione | nessun bonus nuovo |
| 10 | Report = codice | sì |
| 11 | Regola con la frase della descrizione | tabella sopra; manuale letto per Sprite's Spark |
| 12 | Parere (advisor) | sì, sotto |
| 13 | Estensione ad altri oggetti | il meccanismo è generico: confronto su 626 schede (sopra), 0 differenze indesiderate |
| 14 | Test dell'area | 112 file collegati, test riscritti dichiarati |
| 15 | Tutti i lettori dello stesso dato | «Altri lettori controllati» |
| 16 | Collisioni e doppioni | opzione decisa altrove (divinità) non in attesa; copie ripetibili provate |

## Da ricontrollare nel browser

1. Piano: un talento senza scelta (Animal Senses, Hold Mark, Mortal Possibility) non aggiunge righe al pannello situazionale né sensi o Velocità «Situazionali» in alto (computer e telefono); scelta l'opzione, compare quella sola.
2. Kitsune con Foxfire senza tipo: niente Colpo finché non si sceglie; Born of Item con Morphic Strike: lo stesso. La casella deve farsi notare nel piano.
3. Sister of the Golden Erinys Dedication: la casella della santificazione c'è.
4. Mutaforma con il tipo scelto: sotto «Forma animale» e «Forma ibrida» le righe di Velocità non portano più la condizione col tipo. **I flussi del Mutaforma e `lingua-layout` possono muoversi** (non ho toccato `flussi-noti.json` né `lingua-layout-noti.json`).
5. Hold Mark scelto: la spunta sul tiro salvezza nomina solo la tradizione della scelta.

## Non verificato

- Niente nel browser.
- `testoItEn` **completo** non lanciato: è verde il suo giro normale (campione), dentro `audit:effects`.
- Le sonde sulle 626 schede riempiono le caselle con la prima opzione: non ogni combinazione di scelte.
- CI di GitHub non lanciata (parte a mano, la lancia il coordinatore).

## Resta aperto (non di questo lotto)

- **Mortal Possibility**: la riga che compare a scelta fatta ha come bersaglio il modello `{item|…mortalPossibility}-check` (il pannello risolve i bersagli solo per i background): confermarla non porta il +3 su nessuna prova. C'era già prima; il grado leggendario invece si applica. Seguito consigliato.
- **Mortal Herald Dedication**: le opzioni della casella chiedono `deity:primary:sanctification:can:…`, che l'app non risolve (comportamento identico a prima).

## Decisioni richieste

1. **N21 (incantesimi qi)**, da fare in un lotto successivo. Le descrizioni di Qi Spells e dei tre talenti successivi dicono «Inner Upheaval, Qi Rush, **or another 1st-rank monk qi spell you have access to**» (e così ai gradi superiori). Nei dati gli incantesimi di focalizzazione qi da monaco sono 2 di grado 1, 3 di grado 3 (il terzo è Ki Cutting Sight, raro, pre-Remaster, *Wake the Dead* #2, mai offerto dall'app), 2 di grado 8, 2 di grado 9. Va deciso: (a) il selettore non offre più il talento quando le opzioni offerte dall'app sono finite (è ciò che l'audit si aspetta); (b) in più, aggiungere Ki Cutting Sight fra le opzioni di Advanced Qi Spells.
2. **Sprite's Spark quando la casella non offre niente** (folletto con eredità versatile, o che non ha ancora scelto l'eredità): il Colpo resta «senza tipo», come prima. L'audit non lo vede perché prova su un umano. Due domande separate:
   - **eredità non scelta**: il rimedio pronto è far valere `boxOffersNothing` solo con `heritageId` presente (niente Colpo finché non c'è l'eredità). Non l'ho cambiato a controlli chiusi: avrebbe reso vecchi `testoIt` completo, `audit:effects` e le guardie;
   - **eredità versatile**: i libri nominano solo le eredità da folletto («most sprite heritages not presented in this book also use luminous spark», cioè fuoco) e per quelle versatili non dicono niente. Fuoco predefinito, o una casella con tutti i tipi?

## Advisor

- Prima di scrivere codice: due attese (opzioni con nome, riferimenti al proprio talento) e attesa solo per ciò a cui la casella può rispondere; N21 rimandata.
- Sul lavoro salvato, prima del giro completo di `testoIt`: quattro verifiche (Mortal Possibility con una scelta vera, assert del Colpo del folletto, talento ripetibile con una copia vuota, voci per slug). Fatte tutte: due hanno prodotto le note «Resta aperto» e «Decisioni richieste», nessuna un cambio di codice.
- Finale, sul lavoro salvato: si consegna senza cambi all'app; da dichiarare il folletto senza eredità (verificato con un test) e `testoItEn` completo non lanciato. Fatto.

## Lezioni e candidati strumento

- Lezione nuova: docs/lezioni/test-tipi-lint.md — «Filtro che ferma le regole mentre una scelta è vuota: può far sparire la casella; confronta le caselle di tutti i talenti con e senza filtro».
- Candidato hook: `vitest … --poolOptions.forks.maxForks=2` senza `minForks` (errore «minThreads and maxThreads must not conflict», lezione già nella lista breve) → aggiungere `--poolOptions.forks.minForks=1`.
- Candidato strumento: confronto «prima/dopo» di caselle, pannello, Colpi, sensi e Velocità per tutti i talenti con una scelta (qui una sonda temporanea con una variabile d'ambiente): servirebbe a ogni lotto che tocca la valutazione dei predicati.
