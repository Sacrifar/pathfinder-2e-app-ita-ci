# sf2-note-esito — Note con esito, fase 1 (finalizzatori dello Spadaccino)

Branch `lavoro/sf2-note-esito` (base `c065fd86f`). Nessun push.

## Esito

Fase 1 completata: Finalizzatore Sicuro (Confident Finisher), Finalizzatore Preciso (Precise Finisher) e Finalizzatore in Ritirata (Retreating Finisher) come spunte sul tiro (danno sul fallimento, nota d'esito), con l'infrastruttura delle «note per esito» (`outcomeNotes`) mostrata sotto l'esito del tiro. Nessuna voce nel pannello situazionale: sono spunte sul tiro d'attacco/danno dell'arma, già nel pannello delle spunte dell'arma.

## Regole (verificate sul JSON completo e su `01_PF2R - Player Core 2.txt`)

- **Confident Finisher** (azione di classe dello Spadaccino dal 1° livello, PC2 righe 9856-9862 del .txt): «Make a Strike with the following failure effect. Failure: You deal half your precise strike damage to the target. This damage type is that of the weapon or unarmed attack you used.» Nd6 con N = ceil(livello/4)+1 (`getPreciseStrikeFinisherDice`). Richiede panache, arma agile o finesse (mischia; il Colpo lanciato solo con Flying Blade, entro il 1° incremento).
- **Precise Finisher** (talento 6, PC2 riga 10169; prerequisito Confident Finisher): «On a failure with Confident Finisher, you apply your full precise strike damage instead of half.» → stesso tick, dadi interi (`fullOnMiss`), mai la metà insieme (un solo tick). Nota Foundry sul tiro d'attacco, esito `failure`.
- **Retreating Finisher** (talento 2, **un'azione a sé stante**, PC2 riga 10047; libro: Player Core 2): «Make a melee Strike with the following failure effect. Failure: You Step as a free action.» Il Passo è solo sul fallimento e non è facoltativo («You Step»): testo `Fai un Passo come azione gratuita`. È un finalizzatore diverso da Confident Finisher: una stessa Colpo è l'uno o l'altro (vedi `exclusiveWith` sotto). Il manuale dice «melee Strike»; il predicato Foundry ammette anche il lanciato con Flying Blade al 1° incremento, come tutti i finalizzatori: stesso gate dei dati.
- Casi limite coperti da test: N dadi a 14° (5d6), lanciato 1° incremento sì / 2°-6° no / senza Flying Blade no, arma non agile né finesse no, arco/giavellotto no, panache spento no, non Spadaccino no, talento per slug e per `_id`, nota solo sul fallimento (non su fallimento critico, successo, critico).

## File e comportamento

- `src/utils/situationalEffects.ts`: tipo `OutcomeNote`; su `OptionalRollModifier` i campi `fullOnMiss` (danno sul fallimento a dadi interi) e `outcomeNotes`.
- `src/utils/swashbucklerStrike.ts`: `getFinisherFailureModifiers` (tick Confident con `halfOnMiss`, o con Precise Finisher `fullOnMiss` e `name: 'Precise Finisher'`; tick d'attacco a zero con la nota per Retreating); i due tick sono alternativi (`exclusiveWith` reciproco, scoping già gestito da `weaponOptionalModifiers`); gate condiviso `finisherStrikeKind`/`finisherConditions` (Bleeding Finisher rifattorizzato sullo stesso gate, comportamento invariato).
- `src/utils/optionalRollStore.ts`, `optionalModifierLabel.ts`: `fullOnMiss` trattato come `halfOnMiss` (mai nella formula normale/anteprima, consumato dal pulsante Danno); etichetta del tiro col solo nome (senza «+0») per i tick a zero **senza tipo di danno**: vale per ogni tick a zero (es. Bleeding Finisher), non solo per Ritirata.
- `src/utils/checkRollDegree.ts`: `buildCheckRollDegree` raccoglie le `outcomeNotes` dei tick usati dal tiro d'attacco in `degreeRoll.notes` (con la fonte). Solo locale: non serializzato verso la sessione GM.
- `src/components/common/GlobalDiceDisplay.tsx`: il pulsante Danno con un tick `fullOnMiss` tira i suoi dadi interi (`halved` solo per `halfOnMiss`). **Cambio fuori dai finalizzatori:** il nome del tick nell'etichetta del tiro è ora localizzato (`localizeSourceName`); perché valga anche per Certain Stratagem il suo tick si chiama ora «Certain Stratagem» (prima «Certain Stratagem (miss)», che il traduttore non riconosceva): provato da un test. Il Danno critico non prende mai il tick del fallimento (resta armato, fuori dalla formula) e l'etichetta del Danno col tick dice «solo il danno del fallimento, senza il danno dell'arma»; vale anche per Certain Stratagem (test DOM). Le altre spunte di danno armate non entrano nel Danno del fallimento e restano armate.
- `src/components/common/RollOutcome.tsx` + `components.css` (`.save-outcome-notes`): con la CA digitata si mostrano solo le note del grado calcolato; senza CA un elenco compatto con l'etichetta dell'esito («Se fallisci: …»); senza note il rendering è identico a prima.
- `src/i18n/en.ts` / `it.ts`: `dice.outcomeNote.*` (4 etichette), `situational.situation.attack-failure`.
- Test nuovi: `src/utils/finalizzatoriEsito.test.ts` (13), `src/components/common/RollOutcome.notes.dom.test.tsx` (6), `src/components/common/GlobalDiceDisplay.finalizzatori.dom.test.tsx` (6: pulsante Danno `halfOnMiss`/`fullOnMiss` in en/it, tick di Ritirata → nota sotto l'esito con CA digitata).

### Stringhe italiane nuove (non ufficiali, da confermare)

Controllate con grep su `docs/GLOSSARIO-IT.md` e `translations.ts`: Step = Passo, free action = azione gratuita, attack roll = tiro per colpire, gradi = fallimento / successo / fallimento critico / successo critico (glossario righe 13, 33, 40, 110). Nessun termine nuovo di glossario.

- «Se fallisci», «Se fallisci in modo critico», «Se hai successo», «Se ottieni un successo critico» (etichette d'esito; formula mia, i termini sono del glossario).
- «Il tiro per colpire fallisce» (condizione `attack-failure`). Nota: Certain Stratagem usa l'atomo `miss`, che non ha chiave italiana (resta «Miss»): fuori ambito, non toccato; i due atomi dicono la stessa cosa con nomi diversi.
- «Fai un Passo come azione gratuita»; tick: «Finalizzatore Sicuro» / «Finalizzatore Preciso» / «Finalizzatore in Ritirata» (nomi già nei dati, `feats.it.json`, `classFeatureNamesIt.ts`).

## Comandi eseguiti (con risultato)

- `npx tsc -b`: 0 errori. `eslint` sui file toccati: 0 errori (3 warning di `react-refresh` già in `GlobalDiceDisplay.tsx`).
- Test pertinenti (55 file: swashbuckler, finalizzatori, store, label, RollOutcome, i18n, lanciato…): verdi.
- Suite completa (3 fork): 1022/1024 file verdi; i 2 rossi (`grantedFeatLevels.audit.test.ts`: `__fixtures__/archetypeFeats.ts` e `qaFixtureBuilder.ts` non in `WRITER_FILES`; `rawFeatsReads.audit.test.ts`: 7 file `__fixtures__/*`) citano solo `src/utils/__fixtures__/*`. `git diff --stat c065fd86f HEAD` su `__fixtures__`, `src/audit` e i due file di audit: vuoto → **non toccati dal diff; non eseguiti sulla base**.
- `npm run audit:effects`: 209/210; l'unico rosso è `featSlugOnly.audit.test.ts` con 4 casi, tutti in `__fixtures__/qaFixtures{A,B,C}.ts` (stesso criterio: non toccati dal diff; non eseguito sulla base).
- `check:delegato --base c065fd86f --allow …`: verde (rieseguito dopo l'ultimo commit).
- Dopo il commit: test mutazione (riga `halved` forzata a `true` in `GlobalDiceDisplay.tsx`, poi ripristinata): 2 test DOM sul danno intero diventano rossi, quindi il test vede il ramo.

## Test visti rossi o no

- I test sui tipi `fullOnMiss`/`outcomeNotes`/`notes` sono stati visti rossi **solo per tipi** (`tsc`), non a runtime: la prima esecuzione era già verde dopo l'implementazione.
- Il test sull'etichetta senza «+0» e i test sull'esclusione reciproca e sul nome «Precise Finisher» sono stati scritti **dopo** la correzione: mai visti rossi.
- I test DOM sul pulsante Danno sono stati verificati con una mutazione (sopra).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `components.css` perché `.save-outcome*` (risultato del tiro nella finestra dadi) vive lì, accanto alle regole sorelle.
- Elementi toccati: `.save-outcome-notes` (nuova classe: elenco sotto «CA / Esito» nella finestra dei dadi).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .save-outcome-notes | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

Classe nuova: prima non esisteva, il resto del blocco `.save-outcome` è invariato.

## Da ricontrollare nel browser

- Spadaccino con panache e Finalizzatore in Ritirata, stocco: tira l'attacco senza digitare la CA → sotto l'esito compare «Se fallisci: Fai un Passo come azione gratuita (Finalizzatore in Ritirata)»; digita una CA più alta del totale (fallimento semplice) → la nota resta, senza l'etichetta; CA più bassa o fallimento critico → sparisce (1440 e 375 px).
- Spadaccino con Finalizzatore Sicuro e panache: spunta «Finalizzatore Sicuro» → fallimento sull'attacco → il pulsante Danno tira solo Nd6 dimezzati, tipo di danno dell'arma, etichetta «… (Finalizzatore Sicuro ½)»; con Finalizzatore Preciso: Nd6 interi, etichetta «Finalizzatore Preciso» senza ½.
- Con entrambi i talenti, armare Sicuro e poi Ritirata: la prima spunta si spegne (e viceversa).
- Pugnale lanciato con Flying Blade: le spunte compaiono solo al 1° incremento.

## Non verificato

- Nessun browser e nessuna misura CSS (nessuna autorizzazione nel brief).
- Il lato-fallito di Bleeding Finisher e degli altri talenti con `Note` d'esito non è toccato (fasi successive).

## Osservazioni (fuori ambito, non toccate) e decisioni per il coordinatore

- Incoerenza di nomi (RISOLTA nel codice su indicazione del coordinatore): `swashbucklerStrike.ts` chiamava altri finalizzatori «Finale …»; ora sono «Finalizzatore …».
- Bleeding Finisher non richiede il panache (a differenza dei nuovi tick): invariato.
- Fiducia Eterna (Eternal Confidence) è un privilegio di classe dello Spadaccino al 19° (PC2): da lì ogni finalizzatore può avere anche l'effetto sul fallimento di Sicuro/Preciso, quindi Sicuro e Ritirata sono alternativi solo sotto il 19° (test al 18°, 19°, 20°). Un archetipo che dia Confident Finisher a un non Spadaccino resta fuori ambito.
- Se il finalizzatore riesce si può scegliere invece l'effetto del fallimento (PC2): la nota del Passo ha `insteadOn` e sul successo/critico compare «Puoi invece: Fai un Passo come azione gratuita»; mai sul fallimento critico.
- Termine: nel codice «Finale …» → «Finalizzatore …» (Esemplare, Doppio, Sanguinante, Rivitalizzante nel modale); glossario e `feats.it.json` li allinea un'altra riserva.
- Gli audit `__fixtures__` (due test di copertura + `featSlugOnly`) risultano rossi: serve un intervento a parte.
- Le 118 `Note` d'esito senza testo nel repo restano per le fasi successive.

## Advisor

2 consultazioni. (1) Prima di scrivere: un solo tick per Confident (con Precise Finisher intero); Retreating come tick d'attacco a zero con `outcomeNotes`, perché le note si raccolgono solo dai tick usati dal tiro d'attacco. (2) A chiusura, dopo il commit `10f1d37ba`: ha chiesto il test DOM del pulsante Danno `fullOnMiss` e del percorso tick → nota (aggiunti, con mutazione), la verifica delle regole su manuale (ha fatto emergere che Retreating Finisher è un'azione a sé: aggiunta l'esclusione reciproca), il nome del tick Preciso (allineato), la stampa degli audit rossi e le correzioni di questo report.

## Lezione nuova / Candidato strumento

- Candidato strumento: gli audit `__fixtures__` rossi → un controllo in `check:delegato` che confronti i rossi con la base (o un fix agli audit) farebbe risparmiare la ricerca manuale a ogni delegato.
- Lezione: per testare l'esito (`RollOutcome`) dentro `GlobalDiceDisplay` in happy-dom serve attendere ~500 ms dopo l'apertura della finestra (l'init del 3D deve fallire prima che il totale smetta di essere nascosto) e usare un `Math.random` che non dia d20 naturale 1 o 20 (spostano il grado).

---

# Fase 2 — altre note con esito sui Colpi (branch `lavoro/sf2-note-esito-2`, sopra la fase 1)

Base: `lavoro/sf2-note-esito` (`0a5cb9642`) + merge di `lavoro/seguiti-finali-2` (`c8737e0b6`). Nessun push. I tre audit `__fixtures__` sono verdi dopo il merge (prima di scrivere codice).

## Esito

Delle 17 voci: **15 fatte** (tabella sotto), 1 già gestita (Bloodrager, tiro per colpire con incantesimo: `bloodragerSpellFeatures.ts`) e **1 lasciata fuori per scelta del coordinatore: Panache sul Colpo con tratto bravado** (vedi «Decisioni»). Conto corretto: **15 fatte, 1 già gestita, 1 fuori per scelta** (il titolo del commit `eb38d8699` dice «16 voci»: è sbagliato e il commit non si riscrive). Testi scritti dalla nota di a3 e riletti sulle descrizioni JSON (Finale Brutale, Colpo Finale, Stratagemma Certo, Lancio Roteante, carta Colpo Disperato del `hero-point-deck.json`); senza il nome del talento davanti: la fonte è già nominata dopo il testo.

## Come arrivano le note (infrastruttura nuova, oltre alla fase 1)

- `src/utils/strikeOutcomeNotes.ts` (foglia, solo testi EN/IT + `attachOutcomeNotes`) e `src/utils/strikeOutcomeTicks.ts` (chi porta la nota): 1) **spunta che c'è già**, la nota viaggia con la spunta; 2) **spunta tutta sua** (zero, sul tiro d'attacco, che porta solo le note); 3) **note sempre accese del Colpo** (`WeaponRollData.outcomeNotes`, passa da `weaponStrikeView` e sopravvive a `resolveWeaponStrike` / Colpo lanciato).
- `buildCheckRollDegree(used, dcLabel, statics, more)`: oltre ai tick usati dal tiro, prende le note dei tick **armati per quel Colpo** che il tiro d'attacco non consuma (le spunte di danno: Finale Brutale, Stratagemma Certo…) e le note sempre accese. Il tiro d'attacco non riceve i loro dadi (la formula resta `1d20+N`: provato nel test DOM).
- `RollOutcome`: se la nota non ha il nome italiano della fonte, lo traduce con `localizeSourceName` (prima restava l'inglese).

## Tabella delle 15 voci fatte (più Bloodrager, già gestita)

| Voce | Dove | Esiti | Gate |
|---|---|---|---|
| Finale Brutale (Guerriero 12) | nota sulla spunta esistente `fighter:brutal-finish` | fallimento | arma da mischia; il dado è quello della spunta (2 dadi dal 18°) |
| Colpo Finale (Pistolero 18) | nota sulla spunta di grado esistente (fonte «Final Shot») | fallimento, fallimento critico | arma da fuoco, **con l'opzione `final-shot` accesa** (la spunta è quella del pannello) |
| Stratagemma Certo (Investigatore 2) | nota sulla spunta di Escogita uno Stratagemma (`investigator:devise-a-stratagem:attack`, anche a zero) | fallimento, fallimento critico | metà degli Nd6 (dadi della spunta del danno); Escogita armata su quel Colpo |
| Ariete dei Cinque Dei (Monaco 12) | spunta nuova `strike-five-gods-ram` | fallimento, fallimento critico | solo il Colpo «Corno Cozzante» della Posizione della Capra Impetuosa |
| Cannone Impazzito (Agente di Alkenstar 4) | spunta nuova `strike-loose-cannon` | fallimento; fallimento critico (esplosione 6 m, Riflessi base vs CD di classe) | Colpo a distanza con arma da fuoco |
| Schianto Stasiano (Dinamo) | nota sulla spunta esistente | fallimento critico (1d12 elettricità, due attacchi) | Colpo della dinamo |
| Schianto Aereo (Lottatore) | nota sulla spunta esistente (`strike-aerial-piledriver`, **esisteva già**, contrariamente al brief) | fallimento, fallimento critico | Colpo senz'armi |
| Proiettile Meteorico (3 versioni) | spunta nuova per ogni versione portata | successo, successo critico, fallimento (area: dadi/metri/CD della versione); fallimento critico (si inceppa) | arma da fuoco a distanza + munizione in inventario (la scheda non traccia le munizioni caricate) |
| Bomba di Spore Perniciose (4 versioni) | note sempre accese per `_id` della bomba | successo, successo critico, fallimento (terreno difficile; Inferiore 1 quadretto, Maggiore 1 minuto) | l'arma è quella bomba |
| Reticolo Energizzante | spunta nuova `strike-energizing-lattice` | fallimento (metà della forza: 3d6) | armatura **indossata** (l'effetto **non** è nella libreria effetti); la spunta porta i 6d6 di forza |
| Carica di Balzo (rango 5) | spunta nuova `strike-blink-charge` | fallimento (bersaglio 1d8), fallimento critico (tu 1d8); +1d8 ogni 2 ranghi | incantesimo noto/preparato/innato (l'effetto **non** è nella libreria; il rango non è noto al tiro: testo con la regola) |
| Interruzione dell'Implemento (Taumaturgo) | spunta nuova `strike-implements-interruption` | fallimento (1 danno, debolezza inclusa) | classe Taumaturgo con implemento arma e beneficio adepto (nuovo export `hasImplementAdeptBenefit`) |
| Finalizzatore Rivitalizzante (Spadaccino 16) | spunta nuova nel gruppo finalizzatori | fallimento (PF temporanei per te); successo/critico (anche gli alleati entro 9 m); N = metà livello | panache, agile/finesse, come i tre della fase 1 |
| Lancio Roteante (Spadaccino 4) | nota sulla spunta esistente `range:twirling-throw` | **solo fallimento critico**: «l'arma non torna» (decisione coordinatore) | come la spunta |
| Colpo Disperato (effetto Hero Point Deck) | note sempre accese | fallimento, fallimento critico | effetto acceso dalla libreria (la regola di grado esisteva già) |
| (17ª) Bloodrager | già gestita | — | — |

Finalizzatori: i tre (Sicuro/Preciso, Ritirata, Rivitalizzante) sono azioni diverse: armare uno spegne gli altri (`exclusiveWith` a tre, scoping già gestito) **sotto il 19°**; dal 19° (Fiducia Eterna) l'effetto di Sicuro/Preciso si aggiunge a qualunque finalizzatore, quindi Ritirata e Rivitalizzante restano alternativi tra loro ma ciascuno si arma insieme a Sicuro (test).

## Decisioni / segnalazioni per il coordinatore

1. **Stratagemma Certo (decisione del coordinatore, applicata):** la nota è legata a Escogita uno Stratagemma, non più alla spunta del danno. Compare sull'esito del tiro per colpire quando la spunta di Escogita è armata su quel Colpo (flusso: Escogita attiva → tiro → manco → nota visibile; test DOM). Se l'Int non supera l'abilità dell'arma la spunta di Escogita esiste lo stesso, a zero, col talento. La spunta del danno (metà dei dadi) resta per il Danno dopo il mancato e **il pulsante Danno la ignora quando l'ultimo tiro per colpire è noto come colpito** (CA digitata, successo o critico): armata prima, colpito → danno pieno dell'arma, la spunta resta armata fuori dalla formula. Senza CA digitata (esito sconosciuto) la spunta armata vale come «ho mancato». Vale anche per il Finalizzatore Sicuro/Preciso.
2. **Panache (bravado) lasciata FUORI per scelta del coordinatore.** Riguarda prove di abilità e azioni con il tratto, non i Colpi; nei dati nessuna arma ha il tratto `bravado`. Una spunta su ogni Colpo sarebbe offerta sempre e senza significato.
- **Correzione terminologica fatta:** «Stratagemia Certa» → «Stratagemma Certo» (`translations.ts`, `InvestigatorModal.tsx`; la spunta ha ora `sourceIt: 'Stratagemma Certo'`).
- Le spunte di DANNO (Finale Brutale, Stratagemma Certo, Schianto Stasiano, Schianto Aereo) mostrano la nota sul tiro per colpire solo se sono armate PRIMA di tirare (e solo se stanno nell'elenco del Colpo in uso: una spunta rimasta armata da un'altra modalità, per esempio il lancio, non porta la sua nota sul Colpo in mischia; test DOM).
- **Le spunte che rappresentano l'uso dell'azione portano anche il suo danno** quando non dipende dal bersaglio (revisione, round 2): Cannone Impazzito = bonus di circostanza al danno pari ai dadi dell'arma; Reticolo Energizzante = 6d6 forza; Carica di Balzo = 2d8 forza al rango 5 (dichiarato nel promemoria: +1d8 ogni 2 ranghi oltre il 5° a mano; sul fallimento il Colpo non infligge danni). Sono spunte di danno da armare prima del tiro; le note viaggiano con loro. Con l'opzione `loose-cannon` accesa Foundry dà già la spunta del bonus: la nostra non si crea e le note si attaccano a quella (test: una sola spunta). Il Reticolo solo con l'armatura **indossata** (`worn`). Senza danno proprio restano a zero sul tiro per colpire: Ariete dei Cinque Dei, Interruzione dell'Implemento, Proiettile Meteorico (l'area ha il suo tiro salvezza).
- **Interruzione dell'Implemento** è offerta su ogni Colpo del Taumaturgo con implemento arma e beneficio adepto: la scheda non traccia quale arma è l'implemento.
- La nota di Reticolo Energizzante e Carica di Balzo dipende dall'oggetto/incantesimo posseduto (gli effetti non sono nella libreria); Proiettile Meteorico dall'inventario (nessun tracciamento delle munizioni caricate): la spunta compare anche quando la munizione non è quella sparata.
- Colpo Finale: il tick esiste solo con l'opzione `final-shot` accesa nel pannello (preesistente). Ora due note: «si inceppa» su fallimento e fallimento critico; Impreparato + Stordito 1 su **tutti** gli esiti («regardless of your roll»).
- Testi: nell'inglese nessuna distanza in metri (solo piedi: Proiettile Meteorico, Cannone Impazzito, Rivitalizzante); l'italiano resta in metri.
- Fiducia Eterna ora legge `getProgressionValue('eternal-confidence', livello)` (nuova voce in `classAbilityProgressions.ts`). **Opportune Riposte (incluso nel JSON del privilegio) NON fatta:** la Riposta non è un'azione tracciata sulla scheda, servirebbe una spunta dedicata sul Colpo di reazione, senza panache, con le stesse regole di Sicuro; non è semplice senza una decisione di design (la sua spunta andrebbe offerta su ogni Colpo da mischia agile/finesse dal 19°). Da decidere se farla.
- La regione `aria-live` delle note resta sempre montata (nascosta e vuota senza note): cambia solo il contenuto.
- Differenze dai testi di a3: nessun nome del talento davanti al testo; Carica di Balzo con 1d8 al rango 5 + regola di potenziamento (il rango non è noto); Ariete dei Cinque Dei come da JSON/manuale (fallimento di un Colpo, o azioni incomplete = Stordito 1).
- La regola `NOTE` Foundry sui tiri di abilità resta fuori (solo attacco).

## Stringhe italiane nuove (non ufficiali)

Tutte in `src/utils/strikeOutcomeNotes.ts` (testi) e nelle spunte; termini già in `translations.ts`/glossario (Colpo, fallimento, Stordito, Prono, Impreparato, Afferrato/Trattenuto, Passo, azione gratuita, inceppa, terreno difficile). Area dello schizzo delle bombe: «area di schizzo» (glossario: splash = schizzo; i testi di partenza dicevano «spruzzo»). Nuovi nomi di spunta: nessuno oltre ai nomi dei talenti già esistenti; «Proiettile Meteorico (Superiore/Maggiore)» e «Bomba di Spore Perniciose (…)» sono quelli di `equipment.it.json`. «Colpo Disperato» (decisione) e «Stratagemma Certo» (correzione).

## Comandi eseguiti (fase 2)

- `npx tsc -b`: 0 errori; `eslint` sui 19 file toccati: 0 errori, 4 warning: 3 `react-refresh` in `GlobalDiceDisplay.tsx` (preesistenti, come in fase 1) e 1 `getInvestigatorFormulaAllowance` inutilizzato in `InvestigatorModal.tsx:14` (preesistente: il diff tocca solo la stringa alla riga 504).
- Test, onestà sull'ordine: il modulo dei testi/spunte è stato scritto **prima** del file di test; i 13 test di cablaggio (note sulle spunte esistenti, Finalizzatore Rivitalizzante, note sempre accese) sono stati visti rossi a runtime prima del cablaggio. **Mai visti rossi:** i test diretti di Cannone Impazzito, Ariete dei Cinque Dei, Interruzione dell'Implemento, Proiettile Meteorico, Bomba di Spore, Colpo Disperato (usano il modulo già scritto), i test DOM della fase 2, i test su dati veri e i test di Reticolo/Carica di Balzo (riscritti dopo il cambio di gate).
- Dopo il commit `eb38d8699`: test **sui dati veri** (id dei caricatori: le 4 bombe tirano dalla finestra con la loro nota; Proiettile Meteorico dall'inventario con `getGear`, Reticolo con `getArmor`, Corno Cozzante vero con la Posizione acceso; una sola spunta per fonte, nessun doppione con altre spunte/toggle già esistenti). Mutazione: tolto il 4° argomento di `buildCheckRollDegree` in `GlobalDiceDisplay.tsx` → i 2 test DOM della fase 2 diventano rossi; ripristinato. Correzione: le spunte di danno armate portano la nota solo se stanno nell'elenco del Colpo in uso.
- **Comandi sullo STATO FINALE (round 3 della revisione, commit di questo giro), tutti rieseguiti dopo l'ultima modifica:**
  - `npx tsc -b`: 0 errori.
  - `npx eslint` sui 9 file TS/TSX toccati in questo giro: 0 errori, 4 warning preesistenti (3 `react-refresh` in `GlobalDiceDisplay.tsx`, 1 `getInvestigatorFormulaAllowance` inutilizzato in `InvestigatorModal.tsx:14`).
  - `npx vitest run --poolOptions.forks.maxForks=3` (suite completa): 1033/1033 file verdi.
  - `npm run audit:effects`: 29/29 file verdi.
  - `node scripts/check-delegato.mjs --base c8737e0b6 --allow …`: eseguito dopo il commit, esito riportato nel messaggio al coordinatore (verde).

## Round 3 della revisione (fasi 1 e 2)

- **Reticolo Energizzante:** il gate `e.worn` non reggeva: il pannello Difesa (`equipArmorFromInventory`) imposta `character.equippedArmor` e `equippedArmorInstanceId`, non il flag `worn` (anzi `worn: false`). Ora la spunta dipende da `equippedArmor`; i test passano da `equipArmorFromInventory` (anche con l'armatura vera del caricatore); nello zaino non compare. La nota dice «6d6 dimezzati» (non più «3d6»).
- **Danno col tick del fallimento:** con l'esito dell'ultimo tiro per colpire noto come colpito (stessa arma: confronto `weaponData.scopeKey`) il tick halfOnMiss/fullOnMiss viene **spento** (preso e scartato), perché il Colpo è risolto: non resta armato a falsare il Danno del Colpo dopo. Vale anche con il Danno critico su un colpito noto. Senza CA digitata nulla cambia (vale «ho mancato», e il Danno critico non prende il tick). Test: i due turni (turno 2 colpito senza CA → danno pieno), il critico su colpito, il tick spento. Vale per Sicuro/Preciso e Stratagemma Certo.
- `outcomeState` si azzera in `handleClose`. Il confronto con l'arma e l'azzeramento non hanno un test dedicato: aprire una finestra svuota già `rolls`, quindi il caso «ultimo tiro di un'altra arma» non è raggiungibile dall'interfaccia; sono difese.
- **`aria-live`:** niente attributo `hidden`; la regione resta montata e vuota, nascosta solo visivamente dal CSS (`.save-outcome-notes:empty`, fuori dal flusso così non aggiunge spazio) e resta nell'albero di accessibilità.
- «Stratagemia Condivisa» e «Stratagemia Difensiva» → «Stratagemma Condiviso» e «Stratagemma Difensivo» (`translations.ts`, `InvestigatorModal.tsx`; nessun'altra occorrenza di «Stratagemia» in `src`).

### Misure CSS (round 3)

- Letto docs/CSS-MAPPA.md: sì. Regola aggiunta in `components.css` accanto alle sorelle `.save-outcome-notes`: `.save-outcome-notes:empty` (posizione assoluta 1×1 px con clip, fuori dal flex). Elemento toccato: `.save-outcome-notes` senza note (finestra dei dadi, a 1440 e 375 px): prima non esisteva quando vuoto, dopo è presente ma non occupa spazio. Non misurato: nessun browser. Da ricontrollare: nessuna riga in più sotto «CA / Esito» a 1440 e 375 px quando il tiro non ha note.

## Non verificato / Da ricontrollare nel browser

- Nessun browser. Da vedere (1440 e 375 px): Spadaccino 16° con Finalizzatore Rivitalizzante (armarlo spegne gli altri due); Guerriero 12 con Finale Brutale armato → tiro per colpire → nota sul fallimento; Pistolero 18 con `final-shot` acceso; effetto «Colpo Disperato» acceso → note su ogni tiro; bomba Spore Perniciose → nota su successo/fallimento ma non sul fallimento critico.
- I tick «solo note» compaiono sulla scheda dell'arma nel pannello delle spunte: l'aspetto (nome, "solo se: …") non è stato visto.

## Advisor (fase 2)

2 consultazioni. (1) Prima di scrivere: raggruppare per modo di arrivo, nota sui tick non usati dall'attacco, gate con slug+`_id`, verificare i numeri di Carica di Balzo/Reticolo/Ariete, terzo finalizzatore nel gruppo esclusivo, Panache da non estendere a ogni Colpo. (2) A chiusura, dopo `eb38d8699`: test sui dati veri (id inventati nei test), controllo dei doppiati di spunte, mutazione sul 4° argomento, limitare le note dei tick armati all'elenco del Colpo in uso, rilettura dei testi regola, termine «schizzo» (glossario) al posto di «spruzzo», correzioni del conteggio (15 fatte, non 16) e di questo report.

## Lezione nuova / Candidato strumento

- Lezione: un effetto della libreria curata (`effectLibrary`) include solo alcuni Foundry `effect-*`: Energizing Lattice e Blink Charge non ci sono, perciò «effetto acceso» non è un gate possibile; verificare con `getEffectByName` prima di assumerlo.
- Candidato strumento: un audit che elenchi i `Note` Foundry (outcome failure/criticalFailure su tiri d'attacco) e dica per ciascuno se esiste una nota nel codice, così il prossimo lotto non rifà la scansione a mano.
