# Fix QA n264: «Taumaturgo e Skysunder»

## Esito

Fatto, 2 punti su 2. PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/748: correzione in `df4f6f4d8`, rilievi delle revisioni in `9b1a3282d`, rilievo M1 (Duchy Defender) in `5a6d2a40b`. Branch `claude/fix-qa-n264-taumaturgo`, base `lavoro/migliorie-6` (`83dc09f3f`). Nel report QA i punti sono FL-3 (media) e FL-1 (bassa).

## File e comportamento

**Punto 1 (FL-3): la riga «+2 Intensificare la Vulnerabilità» con Intensificare spenta.** La causa non era la riga della lanterna ma il modo di raccogliere le spunte di un tiro: una regola che chiede due interruttori sta nel pannello sotto tutti e due, e bastava che uno fosse acceso perché finisse tra i «Modificatori opzionali per un tiro».

- `src/utils/situationalEffects.ts`: le regole con due o più interruttori, se con quelli accesi il predicato è falso, sono segnate `awaitsToggle` e non diventano spunte di un tiro. Il criterio è il predicato valutato, non «tutti accesi», così le regole con `or` restano come prima.
- `src/components/desktop/SituationalEffectsPanel.tsx`: la riga accesa non elenca più il bonus che aspetta l'altro interruttore. La riga spenta lo elenca ancora.
- Vale anche per la riga «+1 (Beneficio Iniziato (Lanterna))» ad aura spenta e per il «+1 contro gli effetti mentali» delle regalia fuori dall'aura. Nel pannello cambia anche l'elenco sotto le righe di Intensificare di amuleto, arma e incensiere e sotto l'adepto del tomo.

**Punto 2 (FL-1): il dado dell'attivazione mancava dal danno tirato senza tiro per colpire.** L'interruttore si spegne quando si apre la finestra dei dadi, ma il dado lo armava solo il tiro per colpire.

- `src/components/common/GlobalDiceDisplay.tsx`: anche il tiro del danno (e del critico) arma le spunte `armOnAttack` che riguardano il danno, una volta per finestra. I titoli dei pulsanti Danno, Critico e Triplo le mostrano già prima.
- `src/utils/optionalRollStore.ts`: l'anteprima della formula accetta le spunte che il tiro armerebbe.

**Altro**: `docs/MAPPA-APP.md` (una voce in §1.3 c, una trappola in §2.7) e una riga in `docs/lezioni/test-tipi-lint.md`.

**Secondo giro** (rilievi delle revisioni): anche `OptionalModifierTicks.tsx` (una spunta cambiata a mano conta come decisa).

**Test**: `thaumaturgeIntensify.test.ts` (due casi nuovi) e cinque file nuovi: `SituationalEffectsPanel.twoSwitches.dom.test.tsx`, `WeaponsPanel.singleUseDamage.dom.test.tsx`, `GlobalDiceDisplay.dadoAttivazione.dom.test.tsx`, `situationalEffects.awaitsToggle.test.ts`, `optionalRollStore.wouldArm.test.ts`.

## Rilievi delle revisioni della PR #748

| n. | Rilievo | Esito |
|---|---|---|
| 1 | `awaitsToggle` valuta il predicato grezzo | Corretto (`resolvePredicateChoices`). **Latente, non riproducibile con i dati veri**: accanto a un interruttore gli unici riferimenti a scelte sono in atomi `item:` o `{actor\|…}`, che fuori da un Colpo restano «da confermare» risolti o no; e un grezzo falso scarta la regola già prima. Test con una regola finta |
| 2 | Spunta accesa e spenta a mano, il Danno la riarma | Reale, corretto: il cambio a mano la segna come decisa |
| 3 | Sul danno da fallimento il dado dell'attivazione passa al Danno dopo | Reale, corretto: il dado non entra nel danno da fallimento e viene scartato (vedi «Decisioni») |
| 4 | La gemella in attesa prende il posto della regola attiva | Corretto: vince quella che vale. Latente (nessuna coppia così nei dati): test con due regole finte |
| 5 | RollOption dipendente col prerequisito spento | Reale, corretto. Dal pannello le due spunte si spengono insieme; succede se il prerequisito cade per un'altra strada. Test su Stalwart Song |
| 6 | L'anteprima tipizzata ignora le spunte che il tiro armerebbe | Corretto. Latente (nessun bonus fisso `armOnAttack` di un altro tipo oggi): test sull'anteprima |
| M1 | Duchy Defender: i 2d8 mancano dal danno da fallimento | Reale, corretto (vedi «Decisioni»): `strikeTraitToggles.ts`, `weaponOwnRules.ts`, `GlobalDiceDisplay.tsx`, `useDiceRoller.tsx`, `rollFrom3DResults.ts`, `types/dice.ts`. Test visti rossi: 3 casi in `GlobalDiceDisplay.dadoAttivazione.dom.test.tsx` (il quarto, spunta tolta a mano, è una guardia), 1 in `rollFrom3DResults.test.ts`, la riga di Duchy Defender in `WeaponsPanel.singleUseDamage.dom.test.tsx`; lì anche la catena vera con Investigatore e Stratagemma Certo |

