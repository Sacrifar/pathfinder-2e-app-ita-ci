# Banco di prova della certificazione: analisi e progetto (pilota Ladro e Bardo)

Lotto `cert-banco`, 2026-12-14, base `lavoro/migliorie-6` (`5613a7a66`). Requisiti: [OBIETTIVI.md](../OBIETTIVI.md), fase 9.
Solo analisi: nessun codice, nessun valore atteso. Le tabelle attese (`src/certificazione/atteso/*.json`) le scrive un'altra sessione e qui non sono state lette.

## 0. Sintesi

1. **Oggi nessun test costruisce un Ladro o un Bardo livello per livello con le sue scelte.** Ci sono personaggi di riferimento senza talenti (a 1/5/10/20), fixture a un solo livello e uno sweep senza valori attesi.
2. **Molta logica sta dentro i componenti** (salvataggio, aumenti, abilità, rimozione talenti, elenchi offerti): prima del banco va estratta in funzioni pure.
3. **I quattro strati così come sono scritti nella fase 9 non bastano a raggiungere l'80%** sui 60 bug storici del perimetro: stima 32-50%. Con tre controlli generici in più (situazioni, ordine e rimozione, nomi e prerequisiti) 40-78%; con un quarto (giro dei comandi a schermo) al massimo 88%. La soglia è alla portata solo nel caso favorevole (§3).
4. **Nessuna delle 58 correzioni simulate si annulla con `git revert`** (2 non identificate): i difetti vanno reintrodotti con patch mirate.
5. Il banco intero va in un job CI a parti, separato dalla suite. I tempi di §2.8 sono misurati in locale (lotto L0).

Decisioni prese: §5.

## 1. Inventario di ciò che esiste

### 1.1 Test e audit

Nella colonna «CI»: **intero** = tutti i casi che il file dichiara; **campione** = una parte scelta (la versione completa, `AUDIT_FULL`, non gira in CI). La CI parte a mano o con un push su `ci/**`, non da sola a ogni PR.

| Cosa | Cosa controlla davvero | CI | Cosa manca rispetto alla fase 9 |
|---|---|---|---|
| Personaggi di riferimento (`src/utils/__reference__/`, 32 specifiche): `referenceCharacters`, `oracle.ts`, `readSheet.ts` | Caratteristiche, CA, PF, TS, Percezione, CD di classe, abilità, colpire e danno, slot, focus contro un oracolo | campione (livelli 1/5/10/20) | Nessun talento, background o retaggio; campi assegnati a mano (`buildReference.ts:40`), non con le funzioni della UI. Ladro: Thief, Ruffian, Scoundrel su 6; Bardo: solo Maestro su 6 muse |
| `levelRoundTrip.test.ts` | 20 → 10/5/1 → 20 uguale al PG costruito al livello | campione (3 livelli) | Cambia `level` e chiama solo `recalculateCharacter`: salta `reconcileDedicationTracking` e `updateSpellSlotsForLevel` che la scheda applica |
| `progressions*.test.ts` | Funzioni di progressione 1-20 (furtivo, slot, specializzazione) | intero | Solo le funzioni, su personaggi minimi |
| `audit/class.audit` | Fotografia di ogni classe 1-20 senza sottoclasse né talenti | intero | Nessuna asserzione |
| `audit/classfeats.audit` | Ogni talento di classe, uno alla volta, con e senza | intero | Nessuna asserzione; senza racket né musa. Il metodo «con e senza» si riusa |
| `audit/classgrants.audit` | Talenti che concedono altro, via `applyFeatSelection` | intero | Solo rapporto |
| `audit/sweep.audit` (129 s in CI) | Ogni classe con ogni specializzazione 1-20, talenti alla prima opzione, giro 20→1→20 | intero nei casi, prima opzione | Un talento per volta, caratteristiche fisse, i rilievi non lo fanno fallire |
| K9 (`k9Invariants`, `k9Stats/Strikes/Spells/Minions`) | Invarianti su armi designate; parità mostrato ↔ tirato/stampato | campione | Nessun Ladro nelle designazioni; si riusa il modo di confrontare mostrato e calcolato |
| K10 (`k10Matrix`) | Modificatori per tipo di tiro sulla scheda montata, livello 5 | campione | Ladro solo con `AUDIT_FULL`, Bardo mai |
| K16 (`ruleCoverage`, `k16Occorrenze*`) | Ogni tipo e occorrenza di regola dei dati ha un lettore | intero / campione | Non costruisce personaggi di classe (base = prima specifica: Thief) |
| C20 (`sceltaTalenti.audit`) | Talento con scelta non fatta non agisce | intero | Base Guerriero umano |
| `backgroundHeritage*.audit` | Effetti di background ed eredità | campione | Fase successiva (stirpi/background) |
| `testoIt*.audit` | Monta schede, finestre, stampa, clicca, cerca testo non italiano | campione | Scenari fissi (Q06 ladro, Q12 bardo); si riusano il montaggio e le regole di lingua |
| `stateRoundTrip.test.ts` | Lo stato speso sopravvive a ricarica e livello | intero | Nessun Ladro o Bardo |
| `recalcIdempotent.test.ts` | Doppio ricalcolo stabile | campione | Specializzazione prima in elenco |
| `qaFixtures.test.ts` (3511 test, 17 s) | Fixture = rigenerate, migrazione e ricalcolo senza differenze | intero | Un livello solo per fixture |
| Test dedicati (`bard*`, `rogue*`) | Singole meccaniche | intero | Non costruiscono un personaggio intero |
| `__reference__/ancestryFeatDeltas.test.ts` | Talenti generici e stirpi come differenza dichiarata, con attesi scritti dai manuali | intero | Base Guerriero; solo alcuni talenti |
| `__reference__/dedications.test.ts` | Dediche multiple e multiclasse con incantatori: gradi scritti a mano dalle righe del manuale | intero | Non parte da un Ladro Truffatore Mistico |
| `__reference__/boundaryLevels.test.ts`, `stacking.test.ts` | Livelli in cui un grado cambia; cumulo di bonus e penalità per tipo | intero | Altre classi |
| `__reference__/ratchet.ts` (+ test) | Cricchetto delle divergenze note (`spec.known`): la voce deve ancora essere vera, altrimenti rosso | intero | Solo i personaggi di riferimento; da riusare per le eccezioni (§2.4) |

