# Fix QA n265-c: specializzazione critica in stampa, Arma Verdeggiante

## Esito

Fatto, tre voci su tre, più le voci A1-A9 del giro di revisione della PR 781 (nessuna risultata falsa). Branch `claude/fix-qa265-c` da `origin/lavoro/migliorie-6` @19f08b2a3. CI non lanciata (la lancia il coordinatore). Tabella dei casi limite: 24 righe; primo giro 28 casi di test nuovi, 20 rossi prima del fix; giro di revisione 14 casi nuovi, 17 rossi prima del fix (compresi casi già esistenti, diventati rossi con un solo ricalcolo).

### Voci della revisione

| Voce | Cosa è cambiato |
|---|---|
| A1 | L'arma del seme si risolve dopo le competenze (`ensureVerdantSeed`, non più dentro `ensureDruidGrants`); la risposta vecchia si scrive una volta in `druidVerdantWeapon`. I test fanno un solo ricalcolo da `weaponProficiencies: []` |
| A2 | «Oggetto che hai già» con l'arma nello zaino: nessuna seconda arma, seme vuoto, casella da scegliere |
| A3 | Con Archetipo Libero o Doppia Classe spenti il nome resta accanto al talento |
| A4 | In stampa il minimo dei Colpi conta l'altezza vera della prima riga di ogni tipo e la sua «+N» |
| A5 | Lette anche le chiavi `choiceMap` senza indice |
| A6 | Il test del menu ricalcola il personaggio e controlla i nomi italiani |
| A7 | «Nessun seme» / «No seed» in cima alla casella, quando c'è una scelta |
| A8 | Titolo della casella «Arma del seme» / «Seed weapon»; «falce verdeggiante» nel testo della creatura |
| A9 | Tolto il «+1 al danno» inventato da Arma Purificata (ora segue il testo del talento); «Riposo Verdeggiante» nel promemoria |

## File e comportamento

