# L8 — Scelte e proprietà del banco

## Esito

Implementato su `claude/cert-l8`, senza commit né modifiche all’app. Prova locale sulla parte 0 di 14. Dei 55 personaggi pianificati, costruiti i quattro agli indici globali 0, 14, 28 e 42, prima i Ladri poi i Bardi. Seme 1.

**Cricchetto aggiornato**. In `src/certificazione/eccezioni.test.ts`, `NUMERO_VOCI` passa da 0 a **13** per le 3 voci di `scelte` e le 10 di `proprieta` in `src/certificazione/eccezioni.json`. Le tredici voci corrispondono a sette rilievi applicativi e sei dipendenze dall’ordine. Il conteggio delle sole proprietà §2.5 esclude i tre rilievi dello strato 2.

## File e comportamento

- `src/certificazione/strati/scelte.ts` usa il copione di L6 con `Sessione`. Conserva gli stati delle azioni e i venti livelli costruiti. Per ogni livello legge le righe di `buildLevelSections`, confronta posti, occupanti e privilegi con l’atteso, verifica aumenti, addestramento e scelte di classe. Al 20° controlla tutte le righe pendenti con `isChoicePending` e confronta le figlie con i menu della scheda.
- Per gli elenchi chiusi confronta anche le opzioni mai selezionate e le molteplicità. Per le Dedizioni del Truffatore Mistico filtra l’atteso per i prerequisiti di caratteristica. Per le debilitazioni identifica le debolezze tramite il talento concedente quando il nome della chiave cambia tra danno e fonte. Per le opzioni in gioco, come Masquerade of Seasons Stance, legge anche il menu dell’effetto.
- Per gli elenchi aperti controlla livello, ripetibilità e risposta offerta. Distingue i talenti visibili ma disabilitati da quelli selezionabili. Per isolare livello e doppioni considera soddisfatti gli altri prerequisiti nel controllo dell’intero elenco, lasciando a L6 la verifica della presa effettiva. Verifica gradi, ranghi, lingue, formule e firme nei rispettivi percorsi. Le caselle contate includono i posti di talento, le singole scelte di aumenti, abilità, lingue, formule e incantesimi, le scelte di classe e talento e quelle in gioco. Il numero misura controlli di casella, non opzioni né identificativi distinti.
- `proprieta.ts` confronta a ogni passo di 20 → 1 → 20 e dei salti 20 → 7 → 14 → 20 i valori di `readSheet`, `buildPrintPage1` e `resolveCompanion` per le fonti di compagno, rispetto alla costruzione terminata a quel livello. Al ritorno confronta anche tutto il salvataggio. Prova il JSON con due riaperture, la doppia migrazione e l’esportazione con `withUsedCustomDefinitions` in un `File`, importato come nuovo con `importCharacterFileAsNew`. Controlla il nuovo ID e rilegge l’archivio con `getCharacter`.
- Rigioca le risposte sia in ordine permutato con `mulberry32(1)`, sia partendo dal 20° e scegliendo ai posti originari. Per superare il vincolo di livello corrente di Sessione riusa le trasformazioni della scheda e `prepareCharacterUpdate`. Confronta i derivati finali. Per togliere e riprendere i talenti parte ogni volta dal PG completo, rimuove i concessi tramite il genitore e riapplica le risposte perse tramite le nuove caselle. Verifica la scomparsa effettiva di ogni voce e cerca concessioni perse da un altro genitore.
- Per ogni concessione prova la copia manuale prima e dopo la fonte. Dove la scelta volontaria di un non ripetibile viene bloccata, verifica il blocco e la disponibilità dopo la rimozione. Per le concessioni automatiche simula anche la compresenza in archivio tramite `applyFeatSelection`, compreso l’ordine che l’interfaccia blocca. Controlla attività al livello della fonte, copie al 20° e derivati con e senza copia manuale.
- `volatili.ts` esporta `VOLATILI` (dieci percorsi motivati) e `senzaVolatili(pg)` per L10. Chiamare su ciascun lato dopo la prima apertura con `prepareStoredCharacter`. Omette ID del PG e date, rinumera gli ID delle istanze e i riferimenti associati. Conserva orfani, ID di catalogo, campi nuovi e ordine delle liste.
- `scelte.cert.test.ts` condivide la costruzione fra i due controlli, verifica l’appartenenza delle eccezioni al piano e segnala anche quelle superate. `proprieta.cert.test.ts` copre le differenze di chiavi e liste, `volatili.cert.test.ts` copre immutabilità, collegamenti, identificativi duplicati e campi da conservare.

