# Forme da talento, lotto 2 (branch `claude/fix-forme-talenti-2`)

Nato sulla #695; la #695 e la sessione degli oggetti (`claude/fix-oggetti-forme`) sono già in `lavoro/migliorie-6`, unito qui in 6ca5e7a36.

Conflitti risolti tenendo entrambe le parti:
- `activateBattleForm`: `grantedBy` e `tempHp` dell'oggetto; con statistiche proprie i PF temporanei restano 0.
- Linguetta: fonte, frequenza e blocco «serve la Furia», più il selettore e le note dell'oggetto; il valore dei PF temporanei usa `grantedTempHp`.
- i18n: «Talento o retaggio» al posto di «Talento».
- Guardie: entrambe registrate.

## Esito

Fatte tutte le voci del brief:

- **Fonte salvata.** La forma ricorda il talento o il retaggio che la concede.
- **Volpe dei kitsune.**
- **Frequenza nella linguetta.**
- **Guardia** dei talenti che citano una forma.
- **Animal Shape** con la forma scelta nel piano.
- **Animal Rage** e **Dragon Transformation** con le loro statistiche.

Il testo dell'effetto di Rampaging Form non è stato corretto, perché non compare a schermo (vedi sotto).

## Commit

| Commit | Voce |
|---|---|
| 22e24b0fb | Fonte della forma salvata (`grantedBy`), volpe dei kitsune, frequenza nella linguetta |
| 4ebb87b6a | Animal Shape: forma scelta una volta sul talento e mostrata nel piano |
| 63100606a | Furia Animale con statistiche proprie; guardia dei talenti che citano una forma |
| 625efef9c | Trasformazione in Drago |
| 4cfc9a52c | Fixture FT7 e FT8, README delle fixture, MAPPA-APP, questo report |
| (dopo) | Il riposo lungo chiude la forma di furia; test DOM della Furia Draconica |
| 6ca5e7a36 | Unione di `lavoro/migliorie-6` |

## Comportamento

### Fonte della forma

`BattleFormSelection` e `BattleFormState` hanno `grantedBy`, il nome inglese del talento o del retaggio. Il campo è opzionale: gli stati salvati prima restano validi e `sanitizeBattleFormState` lo conserva.

Dove si usa:
- La linguetta lo salva quando la fonte è «Talento o retaggio».
- La vista filtra le voci di `featBattleForms.ts` per quel talento. Rat Form e Critter Shape danno la stessa forma di Parassita al 1°, ma con regole diverse.
- L'intestazione della forma attiva mostra il nome tradotto (es. «Kitsune dei Campi Oscuri») al posto di «Talento».

L'etichetta della fonte è diventata «Talento o retaggio» (EN «Feat or heritage»).

### Volpe dei kitsune

`HERITAGE_BATTLE_FORMS` dà a Dark Fields Kitsune ed Earthly Wilds Kitsune la Forma di Parassita al 1° rango, senza scadenza: è il Cambiare Forma dell'ascendenza. Gli altri retaggi kitsune non parlano delle statistiche della volpe e restano senza linguetta.

### Frequenza

`getBattleFormFrequency` restituisce solo un promemoria, senza contatore:
- **Talento:** usa `system.frequency`, con l'intervallo accorciato da `featFrequencyOverride`. Rampaging Form non ha la frequenza nei dati, ma il testo dice «una volta al giorno»: è scritta a mano.
- **Incantesimo innato con il nome della forma:** usa gli usi al giorno o `itemFrequency`.

Nella linguetta compare la riga «Da: … · Frequenza: …» prima di Attiva, e «Frequenza: …» nella forma attiva.

### Animal Shape

La scelta è un ChoiceSet `animalShapeForm` in `FEAT_SUPPLEMENT_RULES['animal-shape']`. Nel piano appare come scelta in sospeso:
- titolo IT «Assumere Forma Animale: incantesimo di forma (scelta definitiva)»;
- opzioni con i nomi degli incantesimi di `spells.it.json`.

