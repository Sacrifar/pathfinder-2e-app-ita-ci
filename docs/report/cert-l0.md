# cert-l0: misura del banco di certificazione

## Esito

Fatto, con le correzioni della revisione della PR 793 (A1, M1, M2, B1, B2, O1, copione dell'addestramento). Con l'elenco dei talenti completo (anche d'archetipo) e la rimozione vera **i tempi sono molto più alti di quelli della prima consegna**: **61-70 s a personaggio** senza scheda montata, più **34-39 s** per montarla a ogni livello in due lingue e due larghezze. Proposta: **12 parti** in CI.

Il banco ha già trovato due difetti dell'app (sotto, non corretti qui).

Ramo `claude/cert-l0` (PR 793).

## File cambiati e comportamento

| File | Cosa fa |
|---|---|
| `vitest.cert.config.ts` (nuovo) | Config del banco: solo `src/certificazione/**/*.cert.test.ts(x)`, tempi lunghi |
| `vitest.config.ts` | La suite normale esclude `*.cert.test.*` |
| `package.json` | `test:cert`, con `pretest:cert` che genera i dati di gioco |
| `src/certificazione/setup.ts` (nuovo) | Toglie `console.log`/`info`/`debug`, come la build di produzione |
| `src/certificazione/misura/costruzione.ts` (nuovo) | Costruisce un Ladro e un Bardo dal 1° al 20° con le funzioni di salvataggio dell'app; rimozione (copia di `handleRemoveFeat`) e rifacimento; cronometro |
| `src/certificazione/misura.cert.test.ts` (nuovo) | Proprietà, situazioni, stampa e piano IT/EN. Controlla che ogni posto sia pieno; le proprietà che non tornano si elencano, non fanno fallire |
| `src/certificazione/misuraScheda.cert.test.ts` (nuovo) | Scheda montata a ogni livello, IT/EN, 1440 e 375; memoria; ripristino di globali e moduli finti, con i test che lo provano |
| `src/utils/rawFeatsReads.audit.test.ts` (**non mio**) | `certificazione` fra le cartelle saltate: il banco legge `feats` grezzo di proposito (A1) |
| `src/utils/importCycles.test.ts` (**non mio**) | Guardia: il codice dell'app non importa `src/certificazione`, in nessuna forma; con la prova sul rosso su import finti (O1) |

Nessun file dell'app è toccato.

## Numeri misurati

PC del coordinatore (12 core), un solo processo; dove c'è un intervallo sono Ladro e Bardo. Tempi di un giro; il successivo, con in più la diagnosi dopo la rimozione, ha dato gli stessi totali (entro 1 s).

| | Ladro | Bardo |
|---|---|---|
| Talenti / azioni / byte del salvataggio | 51 / 111 / 14.650 | 40 / 92 / 14.951 |
| Costruzione | 16,1 s | 14,1 s |
| Proprietà (§2.5), di cui togli e rimetti | 45,2 s (30,1) | 38,1 s (24,9) |
| Situazioni (43 condizioni; interruttori) | 3,7 s (3) | 3,3 s (2) |
| Stampa, piano e numeri a ogni livello, IT/EN | 5,1 s | 5,3 s |
| **Totale senza scheda montata** | **70 s** | **61 s** |

| Operazione | Mediana | Massimo |
|---|---|---|
| Salvataggio (riconcilia, ricalcola, slot, scrittura JSON) | 23-25 ms | 50 ms |
| Elenco dei talenti offerti: posto di classe (con gli archetipi) | 196-221 ms | 347 ms |
| Elenco dei talenti offerti: stirpe, abilità, generale | 3-14 ms | 17 ms |
| Applicare un talento | 21-23 ms | 37 ms |
| Caselle di scelta del piano | 18-20 ms | 242 ms |
| Piano (`buildLevelSections`) | 60-65 ms | 200 ms |
| Una condizione, con lettura | 73-79 ms | 122 ms |
| Stampa (5 pagine, una lingua) | 18 ms | 28 ms |

| Scheda montata (happy-dom), ogni livello | |
|---|---|
| Disegno, mediana (massimo) | desktop 247 ms (773), telefono 149 ms (354) |
| Primo montaggio del processo (una volta sola) | 5,7 s |
| 80 montaggi di un personaggio: solo disegno | 17-22 s |
| 80 montaggi di un personaggio: orologio | 34-39 s (ogni montaggio aspetta 200 ms di DOM fermo) |
| Heap dopo la raccolta, dopo 1, 81, 161, 241, 321 montaggi | 1453, 1395, 1397, 1397, 1398 MB |
| Memoria del processo (rss) | da 1,7 a 2,05 GB |

La memoria non cresce coi montaggi: quasi tutta sono i dati di gioco.

**Il personaggio misurato è un caso pesante:** il copione prende per nome il primo talento con una scelta, quindi ora riempie i posti di classe con molte Dedizioni.

## Proposte

**Scheda montata:** a **ogni** livello, IT/EN, 1440 e 375, sulla vista che si apre: nessuna eccezione in `eccezioni.json`. Le altre linguette e finestre non sono state aperte (L9). L9 può dimezzare l'orologio con un segnale di «scheda pronta» al posto dell'attesa fissa.

**Parti in CI: 12**, col numero in una sola variabile. È una stima per eccesso, da verificare alla prima corsa: 25-30 dei 61-70 s sono il togli e rimetti, dove il copione ripassa tutte le azioni e ricalcola le caselle a ogni giro (L8 può rifare solo quelle disfatte).

- A personaggio qui: 95-109 s (con la scheda montata). Per 41-47 personaggi (27-31 Ladri col caso «già addestrata», 14-16 Bardi): 65-85 minuti di CPU.
- Sul runner: fattore **1,6**, ricavato da un solo file (`levelRoundTrip`, 134 test: 7,2 s in CI, 4,6 s qui, commit diversi). Fanno 104-137 minuti.
- Costo fisso di ogni parte, circa 1,5 minuti: checkout, Node, `npm ci` e dati 40 s (passi del log di CI), avvio di vitest circa 30 s, primo montaggio circa 9 s (gli ultimi due ricavati col fattore).
- Con 12 parti: 10-13 minuti a parte. Se i controlli di L5-L9, non ancora scritti, raddoppiano il costo, 19-24.
- Memoria: il runner ha 4 core e 16 GB, con heap massimo di 6 GB (passo «Risorse del runner»); un processo ne usa circa 1,4 di heap.
- vitest divide per **file**: per usare i 4 core di una parte servono più file di test (L6 o L11); con quello le parti possono scendere.
- La CI si lancia a mano: il banco gira quando il coordinatore la lancia, non a ogni spinta.

## Difetti dell'app trovati dal banco (non corretti in L0: li corregge un lotto a parte)

**1. Togliere un talento porta via anche talenti concessi da altri, che restano sulla scheda.** Visto su Ladro e Bardo, già subito dopo la rimozione; chi li concedeva resta con la scelta fatta e senza il talento. Due casi:

- **Dedizioni.** Con la Dedizione del Duellante di Aldori, quella del Rampollo Chelaxiano e Addestramento Generale Avanzato (tutte concedono Conoscenza Aggiuntiva): togliendo la prima spariscono anche le Conoscenze Aggiuntive delle altre due, e la Conoscenza scende di grado. Causa letta nel codice: `removeDedicationAndArchetypeFeats` (`utils/archetypeDedication.ts`, `grantedFeatIds.includes(charFeat.featId)`) toglie per identificativo, senza guardare `grantedBy`. Dallo stesso punto, non riprodotto: dopo una riapertura (identificativi in slug) sparirebbe anche una Conoscenza Aggiuntiva scelta a mano.
- **Talento ripetibile preso due volte.** Addestramento Generale Avanzato al 13° (concede un talento) e al 17° (ne concede un altro): togliendo una copia sparisce anche il talento concesso dall'altra. La causa probabile è che le due copie hanno lo stesso `grantedBy` (`collectGrantedFeats`, `utils/featSelection.ts`); non ho letto perché il recupero dei concessi non lo salvi.

**2. Le caselle «Scelta N» dell'addestramento iniziale si compattano** (B3 della revisione, preesistente). Riempiendo «Scelta 8» con Natura mentre «Scelta 7» è vuota, Natura compare in «Scelta 7». Il copione lo segnala nell'ordine permutato (`class-training-7` → `class-training-6`, e poi `-8` → `-7`). `utils/featurePlanChoices.ts`, `manual.filter(Boolean)`.

## Copione: l'addestramento

Il copione sceglie nella casella che l'azione nomina solo se è a schermo e vuota; una casella piena non si sovrascrive mai (posti talento compresi). Se la «Scelta N» è già piena, sceglie nella prima vuota a schermo, come farebbe l'utente; non riconosce la casella dal valore. Il Ladro non perde più Natura.

## Proprietà che non tornano

Servono a L8 per le regole di confronto; non sono eccezioni già decise.

| Proprietà | Cosa differisce | Lettura |
|---|---|---|
| Salva e ricarica | `feats`: `_id` diventato slug; `resistances`: l'id derivato cambia con lui; `spellcasting`: liste vuote aggiunte | Normalizzazione dell'apertura: confrontare dopo una prima apertura da entrambe le parti |
| Ordine permutato | `feats` (stesse voci): il numero finale di `planChoiceId`; `manualSkillTraining`: stesse voci | Effetto dell'ordine |
| Ordine permutato | Valore comparso in un'altra «Scelta N» | Difetto 2 |
| Prima il 20 (Ladro) | `druidCompanion.hitPoints` 150 (livello per livello) contro 166; `spellcasting.archetypeBaseline.proficiency` «trained» contro «expert» | Fotografie, non un difetto visibile (verifica del coordinatore): **L8 confronta i valori risolti** (`resolveCompanion`, `readSheet`), non le fotografie |
| Togli e rimetti: Aldori, Rampollo Chelaxiano | Mancano le Conoscenze Aggiuntive concesse da altri; Conoscenza del Duello da leggendaria ad addestrata | Difetto 1, Dedizioni |
| Togli e rimetti: Addestramento Generale Avanzato | Manca il talento concesso dall'altra copia | Difetto 1, talento ripetibile |
| Togli e rimetti: Discepolo del Drago | Non tornano le scelte del talento (tipo di drago) e l'abilità che ne deriva | **Non classificata** |
| Togli e rimetti: Arcidemonio | La resistenza all'acido 10 risulta data dal Discepolo del Drago | Stesso valore, altra fonte: l'ordine delle voci |
| Togli e rimetti: Arcane Tattoos, Competenza nelle Armature, incantesimi delle Dedizioni | Stesse voci, altro ordine | |
| Togli e rimetti: altre Dedizioni e talenti | Solo il numero finale di `planChoiceId` | |

Tornano senza differenze: su e giù 20→1→20 (anche la pagina 1 a ogni livello), salti 20→7→14→20, seconda apertura, seconda migrazione.

## Comandi eseguiti (sul codice finale)

| Comando | Risultato |
|---|---|
| `npx tsc -b` | pulito |
| `npx eslint src/certificazione vitest.cert.config.ts src/utils/rawFeatsReads.audit.test.ts src/utils/importCycles.test.ts` | pulito |
| `npx vitest run src/utils/importCycles.test.ts --poolOptions.forks.maxForks=2` | 8 test verdi |
| `npm run test:cert -- misura.cert --poolOptions.forks.maxForks=2` | 8 test verdi |
| `npm run test:cert -- misuraScheda --poolOptions.forks.maxForks=2` | 4 test verdi |
| `npm run test:guardie` (rilanciato dopo O1) | verde (95, 14 e 3 file) |

## Cosa NON è verificato

- La CI: nessun tempo del banco misurato sul runner.
- `npm run lint` per intero, suite completa, `check:delegato`, build.
- Un solo personaggio per classe.
- L'elenco dei talenti offerti e la rimozione sono copie di `FeatBrowser` e `handleRemoveFeat`, finché L3 e L1 non le estraggono. Gli incantesimi del Bardo si aggiungono direttamente al repertorio.
- Scheda montata senza impaginazione (happy-dom), solo la vista che si apre.
- Il ripristino del modulo finto `pwaUpdates` non ha una prova propria (quello di `dice-box` sì, e usa la stessa chiamata).
- Situazioni: nessun controllo verifica che ogni condizione impostata abbia davvero effetto.

## Da ricontrollare nel browser

Niente dal lotto (nessuna modifica all'app). Se il difetto 1 si registra, le ricette, su un personaggio di 20°:

- con le due Dedizioni sopra e Addestramento Generale Avanzato → togliere la Dedizione del Duellante di Aldori → le Conoscenze Aggiuntive delle altre due devono restare;
- con Addestramento Generale Avanzato al 13° e al 17° → togliere quello del 13° → il talento concesso da quello del 17° deve restare.

## Visto di passaggio

- `src/audit` è escluso da `tsconfig.json` e ha errori di tipo: importarne un aiuto da `src/certificazione` rompe `tsc -b`. L9 deve spostare gli aiuti di montaggio o riscriverli.
- Il selettore offre le Dedizioni dei destini mitici (per esempio l'Arcidemonio) anche a un personaggio senza Mitico (letto in `FeatBrowser`, non verificato se sia voluto).
- Calcolare le Dedizioni disponibili scrive circa 180.000 righe `[dedicationAnalyzer]` in un giro (in sviluppo e nei test; la build le toglie).
- Nella Dedizione del Captivator il copione ha potuto scegliere lo stesso trucchetto in due caselle (non verificato nell'app).

## Decisioni

- A1 con `SKIP_DIRS`, non con gli helper: il banco confronta i salvataggi così come sono scritti, e i lotti L1-L11 aggiungeranno altri aiuti nella cartella.
- Copione dell'addestramento: vedi sopra.
- Log informativi spenti nel banco.
- Chi monta la scheda nel banco ripristina globali e moduli finti (`isolate: false`): scritto nel §2.8 del progetto per L9.

## Lezione nuova

- In un worktree nuovo `npx vitest run …` salta `pretest`: senza `npm run generate:pf2e-data` fallisce con «Failed to load url …/pf2e-data.generated.js».
- In vitest rimettere il descrittore di un globale non basta: l'accessore tiene il valore assegnato, va riassegnato.
