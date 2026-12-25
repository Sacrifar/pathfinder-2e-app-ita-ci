# bug-banco-1: rimozione dei talenti concessi e caselle «Scelta N»

## Regole e casi limite

Testi usati (description e `system.rules` del JSON, in sintesi):

- **Aldori Duelist Dedication** e **Chelaxian Scion Dedication**: concedono il talento Additional Lore (il primo per la Conoscenza del Duello, il secondo per una Conoscenza a scelta tra quelle elencate). Il talento concesso appartiene alla Dedizione che lo dà.
- **Advanced General Training**: dà un talento generale di 7° o inferiore; si può prendere più volte, ogni volta un talento diverso. Ogni presa ha il suo talento concesso.
- **Additional Lore**: si può prendere più volte, ogni volta una Conoscenza diversa. Le copie sono indipendenti.
- **Alchemist Dedication** e simili: concedono un talento che non si prende due volte (Alchemical Crafting); se il personaggio lo ha già, la concessione non aggiunge nulla, quindi togliendo la Dedizione quello preso a mano resta.

Regola applicata: togliere un talento porta via solo le voci che quella copia aveva concesso (e, a catena, quelle concesse da queste).

### Casi

| # | Caso | Atteso |
|---|---|---|
| D1 | Tre talenti che concedono Additional Lore; tolgo la Dedizione del Duellante | restano le copie di Rampollo Chelaxiano e di Addestramento Generale Avanzato, con le loro scelte |
| D2 | D1 dopo una riapertura (id in slug) | uguale |
| D3 | D1 con i talenti presi in ordine inverso | uguale |
| D4 | Tolgo invece la Dedizione del Rampollo | se ne va solo la sua copia |
| D5 | Additional Lore preso a mano (come `_id` e come slug) accanto alla Dedizione | resta |
| D6 | D1 con il livello abbassato a 5 e poi rialzato | uguale |
| D7 | Dedizione in uno slot di Scelta personalizzata, tolgo lo slot | se ne va solo ciò che concedeva |
| D8 | Talento non ripetibile preso a mano che la Dedizione concederebbe | resta |
| E1 | Due copie di Addestramento Generale Avanzato (13° e 17°), tolgo quella del 13° | resta il concesso del 17° |
| E2 | Come E1, tolgo quella del 17° | resta il concesso del 13° |
| E3 | Le due copie concedono lo stesso talento con scelte diverse | resta quello della copia che rimane, con la sua scelta |
| E4 | E1 dopo una riapertura | uguale |
| E5 | E1 con le copie prese in ordine inverso | uguale |
| E6 | E1 con il livello abbassato e rialzato | uguale |
| E7 | Due copie allo stesso livello (slot diversi o in più) con talenti diversi | ognuna porta via il suo |
| E8 | E7 senza nessun modo di distinguerle, stesso talento | se ne va una copia sola del concesso |
| D9 | D1 con Doppia Classe (e archetipo libero) | uguale |
| D10 | Sage Jotunborn (Conoscenza Aggiuntiva dal retaggio) + Dedizione del Cavaliere dell'Aquila, tolgo la Dedizione | la Conoscenza del retaggio resta |
| D11 | Ogni Dedizione con concessioni fisse, presa e tolta | non resta nulla di ciò che aveva concesso |
| E9 | «Svuota slot» sugli slot di stirpe | se ne vanno tutte e due le copie e i loro concessi |
| E10 | Scelte fatte dal piano al 13° e al 17° (lo scenario del revisore), tolgo l'uno o l'altro | resta il concesso dell'altra presa |
| E11 | E10 con Doppia Classe | uguale |
| S1 | Riempio «Scelta 3» con «Scelta 1» e «Scelta 2» vuote | il valore resta in «Scelta 3» |
| S2 | Cambio una casella in mezzo a caselle vuote | le altre non si spostano |
| S3 | Scheda salvata prima del fix (elenco compatto) | si legge come prima |
| S4 | Elenco con caselle vuote: ricalcolo e salvataggio JSON | le abilità scelte risultano addestrate |
| S5 | Una scelta diventa gratuita (scelta di classe) | la sua casella resta vuota, le altre non si spostano |
| S6 | Valore salvato oltre l'ultima casella (meno caselle di prima) | compare nella prima casella libera, non si perde |
| S7 | Doppia Classe accesa e poi spenta (cambia il numero di caselle) | ogni valore resta nella sua; quello oltre l'ultima passa nella prima libera |

