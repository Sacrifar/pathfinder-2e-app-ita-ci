# Revisione PR #788: progetto del banco di certificazione (fase 9)

Documento `docs/certificazione/progetto-banco.md`, ramo `claude/cert-banco`. Il messaggio indicava la punta `6187fd76c`; sul remoto il ramo è a **`b3abc719a`**, che contiene `6187fd76c` più un commit («decisioni del coordinatore sul banco», §5). Ho rivisto **`b3abc719a`**. Merge-base con `lavoro/migliorie-6`: `5613a7a66`, la stessa base dichiarata dal documento; i riferimenti al codice li ho controllati lì. Sola lettura, nessun commit.

## Esito

**Buono come progetto, da correggere in 3 punti prima di partire con i lotti.**
- 0 alte, 3 medie, 6 basse.
- Riferimenti campionati: 30, tutti giusti.
- Inventario: preciso su ciò che elenca, ma manca un pezzo che serve proprio a un requisito (M1).
- Lotti: nessun file con due scrittori in parallelo.
- Protocollo della prova: due modi per alzare la quota senza merito (M2, M3).

## Riferimenti verificati (30 su 30 esistono e fanno ciò che il documento dice)

| Riferimento | Esito |
|---|---|
| `types/character.ts:2207` `createEmptyCharacter`; `prepareStoredCharacter.ts:9` | giusti |
| `characterSelections.ts:22/50/119/170` (stirpe, background, classe, seconda classe) e `:200` (`applyClassSpecializationSelection`, a cui arriva `box.select`) | giusti |
| `featurePlanChoices.ts:71`, `featPlanChoices.ts:248`, `featSelection.ts:266` e `:530`, `prereqValidator.ts:264` | giusti |
| `CharacterSheetPage.tsx:140-157`: `handleCharacterUpdate` = `reconcileDedicationTracking` → `recalculateCharacter` → `updateSpellSlotsForLevel` → `upsertCharacter` | giusto, sequenza esatta |
| `CharacterSheetPage.tsx:248` (`handleSelectHeritage`), `:407` (`handleSelectFeat`), `:586` (`handleRemoveFeat`) | giusti |
| `RogueModal.tsx:84-88` (racket dal piano), `:272` (`mastermindSkill`), `:310` (`eldritchTricksterArchetype`) | giusti; sono le uniche strade per Mente e Truffatore Mistico |
| `useLevelChangeNotice.ts:39` `changeLevel`, `levelSections.ts:229`, `strikeData.ts:385`, `skillTrainingSlots.ts:82` | giusti |
| `qaFixtureBuilder.ts:311`, `choose.ts:9`, `visibleSheet.ts:84`, `backgroundHeritageLib.ts:55`, `readSheet.ts:93`, `buildReference.ts:40` | giusti |
| `scripts/qa/lib.mjs` `setLevel` 90, `seed` 130, `createChar` 140, `setLevelAny` 273 | giusti |
| `levelRoundTrip.test.ts`: scende a 10/5/1 cambiando solo `level` + `recalculateCharacter` | giusto |
| `class` / `classfeats` / `classgrants` / `sweep` `.audit`: zero `expect`, solo rapporto | giusto («nessuna asserzione») |
| CI: `workflow_dispatch` + push su `ci/**`; audit interi tranne K9/K10 a parte; `AUDIT_FULL` mai impostato | giusto |
| Conteggi dai dati: talenti con tratto rogue 111 (84 senza `rules`), bard 96 (69 senza `rules`); 6 racket, 6 muse; Truffatore Mistico 11 archetipi (`ELDRITCH_TRICKSTER_ARCHETYPES`) | giusti |
| `qaFixtures.test.ts` 3511 test | giusto (lanciato oggi in un'altra revisione: 3511, ~19 s) |
| Commit della tabella §3.3 (campione `43c2024d`, `49b73827`, `def936eb3`, `6353a6e2`, `c330a65c`, `769e3206`) | esistono e corrispondono al sintomo |

## Rilievi

### Medie

- **M1. Il requisito «zero eccezioni, oppure un test positivo per ogni eccezione, a cricchetto» non ha un lotto, e l'inventario non vede il cricchetto che esiste già.** §2.4 introduce `src/certificazione/eccezioni.json` «a cricchetto», ma nessun lotto L0-L12 lo elenca fra i suoi file, e nessuno scrive il test che lo fa scendere e mai salire. L'inventario §1.1 omette `src/utils/__reference__/ratchet.ts` (+ `ratchet.test.ts`), il cricchetto delle divergenze note dei personaggi di riferimento (`spec.known`). Omette anche due test che fanno già il confronto «con e senza» **con valori attesi scritti dai manuali**:
  - `ancestryFeatDeltas.test.ts` (talenti generici come delta dichiarato);
  - `dedications.test.ts` (dediche multiclasse con gradi scritti a mano dalle righe del manuale).

  Il §2.6 dice invece che il «con e senza» con valore atteso non c'è (solo `classfeats.audit`). Mancano dall'inventario anche `boundaryLevels.test.ts` (livelli intermedi) e `stacking.test.ts`. Correzione: aggiungere `eccezioni.json` e il suo test a un lotto (naturale in L5, insieme all'inventario), riusando `ratchet.ts`; aggiornare §1.1 e §2.6.
- **M2. Prova del metodo: manca la condizione che il banco sia verde senza patch e che il rosso sia pertinente.** §3.1 dice «una patch alla volta: si lancia tutto il banco, si annota rosso/verde». Così conta come rosso anche:
  - un banco già rosso, o instabile, prima della patch;
  - un rosso causato da un errore qualunque che la patch provoca (eccezione, file che non compila), non dal controllo che dovrebbe vedere il difetto.

  Il punto 5 esclude solo le istantanee. Da aggiungere:
  - prima di ogni patch, banco intero verde sulla stessa punta, con il suo hash nel resoconto;
  - un rosso vale solo se il test che fallisce è un controllo del banco (non un errore di compilazione o di caricamento) e la sua differenza riguarda la voce toccata dal difetto;
  - ogni patch rivista da un'altra sessione contro il commit di correzione (minima e fedele), prima dell'esecuzione.
- **M3. B597 escluso dal perimetro con un motivo circolare.** «Difetto che il perimetro non può far emergere: le sotto-scelte raggiungibili hanno già un filtro di livello più stretto». Ma B597 (registro: le sotto-scelte di Rogue Dedication / Skill Mastery offrivano talenti fino al livello del **PG** e non del posto) è proprio quello che vedono due controlli del §2.5:
  - «prima porto al 20°, poi scelgo» (scelta fatta su un posto basso con il PG al 20°);
  - la proprietà «Legalità: nessuna opzione offerta sopra il livello».

  Togliere dal denominatore un bug perché si pensa che il banco non lo vedrà è lo stesso errore che il punto 5 vieta per le istantanee, cioè una quota gonfiata. Va rimesso fra i 59 (60) e la reintroduzione deve togliere anche il filtro più stretto, se serve a farlo emergere. In generale le esclusioni «non può emergere» vanno decise da chi congela l'elenco, non da chi stima la previsione.

### Basse

- **B1. «Interi a ogni PR, mai a campione» e la scheda montata.** Il punto aperto del §2.8 (scheda montata solo a 1/5/10/15/20 e al livello d'ingresso di ogni talento) e la decisione 4 («i livelli si decidono dopo L0») permettono un campione nello strato 3. Va scritto che, se dopo L0 non si monta ogni livello, è un'eccezione dichiarata nel cricchetto (M1), non una scelta silenziosa.
- **B2. «Fughe».** La fase 9 chiede che ogni bug trovato dopo in una classe certificata aggiunga il controllo mancante per tutte. Nessun lotto e nessuna sezione dice dove si registra una fuga e chi aggiunge il controllo. Una riga in §5 o in L11 basta.
- **B3. Dipendenza dall'atteso.** L7 e L8 dipendono da L4 (schema), ma il loro oracolo sono `atteso/rogue.json` e `bard.json`, scritti dalla sessione `cert-atteso`. La dipendenza esterna va scritta nella colonna «Dipende da» di L7 e L8 (non solo in L4), altrimenti L7 può partire con un atteso vuoto.
- **B4. Doppia strada del racket non assegnata.** §2.2: «dove la stessa scelta ha due strade (racket: piano e `RogueModal.tsx:84-88`) un test le applica entrambe». Nessun lotto lo nomina: L3 estrae solo Mente e Truffatore Mistico. Va messo in L6 o L8.
- **B5. Congelamento senza prova.** §3.1 punto 4 «si congelano prima della prima esecuzione»: fissare il congelamento con un commit (hash nel resoconto) dell'elenco, del perimetro e della previsione, prima del primo lancio. Anche il punto 6 («chi implementa non usa §3») non si può far rispettare finché il §3 sta nello stesso documento che leggono gli implementatori: meglio spostarlo in un file a parte, consegnato solo alla sessione della prova.
- **B6. B379, B380, B383 esclusi perché «il fix non riguarda Ladro o Bardo».** Riguardano il repertorio degli incantatori spontanei (Oracolo, Stregone, Psichico), ma le dedizioni di Oracolo, Stregone e Psichico sono **dentro** il perimetro (Truffatore Mistico), e il Bardo è spontaneo. Va verificato, e scritto in una riga, che il codice corretto non lo usino né il Bardo né le dedizioni; altrimenti tornano nell'elenco.

## Lotti: scrittori e ordine

- `CharacterSheetPage.tsx`: L1 e L2, in serie (L2 dipende da L1). Giusto.
- L3 (`FeatBrowser`, `SpellsPanel`, `RogueModal`) è in parallelo con L1 e non tocca `CharacterSheetPage`: «posto e rimozione» sta in L1. Le cinque finestre di L2 non toccano i file di L3. Nessuna sovrapposizione.
- L0 (`vitest.config.ts`, `package.json`), L5 (`scripts/test-guardie.mjs`), L11 (`ci.yml`, `docs/`): file diversi.
- L7, L8, L9 in parallelo: ciascuno i propri `strati/*`. `volatili.ts` sta solo in L8, e L10 (che lo usa) viene dopo.
- L10 aggiunge `data-testid` a componenti toccati da L1-L3, già finiti a quel punto. Giusto.

L'ordine regge. Restano B3 (atteso esterno per L7/L8) e M1 (`eccezioni.json` senza lotto).

## Requisiti della fase 9 e lotti

| Requisito (OBIETTIVI.md, fase 9) | Lotto | Esito |
|---|---|---|
| Atteso indipendente, confrontato in automatico col JSON della classe | sessione `cert-atteso` + L4 (schema e validazione) | coperto |
| Copertura generata dai dati, seme fisso, proprietà per tutti | L5 (inventario, piano, seme), L8 (proprietà) | coperto |
| Costruiti come la UI + un personaggio nel browser con lo stesso salvataggio | L1-L3 (estrazioni), L6 (sessione), L10 (browser) | coperto |
| Quattro strati | L7 (numeri), L8 (scelte), L9 (scheda e stampa), L10 (salvataggio) | coperto |
| Zero eccezioni o test positivo a cricchetto | nessuno | **manca** (M1) |
| Interi a ogni PR, mai a campione; fughe | L11 (job a parti) | coperto, salvo B1 e B2 |
| Pilota: prova sui bug storici ≥ 80%, costo per classe | L12 | coperto, protocollo da rafforzare (M2, M3, B5) |

## Comandi eseguiti

Solo letture con git (`git show`, `git grep`, `git log`) e un conteggio con node sui JSON di `src/data/pf2e`. Nessun test lanciato: è un documento.
