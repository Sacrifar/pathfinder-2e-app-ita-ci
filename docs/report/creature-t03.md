# Creature T3: testi delle capacità dei Monster Core, livello −1…3, parte 3 di 3

## Esito

Fatto. Branch `claude/creature-t03-667bf5`, PR in bozza verso `lavoro/migliorie-6`.
- Tradotte tutte le **145 voci** di `src/data/i18n/creatures-mc-texts/t03.it.json`: 43.591 caratteri inglesi, 49.180 italiani (+12,8 %).
- **Prima creatura:** Poppet Mage / Mago Bambola (2, `poppet-mage`). L'estrattore con `--expect-first poppet-mage` è passato.
- **Ultima creatura:** Zephyr Hawk / Falco Zefiro (3, `zephyr-hawk`). In tutto 106 creature.
- **La fascia è chiusa.** T1 + T2 + T3 = 100 + 119 + 106 = 325 creature, cioè tutte quelle del Monster Core 1 e 2 di livello −1…3. Allo stesso modo 139 + 143 + 145 = 427 testi e 43.874 + 44.011 + 43.591 = 131.476 caratteri: sono i totali che l'estrattore stampa per la fascia.
  - La prova non è solo la somma: uno script di appoggio (`fascia.mjs`) ha reso con `actionTextIt` tutte le azioni delle 325 creature della fascia, preso l'elenco direttamente dall'indice. Risultato: 0 azioni in inglese.
- **Ratto di Cenere (Cinder Rat).** Tutte le capacità sono in italiano:
  - Esalazioni Fetide è in T3;
  - Visione nel Fumo era già coperta.

  La **descrizione** della creatura invece non è tradotta in nessun file: fa parte dei lotti D delle descrizioni (vedi «Non verificato»).
- **Tutte le creature del lotto:** per le 63 creature che hanno voci in T3, ogni azione passa da `actionTextIt` e nessuna esce in inglese (script di appoggio, «azioni senza italiano: 0»).
- **Misure:**
  - inizio 03:01 del 4/12;
  - estrazione committata alle 03:03;
  - preparazione (nomi, testi gemelli, manuale, advisor) e traduzione fino alle 03:13;
  - controlli e guardie mirate dalle 03:14 alle 03:16; poi report, `test:guardie` e PR.
