# L7 · Numeri e situazioni

## Ritocco PR #806 · `rogue-25` al 1° livello · base `9c055ac5c`

Errore del banco. In *Impossible Magic*, p. 91, la Dedizione conferisce l’eidolon («You gain an eidolon»). Solo `basic-summoner-spellcasting` conferisce il lancio («You gain the Cast a Spell activity»). Il JSON di `eldritch-trickster` permette comunque la scelta di Carisma come chiave di classe («You can choose the spellcasting ability score for the multiclass archetype you chose as your key ability score»).

Togliendo la Dedizione, l’aumento di classe torna a Destrezza e Carisma scende da +3 a +2. Il blocco neutro letto da `readSheet` usa ancora Carisma. Prima della correzione il nuovo test di rimozione in `numeri.cert.test.ts` ha riprodotto i due scarti del giro completo, attacco 5 → 6 e CD 15 → 16. Ora `effettoChiave` in `numeri.ts` applica a entrambi i valori la variazione del modificatore ricostruita dagli aumenti del copione. Nessuna modifica all’app o al registro, cricchetto invariato a 16.

Altri lettori controllati: `classKeyAbility`, `recalcAbilitiesSkills`, `rogueChoices`, `dedicationSpellcasting`, `recalcSpells`, `spellStats` e `readSheet`.

Verifiche con `CERT_PARTI=14 CERT_PARTE=10` e massimo due processi Vitest. Numeri e situazioni 54/54 in 92,48 s, zero scarti numerici sui quattro personaggi. Tempi individuali in secondi per `rogue-11` 18,33, `rogue-25` 17,27, `bard-04` 16,28 e `bard-18` 9,65. Stima sui 55 di 14,1 minuti più avvio, senza ripetere il giro intero. Registro, piano e cicli di importazione 344/344 in 54,80 s.

Superati anche `npx.cmd tsc -b --noEmit` ed ESLint sui due file TypeScript modificati. Verifiche limitate al ritocco, senza ripetere `test:guardie`, `check:delegato` o la suite completa.

## Secondo correttivo PR #806 · base `59c1b1104`

Il resoconto del primo correttivo resta sotto come storico. Intervento confinato al banco, ai test L7, al registro e a questo report. Nessun commit. I valori vengono caricati solo dal banco. Le regole integrative del pilota sono ricavate dai manuali e dalle descrizioni, in attesa della centralizzazione in L4.

### Test visti rossi prima del fix

Con `CERT_PARTI=14 CERT_PARTE=0` e filtro `^(?!misura tutti)`, 11 rossi, 38 verdi e una prova integrata esclusa. Le prove sono in `numeri.cert.test.ts` (N) e `situazioni.cert.test.ts` (S).

| Rilievo | Prova e guasto osservato | Correzione |
|---|---|---|
| 5 | N5b accettava Carisma con sola Int +2 | Ricostruzione degli attributi al livello della scelta e confronto per fonte. |
| 10 | N10 non vedeva maestro al 3° | Grado esatto dalla risposta di Canny Acumen, confronto anche sul totale e sulla stampa. |
| 12 | S12b accettava −1 con Spaventato 2 | Delta per condizione e statistica. |
| 17 | S17b accettava +4 con Incredible Initiative | Totale assoluto con e senza bonus. |
| 18 | N18b perdeva il danno e due confronti su Lingering Composition | Richieste distinte per riga e concessione, oltre a quelle per livello. |
| 19 | N19 non segnalava né d6 né −5/−10 | Regola del Pugno applicata nel percorso ordinario. |
| 21 | N21b consumava Artigianato due volte | Scelte ordinate, sostituzione di Religione distinta dalla scelta divina. |
| 23 | N23b non intercettava la stampa alterata | Conteggi nella sezione di ogni fonte e grado nelle intestazioni e nelle statistiche. |
| Nuovo 1 | N nuovo 1 pretendeva Carisma per il solo eidolon | Richiesti blocco e chiave dalle concessioni effettive. |
| Nuovo 2 | N nuovo 2 aspettava 16 invece di 8 su 14 abilità | La rimozione conserva la competenza già sostituita. |
| Nuovo 3 | N nuovo 3, ripetuto con l'id reale di Shelyn, dava `crafting (0 → 1)` | Prima abilità divina fra le fisse del Vendicatore. |

Seguito aperto, nuovo 4. Una NonOfferta dichiarata successiva a uno scarto può impedirne il trasferimento in `errori`. Il registro attuale non ha rifiuti di sessione.