Altri lettori controllati: `getFeaturePlanChoices`, `getFeatPlanChoices`, `getSlotFeats`, `getBoostSources`, `getEldritchArchetypeOptions`, `getOfferedSpells`, `getEffectiveFeats`.

## Regole di ordine e casi di L0

Si permutano le tre selezioni anagrafiche e i gruppi di talenti del medesimo livello. Il retaggio segue la stirpe, la specializzazione segue la classe, gli aumenti precedono i posti che possono richiederli. Il talento precede le sue risposte e concessioni, l’acquisizione dell’incantesimo precede la firma. L’addestramento che fa scattare una sostituzione deve già esistere al momento della Dedizione.

| Differenza di L0 | Trattamento in L8 |
|---|---|
| Conversione da `_id` a slug, ID delle resistenze, liste vuote | Normalizzazione della prima apertura. Una seconda variazione resta visibile. |
| Suffisso posizionale di `planChoiceId` | Identificativo d’istanza, con controllo del riferimento al genitore. |
| Posizione in `feats` dopo la ripresa | Il confronto completo rileva il riordino. Una seconda verifica per talento, livello, posto, fonte e concedente distingue una permutazione dalla perdita di dati. Si conservano risposte e copie e si misurano i derivati sulla scheda originale. |
| Ordine dell’addestramento, casella che si sposta | Una permutazione può cambiare l’ordine di inserimento. La compattazione dei vuoti era un difetto distinto. Ora `skillTrainingSlots.ts:157-178` conserva i vuoti interni. L6 conferma il gruppo insieme. |
| PF del compagno e competenza dell’archetipo | Fotografie storiche. Per i diversi ordini contano i valori risolti. |
| Aldori, Rampollo Chelaxiano, Addestramento Generale Avanzato | Perdere concessioni di altre copie o gradi di Conoscenza è un difetto. |
| Discepolo del Drago | Perdere tipo di drago e abilità dopo aver reinserito la risposta è una violazione del ripristino. |
| Arcidemonio, Arcane Tattoos, Competenza nelle Armature, incantesimi delle Dedizioni | Fonte a parità di resistenza o liste con le stesse voci in altro ordine sono sensibili all’ordine. Restano sotto confronto. |

Questa classificazione non certifica la risoluzione dei singoli casi storici fuori campione.

## Tredici voci dichiarate

I riferimenti al codice dell’app sono sotto `src/utils/`. Le brevi citazioni vengono dalle description JSON. I test positivi sono in `scelte.cert.test.ts`, con il titolo esatto registrato in ogni eccezione.

### Strato 2 — tre rilievi applicativi