`scripts/test-guardie.mjs` e `check:delegato` non costruiscono personaggi per classe. Non esistono ancora `src/certificazione/` né un banco.

### 1.2 Fixture e script QA

- Fixture Ladro: Q29 (Ruffian), QFA-06 e QLV-18 (Eldritch Trickster), altre sette senza racket salvato. Fixture Bardo: cinque Enigma (una a L20), una Maestro, una senza musa.
- Nascono da `buildQaFixture` (`utils/__fixtures__/qaFixtureBuilder.ts:311`): talenti messi al livello finale con `featEntry`, non con `applyFeatSelection`.
- Browser: `scripts/qa/lib.mjs` (`createChar` riga 140, cambio livello 90/273, `seed` 130) e `flussi/livelli.mjs` (solo Guerriero fino al 5°). Nessuno costruisce Ladro o Bardo.
- Pezzi senza DOM da riusare: `utils/__fixtures__/choose.ts:9` (sceglie solo se l'opzione è offerta), `audit/visibleSheet.ts:84` (`visibleSheet`, `diffPaths`), `audit/backgroundHeritageLib.ts:55` (`planLabels`), `utils/__reference__/readSheet.ts:93`.

### 1.3 Funzioni con cui la UI costruisce un personaggio

`P` = funzione pura già richiamabile. `E` = logica dentro il componente, da estrarre.

| Operazione | Dove | |
|---|---|---|
| Nuovo personaggio | `createEmptyCharacter` `types/character.ts:2207` | P |
| Apertura | `prepareStoredCharacter` `utils/prepareStoredCharacter.ts:9` | P |
| Salvataggio a ogni modifica | `handleCharacterUpdate` `pages/CharacterSheetPage.tsx:140-157`: `reconcileDedicationTracking` → `recalculateCharacter` → `updateSpellSlotsForLevel` → `upsertCharacter` | E |
| Stirpe, background, classe, seconda classe | `applyAncestrySelection`, `applyBackgroundSelection`, `applyClassSelection` in `utils/characterSelections.ts:22,50,119,170` | P |
| Retaggio e talento da retaggio | `CharacterSheetPage.tsx:248-292` | E |
| Racket, musa, scelte dei privilegi nel piano | `getFeaturePlanChoices` `utils/featurePlanChoices.ts:71` → `box.select` (`characterSelections.ts:200`) | P |
| Abilità della Mente e archetipo del Truffatore Mistico | **solo** `components/desktop/RogueModal.tsx:272,310` | E |
| Scelta del talento | `applyFeatSelection` `utils/featSelection.ts:266`; tipo di posto e `customSlot` in `CharacterSheetPage.tsx:407-446` | P + E |
| Talenti offerti per un posto e blocco di livello | `components/desktop/FeatBrowser.tsx:61-63,193,219-222,625-628`; `checkPrerequisites` `utils/prereqValidator.ts:264` | E + P |
| Scelte dei talenti | `getFeatPlanChoices` `utils/featPlanChoices.ts:248` → `box.select` | P |
| Rimozione talento, svuota posto | `CharacterSheetPage.tsx:586-637`; `clearFeatSlotType` `featSelection.ts:530` | E + P |
| Aumenti di caratteristica al 1° | opzioni e limiti in `AbilityBoostModal.tsx:102-196,283-295`; `CharacterSheetPage.tsx:314-389` | E |
| Aumenti al 5/10/15/20 | `LevelUpBoostModal.tsx:109-121`; `CharacterSheetPage.tsx:461-533` | E |
| Abilità iniziali, aumenti di abilità | `SkillTrainingModal.tsx:88-114`, `SkillIncreaseModal.tsx:57-115`, `CharacterSheetPage.tsx:448-459,535-564`; `getSkillTrainingSlots` `skillTrainingSlots.ts:82` | E |
| Abilità da Intelligenza, linguaggi | `applyIntBonusSkills`, `applyLanguageSlot` | P |
| Scelte di retaggio/background/lingue in finestra | `CharacterChoiceModal.tsx:245-284` | E |
| Livello su/giù | `changeLevel` `hooks/useLevelChangeNotice.ts:39` (cambia solo `level`) + salvataggio | P |
| Incantesimi: aggiunta, firma, potenziati, slot | `spellsPanelState.ts:114-209`, `spellcastingInitializer.ts:135,287`, `preparedSlots.ts` | P |
| Incantesimi offerti, limiti del repertorio, consumo di slot/focus, rimozione | `SpellsPanel.tsx` (~340-436, 555-680, 810-830, ~1064) | E |
| Equipaggiamento | `equipArmorFromInventory` `utils/defenseEquip.ts` | P |
| Piano dei livelli (righe e scelte in sospeso) | `buildLevelSections` `components/desktop/levelSections.ts:229`, `isChoicePending` | P |
| Numeri mostrati | `utils/sheetStats.ts` (`calculateSkills`, `getAC`…), `calculateSavingThrow`, `getStrikeLine` `utils/strikeData.ts:385` | P |
| Stampa | `buildPrintPage1..5` (`printSheet.ts`, `printPages.ts`, `printSpellPage.ts`, `printCompanions.ts`), `getSpellPrintData` | P |

Le funzioni `apply*` accettano anche scelte illegali: la legalità oggi è solo nell'interfaccia.

## 2. Progetto del banco

### 2.1 Pezzi

```
src/certificazione/
  atteso/            rogue.json, bard.json (altra sessione; il banco li legge soltanto)
  atteso.schema.ts   forma e validazione di ciò che il banco consuma
  banco/             azioni.ts, sessione.ts, inventario.ts, piano.ts, prerequisiti.ts, seme.ts
  strati/            numeri.ts, situazioni.ts, scelte.ts, proprieta.ts, scheda.ts, comandi.ts, salvataggio.ts
  *.cert.test.ts
vitest.cert.config.ts            (la configurazione principale esclude i *.cert.test.ts)
scripts/qa/certificazione.mjs    (ripetizione nel browser)
```

### 2.2 Costruire come la UI

Ogni personaggio è un **copione**: un elenco di azioni come dati, con nomi e non identificatori (`{ a: 'talento', livello: 4, posto: 'class', nome: '…' }`). Lo stesso copione lo esegue il test e lo ripete Playwright.

`sessione.ts` esegue ogni azione in tre passi:

1. chiede l'**elenco offerto** con la stessa funzione del componente e fallisce se il valore non c'è (le `apply*` accettano anche scelte illegali);
2. chiama la stessa trasformazione del componente;
3. passa dalla stessa sequenza di salvataggio della scheda.

Per le voci `E` del §1.3 questo richiede di **estrarre** la logica dal componente in funzioni pure, senza cambiare comportamento, con il componente che le chiama. Alternativa scartata: montare `CharacterSheetPage` con componenti finti (come i quattro `CharacterSheetPage.*.dom.test.tsx`). Quei finti sostituiscono proprio i componenti che contengono la logica (aumenti, abilità, selettore, incantesimi), e montare quelli veri per migliaia di azioni è lento e fragile. Restano utili come pochi test di cablaggio per ogni estrazione.

| Azione | Funzione chiamata | Stato |
|---|---|---|
| salva | `commitCharacterUpdate` (da `CharacterSheetPage.tsx:140-157`) | da estrarre |
| nuovo, apri | `createEmptyCharacter`, `prepareStoredCharacter` | pronte |
| stirpe, background, classe | `apply…Selection` (`characterSelections.ts`) | pronte |
| retaggio e suo talento | da `CharacterSheetPage.tsx:248-292` | da estrarre |
| racket, musa, scelte nel piano | `getFeaturePlanChoices` → `select` | pronte |
| Mente, Truffatore Mistico | da `RogueModal.tsx:272,310` | da estrarre |
| talenti offerti, posto, scelta | filtro da `FeatBrowser.tsx`, posto da `CharacterSheetPage.tsx:407-446`, `applyFeatSelection` | da estrarre + pronta |
| scelte dei talenti | `getFeatPlanChoices` → `select` | pronte |
| togli, svuota | da `CharacterSheetPage.tsx:586-637`, `clearFeatSlotType` | da estrarre + pronta |
| aumenti 1° e 5/10/15/20 | da `AbilityBoostModal`, `LevelUpBoostModal`, pagina | da estrarre |
| abilità iniziali e aumenti | da `SkillTrainingModal`, `SkillIncreaseModal`, pagina | da estrarre |
| Intelligenza, linguaggi, scelte in finestra | `applyIntBonusSkills`, `applyLanguageSlot`; da `CharacterChoiceModal.tsx:245-284` | pronte + da estrarre |
| incantesimi (Bardo) | `spellsPanelState.ts`; filtro e limiti da `SpellsPanel.tsx` | pronte + da estrarre |
| equipaggia | `equipArmorFromInventory` | pronta |
| livello | `changeLevel` + salva | pronte |

Dove la stessa scelta ha due strade, piano e finestra di classe (il racket: `RogueModal.tsx:84-88`), un test le applica entrambe e confronta il risultato.

### 2.3 Generatore a seme fisso

La copertura si **costruisce**, non si spera dal caso: il seme serve solo a sciogliere i pareggi.

1. `piano.ts` lavora **solo sui dati** (livello, tratto, sottoclasse richiesta, prerequisiti letti dal testo con un lettore proprio, non con `prereqValidator`): assegna ogni voce dell'inventario a un posto di un personaggio. Si crea un personaggio alla volta, partendo dalla sottoclasse con più voci scoperte; a ogni posto va la voce ancora scoperta con meno occasioni successive.
2. `sessione.ts` esegue il piano. Se l'app non offre una voce che il piano considera legale, il test è rosso: è un difetto o una regola che manca al piano. Così una voce nascosta per errore non viene semplicemente saltata.
3. Seme: generatore proprio (mulberry32), inventario ordinato per nome, nessun `Math.random` né data. I copioni si rigenerano a ogni esecuzione (un manuale nuovo entra da solo) e si possono scrivere su file per il debug. Si versiona solo il copione per il browser, con un test che resti legale.
4. I posti di abilità e generali vanno prima ai talenti con una scelta, poi ai meno usati. Stirpe e background sono **fissi** nel pilota (Umano, per Ambizione Naturale e Addestramento Generale, e un background neutro): le altre stirpi, i retaggi e i background sono fasi successive. I posti di stirpe si riempiono comunque: un personaggio finito non ha scelte in sospeso.
5. Fuori dal pilota: archetipo libero, Doppia Classe e le altre varianti (fasi successive).

Stima dei personaggi: il limite inferiore dai posti è 11 per il Ladro (111 talenti di classe, 11 posti) e 10 per il Bardo (96 talenti, 10 posti). Il Ladro ne richiede però almeno 16 (5 racket più le 11 dedizioni del Truffatore Mistico); con i prerequisiti **16-20 Ladri e 14-16 Bardi**. Il caso «abilità già addestrata» (§5, punto 6) porta i Ladri a circa 27-31.

### 2.4 Inventario generato dai dati

`inventario.ts` legge: privilegi con `rogue-racket` / `bard-muse` (6 racket, 6 muse), talenti con tratto `rogue` / `bard` (111 e 96), le `ChoiceSet` e le scelte solo nel testo di ciò che viene usato, gli elenchi chiusi delle loro opzioni.

Definizione di «usato» (decisa, §5):

- sottoclasse e talento di classe: preso da almeno un personaggio;
- scelta: ogni casella compare ed è risolta; per gli elenchi **chiusi** (sottoclasse, privilegi, la dedizione concessa dal Truffatore Mistico, in genere fino a 20 opzioni) ogni opzione è presa da qualcuno e dà un salvataggio diverso dalle altre;
- elenchi **aperti** (incantesimi, abilità, armi, talenti a scelta, lingue, divinità, Conoscenze libere): almeno due valori diversi, e l'elenco offerto confrontato per intero nello strato 2;
- le scelte **interne alle dedizioni concesse** (divinità, mistero, stirpe magica, patrono, ordine, eidolon…) non moltiplicano i personaggi: un valore per personaggio, con l'elenco offerto confrontato per intero;
- per ogni concessione «se già addestrato, scegli un'altra» servono **entrambi i casi** (§5, punto 6).

Il test d'inventario è rosso se resta una voce scoperta. Le eccezioni stanno in `src/certificazione/eccezioni.json` (fuori da `atteso/`, che è dell'altra sessione), ognuna con motivo e test positivo, **a cricchetto** come `__reference__/ratchet.ts`: rosso se una voce non è più vera e se il numero di voci supera quello scritto nel test. Una classe certificata ha il file vuoto. File e test sono del lotto L4.
Un file di test che fa da prova positiva deve usare solo `it` e `describe` con titoli letterali; le tabelle `it.each` vanno in file che non fanno da prova.

