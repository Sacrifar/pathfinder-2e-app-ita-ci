# Fix dei fuori lista bassi del QA n244

Branch `claude/fix-qa-n244` da `origin/lavoro/migliorie-6` (0861f28af).

## 1. «Mantis Rossa» → «Mantide Rossa»
- `src/utils/wizardArcaneSchool.ts:69` (`SCHOOL_NAME_IT`): «Scuola di Magia della Mantis Rossa» → «Scuola di Magia della **Mantide** Rossa». Era l'unica occorrenza nel repo (fuori da `src/data/pf2e`); le altre fonti (`classFeatureNamesIt.ts`, `classSpecializations.ts`, `feats.it.json`) dicevano già «Mantide Rossa».
- Regola vietata `mantis-rossa` in `glossario-vietati.json` (`terms`, `\bMantis\s+Ross[ae]\b`).
- **Perché anche una regola in `formeTestiIt`:** la guardia del glossario, nei moduli, legge solo i valori delle chiavi `*It`, e `SCHOOL_NAME_IT` ha chiavi inglesi: da sola non avrebbe visto questo errore. La regola «Mantis Rossa» in `VIETATI` di `formeTestiIt.test.ts` legge il testo grezzo dei moduli. Frasi di prova sbagliata e giusta in tutte e due le guardie; il Dio Mantide Achaekek resta libero.

## 2. Zovi: gli attacchi prendono il nome della capacità
**Prima:** nell'Archivio creature del GM, in italiano, i due attacchi di Zovi restavano «Battle-Grapple Innovation», mentre la capacità omonima era «Innovazione del Rampino da Battaglia» (`names` di `creatures-bestiary-texts/lotto-2.it.json`).

**Misura prima di scegliere** (script nello scratchpad sui JSON delle creature). Il caso non è solo di Zovi: **23 nomi di attacco in 32 creature** hanno una capacità omonima nella stessa creatura, la capacità tradotta e l'attacco no. Quindi niente voce isolata nella tabella `strikes`: serve un ripiego generale.

**Correzione (`src/utils/summonLocalization.ts`):**
- In `localizeMonsterForDisplay`, nuova funzione `monsterStrikeNameIt(name, actions)`. Prima valgono, come sempre, la tabella dei Colpi e le armi di `equipment.it.json`.
- Se nessuna delle due conosce il nome e **la stessa creatura** ha una capacità con lo stesso nome inglese, l'attacco prende il nome italiano di quella capacità: quello scritto dal GM (`nameIt`) o `abilityNameIt`.
- Niente ripiego globale in `strikeNameIt`: forme di battaglia, stampa ed evocazioni non cambiano, e un attacco omonimo di una capacità *altrui* resta com'è.
- Nessun file vietato toccato (`foundryCreatureToGMMonster`, risolutore degli incantesimi, chiavi hash delle creature invariate).

**Nomi che cambiano a schermo** (attacco → nome della capacità):

| Attacco | Italiano | Creature |
|---|---|---|
| Battle-Grapple Innovation | Innovazione del Rampino da Battaglia | Zovi |
| Bolt Emitter | Emettitore di Dardi | Anvaca |
| Buzz-Saw Knuckles | Nocche a Sega Circolare | Glaz Nixbrix |
| Doomsday Scepter | Scettro del Giorno del Giudizio | The Ashen Man |
| Energy Expulsor Innovation | Innovazione Espulsore di Energia | Deg |
| False Weapon | Arma Falsa | 6 Noppera-Bo Impersonator |
| Felling Throw | Lancio Abbattente | Urnak Lostwind |
| Integrated Weapon | Arma Integrata | Juggernaut |
| Living Bow | Arco Vivente | Wild Hunt Archer |
| Lob Amoeba | Lanciare l'Ameba | Amelekana |
| Mirror Beam | Raggio Speculare | Mishka The Bear (5-6, 7-8) |
| Morphic Limb | Arto Morfico | (Deep) Manifestation of Nightmare |
| Morphic Weapon | Arma Morfica | Salathiss |
| Necromechanical Innovation | Innovazione Necromeccanica | Parsus |
| Ooze Tendril | Tentacolo di Melma | Mother Venom |
| Really Big Gun | Arma Davvero Grossa | Glaz Nixbrix |
| Shrapnel | Schegge | Smog Giant |
| Skeleton Crew | Ciurma Scheletrica | Bone Ship |
| Splatter | Schizzo | 4 Living Graffiti |
| Stone Spittle | Saliva di Pietra | Eylthia's Basilisk |
| Verdant Scythe | Falce Rigogliosa | Mantis Keeper |
| Walking Stick | Bastone da Passeggio | Creeping Crone |
| Wooden Stake Pick | Piccone con Paletto di Legno | Vool |

La lista viene da uno script approssimato in Python: tabelle lette dai JSON, senza la catena completa di `abilityNameIt`. Il test copre Zovi con i dati veri.

**Registro dei tiri: invariato, per scelta già presente.** L'Archivio passa allo stat block `logMonster = localizeArchiveAbilities(...)`, che traduce le capacità ma lascia i Colpi in inglese per **tutte** le creature («Nome della creatura e Colpi NON cambiano», commento di `localizeArchiveAbilities`). Vale anche per «Jaws». Non l'ho toccato: è un comportamento comune a tutti i Colpi, non di questo rilievo.

Test: `summonLocalization.test.ts`, «un Colpo che nessuna tabella conosce prende il nome italiano della capacità omonima della stessa creatura». Usa Zovi vero: due attacchi = nome della capacità. Verifica anche che `strikeNameIt` da solo resti inglese, che senza capacità omonima l'attacco resti com'è e che vinca il nome scritto dal GM.

