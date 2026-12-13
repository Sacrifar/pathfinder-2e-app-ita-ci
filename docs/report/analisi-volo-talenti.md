# Analisi: velocità di volo da talenti, ascendenze e impulsi d'aria

Analisi di sola lettura, 2026-11-17, branch base `lavoro/k16-3b` (con la sonda `docs/audit/sonda-volo-talenti.txt`). Nessun file del codice modificato. Prove fatte con test usa e getta (cancellati, `git status` pulito). Fonti: JSON `src/data/pf2e/feats`, `feat-effects`, `heritages`, `ancestries`, descrizioni lette per intero per ogni voce citata sotto.

## 1. Sintesi (leggere questa)

1. **La sonda sovrastima i difetti.** Guerriero umano L20 con un solo talento non attiva i toggle del pannello situazionale, non ha l'ascendenza/classe/scelta giusta e non attiva gli effetti della libreria. Delle 44 voci «R» solo **3 sono difetti veri** (Crowned in Tempest's Fury, Liberating Dive, Furnace Form: nessuna regola o regola non collegata) più **2 anomalie di motore** (sotto). Le altre o funzionano già (P), o funzionano con la spunta del pannello situazionale (S), o sono artefatti di contesto (predicato che vuole classe, cursebound, armatura, scelta).
2. **I 4 impulsi d'aria su 7 che l'utente cita NON danno nessuna velocità di volo**: Four Winds, Flinging Updraft, Lightning Dash, Rising Hurricane usano o nominano un volo che già hai (movimento dentro l'azione, o «cade a meno che abbia una velocità di volo»). Giusto che la scheda non mostri nulla. Gli altri tre:
   - **Cyclonic Ascent**: funziona, ma solo attivando l'effetto in libreria («Effect: Cyclonic Ascent», suggerito dal talento): provato Cinetista L8 con il talento, effetto attivo → `speed.fly = 30`. Non c'è però nessun punto di attivazione nel pannello impulsi (`ImpulsePanel.tsx`): probabile origine della segnalazione.
   - **Liberating Dive**: nessun supporto (talento senza regole, nessun effetto Foundry, nessuna voce di supporto). Difetto vero.
   - **Crowned in Tempest's Fury**: la spunta mette solo +3 m a tutte le Velocità; il volo 6 m (o la variante Cyclonic Ascent) **non c'è**. Difetto vero. In più la casella nel pannello impulsi è uno `useState` locale, scollegato dalla spunta del pannello situazionale (che è quella che muove la Velocità).
3. **Anomalie di motore trovate** (non nella lista, tutte provate): (a) i predicati `kinetic-gate:<elemento>` degli elementi NON scelti restano «condizionali» → con Elemental Apotheosis la scheda mostra come «situazionale» le Velocità di tutti gli altri elementi (7 righe di rumore, vedi 4.2); (b) `hasConstantLevitation` confronta solo lo slug, con `featId` = `_id` Foundry il volo del Psichico L16 sparisce; (c) un bonus di stato a tutte le Velocità si somma due volte a un volo «uguale alla Velocità terrestre» (provato: Giunzione d'aura dell'Aria +10 + Celestial Form → volo 45, giusto 35).
4. **Ascendenze/eredità**: nessuna dà una velocità di volo né da regole né da testo (le ali delle ascendenze alate arrivano tutte dai talenti, già coperti). Eccezione di modello: Elytron Surki ha l'incantesimo innato *Fly* (non una velocità: incantesimi innati, fuori scopo).
5. **Piano**: 5 lotti piccoli, il primo è quello degli impulsi (sez. 6).

## 2. Come l'app tratta il volo oggi (verificato nel codice)

- `recalcMovementSenses.ts::recalculateSpeed` legge solo regole `BaseSpeed`/`FlatModifier` di ascendenza, eredità, background, talenti attivi (livello ≤ PG), oggetti, effetti attivi della libreria e talenti-classe (solo FlatModifier/AdjustModifier). Esito del predicato: `pass` → `speed.fly`; `fail` → niente; `conditional` (contesto non decidibile) → `conditionalSpeeds`.
- **Spunte del pannello situazionale**: un `RollOption` `toggleable` o un atomo `self:effect:*` diventa una spunta; con la spunta accesa il predicato passa e il volo entra in `speed.fly` (provato: Fledgling Flight, spunta `fledgling-flight` → fly 15). Spenta: nessun volo (per questo la sonda vede `fly=-`).
- **Effetti della libreria** (`effect-library.json`, suggeriti da `effectSuggestions.ts` se si possiede la fonte): attivati dal giocatore, applicano il `BaseSpeed` (Cyclonic Ascent, Monarch Wings/Fey Ascension, Propulsive Leap, Potion of Flying, Fly, Dragon/Angelic Wings, Stormwind Flight…).
- **Forme di battaglia** (polymorph con regola `BattleForm`): hanno la loro scheda (`battleFormState/Tab/View`, decisione utente 2026-11-16: mai sovrascrivere le statistiche del PG): il volo di una forma NON va in `speed.fly`.
- **Visualizzazione**: desktop `TopBar.tsx:73-80,190-193`: `speedText` mostra land + swim/climb/fly/burrow sempre attivi; le velocità `conditionalSpeeds` stanno SOLO nel `title` (tooltip) del riquadro Velocità, quindi invisibili senza passare il mouse. Mobile `MobileCharacterSheet.tsx:236-241,337`: `otherSpeeds` e, in piccolo a fianco, «Situazionale: …» ben visibile nella scheda «Profilo». Il volo attivo con spunta/effetto compare in entrambi come velocità normale.

## 3. Legenda e cause

Classi: **P** volo permanente (deve stare in `speed.fly`); **S** situazionale/attivato (spunta o effetto che lo applica davvero); **M** solo movimento dentro un'azione o nome del volo senza concederlo (nulla in scheda); **B** bonus a un volo che già hai; **C** riguarda un altro creatura (cavalcatura, compagno, eidolon, veicolo, alleato); **F** forma di battaglia (va nella scheda forme, non in `speed.fly`).
Fix: **OK** nessuno; **SUPP** `src/data/featSupplementRules.ts`; **LIB** voce in `src/data/effect-library.json`; **ENG** motore; **UI** componente.

## 4. Mappa

### 4.1 Impulsi d'aria e del Cinetista (priorità)

| Voce | Classe | Causa (verificata) | Fix proposto |
|---|---|---|---|
| Cyclonic Ascent (8) | S | Effetto `Effect: Cyclonic Ascent` già in libreria e suggerito: attivo → fly 30 (con land 25). Nessun punto di attivazione nel pannello impulsi. «gain a fly Speed equal to your land Speed or 30 feet… for 10 minutes» | OK per i dati; **UI** un bottone/spunta «Attiva effetto» nella riga dell'impulso (decisione da confermare col QA) |
| Crowned in Tempest's Fury (18) | S | Supplemento ha solo `FlatModifier all-speeds +10` con `self:effect:crowned-in-tempests-fury`; manca `BaseSpeed fly 20` e la variante `feat:cyclonic-ascent` (max(30, terra)) che l'effetto Foundry `Stance: Crowned…` ha. Provato: spunta accesa → land 35, fly assente. Casella del pannello impulsi = `useState` locale (`ImpulsePanel.tsx:81,928,1245`), non la spunta del pannello situazionale | SUPP: 2 `BaseSpeed fly` con lo stesso predicato; **UI**: la casella legge/scrive la spunta (`isToggleOn`/`setSituationToggle`) |
| Liberating Dive (14) | S | Nessuna regola, nessun effetto Foundry. «Until the end of your turn, you gain a fly Speed equal to your land Speed or 40 feet, whichever is greater» | SUPP: `BaseSpeed fly max(40,@actor.system.movement.speeds.land.value)` con `self:effect:liberating-dive` |
| Furnace Form (12) | S | Effetto Foundry con `BaseSpeed fly 40` (+Immunity/Resistance/Weakness/DamageDice) non in libreria né nel supplemento; la casella `furnaceForm` di `ImpulsePanel` è locale. Provato: fly assente | SUPP: `BaseSpeed fly 40` con `self:effect:furnace-form`; stessa **UI** di Crowned. Il resto (resistenze/danni) già nei promemoria |
| Four Winds (1) | M | «If it has a fly Speed, it can instead Fly up to half its fly Speed» (muove 4 creature; nessuna velocità concessa) | OK |
| Flinging Updraft (6) | M | «falls unless it has a fly Speed» | OK |
| Lightning Dash (4) | M | «If you're in the air, you fall unless you have a fly Speed» | OK |
| Rising Hurricane (6) | M | «takes falling damage normally unless it has a fly Speed» | OK |
| Ash Strider (6) | M | «If you have a fly Speed, you can Fly instead» | OK |
| Elemental Apotheosis (18) | P | Air Gate → fly 80, Metal Gate → land 40 + fly 20, gate doppia aria+metallo: provato corretto. **Rumore**: `kinetic-gate:<altri elementi>` = `conditional` → `conditionalSpeeds` e righe «da confermare» con le Velocità degli elementi non scelti (Air Gate: land 20/50/40, burrow 20, fly 20, swim 60, climb 30 mostrati come «Situazionale») | **ENG** `activeRules.ts`: gli atomi `kinetic-gate:(air\|earth\|fire\|metal\|water\|wood)` non impostati sono `fail` (come `junction:`) |
| Air Gate / giunzione d'aura Aria | B | +10 stato a terra e volo con aura accesa: funziona (`kineticistAuraJunctionSelf.test.ts`) | OK (ma vedi doppio conteggio, 5.3) |

### 4.2 Talenti «R» (con regola BaseSpeed) — tutti verificati con il contesto giusto

| Voce | Classe | Causa dell'esito nella sonda | Fix |
|---|---|---|---|
| Ascend (mitico), Celestial Form, Fiendish Form, Devil's Wings, Mighty Wings, Mortal Ascension, Sky Master Mask, Eternal Wings (Nephilim e Sylph), Full Flight, Hero's Wings, Gremlin Aviator, Into the Sky, True Dragon's Flight, Wyrmling Flight, Soaring Form, Soaring Poppet, Fully Flighted (25), Ghost Dedication | P | Funzionano (`speed.fly` valorizzato; testi «at all times»/«equal to your Speed»). Ghost Dedication: il testo dice «Replace your land Speed with an equal fly Speed» e «a few inches above the ground»: la scheda mostra land e fly uguali, accettabile. Ascend ha anche un effetto Foundry (volo 2×terra, 1/giorno) non in libreria | OK. Opzionale LIB Ascend (sez. 6, lotto 3) |
| Constant Levitation (Psichico 16) | P | Funziona solo con `featId` = slug (la sonda usava lo slug); con `_id` il volo sparisce | **ENG** `psychicSimpleFeats.ts::hasConstantLevitation`: accettare anche l'`_id` (`getFeatById`) |
| Lighter than Air (Oracolo 14) | S | Predicato `self:condition:cursebound ≥ 1`: con cursebound 1 → fly 25, con 3 → 35 (+10 stato), con 0 → niente. Nella sonda l'Oracolo non era cursebound | OK |
| Soaring Armor (Inventore 14) | P | Predicato = armatura d'innovazione indossata: con Armor Innovation + Power Suit → fly = terra (20). Nella sonda mancava la classe | OK |
| Bloodline Mutation (Stregone 20) | P-scelta | Con la scelta `fly` (5ª scelta: benefit) → fly 25; senza scelta resta «da confermare» | OK |
| Implement's Flight (Taumaturgo 16) | S | Spunta «implemento in mano» (`implement-held`) | OK |
| Dragon's Rage Wings (Barbaro 12) | S | Due spunte (ira + `dragons-rage-wings`), fly = terra | OK |
| Sentinel's Orbit, Vessel's Form, Soaring Dynamo, Swamp Gas Form, Wings of Bone and Sinew, Benefactor's Wings (azione che concede volo per la mossa) | S | Hanno la spunta nel pannello situazionale (provato per tutti) | OK |
| Fledgling Flight, Gremlin Flight, Take Wing, Evanescent Wings, Dragon's Flight, Soaring Flight, Winglet Flight, Take Flight | M→S con spunta | «You Fly. If you don't normally have a fly Speed, you gain a fly Speed of N feet for this movement» (1/round). Hanno una spunta `toggleable` nel pannello (provato: fledgling-flight acceso → fly 15). Sonda `fly=-` = spunta spenta | OK. Ritocco UX opzionale: il pannello non dice che vale «solo per quel movimento» (da vedere nel browser) |
| Beating Wings (25), Zip! Zoom! (25) | S | Alzano il volo di Gremlin Flight / Take Wing: la spunta è la stessa del talento base, applicano `max`. Provato: acceso → fly 25. Senza il talento base restano «condizionali»: artefatto | OK |
| Arcane Propulsion (Automa 9) | S | Predicato `enhancement:arcane-propulsion` non decidibile → in `conditionalSpeeds` («fly 25», tooltip desktop) e riga «da confermare» nel pannello | OK; la voce in libreria `Effect: Arcane Propulsion` darebbe un doppione (non aggiungere) |
| Fully Flighted rank 2 (35) | S | `fully-flighted:2` non decidibile → «da confermare» | OK |
| Animal Fleetness, Werecreature Dedication | F | Velocità di forma (`change-shape:*`, `werecreature:*`): compaiono nel pannello come spunte di forma | Fuori scopo (scheda forme) |

### 4.3 Talenti «T» (solo testo «fly Speed»)

| Voce | Classe | Causa | Fix |
|---|---|---|---|
| Wings of Air (Sylph 9), Divine Wings (Nephilim 9), Energize Wings (Sprite 5), Fey Ascension (9) | S | Esistono gli effetti Foundry con `BaseSpeed`; solo Fey Ascension («Monarch Wings») è in libreria. Gli altri 3 sono `LIB` già classificati nel report `docs/audit/copertura-effetti/REPORT.md` e non aggiunti | **LIB** Wings of Air, Divine Wings, Energize Wings (dopo la sonda `getSuggestedEffects` dà l'errore solo perché in test non esiste un'ascendenza «Sylph»: Sylph è un'eredità del Nefilim) |
| Fly on Shadowed Wings (Animista 10) | S | Il supplemento ha solo la resistenza (spunta); il volo = terra per 10 minuti manca | SUPP: aggiungere `BaseSpeed fly` con lo stesso predicato `self:effect:fly-on-shadowed-wings` (non LIB: duplicherebbe la spunta) |
| Juvenile Flight (Strix 5), Strong of Wing (Awakened Animal 5) | S | Alzano il volo di Fledgling Flight/Take Flight a 25: hanno `FlatModifier`/`ItemAlteration` ma il volo base c'è solo con la spunta. L'effetto Foundry «Juvenile Flight» (volo = terra) è LIB non aggiunto | Verificare nel browser; probabile LIB (lotto 3) |
| Kishin Rage (Hungerseed 17), Race the Skies (effetto), Blizzard Evasion (effetto), Great Tengu Form (Tengu 17), Legendary Monster (Yaoguai 17), Distant Wandering (Deviante 10), Propulsive Leap (10), Disperse Into Petals (10) | S | Effetto Foundry con `BaseSpeed` in `feat-effects`; solo Propulsive Leap è in libreria (Kishin Rage: TempHP+BaseSpeed+DamageDice; Great Tengu Form/Legendary Monster: CreatureSize/GrantItem/ChoiceSet → classificati dal report copertura come «LIB+nuovo meccanismo») | **LIB** i puri BaseSpeed (Race the Skies, Blizzard Evasion, Kishin Rage); gli altri restano nel report copertura |
| Rise Up! (Arch. 12), Klingegeist (10), Sanguine Evasion (Ladro 18), Ghost Flight/Unlimited Ghost Flight (8/14) | S | Volo per 1 minuto/forma/10 minuti, senza regole né effetti | SUPP con toggle (volo = Velocità o 20; 30; terra; +10 stato) — priorità bassa |
| Witch's Broom (Strega 12), Pet (Generale 1), Auspicious Mount, Acclimated Mount, Strafing Breath, Guided Hover, Wing Rider (10), Night Terror, Creature of Myth, Mobile Thralls, Buzzing Death Cicadas, Carried with the Swarm, Miraculous Flight, Airborne Form (Evocatore 12), Revolutionary Innovation | C | Volo di un compagno, cavalcatura, eidolon, scopa, veicolo, sciame | Fuori scopo (non è la Velocità del PG) |
| A Little Bird Told Me, Bone Swarm, Dragon Transformation (Barbaro 16), Flock as One, Critter Shape, Wings of the Moon, Furnace Form (vedi 4.1) | F | Forme polimorfe/di battaglia | Scheda forme (fuori scopo) |
| Favored Terrain (Cacciatore, Cielo), Pushing Wind, Uplifting Winds (Druido 12), Shory Aerialist (Umano 13), Winged Warrior Dedication, Constant Levitation (+10 psiche liberata), Soulforger Dedication (flaw «−3 m a tutte le Velocità» e scelta di volo dal L8), Ghost/Unlimited Ghost Flight (+10) | B | Bonus a un volo che già si ha: hanno già `FlatModifier`/RollOption per quelli con regole (Shory Aerialist, Winged Warrior, Uplifting Winds, Constant Levitation); Favored Terrain Cielo e Pushing Wind no | LIB Pushing Wind (report copertura); Soulforger: scelta senza regole, fuori scopo |
| Aerobatics Mastery, Bombing Run, Coursing Weave, Cratering Drop, Falcon Swoop, Ghostly Stride, Glory on High, Geomancer Dedication, Journey of the Sky Chariot, Prompt Pratfall, Sonic Strafe, Swift Paragon, Thunderous Landing, Wing Bounce | M | «If you have a fly Speed…» / «Requirements You currently have a fly Speed»: movimento dentro l'azione | OK |
| Wings of the Dragon (Discepolo del Drago 12, non in sonda) | — | Concede l'incantesimo di focus Dragon Wings: il volo viene dall'effetto in libreria dell'incantesimo | OK |

### 4.4 Ascendenze, eredità, privilegi di classe, equipaggiamento

- **Ascendenze/eredità** (grep su regole e testi): nessuna `BaseSpeed fly` né testo «fly Speed». Strix, Dragonet, Gremlin, Kobold, Sprite, Tengu, Poppet, Awakened Animal (eredità Flying Animal): il volo arriva solo dai talenti di ascendenza (tabella 4.2). Elytron Surki: incantesimo innato *Fly* (regola `ItemAlteration`, non una velocità).
- **Classi**: Air Gate/Kinetic Gate/Revolutionary Innovation hanno solo testi «se hai una velocità di volo…» o un volo della macchina d'innovazione; nessun fix.
- **Equipaggiamento** (fuori richiesta): Starfaring Cloak, Swooping Wings, Soaring Wings, Cloak of Waves & Clouds hanno `BaseSpeed fly`: funzionano come oggetti (regole attive in `getActiveRules`).

## 5. Difetti di motore, con prova

### 5.1 `kinetic-gate:<elemento>` non scelto → «condizionale» (rumore)
Provato: Cinetista Air Gate L18 con Elemental Apotheosis → `conditionalSpeeds = [land20 land50 land40 burrow20 fly20 swim60 climb30]` e 7 righe «da confermare» nel pannello. Causa: `activeRules.ts::atomOutcome` non conosce `kinetic-gate:*` (vengono da `RollOption` delle gate quando scelta; se non scelta cade nel `conditional` finale). Fix: atomi `kinetic-gate:(air|earth|fire|metal|water|wood)` come i prefissi chiusi (`junction:`), cioè `fail` se non in `rollOptions`/scelte. Non toccare `kinetic-gate:initial|first-element|second-element` (già in `choiceOptions`).

### 5.2 `hasConstantLevitation` solo slug
`psychicSimpleFeats.ts:404`: `feat.featId === 'constant-levitation'`. Provato: con `featId` = `_id` Foundry (come salva `handleSelectFeat`) il volo non c'è; con lo slug sì. Lo rewrite `migrateFeatIds()` lo maschera solo dopo l'apertura della scheda.

### 5.3 Bonus di stato a tutte le Velocità contato due volte sul volo derivato dalla terra
Provato: Cinetista Air Gate con giunzione d'aura Aria (aura accesa, +10 stato a tutte le Velocità) + Celestial Form: land 35, **fly 45**. Giusto 35 (volo = Velocità terrestre già maggiorata; i bonus dello stesso tipo non si sommano, come dice il testo di Juvenile Flight «this status bonus isn't cumulative with a status bonus to your land Speed»). Causa: `recalculateSpeed` valuta la formula con `land` già modificata e poi riapplica `stackModifiers(mods.fly)`. Si vede anche con Crowned + Cyclonic Ascent (+10 a tutte le Velocità). Fix: per un `BaseSpeed` il cui valore dipende dalla Velocità terrestre (`speeds.land`), i modificatori dello stesso tipo/bonus già inclusi in `land` non si ripetono (per tipo: tenere il più alto). Tocca il motore: `pf2e-reviewer` obbligatorio.

## 6. Piano di fix a lotti (2-3 punti, stessa area)

Ordine: prima gli impulsi d'aria.

**Lotto 1 — Impulsi: volo mancante** (`src/data/featSupplementRules.ts` + test in `src/utils/`; area dati)
1. Crowned in Tempest's Fury: aggiungere `BaseSpeed fly 20` (predicato `self:effect:crowned-in-tempests-fury`) e `BaseSpeed fly max(30,@actor.system.movement.speeds.land.value)` con `feat:cyclonic-ascent`. *Prova*: Cinetista Air L18 con il talento, spunta accesa → `speed.fly` 30 (20 + 10 stato), spenta → `undefined`; con anche Cyclonic Ascent a L18: `speed.fly` ≥ 35 (valore esatto dopo il lotto 4).
2. Liberating Dive: `BaseSpeed fly max(40, terra)` con `self:effect:liberating-dive`. *Prova*: Cinetista L14 con il talento e terra 25: spunta accesa → fly 40; con terra maggiore di 40 (bonus di stato +20 da altro) → fly = terra; spenta → niente; `collectSituationalEffects` elenca la spunta.
3. Furnace Form: `BaseSpeed fly 40` con `self:effect:furnace-form`. *Prova*: Cinetista L12 con Furnace Form, spunta accesa → fly 40; spenta → niente.

**Lotto 2 — Impulsi: UI** (`ImpulsePanel.tsx` e suo test)
1. Le caselle `tempestFury` e `furnaceForm` leggono/scrivono la spunta del pannello situazionale (`isToggleOn`/`setSituationToggle` + `recalculateCharacter`), non più `useState`. *Prova*: non c'è jsdom (lezione `test-tipi-lint.md`): estrarre in un'utility la lettura/scrittura della spunta e provarla lì (`setSituationToggle` → `speed.fly` 30; riletta da `isToggleOn`), più il modello «probe + `renderToStaticMarkup`» per il rendering della casella spuntata dopo il ricarico.
2. Cyclonic Ascent: bottone «Attiva effetto» nella riga dell'impulso che usa `activateEffect`/`createActiveEffect` della libreria (da confermare nel QA: se il giocatore trova già l'effetto nel pannello effetti, saltare). *Prova*: clic → `activeEffects` contiene l'effetto e `speed.fly` = max(30, terra); secondo clic lo toglie.