## Esito

Fatto: tre difetti corretti sul ramo `claude/fix-bug-banco-1` (base `lavoro/migliorie-6`).

Casi: 29 righe nella tabella, di cui 20 rosse prima della correzione. Test nuovi: 46 (36 rimozioni, 10 caselle). Con il correttivo B1 (in fondo): 39 casi, 29 rossi, 56 test.

**Il difetto 3 non si vede a schermo.** Le «Scelta N» dell'addestramento iniziale esistono nei dati (`getFeaturePlanChoices`, usato dal banco di certificazione) ma `levelSections.ts` le raccoglie in un'unica riga che apre la finestra «Addestramento abilità», su desktop e su mobile. Il fix vale per le caselle; la finestra non è cambiata. Il banco («si sceglie nella prima vuota a schermo») dà per visibili caselle che non lo sono.

## File e comportamento

- `src/utils/grantOwnership.ts` (nuovo): la regola comune «quali talenti concessi appartengono a QUESTA copia». Il concedente si riconosce da `grantedBy` (slug o `_id`); tra più copie dello stesso talento, nell'ordine: chiave del piano (`choiceParentId`/`planChoiceId`), livello, tipo di slot, talento scelto. Se restano indistinguibili, se ne vanno solo le concessioni in più rispetto alle copie rimaste.
- `utils/archetypeDedication.ts` (`removeDedicationAndArchetypeFeats`): toglie ciò che le voci dell'archetipo hanno concesso davvero (`grantedBy`); per nome del `GrantItem` solo le voci di schede vecchie senza proprietario (vedi «Correttivo B1»).
- `utils/backgroundItemFeats.ts` (`withoutRemovedFeat`) e `utils/customSlotRemoval.ts` (`removeExtraFeatSlot`): usano la stessa regola. `withoutRemovedFeat` ora segue anche la catena (ciò che un concesso aveva concesso); la firma non cambia (la usa il banco di certificazione).
- `utils/skillTrainingSlots.ts`: `manualSkillTraining` conserva la posizione delle caselle; le vuote sono `''` (mai array bucato), senza vuoti in coda. `getSkillTrainingPicks` resta compatto per tutti gli altri lettori.
- `utils/featurePlanChoices.ts` (caselle del piano): legge e scrive per posizione. La finestra «Addestramento abilità» continua a salvare l'elenco compatto.
- `utils/featSelection.ts`: solo lo spostamento di `featAliases` nel modulo nuovo.
- `utils/backgroundOwnEntry.ts` (nuovo, correttivo B1): «è la copia del background?», spostata da `backgroundItemFeats` per evitare un ciclo di import.
- `docs/MAPPA-APP.md`: due voci in 2.9 (regola di rimozione; `manualSkillTraining` può contenere `''`).

Schede salvate prima: l'elenco compatto si legge come prima, nessuna migrazione.

Schede già danneggiate dal difetto: **non riparate**. Alla riapertura `addMissingRepeatableGrants` può rimettere la copia mancante solo se sulla scheda c'è già un'altra copia dello stesso talento ripetibile, e senza la scelta fatta (letto nel codice, non provato).

Altri lettori controllati: `manualSkillTraining` (`recalcAbilitiesSkills.ts`, `SkillTrainingModal.tsx`, `levelSections.ts` tramite `getSkillPicksOverLimit`); concessioni (`clearFeatSlotType`/`clearFeatSlotConfirm` non cambiati, `applyGrantedFeats` non cambiato).

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| `npm run generate:pf2e-data` | ok |
| `vitest run` sui due file nuovi, prima della correzione | 22 rossi (rimozioni), 5 rossi (caselle) |
| `vitest run` sui file di test che toccano rimozioni e addestramento, più `importCycles`, `rawFeatsReads.audit`, `qaFixtures`, `strikeDamageCaratterizzazione` (44 file) | 1 rosso, l'attesa vecchia descritta sotto; 4708 verdi, 32 saltati |
| `planChoices.test.ts` dopo l'aggiornamento | 42 verdi |
| file nuovi + `qaFixtures`, `deriveFixture`, `strikeDamageCaratterizzazione`, `importCycles` | 3534 verdi, 32 saltati |
| file nuovi, `planChoices`, `importCycles`, `levelSections`, due `skillTraining*.dom` (stato finale) | 141 verdi |
| audit degli archetipi (`archetype*.audit.test.ts`) | **non eseguiti** (regola del lotto): letti; D11 copre la rimozione di ogni Dedizione con concessioni fisse |
| `npx tsc -b` | ok |
| `npm run lint` | 0 errori, 60 avvisi preesistenti |
| `test:guardie` | **non eseguito** (regola del lotto: lo fa la CI) |
| `check:delegato` | **non eseguito** (idem) |

