# Difetti dello Spadaccino

## Ritocco 2 su 5f1cd945a

B1989 chiude i due bloccanti e il seguito della seconda revisione. Questa decisione sostituisce la distinzione tra posto standard ed extra descritta nel ritocco 1. Nessun commit.

**Regola del coordinatore.** Al 3°, 7° e 15°, in assenza di posti di abilità aggiunti a mano a quel livello, Stylish Tricks ammette Acrobazia e l’abilità dello stile (PC2 p. 161). Un solo posto di abilità aggiunto, anche vuoto, libera tutti i posti di abilità dello stesso livello. Rimuovendo l’ultimo extra il vincolo torna sulle nuove scelte. Le risposte salvate restano visibili. L’aumento di abilità separato resta invariato.

### Test visti rossi prima del fix

Prima della modifica 18 prove B1989 rosse. Dopo la correzione 18 verdi nei file `swashbucklerRitocco.test.ts` e `FeatBrowser.offerte.dom.test.tsx`.

| Rilievo | Prova ed esito |
|---|---|
| Bloccante 1 | Arguzia ai livelli 3, 7 e 15. Titan Wrestler preso prima nell’extra oppure dopo Cat Fall con successiva rimozione di Cat Fall. Garanzia su Atletica consentita con l’extra. Dopo rimozione dell’extra e riapertura con prepareStoredCharacter la scelta resta, Titan Wrestler è escluso e il piano rifiuta il cambio a Medicina, anche col vecchio marcatore. |
| Bloccante 2 | Agli stessi tre livelli e con o senza marcatore, il selettore ammette Titan Wrestler. Le risposte si cambiano da Medicina ad Atletica per Garanzia e da Arcano a Occultismo per Addestramento nelle Abilità. Rimozione e riapertura ripristinano il vincolo. Provati anche due extra, un extra di altro tipo e uno di altro livello. |
| Seguito 1 | Garanzia su Acrobazia al 2° e Diplomazia al 4° esaurisce le risposte per Arguzia al 7°. In quel caso Garanzia sparisce dall’elenco, la preselezione è disabilitata e il filtro per abilità non propone risposte. Riaprendo una copia, la sua scelta resta disponibile. Player Core p. 252, Assurance «Each time, choose a different skill». |

Altri lettori controllati: `stylishTricksSlotSkills` confronta il numero di righe di abilità del livello con e senza extra tramite `getCharacterFeatSlots`, la fonte di featSlotRows e customSlotRemoval. featOffers, FeatBrowser e featPlanChoices condividono la decisione. Rimosso il passaggio di slotIndex dal selettore. L’indice del talento aperto serve a heldByOtherCopies per ignorare la copia in modifica. Nessuna modifica alla scrittura o rimozione dei talenti né alla migrazione. La prova in happy-dom controlla la tendina, l’elenco e il pulsante prima, durante e dopo l’aggiunta di un posto ancora vuoto.

### Verifiche del ritocco 2

- Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`, 309/309 prove su 22 file in 78,81 s. Inclusi importCycles, rawFeatsReads, featLevelReaders, featIdDetectors, bugRegistryAreas e repeatableChoiceCopies.
- `npm run check:delegato -- --no-tsc --base 5f1cd945a --allow …` sui nove percorsi del ritocco, senza audit. Verdi fixture QA e 42 file vicini. ESLint sui sei file TS/TSX senza errori o avvisi nuovi. Riga finale `ESITO: VERDE`.
- Diagnostica TypeScript mirata senza emissione sui sei file, zero errori. `git diff --check` pulito. Per i processi Vitest figli di check:delegato ho usato un preload nello scratchpad per applicare `maxForks=2` e `--no-cache`. Rimossi entrambi i file temporanei.
- Nessun browser reale, test:guardie completo, suite, build, tsc -b, audit completo o giro del banco. Nessun campo o testo di interfaccia nuovo. Nessuna decisione richiesta.

## Ritocco 1 su 7aedc113d

Revisione di B1970–B1981, ramo `claude/codex-difetti-rodomonte`. Nessun commit per il ritocco. Le sezioni sotto «Consegna iniziale» si riferiscono alla prima consegna.

### Test visti rossi prima del fix

| Revisione | Esito e prova | Fonte e criterio |
|---|---|---|
| Bloccante 1 · B1982 | Corretto. `swashbucklerRitocco.test.ts › B1982` rosso → verde per elenco, preselezione, opzioni e scrittura del piano. Conservata la risposta al cambio di livello e una vecchia risposta incompatibile. In `FeatBrowser.offerte.dom.test.tsx › Stylish Tricks` la tendina nascondeva ancora Garanzia sotto Acrobazia e Diplomazia. | PC2 p. 161 stylish-tricks «This feat must be for Acrobatics or the trained skill from your swashbuckler's style». Catalogo sotto. |
| Bloccante 2 · B1983 | Corretto. `swashbucklerRitocco.test.ts › B1983` rosso → verde con Arguzia 3°, Briccone 7°, Schermitore 15°. Titan Wrestler al secondo posto prima e dopo la scelta, Garanzia anche su Atletica. La prova DOM confronta i pulsanti dei due posti. | PC2 p. 161 «an additional skill feat at these levels». Il vincolo segue quel posto. Per gli altri vale la provenienza del talento, con `customSlot` quando è salvato e indice del posto quando è vuoto. |
| Seguiti 1 e 2 | Esclusi su richiesta. Nessuna modifica alla spunta generale o al trattamento del critico di Finalizzatore Letale. | La prova S3/S4 iniziale riguarda la spunta locale dell'arma e il TS fallito. |
| Seguito 3 · B1984 | Corretto. `swashbucklerRitocco.test.ts › B1984` rosso → verde. Ladro, Guerriero e Ranger al 16° con Dedizione, Basic Flair, Finishing Precision e Advanced Flair. Una sola penalità −2 effettiva al secondo Colpo con Spada da Lato. Assente con Pugnale, Spada d'Arme, senza Panache e al 15°. | PC2 pp. 163, 167 e 182. dual-finisher «If the second Strike is made with a non-agile weapon, it takes a -2 penalty». Il giocatore conferma il secondo Colpo contro un altro bersaglio. |
| Seguito 4 · B1985 | Corretto. `swashbucklerRitocco.test.ts › B1985` entrambe rosse → verdi. Azarketi 20/30 piedi a terra e a nuoto, 25/35 con Panache, 30/40 con Panache e Swashbuckler's Speed. Il bonus di abilità resta +1. Colpo Preciso richiede Finishing Precision e passa da +1 a 1d6 con la spunta. | PC2 pp. 160, 182. stylish-combatant «a +5-foot status bonus to your Speeds», finishing-precision «This damage doesn't increase as you gain levels». La Dedizione da sola non dà Colpo Preciso, Finalizzatore Sicuro o progressioni di classe. |
| Seguito 5 · B1986 | Corretto. `swashbucklerDefense.test.ts › B1986` rosso → verde. CA 31→32 e pannello +2 aggiungendo Parata al Pugnale nella seconda mano. | PC2 p. 163 extravagant-parry «wielding a weapon with the parry trait». Letti i tratti personalizzati riconosciuti del Colpo. |
| Seguito 6 · B1987 | Corretto. `swashbucklerDefense.test.ts › B1987` rosso → verde. Rimuovere e rimettere i talenti lascia CA 22 finché si spende una nuova azione. Confermata la sospensione 10→9→10. | PC2 p. 163, APG p. 92 dueling-dance-swashbuckler «While you are in this stance», decisione sugli effetti a costo di azione. |
| Seguito 7 · B1988 | Corretto. `swashbucklerRitocco.test.ts › B1988` rosso → verde. Nessuna delle cinque opzioni sul Pugno, da +2 a +6 sulla Spada da Lato. | Lost Omens Legends p. 28 flamboyant-cruelty «When you make a melee weapon Strike». Player Core p. 283 esclude gli attacchi senz'armi. |

### Catalogo e fonti

Ho cercato le ChoiceSet e le richieste di scelta nelle description dei talenti di abilità, inclusi quelli di archetipo. La prova «catalogo» esamina anche le scelte prodotte da parseFeatChoices sui dati caricati. Oggi due talenti di categoria skill chiedono un'abilità generica nel piano.

- **Garanzia** (`assurance`, Player Core pp. 249, 252). «Choose a skill you're trained in». Il selettore conserva solo le abilità ammesse già addestrate.
- **Addestramento nelle Abilità** (`skill-training`, Player Core). «You become trained in the skill of your choice». Si possono scegliere solo abilità ammesse ancora senza addestramento. Se entrambe sono già addestrate il pulsante resta disabilitato.

Additional Lore richiede una sottocategoria di Sapienza. Automatic Knowledge e Kreighton's Cognitive Crossover richiedono abilità per Ricordare Conoscenze. Nessuna di queste scelte coincide con Acrobazia o un'abilità dei sei stili. Virtuosic Performer richiede una specialità all'interno di Esibizione, già indicata nei prerequisiti.

La copia locale di PC2 p. 182 cita solo Panache per la Dedizione. [Archives of Nethys, Spadaccino](https://2e.aonprd.com/Archetypes.aspx?ID=235&Redirected=1) e le [errata di Paizo](https://paizo.com/pathfinder/faq/) confermano anche Stylish Combatant, come il JSON. Ho usato le concessioni esplicite del catalogo, deduplicate rispetto alle classi, e il valore fisso del talento per il flag di Colpo Preciso.

Altri lettori controllati: CharacterSheetPage passa l'indice a FeatBrowser, featOffers controlla elenco, filtro e preselezione, featPlanChoices gestisce opzioni e risposta. pickFeat e getFeatSlotRows identificano i posti riaperti. Per la Dedizione ho seguito activeRules, recalcMovementSenses, classFeatureStrikes, swashbucklerStrike, weaponStrikeView, optionalRollStore, swashbucklerArchetype e SwashbucklerArchetypeModal. Per Parata ho seguito featAdjustModifiers, swashbucklerParry, pannello e CA con getAC.

### Checklist del ritocco

1. Sì. Prove rosse indicate nella tabella. L'inventario dei talenti è un controllo di copertura.
2. N.a. Nessuna stringa nuova.
3. Sì. Riutilizzate etichette già localizzate per velocità, effetti, talenti e abilità.
4. Sì. Slug e ID verificati per Dedizione, talenti e concessioni.
5. Sì. Discesa e risalita con scelta di Garanzia e con Danza, oltre alla soglia di Advanced Flair.
6. Sì. Nessuna spunta aggiuntiva nel pannello e bonus alla CA verificato.
7. Sì. I tratti effettivi vengono letti sul momento.
8. No. Nessuna verifica visiva reale a 1440 e 375 px.
9. Sì. Una penalità e variazione di −1 al passaggio dal fisso al dado.
10. Sì. Esiti e limiti del ritocco distinti dalla prima consegna.
11. Sì. Manuali e description confrontati, errata indicata sopra.
12. Sì. La tendina per abilità e il caso senza abilità addestrabile sono emersi nel ricontrollo.
13. Sì. Estensione ad Addestramento nelle Abilità sopra.
14. Sì. Prove per import e ricerca nel catalogo e nei test. Nessun vecchio risultato atteso riscritto.
15. Sì. Percorsi di selezione, piano, bonus in scheda, riepilogo, spunte e tiro elencati sopra.
16. Sì. Copie di privilegio deduplicate per ID, vicinanza fra posto standard e personalizzato coperta dal test.

### Da ricontrollare nel browser

A 1440 e 375 px, con Arguzia al 3° scegliere Garanzia dopo il filtro Diplomazia e controllare le due scelte del piano. Aggiungere un posto vuoto allo stesso livello, addestrare Atletica, scegliere Titan Wrestler e riaprire. Con un Azarketi Guerriero e Dedizione verificare il riepilogo e la scheda prima e dopo Panache, poi la sostituzione del +1 col dado di Precisione Finale. Attivare e rimuovere Parata e Danza e verificare la presa al riacquisto.

### Non verificato e decisioni richieste

Nessun browser reale, emulatore, banco, giro, suite completa, build, tsc -b o audit completo. Nessun CSS o campo di Character aggiunto. Nessuna decisione richiesta.

### Comandi del ritocco

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Prima i casi minimi, poi 60/60 sui cinque file dello Spadaccino e 2.862/2.862 sui 115 file mirati in 456,01 s. Inclusa la nuova prova DOM sulla tendina. Altri sette file trovati per import o contenuti sono compresi nelle guardie.
- Diagnostica TypeScript senza emissione sui 14 file TS/TSX, zero errori. ESLint sugli stessi file pulito. Per i comandi di chiusura un preload temporaneo nello scratchpad applica il limite di due processi e disabilita la cache anche per Vitest invocato dagli script.
- `npm run check:delegato -- --no-tsc --base 7aedc113d --allow …` sui 17 percorsi del ritocco, senza audit. Verdi fixture QA, 66 file di test vicini ed ESLint sui 14 file TS/TSX. Riga finale `ESITO: VERDE`.
- test:guardie: una sola esecuzione, `test:guardie — ROSSO: principale in 757 s`. Nel gruppo principale 104/106 file verdi, 6.366 prove passate, 2 fallite e 33 saltate. Selezione audit 14/14 file verdi, 195 prove passate e 3 saltate. Isolati 3/3 file verdi e 15 prove passate.
- Correzioni dopo le guardie. In featOffers ho documentato perché l'indice della riga aperta è relativo al piano completo. In swashbucklerParry ho separato la rimozione dal piano, che cancella la spunta, dall'effettiva disponibilità del beneficio al livello attuale. Nessuna modifica alle guardie. Rieseguiti i due file falliti `rawFeatsReads.audit.test.ts` e `featLevelReaders.audit.test.ts` insieme a swashbucklerDefense, swashbucklerStylishTricks e swashbucklerRitocco. Tutte le 38 prove sono passate in 29,02 s. TypeScript mirato ed ESLint nuovamente puliti. Temporanei rimossi.

## Consegna iniziale

## Esito

Corretti S1–S10, la parte dello Spadaccino di L1 e R1. Registro B1970–B1981.

Ramo `claude/codex-difetti-rodomonte` da `5a3bc9d98`, senza commit. Casi del banco in `a4936995a`. PC2 indica Player Core 2. Le citazioni brevi sono dalle description Foundry.

## Test visti rossi prima del fix

| Rilievo | Prova ed esito | Regola |
|---|---|---|
| S1 B1970 | `swashbucklerStylishTricks.test.ts › S1` rosso → verde. Elenco e preselezione in featOffers e FeatBrowser, Titan Wrestler fuori per Wit al 3°, 7°, 15°. Posti ordinari e generici liberi, scelta salvata conservata. | PC2 p. 161, Stylish Tricks «This feat must be for Acrobatics or the trained skill from your swashbuckler's style.» Uso l'associazione per grado già adottata dal selettore delle scelte. |
| S2 B1971 | `swashbucklerRolls.test.ts › S2` rosso → verde. Senza runa e con Poderosa, Superiore, Maggiore il Pugnale ottiene automaticamente 1/1/2/3d8. Sulla Spada da Lato la spunta raddoppia solo Micidiale, anche sul Triplo. | PC2 p. 169 Deadly Grace «you double the number of dice from that trait», «it gains the deadly d8 trait instead». Player Core p. 282, dopo il moltiplicatore, con la progressione comune di deadlyCriticalDice. |
| S4 B1973 | `swashbucklerRolls.test.ts › S4` rosso → verde. Dardo con Flying Blade, entrambe le sequenze di selezione. Con For +3 e Specializzazione +2 la base è 1d4+5. | PC2 pp. 160, 163 «the additional damage is 2d6 precision damage instead», «within that weapon's first range increment». classFeatureStrikes sottrae solo il fisso incluso, altrimenti le due spunte si escludono sulla stessa arma. |
| S3 B1972 | `swashbucklerRolls.test.ts › S3` rosso → verde. Senza Panache restano i danni fissi, spariscono i dadi e le due voci del sanguinamento. | PC2 pp. 160, 163 Confident Finisher «You can use a finisher only if you have panache». Bleeding Finisher p. 166 «Make a slashing or piercing Strike». |
| S5 B1974 | `swashbucklerRolls.test.ts › S5` rosso → verde. Ginnasta e Combination Finisher verificano Panache, arma e primo incremento. | PC2 pp. 162–163, 166 «Finishers can be used only with weapons that deal additional damage with precise strike», «double the number of weapon damage dice», «Your finishers' Strikes have a lower multiple attack penalty». |
| Estensione S3/S4 | `swashbucklerRolls.test.ts › S3/S4` rosso → verde. Lethal Finisher su Dardo e Spada da Lato, esito fallimento 12d6 una volta. weaponOptionalModifiers riunisce le alternative di Colpo Preciso per arma. | PC2 p. 169, lethal-finisher «you forego your … damage from the finisher». Per successo critico del TS il +6 della Spada da Lato è già nella base, variazione 0. |
| S6 B1975 | `swashbucklerDefense.test.ts › S6` entrambe rosse → verdi. Parata nel pannello, CA 13→15/14, oggetto in mano, seconda arma con Parata, scadenza, perdita della presa e rientro. Danza al 10° con arma da mischia a una mano e altra libera, sospensione al 9°, fine incontro. | PC2 p. 163 Extravagant Parry «until the start of your next turn», «if you have a free hand or are wielding a weapon with the parry trait». [Dueling Dance (Swashbuckler)](https://pf2e.fyi/feat/dueling-dance-swashbuckler), APG p. 92, versione Legacy del catalogo «While you are in this stance, you constantly have the benefits of … Extravagant Parry». APG assente dai txt. Serve un'azione per entrare, poi il beneficio continua. |
| S7 B1976 | `swashbucklerDefense.test.ts › S7` rosso → verde. Terra e Nuoto dell'Azarketi ai livelli 1, 3, 7, 11, 15, 19. | PC2 pp. 160–161 Stylish Combatant e Vivacious Speed «status bonus to your Speeds», senza Panache «half this status bonus to your Speed». In recalcMovementSenses il modificatore è condiviso solo con Panache. |
| S8 B1977 | `swashbucklerRolls.test.ts › S8` rosso → verde. Un solo −2 sul selettore attack, nessuno con arma agile. situationalEffects esclude la copia Foundry. | PC2 p. 167 Dual Finisher «If the second Strike is made with a non-agile weapon, it takes a -2 penalty». Il giocatore identifica il secondo attacco. |
| S9 B1978 | `swashbucklerRolls.test.ts › S9` rosso → verde. Risposta Opportuna con arma ammessa in mischia al 19°, 6d6 dimezzati o interi con Precise Finisher. Nessun effetto su fallimento critico o col lancio senza Panache. | PC2 pp. 161–163, 166 Eternal Confidence «as part of a finisher or … Opportune Riposte», reazione «make a melee Strike», Confident Finisher «You deal half», Precise Finisher «your full precise strike damage instead of half». |
| S10 B1979 | `swashbucklerRolls.test.ts › S10` rosso → verde. swashbucklerPanache mostra −3 m alla Velocità e la durata, EN 10-foot. | PC2 p. 162 Rascal «a -10 circumstance penalty to its speed until the start of your next turn». |
| L1 B1980 | `swashbucklerRolls.test.ts › L1` e `qaN260Spadaccino.dom.test.tsx › L1` rossi → verdi. Suffissi IT per Ginnasta, Grazia Letale, sanguinamento e secondo Colpo. Nome, descrizione, abilità e griglia degli stili seguono la lingua selezionata. | GLOSSARIO-IT e contenuti bilingui di stile. Egida del Guardiano esclusa dal brief. |
| R1 B1981 | `swashbucklerFixes.test.ts › offers Flamboyant Cruelty` rosso → verde. Aggiunto +6 alla lista esistente in una riga di produzione. | Lost Omens Legends p. 28, righe 1746–1755, «equal to the number of these conditions the foe has». |

## File e comportamento

Altri lettori controllati: CharacterSheetPage apre FeatBrowser e passa il tipo di posto. Il banco e le offerte usano getSlotFeats. La preselezione nella finestra passa il posto anche a checkSlotFeatPrerequisites. La ricerca senza posto e i talenti già scelti restano indipendenti. La prova copre tutti gli stili per Titan Wrestler e Cat Fall, oltre a Group Impression per Wit.

Il tratto di Grazia Letale entra da championSanctification.getStrikeTraits per scheda, stampa e tiro. weaponStrikeView passa il risultato di diceFormula.deadlyCriticalDice al lettore delle spunte. Se WeaponsPanel chiede direttamente le spunte della scheda, swashbucklerStrike usa la stessa funzione comune. Il tratto concesso non ha una seconda spunta. Per i Finalizzatori ho seguito classFeatureStrikes, getWeaponOptionalModifiers, resolveWeaponStrike, GlobalDiceDisplay e optionalRollStore, inclusi danno persistente, condizioni di gittata, fallimento e suffisso localizzato. swashbucklerSimpleFeats distingue mischia e lancio. La spunta del secondo Colpo lascia al giocatore la verifica della coppia di armi e dei due bersagli.

Per la CA il pannello e recalcModifiers leggono la stessa presa in swashbucklerParry. Il bonus di circostanza arriva alla CA tramite i buff esistenti e sheetStats. situationalDuration e turnEffects gestiscono la scadenza. Nessun campo nuovo in Character, nessuna scrittura dei dati derivati sull'arma. Per le Velocità, recalcMovementSenses legge le regole della classe e gli aumenti di Vivacious Speed. Per i testi, SwashbucklerModal usa nome e descrizione localizzati, swashbucklerPanache e swashbucklerStrike condividono swashbucklerLabels con i dizionari en.ts e it.ts. Nessun CSS toccato.

### Prove precedenti aggiornate

- swashbucklerFixes usa Panache e un'arma ammessa, distingue Micidiale concesso dal raddoppio e segue il limite a sei condizioni. spunteCondizioneUnaVolta verifica l'intera lista 2–6 e una sola etichetta per condizione.
- classFeatureStrikes conserva il fisso senza Panache. damageBreakdown usa un'arma ammessa per il controllo della sostituzione. sanguinamentoPersistente e investigatorGroup.activeFeats attivano Panache per isolare il comportamento che misurano.
- finalizzatoriEsito usa la Spada da Lato per il secondo Colpo. finalizzatoriLancio verifica la differenza dal fisso già incluso per Lethal Finisher e i limiti di gittata per Ginnasta e Combination Finisher.
- qaN260Spadaccino.dom usa la lingua del test anche per nome e descrizione. La prova monta il componente reale in happy-dom.

## Checklist

1. Sì. Prove viste rosse per ogni rilievo nella tabella.
2. Sì. Dizionari EN e IT, suffissi verificati in italiano.
3. Sì. Stile in inglese, Briccone in metri, nessuna chiave grezza nei suffissi provati.
4. Sì. Prove con slug e ID Foundry nelle serie su talenti, presa e lanci.
5. Sì. Scelta al 3° conservata, Danza 10→9→10, Grazia Letale 15/16 e replica 18/19.
6. Sì. Parata e Danza cambiano la CA e la seconda sopprime la riga della prima finché è attiva.
7. Sì. Modifiche derivate alla vista del Colpo e ai buff.
8. No. Lettori comuni, finestra montata in happy-dom, verifica visiva alle due larghezze da fare.
9. Sì. Esclusione per arma in weaponOptionalModifiers, una sola penalità da swashbucklerStrike e nessuna replica generica da situationalEffects.
10. Sì. Rilievi e limiti distinti nel report.
11. Sì. Fonti e casi limite in tabella.
12. Sì. Il giro esteso ha trovato due aspettative superate su sanguinamento e Crudeltà Sgargiante. Verificati anche i due ordini delle spunte e la perdita della presa.
13. Sì. Estensione a lethal-finisher documentata sopra.
14. Sì. Ricerca per import, nomi, slug e condizioni. Modifiche alle vecchie aspettative elencate sopra.
15. Sì. Elenco dei lettori sopra, comprese le due vie per Micidiale.
16. Sì. Gruppo esclusivo per arma, fonti del secondo Colpo e chiavi delle traduzioni controllati.

## Comandi eseguiti

- Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Prima i casi minimi, poi 57 file trovati per import e contenuti. Prima esecuzione estesa 1.255/1.257 in 89,55 s. Seconda 1.256/1.257 in 84,57 s. Rimaneva il test che contava anche Finalizzatore Sicuro. Dopo averlo circoscritto alle due voci del sanguinamento, rieseguiti i due file interessati, swashbucklerFixes e bugRegistryAreas, 107/107 in 26,75 s.
- API TypeScript senza emissione sui soli 31 file TS/TSX modificati, zero diagnostiche. `git diff --check` pulito.
- Per i due comandi di chiusura, opzioni Vitest applicate anche ai processi figli con un preload temporaneo nello scratchpad. Nessuna modifica agli script del progetto.
- test:guardie: tutto verde in 729 s, eseguito una volta senza varianti. Principale 106 file, 6.368 prove superate e 33 saltate. Selezione audit delle guardie 14 file, 195 superate e 3 saltate. Isolati 3 file, 15 superate. Dati generati invariati. Prima dell'avvio ho atteso la fine degli altri processi Node attivi tramite Get-Process, perché Get-CimInstance non era autorizzato.
- `npm run check:delegato -- --no-tsc --base 5a3bc9d98 --allow …` sui 34 percorsi della consegna. Fixture QA e 29 file vicini verdi. La riga finale è `ESITO: ROSSO (1 controlli falliti)`. L'unico controllo rosso era ESLint, due avvisi alla stessa direttiva in FeatBrowser. Spostata la dichiarazione di slotCategory prima del commento che motiva la cache. Ripetuto il solo controllo fallito con ESLint senza cache prima sul componente e poi su tutti i 31 file TS/TSX, zero errori e zero avvisi. Nessuna prova del banco o dell'emulatore modificata.

## Da ricontrollare nel browser

A 1440 px sul desktop e a 375 px sulla scheda mobile, importare Q19c-spadaccino-finalizzatori-L16 da scripts/qa/fixtures. Sulla Spada da Lato spegnere e riaccendere Panache e confrontare dadi, sanguinamento e suffissi IT. Con Lama Volante provare il Dardo al primo e al secondo incremento. Scegliere Briccone e cambiare lingua nella Panoramica e nella griglia. Al 19° riprovare il fallimento di Risposta Opportuna senza Panache. Su un personaggio con Parata Stravagante e Danza del Duellante confrontare CA a mano libera, con oggetto, dopo inizio turno e dopo fine incontro. Con Wit controllare il posto di abilità al 3° e quello generico allo stesso livello.

## Non verificato

Nessun browser reale, emulatore, banco, suite completa, build, tsc -b o audit completo. Nessun intervento sul Guardiano. Il limite iniziale sui talenti di abilità a scelta è stato corretto nel ritocco 1. Non ho simulato bersagli né verificato visivamente la stampa.

## Decisioni richieste

Nessuna.