1. **Stampa** (`PrintSheet.tsx`, `printLayout.ts`): sotto i tratti della riga del Colpo compare «Specializzazione critica: …» / «Critical Specialization: …», con lo stesso testo della carta, per ogni arma che ce l'ha (non solo Straziante). La stima dell'altezza conta il testo: la pagina ha altezza fissa, quindi con molte armi a specializzazione critica qualche Colpo in più finisce in «+N altri» invece di essere tagliato.
2. **Arma Verdeggiante**, una sola domanda: quale arma è il seme, sotto il talento (`featPlanChoices.ts`, `druidGaps.ts`).
   - Tolte le tre domande generiche del talento («nuova o già posseduta», poi l'arma): non arrivavano alla scheda (`featChoiceParsing.ts`).
   - Tolta la riga «(seme)» dalla sezione di classe (`featurePlanChoices.ts`); la stessa casella ora sta sotto il talento.
   - La casella c'è per chiunque abbia il talento: Druido, Doppia Classe, archetipo (prima solo il Druido come prima classe). Vale anche l'`_id` Foundry.
   - Elenco: solo armi ammesse dal testo, in ordine alfabetico nella lingua dell'interfaccia.
   - Accanto al talento (linguetta Talenti, stampa) compare il nome dell'arma (`featChoiceDisplay.ts`).
   - Schede salvate con le vecchie risposte: l'arma già scelta vale, se ci si è addestrati, e compare la voce nell'equipaggiamento. Si prende una volta, in `druidVerdantWeapon`. Eccezione: «oggetto che hai già» con quell'arma nello zaino, seme vuoto da scegliere. Le risposte salvate non si cancellano.
   - La casella, quando c'è una scelta, offre «Nessun seme» per svuotarla.
3. **Nome**: «Arma Verdeggiante» ovunque (vedi «Decisioni»).

Altri lettori controllati: stampa (`getStrikeRows` → `PrintSheet`, `printLayout`), carta (`WeaponsPanel`, invariata); per il seme: piano, riassunti delle finestre di classe (`PlanChoiceSummary`, legge le caselle figlie del talento), `getFeatChoiceDisplayLabels`, `ensureVerdantSeed` nel ricalcolo (dopo le competenze), `legacyVerdantPick` nella casella, `strikeData` (tag dell'arma-seme, invariato). Il percorso generico `ownedWeapons` resta nel codice ma oggi nessun talento dei dati lo usa.

## Regole e casi limite

**Specializzazione critica.** La carta mostra il testo quando una fonte lo concede (spunta nelle opzioni dell'arma, privilegi, talenti); la Straziante cambia i numeri (Dardo: 2d6 invece di 1d6). La stampa deve dire la stessa cosa.

**Verdant Weapon** (description del JSON; Player Core, «Verdant Weapon»): il seme prende il potenziale di **una sola** arma di livello 0 in cui si è addestrati, senza parti meccaniche o metalliche; si incide con rune; un solo seme alla volta.

| Caso | Atteso | Test |
|---|---|---|
| Straziante con spunta, IT / EN | testo con 2d6 | `PrintSheet.critSpec` |
| Senza runa, con spunta, IT / EN | testo con 1d6 | idem |
| Senza spunta, IT / EN | nessuna riga | idem |
| Testo di 0 / 40 / 200 caratteri | altezza 7 / 8,1 / 17,7 mm | `printLayout` |
| Molte armi con testo lungo | meno righe, le altre in «+N», dentro il budget | idem |
| Druido; `_id`; Doppia Classe; archetipo libero | una casella, scelta → niente in sospeso, voce nell'equipaggiamento | `verdantSeed` |
| Armi offerte | solo ammesse, ordine italiano | idem |
| Senza talento | nessuna casella | idem |
| Scheda vecchia: «già posseduto», «nuovo», solo `choiceMap` | casella compilata, risposta conservata | idem |
| Scheda vecchia: arma non ammessa, o origine senza arma | da scegliere, niente seme | idem |
| Scelta nuova dopo quella vecchia | vince la nuova | idem |
| Livello abbassato e rialzato | seme sparisce e torna con la stessa arma | idem |
| Talento rimosso | seme sparisce | idem |
| Nome accanto al talento, IT / EN | nome dell'arma, mai `existing`/`staff` | idem |
| Un solo ricalcolo da competenze vuote (JSON importato) | seme subito, e non cambia ricalcolando | idem |
| Seme nato da risposta vecchia, poi si compra un Bastone | il seme resta | idem |
| «Già posseduto» (o solo l'arma dello zaino) con un Bastone runato nello zaino | un solo Bastone, rune intatte, niente seme, casella vuota; svuotando lo zaino non compare da sé | idem |
| «Nuovo» con un Bastone nello zaino | il seme è una voce a parte | idem |
| Archetipo Libero spento, Doppia Classe spenta | nome accanto al talento, niente seme; riaccendendo, il seme | idem |
| `choiceMap` senza indice | come le chiavi con indice | idem |
| «Nessun seme», IT / EN | solo con una scelta fatta; svuota, e la risposta vecchia non torna | idem |
| Titolo della casella, IT / EN | «Arma del seme» / «Seed weapon» | idem |
| Molte Sapienze e Colpi (1 o 3 per tipo) col testo del critico | il primo Colpo di ogni tipo si stampa, dentro la pagina | `printLayout` |
| Testi: Arma Purificata, Metamorfosi Verdeggiante | nessun bonus «+N»; azione in italiano | `verdantSeed` |

## Comandi eseguiti (con risultato)

- Prima del fix: `npx vitest run` sui tre file nuovi o estesi: **20 rossi**, 17 verdi (test già esistenti e casi «nessuna riga»). Dopo: 37 verdi. In rilettura aggiunti due casi a `verdantSeed` (scheda vecchia aperta una volta sola; piano memorizzato) e il conteggio «una sola arma», nati verdi: non sono mai stati rossi.
- La skill `diagnosing-bugs` chiesta dal brief non è stata invocata: le due cause si leggevano dal codice (la stampa non leggeva `critSpecEffect`; due campi diversi per la stessa scelta) e i test sul sintomo sono stati visti rossi prima della correzione.
- Che le vecchie domande non avessero effetto è verificato leggendo il codice: il `GrantItem` riceveva lo slug dell'arma, non un uuid del compendio, e il tag `other-tags` non è letto.
- 26 file di test dell'area (menu delle scelte, druido, stampa, visualizzazione delle scelte, `gameDataModuleScan`, `startupClosure`): 542 verdi, 1 rosso atteso (vedi sotto), poi riscritto; file toccati di nuovo verdi (61/61 dopo il cambio di nome).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- test:guardie: non eseguito (il brief lo vieta in locale). Nemmeno `check:delegato`, audit, suite completa e build.

Giro di revisione:

- Prima del fix, `npx vitest run` su `verdantSeed`, `printLayout`, `choiceMenuLabels`: 18 rossi, 47 verdi. 17 per i difetti (15 `verdantSeed`, 2 `printLayout`); 1 era un nome sbagliato nel test del menu («Randello» per «Clava»), corretto.
- Skill `diagnosing-bugs` invocata per A1: ciclo di prova su `verdantSeed.test.ts`.
- Un secondo rosso durante il fix: le voci inattive vengono messe da parte prima del passo del seme (A3), per questo la casella rilegge la risposta vecchia.

- Dopo il fix: 83 file di test dell'area (piano e scelte, druido, stampa, ricalcolo, barra dei livelli, `importCycles`, `gameDataModuleScan`, `startupClosure`): 1213 verdi, 2 saltati. `npx tsc -b` pulito, `npx eslint` sui file toccati pulito.

**Test riscritto:** `choiceMenuLabels.test.ts` › «Arma Verdeggiante: le armi dello zaino col nome italiano…» verificava il menu «oggetto che hai già», che non esiste più. Ora verifica i nomi italiani sulla casella del seme.

## Checklist

| n. | Riga | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì: 20 nel primo giro, 17 in quello di revisione |
| 2 | Stringhe in entrambe le lingue | sì: `druid.verdantNoSeed` nuova, `druid.verdantWeapon` riscritta |
| 3 | Nomi inglesi nell'interfaccia italiana | sì: casella e riassunto coi nomi italiani |
| 4 | Slug e `_id` | sì |
| 5 | Livello | sì, sotto e sopra |
| 6 | Righe inerti nel pannello situazionale | n.a. |
| 7 | Dati calcolati non salvati nell'inventario | n.a.: la voce del seme esisteva già |
| 8 | Desktop e mobile | da provare nel browser, stessi produttori |
| 9 | Doppia applicazione | sì: tolta la seconda domanda |
| 10 | Il report dice quello che fa il codice | sì |
| 11 | Regola dal manuale | sì, vedi sopra |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | la stampa vale per ogni arma con testo critico; il nome per i tre talenti «Verdant» del Druido |
| 14 | Test di tutta l'area | 83 file mirati dopo il giro di revisione; suite e audit in CI |
| 15 | Tutte le strade dello stesso dato | sì, vedi «Altri lettori» |
| 16 | Collisioni e doppioni | sì: id casella `feat-N-seed` |

## Test visti rossi prima del fix

- `PrintSheet.critSpec.dom.test.tsx` › «… "grievous" … 2d6» e «… [] … 1d6», IT ed EN.
- `printLayout.test.ts` › «specializzazione critica di 40 / 200 caratteri», «… su tutte le armi ne entrano di meno…».
- `verdantSeed.test.ts` › le quattro schede (Druido, `_id`, Doppia Classe, archetipo), «solo armi ammesse», le tre schede vecchie compilate, le due da scegliere, «la scelta nuova vince», «accanto al talento», IT ed EN.

Giro di revisione: `verdantSeed.test.ts` › schede vecchie compilate, «scheda vecchia aperta una volta sola, senza competenze», «comprando poi un bastone», «con l'arma nello zaino» (due), «oggetto nuovo con un bastone», Archetipo Libero e Doppia Classe spenti, «la casella si svuota» IT ed EN, i due testi; `printLayout.test.ts` › «troppe Sapienze e 1 / 3 Colpi per tipo col testo del critico».

## Misure CSS

Nessun CSS toccato (la riga nuova riusa `.ps-strike-traits`).

## Non verificato

- Niente nel browser.
- La voce del seme ora nasce dopo le competenze e non a inizio ricalcolo. Che nessun passo intermedio la legga non è verificato passo per passo: la voce è un'arma di livello 0 del catalogo, senza rune di base né effetti, e `recalcIdempotent` e i test dell'area sono verdi.
- `ruleCoverage.json` cita Verdant Weapon solo per il tag letto da Pristine Weapon, che non cambia.
- L'altezza stimata della riga in stampa non è misurata sul PDF: stima prudente, stesse costanti dei tratti.
- Audit in CI: le ChoiceSet di Verdant Weapon non sono più lette; se un audit di copertura le conta, segnalerà una differenza voluta.

## Da ricontrollare nel browser

1. **Stampa, Dardo.** Fixture `scripts/qa/fixtures/Q19a-spadaccino-panache-L16.json`. Armi: impugnare il Dardo, nelle opzioni dell'arma spuntare «Specializzazione critica»; la carta mostra il testo. Aprire la stampa. Atteso, sotto la riga del Dardo: IT «Specializzazione critica: Il bersaglio subisce 1d6 danni persistenti da sanguinamento, più il bonus di oggetto dell'arma ai tiri per colpire.»; EN «Critical Specialization: The target takes 1d6 persistent bleed damage, plus the weapon's item bonus to attack rolls.». Poi, sempre sul Dardo, runa di potenza +1 e runa di proprietà «Straziante» (EN «Grievous»): carta e stampa dicono «2d6» al posto di «1d6», il resto uguale. Togliendo la spunta la riga sparisce. 1440 e 375, IT ed EN.
2. **Arma Verdeggiante, scheda.** Fixture `Q16-druido-forme-ordini-L12.json`. Piano, livello 2, talento di classe: sostituire il talento con «Arma Verdeggiante» (EN «Verdant Weapon»). Atteso: nessuna domanda «nuova o già posseduta»; sotto il talento una sola riga «Arma Verdeggiante — Arma del seme» (EN «Verdant Weapon — Seed weapon») segnata «Scelta richiesta»; nessuna riga «(seme)» nella sezione di classe. Aprire la riga: l'elenco non ha «Nessun seme». Scegliere «Bastone» (EN «Staff»): la riga mostra «Bastone», il Bastone compare fra le armi, la linguetta Talenti scrive «(Bastone)» / «(Staff)». Riaprire la riga: in cima «Nessun seme» (EN «No seed»); sceglierlo e confermare: il Bastone del seme sparisce, la riga torna «Scelta richiesta», accanto al talento niente nome. 1440 e 375, IT ed EN.
3. **Scheda vecchia con lo zaino pieno.** Copia di `Q16-druido-forme-ordini-L12.json`. Sostituire la voce `{"featId":"shore-step",…}` (talento di classe di livello 2) con `{"featId":"verdant-weapon","level":2,"source":"class","slotType":"class","choices":["existing","","staff"]}`; non aggiungere `druidVerdantWeapon`. In `equipment` mettere `{"id":"FVjTuBCIefAgloUU","instanceId":"qa-staff","name":"Staff","bulk":1,"quantity":1,"runes":{"potencyRune":1}}`. Importare. Atteso: fra le armi un solo Bastone, IT «+1 Bastone» / EN «+1 Staff»; riga «Arma Verdeggiante — Arma del seme» / «Verdant Weapon — Seed weapon» segnata «Scelta richiesta» / «Choice required»; accanto al talento nessun nome. Seconda copia senza la voce in `equipment`: compare il Bastone del seme, la riga mostra «Bastone» / «Staff», la linguetta Talenti «(Bastone)» / «(Staff)». 1440 e 375, IT ed EN.
4. **Stampa con molte righe.** Fixture `scripts/qa/fixtures/stampa-molte-righe-L5.json`. Aprire la stampa e annotare il primo Colpo della tabella in mischia e il primo a distanza; nelle opzioni di quelle due armi spuntare «Specializzazione critica»; riaprire la stampa. Atteso, IT ed EN: entrambe le righe stampate per intero con sotto «Specializzazione critica: …» / «Critical Specialization: …»; sotto ogni tabella «+N altri» / «+N more»; niente tagliato in fondo alla pagina 1. Pagina e anteprima a 1440 e 375.

**Superata:** la ricetta `fix-menu-2.md:118` (riga 1 del QA n265, menu «oggetto che hai già» con Spada Lunga/Arco Lungo/Bastone): quel menu non esiste più, va tolta dalle liste di QA.

## Visto di passaggio

- Pristine Weapon ha due nomi italiani: «Arma Purificata» (`translations.ts`) e «Arma Incontaminata» (promemoria in `druidGaps.ts`). Non toccati (voce B).
- Un'arma del seme già scelta resta seme anche se si perde l'addestramento (voce B, voluto).
- Abbassando il livello sotto quello del talento la voce del seme esce dall'equipaggiamento con le sue rune; rialzandolo torna senza. Era già così.

## Decisioni

- **Nome da confermare: «Arma Verdeggiante».** Non c'è un nome approvato in glossario né in memoria; «Verdeante» era stato uniformato dal coordinatore (`proposte-flag-talenti.md`). Ho scelto «Verdeggiante» perché è la resa di «Verdant» in tutti gli altri dati (Bastone, Ruota, Germoglio, Nucleo Verdeggiante). Applicato anche a «Metamorfosi Verdeggiante», «Presenza Verdeggiante», «seme verdeggiante» e al testo di una creatura. Per tornare indietro basta annullare il terzo commit.
- **Tenuta la casella del seme, non le domande del talento:** è l'unica che crea l'arma e filtra come dice il testo. Perso: «oggetto che hai già» (non produceva alcun effetto).
- **Scheda vecchia:** la risposta data alle vecchie domande vale senza richiederla; può aggiungere all'equipaggiamento l'arma-seme che prima mancava.
- **«Oggetto che hai già» con l'arma nello zaino (A2):** il seme resta vuoto (`druidVerdantWeapon: ''`), la scheda è come prima della PR. Non si marca l'arma dello zaino come seme: servirebbe un meccanismo nuovo sulle voci dell'inventario. Scrivere `''` invece di non scrivere nulla evita che il seme compaia da sé quando il Bastone viene tolto. Se poi si sceglie il Bastone nella casella, il seme è una seconda voce, come per ogni scelta fatta nella casella.
- **Titoli:** «Arma del seme» / «Seed weapon», «Nessun seme» / «No seed».
- **«Nessun seme» toglie la voce del seme con le rune incise sopra**, come quando si toglie il talento o si abbassa il livello.
- **Stampa (A4):** il posto riservato ai Colpi conta anche le righe «+N»: con molte armi e molte Sapienze può cadere in «+N» una Sapienza in più di prima, anche senza testo del critico.

## Advisor

Tre consultazioni: la prima prima di scrivere codice (un solo posto = casella del seme; attenzione a Doppia Classe e archetipo, ripiego per le schede vecchie, altezza della stampa); la seconda a lavoro finito; la terza prima del giro di revisione (A1 spostando il passo e tenendo il filtro d'addestramento, A2 senza un meccanismo nuovo, A7 con un valore diverso da `''`).