**Test esistente cambiato:** `planChoices.test.ts`, «leaves all three Kineticist free slots selectable…»: pretendeva che «Society» messa in «Scelta 3» fosse salvata come primo valore (`['Society']`), cioè la compattazione che il lotto chiede di togliere. Ora attende `['', '', 'Society']`.

## Checklist

| # | Voce | |
|---|---|---|
| 1 | Test rosso prima del fix | sì per i tre difetti; D9-D11, E9-E11, S7 e le 3 prove sulle fixture sono nati dopo |
| 2 | Stringhe EN e IT | n.a.: nessun testo nuovo |
| 3 | Nomi inglesi nell'interfaccia italiana | n.a. |
| 4 | Slug e `_id` | sì: D2, D5, D8, E4 (scheda riaperta) |
| 5 | Livello | sì: D6, E6 |
| 6 | Righe inerti nel situazionale | n.a. |
| 7 | Dati calcolati non salvati | sì: si salva solo la scelta del giocatore |
| 8 | Desktop e mobile | la logica è condivisa; schermo da ricontrollare |
| 9 | Doppia applicazione | n.a. |
| 10 | Il report dice quello che fa il codice | sì |
| 11 | Regola dal testo | sì, description dei JSON (sopra) |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | n.a.: regola generale, nessun elenco per talento |
| 14 | Test di tutta l'area | sì, 44 file |
| 15 | Tutte le strade dello stesso dato | sì: elenco, piano, slot in più; la finestra di addestramento non ha caselle |
| 16 | Collisioni e doppioni | E7, E8 (copie allo stesso livello) |

## Test visti rossi prima del fix

- `rimozioneConcessi.test.ts`: D1, D2, D3, D4, D5 (dopo riapertura), D6, D7, D8 (dopo riapertura), E1-E6, E7 (4), E7b, E8 (2).
- `caselleAddestramento.test.ts`: S1, S2, S4, S5 (lo S7 di oggi, Doppia Classe, è nato dopo).
- `rimozioneConcessi.test.ts` › correttivo B1: R1, R1b, R3 (sulla punta `8e90c8ed4`); R4 spegnendo il ripiego; R2b, R2c, R5, R5b, R6 (con la condizione di `7fedc1a88`).
- Verdi anche prima (controllo che non si rompe ciò che andava): premesse, D5 e D8 a scheda appena aperta, S3, S6, S6b.

## Da ricontrollare nel browser

Fixture in `scripts/qa/fixtures/bb1/` (ricette `recipes/bb1-*.json`). A 1440 e 375, IT ed EN.

1. `BB1-ladro-concessi-L20` → elenco talenti → apri la riga «Dedizione del Duellante Aldori» (EN «Aldori Duelist Dedication») → «Rimuovi» («Remove»). Atteso: sparisce solo la Conoscenza Aggiuntiva (Dueling); restano quelle del Discendente Chelaxiano (Devil) e dell'Addestramento Generale Avanzato del 17° (Sailing), e Robustezza. Tra le abilità Devil Lore e Sailing Lore restano leggendarie, Dueling Lore non c'è più.
2. Stessa fixture, ricaricata da capo → riga «Addestramento Generale Avanzato» del **13°** → «Rimuovi». Atteso: sparisce solo «Robustezza»; le tre Conoscenze Aggiuntive restano.
3. Stessa fixture, da capo → riga «Addestramento Generale Avanzato» del **17°** → «Rimuovi». Atteso: sparisce solo la Conoscenza Aggiuntiva (Sailing); «Robustezza» resta.
4. Solo non-regressione (le «Scelta N» non sono a schermo): `BB1-ladro-scelte-L1` → piano, 1° livello, riga «Addestramento abilità» (EN «Skill Training»), contatore 0/9 → nella finestra scegli Società (Society) e Natura (Nature) → «Applica» («Apply»). Atteso: contatore 2/9. Riapri: le due sono selezionate; togli Società → «Applica». Atteso: 1/9, Natura resta addestrata.