**Lotto 3 — Libreria effetti di volo** (`src/data/effect-library.json`, `effectLibrary.ts` solo per nomi italiani; test come `activeEffects.test.ts`)
1. Wings of Air, Divine Wings, Energize Wings. *Prova*: PG con il talento → `getSuggestedEffects` lo propone; attivato → fly = terra (30 per Energize); `activeEffects.test` «every entry changes the sheet» verde e nome italiano presente.
2. Race the Skies, Blizzard Evasion, Kishin Rage (solo BaseSpeed; DamageDice ignorato come per altre voci). *Prova*: attivato → fly max(20, terra) / 40 / terra.
3. Ascend (volo 2×terra, 1/giorno), Juvenile Flight (da verificare nel browser). *Prova*: attivo → fly 2×terra / terra +10 con Fledgling Flight.

**Lotto 4 — Motore** (`recalcMovementSenses.ts`, `activeRules.ts`, `psychicSimpleFeats.ts`; `pf2e-reviewer` obbligatorio)
1. `kinetic-gate:<elemento>` non scelto = `fail` (5.1). *Prova*: Air Gate + Elemental Apotheosis → `conditionalSpeeds` `undefined`, `fly` 80; Metal Gate → land 40 e fly 20; Earth Gate → nessun volo e burrow 20; gate doppia aria+metallo → fly 80.
2. `hasConstantLevitation` anche con `_id` (5.2). *Prova*: Psichico L16 con `featId` `_id` → fly = max(terra,20); L15 → niente.
3. Doppio conteggio del bonus di stato sul volo derivato dalla terra (5.3). *Prova*: terra 25 + giunzione d'aura Aria (+10 stato) + Celestial Form → fly 35 (non 45); con un bonus di circostanza di tipo diverso solo sul volo → si somma.