1. **Dedizione del Necromante assente**, `rogue-15` e `rogue-29` al 1°. Con Intelligenza 14 (+2) il menu propone Magus, Psychic, Witch e Wizard. Manca Necromancer, che richiede Int +2 e ha i tre talenti di incantatore. `rogueEldritchTrickster.ts:17-29` contiene l’elenco statico filtrato da `rogueChoices.ts:25-35`. In `eldritch-trickster.json` ([Advanced Player’s Guide, p. 134](https://2e.aonprd.com/Rackets.aspx?ID=4)) si legge “Choose a multiclass archetype that has a basic, expert, and master spellcasting feat.” e “though you must meet its other prerequisites.” In `necromancer-dedication.json` ([Impossible Magic, p. 89](https://2e.aonprd.com/Archetypes.aspx?ID=387)) si legge “Your key spellcasting attribute for necromancer archetype spells is Intelligence, and they are occult necromancer spells.” Il tag Foundry `spellcasting-multiclass-archetype` manca sulla Dedizione. Questo interessa anche `src/certificazione/banco/inventario.ts:288-289,323` se si vuole pianificarne l’acquisto. L8 ne verifica l’offerta tramite l’atteso. In entrambi i PG il test verifica che la Dedizione effettivamente scelta sia concessa.
2. **Sostituzione ancora in sospeso**, `rogue-15` al 20°. Compare `feat-0-conditionalSkill_0` di Magus Dedication senza addestramento manuale in Arcana. La base senza la voce in `featPlanChoices.ts:371-380` passa dal ricalcolo che rigenera la Dedizione (`characterRecalculator.ts:126`, `rogueEldritchTrickster.ts:44-53`). La condizione di `dedicationAnalyzer.ts:411-422` vede così Arcana già addestrata. Il test seleziona un’opzione e controlla che la casella registri il valore. `magus-dedication.json` (Secrets of Magic, p. 75) e `wizard-dedication.json` (Player Core, p. 223) specificano “You become trained in Arcana; if you were already trained in Arcana, you instead become trained in a skill of your choice.”

### Proprietà — quattro rilievi applicativi

1. **Sostituzione non ripristinabile**, `rogue-29`. Al 20° togliere e riprendere la Dedizione del Mago ottenuta al 1°. Acrobatics, risposta originale per Arcana, figura anche tra gli addestramenti manuali insieme ad Arcana. Il menu ora offre Lore, Occultism, Performance, Religion, Society e Thievery. Il test verifica che un’alternativa venga salvata. `featPlanChoices.ts:557-559` esclude le abilità addestrate. Possibile origine della doppia scelta in `skillActions.ts:65,73-79`, dove ricostruire l’offerta senza gli addestramenti manuali toglie anche la sovrapposizione di Arcana. Il copione riempie i posti liberi in `src/certificazione/banco/sessione.ts:251-274`. Regola di Wizard Dedication riportata sopra.
2. **Concessione persa con la copia manuale futura**, tre occorrenze. Inserire la copia manuale al 19° prima della fonte di livello inferiore. La concessione manca al livello della fonte e togliere la copia manuale al 20° non la fa tornare. Nell’ordine inverso il test verifica presenza anticipata e permanenza dopo la rimozione. Il controllo di possesso in `grantOwnership.ts:193-196` non distingue il livello della copia. Rimozione in `featActions.ts:102-109`.
   - `rogue-01`, Viking Shieldbearer al 9° e Shield Block. `viking-shieldbearer.json` (Lost Omens Character Guide, p. 13) dice “You gain the @UUID[Compendium.pf2e.feats-srd.Item.Shield Block] reaction”.
   - `rogue-15` al 9° e `bard-08` al 17°, Clever Improviser e Untrained Improvisation. `clever-improviser.json` (Player Core, p. 64) dice “You gain the @UUID[Compendium.pf2e.feats-srd.Item.Untrained Improvisation] general feat.” Dopo la rimozione cambiano sia scheda sia stampa, per quattro abilità del Ladro (Athletics, Nature, Religion, Survival) e nove del Bardo.
   - Controprova senza eccezione per Predictive Purchase. `rogueGrantedFeats.ts:26-30` rigenera le concessioni. `predictive-purchase-rogue.json` (Player Core, p. 174) dice “You gain the @UUID[Compendium.pf2e.feats-srd.Item.Prescient Planner] and @UUID[Compendium.pf2e.feats-srd.Item.Prescient Consumable] feats.”

### Proprietà — sei dipendenze dall’ordine

**Quattro voci per l’ordine dei talenti**. Il test confronta `feats` nell’ordine salvato. In `featSelection.ts:197-199` la nuova presa in un posto vuoto accoda il talento. Si contano 155 operazioni che riordinano `feats` (41, 42, 41 e 31 nell’ordine della tabella sotto). Per ogni PG una voce registra l’insieme esatto degli indici originari (da zero) delle rimozioni che producono una permutazione. Lo spostamento entra nel gruppo solo se tutte le voci coincidono anche in ogni campo dopo l’abbinamento per posto. Perdite, risposte modificate o cambiamenti dei derivati producono altri rilievi. La causa è comune a talenti con regole diverse. La stessa ripresa può incidere anche su un altro elenco, come nei due casi seguenti.

**Due voci per l’ordine degli incantesimi**. In `bard-08` riprendere al 20° ciascuno dei due talenti seguenti cambia le posizioni in `spellcasting.focusSpells` e `spellcasting.archetypeFocusSpells`. `featSelection.ts:197-199` accoda la voce, `archetypeSpellFeats.ts:516,715-720` raccoglie in ordine e `recalcSpells.ts:477,523,571` salva gli elenchi. Si tratta dell’ordine di acquisizione nell’app. Non emerge una precedenza imposta dal manuale. Restano sotto test identità, molteplicità e derivati.

- Song of Marching al 6°, `song-of-marching.json` (Player Core, p. 103), “You learn the @UUID[Compendium.pf2e.spells-srd.Item.Song of Marching] composition cantrip”.
- Symphony of the Unfettered Heart al 10°, `symphony-of-the-unfettered-heart.json` (Player Core, p. 105), “You learn the @UUID[Compendium.pf2e.spells-srd.Item.Symphony of the Unfettered Heart] composition spell”.

## Tempi della parte 0 di 14

Secondi per personaggio nell’ultima esecuzione. Le rimozioni sono già incluse nelle proprietà.

| PG | Caselle | Voci tolte | Concessioni | Costruzione e scelte | Proprietà | Di cui rimozioni |
|---|---:|---:|---:|---:|---:|---:|
| rogue-01 | 134 | 48 | 7 | 22,315 | 43,776 | 16,199
| rogue-15 | 115 | 46 | 5 | 17,098 | 31,231 | 11,710
| rogue-29 | 131 | 46 | 5 | 18,381 | 28,696 | 9,553
| bard-08 | 129 | 35 | 5 | 13,132 | 18,081 | 6,100
| Totale | 509 | 175 | 22 | 70,926 | 121,784 | 43,562

Ottanta livelli costruiti. Con 53,832 s medi per Ladro e 31,213 s per l’unico Bardo, la proiezione su 35 Ladri e 20 Bardi è di circa **41,8 minuti** per L8 in serie, di cui 9,3 minuti per togliere e rimettere, escluso l’avvio. Con le ipotesi del §2.8 (fattore 1,6 e 90 s fissi) circa 7,1 minuti medi per parte con 12 parti. Terrei le 12 parti per L11, misurando la più lenta in CI. Il campione piccolo e il PC condiviso rendono la stima indicativa.

## Comandi eseguiti

Per Vitest in PowerShell, `$env:CERT_PARTI="14"; $env:CERT_PARTE="0"`. Un comando alla volta.

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 9/9 verdi in 229,45 s inclusi avvio e raccolta.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 344/344 prima delle aggiunte. Con le prime nove voci, 343/344 in 91,04 s. Dopo le quattro voci sull’ordine di `feats`, ripetuto `src/certificazione/eccezioni.test.ts` con gli stessi parametri, 164/165 in 16,98 s. Falliva solo `ha esattamente il numero di voci scritto nel test`, che attendeva 0 e trovava 13.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.maxForks=2` — **165/165 verdi in 18,76 s** dopo l’aggiornamento del cricchetto. Riferimenti alle prove positive validi. Anche `npx.cmd eslint src/certificazione/eccezioni.test.ts` è verde.
- `npx.cmd tsc -b --noEmit` e `npx.cmd eslint src/certificazione/strati` — entrambi verdi.
- test:guardie: non eseguito. Nessuna PR prevista dal brief. Saltato anche `check:delegato` perché `scripts/check-delegato.mjs:202` imposta tre fork.

## Test visti rossi prima del fix

Prima di registrare le eccezioni, `scelte.cert.test.ts › controlla righe e offerte, verifica ogni concessione e la risposta delle caselle pendenti` e `scelte.cert.test.ts › verifica la rimozione di ogni voce, le copie e il ripristino dei derivati` segnalavano i casi descritti sopra. Nessun fix applicativo in questo lotto. I test unitari del nuovo banco sono nati insieme alle funzioni.

## Checklist

1. **Test rosso prima del fix** — sì per i rilievi dei due controlli, n.a. per i nuovi helper.
2. **Stringhe in entrambe le lingue** — n.a., diagnostica interna.
3. **Nomi inglesi nell’interfaccia italiana** — n.a., nessun testo a schermo.
4. **Slug e identificativi Foundry** — sì per i percorsi attraversati prima e dopo la migrazione tramite `getFeatById`, nessun registro di gioco aggiunto. Nessuna prova mirata sugli apostrofi.
5. **Livello** — sì, venti livelli, discese, risalite e salti.
6. **Righe inerti nel pannello situazionale** — n.a., nessun intervento sul pannello.
7. **Dati calcolati nell’inventario** — n.a., nessuna scrittura di regole.
8. **Desktop e mobile** — n.a., nessuna modifica alle schede.
9. **Doppia applicazione** — sì per le copie del campione, compreso il percorso dedicato di `rogueGrantedFeats`.
10. **Report e codice** — sì, conteggi dai test e limiti dichiarati.
11. **Regola dal manuale** — sì, riferimenti e frasi JSON sopra. Per il Truffatore Mistico e la Dedizione del Necromante verificati anche i riferimenti su Archives of Nethys.
12. **Advisor** — n.a., strumento assente.
13. **Estensione ad altri oggetti** — n.a., nessuna correzione di contenuti.
14. **Test di tutta l’area** — parziale, eseguiti i test indicati nel brief sulla parte assegnata.
15. **Tutte le strade dello stesso dato** — n.a. per modifiche all’app. Lettori attraversati elencati sopra.
16. **Collisioni e doppioni** — sì, collegamenti tra copie, identità di istanza, righe e valori duplicati, azzeramento dell’archivio di prova.

## Advisor

Non disponibile. Nessun CSS toccato.

## Da ricontrollare nel browser

Nessuna modifica visiva. Per L10 sono utili i menu delle Dedizioni al 1° e la ripresa della Dedizione del Mago al 20°. L8 prova il contenuto del file esportato e la successiva importazione in ambiente di test, senza scaricamento dal browser.

## Non verificato

- Nessuna costruzione degli altri 51 PG, suite completa, build, CI o QA browser. I risultati e le eccezioni valgono per la parte osservata.
- Ogni parte verifica il piano intero, comprese le varianti degli elenchi aperti. Il controllo dei due valori effettivamente ottenuti verifica gli insiemi completi disponibili nella stessa parte. Per le caselle distribuite tra più parti serve il giro senza suddivisione o l’aggregazione dei valori per chiave in L11.
- Un solo seme e i gruppi permutabili del copione. Nessuna enumerazione di tutti gli ordini possibili.

## Decisioni richieste

Nessuna decisione di prodotto. È probabile che anche altri PG presentino il riordino di `feats`. Non sono state inserite eccezioni preventive per casi non eseguiti. Restano da verificare gli altri personaggi. Se L7 o L9 aggiungono eccezioni, il coordinatore riallineerà il cricchetto all’unione.

ESITO: personaggi 4, caselle controllate 509, proprietà violate 10 (difetti app 4, regole d'ordine 6), campi volatili 10, test 353/353 verdi nelle rispettive ultime esecuzioni