Altri lettori controllati: `readSheet`, `activeRules`, `fighterWarriorOfLegend`, `rogueAvenger`, `specializationSkills`, `featSkillGrantWalk`, `sheetStats`, `initiativeSkill`, `conditionModifiers`, `spellSources`, `dedicationSpellcasting`, `recalcSpells`, `spellListData`, `spellHeightening`, `printStrikes`, `printSpells`, `printSpellPage`, L5 e L6.

### Cause del giro completo e cricchetto

Il log ricevuto contiene 374 scarti di livello e 13 di rimozione. Le sette cause spiegano tutti i 387 scarti su 13 personaggi. Le prime quattro producono 230 falsi positivi. Le ultime tre producono 157 scarti dell'app. Due ulteriori difetti dell'app emergono aumentando la precisione dei confronti.

| Causa | Scarti del log | Esito e riferimento |
|---|---:|---|
| Evocatore, rogue-24 e 25 | 154 | Banco. La Dedizione da sola non crea un blocco. Nella rimozione si confrontano i valori del blocco neutro senza imporre Carisma. Impossible Magic p. 91, `summoner-dedication` «You gain an eidolon» e `basic-summoner-spellcasting` «You gain a spell repertoire and two cantrips». |
| Multitalented, rogue-04 dal 13° | 16 | Banco. Conservare il genitore evita che l'isolamento cancelli anche la Dedizione. Player Core p. 65 «You gain a 2nd-level multiclass dedication feat». War of Immortals p. 56, `animist-dedication` «You're trained in the spell attack modifier and spell DC statistics». |
| Due Dedizioni, rogue-19 dal 9° | 12 | Banco. Identificazione per archetipo. Il blocco principale ora è del Chierico, lo Psichico è nella seconda voce. La sostituzione del blocco non cambia la chiave di nessuna delle due fonti. |
| Toughness, rogue-10, 18, 26, 35 e bard-14 | 48 | Banco. Player Core p. 263 «Increase your maximum Hit Points by your level». Una volta dal livello di acquisizione. |
| Surprise Attack, rogue-05, 06 e 35 | 60 | App, `causa/vendicatore`. Player Core p. 167, `classes/rogue.json:164-166` dal 1°. War of Immortals p. 58, `avenger` «You do not gain the … Surprise Attack … class feature». `activeRules.ts:842-849` e `fighterWarriorOfLegend.ts:47-48` lo includono fra i privilegi e quindi nei fatti. `initiativeSkill.ts:57-59` invece lo esclude correttamente per il tiro. |
| Deep Lore, bard-01 dal 18° | 96 | App, `causa/deep-lore`. Player Core p. 107 «Add one spell to your repertoire of each spell rank you can cast». `spellListData.ts:79-111` non aumenta i limiti. `deepLore.ts:174-202` aggiunge solo le scelte salvate. 29 ranghi × tre riscontri più nove delta alla rimozione. |
| Ultimate Polymath, bard-06 al 20° | 1 | App, `causa/ultimate-polymath`. Player Core pp. 97–98 e 107, `polymath` «Muse Spell … Phantasmal Minion», `ultimate-polymath` «All of the spells in your repertoire are signature spells for you». `spellListData.ts:39-44` aggiunge la magia della musa, `spellHeightening.ts:266-267` controlla solo la lista salvata. 77 su 78. |
| Psichico, rogue-19 dal 10° | nuovo | App, `causa/chiave-psichico`. Dark Archive Remastered p. 48, «the attribute you used to qualify for the archetype». Carisma +2 e Int +0 al 1°. `dedicationSpellcasting.ts:255-258` sceglie Int al pareggio al 10°. Undici chiavi errate e dal 15° anche sei attacchi e sei CD. |
| Pietrificato, entrambe le classi | nuovo | App, `comune/pietrificato`. Player Core p. 445 «AC 9, Hardness 8». `sheetStats.ts:178-243` e `conditionModifiers.ts:489-545` mantengono la CA di partenza. Lo schema richiede una classe. La voce è registrata sotto Ladro e richiesta su ogni Ladro e ogni Bardo. |

Il cricchetto passa da **11 a 16** (+4 numeri, +1 situazioni). Il registro conserva le 11 voci di piano. Per ogni causa l'elenco delle manifestazioni è una fotografia del seme 1, separata dal calcolo degli attesi. Si consuma una sola copia di ogni scarto esatto e si segnala una voce superata anche se manca una sola manifestazione. I confronti restano attivi. Una variazione del piano può richiedere la revisione della fotografia.

### Regole integrative del banco