- **Token:** vedi «Misure finali» in fondo.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/i18n/creatures-mc-texts/t03.it.json` (nuovo) | 145 testi tradotti. `names` è vuoto: l'estrattore non ha trovato nomi di capacità senza resa. |
| `docs/report/creature-t03.md` | Questo report. |

Nessun file di codice toccato: la traduzione si cerca al momento della resa (`summonTextIt`, `actionTextIt`), come in T1 e T2.

**Altri lettori controllati:**
- `actionTextIt` per tutte le azioni delle 63 creature;
- `parseUUIDAnnotation` per i 7 rimandi «Effect: …» (`creatureTextEffettiIt` verde, 0 rese diverse);
- le guardie dei testi (`creatureTextGuards`) e delle chiavi (`creatureTextKey`, `creatureChunks`);
- le chiavi orfane (3 file `*.orphans` della config isolata).

### Scelte di resa

- **Nomi** da `creatureNameIt`, `abilityNameIt`, `strikeNameIt`, `traitNameIt`, `getConditionNameIt` e `getContentNameIt` (azioni, incantesimi, oggetti), raccolti con uno script di appoggio nello scratchpad.
- **Testi gemelli già tradotti**, ripresi parola per parola, cambiando solo creatura e numeri:
  - Morso Peccaminoso ×3 (T2);
  - Movimento Nascosto (T2);
  - Percezione dell'Entropia e Anatomia Proteiforme (T2, verme del vuoto);
  - Gracidio Terrificante e Presa con la Lingua (T1, T2);
  - Ronzio Annegante e Cacciare la Preda (bestiario);
  - Veleno di Grioth e Shock Mentale (T1);
  - Armatura del Costrutto, Scivolare nella Terra, Acido Debole, Percezione del Movimento, Attacco di Branco;
  - Picchiata dell'Aquila e Trasportare (evocati);
  - Prosciugare l'Oggetto Legato (bestiario, vampiro);
  - Dipendente dall'Albero (dalla Dipendenza dall'Acqua della naiade, `lotto-1`);
  - Padrone del Cortile (dal Padrone della Casa del domovoi, T2);
  - Fare Leva (da Strappo di Denti della fata dei denti, `lotto-2`);
  - Timido (T2).
- **Cambiare Forma dei mannari** (Ratto Mannaro, Lupo Mannaro):
  - «werecreature» = **licantropo** (glossario, riga 333);
  - l'intestazione della forma segue il formato di T1 («Umano Mischia pugno +10 Danni 1d4+2 contundenti Ratto Taglia Piccola Velocità 9 m, scalare 3 m»);
  - Knockdown nel testo = **Sgambettare** (glossario), non «Atterramento» dell'intestazione «Knockdown (Animal Shape)».
- **Afflizioni:**
  - «Tiro salvezza di Tempra CD N», «Insorgenza», «Durata massima», «Stadio N», come T1;
  - «carrier with no ill effect» = «portatore senza effetti negativi» (bestiario, akata).
- **Condizioni** sempre con la maiuscola, anche dove l'inglese le scrive in minuscolo («enfeebled 1», «sickened 2», «slowed 1»), e accordate al soggetto (Nauseata, Infiacchita…).
- **Rimandi «Effetto: …»** (nessuno è noto al parser): ho usato il nome dell'intestazione.
  - Morso Peccaminoso, Anatomia Proteiforme, Dardo a Ventaglio, Resistenza Ganzi, Frustata di Coda (come il bestiario), Muco Caustico.
  - Tooth Tug = **Strappo di Denti** (nome approvato in `creatures-summon-abilities.json`).
- **Piani:** Netherworld = **Oltretomba** (D'ziriak, Bagliore).
- **Unità:**
  - 1 mile = 1,5 km (glossario, riga 324);
  - BT = Soglia di Rottura;
  - Flat DC = prova semplice CD.
- **Incantesimi:** Ammaliamento, Sonno, Forma Umanoide, Maledizione del Marinaio, Camminare sull'Acqua, Unione con le Piante, Velo di Riservatezza e i 12 di Incantesimi Ganzi (Presa Acida … Manovra Telecinetica), tutti da `spells.it.json`.
- **Oggetti:** Bomba di Colla Inferiore, Palla di Fumo Inferiore, Pozione Curativa Minore, catena chiodata, spada rhoka, kit di strumenti di cytillesh (come Medicina Dero, già tradotta in un altro file `creatures-*-texts`), arma di vetro del vuoto (T1).
- **Altri termini già presenti nei dati:**
  - «wight spawn» = progenie di wight (bestiario);
  - fiends = immondi;
  - monitors = monitor;
  - «fortune or misfortune effect» = «effetto di fortuna o di sfortuna»;
  - bow critical specialization = specializzazione critica dell'arco;
  - weak adjustments = aggiustamenti Debole;
  - Scent = Fiuto.

## Dopo la revisione di #468 (0 alte, 0 medie, 1 bassa; approvazioni dell'utente del 2026-12-04, riferite dal coordinatore)

- **B1:** in `t03.it.json`, Inghiottire Intero della Dionea Azzannatrice: «1d6 acido» → «1d6 da acido».
- **I 4 termini nuovi sono approvati dall'utente.**
  - Nel glossario ho aggiunto una riga per il lotto T3, sotto T1 e T2: sacchetto di erbe, dardi da balestra uncinati, ventaglio di alghe.
  - Prosciugare il Sangue e forma spirituale c'erano già (glossario e dati), quindi non sono stati ripetuti: dei 4 «termini nuovi» della tabella sotto, quei due erano in realtà già presenti.
- **Le 5 incoerenze con i lotti già uniti restano non toccate:** le corregge la sessione fix-fl-creature.
- **Controlli dopo i fix:** vedi «Comandi eseguiti», ultima riga.

## Termini nuovi (4)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| herbal sachet | sacchetto di erbe | sacchetto erboristico | Load Sachet (Erborista Centauro); segue l'intestazione già approvata «Caricare il Sacchetto» |
| Drain Blood (sotto-effetto) | Prosciugare il Sangue | Bere il Sangue | Wicked Bite (Guerriero Urdefhan); fa coppia con «Prosciugare la Vitalità», già in `abilityNameIt` |
| spirit form | forma spirituale | forma di spirito | Bonded Vessel (Cucciolo di Leone di Pietra) |
| hooked crossbow bolts / seaweed fan | dardi da balestra uncinati / ventaglio di alghe | quadrelli uncinati / ventaglio d'alghe | Fan Bolt (Cacciatore Athamaru); segue l'intestazione «Dardo a Ventaglio» |

### Incoerenze con nomi già approvati (segnalate, non toccate)

- **Curse of the Wererat.** L'intestazione dice «Maledizione del Topo Mannaro», ma la creatura è «Ratto Mannaro» (glossario: were- = ratto mannaro). Il testo non cita il nome.
- **Broad Swipe.** L'intestazione dice «Fendente Largo», ma Swipe = Sferzata (revisione di T2). Il testo non cita il nome.
- **Knockdown (Animal Shape).** L'intestazione dice «Atterramento (Forma Animale)», mentre Knockdown = Sgambettare. Nel testo del Lupo Mannaro ho scritto Sgambettare.
- **Tooth Tug.** Il nome approvato è «Strappo di Denti», ma il testo del bestiario (`lotto-2`, fata dei denti) chiude con «Effetto: Strappo al Dente». In T3 ho usato «Strappo di Denti». Non ho toccato `lotto-2`, che è nell'area della sessione dei fix.
- **Hellfire Breath.** L'intestazione dice «Soffio di Fuoco Infernale», un testo del bestiario (drago) «Soffio del Fuoco Infernale». In T3 ho usato l'intestazione.

### Errori dei dati inglesi (confrontati con i manuali in `Manuali txt`)

Come dopo le revisioni di T1 e T2, nell'«it» c'è il senso del libro. Se si preferisce la resa fedele ai dati, è nell'ultima colonna. L'«en» resta invariato, perché è la chiave.

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Alternativa fedele ai dati |
|---|---|---|---|---|
| Driade · Tree Dependent | «A naiad is bonded to a great tree» | MC1 (riga 20100 del .txt): «As naiad's water dependent, but the dryad bonds to a single great tree» | «Una driade è legata a un grande albero» | «Una naiade è legata…» |
| Dvorovoi · Master of the Yard | «A domovoi must spend a week in a place» | MC2 (riga 16099): «As domovoi's Master of the Home, except the dvorovoi…» | «Un dvorovoi deve trascorrere una settimana…» | «Un domovoi deve…» |
| Lupo Mannaro · Change Shape | «Damage 1d4+8» senza tipo | MC1 (riga 28489): «fist +11 for 1d4+8 bludgeoning» | «Danni 1d4+8 contundenti» | «Danni 1d4+8» |
| D'ziriak · Dazzling Burst | il testo ripete l'intestazione: «Dazzling Burst 2 (light, visual)» | MC2 (riga 11732): è l'intestazione della capacità (2 azioni, tratti) | ripetizione tolta | «Esplosione Abbagliante 2 (luce, visivo)» in testa al testo |
| Draxie · Draxie Dust | mancano i numeri 1-4 della tabella del d4 | MC1 (righe 26563-26570): «1 The target… 2… 3… 4…» | numeri 1-4 rimessi | i quattro effetti senza numero |
| Cucciolo di Leone di Pietra · Inhabit Vessel | «Melee A Jaws +10»: la «A» è il simbolo di un'azione | — | «Mischia fauci +10» | «Mischia A fauci +10» |
| Kuribu · Blessed Aspect | «attack modifer» (refuso) | MC2 (riga 2007): «attack modifier» | «modificatore di attacco» | uguale |

Errori presenti anche nel libro: ho tradotto il senso evidente.

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Furtivo Xulgath · Mask Stench | «The stalker masks their stench» (MC1, riga 29050) | «Il furtivo maschera il suo fetore» |
| Lacridaemon · Venomous Spray | «The lacridaemon's begins to weep» (MC2, riga 6358) | «Il lacridaemon inizia a piangere» |
| Mago Bambola · Magic Hat | «Frequency one per day» (MC2, riga 21205) | «Frequenza una volta al giorno» |

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part 3 --expect-first poppet-mage`: t03 scritto, 145 voci, 0 nomi senza resa. Confini T1/T2/T3 identici al report di T1. Commit `da8911dad`.
- Confronto con il commit di estrazione (script nello scratchpad):
  - 145 voci, 0 differenze in `en`, `name`, `creatures`;
  - 0 «it» vuoti;
  - dadi e CD uguali all'inglese in tutte le voci;
  - nessuna unità imperiale.