Le voci di Animal Shape hanno `pick`: con la scelta fatta resta una sola famiglia, senza scelta restano tutte e quattro. **Requisito nuovo rispetto al lotto 1**, dove le quattro famiglie restavano sempre: i test del lotto 1 valgono ancora perché coprono il caso senza scelta.

### Animal Rage

Apre Forma Animale al 3° rango con la variante dell'animale dell'istinto (lupo → Canide).

- **Si usa solo in Furia.** Fuori dalla Furia il pulsante Attiva è spento, con l'avviso «Capacità di furia: per usarla devi essere in Furia.».
- **Finisce con la Furia.** `stopRaging` prima chiude la forma, poi toglie i PF della Furia. Player Core 2: le capacità con il tratto rage finiscono da sole quando finisce la Furia. Valgono anche la fine dei 10 round (`tickRage` chiama `stopRaging`) e il riposo lungo, che toglie la Furia senza `stopRaging`: in `RestModal` ora chiude anche la forma di furia, mentre le altre forme restano come prima.
- **Statistiche proprie:**
  - CA propria sempre, anche se più bassa di quella della forma;
  - niente abilità, Colpi o PF temporanei della forma;
  - restano taglia, Velocità, sensi e tratti;
  - avviso «Usi le tue statistiche…»: i Colpi sono quelli della Furia Bestiale, nel pannello Armi;
  - se l'animale è la rana, nota sulla lingua con portata 4,5 m.
- **Codice.** `deactivateBattleForm` e il nuovo `isRageBattleForm` stanno in `battleFormEnd.ts`, un modulo foglia: con l'import diretto si chiudeva un ciclo `battleForms → formulaEvaluator → conditionModifiers → barbarianRage`. `battleFormState.ts` li riesporta, quindi gli import esistenti non cambiano.

### Dragon Transformation

Apre Forma di Drago al 6° rango. La scelta del drago è limitata a `barbarianInstinctChoice.dragonType`; senza tipo scelto restano tutti i draghi.

- **CA e attacco propri**, sempre.
- **Danno della Furia** sui Colpi: dimezzato sugli agili. Con la Furia Draconica attiva ha il tipo del soffio e diventa un addendo a parte (es. +16 fuoco).
- **PF temporanei sommati** a quelli della Furia (`tempHpStacked` nello stato). Quando la forma finisce toglie solo i suoi 10, senza scendere sotto zero; i danni presi si contano prima sulla parte della Furia.
- **Al 18° livello:** volo +20 piedi, bonus ai danni dei Colpi a 12, nota «+14 ai danni del Soffio di Drago».
- **Nota sul Soffio di Drago** con la CD di classe (`calculateClassDCWithConditions`, Forza).
- **Furia:** come Animal Rage, si usa solo in Furia e finisce con la Furia.
- **Frequenza** «una volta ogni 10 minuti», dai dati.

### Guardia

`src/utils/battleFormFeatCoverage.test.ts` è registrata in `scripts/test-guardie.mjs`. Scorre i talenti che citano una famiglia del catalogo, cioè con `@UUID[...spells-srd.Item.<famiglia>]` nella description o con il nome di una famiglia.

Ogni talento deve rientrare in uno di questi casi:
- apre la linguetta con il solo talento;
- è un talento del Druido che la Forma Selvaggia offre;
- sta nei registri degli innati (sola lettura);
- sta in `ESCLUSI` con il motivo.

Un escluso che risulta coperto fa fallire il test. Oggi ci sono 21 esclusi:
- 11 del gruppo 4;
- True Shapeshifter;
- 4 di repertorio;
- Dragon Arcana, Magic Warrior Dedication, Elemental Apotheosis, Form Retention, Reactive Transformation.

**Ordine di merge:** quando l'altra sessione registra un talento del gruppo 4 negli innati, la guardia diventa rossa finché la sua voce non esce da `ESCLUSI`. Chi unisce per secondo deve togliere le voci coperte. Trickster Tengu è già negli innati: la guardia lo vede coperto e non è in lista.

### Ranghi di una forma da incantesimo innato

Richiesta del coordinatore per la #698, che registra 93 talenti come innati.