- Player Core pp. 104 e 264. `eclectic-skill` «Your proficiency bonus to untrained skill checks is equal to your level» e `untrained-improvisation` «your full level at 7th level». La seconda fonte copre già tutto il livello quando diventa disponibile la prima.
- Player Core pp. 217, 253 e 256. `cleric-dedication` «for each of these skills in which you were already trained, you instead become trained in a skill of your choice». `canny-acumen` «You become an expert in your choice. At 17th level, you become a master in your choice». `incredible-initiative` «You gain a +2 circumstance bonus to initiative rolls».
- Player Core pp. 277, 299 e 402. Pugno umano di base 1d4 agile, penalità −4/−8. Gli innati danno addestrato, esperto dal 12°, conservando il grado migliore.
- Player Core pp. 442–446 e `conditions/*.json`. Spaventato «a status penalty equal to this value to all your checks and DCs», Affaticato «a –1 status penalty to AC and saving throws». Le condizioni graduate sono provate a 2, una alla volta, prima del decadimento. Si confrontano i delta diretti e quelli derivati, compresa la CA di chi è privo di sensi (−4 di status e −2 di circostanza una sola volta). Il JSON di Nauseato rimanda a una chiave localizzata, il testo del manuale specifica prove e CD.

### Verifiche e tempi del secondo correttivo

`npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati` con `CERT_PARTI=14`, un processo di verifica alla volta, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Verdi le parti 0, 3, 4, 5, 7, 9 e 12, 53/53 per parte. Ultimi tempi in ordine 103,68 · 115,01 · 108,48 · 109,46 · 120,95 · 118,36 · 98,75 s. Le parti 3, 4, 5 e 7 precedono l'ultimo ampliamento delle richieste sui tiri salvezza, sull'addestramento e sui distintivi e l'ordinamento per indice delle risposte. Dopo il ritocco ho verificato 9, 12 e ripetuto 0. Le prove iniziali sulle parti 3, 4 e 12 hanno riprodotto rispettivamente 18, 32 e 1 scarti del log.

Il campione di 28 PG copre 560 livelli, 129 talenti distinti in 350 copie e 1.897 attivazioni. Dei 188.115 confronti, 188 hanno dato gli scarti dichiarati e nessuno ha prodotto scarti nuovi. Rimangono 1.699 occorrenze senza atteso completo, comprese situazioni senza variazioni dirette. Media 18,38 s a personaggio, 5,54 s per le situazioni. Stima in serie sui 55 di 16,85 minuti più avvio, consigliate ancora 14 parti. Tempi individuali in millisecondi, sessione con controlli per livello, rimozioni, situazioni. N conta i confronti, R gli scarti prima del registro, M le occorrenze prive di atteso.

| Parte | PG | Livelli | Rimozioni | Situazioni | Copie | Attivazioni | N | R | M |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | rogue-01 | 14088 | 864 | 6995 | 12 | 68 | 6717 | 1 | 70 |
| 0 | rogue-15 | 10880 | 739 | 5222 | 13 | 68 | 6656 | 1 | 89 |
| 0 | rogue-29 | 10665 | 849 | 4743 | 13 | 64 | 6005 | 1 | 50 |
| 0 | bard-08 | 8940 | 781 | 5548 | 12 | 69 | 7819 | 1 | 83 |
| 3 | rogue-04 | 12452 | 843 | 6662 | 13 | 70 | 6563 | 1 | 57 |
| 3 | rogue-18 | 11164 | 779 | 5857 | 13 | 67 | 6464 | 1 | 49 |
| 3 | rogue-32 | 11709 | 669 | 4550 | 12 | 66 | 5786 | 1 | 65 |
| 3 | bard-11 | 12845 | 781 | 4728 | 15 | 69 | 7742 | 1 | 50 |
| 4 | rogue-05 | 11275 | 887 | 7324 | 12 | 69 | 6906 | 21 | 57 |
| 4 | rogue-19 | 17557 | 900 | 4752 | 14 | 66 | 5855 | 24 | 51 |
| 4 | rogue-33 | 11929 | 729 | 4414 | 12 | 65 | 5433 | 1 | 121 |
| 4 | bard-12 | 7926 | 632 | 4045 | 12 | 69 | 7376 | 1 | 47 |
| 5 | rogue-06 | 16786 | 1029 | 6432 | 12 | 69 | 6358 | 21 | 65 |
| 5 | rogue-20 | 14685 | 826 | 4678 | 13 | 64 | 5739 | 1 | 46 |
| 5 | rogue-34 | 9639 | 634 | 4936 | 12 | 67 | 5785 | 1 | 48 |
| 5 | bard-13 | 8251 | 684 | 4362 | 12 | 68 | 7481 | 1 | 46 |
| 7 | rogue-08 | 14265 | 882 | 5838 | 13 | 68 | 6228 | 1 | 100 |
| 7 | rogue-22 | 13163 | 887 | 6073 | 13 | 67 | 6206 | 1 | 54 |
| 7 | bard-01 | 12595 | 877 | 6099 | 12 | 71 | 7871 | 97 | 68 |
| 7 | bard-15 | 11996 | 973 | 6529 | 12 | 70 | 8211 | 1 | 48 |
| 9 | rogue-10 | 14853 | 861 | 8910 | 13 | 71 | 6986 | 1 | 64 |
| 9 | rogue-24 | 17478 | 1034 | 6033 | 13 | 67 | 5663 | 1 | 50 |
| 9 | bard-03 | 13217 | 776 | 5863 | 12 | 69 | 7483 | 1 | 61 |
| 9 | bard-17 | 7784 | 656 | 4066 | 12 | 68 | 7619 | 1 | 46 |
| 12 | rogue-13 | 11179 | 761 | 6192 | 13 | 69 | 6089 | 1 | 52 |
| 12 | rogue-27 | 14384 | 939 | 5662 | 13 | 64 | 5866 | 1 | 65 |
| 12 | bard-06 | 8471 | 590 | 4577 | 12 | 68 | 7833 | 2 | 49 |
| 12 | bard-20 | 7022 | 560 | 4054 | 10 | 67 | 7375 | 1 | 48 |