## Non verificato

- Niente browser (regola del lotto): le ricette non sono state provate a schermo.
- Suite completa, audit, `test:guardie`, `check:delegato`, build.

## Visto di passaggio

- **Prendere due volte Addestramento Generale Avanzato allo stesso livello scegliendo il talento subito nel selettore** fa perdere il concesso della prima copia (`applyGrantedFeats`, riconosce le proprie concessioni dal livello). Servono due slot allo stesso livello (slot in più o personalizzati). Scegliendo dal piano non succede. Visto nel test; non corretto: è nell'aggiunta, non nella rimozione.
- **Concessione condivisa**: se due talenti concedono lo stesso talento non ripetibile (es. Alchemical Crafting), togliere con «Rimuovi» quello che l'ha dato per primo lo porta via anche se l'altro resta; «Svuota slot» e la sostituzione invece lo passano all'altro (B611). Letto nel codice; preesistente.
- **Finestra «Lingue»** (`CharacterChoiceModal.tsx`, `values.filter(Boolean)`): compatta le caselle come faceva l'addestramento.

## Decisioni

- Copie davvero indistinguibili (stesso livello e slot, stesso talento, scheda senza chiavi del piano): si toglie una sola concessione, la prima in ordine di salvataggio per la prima copia. Meglio tenere un talento in più, che si toglie a mano, che perdere una scelta.
- Voci concesse senza `grantedBy` (schede di inizio 2026): decisione del coordinatore, ripiego stretto nella sola rimozione della Dedizione (vedi «Correttivo B1»).
- Una scelta di addestramento diventata gratuita (l'abilità arriva da altro) lascia la casella vuota; alla modifica successiva il valore ridondante viene scartato, come prima.
- Un valore salvato oltre l'ultima casella (meno caselle di prima) si mostra nella prima libera, così resta visibile e modificabile.

## Advisor

Quattro consultazioni (la quarta nel giro C1: aggiunte le prove dopo la riapertura, precisato il residuo, allineati conteggi e comandi).

1. Prima del codice: modulo a sé per evitare il ciclo di import; regola a più criteri; lettore per posizione, perché `getSkillTrainingPicks` compatta; guardie `importCycles` e `rawFeatsReads`.
2. Prima di consegnare: le «Scelta N» non sono a schermo (ricette rifatte, tolto il collegamento per posizione dalla finestra, che nessuna vista leggeva); audit degli archetipi letti e aggiunto D11; `MAPPA-APP.md`; aggiunti E10, E11, D10, S7 e il controllo sul conteggio delle Dedizioni in D1.
3. Correttivo B1, prima del push: lanciato `rawFeatsReads.audit`; verificata la premessa del ripiego (sotto); aggiunto R4 su ogni Dedizione; corrette le righe stantie di questo report.

## Correttivo B1

Revisione della #794, rilievo B1: nelle schede di inizio 2026 il concesso di una Dedizione può non avere `grantedBy`, e dopo la PR restava orfano togliendo la Dedizione (sul merge-base se ne andava).

**Correzione** (solo `removeDedicationAndArchetypeFeats`): oltre a ciò che è firmato con `grantedBy`, se ne va per nome del `GrantItem` della Dedizione (slug o `_id`) una voce che ha insieme `source: 'bonus'`, nessun `grantedBy` e non è la copia del background **al 1° livello** (il background scrive sempre `level: 1`; la stessa voce salvata più in alto è della Dedizione). Ciò che quella voce aveva concesso la segue.

Il criterio richiesto era `!isGrantedFeatEntry`: per una voce senza `grantedBy` si riduce alla domanda «è la copia del background?». `backgroundItemFeats` non si può importare da `archetypeDedication` (nuovo ciclo, visto rosso in `importCycles`), quindi quella domanda sta ora nel modulo foglia `utils/backgroundOwnEntry.ts`; `backgroundItemFeats` la riesporta.

| # | Caso (Alchemist Dedication, Alchemical Crafting) | Atteso | Prima del correttivo |
|---|---|---|---|
| R1 | Scheda vecchia riaperta (slug) | la voce senza proprietario se ne va | rosso |
| R1b | La stessa importata e non riaperta (`_id`) | se ne va | rosso |
| R2 | Copia del background (Alkenstar Tinker), la concessione salta | resta | verde |
| R2b | Copia del background al 1° e voce vecchia al 2° | resta solo quella del background | rosso |
| R3 | Copia presa a mano accanto alla voce vecchia | resta solo quella presa a mano | rosso |
| R4 | Ogni Dedizione con concessioni fisse, concessi senza `grantedBy` | non resta nulla | rosso (ripiego spento) |
| R5 | Additional Lore (ripetibile) del background e della Dedizione vecchia | resta quella del background; la Conoscenza del Duello non è più addestrata | rosso |
| R6 | La voce vecchia al 2° fa anche da unica copia del background | se ne va e il ricalcolo la rimette al 1° | rosso |
| R2c | R2b dopo una riapertura | resta solo quella del background | rosso |
| R5b | R5 dopo una riapertura | come R5 | rosso |

R2 è la guardia: vista rossa togliendo l'esclusione del background. Con il correttivo la tabella ha **39 casi, 29 rossi prima della correzione**; test nuovi 56 (46 rimozioni, 10 caselle). D5 e D8 restano verdi.

**Premessa del ripiego** («una voce `bonus` senza `grantedBy` non è una scelta del giocatore»), verificata:
- Il selettore parte da `source: 'bonus'` per le categorie `archetype`, `mythic` e `bonus`, quindi la premessa non vale per ogni talento. Vale per quelli che le Dedizioni concedono: sono tutti `skill`, `class` o `general`, e il selettore salva la categoria.
- `migrateCharacter` non trasforma in `bonus` una `source` mancante; una sconosciuta diventa il tipo di slot (`bonus` solo con uno slot `bonus`, scheda modificata a mano).
- Nelle fixture QA le voci `bonus` senza `grantedBy` non del background sono scritte a mano (`automa-L10`, `shadow-L18`: talenti che nessuna Dedizione concede; `stampa-molte-righe-L5`: Conoscenze sintetiche). Nessun codice dell'app le produce.
- Il ripiego toglie un sottoinsieme di ciò che toglieva il merge-base (per nome, senza condizioni), con un'aggiunta: riconosce anche il `_id` nelle schede non riaperte.

**Revisione del correttivo (C1).** La prima stesura lasciava insieme le due voci di R2b e qui diceva che quella in più si toglieva a mano: **era falso**, e non l'avevo verificato. Per la scheda sono tutte e due «copie del background», quindi né «Rimuovi» né «Svuota» le toccano. La condizione sul livello chiude il caso.

**Residuo:** per una Dedizione avuta al 1° livello, una sua voce vecchia sarebbe al 1° come quella del background: con un background che dà lo stesso talento resterebbero due voci non removibili. Secondo il revisore nessuna strada dell'app ha mai scritto il concesso di una Dedizione senza `grantedBy`. Le voci degli archetipi di classe (`classArchetypeDedication`) sono firmate e non entrano nel ripiego.

| Comando | Risultato |
|---|---|
| file che citano le strade di rimozione, `caselleAddestramento`, `planChoices`, `importCycles` (16 file) | 278 verdi |
| `src/startupClosure.test.ts` | 11 verdi |
| file che citano Alchemist Dedication o Alchemical Crafting (12 file) | 361 verdi |
| `npm run check:delegato -- --base lavoro/migliorie-6` | verde (tsc 0 errori, eslint 0, 14 file di test, fixture QA) |
| `src/utils/rawFeatsReads.audit.test.ts` | 11 verdi |
| fine del primo giro (`7fedc1a88`): `rimozioneConcessi`, `importCycles`, `rawFeatsReads.audit`, `tsc -b`, eslint sui file toccati | verdi |
| giro C1: tutti i file dell'area con `importCycles`, `startupClosure`, `rawFeatsReads.audit` (29 file) | 623 verdi |
| giro C1: `rimozioneConcessi` dopo le prove con riapertura | 46 verdi |
| giro C1: `npm run check:delegato -- --base lavoro/migliorie-6` (stato finale) | verde |
| `test:guardie` | **non eseguito** (regola del lotto) |

B2 e B3 restano per il lotto bug-banco-2.