### 2.5 Proprietà (non servono valori attesi)

| Proprietà | Come |
|---|---|
| Su e giù identico | da 20 a 1 un livello alla volta e ritorno: **tutto il salvataggio** uguale all'originale, non solo i numeri |
| Sceso = costruito | a ogni livello L, i derivati (scheda, pagina 1 di stampa) del PG sceso sono uguali a quelli del PG costruito solo fino a L |
| Salti | 20 → 7 → 14 → 20, come sopra |
| Ordine delle scelte | stesso copione con le azioni di ogni livello permutate (col seme), e «prima porto al 20°, poi scelgo»: stessi derivati. Le dipendenze vere dall'ordine si elencano con la regola |
| Togli e rimetti | ogni talento al 20°: tolto e ripreso, salvataggio identico |
| Ordine delle copie | per i talenti che possono essere concessi: copia manuale prima della fonte e dopo |
| Salva e ricarica | `JSON` andata e ritorno + `prepareStoredCharacter`: uguale; applicato due volte uguale a una; `migrateCharacter` idempotente; esporta/importa |
| Legalità | nessun talento oltre il livello del posto, nessun non ripetibile doppio, nessuna opzione offerta sopra il livello |

I campi che cambiano a ogni salvataggio (`id`, `updatedAt`, identificativi d'istanza) stanno in un **elenco chiuso** `volatili.ts`, ognuno con il motivo; il confronto toglie solo quelli.

### 2.6 I quattro strati

| Strato | Come si legge in un test | Oracolo | Resta al browser |
|---|---|---|---|
| 1. Numeri | `readSheet`, funzioni di `sheetStats`, righe dei Colpi e degli incantesimi, pagine di stampa, a ogni livello | tabella attesa per livello + formule + differenza dichiarata per talento | nulla di numerico |
| 2. Scelte offerte | righe di `buildLevelSections` a ogni livello; zero scelte obbligatorie in sospeso alla fine; elenco di ogni casella | righe e opzioni attese per gli elenchi chiusi; invarianti per quelli aperti | l'aspetto dei selettori |
| 3. Scheda mostrata IT/EN e stampa | pagine di stampa e piano a ogni livello nelle due lingue, opzioni scelte, descrizioni italiane di talenti e azioni dopo la resa delle annotazioni, scheda desktop e mobile, finestre di classe e dettagli montati in `happy-dom` | ogni cosa del copione compare col suo nome. In italiano lo scanner di `testoIt` cerca anche termini inglesi interni a frasi o nomi composti, predicati e unità non convertite. Niente slug, `{`, `@`. Stessa voce = stesso nome, voci diverse = nomi diversi, mostrato = calcolato | impaginazione, testo tagliato, contrasto, fuoco, stampa su carta, dadi 3D |
| 4. Salvataggio | l'oggetto `Character` | schema (nessun dato derivato salvato), proprietà del §2.5, confronto col browser | localStorage vero, cloud, service worker |

**Controlli in più (decisi, §5), tutti generici:**

- **Situazioni.** Su ogni personaggio finito si provano singolarmente condizioni, composizioni, stati di classe, debilitazioni, **ogni effetto che la scheda suggerisce** e le abilità di iniziativa. Per condizioni e spunte si confrontano anche le componenti del danno dei Colpi e degli incantesimi, le CD nei dati di tiro e nei dettagli, i tiri ordinari e quelli con bonus contro un tratto. Si controllano anche la ricaduta sull'emittente delle carte e delle aure con modificatori numerici, il cumulo e le righe doppie. I delta espliciti dell'atteso sono esaustivi. Con «nessuna» devono restare identici valori e insieme delle voci. Dove manca il delta si verificano le variazioni leggibili, i selettori e la coerenza fra scheda e tiro.
- **Ordine e rimozione:** le ultime tre proprietà del §2.5.
- **Nomi e prerequisiti:** unicità dei nomi per voce; prerequisiti di ogni talento contro una lettura indipendente.
- **Giro dei comandi:** sulla scheda montata, ogni pulsante che apre qualcosa si apre e si chiude, due volte e in ordine diverso; il contenuto corrisponde alla voce cliccata e i contatori al piano.

**Dove serve chi non legge il codice.** Se le formule o le differenze per talento le scrive chi scrive il banco leggendo le funzioni, il banco ripete il difetto dei vecchi audit (una lettura del codice che approva il codice). Quindi **tabella, formule e differenze per talento le scrive la sessione dell'atteso**; il banco definisce solo lo schema. Cosa deve contenere:

- per livello: gradi, PF, slot e repertorio, focus, dadi e bonus di classe, righe di scelta previste, privilegi ottenuti;
- formule dei derivati (caratteristiche, competenza, CA, CD);
- per ogni talento di classe e per ogni dedizione concessa dal racket: differenza numerica con e senza (o «nessuna», scritta), abilità addestrate (anche quelle che dipendono da divinità, mistero, ordine o stirpe magica), azioni o righe che aggiunge, scelte che apre;
- per ogni situazione: cosa cambia.

Il confronto «con e senza» con un valore atteso esiste già, per pochi casi, in `ancestryFeatDeltas.test.ts` e `dedications.test.ts` (§1.1): il banco ne riusa la forma per tutti i talenti di classe, e il giro di `classfeats.audit`. I talenti senza regole nei dati (84 del Ladro su 111, 69 del Bardo su 96) hanno di solito differenza numerica «nessuna»: li coprono gli strati 2 e 3 (offerti, scelte, testo e azioni mostrate). Gli effetti che stanno solo nel testo sono quindi il punto in cui l'atteso conta di più.

### 2.7 Salvataggio del browser = salvataggio del test

- Un copione per classe, con **almeno una volta ogni tipo di azione** (lo verifica un test).
- `scripts/qa/certificazione.mjs` lo ripete con i soli comandi dell'interfaccia dal 1° al 20° sulla build di produzione, ricarica la pagina e legge `pf2e-characters`.
- Il test fa lo stesso: salva, passa da `prepareStoredCharacter`, scrive il JSON. Il confronto è **dopo la riapertura da entrambe le parti** (l'apertura migra gli identificativi e salva in silenzio), tolti solo i campi di `volatili.ts`.
- Serve un browser: non è in vitest. Proposta: job CI a mano con `vite preview` e Chromium, da lanciare alla certificazione e quando cambia un file della strada di costruzione. Servono selettori stabili sui comandi (`data-testid`).

### 2.8 Tempi e CI

**Misurato** (CI pubblica, run 49369348384, 2026-12-14): run intero 27,5 min; `levelRoundTrip` 7,2 s per 32 specifiche (circa 25-30 ms per ricalcolo, senza talenti); `referenceCharacters` 4,1 s; `qaFixtures` 17 s; `sweep` 129 s.

**Misurato nel lotto L0** (PC locale, un processo; dettaglio in [cert-l0.md](../report/cert-l0.md)), su un Ladro e un Bardo al 20° con ogni posto talento pieno e molte Dedizioni (caso pesante):

| Voce | A personaggio |
|---|---|
| Costruzione (92-111 azioni) | 14-16 s |
| Proprietà del §2.5 (il togli e rimetti è due terzi) | 38-45 s |
| Situazioni (43 condizioni e gli interruttori) | 3-4 s |
| Stampa, piano e numeri a ogni livello, IT/EN | 5 s |
| Scheda montata a ogni livello, IT/EN, 1440 e 375 (80 montaggi) | 34-39 s (17-22 di solo disegno) |

Un salvataggio costa 23-25 ms (mediana), l'elenco di un posto di classe 200-220 ms, un montaggio della scheda 150-250 ms. L'heap dopo 320 montaggi resta a circa 1,4 GB.

**Intero, a ogni lancio del coordinatore:** job `certificazione` in `ci.yml` con `matrix` a **12 parti** (ognuna calcola tutto il piano, che è solo dati, e costruisce i personaggi `indice % parti`). Stima: per 41-47 personaggi (col caso «già addestrata») 65-85 minuti di CPU qui; 104-137 col runner 1,6 volte più lento (fattore ricavato da un solo file, `levelRoundTrip`, su commit diversi); con circa 1,5 minuti di costo fisso per parte, 10-13 minuti a parte, 19-24 se i controlli non ancora scritti raddoppiano il costo. Il runner (4 core, 16 GB) regge la memoria; vitest divide per file, quindi per usare i 4 core servono più file di test. Nessun personaggio e nessun controllo a campione.

**Scheda montata (proposta):** a ogni livello, in due lingue e due larghezze, sulla vista che si apre: nessuna eccezione da dichiarare. Le altre linguette e finestre le misura L9.

**Regola per L9:** il banco gira senza isolamento, quindi chi monta la scheda rimette nel suo `afterAll` i globali cambiati (riassegnando il valore, non solo il descrittore) e toglie i moduli finti (`vi.doUnmock` e `vi.resetModules`), con un test che lo provi, come `misuraScheda.cert.test.ts`.

**Confronti, cosa si è visto in L0** (L8 li classifica, sui valori risolti di `resolveCompanion` e `readSheet` e non sulle fotografie salvate; le eccezioni si dichiarano in `eccezioni.json`): il confronto va fatto dopo una prima apertura (`_id` diventa slug, si aggiungono liste vuote) e senza la data di creazione. Cambiando l'ordine o togliendo e rimettendo un talento cambiano la posizione scritta in `planChoiceId`, e l'ordine di alcune liste; alcune differenze sono difetti dell'app e altre non sono classificate (elenco in [cert-l0.md](../report/cert-l0.md)).

In locale: solo il test del piano e dell'inventario (solo dati, pochi secondi), da aggiungere a `scripts/test-guardie.mjs`; il banco va elencato in `docs/audit/INVENTARIO-COPERTURA.md`. `check:delegato` non lancia il banco.

## 3. Prova del metodo

Il pilota vale se il banco diventa rosso su almeno l'80% dei bug storici reinseribili (lotto L12). Protocollo, perimetro, elenco e previsione stanno in [prova-metodo.md](prova-metodo.md), che **chi implementa L0-L11 non apre**: i controlli restano classi generiche, non disegnate sui bug.

In sintesi: 60 bug storici nel perimetro. Con i soli strati e proprietà della fase 9 la stima è 32-50%; con tutti i controlli in più, decisi (§5), al massimo 88%: la soglia è alla portata solo nel caso favorevole.

## 4. Lotti di implementazione

Ogni lotto ha al massimo tre voci e i suoi file; due lotti che toccano lo stesso file sono in serie. `CharacterSheetPage.tsx`, `FeatBrowser.tsx` e `SpellsPanel.tsx` sono toccati spesso anche dalle riserve di fix: il coordinatore li programma.

| Lotto | Voci | File | Dipende da |
|---|---|---|---|
| L0 misura | 1) configurazione e `npm run test:cert`; 2) un Ladro e un Bardo al 20° con tutti i talenti, tempi per ricalcolo ed elenco offerto; 3) su di loro un giro completo di proprietà e situazioni, coi tempi | `vitest.cert.config.ts`, `vitest.config.ts`, `package.json`, `src/certificazione/misura.cert.test.ts`, `misuraScheda.cert.test.ts`, `misura/costruzione.ts`, `setup.ts`; `rawFeatsReads.audit.test.ts` (cartella saltata), `importCycles.test.ts` (l'app non importa il banco) | |
| L1 estrazione pagina | 1) `commitCharacterUpdate`; 2) posto e rimozione talento; 3) retaggio e suo talento | `utils/characterUpdate.ts`, `utils/featActions.ts`, `pages/CharacterSheetPage.tsx` | |
| L2 estrazione aumenti e abilità | 1) aumenti al 1° e ai successivi; 2) abilità iniziali e aumenti; 3) scelte di `CharacterChoiceModal` | `utils/boostActions.ts`, `utils/skillActions.ts`, `utils/choiceActions.ts`, le cinque finestre, `CharacterSheetPage.tsx` | L1 |
| L3 estrazione elenchi | 1) talenti offerti per posto; 2) incantesimi offerti e limiti; 3) le due scelte di `RogueModal` | `utils/featOffers.ts`, `utils/spellOffers.ts`, `utils/rogueChoices.ts`, `FeatBrowser.tsx`, `SpellsPanel.tsx`, `RogueModal.tsx` | |
| L4 schema dell'atteso | 1) `atteso.schema.ts`; 2) validazione dei due file contro i JSON delle classi; 3) `eccezioni.json` e il suo test a cricchetto | `src/certificazione/atteso.schema.ts`, `eccezioni.json`, `eccezioni.test.ts` e il test dello schema | accordo con `claude/cert-atteso` |
| L5 piano e inventario | 1) inventario; 2) piano a seme fisso; 3) lettura indipendente dei prerequisiti | `banco/inventario.ts`, `piano.ts`, `prerequisiti.ts`, `seme.ts`, un test, `scripts/test-guardie.mjs`; in `eccezioni.json` solo aggiunte di voci | L4, per le sole aggiunte a `eccezioni.json` |
| L6 sessione | 1) azioni; 2) esecuzione con controllo dell'offerta; 3) test delle due strade del racket (piano e `RogueModal`) | `banco/azioni.ts`, `sessione.ts`, un test | L1, L2, L3, L5 |
| L7 numeri | 1) strato 1; 2) differenza per talento; 3) situazioni | `strati/numeri.ts`, `situazioni.ts`, test | L4, L6, **atteso di `claude/cert-atteso` unito** |
| L8 scelte e proprietà | 1) strato 2; 2) su/giù, salti, ordine; 3) togli/rimetti, copie, ricarica | `strati/scelte.ts`, `proprieta.ts`, `volatili.ts`, test | L4, L6, **atteso di `claude/cert-atteso` unito** |
| L9 scheda | 1) stampa e piano IT/EN; 2) scheda montata e nomi; 3) giro dei comandi | `strati/scheda.ts`, `comandi.ts`, test; in `eccezioni.json` solo aggiunte di voci | L6; L4 per `eccezioni.json` |
| L10 salvataggio e browser | 1) strato 4; 2) copione per il browser; 3) `certificazione.mjs` | `strati/salvataggio.ts`, `scripts/qa/certificazione.mjs`, `data-testid` nei componenti che il copione tocca (pagina, piano, selettori di stirpe, background e classe, finestre) | L8 (usa `volatili.ts`) |
| L11 CI | 1) job a parti e job del browser; 2) `INVENTARIO-COPERTURA.md`, `COMANDI.md`; 3) regola delle fughe (sotto) | `.github/workflows/ci.yml`, `docs/` | L7-L10 |
| L12 prova | 1) patch e testimoni; 2) esecuzione; 3) resoconto con quota e costo per classe | `scripts/cert-prova.mjs`, `docs/certificazione/prova/`, ramo `claude/cert-prova` | L11, sessione che non ha implementato |