## Fallimento critico (richiesta del coordinatore dopo M1)

La regola si divide in due.

- **Finalizzatore Sicuro e Preciso: solo sul fallimento. Corretto.** «Effects added on a failure don't apply on a critical failure» (Player Core 2, tratto finisher; uguale nella `description` di `class-features/confident-finisher.json`); le Note di Foundry hanno `outcome: ["failure"]`. Con la CA scritta e un fallimento critico, la loro spunta è spesa come per un Colpo risolto e «Danno» tira l'arma (campo `onFailureOnly`).
- **Stratagemma Certo: vale anche sul fallimento critico. Codice non cambiato.** La `description` e il .txt dicono «and miss, you deal half…», non «failure»; la Nota di Foundry in `certain-stratagem.json` ha `outcome: ["failure", "criticalFailure"]`; il coordinatore aveva già applicato la stessa lettura alla nota sotto l'esito (`docs/report/sf2-note-esito.md`, tabella della fase 2). Il manuale usa «miss» per ogni non colpito (Double Slice: «meaning you still miss entirely if both attack rolls were critical failures»), anche se altrove lo separa dal fallimento critico (bombe).
- **Duchy Defender** non può fare un finalizzatore (moschetto): la sua unica catena è Stratagemma Certo, quindi anche sul fallimento critico infligge quel danno, e con esso i 2d8. Non cambiato.

Test: in `GlobalDiceDisplay.finalizzatori.dom.test.tsx` rossi prima della correzione i casi di Sicuro e Preciso (il fallimento semplice e Stratagemma Certo sul critico sono guardie, verdi anche prima); in `strikeOutcomeNotes.test.ts` rosso il campo sulla spunta vera.

## Comandi eseguiti (con risultato)

- `npx vitest run src/utils/thaumaturgeIntensify.test.ts src/components/desktop/SituationalEffectsPanel.twoSwitches.dom.test.tsx --poolOptions.forks.maxForks=2`: 13/13 verdi.
- `npx vitest run src/components/desktop/WeaponsPanel.singleUseDamage.dom.test.tsx`: 37 casi (sei armi, sei ciascuna, più Duchy Defender con Stratagemma Certo), verdi.
- `node scripts/check-delegato.mjs --no-tsc --base origin/lavoro/migliorie-6` (primo giro, prima del commit): verde. Il brief non lo ammette in locale: lanciato per errore, non ripetuto.
- Test correlati (i file che nominano le funzioni o i componenti toccati): vedi «Test correlati».
- `npx tsc -b`: uscita 0.
- `npm run lint`: 0 errori, 60 avvisi preesistenti.
- Confronto delle spunte proposte su tutte le 355 fixture di `scripts/qa/fixtures` (un interruttore del pannello alla volta, elenco del tiro e dei Colpi), prima e dopo la correzione del punto 1: nessuna differenza.
- `test:guardie`: non lanciato, il brief lo vieta in locale (lo fa la CI).

## Checklist

