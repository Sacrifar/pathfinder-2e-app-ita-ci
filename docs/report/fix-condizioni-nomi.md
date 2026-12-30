# Condizioni «solo se»: nomi italiani, condizioni miste «e/o», refusi dei tratti

## Esito

- **Nomi**: le condizioni che si leggevano col nome inglese dello slug hanno un nome italiano. L'elenco `UNTRANSLATED_ATOMS` scende da 282 a 2.
- **Un atomo, un nome**: dove la riga con l'interruttore del pannello ha già un nome approvato (`situationRowNamesIt.ts`, `proposte-nomi-fix.md` 2a), la condizione usa quello. Nella prima stesura 22 voci avevano una resa mia, in parte diversa: corretta.
- **Condizioni miste «e/o»**: il testo segue la struttura della regola, con le parentesi: «(Azione: Mentire o Azione: Intuire le Intenzioni) e per evitare un pericolo o una punizione».
- **Soglie dei Punti Ferita** (revisione, B1): la condizione dice la soglia («Punti Ferita sotto il 25%», «Punti Ferita al 50% o meno», «almeno al 25%»; EN «Hit Points below 25%», «at 50% or lower», «at 25% or higher»). Prima le due righe di Ravening's Desperation si leggevano identiche. «Sotto» (`lt`) e «o meno» (`lte`) restano distinti.
- **Riga e condizione con lo stesso nome** (ricontrollo, B2): «Scudo di Virgulto» e «Marchio della Testa Fessa» hanno ora la forma «oggetto – attivazione» (riga «Scudo di Virgulto – Brocchiere Espanso», «Marchio della Testa Fessa – Colpo Inaspettato»; la condizione prende l'attivazione; cambia anche la riga inglese: «Sapling Shield - Expanded Buckler», «Cleft Head Marking - Unexpected Strike»). «Strumento in uso» e «Gemma della Fronte» si chiamano così anche nella condizione. Una guardia nuova confronta **tutte** le righe del pannello che sono anche condizioni: la condizione deve finire con il nome della riga, senza badare alle maiuscole, con la sola eccezione di `terrain:dreamlands` («Terreno: Terre dei Sogni» accanto alla riga «Nelle Terre dei Sogni»).
- **«Equipped» in italiano** (FL-2 del QA n264): era già corretto da `9db3affba`, arrivato dopo il build provato dal QA (`8d7ef78e0`): ora esce «Implemento impugnato: Lanterna». Aggiunto il caso al test.
- **Drago di Salamoia** (revisione, preesistente): «Scaglia di Drago Salmastro» → «Scaglia di Drago di Salamoia».
- **Refusi**: corretto `item:trait:posion` (Leshy Crisantemo). `target:trait:contruct` era **già corretto** (Stonebane, `FEAT_RULE_SHAPE_FIXES`, con il suo test in `r4K16a.test.ts`): quella spunta funzionava già.

## File cambiati e comportamento

- `src/utils/rollAtomWordsItSlugs.ts` (nuovo) e `rollAtomWordsIt.ts`: la tabella dei nomi; i nomi approvati delle righe del pannello vincono su tutti. **In inglese i nomi non cambiano, ma cambiano due cose**: le condizioni miste «e/o» hanno le parentesi anche in inglese e le soglie dei Punti Ferita dicono il numero.
- `src/utils/rollAtomTree.ts` (`hpThresholdAtom`), `weaponOwnRules.ts` (`predicateConditions`), `rollAtomLabel.ts`, `en.ts`, `it.ts`: l'atomo di un confronto sui Punti Ferita porta operatore e numero.
- `src/utils/adjustModifierRules.ts`: stesso confine per la spunta «ulteriore +1» (`rollAtomsOf`): è quella la seconda riga di Ravening's Desperation, nella finestra di tiro.
- `src/utils/rollAtomHpThreshold.test.ts` (nuovo).
- `src/utils/rollOptionToggleName.ts`: le due voci «oggetto – attivazione».
- `src/utils/rollAtomConditions.testhelper.ts` (nuovo, solo per i test): l'elenco delle condizioni vere, spostato da `rollAtomEnglish.test.ts`; lo leggono quella guardia e il test nuovo in `situationalRowNames.test.ts`.
- Attese cambiate per **decisione del coordinatore** (ricontrollo B2): `rollOptionToggleName.test.ts` (scudo; la regola «senza il grado» resta provata dalla bacchetta) e `rollAtomLabelWords.test.ts` (gemma).
- `src/data/i18n/equipment.it.json`: il nome della scaglia e le due descrizioni che dicevano «salmastro» per il drago.
- `src/utils/rollAtomRowNames.test.ts` (nuovo): ogni atomo con un nome di riga approvato si chiama così anche nelle condizioni.
- `src/utils/rollAtomEnglish.known.ts`: restano solo i due refusi dei dati (il controllo legge i dati grezzi; dar loro un nome nasconderebbe il refuso se la correzione saltasse). `SAME_WORDS`: aggiunti Ofalth, Otyugh, Artifex Telluria (così nei dati italiani).
- `src/utils/rollAtomEnglish.test.ts`: due auto-test usavano come esempio di «rimasto in inglese» condizioni ora tradotte; ora usano atomi inventati (`zz-…`), stessa logica.
- `src/utils/rollAtomTree.ts`: `rollAtomsJoinOf` restituisce l'albero quando «e» e «o» sono mescolati (prima `undefined`, cioè elenco con le virgole).
- `src/utils/rollAtomLabel.ts`: scrive l'albero, ogni gruppo interno fra parentesi. Se una condizione elencata non ha posto nell'albero, resta l'elenco semplice di prima.
- `situationalEffects.ts`, `persistentStrikeRolls.ts`, `useRollAtomFormatter.ts`: solo il tipo del join, più il rinomino degli atomi risolti nell'albero.
- `src/utils/situationalNoChange.baseline.json`: aggiornato apposta. Cambia una sola voce del guerriero di prova: ora porta l'albero di «Cercare, entro 9 m, (nascosto o non individuato)».
- `src/data/errataSystem.ts`: `item:trait:posion` → `item:trait:poison` in `fixKnownHeritageRuleTypes`. `fixKnownRuleTypos`, suggerita dal brief, vale solo per gli oggetti e non avrebbe raggiunto un retaggio.
- `docs/MAPPA-APP.md` §1.2: una riga su come nasce il testo «solo se».

La struttura con le parentesi vale per **tutte** le condizioni miste, non solo Kanchil: nei dati le regole con predicato misto sono oltre cento (non tutte mostrano un testo), fra cui Halfling Vigile, Occhi Acuti e Supergustatore. Non sono state rilette una per una; la regola di composizione è provata con test.

## Altri refusi di tratti nei dati (scansione dei predicati `…:trait:X` con X che nessuna voce porta)

- **Certo, non corretto**: `item:trait:autditory` (PNG Zdagren Half-Ear, avventura Triumph of the Tusk). Le regole interne dei PNG dei bestiari non le legge nessun caricatore, quindi la correzione non cambierebbe nulla.
- **Non sono refusi di scrittura** (non toccati): `drained`, `paralyzed`, `sickened` (Poppet: nomi di condizioni usati come tratti), `hearing`, `enchanted`, `possessed`, `stone`, `linnorm`, `sakhil`, `hazard`, `terrain`; scuole della vecchia edizione (`divination`, `necromancy`, `transmutation`); tratti con valore scritti senza valore (`scatter`, `volley`, `fatal`, `jousting-d8/d10`, `deadly`, `two-handed`); `ancestry`, `ritual`, `serum`.

## Comandi eseguiti

- `npx vitest run src/data/fixKnownTypos.test.ts`: rosso prima (1 su 9), poi 9/9.
- `npx vitest run src/utils/r6SoloSeOr.test.ts`: rosso prima (4 su 15), poi verde.
- `rollAtomEnglish`, `italianLiteralPropsScan`, `glossarioVietati`, `r6SoloSeOr`, `fixKnownTypos`, `situationalNoChange`: 98 test, i soli 2 rossi erano gli auto-test descritti sopra; dopo la correzione `rollAtomEnglish` 4/4.
- 93 file di test collegati (grep su moduli, tipi e nomi toccati): 47 file / 396 test e 46 file / 959 test, tutti verdi.
- `npx tsc -b`: un errore di tipo in `ancestryFeatureEffects.test.ts`, corretto; poi pulito. Test di quel file 24/24.
- `npm run lint`: 0 errori, 60 avvisi preesistenti.
- Guardie su tutto il codice, file per file: `importCycles`, `chunkCycles`, `startupClosure`, `jsxEnglishCallsScan`, `localizedEntityTextScan`, `testResetModulesScan`, `situationalToggles.orphans`, `situationalToggleCoverage.audit`, `rollOptionToggleName.coverage`, `seguiti3ItalianResidue` (10 file / 72 test) e `gameDataModuleScan` isolato (2/2): verdi.
- Dopo quattro ritocchi ai nomi (haunt, Falling Stars, «A due mani», Guardia Portuale): `rollAtomEnglish`, `italianLiteralPropsScan`, `glossarioVietati`, `r6SoloSeOr` 88/88.
- Ricerca delle vecchie etichette negli elenchi di audit, baseline e `scripts/qa`: solo nomi inglesi di talenti e privilegi, nessun elenco da accorciare.
- Confronto prima/dopo di 1805 condizioni (IT, EN, anche negate): in inglese 0 cambiamenti **nei nomi** (misurato prima della struttura «e/o» e delle soglie, che cambiano anche l'inglese); in italiano cambiano solo quelle della tabella.
- Soglie (revisione): `rollAtomHpThreshold` rosso prima, poi 3/3; 133 file di test collegati verdi; `tsc -b` pulito; eslint sui file toccati pulito.
- B2: il test nuovo sulle righe rosso prima (i 4 casi del revisore, più `terrain:dreamlands`, stesso nome in una frase diversa, messo fra le eccezioni), poi verde; 49 file di test collegati (i 2 rossi erano le due attese vecchie, poi aggiornate: `rollAtomLabelWords` 190/190); `tsc -b` ed eslint puliti.
- Dopo il riuso dei nomi di riga: `rollAtomRowNames` rosso prima (39 atomi diversi), poi verde; 92 file collegati (1303 test) e le guardie di ciclo verdi; `tsc -b` pulito.

## Checklist

1. Test rosso prima del fix: **sì** (sotto).
2. EN e IT: **sì**; nomi EN invariati (in EN cambiano solo parentesi «e/o» e soglie dei PF), IT controllato riga per riga sul confronto.
3. Nomi inglesi nell'interfaccia italiana: **sì** per le condizioni.
4. Slug e `_id`: **n.a.**, nessun rilevatore nuovo.
5. Livello: **n.a.**, nessun effetto nuovo.
6. Righe inerti: **n.a.**, nessuna riga nuova.
7. Dati calcolati salvati: **n.a.**
8. Desktop e mobile: **sì**, stessi componenti; ricette a 1440 e 375.
9. Doppia applicazione: **n.a.**, solo testi.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì** per Leshy Crisantemo (Lost Omens Tian Xia Character Guide, retaggio; pagina non verificata), dalla description del JSON: «granting you a +1 circumstance bonus to saving throws against poison».
12. Advisor: **sì**, prima di scrivere e prima di chiudere.
13. test:guardie: **no**, vietato dal brief comune; lanciati i singoli file di guardia toccati.
14. Test di tutta l'area: **sì** (93 file).
15. Tutte le strade del dato: **sì**, lettori del join: pannello situazionale, spunte delle finestre di tiro, pulsanti del danno persistente; forme di battaglia: portano solo `or`, invariate.
16. Collisioni: **n.a.**

test:guardie: non eseguito (brief).

Altri lettori controllati: `OptionalModifierTicks`, `PersistentStrikeButtons`, `SituationalEffectsPanel`, `battleFormView`/`battleFormRollModifiers`, `weaponOwnRules`, `rollAtomEnglish.test.ts`. Per le soglie: `adjustModifierRules` (corretto); `collectPredicateAtoms` (weaponOptionalModifiers) e `conditionalAtoms` (classFeatureStrikes) non toccati, nessuna regola sui PF passa di lì (nessun privilegio di classe né moltiplicatore d'arma). Per le righe «oggetto – attivazione»: `rollOptionToggleName` è letta solo da `situationalRowName`, e questa solo dal pannello (`SituationalEffectsPanel`); la scheda dello scudo non mostra il nome dell'interruttore. `gameDataModuleScan` (isolato) verde 2/2 con il modulo di supporto nuovo; nessuna menzione dei due oggetti negli elenchi di audit e di QA.

Advisor: consultato dopo l'orientamento (ordine dei tre punti, `fixKnownRuleTypos` che non raggiunge talenti e retaggi, albero potato nel formattatore, confronto prima/dopo) e prima del push (guardie su tutto il codice, elenchi di audit, nomi contro glossario e dati, tabella completa dei nomi).

## Test visti rossi prima del fix

- `src/data/fixKnownTypos.test.ts` › Chrysanthemum Leshy: il +1 ai tiri salvezza vale contro il veleno.
- `src/utils/r6SoloSeOr.test.ts` › un or accanto a un atomo che non si mostra più (asserzione sul misto); Kanchil; un or di and; una condizione che non si mostra più.
- Il quarto test nuovo («fuori dall'albero: elenco semplice») protegge il comportamento di prima ed era verde anche prima.
- `src/utils/rollAtomRowNames.test.ts` › ogni atomo con un nome di riga approvato si chiama così anche nelle condizioni.
- `src/utils/rollAtomHpThreshold.test.ts` › le soglie nei due lettori e nelle due lingue; le spunte +1 e +2 di Ravening's Desperation.
- `src/components/desktop/situationalRowNames.test.ts` › ogni riga che è anche una condizione «solo se» si chiama così anche lì. (Il caso sull'implemento in `rollAtomRowNames.test.ts` era verde già prima: difende la correzione di `9db3affba`.)
- Nomi: la guardia `rollAtomEnglish.test.ts` confronta l'elenco con quello che resta in inglese; con l'elenco accorciato e senza la tabella sarebbe rossa.

L'aspettativa di `r6SoloSeOr.test.ts` sul misto («elenco semplice come prima», `undefined`) è cambiata per **decisione del coordinatore** (2026-12-13): il testo deve rispettare la struttura logica. Il motivo è scritto anche nel test.

## Non verificato

- Nulla nel browser.
- Le soglie dei Punti Ferita non hanno una ricetta: la condizione compare quando il massimo dei PF è 0 (scheda senza stirpe né classe), che di norma non ha uno slot per questi talenti (non provato nell'interfaccia). Con i PF noti la scheda applica il bonus da sé, senza condizione: provato con una sonda su Ravening's Desperation (guerriero di 5°, 58 PF: a 23 PF +1, a 5 PF +2 a Furtività e Sopravvivenza).
- Nei dati le soglie sono accoppiate ad altro solo in Desperate Wrath (Furia, uno stato della scheda) e Heroes' Call (atomi dell'incantesimo Eroismo, in una regola che modifica l'incantesimo; non guardata a schermo).
- Suite completa, `test:isolated`, audit, build, `test:guardie`: non eseguiti. L'audit degli effetti non è girato: ho cercato `contruct` e `posion` in `src` fuori da `src/data/pf2e` e non ci sono elenchi noti dell'audit che li nominino.
- I nomi sono stati scelti dal testo italiano e dalla regola di ogni voce, non provati a schermo uno per uno.

## Da ricontrollare nel browser

Tutte a 1440 e 375, in italiano e in inglese. Personaggio nuovo, Guerriero di 7° livello; si cambia solo quanto indicato (i talenti delle righe 3 e 7 nel loro slot normale: di stirpe il 3, generico o di abilità il 7). Il testo compare nel pannello «Effetti situazionali» e nella spunta della finestra di tiro della statistica, dopo «solo se:» / «only if:».

| # | Fixture | Passi | Atteso IT | Atteso EN |
|---|---|---|---|---|
| 1 | Stirpe Sprite, retaggio Kanchil («Spiritello Kanchil») | tirare Inganno | `(Azione: Mentire o Azione: Intuire le Intenzioni) e per evitare un pericolo o una punizione` | `(Action: Lie or Action: Sense Motive) and To Avoid Danger` |
| 2 | Stirpe Halfling (Occhi Acuti è di stirpe) | tirare Percezione | riga Occhi Acuti: `Azione: Cercare, Bersaglio entro 9 m e (Nascosto o Non Individuato)` | `Action: Seek, Target within 30 ft and (Hidden or Undetected)` |
| 3 | Halfling con il talento di stirpe Halfling Vigile | tirare Percezione | `Azione: Intuire le Intenzioni e (Tratto bersaglio: posseduto o Tratto bersaglio: incantato)` | `Action: Sense Motive and (Target trait: Possessed or Target trait: Enchanted)` |
| 4 | Stirpe Leshy, retaggio Leshy Crisantemo | tirare un tiro salvezza | `Effetto con tratto: Veleno` | `Effect with trait: Poison` |
| 5 | Stirpe Felinide, retaggio Felinide Cacciatore | tirare Sopravvivenza | `Azione: Seguire Tracce e di cui conosci già l'odore` | `Action: Track and Previously Smelled` |
| 6 | Stirpe Tanuki, retaggio Tanuki Asceta | tirare Percezione | `cercare cibo o bevande` | `Locate Food Or Drink` |
| 7 | Talento Supergustatore | tirare un'abilità | `gusto e (Azione: Ricordare Conoscenza o Azione: Indagare)` | `Taste and (Action: Recall Knowledge or Action: Investigate)` |

| 8 | Guerriero, «Scudo di Virgulto (Inferiore)» nell'inventario, equipaggiato come scudo | pannello «Effetti situazionali» | riga `Scudo di Virgulto – Brocchiere Espanso` | `Sapling Shield - Expanded Buckler` |
| 9 | Guerriero, oggetto «Marchio della Testa Fessa (Inferiore)» aggiunto e indossato (investito) | pannello «Effetti situazionali» | riga `Marchio della Testa Fessa – Colpo Inaspettato` | `Cleft Head Marking - Unexpected Strike` |

Le righe 8 e 9 non sono state provate a schermo. La condizione `Gemma della Fronte` (talento «Gioiello Protettore») e `Strumento in uso` sono coperte dal test, senza ricetta.

Nelle righe 1-9 controllare anche che a 375 il testo più lungo vada a capo dentro la riga, senza uscire dalla finestra.

## Visto di passaggio

- **Ritirato**: la prima stesura segnalava titoli di interruttori in inglese. Erano letti da `rollOptionToggleName`, che il pannello usa solo in coda: prima guarda `situationalRowName`, che li ha in italiano (guardia `situationalRowNames.test.ts`, elenco in attesa vuoto).
- Le condizioni ripetono l'etichetta a ogni voce («Azione: Mentire o Azione: Intuire le Intenzioni»): si potrebbe scrivere «Azione: Mentire o Intuire le Intenzioni».
- **Refuso di slug** in L'Onda Oscillante: la regola sul tipo di danno cerca `item:slug:falling-star`, ma l'incantesimo è `falling-stars`; per quell'incantesimo la regola non scatterebbe mai. Non è un refuso di tratto: non corretto e non provato a schermo.
- «Sedia» (riga) e «sulla sedia» (condizione): stesso nome, frase diversa; lasciato.
- La descrizione italiana di Harbor Guard Moonlighter dice «Guardia del Porto», il nome del background «Guardia Portuale».

## Decisioni

- CI rossa su 98bb41229 (`condizioniMaiuscole.altri.test.ts`): «copertura maggiore da Prono» (condizione di gioco, maiuscola); `target:convict` diventa «criminale condannato», come nella description del background Ex-Con Token Guard: è un uso comune, non la condizione Condannato, ed è contato nella guardia. Lezione nuova: test-tipi-lint.md.

- Soglie: «sotto il N%» per `lt`, «al N% o meno» per `lte`, «almeno al N%» per `gte`, «sopra il N%» per `gt`.
- Drago Brine: «di Salamoia», come vuole il glossario («Draghi»), la bile (incantesimo) e la grande maggioranza dei testi.
- Parentesi intorno a ogni gruppo interno, con «e» / «o» (le stesse parole già usate), invece di «più».
- `contruct` e `posion` restano nell'elenco dei noti con il motivo nel file.
- Nomi e diciture nuovi: tutto ciò che non si trovava già, identico, nell'app. Gli altri nomi sono copiati da quelli esistenti. Prima tabella: scelte con un motivo proprio. Seconda: diciture composte.

| Inglese | Italiano | Motivo |
|---|---|---|
| Antenna Disarm | Disarmo con le Antenne | «Disarm» = Disarmare nel glossario; attacco alle armi con le antenne |
| Detect Haunt | Individuare un'Infestazione | come le altre condizioni su «haunt» («Infestazione», «Disattivare un'infestazione») |
| Detect Incorporeal Undead | Individuare un Non Morto Incorporeo | parole della descrizione del Cantaspiriti |
| Disbelieve | Non Credere all'Illusione | la descrizione di Lancio Mascherato dice «non credere alle illusioni» |
| Implant Graft | Impiantare un Innesto | azione del Tecnico Innestatore |
| Navigate | Navigare | azione della bussola |
| Ascended Celestial Will | tiro due volte (Celeste Asceso) | interruttore della Dedizione: si tira due volte |
| Bastardhall Topic | argomento che riguarda Bastardhall | prove su Bastardhall (Rivale Fidato) |
| Being Watched | qualcuno ti osserva | Fauno Artigiano: bonus se qualcuno guarda |
| Bolts Of Starlight | dardi di luce stellare | attacco concesso dalla Trasformazione Stellata |
| Two Action Spell | hai lanciato un incantesimo da 2 o più azioni | interruttore del Randello del Cappellano |
| Delta | differenza dalla CD | confronto fra totale e CD |
| Claim Ignorance | ti dichiari all'oscuro | Stratega Trascurato: «dichiari ignoranza» |
| Coloration Matches | il tuo colore si confonde con l'ambiente | Gnomo Camaleonte e Lucertoloide |
| Dance of Intercession 1 | Danza dell'Intercessione: 1 uso rimasto | il numero è quello degli usi rimasti |
| Dance of Intercession 2 | Danza dell'Intercessione: 2 usi rimasti | idem |
| DealWithGardenOfDeath | per affrontare il Giardino della Morte | nome dell'incantesimo dai dati |
| Deplorable Influences | Influenze Deplorevoli | effetto del residuo immondo |
| Base (dice) | dadi base | i dadi normali dell'arma |
| Dismiss Funeral Flames | interrompi Fiamme Funebri | nome dell'incantesimo dai dati |
| In The Air | in volo | Ala d'Aquila |
| Emblazon Energy domain: No | senza incantesimo di dominio di quel tipo | Blasonare l'Energia: il dado resta d4 |
| Emblazon Energy domain: Yes | con un incantesimo di dominio di quel tipo | il dado sale a d6 |
| Joy | Gioia | emozione della Catarsi |
| Love | Amore | emozione della Catarsi |
| Entertain | per intrattenere | Mazzo dei Furfanti |
| Eutropia Supporter | sostenitore di Eutropia | Distintivo di Taldogis |
| Gourd Head | testa a zucca | Leshy Zucca |
| Haggle | contrattazione | Scaltrezza del Mercante |
| Hands Free | mano libera | serve una mano libera |
| Hands Free, But Really | mano libera | variante interna che conta anche le armi a mano libera: per chi gioca è la stessa cosa |
| Books / Crowns / Hammers / Keys | Libri / Corone / Martelli / Chiavi | semi dell'Harrow, come Scudi e Stelle già approvati |
| Hp Percent (senza soglia) | Punti Ferita ridotti | resta solo per un atomo senza confronto; nelle regole la soglia c'è sempre e si legge |
| Falling Star | Stelle Cadenti | è l'incantesimo Falling Stars, già «Stelle Cadenti» (nei dati lo slug è al singolare) |
| Thrown Melee | arma da mischia lanciata | arma da mischia usata da lancio |
| Locate Food Or Drink | cercare cibo o bevande | Tanuki Asceta |
| Mapped Area | zona della mappa | Mappa di Rilevamento |
| Accuracy | precisione | scelta di Mutare Arma |
| Navigate Water | navigare sull'acqua | Denti Triangolari |
| Paragon Tome Initiative | iniziativa con il tomo in mano | Beneficio Paragone del Tomo |
| Roar Of The Dragon Area | nell'area di Ruggito del Drago | area dell'incantesimo |
| Servers Stew Language | nella lingua dello Stufato del Servitore | la lingua che lo stufato concede |
| Shovel Mode | usato come pala | Vanga-Maglio |
| Sweet Breath | alito dolce | Kholo Dolce Respiro |
| Absalom Politician | politico di Absalom | Rampollo Politico |
| Audible | che puoi sentire | bersaglio udibile |
| Convict | condannato | Ex Detenuto Guardiano del Gettone |
| Freelance Adventurer | avventuriero indipendente | Guardia Portuale a tempo parziale |
| High Rank Criminal | criminale di alto rango | Guardia del Loto Sotto Copertura |
| Not From Universe | originario di un altro piano | Felinide Liminale |
| Physically Menaced | puoi minacciarlo fisicamente | Prodezza Intimidatoria |
| Previously Smelled | di cui conosci già l'odore | Felinide Cacciatore e Shoony Segugio |
| Time Curse Defend Against | difenderti (maledizione del tempo) | interruttore dell'oracolo del Tempo |
| Troll Plagued Community | comunità infestata dai troll | Giubbotto del Trollhound |
| Voice Only | si sente solo la tua voce | Strix Uccello Canoro |

| Inglese | Italiano | Motivo |
|---|---|---|
| Weapon Damage | danni dell'arma | il dado è quello dell'arma |
| Str Mod | modificatore di Forza | «Forza» del glossario |
| Celestial Privilege | Privilegio Celeste | interruttore, calco |
| Bow To A Higher Power | Inchinati a un Potere Superiore | Randello del Cappellano |
| Mindshift (dice) | dadi del Mutamento Mentale | «Mutamento Mentale», tratto già tradotto |
| Slingers Precision Firearm | dadi di Precisione del Pistolero (armi da fuoco) | Precisione del Pistolero |
| Human Self | la tua versione umana | travestimento |
| Non Strix | una versione di te che non è strix | travestimento |
| Dragon: Bog / Brine / Rime | drago della Palude / di Salamoia / di Brina | tipi di drago |
| Dragon: Sea / Underworld / Vizier | drago del Mare / del Sottosuolo / Visir | tipi di drago |
| Spiritual Disturbance | disturbo spirituale | calco |
| Environmental Hazard | pericolo ambientale | «hazard» = pericolo |
| Exemplar Spirit Damage | danni spirituali dell'Esemplare | tipo di danno e classe del glossario |
| Expanded Buckler | Scudo di Virgulto – Brocchiere Espanso (condizione: Brocchiere Espanso) | forma «oggetto – attivazione», come le armi |
| Fully Flighted 2 | Pienamente Alato preso due volte | nome del talento |
| Gem Twist | Torsione della Gemma | calco |
| Hireling | mercenario assoldato | chi è pagato per servire |
| Second / Third In Round | secondo / terzo colpo a segno nel round | Vantaggio del Cacciatore |
| In The Chair | sulla sedia | condizione, non il nome dell'oggetto |
| Hands Held 1 | impugnata con una mano | descrive l'arma |
| Proficiency Rank | grado di competenza | termine del glossario |
| Reload 0 | ricarica 0 | termine del tratto |
| Irongut / Razortooth Jaws | fauci del Goblin Stomaco di Ferro / Denti Affilati | nomi dei retaggi |
| Hungerseed Horns | corna del Seme della Fame | nome della stirpe |
| Mindshifted | con Mutamento Mentale | idem |
| Psi Cantrip | trucchetto psi | «cantrip» = trucchetto |
| Hands 1 / 2 | arma a una mano / a due mani | descrive l'arma |
| Lantern Implement Bonus | bonus della Lanterna | strumento del Taumaturgo |
| MAP Increases | la penalità per attacchi multipli è aumentata | termine del glossario |
| Add Remove Energy | Mutamento Mentale: aggiungere o togliere energia | testo della regola |
| Half Increment | entro metà dell'incremento di gittata | testo della regola |
| Numerical | testo numerico o matematico | Occhio per i Numeri |
| Agent Of Tanglebriar | agente di Tanglebriar | nome proprio invariato |
| Conductors Instrument | strumento in uso | come la riga e come l'altra voce «in uso» |
| Seasonal Boon | Dono Stagionale | scelta del background |
| Secret Doors Or Traps | porte segrete o trappole | calco |
| Cursebound 4 | Vincolato dalla Maledizione 4 | condizione già tradotta |
| Greater Prone | copertura maggiore da prono | termini del glossario |
| NPC | sei un PNG | glossario |
| Precise (sense) | senso preciso | termine del glossario |
| Shisk Quills | aculei shisk | nome proprio invariato |
| Storytelling | raccontare storie | calco |
| Foreign Quarter | del Quartiere Straniero | bersaglio |
| Graycloak / Muckrucker | Mantello Grigio / membro dei Muckruckers | gruppi di Absalom e dell'avventura |
| Harbor Guard | Guardia Portuale | glossario («Guardia Portuale a tempo parziale») |
| Learned / Lotus / Post / Token Guard | Guardia Erudita / del Loto / Postale, Guardiano del Gettone | nomi dei background |
| Sleepless Suns | dei Soli Insonni | ordine del background |
| Level 17 | livello 17 | bersaglio |
| Native Darklands | originario delle Terre Oscure | glossario geografico |
| Priest / Politician | sacerdote / politico | bersaglio |
| Honors Flood Truce | rispetta la Tregua delle Piene | calco |
| Enchanted | incantato | tratto del bersaglio |
| Taste / Tell Truth | gusto / dici la verità | testo della regola |
| Two-Hand dN | A due mani dN | stessa forma del tratto («A due mani») |
| Unexpected Strike / Wooden Rage | Colpo Inaspettato / Furia Lignea | calco |
| Used Diverse Mystery | Mistero Vario usato | interruttore dell'Oracolo |
| Purple Worm | Verme Purpureo | forma di verme |