- Vitest ordinario con gli stessi limiti e `--silent` su `eccezioni.test.ts`, `banco/piano.test.ts`, `utils/importCycles.test.ts` e `certificazione/talenti.test.ts`. Verdi 356/356 in 61,24 s. Totale sulle ultime esecuzioni per parte e per file **727/727** (409 distinti).
- Verdi `npx.cmd tsc -b --noEmit`, `npx.cmd eslint` sui cinque file TypeScript modificati e `git diff --check`.
- **test:guardie: verde in 589 s** con `npm.cmd run test:guardie`, inclusa la rigenerazione preliminare dei dati. Principale 96 file in 362 s, audit 14 in 149 s, isolati 3 in 78 s. Totale 6.256 test superati e 35 saltati dalla configurazione. Il conteggio dei processi con `Get-CimInstance` era negato e la richiesta di elevazione non è andata a buon fine. Prima dell'avvio ho verificato con `Get-Process` che gli altri processi Node attivi fossero terminati. Rimaneva il solo processo inattivo avviato il 13 dicembre.

### Checklist del secondo correttivo

1. **Rossi** · Sì per gli undici rilievi. Le prove aggiuntive sulla classificazione degli scarti, l'iniziativa del Vendicatore e la CA della statua sono controlli positivi.
2. **Stringhe** · N.a., diagnostica del banco.
3. **Nomi a schermo** · N.a., nessun testo della scheda.
4. **Identificatori** · Sì, risoluzione dal loader, prove con slug e id.
5. **Livello** · Sì in salita dal 1° al 20°. Discesa fuori dal lotto.
6. **Pannello** · Nessuna riga aggiunta.
7. **Inventario** · Nessuna scrittura di derivati.
8. **Desktop e mobile** · N.a., nessuna UI modificata.
9. **Doppia applicazione** · Prova di rimozione con due sostituzioni della stessa competenza.
10. **Report** · Conteggi da log per parte.
11. **Manuali** · Riferimenti e frasi sopra. Nessun contrasto sulla regola applicata.
12. **Advisor** · Nessuna consultazione, strumento non disponibile.
13. **Estensioni** · Solo il pilota Umano Ladro/Bardo senza equipaggiamento.
14. **Test di area** · Strati L7 e controlli mirati del banco. Nessuna modifica dell'app.
15. **Lettori** · Elencati sopra.
16. **Collisioni** · Prova di copia eccedente e manifestazione mancante, confronto per sezione della stampa.

### Non verificato e seguiti

Nessun giro intero, build, suite completa, browser o CI. I 27 PG fuori campione restano al coordinatore. Nessun intervento sulle cinque cause nell'app. I confronti delle condizioni riguardano le statistiche misurate, non tutti i possibili tiri al tavolo, le durate o gli effetti situazionali legati al bersaglio. Le scelte di preparazione delle Dedizioni possono essere incomplete e i conteggi di stampa sono confrontati con le scelte effettive e il limite, separatamente. Per due caratteristiche entrambe sufficienti senza scelta esplicita, il banco non può stabilire una chiave univoca. Serve in L4 una rappresentazione esplicita dei delta integrativi. Nessuna modifica visiva da ricontrollare nel browser.

`check:delegato` omesso perché `scripts/check-delegato.mjs:202` imposta tre fork, oltre il limite di due. Candidato strumento per il coordinatore, un'opzione di quello script per rispettare il limite locale.