1. **Test rosso prima del fix**: sì, vedi sotto. Passano anche senza il fix i tre casi contro il raddoppio di ogni arma («tiro per colpire e poi danno», «spunta messa a mano», «spunta tolta a mano dopo il tiro») il controllo aggiunto al rilievo 5 (prerequisito preso dalla posizione sulla scheda: Twisting Petal Stance e Scattering in Spring) e la spunta di Duchy Defender tolta a mano sul fallimento: sono guardie contro una spunta che sparisce o che torna.
2. **Stringhe in entrambe le lingue**: n.a., nessun testo nuovo.
3. **Nomi inglesi nell'interfaccia italiana**: n.a., nessun testo nuovo (l'«Equipped» di FL-2 è fuori dal lotto).
4. **Slug e `_id`**: n.a., nessun rilevatore nuovo.
5. **Livello**: n.a., nessuna soglia di livello toccata.
6. **Righe inerti nel pannello**: sì, la correzione toglie dall'elenco delle righe accese i bonus che non si applicano.
7. **Dati calcolati non salvati**: sì, `awaitsToggle` è calcolato a ogni raccolta e non finisce nel personaggio.
8. **Desktop e mobile**: sì per codice (pannello e finestra dei dadi sono gli stessi componenti), da ricontrollare nel browser.
9. **Doppia applicazione**: sì, il dado entra una volta sola (test per ogni arma); Backswing con Follow-Up Assault non è toccato perché riguarda il solo tiro per colpire.
10. **Il report dice quello che fa il codice**: sì, l'elenco delle armi viene da una scansione di tutte le attivazioni di `STRIKE_TRAIT_TOGGLES` sulle armi.
11. **Regola dal manuale**: sì, vedi «Decisioni» e la tabella delle armi.
12. **Advisor**: consultato prima di scrivere il codice e alla fine.
13. **Estensione ad altri oggetti**: sì, una riga per arma qui sotto.
14. **Test di tutta l'area**: sì, vedi «Test correlati».
15. **Tutte le strade dello stesso dato**: sì. Spunte: finestra di abilità, TS, Percezione e Colpi (`listAllOptionalRollModifiers`), pannello situazionale. Dado: titoli di Danno, Critico e Triplo, formula tirata.
16. **Collisioni e doppioni**: sì, `armedByDamage` e `wouldArm` scartano le spunte già armate; nessuna chiave nuova.

### Armi la cui attivazione mette dadi nel danno (punto 13)

Tutte coperte da `WeaponsPanel.singleUseDamage.dom.test.tsx`; i gradi di Carver-cutter hanno la stessa regola con più dadi e il test copre il grado base.

| Arma | Interruttore | Dado | Frase della `description` |
|---|---|---|---|
| Skysunder (Spaccacielo) | `divine-retribution` | 1d4 | Divine Retribution (GM Core, dono minore): «Make a Strike against that foe, dealing an additional damage die on a hit» |
| Piston Gauntlets | `piston-gauntlet` | 2d4 | «Make a melee Strike… If this Strike hits, you deal an extra two dice of weapon damage» |
| Iris of the Sky | `solar-flame` | 1d6 fuoco | «Make a Strike… the target takes an additional 1d6 fire damage and 1d6 persistent fire damage» |
| Hydra Head Club | `reactive-snap` | 1d6 | «Your Strike attempt deals an additional 1d6 damage» |
| Carver-cutter (base, Greater, Major, True) | `chop-down` | 2d6, 3d6, 3d6, 4d6 | «Make a Strike with the axe… This Strike deals an additional … precision damage» |
| Duchy Defender | `alkenstar-criminal` | 2d8 | «The next time the duchy defender damages this target, it deals an additional 2d8 precision damage» |

Senza dadi armati, quindi non toccate: Jistkan War Crossbow, Blood-Drinker Blade (due gradi), Retribution Axe, Chimera Flail.

## Test visti rossi prima del fix