Ordine: **L0** → **L1, L3, L4, L5** in parallelo → **L2** → **L6** → **L7, L8, L9** in parallelo → **L10** → **L11** → **L12**.

L10 aggiunge `data-testid` a componenti toccati da L1-L3 e usa l'elenco dei campi volatili di L8: per questo viene dopo.

**Fughe.** Un bug trovato dopo in una classe certificata si segna «fuga» in [BUG-REGISTRO.md](../BUG-REGISTRO.md); chi lo corregge aggiunge nello stesso lotto il controllo del banco che lo avrebbe visto, per **tutte** le classi certificate, e il coordinatore lo verifica in revisione. L11 scrive la regola in `docs/DELEGA.md`.

## 5. Decisioni (coordinatore, 2026-12-14)

1. **«Ogni scelta usata»:** vale la definizione del §2.4 (tutte le opzioni per gli elenchi chiusi, due valori per quelli aperti).
2. **Controlli in più:** S, O, N e C, tutti.
3. **Atteso:** oltre alla tabella della classe contiene formule, differenza per talento e per dedizione, situazioni, opzioni degli elenchi chiusi, prerequisiti e il caso «abilità già addestrata» (girato alla sessione `cert-atteso`).
4. **Scheda montata:** i livelli si decidono dopo L0, con le misure. Se non si monta ogni livello, è un'eccezione dichiarata in `eccezioni.json`, non una scelta silenziosa.
5. **Confronto col browser:** job CI a mano, **obbligatorio prima di ogni deploy e prima di dichiarare certificata una classe**.
6. **Dedizioni concesse dal racket:** dentro il pilota, compreso il caso «abilità già addestrata»: per ogni concessione «se già addestrato, scegli un'altra» l'inventario richiede entrambi i casi (circa 11 Ladri in più).

