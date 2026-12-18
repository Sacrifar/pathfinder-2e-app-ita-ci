# Lotto E3: AdjustModifier (2026-11-22)

**Esito**: il rilevatore K16 passa da 164 a **45** AdjustModifier non coperte (34 ignorate con motivo, 85 lette). Le altre sono le forme elencate in fondo, con il motivo.

Una AdjustModifier ritocca un modificatore già esistente (lo trova per `slug` e selettore): lo alza, lo abbassa, lo somma, lo moltiplica, lo sostituisce o lo sopprime. La scheda la legge in tre punti, secondo quanto il predicato permette di decidere (`src/utils/adjustModifierRules.ts`).

## Come funziona

| Caso | Dove | Cosa fa | Esempio provato |
|---|---|---|---|
| Predicato deciso dalla scheda, bersaglio = buff sempre attivo | `applyAdjustModifierBuffs` (nel ricalcolo, dopo gli effetti) | cambia il numero del buff con lo stesso `slug` e un selettore in comune (`saving-throw` copre Tempra/Riflessi/Volontà, `skill-check` ogni abilità); `suppress` toglie il buff. Il cumulo per tipo resta quello centrale (`combineSelectedBuffs`: il più alto per tipo, penalità comprese) | Ravening's Desperation (PF < 25%: +1 → +2 a Sopravvivenza e Furtività) |
| Predicato deciso dalla scheda, bersaglio = tick opzionale sul tiro | `applyAdjustmentsToTicks` (in `listOptionalRollModifiers`) | cambia in luogo il numero del tick: il tick resta uno solo | Pactmaster's Grace (+2 → +3 ai TS con Società leggendaria), Lifeblood's Call (danno dei Colpi: +2 → +4 / +6 / +8 con Condannato 2 / 3 / 4, anche Condannato 1 + Ferito 1) |
| Predicato che aspetta il tiro o il bersaglio | `addAdjustAlternativeTicks` | tick opzionale **alternativo** con il valore pieno, dello stesso tipo e nello stesso `exclusiveGroup` del tick di base (armarne uno spegne l'altro), con le condizioni «solo se» dei due predicati; mai sempre attivo. Il cumulo per tipo resta quello centrale | Resilient Mind (+1 circostanza vs mente, tick alternativo +2 vs non morti) |

Revisione #152: `attribute:<str|dex|…>:mod` ora è letto dalla scheda (Intimidating Prowess: con For +3 nessun aumento, con For +5 e Intimidazione maestra un solo tick a +2); `self:condition:<slug>:N` vale solo con il valore esatto (cursebound dal valore in vigore); le FlatModifier senza slug hanno quello dell'oggetto anche nei tick; in `recalcMovementSenses` ogni modificatore è ritoccato una volta sola.
| `penalty:slug:<condizione>` | `computeConditionPenaltyRelief` → `Character.conditionPenaltyRelief` → `getEffectiveConditions` → `calculateConditionPenalties` | la penalità della condizione si calcola come se il valore fosse più basso (fino a nessuna penalità); il **valore della condizione non cambia** (i PF persi di Drained restano a parte) | Sanguine Tenacity (Drained ed Enfeebled), Svetocher, No Stranger to Death (Drained e Sickened) |
| Velocità | `recalcMovementSenses` (esteso da «upgrade dei privilegi di classe» a tutti i modi e a talenti/oggetti) | cambia il modificatore di velocità con lo stesso `slug` | Animal Swiftness, Furious Footfalls (già coperto) |

Ordine di applicazione come in Foundry: per priorità del modo (multiply 10, add 20, upgrade 40, override 50), non per ordine dei talenti.

Novità di supporto:
- `activeRules.ts`: l'atomo `self:condition:<slug>:<N>` (condizione di valore almeno N) e l'operando numerico `self:condition:<slug>` (`gte … 2`) ora li decide la scheda dal valore reale della condizione (prima restavano «dipende dal tiro»).
- `Buff.slug`: i buff di talenti e oggetti ricordano lo `slug` della FlatModifier che li ha prodotti.

Il rilevatore (`src/audit/adjustModifierCoverage.ts`) dichiara coperta una regola quando la scheda ha davvero un modificatore con quello slug e un selettore in comune (indice su talenti, oggetti, ascendenze, background e libreria effetti), o quando è nell'elenco dei talenti scritti a mano con un test proprio (`HAND_CODED_ADJUST`). **Non verifica regola per regola il comportamento**: lo provano i test per forma.

## Ignorate con motivo (decide il GM o la scheda non genera il modificatore)

- `suppress:survival:no-compass` (20 oggetti: bussole e Wayfinder): la penalità di orientarsi senza bussola la applica il GM; la scheda non la genera.
- `suppress:athletics:no-crowbar` (Crowbar ×2, Forced Entry): idem per forzare senza piede di porco.
- `suppress:strike-attack-roll:kickback` (Tripod ×3, Duo's Aim) e `no-target:kickback` (Large Bore Modifications): la scheda non applica la penalità del Kickback.
- `suppress:strike-attack-roll:improvised` (Weapon Improviser Dedication): la scheda non applica il −2 delle armi improvvisate.
- `no-slug:upgrade:inline-dc` (5: Snare Expert, Snarecrafter Dedication, Powerful Snares, Lethargy Poisoner, Intensify Investiture): CD in linea di trappole, veleni e oggetti infusi, lette dal giocatore nel testo.

## Scritte a mano con test proprio (non rifatte)

Elegant Buckler, Sure-Footed, Mighty Bulwark, Guard's Fury, Elemental Evolution, Animal Skin, Scales of the Dragon, Scales of Steel, Scaly Hide, Triple Shot, Fearsome Brute, Gruesome Strike, Oath of the Slayer, Distant Archer, Far Throw, Triangulate, Crossbow Crack Shot, Calculated Splash, Versatile Vial, Sniper's Aim, Assured Knowledge, Rearing Display, Keen Follower, Undead Slayer. Il lotto ha controllato che esista un test che cita ciascuna (elenco con file in `HAND_CODED_ADJUST`); **non** ha riletto il comportamento di ognuna.

## Non modellate (restano non coperte: 45), con il motivo

- **Armor Break** (`bulwark`, selettore CA): il bersaglio è il bonus Riflessi di Mighty Bulwark, non la CA; resta alla lettura a mano del Guardiano (nessun test lo cita, per questo non sta tra i talenti «scritti a mano»).
- **Penalità di armatura** (Armored Stealth ×2, Unburdened Iron ×2, Hellknight Mobility, Dragon Turtle Armor ×2): la scheda calcola le penalità di armatura in `armorPenalties.ts` (un solo numero per prova e per velocità), senza un punto dove un talento le ritocchi per Furtività o per tipo di velocità. Lotto a sé: estendere `ArmorPenaltyResult`.
- **AdjustModifier proprie di un effetto della libreria** (Serene Mutagen ×2, Area Armor, Commander's Banner, Banner of the Restful ×2, Regalia, Sure Strike, True Target, Desperate Swing, Aquatic Combat): le istanze degli effetti tengono solo le chiavi di `EFFECT_RULE_KEYS`; farle passare tocca il lavoro di E2 sugli effetti. Banner of the Restful alza una CD di Percezione che la scheda non mostra (già ignorata sul lato aure).
- **Rune di resistenza** (Ghoul Hide, Slithermaw's Bane ×2): il bersaglio è il bonus della runa `resilient` dell'armatura, che non è una FlatModifier (nessun modificatore da ritoccare).
- **Robe of the Archmagi ×2 (CA e TS), Bands of Force ×3, Power Suit, Subterfuge Suit, Aeon Stone (Smoothing), Curse-Marked, Flesh Wound**: sopprimono o abbassano parti di un oggetto-armatura o dei bonus di competenza che la scheda calcola in altri punti; nessun lettore generico.
- **Blood Magic del Furiasangue ×3, Expert Backstabber, Heal Mount, Just One More Thing, Deepening Devotion, Assurance**: il bersaglio è un modificatore di azione, di incantesimo o di danno extra non letto (Rage del Furiasangue è codice dedicato; il Backstabber di Expert Backstabber è già segnalato in `weaponTraitTicks`).
- **Combattimento acquatico** (Underwater Marauder, Swimming Animal): la penalità viene dall'effetto Aquatic Combat con un tick per arma senza `slug` in comune.
- **Scout's Speed** (`travel-speed`): la scheda non ha una velocità di viaggio.

## Limiti da conoscere

- Un tick di base spento non fa comparire quello con la differenza (si controlla che il predicato del base non fallisca adesso); con i soli interruttori il tick compare quando l'interruttore è acceso.
- `penaltyRelief` vale per la penalità di ogni prova che la condizione tocca (Svetocher lo limita alla Tempra, ma Drained tocca solo cose basate su Costituzione).

## File

- Nuovi: `src/utils/adjustModifierRules.ts`, `src/utils/adjustModifierRules.test.ts`, `src/audit/adjustModifierCoverage.ts`, questo report.
- Toccati: `src/types/character.ts` (`Buff.slug`, `Character.conditionPenaltyRelief`), `src/utils/activeRules.ts` (atomi di condizione con valore), `src/utils/characterRecalculator.ts` (2 righe), `src/utils/conditionModifiers.ts` (`penaltyRelief`), `src/utils/recalcModifiers.ts` (`slug` sui buff), `src/utils/recalcMovementSenses.ts` (velocità, tutti i modi), `src/utils/situationalEffects.ts` (2 righe + import, il minimo), `src/audit/ruleCoverage.ts`, `src/audit/ruleCoverage.json`, `docs/report/copertura-regole.md`.

## Comandi eseguiti

- `npm run generate:pf2e-data` (worktree nuovo): ok.
- `npx vitest --run --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts` (due volte, inizio e fine): inizio 164 non coperte; fine **45** non coperte, 34 ignorate con motivo; 19 test verdi.
- `npx vitest --run src/utils/adjustModifierRules.test.ts` (due fork): **25 test verdi** (modi e priorità, Pactmaster's Grace, Lifeblood's Call con `featId` slug e `_id`, sotto il livello, doppio ricalcolo; Resilient Mind; Intimidating Prowess; Ravening's Desperation; Sanguine Tenacity).
- Regressioni mirate (due fork): `effectAdjustModifiers`, `parryEffect`, `keenFollower`, `activeRules`, `featOptionPicks`, `conditionModifiers`, `recalcMovementSenses`, `situationalEffects`, `classFeatureStrikes`, `situationalToggleCoverage.audit`, `weaponFormulaRules`, `sf2Qa2R2`, `impulseEffectsL2`, `auraSelfEffects`, `fighterWarriorOfLegend`, `finalizzatoriLancio`, `recalcDefenses`, `sf2ColpiLacune`, `situationalNoChange`, `situationalToggles*`, `guardianFixes`, `armorFormEffects`, `monkStanceEffects`: **25 file, 553 test verdi**.
- `npx tsc -b`: nessun errore nuovo (restano i 2 errori preesistenti su `qrcode-generator` mancante in `src/utils/shareQr.ts`, estranei).
- `npx eslint` sui file toccati: pulito.

## Cosa NON è verificato

- Suite completa, `test:isolated`, `audit:effects` completo, build: **non eseguiti** in locale (regola «controlli pesanti in CI»).
- Il comportamento dei talenti «scritti a mano» (elenco sopra) non è stato riletto.
- Non provati con un test: `suppress` sui buff, `multiply`/`subtract`/`downgrade` su un buff reale (coperti solo come funzione `applyAdjustMode`), la velocità di Animal Swiftness (nessun test: dipende da un interruttore `animal-swiftness:land` e dall'eredità bestiale).
- Svetocher e No Stranger to Death non hanno un test con il talento reale (talento di eredità versatile / archetipo che la scheda può considerare inattivo): sono coperti dalla stessa funzione provata con Sanguine Tenacity.

## Da ricontrollare nel browser

1. Personaggio con **Sanguine Tenacity** (talento generale 11) e condizione **Drained 2**: la Tempra mostra −1 (non −2) e la riga della condizione resta «Drained 2»; con **Enfeebled 2**: −1 a For e danno; **Sickened 2** resta −2.
2. Personaggio **Orco** con **Lifeblood's Call** (13): sul danno di un Colpo in mischia il tick opzionale vale +2; con **Condannato 2** vale +4, con 3 vale +6.
3. Personaggio con **Pactmaster's Grace** investito: tick «+2 oggetto ai TS (in città)»; con **Società leggendaria** il tick è +3.
4. Campione con **Resilient Mind**: nei TS due tick opzionali (+1 contro la mente; +1 in più contro i non morti), nessuno sempre acceso.
5. Con PF sotto il 25% e **Ravening's Desperation**: +2 a Sopravvivenza e Furtività, non +1.

## Decisioni richieste

- Le AdjustModifier proprie degli effetti della libreria (Serene Mutagen, Area Armor…) e le penalità di armatura sono due lotti a parte: da accodare dopo E2?

Lezione nuova: nessuna.
