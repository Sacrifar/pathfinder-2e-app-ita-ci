# Concessioni di abilità: residui di #772 e #775

## Esito

Fatto. [PR #776](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/776) in bozza, ramo `claude/fix-concessioni-residui`, sopra la punta `98a5cafbf` della #775 (da cui dipende). Commit del codice: `b9d17c455`.

| Voce | Esito |
| --- | --- |
| 1. B825, Investigatore | corretta |
| 2. B826, Maresciallo e Captivator | corretta |
| 3. B827, incantesimi innati draconici | corretta |
| 4. R6, vincolo dei lignaggi del Sangue di Drago | corretto sulle due caselle dell'esemplare |
| 5. Finestra dell'Oracolo, seconda classe | **non riprodotta**: nessuna modifica al codice, resta il test di guardia |
| 6. Commento di `judgingGroup` | corretto |

Casi nuovi: 78 (75 in `concessioniResidui.test.ts`, 3 per la finestra dell'Oracolo); 50 visti rossi.

## Secondo giro: elenco chiuso del giro completo (16 voci)

15 vere e corrette; di G2 è falsa la premessa, ma lo scenario si riproduce per un limite più largo che resta aperto. G1-G12 sono di Gemini, R1-R4 del revisore. Classe A = vera, corretta.

| Voce | Vera? | Prova | Classe | Esito |
| --- | --- | --- | --- | --- |
| R1 + G1, esemplare vietato usato sulla scheda | vera | 4 casi rossi in `concessioniResidui.test.ts` da riga 432 (Arcana addestrata, tradizione arcana) | A | un solo lettore, `bloodlineSkills.ts:108` (classe) e `:121` (Dedizione); lo usano abilità, tradizione, Colpi Incantati, Doni, Discepolo del Drago e finestra |
| G2, lignaggio di un retaggio perduto | **premessa falsa, scenario vero** | il talento non diventa mai invalido (`isAncestryFeatInvalid` conta solo i tratti di stirpe, mai `dragonblood`), quindi dopo il cambio di retaggio vincola ancora; `concessioniResidui.test.ts:477` lo fotografa | — | non corretto: la causa è più larga, c'era già ed è fuori elenco («Visto di passaggio» 5); commento in `bloodlineSkills.ts:89` |
| G3, `sorcererExemplar` residuo sugli innati | vera | 4 casi rossi: senza Dedizione, Doppia Classe spenta, stirpe non draconica (prima e seconda classe) | A | `innateSpellSources.ts:333` (`classExemplarCounts`) |
| G4, Maresciallo e Captivator nel gruppo 0 | vera | rosso: Dual Studies dopo il talento, il menu offriva solo «addestrato» | A | `readsRank` in `featSkillGrants.ts:72,180-181,306` |
| G5, Crossblooded Evolution senza vincolo | vera | 5 casi rossi | A | `featurePlanChoices.ts:498` e `sorcererCrossblood.ts` (`getSecondaryExemplar`) |
| G6, test di B826 che maschera G4 | vera | il vecchio `?? offered[0]` restava verde col difetto | A | il test pretende la voce esatta, nei due ordini, anche con Dual Studies |
| G7, test R6 senza effetti sulla scheda | vera | il vecchio caso era verde con R1 presente | A | casi su abilità, tradizione, Doni, innati |
| G8, `localStorage` lasciato dal test | vera | lettura: `afterEach` non puliva, con `isolate: false`; nessun rosso possibile nel solo file | A | `localStorage.clear()` in `afterEach` |
| G9, `if (button)` | vera | il menu c'è in tutti e due i casi in Doppia Classe: ora è asserito | A | `skillsShown(c, menu)` |
| G10, test dell'Investigatore fuori posto e doppio | vera | stesso caso in `concessioniResidui.test.ts` (B825) | A | tolto |
| G11, Velo Draconico al 5° | vera | `draconic-veil.json`: livello 13 | A | livello 13; soglia della Dedizione a 13/14 |
| G12, refuso | vera | lettura | A | «si risceglie» |
| R2, «Diplomacy» due volte | vera | `activeRules.ts` (ora riga 1284) leggeva `skill:x:rank:N` come «almeno N»; rossi su 4 talenti | A | confronto esatto solo nel menu a due gradi (vedi sotto) |
| R3, abilità in più «non attiva» | vera | 6 casi rossi | A | migrazione in `types/character.ts:2528` (`FORMER_SKILL_BOXES`) |
| R4, «contrario» non esatto nel report | vera | rilievo del revisore, confermato: l'esperto non è offerto a chi non è addestrato | A | frase corretta in «Visto di passaggio» 1 |

### R2: perché il confronto esatto solo nel menu

Quella riga serve anche regole scritte a mano che vogliono «almeno N» (`not skill:x:rank:1` = non addestrato, in `errataSystem.ts` e `allyBuffCatalog.ts`): cambiarla per tutti darebbe a un esperto il bonus da non addestrato. Il confronto esatto è un flag (`exactSkillRank`) acceso solo dove il menu offre la stessa abilità a due gradi (`featPlanChoices.ts`). Talenti toccati e provati: Maresciallo, Captivator, Guerrilla, Aldori Duelist. Lesser e Greater Augmentation passano dallo stesso filtro e non sono stati provati.

- Una casella senza più nessuna voce da offrire e senza scelta salvata sparisce.
- Una scelta salvata che ormai non dà niente («addestrato» a chi lo era già) resta nella casella, marcata «(non attiva)»: così le due voci non hanno lo stesso nome.

### Cambiano numeri su schede esistenti (in più rispetto al primo giro)

- Esemplare vietato: l'abilità e i Doni dell'esemplare spariscono finché non lo si risceglie; la tradizione degli incantesimi passa a quella del lignaggio, l'unica possibile.
- Innati draconici: un `sorcererExemplar` rimasto da una classe o stirpe non più attiva non conta.
- Maresciallo e Captivator: l'abilità in più salvata viene tolta al caricamento; allo stesso livello di un talento che addestra la stessa abilità, il menu offre «esperto».
- Con un lignaggio e nessun esemplare scelto, la tradizione degli incantesimi (Stregone o Dedizione) è quella del lignaggio e non più l'arcana predefinita.

### Decisioni del secondo giro

- **Tradizione con esemplare vietato o non scelto**: segue il lignaggio (l'unica possibile), non l'arcana predefinita che il revisore descriveva. Abilità dell'esemplare e Doni restano «non scelto».
- **R2**: fuori dal menu a due gradi `rank:N` resta «almeno N», anche per le regole di Foundry con `rank:1` di Shieldmarshal, Zephyr Guard e Pactbinder.
- **Voce spenta**: resta come valore della casella con l'etichetta «(non attiva)», non come `stalePick`. L'etichetta del talento sulla scheda non cambia.

### File fuori dall'elenco del brief precedente

Per R1/G1 («così piano, scheda, abilità, tradizione, Colpi Incantati e innati concordano») e G5 ho sostituito la lettura diretta in `spellcastingInitializer.ts`, `sorcererBloodlineSpells.ts`, `dragonDisciple.ts`, `SorcererModal.tsx` e `sorcererCrossblood.ts`: sono i lettori che la voce nomina.

### Comandi e prove del secondo giro

- `concessioniResidui.test.ts`: 103 casi verdi. Prima delle correzioni 29 erano rossi per un difetto vero (il giro ne contava 31, con un'attesa sbagliata del test dell'Oracolo e il caso G2 poi capovolto).
- 203 file di test dell'area (stirpi, esemplare, concessioni, talenti citati, guardie degli import), a blocchi con `maxForks=2`: al primo giro 1 rosso (`featLevelReaders.audit`: il nuovo lettore del lignaggio usava `getActiveFeats`), corretto passando a `getEffectiveFeats`; ripetuti sullo stato finale, 3.834 su 3.834.
- `npx tsc -b` pulito, `eslint` sui file toccati pulito.
- Guasti messi apposta e poi tolti, tutti presi: lettore che ignora il lignaggio (4 rossi), tradizione senza ripiego (1), campo residuo contato (4), Maresciallo nel gruppo 0 (1), Crossblooded senza vincolo (1), menu con «almeno N» (10), `_id` del Captivator fuori dalla migrazione (1), voce spenta senza marca (1), casella della Dedizione senza nota (1), menu dell'Oracolo non trovato (2).
- Unito `origin/claude/fix-concessioni-preesistenti` (`3b80c2fb9`), poi `origin/lavoro/migliorie-6` (`821865f6f`, con la #775 unita: rispetto al branch cambia solo `docs/HANDOFF.md`).
- Non eseguiti: suite completa, audit (`sceltaTalenti.known.ts` può chiedere una nuova base), `test:guardie`, `test:isolated`, build, browser. Per R2 non ho letto il manuale: la regola viene dalle description JSON dei quattro talenti.

## File e comportamento

- `src/data/featSkillGrants.ts`: concessione curata per la Dedizione dell'Investigatore (Società, con la sostitutiva se già addestrata, poi una casella libera sempre) e concessioni senza passi per Maresciallo e Captivator.
- `src/utils/featSkillEffects.ts`: tolta l'eccezione dell'Investigatore in `hasConditionalSkillPicks`.
- `src/data/innateSpellSources.ts`: la tradizione draconica degli innati viene da lignaggio, poi esemplare della Dedizione (non Stregone), poi campo della classe; nuovo `getDragonbloodLineageTradition`; contano solo i talenti fino al livello del personaggio.
- `src/utils/featurePlanChoices.ts`, `src/utils/featPlanChoices.ts`: con un lignaggio del Sangue di Drago la casella dell'esemplare (classe, seconda classe, Dedizione) offre solo la sua tradizione; un valore salvato che la regola vieta resta salvato, con la casella vuota e la nota «Salvato: …, non valido per questo retaggio».
- `src/utils/recalcAbilitiesSkills.ts`: solo il commento.
- `src/utils/concessioniPreesistenti.test.ts`: la guardia delle Dedizioni senza concessione curata passa da 20 a 17 nomi (Captivator, Investigatore e Maresciallo ora sono curate); i casi dell'Investigatore sulle caselle «sostitutive» sono in `concessioniResidui.test.ts`.
- `docs/BUG-REGISTRO.md`: B825, B826, B827 chiusi.

Frasi delle description implementate:

- Investigator Dedication: «You become trained in Society and another skill of your choice; if you were already trained in Society, you become trained in an additional skill».
- Marshal e Captivator Dedication: «trained in that skill or become an expert if you were already trained».
- Talenti di lignaggio: «If you choose a draconic exemplar, you must choose an arcane dragon» (e così per divine, occult, primal). Manuale .txt di Player Core 2 e JSON coincidono.

## Comandi eseguiti

| Comando | Risultato |
| --- | --- |
| `vitest run` su 128 file che citano le voci toccate, `maxForks=2` | 127 verdi, 1 rosso atteso (`concessioniPreesistenti`, 2 casi sul vecchio comportamento, poi riscritti sulla regola) |
| `vitest run` dei tre file di test delle concessioni | 246 su 246; dopo i 3 casi sugli alias, `concessioniResidui` 75 su 75 |
| `npx tsc -b` | pulito |
| `npm run lint` | 0 errori, 60 avvisi, nessuno nei file toccati |
| `test:guardie` | non eseguito: il brief lo riserva alla CI (come suite completa, audit, `check:delegato`, build) |

Dopo l'ultima modifica: `tsc -b` e `eslint` sui file toccati puliti, `bugRegistryAreas.test.ts` verde.

### Revisione ostile (guasti introdotti e poi tolti)

| Guasto | Test diventati rossi |
| --- | --- |
| ordine dei due passi dell'Investigatore invertito | 1 |
| filtro del livello tolto dai talenti letti per l'esemplare | 4 |
| esemplare della Dedizione non scelto che ricade sul campo di classe | 1 |
| filtro del lignaggio tolto dalla casella di classe | 8 |
| concessione dell'Investigatore tolta | 13 |
| `ClassModalHost` che passa il personaggio invece della proiezione della seconda classe | 2 |

Schede costruite per rompere la correzione: Dandy (addestra Società) nello stesso livello dell'Investigatore, nei due ordini; «Società» salvata nella casella libera; scheda salvata dall'analizzatore vecchio con un'abilità in più sul Maresciallo; `sorcererExemplar` rimasto su un Guerriero con la Dedizione; lignaggio sopra il livello del personaggio.

## Checklist

| Riga | | Nota |
| --- | --- | --- |
| 1. Rosso prima del fix | sì | 50 casi su 78; gli altri sono guardie di ciò che non deve cambiare |
| 2. Stringhe EN e IT | n.a. | nessuna chiave nuova: si riusa `featChoice.staleHeritage` |
| 3. Niente nomi inglesi in italiano | sì | le etichette passano da `t('traditions.*')` |
| 4. Slug e `_id` | sì | Investigatore, Dedizione dello Stregone, lignaggi |
| 5. Livello | sì | abbassato e rialzato, lignaggio sopra il livello |
| 6. Righe inerti nel pannello | n.a. | pannello non toccato |
| 7. Dati calcolati nell'inventario | n.a. | nessun dato salvato nuovo |
| 8. Desktop e mobile | sì | cambiano solo dati del piano e della scheda, letti da entrambi; da guardare nel browser |
| 9. Doppia applicazione | sì | le concessioni curate spengono l'analisi del testo; test sulle etichette «non attiva» |
| 10. Report uguale al codice | sì | conteggi dalle uscite dei comandi |
| 11. Regola dal manuale | parziale | frasi qui sopra; pagina non riportata |
| 12. Advisor | sì | vedi «Advisor» |
| 13. Estensione ad altri oggetti | n.a. | solo i talenti nominati |
| 14. Test di tutta l'area | sì | 128 file |
| 15. Tutte le strade del dato | sì | secondo giro: l'esemplare della classe e della Dedizione passa da un solo lettore |
| 16. Collisioni e doppioni | sì | gli id delle caselle dell'Investigatore passano a `grantPick_N`, letti per posizione anche dalle schede di prima |

## Test visti rossi prima del fix

`src/utils/concessioniResidui.test.ts`: 46 dei primi 70 casi rossi sul codice di base. Dei 5 aggiunti dopo, rossi togliendo le concessioni i 2 «Dandy» e 2 dei 3 sugli alias delle schede vecchie (quello del Captivator è verde anche senza: è una guardia). Per voce:

- B825 › «Società non addestrata: Società più una casella libera, che non la offre»
- B826 › «già addestrato in […]: nessuna abilità in più»
- B827 › «esemplare …: Velo Draconico e Forma del Drago, senza casella «tradizione»»
- R6 › «lignaggio …: offre solo la sua tradizione»

`OracleModal.secondaClasse.dom.test.tsx` è verde anche sulla base (voce 5 non riprodotta).

**Altri lettori controllati:** `featChoiceDisplay.ts` (etichette «non attiva»), `recalcAbilitiesSkills.ts` (ordine dei talenti dello stesso livello), `bespellStrikes.ts`, `bloodlineSkills.ts`, `dedicationSpellcasting.ts`, `spellcastingInitializer.ts`, `dragonDisciple.ts`, `SorcererModal.tsx`, `sorcererBloodlineSpells.ts`.

## Non verificato

- niente browser: le ricette sotto non sono state eseguite. Sulle stesse fixture ho simulato con le funzioni del piano le ricette 1, 2, 5 e 6, e controllato i prerequisiti delle 3 e 4;
- suite completa, audit, `test:guardie`, `test:isolated`, build: alla CI. `innateSpellSources.ts` ora importa da `utils/bloodlineSkills` (verdi qui `importCycles` e `moduleInitOrder`); gli audit in `src/audit/` nominano le tre Dedizioni e `sceltaTalenti.known.ts` potrebbe richiedere una nuova base;
- AoN: le pagine dei talenti di lignaggio non si sono caricate. La regola viene dal manuale .txt e dal JSON, che coincidono;
- la skill `diagnosing-bugs`, chiesta dal brief, non è stata usata: ogni difetto è stato riprodotto con un test rosso prima della correzione;
- la pagina del manuale per i talenti di lignaggio.

## Da ricontrollare nel browser

Tutte a 1440 e 375, in italiano e in inglese. Le fixture stanno in `scripts/qa/fixtures`. Il selettore non lascia prendere un talento con i prerequisiti mancanti: le fixture sono scelte per soddisfarli.

1. **Investigatore, Società non addestrata.** `I4d-sprite-kirakor-L5` (Intelligenza 14): nel piano, talento di classe del 2° livello, scegli «Dedizione dell'Investigatore». Atteso: Società addestrata e **una** casella di abilità, che non elenca Società; l'abilità scelta diventa addestrata.
2. **Investigatore, Società già addestrata.** Stessa scheda: togli il talento, addestra Società con una delle abilità iniziali del builder, riprendilo. Atteso: **due** caselle, nessuna offre Società né ciò che l'altra ha preso.
3. **Maresciallo già addestrato.** `BP4-guerriero-senza-talento-L5`: addestra Diplomazia tra le abilità iniziali, poi al 2° livello prendi «Dedizione del Maresciallo». Atteso: solo la scelta del talento, nessuna casella in più; scegliendo la voce «esperto» Diplomazia diventa esperta. Nel menu c'è una sola voce «Diplomazia».
4. **Captivator già addestrato.** `DCP8-evocatore-psicopompo-L5` (Carisma 19): addestra Raggiro tra le abilità iniziali, poi al 2° livello prendi «Dedizione dell'Ammaliatore». Atteso: come al punto 3, su Raggiro, più le scelte dei trucchetti.
5. **Lignaggio, seconda classe.** `DC3-mago-stregone-aberrante-L5`: cambia la stirpe dello Stregone in draconica e scegli l'esemplare «Arcano»; poi retaggio «Sangue di Drago» e talento di stirpe di 1° «Sangue di Drago Primordiale». Atteso: la casella dell'esemplare offre solo «Primordiale», è vuota e dice «Salvato: Arcano, non valido per questo retaggio».
6. **Innati con l'esemplare della Dedizione.** `DCP16-evocatore-drago-L17`: retaggio «Sangue di Drago», talento di stirpe del 17° «Forma del Drago», talento di classe del 2° «Dedizione dello Stregone», stirpe draconica, esemplare «Primordiale». Atteso: Forma del Drago (incantesimo innato) è primordiale e il piano non chiede la tradizione per quel talento; cambiando esemplare in «Arcano» la tradizione segue.
7. **Oracolo seconda classe** (guardia). `DC3-…`: cambia la seconda classe in Oracolo, mistero della Conoscenza, scrivi la Sapienza. Atteso: la finestra dell'Oracolo mostra Occultismo e quella Sapienza.

## Visto di passaggio

Non corretti, fuori dalle 6 voci.

1. Maresciallo e Captivator, a chi è già addestrato: la scelta del talento elenca due voci identiche (per esempio «Diplomacy» due volte, valori `…-trained` e `…-expert`, perché i predicati sul grado non filtrano). Scegliendo la prima resta addestrato, mentre la regola dà esperto. A chi non è addestrato la voce «esperto» invece non è offerta dal menu. (Corretto nel secondo giro, R2.)
2. (Corretto nel secondo giro, R1/G1.)
3. (Corretto nel secondo giro, R3.)
4. Menu a due gradi: una voce «esperto» salvata quando poi l'abilità non è più addestrata dà comunque esperto e compare accanto ad «addestrato» con lo stesso nome. C'era già.
5. I talenti dei retaggi versatili (Sangue di Drago compreso) non sono mai segnati invalidi quando si cambia retaggio (`isAncestryFeatInvalid` guarda solo i tratti di stirpe).

## Decisioni

- Il vincolo del lignaggio vale anche per l'esemplare dello Stregone: la frase dice «se scegli un esemplare draconico», senza distinguere, e nessuna fonte le separa.
- Un valore salvato vietato non si cancella: casella vuota con la nota (invariante del builder).
- Negli innati il lignaggio vince su qualunque esemplare.
- **Cambiano numeri su schede esistenti**, per regola: l'esemplare della Dedizione ora prevale sulla tradizione scelta a mano per gli innati draconici; l'abilità in più di Maresciallo e Captivator smette di addestrare; all'Investigatore non addestrato in Società conta una sola abilità libera salvata.
- Se Società diventa addestrata dopo una scelta, il valore salvato si legge nella prima casella (quella sostitutiva) e la seconda si apre vuota: le due sono entrambe libere, l'effetto è lo stesso.
- Voce 5: nessuna modifica; `ClassModalHost` passa già la proiezione sulla seconda classe.

## Advisor

Due consultazioni.

1. Prima dell'approccio: ha orientato l'ordine del lavoro (regole e casi limite, test rossi per voce, poi correzioni).
2. Prima della consegna: controllo dell'opzione offerta dentro gli helper dei test; casi con gli alias in `choiceMap` delle schede vecchie; ricette QA rifatte perché nelle fixture i prerequisiti non erano soddisfatti; «Non verificato» completato. Controllata anche la nota su `slots[slots.length - 1]` in `addSorcererExemplar`: `add` aggiunge sempre una casella.

## Regole e casi limite

Scritte prima del codice. I test stanno in `src/utils/concessioniResidui.test.ts` (voci 1-4) e `src/components/desktop/OracleModal.secondaClasse.dom.test.tsx` (voce 5).

### 1. Dedizione dell'Investigatore (B825)

Description: diventi addestrato in Società e in un'altra abilità a scelta; se eri già addestrato in Società, ne ottieni invece una in più. Quindi: una casella libera sempre, più la sostitutiva solo se Società era già addestrata sulla scheda senza il talento, al suo livello.

| Caso | Stato | Atteso |
| --- | --- | --- |
| Società non addestrata | | Società + una casella libera, che non offre Società |
| Società già addestrata (livello 1) | | due caselle, nessuna offre Società né l'abilità dell'altra |
| Società presa dopo la Dedizione (incremento al 3°) | | una casella sola: non era «già addestrata» |
| Società non addestrata, due abilità salvate (JSON alterato) | | vale solo la casella libera; la seconda è «non attiva» |
| scheda salvata prima del fix | sostitutiva scelta con Società addestrata | resta nella casella libera; la seconda si apre vuota |
| Società addestrata tolta e rimessa | | la seconda casella sparisce e torna, la scelta non si cancella |
| livello abbassato e rialzato, ricarica | | niente sotto la Dedizione, di nuovo tutto sopra |
| talento tolto e rimesso | | caselle vuote, niente sulla scheda |
| Archetipo Gratuito + Doppia Classe | | come sopra |
| piano contro scheda | | ogni casella piena alza la sua abilità; nessun conteggio doppio |
| talento salvato come `_id` | | come lo slug |

### 2. Maresciallo e Captivator (B826)

Description: «trained in that skill or become an expert if you were already trained». Non c'è nessuna abilità in più: la scelta è quella del talento, e la concessione curata non ha passi.

| Caso | Stato | Atteso |
| --- | --- | --- |
| già addestrato nell'abilità, o in entrambe | | nessuna casella in più; si sceglie «esperto» |
| non addestrato | | nessuna casella in più |
| scheda salvata prima del fix con l'abilità in più | | non addestra; tolta al caricamento (secondo giro, R3) |
| Captivator: i due trucchetti | | restano trucchetti, non diventano abilità; né il piano né le etichette li trattano da scelte di concessione |
| livello abbassato e rialzato, ricarica, tolto e rimesso | | l'abilità scelta va e torna |
| un talento dello stesso livello che dà la stessa abilità | nei due ordini | piano e scheda d'accordo, grado esperto |

### 3 e 4. Esemplare draconico della Dedizione, incantesimi innati e retaggio sangue di drago (B827, R6)

Description (Player Core 2 .txt e JSON, identici): i talenti di lignaggio del Sangue di Drago dicono «If you choose a draconic exemplar, you must choose an arcane/divine/occult/primal dragon». Gli incantesimi innati draconici hanno la tradizione del tuo esemplare.

Tradizione degli innati draconici, in ordine: talento di lignaggio; esemplare della classe Stregone; esemplare sul talento della Dedizione (non Stregone); scelta manuale.

| Caso | Stato | Atteso |
| --- | --- | --- |
| ognuno dei quattro esemplari sulla Dedizione | Velo Draconico, Forma del Drago | quella tradizione |
| esemplare della Dedizione non scelto | | scelta manuale, come prima |
| esemplare cambiato / stirpe cambiata e ripresa | | segue; senza stirpe draconica non conta |
| Dedizione tolta e rimessa, livello sotto la Dedizione | | non conta; torna col livello |
| Dedizione salvata come slug o `_id` | | conta |
| classe Stregone, prima o seconda | | vale l'esemplare della classe, non quello del talento |
| `sorcererExemplar` rimasto su un non Stregone con la Dedizione | | non conta |
| `sorcererExemplar` senza Dedizione né classe (schede e test esistenti) | | come prima; con una classe che non è Stregone draconico non conta (secondo giro, G3) |
| talento di lignaggio | con esemplare diverso salvato | vince il lignaggio |
| scheda con scelta manuale salvata, poi esemplare della Dedizione | | vince l'esemplare; la scelta resta salvata |
| Archetipo Gratuito spento, talento inattivo | | non conta |
| piano contro scheda | | con l'esemplare nessuna casella «tradizione» |
| casella della classe con lignaggio | prima e seconda classe | offre solo la sua tradizione |
| casella della Dedizione con lignaggio | | offre solo la sua tradizione |
| valore salvato che il lignaggio vieta | scheda di prima | resta salvato; casella vuota con la nota; si può riscegliere |
| lignaggio tolto, o sopra il livello | | tornano le quattro opzioni |
| genio ed elemento (classe) | con lignaggio | nessun filtro |

### 5. Finestra dell'Oracolo, seconda classe

La finestra della seconda classe si apre sulla proiezione `secondaryClassModalView`: prima si riproduce.

| Caso | Atteso |
| --- | --- |
| Guerriero/Oracolo, mistero della Conoscenza, Lore scritta | mistero, Occultismo e la Lore |
| Oracolo prima classe | come prima |
| Stregone/Oracolo (due incantatori) | il mistero della seconda classe |

### 6. Commento di `judgingGroup`

Solo commento, scritto sul codice finale.