- `src/utils/thaumaturgeIntensify.test.ts` › «lanterna: nei modificatori per un tiro il +2 c'è solo con Intensificare accesa, il +1 solo ad aura accesa»
- `src/utils/thaumaturgeIntensify.test.ts` › «regalia: il +1 contro gli effetti mentali per un tiro c'è solo nell'aura»
- `src/components/desktop/SituationalEffectsPanel.twoSwitches.dom.test.tsx` › il caso con Intensificare spenta
- `src/components/desktop/WeaponsPanel.singleUseDamage.dom.test.tsx` › «danno senza tiro per colpire…», rosso per tutte e sei le armi. Spaccacielo e Piston Gauntlets prima di scrivere la correzione; Iris, Hydra, Carver-cutter e Duchy Defender, aggiunti dopo, spegnendo un momento la correzione (6 rossi su 6)
- `…singleUseDamage…` › «spunta messa e tolta a mano, senza tiro per colpire…», rosso per tutte e sei le armi (rilievo 2)
- `src/components/common/GlobalDiceDisplay.dadoAttivazione.dom.test.tsx`, tre casi (rilievo 3)
- `src/utils/situationalEffects.awaitsToggle.test.ts`, tre casi su quattro (rilievi 1, 4, 5; il quarto è la guardia del Monaco)
- `src/utils/optionalRollStore.wouldArm.test.ts` (rilievo 6)

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese.

**A. Lanterna** (fixture `TOM1-taumaturgo-tomo-L5` portata al 9°, implementi lanterna + incensiere, lanterna impugnata):

1. Accendi «Impugni un implemento», lascia spente aura e Intensificare: in «Modificatori opzionali per un tiro» non ci sono né il +1 né il +2 della lanterna.
2. Accendi «Nell'aura della tua lanterna»: c'è il +1, il +2 no. Armando il +1, Arcano passa da +11 a +12.
3. Accendi «Vulnerabilità intensificata, lanterna»: compare il +2, Arcano +13.
4. Con la sola «Vulnerabilità intensificata, lanterna» accesa (aura spenta): nessuna riga della lanterna.
5. Nel pannello, la riga accesa dell'implemento non elenca il +2 finché Intensificare è spenta; la riga spenta di Intensificare lo elenca.

**B. Spaccacielo** (fixture `O3S3-guerriero-rune-armatura-scudo-L8` con Spaccacielo impugnato):

1. Accendi «Retribuzione Divina» e apri il Colpo: il titolo di «Danno» e di «Critico» contiene `+1d4`.
2. Premi subito «Danno», senza attacco: la formula ha il `+1d4` una volta.
3. Di nuovo dall'inizio: «Attacco», poi «Danno»: un solo `+1d4`.
4. Di nuovo: «Attacco», togli la spunta del +1d4, poi «Danno»: senza `+1d4`.
5. Chiudi e riapri il Colpo: l'attivazione è spesa, niente `+1d4`.
6. Di nuovo, senza attacco: spunta e poi togli il +1d4, premi «Danno»: senza `+1d4`.