- Stesso estrattore con `--dry`: 145 voci, già tradotte 145, nessuna «ATTENZIONE». Commit della traduzione `e8a523a18`.
- Resa di tutte le azioni delle 63 creature con `actionTextIt` (vite-node): 0 azioni in inglese. Per il Ratto di Cenere: Esalazioni Fetide e Visione nel Fumo in italiano.
- `npx vitest run` (maxForks=2) su 11 file, 117 test verdi; «effetti con resa diversa dal parser: 0». I file sono:
  - `creatureTextGuards`, `summonTexts`, `creatureChunks`, `creatureTextKey`, `creatureTextEffettiIt`;
  - `nomiDuplicati`, `glossarioVietati`;
  - `summonLocalization`, `creatureD1`, `luoghiGolarion`, `summonTexts.caricamento`.
- `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`: 3 file, 5 test verdi, nessuna chiave orfana.
- test:guardie: verde in 259 s (03:17:38-03:22:04), tutte e tre le corse: principale 63 file, 4.276 test; audit 12 file, 160 test; isolati 1 file, 2 test.
- `fascia.mjs` (vite-node, scratchpad): 325 creature della fascia, 0 azioni in inglese.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<2 file>"`: VERDE (03:22:32-03:23:50).
- **Dopo i fix della revisione** (03:59):
  - confronto con l'estrazione: 0 differenze, dadi e CD uguali;
  - 7 file e 75 test verdi: `creatureTextGuards`, `summonTexts`, `creatureChunks`, `creatureTextKey`, `creatureTextEffettiIt`, `nomiDuplicati`, `glossarioVietati`;
  - chiavi orfane (config isolata): 3 file e 5 test verdi;
  - `test:guardie` e `check:delegato` non rilanciati: dopo il loro giro sono cambiati solo un «it», il glossario e il report.

