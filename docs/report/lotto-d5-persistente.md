# Lotto D5: danno persistente condizionato (B250)

## Esito
Fatto (gruppi 1-4); gruppo 5 (munizioni e oggetti) verificato sui dati e lasciato fuori, motivo sotto. Branch `claude/lotto-d5-persistente-2d8034`, PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
- `src/data/spellPersistentFromText.ts`: nuova tabella `SPELL_CONDITIONAL_PERSISTENT` (voci `{ on, formula, type, increment?, interval?, byRank?, note? }`; `on` = `failure | criticalFailure | criticalHit | hit | success | always`), `SPELLS_PERSISTENT_ONLY`, `SPELL_PERSISTENT_MARK`, `getConditionalPersistentEntries()` (fonde anche le vecchie voci `onFailure`).
- `src/data/pf2e-loader.ts`: `LoadedSpell.failurePersistent` sostituito da `conditionalPersistent[]` (+ `persistentOnly`); `transformSpell` marca come persistenti i tipi della tabella (Weight of the World) PRIMA dell'ordinamento dei parziali, così le chiavi d'intensificazione restano allineate.
- `src/utils/spellFailurePersistent.ts`: `getSpellPersistentRolls(spell, rank)` (intensificazione per voce, ranghi fissi `byRank`: sotto il primo rango non c'è persistente), `persistentTriggerLabelKey`, `persistentRollText`; `getFailurePersistentDamage` resta come wrapper.
- `src/types/dice.ts`, `buildSpellRollData.ts`: `SpellRollData.conditionalPersistent[]`; per gli incantesimi `persistentOnly` NON si somma più il `@Damage` della descrizione come danno base (sarebbero tutti gli esiti insieme).
- `GlobalDiceDisplay.tsx`: un pulsante per ogni voce, fuori dal blocco del danno base (compare anche senza danno iniziale), «Danno persistente (solo su colpo critico)» ecc.; la nota sul bersaglio sta accanto al pulsante (`<small>`) e nel `title`; il tiro non si blocca. Dettaglio dell'incantesimo (`SpellsPanel`, `SpellBrowserModal`): una riga per voce, con esito e nota.
- i18n (en e it): `spell.persistentOnCriticalFailure`, `…OnCriticalHit`, `…OnHit`, `…OnSuccess`.

### Gruppo per gruppo (clausola della description che si implementa)
1. Solo su esito: Acid Splash «On a critical success, the target also takes ceil(level/2) persistent acid»; Caustic Blast «on a critical failure… persistent damage»; Scorching Blast «On a critical hit, the target takes 1d6+((rank-1)*2) persistent fire»; Camel Spit; Coral Eruption «A creature that critically fails… 1d6 persistent bleed» (non cresce); Ignition; Live Wire; Slashing Gust; Flense; Ignite Fireworks; Warshard Shot («5 persistent spirit damage», +1 per rango); Ray of Corruption (2d12 sul fallimento, 4d12 sul fallimento critico); Soothing Mist, Unravel Existence, Pyroclastic Truth, Brimstone Rain, Rust Cloud, Spray of Salt con nota sul bersaglio.
2. Senza danno iniziale: Comet Charge (solo Cometa d'acido, 4d6 al colpo), Incendiary Aura, Cinder Swarm (formiche di fuoco), Over the Coals, Enervation e Whispers of the Void (successo/fallimento/critico, +1d8/+2d8 ogni +2), Reblooded, Implement of Destruction, Weaponize Secret, Blood Infusion, Spellwrack, Elemental Confluence (fuoco sempre; metallo sul fallimento critico), Incarnate Wild Rose (Polline di sangue).
3. Weight of the World: marcato (`bleed` persistente, `2d12 bludgeoning + 1d12 persistent bleed`, a rango 7 `3d12 … + 2d12 …`). **Wildfire e Blood Chestnuts non sono da «marcare»**: in `system.damage` c'è altro (1 fuoco per quadretto di terreno pericoloso; 3d8 perforante), il persistente sta solo nel testo (Reflex a fine turno; fase 3 della malattia). Sono voci della tabella condizionata.
4. Ranghi fissi: Blazing Blade (colpo critico: niente ai ranghi 2-3, 1d6 dal 4°, 2d6 dal 6°, 3d6 dall'8°), Scouring Pulse (fallimento: 1d8, 2d8 dall'8°), Rose's Thorns (fallimento critico: 1d8, 2d8 dal 9°).

### Dove la description ha vinto sul brief
- Shocking Grasp: il persistente è «on a hit» (contro metallo), non solo sul critico → trigger `hit`.
- Spray of Salt: sul fallimento (non critico) e solo con tratti fango/empio/acqua; tipo spirito.
- Rust Cloud: nessun esito, solo «creatura di metallo che subisce danno dalla nube» → `always` con nota.
- Flense: solo creature viventi. Ignition: in mischia tutti i dadi diventano d6 (nota, non modellato).
- Scouring Pulse: la formula inline `ternary(gte(level,5),1,2)` dice il contrario del testo; si segue il testo (1d8, poi 2d8 all'8°).
- Cinder Swarm: il testo non dice quali esiti infliggono il persistente: voce `always` con nota che lo dichiara.

### Termini italiani nuovi (da approvare)
«solo su fallimento critico», «solo su colpo critico», «solo su colpo a segno», «solo su successo» (etichette); nelle note: «Cometa d'acido», «crescita prosciugante» (draining growth), «Fuel» lasciato in inglese, «Polline di sangue» (Blood Pollen), «formiche di fuoco», «non nativa del piano».

## Comandi eseguiti
- `npx vitest run src/data/spellConditionalPersistent.test.ts src/data/spellPersistentFromText.test.ts src/utils/spellFailurePersistent.test.ts src/utils/spellDamageHeightenE15.test.ts --poolOptions.forks.maxForks=2`: 4 file, 67 test verdi (43 nuovi: ogni gruppo a rango base/+1/+2, ranghi fissi con assenza ai ranghi bassi, note it/en, pulsante assente dal tiro base e nessuna somma della descrizione).
- `npx eslint` sui file toccati: 0 errori (6 warning preesistenti).
- `npx tsc -b`: unici errori `src/utils/shareQr.ts` (modulo `qrcode-generator` non installato nel worktree), non miei.
- Non lanciati (regola): suite completa, test isolati, audit, build.

## Correzioni dopo la revisione di #146
- Alto: con `persistentOnly` si tolgono dalla description solo i tag `@Damage[…persistent…]` (`stripPersistentDamageTags`), i tag normali restano il tiro base, con il tipo e `@item.rank` risolto al rango di lancio (Incarnate Wild Rose 3d12 perforanti al 6°, Implement of Destruction 2d6 mentali, Weaponize Secret 7d6 mentali). Elemental Confluence ha un danno diverso per elementale: nessun tiro base sommato (`SPELLS_NO_DESCRIPTION_DAMAGE`); il danno dell'elementale del metallo (2d6 taglienti) è nella nota, gli altri (aria 4d4 elettricità, ecc.) restano da tirare a mano. Weaponize Secret: il +2d6 per rango del danno base non è modellato (la description non ha dati di intensificazione).
- Medio: Weaponize Secret ora cresce di 1 per rango (5°: 1d6+1).
- Basso: Spray of Salt ha la voce `criticalFailure` (4d4, +2d4 per rango) e nota «solo se il bersaglio è melma, empio o acqua», senza «raddoppia».
- Test aggiunti: Weaponize Secret 5°/6°, Spray of Salt, tag misti, Elemental Confluence, trucchetti (Ignition, Acid Splash) a livello 5 e Phantom Pain intensificato al 3° tramite `buildSpellRollData`. Nota: Combustion è un incantesimo focus (rango automatico dal livello), per questo il test dell'intensificazione usa Phantom Pain.
- Verifiche locali: 3 file di test, 69 test verdi.

## Gruppo 5 — munizioni e oggetti (non trattati)
Scansione di `src/data/pf2e/equipment` per «persistent» nella description: 253 voci (weapon 131 = 66 nomi, consumable 87, equipment 84, armor 10, ammo 35 = 11 nomi, shield 10). Munizioni: Bane, Corrosive, Elemental (Acid/Cold/Electricity/Fire/Poison), Eroding Bullet, Exsanguinating, Extinguishing Ball, Garrote Bolt/Shot, Shatterpoint, Ooze, Rusting. Non seguono lo schema degli incantesimi: passano dal loader di armi/oggetti, con regole in `system.rules` e persistente per lo più su colpo critico o su un tratto del bersaglio; trattarli richiede un lotto a parte (modello per oggetto, pulsante nella scheda dell'arma, non nella finestra dei dadi dell'incantesimo). Nessuna modifica.

## Resta fuori (con motivo)
- Munizioni e oggetti (sopra).
- Comet Charge: il danno degli altri effetti elementali (14d6 fuoco ecc.) non è in `@Damage`, quindi nessun danno base.
- Warshard Shot: la penalità –1 alla CA finché dura il persistente; Blood Chestnuts: albero e fine del sanguinamento; Spellwrack: riduzione della durata degli incantesimi. Sono effetti, non dadi.
- Over the Coals/Spellwrack/Implement of Destruction: i trigger «non obbedisce», «incantesimo con durata», «primo colpo» sono nelle note, nessun controllo.
- Bone Flense (1d6 sanguinamento sul Colpo con l'arma): non nella lista del brief, nessun incantesimo-danno.

## Da ricontrollare nel browser
- Scheda → incantesimi → apri Flense (1°): dettaglio con riga «1d4 sanguinamento persistente (solo su colpo critico) — solo creature viventi»; finestra dei dadi: pulsante «Danno persistente (solo su colpo critico)» con la nota accanto, il pulsante «Danno» tira solo 2d6.
- Ray of Corruption (7°): due pulsanti (fallimento 2d12, fallimento critico 4d12).
- Enervation / Reblooded / Over the Coals (senza danno base): la finestra mostra solo i pulsanti del persistente (3), nessun «Danno», nessuna formula con tutti gli esiti sommati.
- Blazing Blade a 2° e a 4°: pulsante assente / presente.
- Weight of the World: dettaglio «2d12 contundente + 1d12 sanguinamento persistente», a 7° «3d12 + 2d12».
- A 375 px e a 1440 px: il pulsante e la nota `<small>` nella griglia dei pulsanti della finestra dei dadi (nessun CSS toccato: la nota usa lo stile del browser, valutare se serve una regola).
- Cambio lingua it/en delle etichette e delle note.

## Misure CSS
nessun CSS toccato.

## Advisor
1 consultazione (prima dell'implementazione): ha imposto voci multiple per incantesimo, esiti `hit/success/always`, intervallo per voce, ranghi fissi con assenza ai bassi, filtro del `@Damage` della descrizione per gli incantesimi senza danno, pulsante fuori dal blocco del danno, e di verificare Wildfire/Blood Chestnuts sui dati (non vanno «marcati»).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un test che, per ogni incantesimo con «persistent» in description, confronta con tabelle `SPELL_PERSISTENT_*` + `system.damage` e segnala quelli non coperti (oggi la lista «non modellati» è a mano).
