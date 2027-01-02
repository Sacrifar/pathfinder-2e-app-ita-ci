# Difetti del Guardiano

Ramo `claude/codex-difetti-guardiano`, base `5a3bc9d98`. Casi del banco su `a4936995a`. La prima consegna B1950–B1961 è in `24a671835`. Il [ritocco 1](#ritocco-1) è in `19785d7cb`. La modifica fra dispositivi di `2ff91533f` è stata ritirata. B1965 e B1968 restano un [limite noto](#limite-noto-fra-dispositivi).

## Test visti rossi prima del fix

| Caso | Esito e prova | Fonte e comportamento |
|---|---|---|
| G1 · B1950 | Corretto. `featOffers.alternatives.test.ts` › «%s o Dedizione per %s» falliva per tutte e tre le classi/posti, poi 11/11 verdi. | `prereqValidator` distingue il nome della classe dalla Dedizione abbreviata. Provati classe principale, seconda attiva, altro PG, Dedizione omonima e vera alternativa (slug e ID). |
| G4 · B1951 | Corretto. `guardianDefenses.test.ts` › Baluardo su Riflessi e Baluardo Possente, 3/3. Nel test iniziale ho corretto anche la competenza attesa all’8°, esperto dal 7°. | Player Core p. 271, +3 al posto di Des per i soli danni. Guardiano 4→7, Guerriero 6→9, anche con Des +4. Mighty Bulwark «it applies on all Reflex saves» lascia il +4 ordinario, senza seconda spunta. |
| G3 · B1952 | Corretto. `guardianFixes.test.ts` › Raise Haft: grip e `parryEffect.test.ts` › Parata + Alza l’Asta e a spunta, prima +2 sempre. 115/115 con `livello.activeFeats.test.ts` (verde anche prima con Bo Staff). | Battlecry! p. 42 «If the weapon already has the parry trait» e Player Core p. 282. CA 14→15 Spadone, 16 Bo Staff, 14 a mani vuote o a una mano. Corrette le vecchie attese senza arma. Egida, CA e Parata di libreria usano la stessa presa e la competenza, senza somma. |
| G2 · B1953 | Corretto. `guardianDefenses.test.ts` › Repositioning Block, 4/4 nel file. Riprodotti 13, 13,5, 13,833… e 15,166… su base 12. | Battlecry! p. 45 «if your shield is at least 4th level» e soglie 10, 16. `fixKnownFeatRules` arrotonda e limita la formula a 3. Tiro dopo il blocco, nessuna spunta senza scudo o sotto il 4°, massimo fra bonus oggetto. Unico talento con quella variabile. |
| G5 · B1954 | Corretto. `guardianDefenses.test.ts` › Guardian Mastery (due casi) e `saveRollDegree.test.ts` › Guardian Mastery, prima spunta anche senza armatura. 27/27. | Battlecry! p. 40 «If you get a success when you do this». Solo in armatura, 23→30 o 27→30 con Baluardo Possente, 29 con Corsaletto +2. Il tiro e il grado condividono la scelta, mutuamente esclusiva con Baluardo in entrambi gli ordini. |
| G7 · B1955 | Corretto. `guardianDefenses.test.ts` › Armor Break e `lotto2jDettaglio.dom.test.tsx` › da Egida, prima CA 34/32, nessun comando. Verdi su entrambe le armature e nel modale. | Battlecry! p. 46 «you don’t take its penalty to Speed», «the bonus is reduced by 1», Player Core pp. 270 e condizione Rotto. CA 31/30 anche in stampa, penalità di status senza somma con Spaventato, Velocità 7,5 m, Baluardo +2 o +3 con Possente. Pulsante danni e riparazione in Egida. |
| G8 · B1956 | Corretto. `guardianStrikes.test.ts` › solo in mischia, prima dadi sull’arco e sul pugnale lanciato, poi 4/4. | Battlecry! pp. 43, 49. Proud Nail «Make a melee Strike against your taunted enemy», Demolish Defenses «Make a melee Strike». Selettore in errata per i due talenti, da 1 a 3 dadi in mischia, entrambi i rami contro il provocato. |
| G9 · B1957 | Corretto. `guardianStrikes.test.ts` › Clobber e un Colpo per attività, 43/43 con `h5SpunteColpo` (aggiunto il Corsaletto alla prova del fatale). | Battlecry! p. 49 «You are wearing medium or heavy armor», «Strike a foe». Niente extra senza armatura o in leggera, sì anche con arco. Per i tre attacchi del catalogo del Guardiano con DamageDice vale l’ultima spunta, anche nelle vecchie schede. |
| G10 · B1958 | Corretto per copia. `shieldImplementBroken.dom.test.tsx` › Shield Salvation in Difesa, prima nessun comando per entrambi, poi 17/17. | Battlecry! p. 46 «during your Shield Block» e «the same shield until your next daily preparations». Da Difesa si dichiara il blocco distruttivo, 20→1 PF e scudo abbassato. Seconda copia, riparazione, riapertura, preparativi, Guardiano 10 e Guerriero con Bastion 12. Il normale −5 e le modifiche a mano restano generici. |
| G11 · B1959 | Corretto. `tempHpFromEffect.test.ts` e `EffectLibraryPickerDuration.dom.test.tsx`, prima mancavano entrambe le carte, poi 31/31. | Battlecry! pp. 43, 46. Libreria, requisiti, frequenza indicata e durata di 10 round. Armored Courage dà 4 PF e riduce Spaventato una volta, Tough Cookie dà 64 su 128 (63 su 127). Provati anche ricalcolo, scadenza, azzeramento dopo un turno e PF preesistenti. Il tavolo tiene il conto dell’ora e del giorno. |
| G6 · B1960 | Corretto. `lotto2jDettaglio.dom.test.tsx` › Intercettare in Egida, prima mancavano entrambe le distanze, poi verde IT/EN. | Battlecry! pp. 38–39 e 43, `intercept-attack`, `energy-interceptor`. Danno fisico anche da area, Passo, adiacenza e difese proprie. Se il danno proviene dal nemico provocato, 4,5 m e Avanzare se occorre. Tipi di energia solo col talento. |
| L1 Guardiano · B1961 | Corretto. `lotto2jDettaglio.dom.test.tsx` › lingua della resistenza in Egida, rosso in EN con «Resistenza 6 ai danni fisici», poi 31/31 sul file. | Scelta fra `label` e `labelIt` del lettore esistente. Provato il Guardiano 10 con armatura completa in entrambe le lingue. Rodomonte escluso dal mandato. |

## Requisiti di catalogo G1

- Phalanx Formation, Battlecry! p. 42, «Guardian or Knight Vigilant Dedication», posto 2.
- Mighty Bulwark, Battlecry! p. 45, «Guardian or Sentinel Dedication», posto 8.
- Dual-Weapon Reload, Guns & Gears Remastered p. 111, «Gunslinger or Dual-Weapon Warrior Dedication», posto 1.

Sono i tre requisiti di questo tipo tra le alternative con Dedication. Le liste di soli archetipi mantengono l'abbreviazione.

## Altri lettori controllati

Selettore e preselezione passano per `checkSlotFeatPrerequisites`, vista della seconda classe per `secondClassPrereqView`. Nessun cambio al livello dell'offerta.

## Esito

Implementati G1–G11 e la parte Guardiano di L1. Dodici voci del registro, B1950–B1961. Nessun commit, nessuna modifica a Foundry.

## File e comportamento

- `prereqValidator.ts` risolve le alternative di G1. `errataSystem.ts` corregge i selettori e i predicati dei quattro talenti di G2, G8 e G9. Le spunte sono gestite da `situationalToggles.ts`, i danni passano alle viste del Colpo e alla stampa senza rami dedicati.
- `armorReflex.ts`, `pf2e-math.ts`, `situationalEffects.ts`, `saveDegreeUpgrades.ts` e `recalcModifiers.ts` coprono Riflessi e Baluardo. La spunta semplice è omessa quando Des dà già lo stesso numero. Quella di Maestria rimane utile anche a parità di numero perché cambia il grado. `raiseHaft.ts`, `sheetStats.ts` e `featAdjustModifiers.ts` condividono il controllo dell’arma.
- `GuardianModal.tsx` ospita il comando di rottura, il tiro perforante (11d6, «1d6 per level beyond 14th») e la conferma della riparazione. L’eventuale spinta dei nemici resta al tavolo. `armorBreak.ts`, `inventorArmor.ts` e `guardianTaunt.ts` seguono la copia indossata. `DefensePanel.tsx` permette di dichiarare il blocco che distruggerebbe lo scudo. La soglia fissa degli implementi resta separata.
- In `types/character.ts` i due elenchi facoltativi sono interni a `guardianTaunt`. `brokenArmorKeys` registra le copie rotte e `savedShieldKeys` gli scudi già salvati. Nessuna nuova chiave di primo livello. `src/certificazione/contratti/stato.ts` riga 80 classifica già tutto `guardianTaunt` in `FUORI`. La modifica per dettagliare lì anche le due sottochiavi è stata respinta dall’ambiente con «approval request failed».
- `effect-library.json` e `certificazione/generali/fontiEffetti.ts` includono i due effetti Foundry. `EffectLibraryPicker.tsx` presenta le frequenze, `effectActivation.ts` verifica i requisiti e applica «reduce your … Frightened condition value by 1» all’attivazione. `formulaEvaluator.ts` espone i PF massimi per «half your maximum Hit Points». Contatori e rimozione dei PF usano gli stessi lettori di Vivacious Bravado.
- `en.ts` e `it.ts` coprono i comandi e l’innesco «An ally within 10 feet of you takes physical damage». Nomi e distanze seguono i testi esistenti. Aggiornati anche `MAPPA-APP.md` e `BUG-REGISTRO.md` (1.722 righe nella copia di lavoro).

## Comandi eseguiti

- `git show a4936995a:docs/report/banco-guardian-swashbuckler-codex.md`, ricerche per import, slug e nomi, lettura delle descrizioni e dei manuali, `git diff --check` verde.
- `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache` con i filtri indicati sopra. Riprese per area, con sovrapposizioni fra gruppi, 463/463 su 18 file, 127/127 su 9 file di interfaccia e 239/239 su 10 file di regole inclusa la discesa e risalita di livello. Verde anche `src/certificazione/generali/regole.test.ts` col filtro «conserva tipo e destinazioni».
- `npm.cmd run generate:pf2e-data` si ferma sul rename del file generato (EPERM). L’autorizzazione estesa è stata respinta senza motivazione ulteriore. Dal lavoro sulla libreria, configurazione Vitest temporanea che importa le configurazioni originali e fornisce il risultato di `generate-pf2e-data.mjs` in memoria (547 effetti). File su disco del 22 dicembre rimasto invariato. Un normale predev/pretest che possa rigenerarlo è necessario per usare il nuovo catalogo fuori da queste prove.
- Diagnostica semantica mirata via API TypeScript sui 35 file TS/TSX, senza build. Solo TS2550 su `replaceAll` di `errataSystem.ts:2370`, riprodotto identico usando in memoria il file della base alla riga 2356.
- `check:delegato` e `test:guardie` usano la stessa configurazione temporanea, con un adattatore locale per passare ai processi Vitest `--no-cache` e limitare a due anche i tre fork previsti da check. Nessuna modifica agli script o ai filtri dei controlli.
- **test:guardie: esito rosso nella corsa principale**, unico giro di `npm.cmd --ignore-scripts run test:guardie` in 809 s. Saltato il pretest bloccato, con dati rigenerati in memoria. Lettura dei processi con CIM negata, anche la richiesta di autorizzazione è fallita. Ho atteso con `Get-Process` che terminassero gli altri processi Node pesanti. Principale 104/106 file verdi in 488 s, guardie audit 14/14 in 230 s e isolati 3/3 in 91 s.
- **Entrambi i rossi corretti e ricontrollati**. `situationalToggleCoverage.audit.test.ts` cercava Clobber a mani vuote e senza armatura. Il personaggio di prova ora indossa il Corsaletto richiesto per usarlo, senza allargare le eccezioni. `classiCondiviseModali.test.ts` segnalava che `.btn-small` del Guardiano colpiva il pulsante di Difesa. Tolta quella classe dal nuovo pulsante. I due file con `guardianStrikes.test.ts` e `shieldImplementBroken.dom.test.tsx` danno **171/171** in 77,68 s. Come da brief non ho ripetuto l’intero giro.
- `npm.cmd run check:delegato -- --base 5a3bc9d98 --no-tsc --allow …` senza audit. Alla prima esecuzione ESLint riconosceva un hook React nel nome `useShieldSalvation`. Importata la funzione pura come `applyShieldSalvation`. Ultima verifica dopo i due fix delle guardie, 33 file verdi, fixture QA verde, dizionari allineati, lint su 36 file con zero errori e un avviso preesistente. I 41 file controllati comprendevano la configurazione Vitest provvisoria, poi eliminata con tutti i temporanei. Riga conclusiva del comando

```text
ESITO: VERDE
```

## Checklist

1. **Sì**. La tabella riporta il rosso di ogni difetto. Le controprove del comportamento corretto, compreso L1 in italiano, erano già verdi.
2. **Sì**. Stringhe nuove IT e EN, comprese frequenze e requisiti in libreria.
3. **Sì sui casi provati**. Egida bilingue, distanze in metri in IT, nomi italiani del catalogo, Baluardo dal tratto tradotto.
4. **Sì per i rilevatori modificati**. Slug e ID nei test di alternative, armatura, scudi, effetti e attacchi. Intercettatore Energetico usa il rilevatore esistente e la prova DOM per slug.
5. **Sì**. Provati 7↔8 per Baluardo Possente, 11↔12 per l’armatura rotta e 18/19 per Maestria. I talenti sono conservati.
6. **Sì**. Su Riflessi e Atletica le scelte valgono al tiro. Clobber sparisce senza armatura valida. Alzare l’Impugnatura mantiene il suo solo comando in Egida.
7. **Sì**. Nell’inventario resta l’identità della copia. Nessun bonus derivato nelle personalizzazioni.
8. **Parziale**. Difesa, modale di classe e libreria sono condivisi. Verifica DOM eseguita, viewport reali da ricontrollare.
9. **Sì**. Provati Parata di libreria con Egida, esclusione delle sostituzioni di Des in entrambi gli ordini e delle tre attività di Colpo.
10. **Sì**. Riscontri sul diff, test del catalogo e conteggio del registro. I gruppi di test non vanno sommati.
11. **Sì**. Riferimenti e brevi estratti nelle righe dei casi. Provati soglie, mezzi PF dispari, durata, cumulo, assenza di equipaggiamento e promozione del successo.
12. **Sì**. Il primo controllo di fine incontro ignorava che la carta deve aver visto un turno. Provato anche che prima di quel turno resta attiva. Verificato il ritorno alla prima di due copie e corretti i due rossi delle guardie descritti sopra.
13. **Sì**. Tre alternative nel catalogo G1 elencate sopra. I due Colpi in mischia sono separati da Clobber. Baluardo si legge dal tratto dell’armatura effettiva di qualsiasi classe.
14. **Sì per i test mirati ordinari**. Ricerca per import e per nomi. Adeguate le configurazioni di arma, armatura e livello dei test precedenti riportati in tabella.
15. **Sì per i percorsi indicati**. Calcolo, stampa, finestra dei dadi, grado del TS, selettore e durata delle carte, riposo e cambio di equipaggiamento.
16. **Sì sui casi provati**. Una sola Maestria, un uso per scudo e una sola carta dello stesso effetto. Controllate anche le vecchie spunte simultanee.

## Da ricontrollare nel browser

A 1440 e 375 px controllare Egida (reazione, resistenza, Parata e armatura rotta), il comando dello scudo in Difesa, il selettore degli effetti, il pannello delle situazioni e le spunte su Riflessi e Atletica. Verificare anche la leggibilità dei requisiti nel selettore dei talenti. Nessun CSS toccato, usate le classi esistenti dei tre componenti.

## Non verificato

Come da brief, niente suite completa, build, `tsc -b`, audit completo, banco o PG pesanti. Nessuna prova browser. Nessun intervento sul Rodomonte. L’ora trascorsa per Coraggio Corazzato e l’uso giornaliero di Osso Duro sono promemoria come previsto per la libreria, senza un nuovo orologio.

## Decisioni richieste

Nessuna. Per G10 il costo della distinzione per scudo è stato contenuto grazie agli identificatori già usati dall’inventario. Il giocatore dichiara il blocco distruttivo con il comando dedicato prima della modifica manuale dei PF.

## Candidato hook

Quando cambia `effect-library.json` segnalare subito se il bundle generato non è aggiornato e il rename non è consentito. Il problema del catalogo vecchio e quello dei percorsi dello scratchpad sono già documentati in `docs/lezioni/test-tipi-lint.md`.

## Ritocco 1

Revisione del 30 dicembre 2026 su `24a671835`. Confermati i primi tre bloccanti, S1 e S4. S3 conserva la copertura locale. **Restano aperti S2 e il limite fra dispositivi**.

| Registro e caso | Prima dell’intervento | Esito e prova permanente |
|---|---|---|
| B1962 · 1 · G1 | Cinque offerte assenti fra Defender e Shooting, anche con la scelta salvata segnalata senza requisiti. | `featPlanChoices` comunica a `prereqValidator` i tratti del filtro solo per le concessioni di archetipo. Serve la Dedizione corrispondente attiva al livello della scelta. Il posto ordinario continua a richiedere la classe o l’altra alternativa esplicita. `advancedMulticlassFeats` verifica le cinque scelte nuove e salvate in IT ed EN, con ID Foundry e slug. |
| B1963 · 2 · G2 | Atletica 12 con tutte e sei le rune su scudo d’acciaio. | `formulaEvaluator` prende il massimo fra livello base e livello del rinforzo effettivo in `baseRunes`. `guardianDefenses` dà 13/13/14/14/15/15 ai livelli 4/7/10/13/16/19 anche affiancando una copia col rinforzo maggiore. Uno scudo di 17° con la runa minore dà 15. |
| B1964 · 3 · G5 | Guardiano 19, Des +0. Completa +2 Resiliente +2, corsaletto +2 Resiliente +2 e cuoio +3 Resiliente +3 davano 34/31/30. Progressione Automatica senza rune dava 35 in completa e 29 in cuoio. | `situationalEffects` e `optionalRollStore` sostituiscono Des o Baluardo Possente, prendono il migliore fra i bonus oggetto e conservano la sola potenza automatica del TS. In `guardianDefenses` i tre totali sono 32/29/27, con la variante 32/26. Completa +2 senza Resiliente resta a 32. Provati numero sul tiro, dati della scheda e differenza mostrata con la spunta. |
| B1965 · 4 · G10/G7 | Provocazione o rottura potevano cancellare il consumo con lo scudo a 1 PF. | [Limite noto, non corretto](#limite-noto-fra-dispositivi). Ritirate entrambe le modifiche alla fusione. |
| B1966 · S1 · G3 | CA 18/19/18 con Spadone, Bo Staff, Spada Bastarda dopo inizio turno o fine incontro. | `situationalDuration` fa scadere Alzare l’Impugnatura all’inizio del turno. `guardianFixes` conferma CA 17 in tutti e sei i casi. |
| B1967 · S2 · G11 | Riprodotto con una prova temporanea. Restano 4 e 60 PF temporanei a 4→3 e 10→9 e 8 PF sul Guerriero a 8→7, anche riaprendo o rimuovendo il talento. | **Aperto**. La riconciliazione in `tempHpFromEffect` perde il proprietario e il residuo se si azzera la riserva. Per sospendere l’effetto occorre preservare il residuo, gestire una nuova fonte di PF e la scadenza, distinguere la rimozione e ripristinare solo i PF rimasti. Supera il limite di poche righe. Il riposo continua a rimuoverli. |
| B1968 · S3 | Mancava una prova con entrambe le liste valorizzate. | `guardianDefenses` verifica le due chiavi alla riapertura e a 12→9→12 sullo stesso dispositivo. La rottura si sospende e ritorna, i PF e il consumo persistono. Fra dispositivi resta il [limite noto](#limite-noto-fra-dispositivi). |
| B1969 · S4 | Con i vecchi flag veri anche la copia B risultava rotta o salvata. | `migrateCharacter` associa i flag senza liste agli oggetti equipaggiati all’importazione, dopo la migrazione dell’inventario. Se lo slot è vuoto il flag si spegne. `guardianDefenses` verifica la seconda copia e la riapertura. |

### Confronto delle Dedizioni multiclasse

Sonda temporanea su tutte le 29 Dedizioni con i tratti dedication e multiclass. Dal catalogo ho ricavato i talenti di archetipo con quella Dedizione, filtro sulla classe e concessione. Guerriero con Atletica, Mago per la Dedizione del Guerriero, Dedizione al 2° e prerequisiti precedenti nel piano. Per ogni posto ho confrontato gli identificatori ordinati di `getFeatPlanChoices` in IT ed EN fra la base e il ritocco, al livello indicato.

**59 posti, 1.277→1.282 offerte, nessuna persa.** Rientra Phalanx Formation in entrambi i Defender, Mighty Bulwark in Advanced Defender e Dual-Weapon Reload in entrambi gli Shooting. Dopo il ritocco ho selezionato e riletto ciascuna delle 1.282 opzioni in EN. Tutti i valori sono rimasti selezionati, nessun `unmetPrerequisites`. Le cinque differenze hanno anche la prova permanente in entrambe le lingue.

| Dedizione | Offerte per concessione e livello, prima → dopo |
|---|---|
| Alchemist Dedication | Basic Concoction (4°) 13→13 · Advanced Concoction (16°) 39→39 |
| Animist Dedication | Spiritual Awakening (4°) 10→10 · Animist's Power (16°) 13→13 |
| Barbarian Dedication | Basic Fury (4°) 15→15 · Advanced Fury (16°) 47→47 · Instinct Ability (6°) 7→7 |
| Bard Dedication | Basic Muse's Whispers (4°) 8→8 · Advanced Muse's Whispers (16°) 21→21 |
| Champion Dedication | Basic Devotion (4°) 22→22 · Advanced Devotion (16°) 44→44 |
| Cleric Dedication | Basic Dogma (4°) 18→18 · Advanced Dogma (16°) 40→40 |
| Commander Dedication | Basic Field Training (4°) 12→12 · Advanced Field Training (16°) 23→23 |
| Druid Dedication | Basic Wilding (4°) 9→9 · Advanced Wilding (16°) 21→21 |
| Exemplar Dedication | Basic Glory (4°) 8→8 · Advanced Glory (16°) 25→25 |
| Fighter Dedication | Basic Maneuver (4°) 24→24 · Advanced Maneuver (16°) 52→52 |
| Guardian Dedication | Basic Defender (4°) 15→16 · Advanced Defender (16°) 31→33 |
| Gunslinger Dedication | Basic Shooting (4°) 11→12 · Advanced Shooting (16°) 33→34 |
| Inventor Dedication | Basic Breakthrough (4°) 13→13 · Advanced Breakthrough (16°) 25→25 |
| Investigator Dedication | Basic Deduction (4°) 15→15 · Advanced Deduction (16°) 32→32 |
| Kineticist Dedication | Through the Gate (4°) 5→5 · Advanced Element Control (16°) 12→12 |
| Magus Dedication | Basic Martial Magic (4°) 8→8 · Advanced Martial Magic (16°) 27→27 |
| Monk Dedication | Basic Kata (4°) 20→20 · Advanced Kata (16°) 39→39 |
| Necromancer Dedication | Basic Death Dealing (4°) 14→14 · Advanced Death Dealing (16°) 37→37 |
| Oracle Dedication | Basic Mysteries (4°) 12→12 · Advanced Mysteries (16°) 27→27 |
| Psychic Dedication | Basic Thoughtform (4°) 8→8 · Advanced Thoughtform (16°) 24→24 |
| Ranger Dedication | Basic Hunter's Trick (4°) 14→14 · Advanced Hunter's Trick (16°) 42→42 |
| Rogue Dedication | Basic Trickery (4°) 13→13 · Advanced Trickery (16°) 49→49 |
| Runesmith Dedication | Basic Rune Magic (4°) 10→10 · Advanced Rune Magic (16°) 22→22 |
| Sorcerer Dedication | Basic Blood Potency (4°) 14→14 · Advanced Blood Potency (16°) 35→35 |
| Summoner Dedication | Basic Synergy (4°) 14→14 · Advanced Synergy (16°) 30→30 |
| Swashbuckler Dedication | Basic Flair (4°) 15→15 · Advanced Flair (16°) 32→32 |
| Thaumaturge Dedication | Basic Thaumaturgy (4°) 11→11 · Advanced Thaumaturgy (16°) 15→15 |
| Witch Dedication | Basic Witchcraft (4°) 13→13 · Advanced Witchcraft (16°) 29→29 |
| Wizard Dedication | Basic Arcana (4°) 11→11 · Advanced Arcana (16°) 29→29 |

### Fonti e verifiche del ritocco

- Battlecry! pp. 42, 45, 53 e Guns & Gears Remastered p. 111, descrizioni delle concessioni Defender e Shooting. Basic Defender concede «a 1st- or 2nd-level guardian feat». Advanced usa metà del livello del personaggio.
- Battlecry! pp. 40, 45–46 e JSON di Guardian Mastery, Repositioning Block, Armor Break e Shield Salvation. Maestria usa il bonus oggetto alla CA e il modificatore Foundry è di tipo `item`. Salvezza lascia lo scudo a 1 PF e limita il riuso per quello scudo fino ai preparativi. GM Core pp. 83, 224, 229, 232 e Player Core pp. 282, 400 per variante, rune, durata di Parata e cumulo.
- Ricerca delle prove per import e lettori. Verdi i gruppi mirati da 119, 112, 71, 200 e 52 prove durante i ritocchi. Sullo stato finale 550/550 in 21 file di regole, 171/171 in due file di sincronizzazione con Firebase simulato, 129/129 in cinque file DOM. I gruppi si sovrappongono. Controllo semantico TypeScript sui 14 file TS modificati senza diagnostiche.
- Nessun campo nuovo, testo di interfaccia o CSS. Nessun accesso a Firebase reale. Nessuna suite completa, build, `tsc -b`, audit completo, banco o prova browser. Dati generati già aggiornati, nessuna configurazione Vitest sostitutiva.
- `npm.cmd run check:delegato -- --base 24a671835 --no-tsc --allow …` senza audit, sui 17 file del ritocco. ESLint sui 14 file TS senza errori o avvisi nuovi, fixture QA verde e 38 file di prove verdi. Adattatore nello scratchpad per applicare `--no-cache` e `--poolOptions.forks.maxForks=2` ai processi Vitest dei comandi del progetto. Riga conclusiva

```text
ESITO: VERDE
```

- **test:guardie: esito verde in 942 s**. Una sola esecuzione di `npm.cmd run test:guardie`. Il pretest ha trovato invariati il modulo con 547 effetti e l’indice delle creature. Principale 106/106 file in 638 s (6.368 prove superate, 33 saltate), guardie di copertura 14/14 in 217 s (195 superate, 3 saltate), isolati 3/3 in 87 s (15 superate). Eliminati i temporanei e gli 11 JSON di questa esecuzione nello scratchpad.
- `git diff --check` verde. Registro con 1.730 righe. Le verifiche nel browser restano quelle indicate sopra. Per il ritocco controllare in particolare le offerte salvate, il valore della spunta su Riflessi e il ritorno allo scudo riposto.

## Limite noto fra dispositivi

- **Salvezza e PF**. Da 20 PF, se il secondo dispositivo imposta 12 PF più di recente, restano 12 PF e Salvezza spesa. Nell’ordine inverso resta 1 PF e Salvezza spesa.
- **Salvezza e provocazione**. Se la provocazione è più recente, resta 1 PF ma il consumo sparisce. Nell’ordine inverso resta 1 PF con Salvezza spesa e si perde la provocazione. In tutti e quattro i casi viene segnalata la copia di conflitto.

### Ritiro del ritocco 2

Il ricontrollo di `2ff91533f` ha rilevato una vendita respinta ma pagata e un acquisto gratuito. Ripristinato `characterStorage.ts` identico a `5a3bc9d98862cc7dd08edf6380ed0bf05e7c8c1d`. Eliminato `guardianDeviceMerge.test.ts` e trasferite in `guardianDefenses.test.ts` le due verifiche locali sulla migrazione delle copie e sulla riapertura dopo il cambio di livello.

Sonda temporanea nei due ordini con `deviceInputs`, `mergeSheetChanges` e `recalculateMergedSnapshot`. Verifiche con `--poolOptions.forks.maxForks=2 --no-cache` su Guardiano e scudi (81/81), salvataggio e riapertura con `importCycles.test.ts` (302/302), sincronizzazione con Firebase simulato (171/171).

`npm.cmd run check:delegato -- --base 2ff91533f --no-tsc --allow …` senza audit. ESLint senza errori o nuovi avvisi, fixture QA e quattro file verdi. Eliminati la sonda e l’adattatore temporaneo per i parametri Vitest. Diff di `characterStorage.ts` vuoto rispetto alla base. Esito del controllo

```text
ESITO: VERDE
```