## Checklist

1. **Test rosso prima del fix:** n.a. Nessuna logica cambiata; le guardie dei testi sono già scritte e girano su tutti i file.
2. **Stringhe in entrambe le lingue:** sì. L'inglese resta la chiave; l'italiano c'è per tutte le 145 voci.
3. **Nomi inglesi nell'interfaccia italiana:** sì. Distanze in metri, niente ft, lb o miglia (guardia verde). Restano in originale solo i nomi propri già approvati (tatzlwyrm, warg, akizendri, d'ziriak, divoynik, dvorovoi, esobok, ganzi, grothlut, kuribu, lacridaemon, twigjack, urdefhan, vermlek, vishkanya, wight, strix, tengu…).
4. **Slug e `_id`:** n.a. (nessun registro).
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati salvati:** n.a.
8. **Desktop e mobile:** le stesse stringhe passano per la stessa funzione di resa. Le ricette sotto coprono 1440 e 375.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì. I conteggi vengono dall'estrattore e dagli script di confronto.
11. **Regola dal manuale:** n.a. per le regole. Gli errori dei dati sono confrontati con il Monster Core 1 e 2 (tabelle sopra).
12. **Advisor:** consultato prima di scrivere e prima di dichiarare finito (sezione «Advisor»).
13. **Estensione ad altri oggetti:** n.a.
14. **Test di tutta l'area:** sì. Ho lanciato i test che leggono i `creatures-*-texts` (`creatureTextSources`) e le guardie di glossario e nomi.
15. **Tutte le strade dello stesso dato:** sì.
    - Rimandi «Effetto:» controllati con `parseUUIDAnnotation`.
    - Azioni rese con `actionTextIt` per tutte le creature del lotto.
    - I nomi nel testo coincidono con le intestazioni (`abilityNameIt`), salvo le incoerenze segnalate sopra.