**Prima:** la linguetta offriva ogni rango dal rango della forma fino al massimo del livello anche quando l'incantesimo era solo innato.

**Ora:** se l'incantesimo di forma arriva solo da `spellcasting.innateSpells`, `getBattleFormRankOptions` offre solo il rango di ogni innato:
- `heightenedRank` della fonte (fisso o dalla tabella per livello);
- se manca, il rango dell'incantesimo;
- un trucchetto o un incantesimo di focalizzazione innato si intensifica come sempre.

Se lo stesso incantesimo è anche noto, preparato, nel libro o di focalizzazione, restano tutti i ranghi.

**Test:** `src/utils/battleFormInnateRanks.test.ts`, con Forma di Drago innata, di 6° rango nel Remaster: 5 casi; senza il fix 3 sono rossi. Le voci di V non le ho provate perché la #698 non è ancora unita: quando lo sarà vanno ricontrollate Stone Form, Shape of the Dragon e Phoenix's Flight.

### Rampaging Form, testo dell'effetto

Non compare a schermo. `def.description` lo leggono solo gli audit: la linguetta e il pannello effetti non lo mostrano. Per questo nessuna errata.

## Comandi eseguiti

Tutti con `--poolOptions.forks.maxForks=2`, su singoli file:

- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori. Su `scripts/test-guardie.mjs` c'è solo l'avviso «file ignored».
- Suite dell'area sullo stato unito, 84 file: forme, linguetta, censimento degli oggetti, barbaro, turnEffects, i18n, importCycles, types, qaFixtures, RestModal e featPlanChoices. **3557 verdi**, 30 saltati.
- Test nuovi **visti rossi prima del fix**: i dati di Animal Shape (`pick`), Animal Rage e Dragon Transformation tolti a turno danno 1, 4 e 6 rossi; la riga del riposo spenta dà 1 rosso. Ripristinati, tornano verdi. La guardia era rossa con 29 talenti prima della lista e della copertura del Druido.
- `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts -t "FT"`: genera FT7 e FT8; FT1-FT6 restano invariati nel JSON.

Dopo il via del coordinatore, sullo stato unito con `origin/lavoro/migliorie-6`, che contiene #698, #696 e #699:

- Unione pulita, senza conflitti.
- Tolte da `ESCLUSI` le 11 voci del gruppo 4, ora innati: la guardia `battleFormFeatCoverage` è verde.
- Prova con i dati veri della #698: la linguetta offre un solo rango per ogni talento.
  - Stone Form e Storm Form: Forma Elementale al 7°.
  - Shape of the Dragon: Forma di Drago al 9°.
  - Phoenix's Flight: Forma Mostruosa all'8°.
- `node scripts/check-delegato.mjs --base origin/lavoro/migliorie-6`:
  - residui, stili, chiavi i18n, dati, `tsc -b` (0 errori), eslint (24 file) e fixture QA: verdi;
  - test dei file cambiati: 44 file verdi;
  - unico rosso al primo giro: mancavano in questo report le sezioni «Checklist» e «Test visti rossi prima del fix», aggiunte qui sotto;
  - seconda corsa, dopo le sezioni e la correzione dell'audit: **ESITO VERDE**, con 35 file cambiati, tsc 0, eslint 0 su 25 file e 44 file di test verdi.
- test:guardie: esito più sotto, nella riga «test:guardie: esito».

test:guardie: esito — prima corsa completa, senza `--skip-audit`, 546 s.
- Config principale: 1 file rosso su 92 (2 test su 5189).
- Audit: verde in 69 s. Isolati: verdi in 93 s.

Il rosso era mio: `src/utils/grantedFeatLevels.audit.test.ts` (copertura dei meccanismi che concedono talenti) cerca ogni scrittura di `grantedBy:` in `src`. Il campo `grantedBy` della forma di battaglia ha lo stesso nome, ma non concede talenti. Ho aggiunto i 4 file a `WRITER_FILES` con il motivo: `battleFormState.ts`, `featBattleFormGrants.ts`, `types/character.ts`, `BattleFormTab.tsx`. Il file ora è verde (200 test), ma non ho rilanciato test:guardie completo, che dura 9 minuti; ho rilanciato solo quel file.