## Storico del primo correttivo

## Esito

Primo correttivo della PR #806, branch `claude/cert-l7`, base `0ecb60028`. Modificati solo i due moduli L7, i loro test, il registro condiviso in coda, il relativo cricchetto e questo report. Nessun commit. I dati dell'atteso vengono caricati dal banco con `caricaAtteso()`. Nessun intervento sull'app o sulle tabelle.

Tutti i 33 rilievi sono veri. 27 chiusi, 6 con copertura parziale fino all'integrazione dei dati di atteso-2. Le parti 0 e 8 e i test delle eccezioni sono verdi.

## Rilievi della revisione

La colonna prova riporta il numero del test in `numeri.cert.test.ts` (N) o `situazioni.cert.test.ts` (S). «M» segnala che l'atteso non basta a certificare tutta la regola e indica il lavoro per atteso-2. Una proprietà più debole o un dato sintetico usato per provare il confronto non sostituiscono il valore mancante.

| N. | Esito | Motivazione e intervento | Prova |
|---:|---|---|---|
| 1 | Vero | La quantità testuale diventava NaN. Espansione del delta per ogni rango con slot, anche nella rimozione. | N1 toglie l'ultimo posto al 18° e al 19°. |
| 2 | Vero | Il rango minimo non determina la distribuzione. Risoluzione dei singoli `added` nel catalogo degli incantesimi. | N2 respinge 6/3 invece di 5/4. |
| 3 | Vero | Eclectic Skill riguarda solo chi non è addestrato. Il contributo entra in entrambi i confronti. | N3 Atletica senza +8, controllo su addestrata. |
| 4 | Vero | Prima il genitore perdeva anche il figlio senza includerne gli effetti. Ora si sottraggono le copie rimaste della stessa fonte e si cumulano delta e addestramenti persi. | N4 Maestro senza il punto, figlio conservato come controllo. |
| 5 | Vero | L'identificatore del blocco principale è `class`. La chiave viene dalla Dedizione e dalla scelta, verificata anche nella rimozione. | N5 Mago basato su Carisma. |
| 6 | Vero | Il limite di grado non certificava gli aumenti. Ricostruzione dalla sequenza delle scelte e dai posti salvati, controllo di grado e totale. | N6 Occultismo fermo a esperto. |
| 7 | Vero | Il grado positivo non prova la sostituzione. Al 1° si contano anche le scelte libere distinte oltre alle fisse. | N7 Vendicatore con tre scelte anziché quattro. |
| 8 | Vero · M | La concessione iniziale non basta. Al raggiungimento di leggendario si controlla anche l'aumento. Serve una progressione esplicita per il grado esatto quando la voce non la specifica. | N8 Conoscenze Bardiche rimaste addestrate. |
| 9 | Vero | La scelta del ramo dipendeva dal lettore. Ora si controllano la modalità richiesta dal talento e le righe del repertorio. | N9 dieci scelte anziché tutto il repertorio. |
| 10 | Vero · M | Il grado di scheda non può certificare il proprio totale. Il derivato di classe si verifica a parte. Manca la progressione dei talenti generali, inclusa Canny Acumen. | N10 con aumento sintetico a esperto rifiuta maestro. |
| 11 | Vero · M | Tolti i lettori del ricalcolo. La controprova usa la scelta e le opzioni indipendenti di L5. Servono le corrispondenze complete delle fonti variabili in L4. | N11 seconda abilità della stirpe errata. |
| 12 | Vero · M | Una condizione attiva poteva essere inerte. Per Spaventato si verifica il calo di prove e CD. Mancano i delta delle condizioni. | S12 CA, Tempra e attacco invariati. |
| 13 | Vero | La clausola «against that attack» faceva perdere la CA. | S13 parser e spunta senza +2. |
| 14 | Vero | Il selettore plurale dei tiri per colpire include l'attacco magico. | S14 solo il Colpo aumenta. |
| 15 | Vero | Il ciclo dipendeva dalle opzioni restituite. L'elenco delle debilitazioni dovute parte dai requisiti della tabella. | S15 precisione assente. |
| 16 | Vero | Dadi persistenti e ordinari si verificano separatamente, inclusa l'assenza nell'altro campo. | S16 3d6 nel Colpo. |
| 17 | Vero · M | Una differenza costante sopravviveva alla perturbazione. In assenza di buff il tiro deve coincidere con la base. Servono i bonus specifici dell'iniziativa. | S17 +2 costante con Furtività. |
| 18 | Vero | Il cricchetto riceve anche le differenze tra conteggi richiesti ed eseguiti per voce. | S18 sintassi non riconosciuta, nessun errore di valore, due confronti mancanti. |
| 19 | Vero · M | Il Pugno aveva due lettori coincidenti. Controllo della sequenza e proiezione delle penalità. Servono i dadi base e le penalità dell'agile. | N19 con dati sintetici rifiuta d6 e −5/−10. |
| 20 | Vero | La prima componente nascondeva le altre. La proiezione conserva tipo e termini successivi. | N20 +2 di precisione spurio. |
| 21 | Vero | La prima abilità divina non è necessariamente la scelta. Si risolve la risposta fra le alternative, distinguendo la sostituzione. | N21 Shelyn con Esibizione. |
| 22 | Vero | I punti non provano la presenza dell'incantesimo. Controllo di concessioni e aggiunte nella lista e in pagina 4. | N22 manca Lingering Composition. |
| 23 | Vero | La pagina può divergere dal modello. Verifica dei conteggi stampati e delle statistiche dei gruppi di focalizzazione e innati. | N23 due rapporti alterati. |
| 24 | Vero | Assenza e zero confluivano nello stesso numero. Ora si confronta anche la presenza. | N24 riga del Pugno a zero perduta. |
| 25 | Vero | Le sole copie finali nascondevano le lacune di pianificazione. Confronto dell'intero inventario atteso col piano e delle copie col singolo copione. | N25 undici assenze reali, poi rimozione del Mago. |
| 26 | Vero | Gli elenchi vuoti eliminavano la prova. Per il Bardo si richiedono spunta, offerta e carta della composizione. | S26 spunta e offerte scomparse. |
| 27 | Vero | Risolta la corrispondenza tra `weakness` e `weakness-vicious`. Confronto del numero nella fonte. | S27 debolezza 4. |
| 28 | Vero | Una riga priva del vincolo passava. Verifica di critico, Tempra e CD riportata. | S28 nessun critico e CD 30 anziché 32. |
| 29 | Vero | Il GM copriva l'assenza ordinaria. Verifica separata delle due offerte. | S29 Furtività disponibile solo al GM. |
| 30 | Vero | L'indice valido poteva superare la lunghezza del piano. | N30 indice 55 su 56 con 55 personaggi. |
| 31 | Vero | Il rifiuto interrompeva tutti i copioni. Gestione di NonOfferta per singolo personaggio. | N31 primo rifiutato, secondo visitato. |
| 32 | Vero | La presenza di un operatore non bastava. Lettura dell'attributo esplicito e impronta delle formule supportate, da rivedere a ogni modifica. | N32 Tempra da conMod a wisMod. |
| 33 | Vero | Diagnostica uniformata a «incantesimi distintivi». | Controllo del testo, N9. |