## 3. Ratfolk → rattoidi
- `translations.ts`: «Conoscenza Ratfolk» → **«Conoscenza dei Rattoidi»**; «Capriola Ratfolk» → **«Capriola dei Rattoidi»**; «Riposizione Rapida (Ratfolk)» → **«Riposizione Rapida (Rattoidi)»**. `feats.it.json` non ha voci `names` per questi talenti: vince `translations.ts`.
- `feats.it.json`:
  - Greater than the Sum (`BS6UoGLyJ12xVD9P`): «con altri ratfolk» → «con altri **rattoidi**».
  - Ratfolk Lore (`mQYO501xyMgtIQ3W`): «per Conoscenza Ratfolk» → «per **Conoscenza dei Rattoidi**». Nella stessa frase anche «nelle comunità del popolo dei topi» → «nelle comunità **dei rattoidi**»: l'inglese dice «ratfolk communities», e «popolo dei topi» non è la forma del glossario.
- Altre occorrenze nei testi italiani: nessuna.
  - I «ratfolk» rimasti nei `creatures-*-texts` sono tutti nei campi `en`, che restano inglesi.
  - `creatures-summon.json` dice già «Rattoide/Rattoidi».
  - `ancestryDescriptionsIt.ts` scrive già «rattoidi».
- Regola vietata `ratfolk` in `glossario-vietati.json` (`\bratfolk\b`, senza distinzione di maiuscole). Sta nel glossario e non in `formeTestiIt`: sul testo grezzo scatterebbe sulle chiavi inglesi (`'Ratfolk Lore':`), sui commenti e sugli id. Il test verifica che scatti su «Capriola Ratfolk», «altri ratfolk» e «(Ratfolk)», e che il campo `en` dei testi delle creature resti escluso.

### Nomi DA DIRE
- Ratfolk Lore = «Conoscenza dei Rattoidi» (talento e argomento di Conoscenza).
- Ratfolk Roll = «Capriola dei Rattoidi».
- Quick Stow (Ratfolk) = «Riposizione Rapida (Rattoidi)».
- «comunità del popolo dei topi» → «comunità dei rattoidi» (descrizione di Ratfolk Lore).
- Gli attacchi delle 32 creature della tabella al punto 2 prendono il nome già approvato della capacità omonima: nessun nome nuovo.

## 4. Report uniformazioni-b: Ray of Frost
`docs/report/uniformazioni-b.md` diceva ancora, alle righe 68 e 122, Ray of Frost legacy = «Morso Gelido». Ora dice: Frostbite = «Morso Gelido», **Ray of Frost legacy = «Raggio di Gelo»** (decisione della revisione #525), con una sola coppia «coppia-legacy-remaster» (Faerie Fire). Il codice era già giusto: `spells.it.json` «Ray of Frost» = «Raggio di Gelo». Anche `GLOSSARIO-IT.md` era già allineato dalla #525.

## Ricette QA (italiano, 1440 e 375)
1. **Scuola della Mantide Rossa.** Seminare `O3S1-mago-bomba-incantesimo-L3.json` (o creare un Mago), aprire la scheda, aprire il modale del Mago → scelta della Scuola arcana. **Atteso:** nell'elenco c'è «Scuola di Magia della Mantide Rossa», e nessuna voce «Mantis».
2. **Zovi.** GM → Archivio creature, cercare «Zovi», aprire la scheda. **Atteso:** sotto «Attacchi» due righe «Innovazione del Rampino da Battaglia», tutte e due con +17 e 2d6+6 perforanti; cambia solo il tratto «Da lancio 6 m», che ha solo una delle due (correzione del fix QA n245: prima qui c'era «bonus e danni diversi», sbagliato); tra le capacità «Innovazione del Rampino da Battaglia». In inglese le tre voci restano «Battle-Grapple Innovation».
3. **Altri omonimi.** Stessa via con «Glaz Nixbrix». **Atteso:** attacchi «Nocche a Sega Circolare» e «Arma Davvero Grossa», uguali ai nomi delle capacità.
4. **Talenti dei rattoidi.**
   - Seminare `Q22a-ratfolk-desert-rat-L5.json`, aprire la scheda e lo slot «Talento di stirpe» di livello 5. **Atteso:** «Capriola dei Rattoidi» e «Riposizione Rapida (Rattoidi)».
   - Nello slot di livello 1: «Conoscenza dei Rattoidi». Nella sua descrizione: «comunità dei rattoidi» e «per Conoscenza dei Rattoidi».
   - Nessun «Ratfolk» nei nomi italiani.

## Comandi eseguiti
- `npx vitest --run src/utils/summonLocalization.test.ts src/utils/creatureShadeAstral.test.ts --poolOptions.forks.maxForks=2`: 2 file, 26 test verdi.
- `npx vitest --run src/i18n/glossarioVietati.test.ts src/i18n/formeTestiIt.test.ts --poolOptions.forks.maxForks=2`: 2 file, 42 test verdi.
- `npx eslint` sui 6 file `.ts` toccati: pulito.
- `npm run test:guardie -- --skip-audit`, da solo: verde in 217 s (72 file / 4328 test, 30 saltati; più gli isolati: 1 file / 2 test).

## Non verificato
- Nessuna prova nel browser: le ricette sopra sono per il QA.
- `tsc -b` completo, suite intera e `test:isolated` non lanciati sul PC (regola dei controlli pesanti). `monsterRowsItScan` (isolato) non guarda i nomi degli attacchi.