`strikeDamageCaratterizzazione.test.ts`: l'istantanea era rossa per le schede nuove. L'ho aggiornata con `-u`: 396 righe aggiunte e nessuna tolta, per le fixture FT1-FT8 (le FT1-FT6 della #695 non erano ancora nell'istantanea).

## Test visti rossi prima del fix

Ogni correzione è stata provata spegnendola (dati tolti o riga disattivata), con i test rimessi verdi dopo.

- **Animal Shape**, senza `pick` nella voce di `featBattleForms.ts`:
  - `battleFormFeatSources.test.ts` › «Animal Shape con la forma scelta sul talento: solo quella famiglia (slug e _id)»;
  - `featPlanChoices.stringsIt.test.ts` › «Animal Shape: la forma scelta una volta per sempre, nel piano». Era rosso finché mancava la mappatura del titolo in `featPlanChoices.ts`.
- **Animal Rage**, senza la sua voce (4 rossi):
  - `battleFormFeatSources.test.ts` › «lotto 2: Animal Rage (Furia Animale)», i 4 test;
  - `BattleFormTab.featSources.test.tsx` › «Furia Animale: fuori dalla Furia il pulsante è spento con l'avviso; in Furia si attiva…».
- **Dragon Transformation**, senza i campi della voce (6 rossi):
  - `battleFormFeatSources.test.ts` › «lotto 2: Dragon Transformation», i 5 test;
  - `BattleFormTab.featSources.test.tsx` › «Trasformazione in Drago (18°) in Furia…».
- **Riposo lungo**, con la riga di `RestModal` spenta: `RestModal.rageForm.dom.test.tsx` › «Dragon Transformation: Furia e forma finiscono insieme».
- **Ranghi innati**, con la riga di `getBattleFormRankOptions` spenta (3 rossi): `battleFormInnateRanks.test.ts` › innato senza rango fissato, innato con rango fissato, due fonti innate.
- **Guardia** `battleFormFeatCoverage.test.ts`: era rossa con 29 talenti prima della lista e della copertura del Druido.
- **Nati verdi** con il codice:
  - fonte salvata, volpe dei kitsune e frequenza (`battleFormFeatSources.test.ts` › «lotto 2: eredità kitsune» e «lotto 2: frequenza nella linguetta»; test DOM «Spirit Guide Form…» e «Kitsune dei Campi Oscuri…»);
  - test della Furia Draconica nella linguetta, scritto dopo il codice.

  Non sono stati visti rossi; coprono comportamenti nuovi, senza un vecchio comportamento da smentire.

## Checklist

1. **Test rosso prima del fix:** sì, per le correzioni elencate sopra. I test nati col codice sono dichiarati.
2. **Stringhe in entrambe le lingue:** sì. Ogni chiave nuova è in `en.ts` e `it.ts` (il controllo di `check:delegato` è verde); la riga italiana è provata nei test DOM con la lingua `it`.
3. **Nomi inglesi nell'interfaccia italiana:**
   - le etichette `PF2E.SpecificRule.AnimalShape.*` hanno il nome italiano;
   - il nome del talento e del retaggio nella linguetta è tradotto;
   - le distanze sono in metri (lingua della rana, «4,5 m»).
4. **Slug e `_id`:** sì.
   - Il registro `featBattleForms.ts` e `grantedBy` usano il nome inglese, letto con `effectiveFeatNames`, che vale per lo slug e per l'`_id`.
   - La scelta di Animal Shape si legge con `getFeatChoiceValue`.
5. **Livello:** sì. I talenti sopra il livello non aprono la linguetta (`effectiveFeatNames`). Dragon Transformation è provato al 16° e al 18° per il potenziamento.
6. **Righe inerti nel pannello situazionale:** n.a. Nessuna riga nuova nel pannello; le note sono nella linguetta Forma.
7. **Dati calcolati non salvati:** sì. La vista si calcola alla lettura; nello stato si salvano solo `grantedBy`, `tempHpGranted` e `tempHpStacked`, che servono per togliere i PF giusti.
8. **Desktop e mobile:** la linguetta è la stessa componente; non l'ho guardata a 375 px, ed è nelle ricette.
9. **Doppia applicazione:** sì.
   - Il danno della Furia sui Colpi della forma esiste solo nella vista della linguetta; il pannello Armi non mostra i Colpi della forma.
   - I Colpi della Furia Bestiale restano nel pannello Armi e la Furia Animale non li duplica nella linguetta.
10. **Il report dice quello che fa il codice:** sì. Conteggi e valori vengono dai test e dalla prova sulle fixture.
11. **Regola dal manuale:** sì.
    - Le frasi della `description` sono nei commenti del codice e dei test (Dragon Transformation, Animal Rage, Animal Shape).
    - La fine della Furia che chiude la capacità di furia è nel Player Core 2, sul tratto rage.
12. **Advisor:** sì, consultato due volte (sezione «Advisor»).
13. **Estensione ad altri oggetti:** n.a. Ogni talento è una voce a sé nel registro, con la sua frase.
14. **Test di tutta l'area:** sì.
    - Lanciati i test che citano forme, linguetta, barbaro, turnEffects, RestModal, featPlanChoices e i18n.
    - Il test del titolo di Animal Shape è aggiornato al nome nuovo, per decisione del coordinatore.
15. **Tutte le strade dello stesso dato:** sì.
    - PF temporanei: attivazione, fine della forma, fine della Furia, fine dei round, riposo lungo.
    - Danno della Furia: testo, formula del tiro, nota, tipo diverso.
    - Ranghi: anteprima e selettore.
16. **Collisioni e doppioni:** sì. La chiave `{slug}-rage` dell'extra è unica per Colpo, e le righe di frequenza e fonte non si ripetono a forma attiva.

## Cosa non è verificato

- Nessuna verifica nel browser: le ricette sono per il QA.
- Audit degli effetti non lanciato: gira dentro test:guardie e in CI.
- Mobile: la linguetta è la stessa, ma non l'ho guardata a 375 px.

## Da ricontrollare nel browser (ricette)

Fixture in `scripts/qa/fixtures/`. Controllare ogni ricetta a 1440 e a 375 px, in IT ed EN dove ci sono testi.

### 1. FT1, Kitsune dei Campi Oscuri L17 (volpe)

Apri la linguetta Forma.

1. Il selettore Forma offre «Forma Furiosa» e «Forma di Parassita».
2. Scegli Forma di Parassita.
3. Controlla l'anteprima:
   - Rango 1, selettore spento;
   - riga «Da: Kitsune dei Campi Oscuri», senza frequenza;
   - CA 32, Taglia Minuscola;
   - nessuna sezione Attacchi.
4. Premi Attiva. L'intestazione dice «Rango 1 · Durata: Senza scadenza · Kitsune dei Campi Oscuri».
5. Termina la forma e scegli Forma Furiosa. Deve comparire «Da: Forma Furiosa · Frequenza: una volta al giorno».
6. In EN: «From: Dark Fields Kitsune» e «Frequency: once per day».

### 2. FT3, Guerriero L14 con Spirit Guide Form

1. Nell'anteprima c'è «Da: Forma della Guida Spirituale · Frequenza: una volta al giorno».
2. Dopo Attiva, l'intestazione finisce con «· Forma della Guida Spirituale» e sotto c'è «Frequenza: una volta al giorno».
3. In EN: «Frequency: once per day».

### 3. FT6, Guerriero L17 con Animal Shape (scelta nel piano)

1. Nel piano dei livelli, al talento di ascendenza del 17°, al talento «Assumere Forma Animale» compare la scelta «Assumere Forma Animale: incantesimo di forma (scelta definitiva)» con quattro opzioni: Forma Aerea, Forma Animale, Forma di Dinosauro, Forma di Insetto.
2. Finché non scegli, nella linguetta Forma ci sono tutte e quattro le famiglie.
3. Scegli Forma di Insetto. Nella linguetta il selettore Forma ha solo «Forma di Insetto», al Rango 5.
4. Cambia la scelta in Forma Aerea: resta solo Forma Aerea.
5. In EN: «Animal Shape: form spell (permanent choice)».

### 4. FT7, Barbaro dell'istinto animale (orso) L8 con Animal Rage

**Fuori dalla Furia**, nella linguetta Forma:
1. Il selettore Forma ha solo «Forma Animale», senza selettore Variante, al Rango 3.
2. Compare l'avviso «Capacità di furia: per usarla devi essere in Furia.».
3. Il pulsante «Attiva forma» è spento.

**Entra in Furia** dal pulsante della Furia: PF temporanei 10.
1. L'avviso sparisce.
2. Anteprima:
   - CA 23 con la nota «La tua CA, come dice il talento»; la forma avrebbe 25, ma il talento usa la CA propria;
   - Taglia Media, Velocità Terrestre 9 m;
   - sensi: visione crepuscolare e olfatto;
   - nessuna sezione Abilità, Attacchi o PF temporanei.
3. Avvisi: «Usi le tue statistiche…» e «Capacità di furia: finisce da sola quando la Furia finisce.».

**Attiva:**
1. I PF temporanei restano 10.
2. Durata 10 round (1 minuto).
3. Nel pannello Armi ci sono gli attacchi della Furia Bestiale (Fauci, Artiglio).

**Termina la Furia:** la forma si chiude da sola e i PF temporanei vanno a 0.

**Lingua:** in EN «Rage ability: you must be raging to use it.».

### 5. FT8, Barbaro dell'istinto del drago (diabolico) L18 con Dragon Transformation

**Fuori dalla Furia:** stesso avviso e pulsante spento di FT7.

**In Furia** (PF temporanei 22), nella linguetta Forma:
1. Forma di Drago al Rango 6; il selettore Drago offre solo «Diabolico».
2. Statistiche:
   - CA 36 con la nota «La tua CA, come dice il talento»;
   - Velocità Volo 36 m e Terrestre 12 m;
   - PF temporanei 10 con la nota «Si sommano ai PF temporanei della Furia · attuali 22».
3. Attacchi, tutti a +29 (nota «bonus del personaggio»):

   | Attacco | Danno | Nota |
   |---|---|---|
   | Artiglio | 3d10+13 tagliente | «Comprende il danno della Furia (+1)» |
   | Fauci | 2d12+14 perforante + 2d6 fuoco | «… (+2)» |
   | Coda | 3d10+14 contundente | «… (+2)» |

4. Avvisi:
   - «Soffio di Drago: usa la tua CD di classe (37). Bonus di stato +14 ai danni del Soffio di Drago.»;
   - «Capacità di furia: finisce da sola…»;
   - riga «Frequenza: una volta ogni 10 minuti».

**Attiva:** PF temporanei 32. Poi due prove, ripartendo dalla forma attiva:
- **termina la forma:** i PF temporanei tornano a 22, e la Furia continua;
- **termina la Furia:** la forma si chiude e i PF temporanei vanno a 0.

**Furia Draconica:** a forma attiva, attivala nella Furia, con l'opzione dell'istinto che cambia il tipo del danno.
1. Fauci: 2d12+12 perforante + 2d6 fuoco + 16 fuoco, con nota «Comprende il danno della Furia (+16)».
2. Il pulsante del danno tira 2d12+12+2d6+16.
3. Artiglio: +8 fuoco a parte.

**Riposo lungo** in Furia e in forma: dopo il riposo non ci sono né la Furia né la forma.

**Lingua:** in EN «Dragon Breath: it uses your class DC (37).» e «Frequency: once per 10 minutes».

## Decisioni (prese da me, da confermare se serve)

- **Animali dell'istinto che Forma Animale non ha** (formica, pipistrello, uccello, dinosauri, scorpione, ragno, vespa): Animal Rage offre tutte le varianti e il giocatore sceglie la più vicina. Il testo non indica un ripiego.
- **Statistiche proprie (Animal Rage):** della forma restano taglia, Velocità, sensi e tratti. Restano anche l'avviso sull'equipaggiamento assorbito e l'annullamento delle penalità dell'armatura (`isInBattleForm`), come per ogni forma di battaglia; il testo dice solo che si tengono le capacità costanti dell'equipaggiamento.
- **PF sommati (Dragon Transformation):** si sommano a qualsiasi PF temporaneo presente all'attivazione, non solo a quelli della Furia. Alla fine della forma i danni presi si contano prima sulla parte della Furia.
- **Attacco proprio:** «attack modifier» è il modificatore senz'armi proprio, lo stesso che la linguetta usa già per «il tuo bonus se più alto», con le rune delle fasce.
- **Nomi italiani**, composti da termini già in uso, senza termini nuovi:
  - «Talento o retaggio»: retaggio è il termine del glossario per heritage; la scansione IT rifiuta «eredità».
  - «Capacità di furia»: Rage = Furia nel glossario.
  - «Soffio di Drago»: come in `actions.it.json`.
  - Titolo della scelta di Animal Shape: col nome del talento.
- **Animal Shape = «Assumere Forma Animale»** (nome nuovo, opzione consigliata dal coordinatore nella revisione, **da confermare con l'utente**). Prima il talento e l'incantesimo Animal Form erano entrambi «Forma Animale», e il titolo della scelta era ambiguo. L'incantesimo resta «Forma Animale».
  - Cambiato in `translations.ts` (nome del talento) e in `featChoice.animalShapeForm`.
  - Cambiata anche l'ultima frase della descrizione del talento in `feats.it.json`.
  - Nella fixture FT6 cambiano nome e nota.
  - Il glossario non aveva una voce per il talento.

## Segnalazioni (fuori da questa PR)

- **True Shapeshifter (Druido)**: fonte davvero scoperta. Fa lanciare Nature Incarnate una volta al giorno anche se non è preparato, quindi la linguetta non lo offre senza l'incantesimo preparato o noto. È una funzione mancante, da assegnare: oggi è in `ESCLUSI` col motivo.
- **Bug preesistente di `stopRaging`:** toglie i PF temporanei della Furia solo se non sono stati intaccati. Se ne è stata spesa una parte, il resto rimane, mentre la regola dice che alla fine della Furia si perdono tutti quelli rimasti. Non toccato, perché fuori ambito. Con Dragon Transformation la forma toglie prima i suoi.
- **Gruppo 4 e oggetti:** restano all'altra sessione. La guardia li segue e diventa rossa quando vengono coperti.

## Advisor

Due consultazioni:
1. **Disegno di Animal Rage e Dragon Transformation.** Temi:
   - la regola del tratto rage nei manuali, da cui la chiusura della forma in `stopRaging`;
   - PF sommati e fine della forma;
   - tipo del danno della Furia;
   - frequenza PT10M con i dizionari veri;
   - nota sul soffio;
   - ordine dei commit.
2. **Chiusura.** Ha fatto aggiungere:
   - il controllo delle altre vie di fine Furia, da cui il fix del riposo lungo;
   - il test DOM e la ricetta della Furia Draconica;
   - l'unione con la base avanzata;
   - le lezioni qui sotto.

## Lezioni e strumenti

- **Lezione nuova** in `docs/lezioni/test-tipi-lint.md`. `madge` non vede i cicli d'import, perché non legge il tsconfig del repo: usare `src/utils/importCycles.test.ts`. Il caso incontrato è barbaro → `battleFormState`; la soluzione è un modulo foglia.
- **Candidato hook:** l'heredoc per un file di prova nel repo è stato bloccato di nuovo da B5. Rimedio: Write del file e poi rm. Errore ripetuto, la lezione c'è già.
- **Candidato strumento:** la guardia `battleFormFeatCoverage` è il pezzo proposto nel lotto 1, ora fatto. Per gli oggetti c'è il censimento dell'altra sessione: si potrebbe unirli in una guardia sola «chi cita una forma».