**C. Danno da fallimento** (fixture `Q19d-investigatore-stratagemmi-L9`, con uno Spaccacielo aggiunto dall'inventario e impugnato):

1. Accendi «Retribuzione Divina», Escogita uno Stratagemma e apri il Colpo di Spaccacielo.
2. Premi «Attacco» e scrivi una CA alta (40): è un fallimento.
3. Arma la spunta di Stratagemma Certo e premi «Danno»: il tiro è `3d6` dimezzato, etichetta «(Stratagemma Certo ½: solo il danno del fallimento, senza il danno dell'arma)», nessun `+1d4`.
4. Premi ancora «Danno»: danno dell'arma senza `+1d4`.

**D. Duchy Defender sul danno da fallimento** (stessa fixture, con un Duchy Defender aggiunto dall'inventario e impugnato):

1. Accendi «Difensore del Ducato – Concentrato su un criminale di Alkenstar», Escogita uno Stratagemma e apri il Colpo del Duchy Defender.
2. Premi «Attacco» e scrivi una CA alta (40): è un fallimento.
3. Arma la spunta «½ 3d6 Stratagemma Certo» (in inglese «½ 3d6 Certain Stratagem») e premi «Danno»: la formula è `3d6+2d8`; il totale è metà dei 3d6 (per difetto) più i 2d8 interi; l'etichetta finisce con
   - IT: «(Stratagemma Certo ½: solo il danno del fallimento, senza il danno dell'arma; +2d8 Difensore del Ducato)»
   - EN: «(Certain Stratagem ½: only the failure damage, no weapon damage; +2d8 Duchy Defender)»
4. Premi ancora «Danno»: danno dell'arma senza `+2d8`.

Nelle ricette C e D con CA 40 il Colpo è di solito un fallimento critico: il risultato non cambia, Stratagemma Certo vale su ogni «miss».

**E. Finalizzatore Sicuro sul fallimento critico** (fixture `Q19e-spadaccino-sicuro-L16`):

1. Accendi «Panache» e apri il Colpo dello Stocco.
2. Premi «Attacco». Se il d20 è un 1 o un 20 naturale, ripeti il tiro.
3. Scrivi come CA il totale tirato **+10** (fallimento critico), arma la spunta «½ 5d6 Finalizzatore Sicuro» («½ 5d6 Confident Finisher») e premi «Danno»: danno normale dello stocco, nessun «½» e nessuna scritta «solo il danno del fallimento»; la spunta risulta spenta.
4. Chiudi, riapri il Colpo, ripeti con CA = totale **+5** (fallimento): «Danno» tira `5d6` dimezzato.

## Non verificato

- Niente browser: aspetto e 375 sono da QA.
- Suite completa, audit degli effetti, `test:guardie`, `test:isolated` e build: li fa la CI.
- Le 355 fixture non contengono tutte le combinazioni di implementi; il punto 1 sugli altri strumenti è coperto dalla scansione dei dati (regole con due interruttori e un tiro) e dai due test.

- Rilievo 5: nessuna strada nell'interfaccia per provarlo nel QA (dal pannello le due spunte si spengono insieme); resta il test.
- Il rilievo 5 ha spostato il calcolo di `awaitsToggle` prima degli aggiustamenti di grado che si applicano da soli, che ora lo rispettano: nessun test lo vede rosso (difesa, nessun caso nei dati provati).
- Rilievo 2: all'apertura della finestra il segno «decisa» si azzera, quindi un cambio a mano fatto sulla carta dell'arma prima di aprire il Colpo non conta. Per non usare l'attivazione si spegne il suo interruttore.
- AoN non è stato aperto: la decisione sul danno da fallimento viene dalle `description` dei JSON.
- M1 con i dadi 3D: il ricalcolo dopo l'atterraggio è coperto solo dal test di `rollFrom3DResults`, non nel browser.
- Il tiro condiviso in sessione porta il totale già calcolato (`SESSION_ROLL_FIELDS` non ha né `halved` né `unhalvedDice`): non provato con una sessione vera.
- Il titolo del pulsante «Danno» non ha un ramo per il fallimento (già prima): con la spunta «½» armata mostra ancora il danno dell'arma.
- `useDiceRollerOutcome` è girato con la configurazione isolata senza `maxForks` (un solo file).

## Visto di passaggio

- Il Finalizzatore Brutale tira il suo dado solo sul fallimento semplice (già prima): sul fallimento critico il Danno resta quello dell'arma. Non ha il tratto finisher: non toccato.
- FL-2 del QA: «solo se: Equipped e Azione: Ricordare Conoscenza», parola inglese in italiano (`src/utils/rollAtomLabel.ts:172-174`). Non assegnato a questo lotto, non toccato.
- Il dono della Retribuzione Divina è un'attività di 2 azioni con il suo Colpo: l'app la modella come interruttore speso all'apertura della finestra, anche se poi il Colpo manca.

## Decisioni

- **Punto 2: il dado si arma anche dal tiro del danno, invece di spendere l'interruttore solo dopo un attacco.** Le altre spunte a uso singolo si spendono all'apertura della finestra, e il d20 può essere tirato con i dadi veri: spostare la spesa al tiro per colpire lascerebbe l'interruttore acceso per sempre a chi tira solo il danno. Così restano tutte coerenti.
- Il cambio riguarda ogni spunta `armOnAttack` che tocca il danno, quindi anche i dadi di interruttori non a uso singolo: ora il danno senza attacco li include, come il danno dopo l'attacco.
- **Punto 1: corretto nel lettore comune**, non nella regola della lanterna, così vale per ogni regola con due interruttori.
- **Danno da fallimento: niente dado delle attivazioni che parlano del Colpo** («on a hit», «this Strike deals»): Certain Stratagem, Confident e Precise Finisher infliggono solo il danno della capacità. Il dado viene scartato, non passa al Danno dopo.
- **Duchy Defender invece sì** (rilievo M1 del coordinatore): «The next time the duchy defender damages this target» chiede solo di danneggiare. Il campo `onAnyDamage` (`STRIKE_TRAIT_TOGGLES`, riga `alkenstar-criminal`) segna la spunta; sul danno da fallimento i 2d8 entrano nella stessa formula e non vengono dimezzati (`unhalvedDice`), anche dopo il ricalcolo dei dadi 3D.

## Altri lettori controllati

- `listOptionalRollModifiers` (quindi senza le righe in attesa): finestra dei Colpi (`weaponOptionalModifiers.ts`), impulsi, incantesimi, `armedTickSync.ts`, pannello situazionale.
- `defenseDCs.ts` legge i gruppi senza guardare gli interruttori (note descrittive per il GM): invariato.
- La scheda monta `SituationalEffectsPanel` solo da `DesktopCharacterLayout`, anche a 375.
- `OptionalModifierTicks` (rilievo 2) è montato dalla finestra dei dadi, dalla carta dell'arma (`WeaponsPanel`) e dalla CA (`SurvivalHeader`, `MobileCharacterSheet`): il segno «decisa» vale solo per le spunte `armOnAttack`.

## Test correlati

- Primo giro: 264 file in cinque blocchi, verdi tranne il mio file nuovo, lanciato mentre la correzione era spenta per vederlo rosso; poi i 38 file che caricano `GlobalDiceDisplay` (593 test) verdi.
- Secondo giro (dopo i rilievi): 297 file in cinque blocchi, 6.021 test verdi e 1 saltato; gli unici 2 rossi erano due asserzioni che stavo scrivendo nel mio file nuovo mentre il giro correva (nomi di effetti che la libreria non ha), sostituite e rilanciate verdi (5/5).
- Confronto delle spunte offerte sulle 355 fixture rifatto dopo il secondo giro: identico al primo (1.007 righe).
- Dopo M1: i 223 file che toccano i moduli cambiati (finestra dei dadi, `weaponOwnRules`, `useDiceRoller`, `strikeTraitToggles`, `rollFrom3DResults`), audit esclusi: tutti verdi. `SpellsPanel.innateSummon` è caduto una volta per un timeout di caricamento di Vitest (passa da solo, 2/2); `useDiceRollerOutcome` lanciato con la configurazione isolata. `tsc -b` uscita 0, eslint sui file toccati 0 errori.
- Dopo il fix del fallimento critico: 288 file che toccano la finestra dei dadi, `optionalRollStore`, `swashbucklerStrike` e `useDiceRoller`: tutti verdi (stesso timeout di caricamento su `SpellsPanel.innateSummon`, da solo passa); `useDiceRollerOutcome` 5/5; `tsc -b` 0; eslint sui file toccati 0 errori.
- Gli audit (`src/audit/**`) non si lanciano in locale.

## Advisor

Consultato prima di scrivere (correggere nel lettore comune, criterio del predicato valutato, confronto sulle fixture, una riga per arma) e alla fine: rilanciati i test girati con la correzione spenta, aggiunto il caso «spunta messa a mano», controllati gli altri lettori. Nel secondo giro: verificato che il rilievo 5 non nasconda spunte vere (prerequisito preso dalla posizione sulla scheda, fixture identiche) e dichiarati i limiti qui sopra. Dopo M1: rifatto `tsc -b`, seguito il campo nuovo fino al tiro condiviso, controllato il titolo di «Danno», completata la ricetta D con i testi in IT ed EN.

## Candidato hook

`npx vitest run $(grep -rl …)` con molti file → «La riga di comando è troppo lunga» e nessun test eseguito (lezione già scritta, errore ripetuto): passare i file a lotti con `xargs -n 60`.

## Lezione nuova

`docs/lezioni/test-tipi-lint.md`: nei test DOM della finestra dei dadi `button.damage-btn:not(.crit-btn)` può prendere il pulsante del danno persistente.
