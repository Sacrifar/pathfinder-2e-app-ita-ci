# Seguiti degli innati, ottavo giro

Branch `claude/fix-innati-8`, base `origin/lavoro/migliorie-6` (`31391cb82`, con la #724).

## Esito

Fatti i sei punti del brief e i due seguiti chiesti dal coordinatore. `check:delegato` e `test:guardie` **non si lanciano sul PC** (decisione del coordinatore): suite completa, audit, `tsc` e build li fa la CI pubblica, che lancia il coordinatore. Base unita di nuovo (`7458831fc`, con #729 e #723), senza conflitti: i due test che erano rossi sulla base ora sono verdi.

**CI pubblica rossa dopo la revisione** (solo `ruleFields.audit.test.ts`, 64 file di audit verdi): «GrantItem.onDeleteActions: 16 casi, in KNOWN_CASES 15». Il caso in più è lo Zerk stadio 2. Il campo **è letto** (`grantee: 'detach'`, `isLastingConditionGrant`: la condizione viene scritta e resta, provato in `zerkEffects.test.ts`), ma l'audit conta tutte le regole di una coppia «letta per un uso solo», lette comprese. Registrato: `KNOWN_CASES` 16 e motivo aggiornato in `ruleFields.known.ts` (diceva che negli effetti il caso non esiste). Il secondo test rosso («una regola in più») dipendeva dallo stesso numero.

| Punto | Commit | Esito |
|---|---|---|
| 1. Tipo di danno sui tasti persistente/critico delle forme | `a9971b3e5` | fatto |
| 2. Zerk: l'effetto resta senza la dose | `c92beb9e2` | fatto; il Cannocchiale resta com'era (vedi Decisioni) |
| 3. Stadio 2 dello Zerk (Prosciugato 1) | `c92beb9e2` | fatto |
| 4. −2 di Assordato automatico | `321bca1e2` | fatto |
| 5. Spunta di Kholo Formica sul tiro d'iniziativa | `12eea3be2` | fatto |
| 6. Fixture QA mancanti | `7b0b46ea3` | fatte 4 (`I8a`–`I8d`) |
| Seguito: nessuna spunta «per azione» sull'iniziativa | `a4a088531`, `2b1ddaf76` (Copertura) | fatto, chiesto dal coordinatore dopo la revisione |
| Seguito: +1 di Kanchil automatico con Inganno | `6647b5d24` | fatto, chiesto dal coordinatore |

## File e comportamento

- `BattleFormTab.tsx`: i tasti del danno extra passano da `rollExtra`: il tipo è quello dell'extra (o del Colpo), bilingue nel registro come per il tiro normale. L'etichetta cambia forma: da «(1d6 bleed persistent)» a «(persistent bleed)» / «(sanguinamento persistente)»; la formula è invariata.
  - Frasi: «Melee 1 horn, Damage 2d8 piercing, plus 1d6 persistent bleed on a critical hit» (Dinosaur Form); «Melee 1 tendril (reach 25 feet), Damage 3d10 fire plus 2d6 persistent fire» (Element Embodied); «Melee 1 stinger, Damage 1d8 piercing plus 1d4 persistent poison» (Insect Form).
- Zerk, due effetti nuovi in `custom-items/effects/` e nella libreria (`affliction: 'Zerk'`):
  - Stadio 1: «+2 item bonus to Perception rolls for initiative, and if you have an addiction to zerk, your melee weapon and unarmed attacks deal an extra 2 damage during the first round of a combat encounter (1 minute)». Il +2 all'iniziativa è automatico a effetto acceso, quello ai danni è una spunta; 10 round di contatore.
  - Stadio 2: «Drained 1 (1 hour)». Toglie la carta dello stadio 1 e **scrive** Prosciugato 1 sul personaggio, che resta dopo l'effetto. Player Core, «Damage and Conditions»: le condizioni di un'afflizione durano la loro durata normale (l'esempio è proprio prosciugato).
  - Fonte: JSON di Zerk (CD 20 Tempra, «Maximum Duration 1 hour»). Nei manuali .txt non c'è (Gamemastery Guide assente).
  - L'oggetto da solo non dà più spunte: l'effetto si accende da «Effetti», dove chi ha Zerk lo trova tra i suggeriti.
- `initiativeSkill.ts`, `situationalEffects.ts`: Assordato dà −2 di stato all'iniziativa con la Percezione senza spunta. Player Core, «Deafened»: «You take a –2 status penalty to Perception checks for initiative and checks that involve sound but also rely on other senses». Sul resto resta la spunta.
- `situationalEffects.ts` (`requiresAction`, `keepOffInitiative`): nessuna spunta legata a un'azione precisa si applica a un tiro d'iniziativa (seguito chiesto dal coordinatore dopo la revisione: la prima versione toglieva solo quella di Kholo Formica). Il criterio legge il predicato della regola: con tutti gli atomi `action:*` falsi non può più valere. Per le spunte scritte a mano legge le condizioni, o la fonte (Break Free, Athletic Strategist, Just One More Thing, Master Monster Hunter). Controllo a campione dei testi:
  - Razmiri Mask: «+1 item bonus to Deception checks to Lie or Feint» → fuori.
  - Liar's Lexicon: «+2 item bonus to Deception checks to Lie» → fuori.
  - Umbral Wings: «+1 item bonus to Seek creatures» → fuori anche dall'iniziativa con la Percezione.
  - Smile at Failure: «+2 … Make an Impression» → fuori; il suo +1 all'iniziativa è un'altra regola e resta.
  - Nominano l'iniziativa e **restano**: Whispering Veil («Perception checks for initiative and to Seek»), Medium's Awareness («to Seek and when using Perception for your initiative roll»), Kanchil («to initiative rolls when you roll Deception for initiative»).
  - Azioni escluse, contate sulle regole dei dati (Percezione e abilità): soprattutto Rievocare Conoscenze, Lasciare un'Impressione, Scalare, Nuotare, Mentire, Cercare, Demoralizzare. L'unica che **è** un tiro d'iniziativa è Evitare di Farsi Notare (`action:avoid-notice`, una sola regola: la Copertura, «Stealth checks to Hide, Sneak, or otherwise avoid detection»): non conta come azione, e in più una spunta con selettore `initiative` non viene mai esclusa. La prima versione del seguito (`a4a088531`) la rendeva inerte: corretto con test visto rosso.
  - La spunta scritta a mano dell'Outskirt Dweller (selettore `initiative`, senza condizioni) non è toccata.
- `errataSystem.ts` (`splitKanchilInitiative`): la regola unica di Foundry (`or` tra «Mentire per scampare a un pericolo» e «initiative») diventa due: quella sul Mentire resta una spunta, quella sull'iniziativa ha il solo predicato `deception` ed è aggiunta in coda (gli id delle altre regole non cambiano). `initiativeStatistic.ts`: `heritage:kanchil` tra le fonti automatiche, come `heritage:ant-kholo`. Testo: «+1 circumstance bonus to Deception checks to Lie when specifically attempting to avoid danger or punishment […] and to initiative rolls when you roll Deception for initiative».
- `situationalNoChange.baseline.json` rigenerato: sole 5 righe `needsAction: true` in più (stesso precedente di `rollAtomsJoin`).
- Fixture: `I8a` Androide (Proximity Alert), `I8b` Elfo (Elven Instincts), `I8c` Leshy (Harmlessly Cute ed Eye of Ozem), `I8d` Gladiatore (Operatic Adventurer). `I7a` aggiornata nei controlli: lo Zerk non è più una spunta.
- `docs/MAPPA-APP.md` §2.4/§2.5 aggiornata.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok.
- Vitest mirato (`--poolOptions.forks.maxForks=2`), filtri su effetti, errata, iniziativa, situazionali, Zerk, forme, condizioni, ricalcolo, glossario, i18n: 214 file, 3031 verdi e 3 rossi. Uno era il conteggio di `effectSuggestions` (i due effetti nuovi): corretto, 12/12. Gli altri due sono in «Visto di passaggio».
- `qaFixtures` + `zerkEffects`: 3402 verdi, 31 saltati.
- `strikeDamageCaratterizzazione -u`: 4/4; istantanea con sole aggiunte.
- `BattleFormTab.damageType`: 10/10.
- Tutti i 61 file di test che nominano Zerk, Assordato, Ant Kholo, `activateEffect`, `grantedConditions`, `processEffectBonuses`, la libreria effetti, `initiativeStatistic` o le fixture innati: 1345 verdi e 1 rosso, un assert appena scritto troppo stretto; corretto e rilanciato con `qaFixtures`: 3410 verdi, 31 saltati.
- `gameDataModuleScan` (`vitest.isolated.config.ts`): 2/2.
- Seguito sulle spunte legate a un'azione: i 244 file di test che leggono le spunte, 4160 verdi e 1 rosso (`situationalNoChange`, il campo nuovo nel baseline); rigenerato il baseline e rilanciati con `qaFixtures`, `strikeDamage`, `importCycles`, `initiativeStatistic`: 3427 verdi, 31 saltati.
- Dopo la correzione della Copertura: 245 file (quelli delle spunte più `qaFixtures`), 7554 verdi, 31 saltati.
- `npx tsc -b`: pulito (anche dopo il seguito); `eslint` sui due file: pulito.
- `npx eslint` sui file toccati e su `src/utils`: 0 errori, 7 avvisi in righe non toccate.
- Dopo Kanchil e l'unione della base: 187 file (chi legge errata, stirpi, iniziativa, spunte, più `qaFixtures`, `strikeDamageCaratterizzazione`, `importCycles`), 7118 verdi, 31 saltati; `eslint` sui tre file: 0 errori, 1 avviso in una riga non toccata. `tsc -b` dopo Kanchil non rilanciato (lo fa la CI).
- Dopo la seconda unione e la correzione dell'audit: `ruleFields.audit.test.ts` (`--config vitest.audit.config.ts`) 25/25; 188 file pertinenti (compresi i due già rossi sulla base e `zerk*`), 7120 verdi, 31 saltati.
- Dopo l'unione di `10d37c822` (#726, che toglie `activeCompositions` e `activeMutagen` da `Character`): CI rossa sulle fixture `I8a`–`I8d`; rigenerate (`QA_FIXTURES_WRITE=1`), una riga `activeCompositions` in meno ciascuna; `qaFixtures`, `strikeDamageCaratterizzazione` (istantanea invariata), `initiativeStatistic`, `zerk*`, `situationalNoChange`, `activeEffects`, `importCycles`: 3548 verdi, 31 saltati.
- Unione di `7887864de` (#725, #731), due conflitti. `effectActivation.ts`: restano entrambi i comportamenti; `activateEffect` toglie prima le carte degli altri stadi della stessa afflizione, **poi** riconcilia i PF temporanei della #731 (così valgono anche per la carta sostituita qui, non solo per quella tolta da chi chiama), poi accende l'effetto, scrive le condizioni che restano e rivendica i PF temporanei. `qaFixtures.ts`: tenute `QA_SPECS_INNATI8` e `QA_SPECS_DURATE`, nessuna fixture da rigenerare. 239 file pertinenti: 7713 verdi, 31 saltati; `ruleFields.audit` 25/25.
- test:guardie: **non lanciato** (lo sostituisce la CI).
- check:delegato: **non lanciato** (lo sostituisce la CI).

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | no per Zerk (test scritto dopo il codice), sì per gli altri |
| 2 | Stringhe in entrambe le lingue | sì: nessuna chiave nuova, una tolta in entrambe; le descrizioni dei due effetti sono in inglese come quelle di tutta la libreria |
| 3 | Nomi inglesi nell'interfaccia italiana | sì: «Zerk (Stadio 1)», tipi di danno tradotti, nessuno slug |
| 4 | Slug e `_id` | sì per i talenti automatici; gli effetti di Zerk si riconoscono per nome |
| 5 | Livello | sì: i talenti automatici seguono il livello (test già presenti); gli effetti non hanno soglia |
| 6 | Righe inerti nel pannello | sì: la spunta di dipendenza cambia il danno (test); tolte due spunte |
| 7 | Dati calcolati salvati | sì: Prosciugato è scritto di proposito (resta dopo l'effetto), non è un valore derivato |
| 8 | Desktop e mobile | sì dal codice (`useInitiativeRoll` è comune); non provato a schermo |
| 9 | Doppia applicazione | sì: tolta la spunta dell'oggetto Zerk; `grantedConditions` non ricalcola la condizione scritta (PF massimi −8 e non −16) |
| 10 | Il report dice ciò che fa il codice | sì |
| 11 | Regola dal manuale | sì per Assordato e afflizioni; Zerk non è nei manuali |
| 12 | Advisor | sì, tre consultazioni |
| 13 | Estensione ad altri oggetti | sì: il seguito vale per tutte le spunte «per azione», per richiesta del coordinatore; criterio sul predicato e campione di testi sopra, non letti uno a uno |
| 14 | Test di tutta l'area | sì: 61 file, poi 245 per il seguito |
| 15 | Tutte le strade dello stesso dato | sì: vedi «Altri lettori controllati» |
| 16 | Collisioni e doppioni | sì: uno stadio per volta (`affliction`); la riaccensione sostituisce la carta |

## Test visti rossi prima del fix

- Forme: 4 casi nuovi rossi.
- Kholo Formica: 1 rosso. Assordato: 3 rossi.
- Kanchil: 1 rosso (+0 invece di +1).
- Copertura: 1 rosso sul codice di `a4a088531`.
- Spunte legate a un'azione: 3 rossi (Razmiri Mask, Liar's Lexicon, Umbral Wings). I tre casi che nominano l'iniziativa erano verdi e devono restarlo. Il caso scritto a mano (Master Monster Hunter) è nato dopo il codice: non visto rosso.
- Zerk: `zerkEffects.test.ts` è stato scritto **dopo** l'implementazione, quindi non è stato visto rosso. Sul codice di prima non passerebbe: gli effetti non esistevano.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Ogni riga a 1440 e 375, in italiano e in inglese. Queste ricette superano la 3, la 4 e la 5 di `fix-innati-7.md`.

1. `I7a-kholo-evaso-L8`, iniziativa con Percezione: **+15**; nei «Modificatori opzionali per un tiro» **non** c'è nessuna voce di Zerk. Da «Effetti» accendere «Zerk (Stadio 1)»: **+17**, carta con 10 round. Con Occultismo resta **+13**. Spuntando il Cannocchiale della Vedetta, Percezione resta **+17**. Togliendo Zerk dall'inventario, resta **+17**.
2. Stessa fixture, Stadio 1 acceso, danni del Pugno: **1d4+6** contundente; con la spunta «ho dipendenza da Zerk, stadio 1, primo round del combattimento» **1d4+8**; l'attacco non cambia.
3. Stessa fixture, da «Effetti» accendere «Zerk (Stadio 2)»: la carta dello stadio 1 sparisce, compare la condizione «Prosciugato 1», PF massimi da **104** a **96**, iniziativa con Percezione **+15**. Togliendo la carta dello Zerk, «Prosciugato 1» resta.
4. `I7a` pulita, condizione «Assordato»: iniziativa con Percezione **+13** senza spunte, e tra i modificatori nessuna voce di Assordato per l'iniziativa. «Contesto dell'iniziativa» → «Sottosistema duelli», «Inganno», casella di conferma: **+11**.
5. `I7a`, «Contesto dell'iniziativa» → «Sottosistema duelli», «Inganno», casella di conferma: **+11**. Spuntare la voce di Kholo Formica sul Mentire e tirare l'iniziativa: l'etichetta del tiro **non** nomina Kholo Formica e la spunta resta accesa. Su un tiro dell'abilità Inganno il +1 si applica.
6. `O3S1-druido-forma-L12`, linguetta «Forma», Insect Form (Scorpione), tasto del danno persistente del pungiglione: formula **2d4**, «Tiro del danno: Pungiglione (veleno persistente)» / «Damage Roll: Stinger (persistent poison)».
7. `I8a-androide-allerta-L4`, iniziativa: Percezione **+11** senza spunte, Furtività **+2**.
8. `I8b-elfo-istinti-L5`: Percezione **+13** senza spunte, Furtività **+3**.
9. `I8c-leshy-sentinella-L4`, iniziativa: Percezione **+12**, Furtività **+1**. Poi «Contesto dell'iniziativa» → «Sottosistema duelli», abilità «Inganno», casella di conferma: **+1**. Tra i modificatori opzionali non c'è nessuna voce di «Innocuamente Carino» o «Occhio di Ozem».
10. `I8d-gladiatore-opera-L12`, iniziativa: Percezione **+21**. Poi «Contesto dell'iniziativa» → «Altra abilità consentita dal GM», abilità «Intrattenere», casella di conferma: **+18**; spuntata la voce di «Avventuriero Operistico», **+21**. Tornando alla Percezione con la voce spuntata resta **+21**.

11. `I7a`: dall'inventario aggiungere «Maschera di Razmiri», indossarla e investirla. «Contesto dell'iniziativa» → «Sottosistema duelli», «Inganno», conferma: **+11**. Spuntare la voce della Maschera e tirare l'iniziativa: l'etichetta del tiro **non** la nomina e la spunta resta accesa. Su un tiro dell'abilità Inganno (+10) il +1 si applica: **+11**.

12. Personaggio nuovo: Spiritello, eredità Kanchil, livello 1. «Contesto dell'iniziativa» → «Sottosistema duelli», «Inganno», conferma: il valore è il totale di Inganno **più 1**, senza spunte. Con la Percezione non c'è nessun +1. Tra i «Modificatori opzionali per un tiro» la voce di Kanchil (Mentire per evitare un pericolo) si applica al tiro dell'abilità Inganno e non all'iniziativa.

## Non verificato

- Nessuna prova nel browser (da brief): le etichette e i percorsi delle ricette vengono dal codice e dai test.
- Suite completa, `test:isolated`, audit degli effetti, build, `check:delegato`, `test:guardie`. In `src/audit` `backgroundHeritageLib` e `k16OccorrenzeLib` serializzano le spunte (confronti prima/dopo un interruttore, non un baseline delle spunte, da quel che si legge): non lanciati.
- La «Maximum Duration 1 hour» dello Zerk non ha un orologio: lo stadio 1 ha i 10 round, lo stadio 2 resta finché non lo si toglie.


## Visto di passaggio

- I due rossi della base visti durante il lotto (`condizioniMaiuscole.altri`, `equipmentSpellNamesCase`) sono stati corretti dalla #729.
## Decisioni

- **Cannocchiale della Vedetta**: resta una spunta legata all'oggetto, perché il testo chiede di averlo ancora con sé («if you're still carrying the lookout's spyglass on your person»). Sparire con l'oggetto è corretto.
- **Zerk come effetto di libreria**, un effetto per stadio: così resta anche senza la dose. Il +2 dello stadio 1 diventa automatico (sei in quello stadio); il bonus della dipendenza resta una spunta.
- **Prosciugato scritto sul personaggio**, non derivato dall'effetto: deve restare dopo la fine dell'afflizione. Se ce n'è già uno più alto, resta quello.
- Dall'iniziativa restano fuori tutte le spunte che valgono solo per un'azione. Una condizione alternativa che non è un'azione («action:demoralize» **o** prova di Intrattenere) lascia la spunta com'era.
- `importCycles.baseline.json` si accorcia di una voce: tolto un import, il ciclo è più piccolo.

## Altri lettori controllati

- Iniziativa: `getInitiativeCheck` → `useInitiativeRoll` (desktop, mobile, dado fisico), `getInitiativeMod` (solo audit).
- Regole degli effetti: `getActiveRules` → `processEffectBonuses`, `situationalEffects`, `grantedConditions`.
- `activateEffect`: `activateLibraryEffect`, `allyEffects`, `sessionGift`, `impulseStanceEffects`, `terrainAttunementEffect`: tutti passano dalla stessa funzione, quindi scrivono la condizione che resta.
- Condizioni che restano (`grantee: 'detach'`): controllate tutte le 488 voci di `effect-library.json`, ce n'è **una sola**, lo stadio 2 dello Zerk. Nessun effetto esistente cambia comportamento.

## Advisor

Tre consultazioni. La terza, sul seguito, ha chiesto di guardare quali azioni venivano escluse (da lì il caso della Copertura) e gli altri lettori fuori dai test lanciati. Le prime due: prima dell'implementazione ha fissato l'ordine dei punti, avvertito di non nominare il tipo di danno due volte, confermato il Cannocchiale com'è e Zerk come effetto con Prosciugato scritto. Prima del push: ha chiesto il controllo di tutta la libreria per le condizioni che restano, `gameDataModuleScan`, la checklist di DELEGA, i nomi italiani dei talenti nelle ricette e un assert per la ricetta 5.

## Lezione nuova / Candidato hook / Candidato strumento

Niente.