**Lotto 5 — Volo attivato senza regole, priorità bassa** (`featSupplementRules.ts`)
1. Fly on Shadowed Wings: aggiungere `BaseSpeed fly` terra con la spunta esistente. *Prova*: spunta accesa → fly = terra e resistenza precisione = livello.
2. Rise Up!/Klingegeist/Sanguine Evasion/Ghost Flight: spunte con volo (volo = max(Velocità, 20) per gli alleati/PG; 30; terra; +10 stato). *Prova*: spunta accesa → fly come da testo.

## 7. Da ricontrollare nel browser

- Desktop 1440: Cinetista aria L8 con Cyclonic Ascent: l'effetto è trovabile e attivabile dalla scheda? Dopo l'attivazione `TopBar` mostra «Volo 9 m» (IT).
- Desktop: con una velocità situazionale (es. Arcane Propulsion senza spunta) il riquadro Velocità non mostra nulla: solo il tooltip (`title`). Valutare se serve un testo visibile come su mobile.
- Mobile 375: scheda Profilo con una Velocità situazionale (riga «Situazionale: …») e con volo attivo.
- Pannello situazionale con Strix + Fledgling Flight: la spunta è riconoscibile (nome) e dice «solo per quel movimento»?
- Cinetista Air Gate con Elemental Apotheosis: oggi 7 righe di rumore; dopo il lotto 4 nessuna.