## File e comportamento

- `src/certificazione/strati/numeri.ts` separa i gradi ricostruiti da quelli misurati. La tabella alimenta un elenco di confronti obbligatori per livello. I delta conservano i ranghi, la presenza delle chiavi e le componenti del danno. L'impronta FNV-1a protegge l'intero testo delle formule interpretate. Una modifica, anche di sola formattazione, richiede la revisione del parser.
- `situazioni.ts` confronta offerte, attivazioni ed effetti numerici. Le prove ripartono dalla stessa base al 20°. Il cricchetto controlla anche i nomi delle verifiche obbligatorie. Un confronto in più su una statistica non compensa la perdita di un'altra.
- `numeri.cert.test.ts` e `situazioni.cert.test.ts` includono le prove della tabella. I test calcolano il piano completo a seme 1, con Ladri seguiti da Bardi. Solo il test integrato costruisce personaggi, selezionando gli indici con il resto richiesto. Le eccezioni del piano si controllano sull'insieme dei nomi e quelle di sessione sul rifiuto. Un errore diverso da NonOfferta si propaga.
- Altri lettori controllati: `readSheet`, `sheetStats`, `printStrikes`, `printSheet`, `printSpells`, `printSpellPage`, `initiativeSkill`, `rogueDebilitations`, `skillTrainingSlots`, `featSkillGrantWalk`, `rogueEldritchTrickster`, L5 e L6.

## Difetti dell'app ed eccezioni

**Cricchetto aggiornato da 0 a 11** in `src/certificazione/eccezioni.test.ts`. Le 11 eccezioni del controllo `numeri` sono state aggiunte in coda a `src/certificazione/eccezioni.json`, con chiavi `piano/<slug>` e prova positiva N25. Il test confronta le assenze effettive del piano intero con il registro e prova anche a togliere la Dedizione del Mago. La ricomparsa di una voce rende superata la sua eccezione.