16. **Collisioni e doppioni:** sì. «Nessuna chiave in due file» è verde (`creatureTextGuards`); l'estrattore esclude i testi delle altre cartelle e quelli già visti.

## Test visti rossi prima del fix

Nessuno: il lotto aggiunge solo traduzioni, senza logica. Le guardie erano verdi già al primo giro sul file tradotto.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e 375. Nessuna fixture: sono creature dell'archivio.

- **Ratto di Cenere** (Cinder Rat).
  - Passi: cerca «Ratto di Cenere» e apri la scheda.
  - Atteso in Esalazioni Fetide: «(Aura, Fuoco) 1,5 m. Una creatura che entra nell'aura o vi inizia il suo turno deve riuscire in un tiro salvezza di Tempra CD 22 o diventare Nauseata 1. Tutto ciò che si trova nell'aura, compreso il ratto di cenere, è Occultato dal fumo.»
  - Atteso in Visione nel Fumo: «La creatura ignora la condizione Occultato causata dal fumo.»
  - Da guardare e segnalare: la descrizione resta in inglese («These oversized rodents…»), perché non è ancora tradotta. Vanno controllati anche sensi, immunità e debolezze (scurovisione, sanguinamento, fuoco, freddo 5, acqua 5): non li ho verificati.
- **Megera del Mare** (Sea Hag).
  - Passi: cerca «Megera del Mare» e apri la scheda.
  - Atteso in Congrega: «(Mentale, Occulto) Una megera del mare aggiunge Forma Umanoide, Maledizione del Marinaio e Camminare sull'Acqua agli incantesimi della propria congrega. La sua CD degli incantesimi quando guida una congrega è 20. Congrega»
- **Ratto Mannaro** (Wererat).
  - Passi: cerca «Ratto Mannaro» e apri la scheda.
  - Atteso in Cambiare Forma: inizia con «(Concentrazione, Polimorfismo, Primordiale) Umano Mischia pugno +10 Danni 1d4+2 contundenti Ratto Taglia Piccola Velocità 9 m, scalare 3 m Il licantropo assume la sua forma umanoide, ibrida o animale.» Il dado 1d4+2 deve restare cliccabile.
- **Sciame di Fate dei Denti** (Tooth Fairy Swarm).
  - Passi: cerca «Sciame di Fate dei Denti» e apri la scheda.
  - Atteso in Fare Leva: contiene «deve riuscire in una prova semplice CD 5 per Lanciare un Incantesimo, a meno che l'incantesimo non abbia il tratto Celato» e finisce con «Effetto: Strappo di Denti».
- **Driade** (Dryad).
  - Passi: cerca «Driade» e apri la scheda.
  - Atteso in Dipendente dall'Albero: «Una driade è legata a un grande albero. Se resta a più di 90 m da esso per 24 ore o più, ottiene gli aggiustamenti Debole finché non vi fa ritorno. Può eseguire un rituale di 24 ore per legarsi a un nuovo grande albero.»