7. **D1, salvataggio (2026-12-18).** Nel §2.6 il formato attuale ammette i campi dichiarati da `Character`, esclusi i nomi riservati alle viste. Per ogni livello, ogni campo salvato che `recalculateCharacter` produce deve coincidere con il ricalcolo dopo la riapertura. Un derivato errato rende rosso il banco anche quando la scheda lo corregge al caricamento. Nel confronto attraverso l’apertura valgono i volatili del §2.7, la conversione degli ID dei talenti in slug e l’equivalenza fra assenza e lista vuota per `focusSpells`, `rituals`, `signatureSpells` e `heightenedSpells` inizializzate dalla migrazione.

   Solo per la scheda appena creata in Chromium, prima di riaprirla, `completaNuovo` aggiunge i valori iniziali di `migrateCharacter` ai campi assenti. `Sessione` migra già alla creazione, mentre `CharacterSheetPage` crea direttamente il PG. I soli campi ammessi sono `archetypeDedications`, `championData`, `dailyFeatUses`, `restCooldowns`, `spellbook` (oggetti vuoti), `tactics` (liste vuote) e `guardianTaunt` (stato iniziale inattivo). Ogni valore presente deve coincidere.

## 6. Non verificato

- Il progetto è stato scritto senza eseguire test; i tempi del §2.8 sono quelli di L0, in locale. In CI il banco non è ancora girato.
- Le previsioni della [prova del metodo](prova-metodo.md) sono giudizi: nessuna patch è stata scritta.
- Righe e file del §1 vengono da due ricerche di sola lettura; ricontrollati a mano la sequenza di salvataggio, l'apertura, `buildReference`, `levelRoundTrip` e le due scelte di `RogueModal`.
- Il perimetro dei bug ([prova-metodo.md](prova-metodo.md) §2) viene da una ricerca per parole, non da una rilettura di tutto il registro.