| Causa | Voci senza copione |
|---|---|
| D15, divergenza dati e app preesistente | `necromancer-dedication` |
| Piano L5, talenti aggiuntivi del Vendicatore | `zealous-inevitability`, `silence-the-profane`, `shadow-of-death`, `slay`, `twin-takedown`, `twin-parry`, `twin-riposte`, `second-sting`, `improved-twin-riposte-fighter` |
| Piano L5, archetipo di classe del Bardo | `wellspring-mage-dedication` |

Per D15, nel Truffatore Mistico la descrizione di `class-features/eldritch-trickster.json` ammette un multiclasse con talenti di magia base, esperto e maestro. La Dedizione del Necromante non compare fra le undici voci di `src/utils/rogueEldritchTrickster.ts:17–29`. Manca il tag del filtro, come documentato in `docs/certificazione/atteso-ladro-bardo.md:202`. Per gli altri dieci casi manca un copione, senza evidenza di un difetto dell'app. Servono `banco/inventario.ts` e `banco/piano.ts` per estendere le assegnazioni. Nessun altro difetto dell'app confermato nei campioni.

## Test visti rossi prima del fix

N24, N30 e il parser S13 fallivano sul vecchio codice. N25 ha segnalato le undici assenze del piano. Per N31 ho interrotto il ciclo al primo rifiuto e ho visto mancare il secondo personaggio. N32 ha rilevato la sostituzione di Costituzione con Saggezza. Per i restanti casi di logica ho fatto fallire le asserzioni sui guasti simulati indicati in tabella, poi ho verificato il numero di scarti. Sono prove di sensibilità del banco corretto, non 32 esecuzioni sulla versione precedente. In particolare N10 e N19 usano dati sintetici della revisione. Nel campione 8 il cricchetto ha trovato anche 40 verifiche di pagina 4 perse durante il correttivo. Ho ripristinato il blocco di focalizzazione e richiesto anche le sue altre righe.

## Atteso mancante per atteso-2

Sei rilievi richiedono dati ulteriori per un confronto esatto. Le voci 8, 10, 11, 12, 17 e 19 sono vere. La tabella specifica le controprove già attive. I dati sintetici di N10 e N19 non sono stati trasferiti nell'oracolo. Le priorità sono le progressioni dei gradi, le mappe scelta → abilità delle Dedizioni, i delta per livello e selettore delle condizioni e dell'iniziativa, i dadi e le penalità dei Colpi di serie.

Le occorrenze del log sono un conteggio diverso. Una voce mancante può ripetersi a ogni livello o essere segnalata sia per la statistica sia per la sua fonte. Comprendono anche i contributi di talenti generali, di stirpe e di abilità fuori tabella, gli innati, le lingue al variare di Int, i due figli di Predictive Purchase, i delta non numerici e le situazioni prive di un delta diretto. Per una debilitazione può essere verificata la riga del tiro e mancare un delta della scheda. Nessuna di queste lacune è uno zero numerico.

## Copertura e tempi

Le due parti comprendono 8 personaggi e 160 salvataggi, 72 talenti distinti in 100 copie, 550 attivazioni, 54370 confronti e 940 occorrenze con atteso mancante. Nessuno scarto numerico nei confronti eseguiti. Tempi in secondi. La prima fase include la sessione e la controprova sui PF.

| Parte | Personaggio | Livelli | Delta | Situazioni | Copie | Attivazioni | Confronti | Atteso mancante |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | rogue-01 | 18,34 | 1,08 | 8,53 | 12 | 68 | 6531 | 134 |
| 0 | rogue-15 | 13,85 | 1,13 | 7,61 | 13 | 68 | 6418 | 129 |
| 0 | rogue-29 | 15,05 | 1,01 | 6,10 | 13 | 64 | 5771 | 90 |
| 0 | bard-08 | 14,76 | 1,42 | 7,89 | 12 | 69 | 7489 | 123 |
| 8 | rogue-09 | 17,81 | 1,17 | 7,70 | 13 | 71 | 6394 | 178 |
| 8 | rogue-23 | 15,66 | 1,12 | 6,39 | 13 | 68 | 6142 | 97 |
| 8 | bard-02 | 13,94 | 0,90 | 8,89 | 12 | 73 | 8600 | 102 |
| 8 | bard-16 | 11,90 | 1,03 | 5,81 | 12 | 69 | 7025 | 87 |

Media di 23,64 s per personaggio, di cui 7,37 per le situazioni. Stima in serie sui 55 personaggi di 21,67 minuti oltre al caricamento. Le situazioni superano la stima di 3–4 secondi del §2.8 perché includono anche carte, iniziativa e controlli dei doppioni. Mantenere 14 parti da tre o quattro personaggi. Nessuna misura in CI.