## Comandi eseguiti
- `git merge lavoro/k16-3b`, `npm install`.
- Due test Vitest usa e getta (sonda estesa a 109 voci con contesto A = Guerriero umano e B = ascendenza/classe dai tratti; 25 scenari mirati: Cyclonic Ascent, Crowned, Elemental Apotheosis, Lighter than Air, Soaring Armor, Beating Wings, Bloodline Mutation, doppio conteggio): `npx vitest run src/utils/zzFlyProbe.test.ts` verde, file cancellato.
- Script Node di sola lettura sui JSON (scratchpad), non nel repo.

## Cosa NON è verificato
- Nessuna prova nel browser (solo codice e test).
- Le voci C (compagni/cavalcature), F (forme di battaglia) e Soulforger/Revolutionary Innovation non sono state implementate né analizzate a fondo: fuori richiesta.
- La classificazione T è fatta sul testo di descrizione (frasi con «fly Speed»); una voce senza quelle parole non è stata cercata (cercate anche «wings/flight/levitate/hover» tra le voci non in sonda: Wings of the Dragon, Great Tengu Form, Legendary Monster aggiunte, le altre sono planate/movimento).
- Lighter than Air provato a cursebound 0/1/3, non a 4.

## Lezioni e strumenti
- Candidato strumento: test di copertura «ogni `BaseSpeed fly` in feats/feat-effects è raggiungibile» (spunta nel pannello, effetto in libreria o esclusione motivata), simile al candidato già segnalato per gli impulsi: avrebbe trovato Crowned/Liberating Dive/Furnace Form in un colpo.
- Candidato strumento: audit degli atomi di predicato che restano `conditional` perché nessun resolver li conosce (`kinetic-gate:*`): ne esce una lista di prefissi da chiudere.
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — una sonda a «un talento, Guerriero umano» sottostima i talenti con spunta/scelta/classe: va ripetuta con il contesto giusto e con le spunte del pannello (`collectSituationalEffects`) prima di classificare un difetto.