- **Falco Zefiro** (Zephyr Hawk), l'ultima creatura della fascia.
  - Passi: cerca «Falco Zefiro» e apri la scheda.
  - Atteso in Attacco Rotante: inizia con «Il falco zefiro Vola fino a metà della sua Velocità, effettua due Colpi d'ala».

## Non verificato

- **Descrizione del Ratto di Cenere.** È in inglese, perché nessun file `creatures-descriptions` la contiene; appartiene ai lotti D delle descrizioni (piano-creature.md). Lo stesso vale per le altre creature del lotto senza descrizione tradotta. Se i QA intendevano anche la descrizione, serve un lotto apposito: decisione del coordinatore.
- Sensi, immunità, debolezze e righe della scheda del Ratto di Cenere: non verificati. Il convertitore li tiene in inglese («darkvision; smoke vision», «bleed, fire, …», «cold 5, water 5»); non ho controllato se la resa a schermo li traduce.
- Nessuna verifica nel browser; `qa:lingua-layout` non lanciato.
- Non lanciati la suite completa, `test:isolated` per intero (lanciati solo i tre test delle chiavi orfane) e gli audit: sono controlli del coordinatore.

## Advisor

2 consultazioni:
1. **Prima di scrivere.** Ha portato:
   - la lettura di `creatureTextGuards`;
   - la verifica di tutta la scheda del Ratto di Cenere (non solo della voce in T3);
   - la ricerca dei testi gemelli per testo e non solo per nome (naiade, domovoi, fata dei denti);
   - i rimandi «Effetto:» con il nome dell'intestazione (Strappo di Denti);
   - le incoerenze da segnalare (Topo/Ratto Mannaro, Fendente Largo, Atterramento);
   - il controllo sul libro di Magic Hat, del Lupo Mannaro, del D'ziriak e del Lacridaemon;
   - il commit prima delle guardie.
2. **Prima della PR.** Ha portato:
   - la prova della fascia su tutte le 325 creature (`fascia.mjs`), non solo sulla somma;
   - il controllo del tratto «extradimensionale» (coincide con `traitLabel.ts`);
   - `check:delegato`;
   - il Kuribu spostato tra gli errori dei soli dati;
   - due frasi non verificate riscritte (cytillesh, sensi e immunità).

## Lezione nuova / Candidato strumento

- Candidato strumento (già proposto in T1 e T2, terzo lotto con lo stesso lavoro a mano): uno script di appoggio raccoglie i nomi italiani del lotto e i testi gemelli già tradotti. Un'opzione `--glossario` di `extract-mc-texts.mjs` farebbe lo stesso per T4-T15. Conviene cercare i gemelli **per testo**, non solo per nome: Tree Dependent, Master of the Yard e Pry hanno un gemello con un altro nome.
- Candidato strumento: un controllo «azioni senza italiano» per lotto (lo script `cinder.mjs`: per ogni creatura del lotto, `actionTextIt` di ogni azione) direbbe subito se una creatura segnalata dai QA esce tutta in italiano. Lo vedrebbe un test sui `creatures-mc-texts` che rende le creature della fascia.

## Misure finali

- **Tempi** (4/12):
  - inizio 03:01;
  - traduzione scritta e committata alle 03:14, cioè 13 minuti dall'inizio, letture comprese;
  - guardie mirate 03:15-03:16;
  - `test:guardie` 03:17-03:22;
  - `check:delegato` 03:22-03:24;
  - fine circa 03:26, con la PR.
- **Caratteri:** 43.591 inglesi → 49.180 italiani.
- **Token:** contesto della sessione a 331.949 token (83 % di 400.000) alle 03:17, di cui 247.153 di messaggi. Quota settimanale «tutti i modelli» al 54 % (il dato di partenza non è stato letto; T2 aveva chiuso al 53 %). Il file è stato scritto con una sola scrittura di circa 100.000 caratteri (inglese più italiano).