### Un caso di aumento e concessione allo stesso livello

In `rogue-23`, l'aumento del 15° porta Artigianato da esperto a maestro. Subito dopo, Legendary Tattoo Artist porta l'abilità a leggendario. La descrizione di `src/data/pf2e/feats/skill/level-15/legendary-tattoo-artist.json` dice «You become legendary in Crafting». Il confronto sul grado programmato va eseguito subito dopo il comando, prima della scelta del talento. A fine livello si conserva il confronto esatto sulla copia isolata e si registra l'assenza del contributo esterno in tabella. Non è un errore dell'app.

## Comandi eseguiti

In PowerShell, un comando per volta. Per tutti i Vitest `--poolOptions.forks.maxForks=2`, con `--poolOptions.forks.minForks=1` salvo nell'ultima verifica del cricchetto.

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati` con `CERT_PARTI=14`. Parte 0 verde 41/41 in 136,31 s. Parte 8 verde 41/41 in 131,60 s. Dopo quest'ultima esecuzione ho tolto una stampa diagnostica dei passaggi a leggendario e riordinato gli import del test. La parte 8 ha emesso 18 avvisi già presenti per `@item.badge.value`.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --silent`. Piano 171/171 e importazioni 8/8. Prima dell'aggiornamento del cricchetto, `eccezioni.test.ts` da solo dava 164/165. Falliva solo «ha esattamente il numero di voci scritto nel test», 11 contro 0.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.maxForks=2` dopo l'aggiornamento del cricchetto. Verdi 165/165 in 15,93 s, incluse le verifiche del conteggio e delle prove positive delle 11 voci. Anche `npx.cmd eslint src/certificazione/eccezioni.test.ts` è verde.
- Totale sugli ultimi esiti dei file richiesti, 426/426 esecuzioni verdi, 385/385 test distinti.
- `npx.cmd tsc -b --noEmit`, `npx.cmd eslint` sui quattro file TypeScript e `git diff --check` verdi.
- `test:guardie` non eseguito, nessuna nuova PR. Non eseguiti `check:delegato` (lo script imposta tre fork per i test vicini), suite completa, build, audit, browser o giro dei 55.

## Checklist

1. **Test rosso prima del fix** · Parziale. Distinzione fra esecuzioni iniziali e guasti simulati sopra.
2. **Stringhe bilingui** · N.a. Solo diagnostica interna.
3. **Nomi inglesi a schermo** · N.a. Nessuna UI modificata.
4. **Slug e identificatori Foundry** · Sì, entrambi sulle copie dei campioni.
5. **Livello** · Salita 1–20. La discesa è del lotto proprietà.
6. **Righe inerti** · Parziale. Verificate le attivazioni e i delta noti.
7. **Inventario** · N.a. Nessuna modifica persistente.
8. **Desktop e mobile** · N.a. Modelli di stampa senza DOM della scheda.
9. **Doppia applicazione** · Controlli di unicità, copie, delta e canali di danno.
10. **Coerenza** · Conteggi ricavati dai log delle parti.
11. **Manuali** · Nessuna regola dell'app modificata. Verifica delle descrizioni interessate e riscontri in Player Core, in particolare talenti del Bardo e del Ladro. Le fonti del contratto sono elencate in `docs/certificazione/atteso-ladro-bardo.md`.
12. **Advisor** · N.a. Non disponibile.
13. **Estensioni** · N.a. Nessun oggetto di gioco modificato.
14. **Test di area** · Solo i controlli del brief, senza nuova PR.
15. **Lettori** · Elencati sopra.
16. **Collisioni** · Controlli dei duplicati e pulizia dello storage prima e dopo ciascun test e fra i copioni.

## Da ricontrollare nel browser

Nessuna modifica visiva. I confronti riguardano il modello delle pagine 1 e 4 in inglese. Nessuna verifica visiva nel browser.

## Non verificato

I 47 personaggi rimanenti e il giro intero sono del coordinatore. Le prove sintetiche non sostituiscono gli incroci fra scelte reali degli altri copioni. Il parser accetta le forme note. Le situazioni prive di una corrispondenza esplicita nella tabella restano limitate ai controlli di presenza e coerenza. La presenza dei singoli suggerimenti generici non si può dedurre da una lista completa in L4. L'unicità riguarda gli identificativi, gli effetti semanticamente equivalenti con identificativi diversi possono sfuggire.

## Decisioni richieste

Il coordinatore riallineerà il cricchetto alle unioni con L8 e L9. Servono le integrazioni di atteso-2 sopra elencate.
