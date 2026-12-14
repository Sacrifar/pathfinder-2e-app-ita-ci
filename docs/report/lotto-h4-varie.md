# Lotto H4: frequenze, taglia e varie (L9, L14, L15, L16)

## Esito
**Fatto, con un punto parziale (Pummeling Whirlpool) e alcune cose da guardare nel browser.** Branch `claude/lotto-h4-varie` da `origin/lavoro/migliorie-6`; **ho riusato il worktree di questa sessione** (nuovo branch) invece di crearne uno nuovo (gli Edit/Write sono limitati al worktree della sessione). Il conteggio dell'audit delle regole (K16, «non coperte nei tipi parziali») scende da 133 a **120** (−13: Enlarge 1, L15 2, L9 7, L16 3; **Pummeling Whirlpool resta non coperta**, vedi sotto). `test:guardie`: **verde in 98 s** (ultimo giro prima dei ritocchi dell'advisor; da rilanciare sul commit finale: vedi «Comandi»).

| Lotto | Regole | Esito |
|---|---|---|
| L14 | Enlarge | fatto: effetto della libreria |
| L15 | Iron Lung, Protective Spirit Mask | fatto: azioni nel pannello Azioni |
| L9 | 7 | fatto: promemoria nel dettaglio del talento (nota su Poison Weapon) |
| L16 | 4 | Firework, Bestial, Disarming Flair fatti; **Pummeling Whirlpool parziale** |

## File e comportamento

### L14 · Ingrandire (Enlarge)
- Descrizione (Remaster, `spell-effect-enlarge.json`): «You grow to size Large and are clumsy 1. Your reach increases by 5 feet (or by 10 feet if you started out Tiny), and you gain a +2 status bonus to melee damage. Heightened (4th) You grow to size Huge. The status bonus to melee damage is +4 and your reach increases by 10 feet (or 15 feet if you started out Tiny).»
- **Modo scelto (consultato l'advisor):** effetto attivabile della libreria (`effect-library.json`, 408 voci), non una scheda a parte: modifica i numeri del PG (come Giant's Stature). Scelta **Grande / Enorme** (le scelte oggetto di Foundry con predicato `parent:level` non sono leggibili: `EFFECT_RULE_FIXES['Enlarge']` in `errataSystem.ts` le riscrive come scelta di stringa che imposta l'opzione `enlarge:<taglia>`; il giocatore sa a che rango l'ha lanciato). Ogni taglia ha la sua regola: Grande = taglia Grande, portata 10 ft, +2 di stato al danno in mischia; Enorme = Enorme, 15 ft, +4.
- `effectRulesOf` (effectInstances.ts) tiene ora le regole `CreatureSize` degli effetti; `getCharacterSize` e `getCharacterReach` le leggono (taglia e portata dei Colpi, già del lotto D8). Maldestro 1 viene già da `grantedConditions.ts` («Enlarge»/«Ingrandire»).
- **Bonus di stato al danno in mischia:** il buff `melee-damage` non aveva lettori (MAPPA D4). `withStrikeDamageBuffs(buffs, melee)` lo piega in `damage` per i Colpi in mischia (`getWeaponDamageParts`, `calculateDamageBreakdown`) e `getStrikeExistingBonuses` lo mette tra i bonus già nel danno (una spunta di stato dello stesso tipo non si somma: vale il più alto). Non vale per i Colpi a distanza.
- Testi: `effects.choiceLabel.enlarge` «Taglia», `effects.choiceValue.large/huge` «Grande»/«Enorme» (termini già presenti nei dizionari).
- **Limiti dichiarati:** (1) un PG già Grande/Enorme: la taglia dell'effetto sovrascrive (come ogni regola `CreatureSize` di `getCharacterSize`: «Grande» su un Enorme lo rimpicciolirebbe); il giocatore sceglie la taglia giusta; la portata «+5 ft» è quella della taglia, non un +5 sulla portata di partenza. (2) Il commento dell'errata lo dice con parole più forti di quanto il codice faccia: va letto così. Non provati nel browser i PG Q22h (Grande) e Q10n (Minuscolo). (3) Il rango (Grande 2° / Enorme 4°) non è modellato: lo sceglie il giocatore.
- **Divine Vessel** non aggiunto: il triage lo tiene fuori per un motivo che non è la taglia (effetto pre-Remaster, l'incantesimo non è nei dati: `docs/report/triage-251.md` r. 466). Enlarge Companion resta fuori (la scheda del compagno non ha condizioni).
- Altri lettori controllati: `getCharacterSize` (solo intestazione desktop/mobile, `battleFormView`, `getCharacterReach`: nessun limite d'ingombro la legge), `withStrikeDamageBuffs` (due chiamanti), `getStrikeExistingBonuses`; Energy Mutagen (selettore `melee-strike-damage`, resta spunta: test di regressione).

### L15 · Azioni dal pacchetto d'avventura
- Iron Lung: «Additionally, you gain the Exhale Poison ability»; Protective Spirit Mask: «You also gain the Protector's Interdiction reaction». Il testo delle azioni non è nella description del talento.
- `scripts/generate-pf2e-data.mjs` carica **solo** i due file citati (`ADVENTURE_ACTIONS_GRANTED_BY_FEATS`), non l'intero pacchetto; `featGrantedActions.ts` legge anche il marcatore `.adventure-specific-actions.Item.`. Il test di guardia (`featGrantedActions.adventure.test.ts`) controlla che ogni GrantItem di un talento verso quel pacchetto trovi la sua azione nei dati caricati.
- **Provato su `getGrantedActionRows`**, non sulla lista del pannello Azioni (`characterActions.ts`): vedi «Da ricontrollare nel browser».

### L9 · Frequenze e usi giornalieri
- `LoadedFeat.frequency` (`system.frequency`): base degli usi. `featFrequency.ts`: `featFrequencyNotRead(rule, sourceSlug)` ora legge `frequency-max` e le azioni come bersaglio; `featFrequencyChanges` / `featFrequencyLines` danno le righe del dettaglio (FeatsPanel e FeatBrowser, `featFrequencyNote`). `add` somma per regola (Ancillary Motes ×2 = +2), `upgrade` il più alto, `override` imposta.
  - Many Guises (Kitsune): Shifting Faces 3 volte al giorno. Ancillary Motes: Extraplanar Haze 1 + copie. Ka Stone Ritual: usi = talenti dell'archetipo (formula dei flag `livingMonolith.archetypeFeatCount`; con 1 solo talento nessuna nota, è la base). Poison Weapon: usi = livello. Unbelievable Luck: «Accidental Shot: una volta all'ora» (azione come bersaglio, **la nota sta sul talento che la cambia, non sull'azione**). Dragonblood Paragon: «Tail Toxin 2 volte al giorno» solo con la scelta Venomtail Kobold (`choices: ['venomtail-kobold']`). Rain of Bolts: una volta all'ora solo con l'Enhancement scelto (`enhancement:rain-of-bolts` è già un fatto della scheda: Greater Augmentation).
  - **Poison Weapon:** la description parla di veleni semplici preparati ogni giorno in numero pari al livello; la riga dice «Frequenza: N volte al giorno (Poison Weapon)». È la lettura della regola (`frequency-max` upgrade a `@actor.level`) ma il testo è generico: da rivedere.
- Il rilevatore K16 (`featFrequencyNotRead`) e il lettore fanno la stessa domanda; `featFrequency.test.ts` ora afferma 23 regole tutte lette (prima 16 su 18).
- Testi nuovi (EN/IT): `feats.frequencyUses`, `feats.frequencyPer.*`, `feats.frequencyAction`.

### L16 · Varie
- **Firework Technician Dedication:** «These vials have the fire trait and deal fire damage instead of acid». `ItemAlteration` `damage-type` `override` letto da `strikeAlterationTraits`/`alterStrike` (nuova `itemAlterationDamageType`): la fiala versatile (arma dell'inventario) ha tipo e tratto fuoco. **Non applicato a un PG con Quick Alchemy da un'altra fonte** (Special: «you choose whether it's a standard vial or pyrotechnic vial»: `fireworkTypeIsChosen`, test con l'Alchimista).
- **Bestial Manifestation + Bestial Brutality:** il deadly d6 sul Colpo che il talento concede: `alterStrike` ora applica anche le regole `traits` del proprio oggetto (`itemId` `{item|id}`) al Colpo che la fonte concede (limitato ai `traits`: i passi di dado non sono idempotenti, MAPPA r. 220).
- **Disarming Flair:** «When you Disarm, the action gains the bravado trait». `actionAlterations.ts` (`getActionTraits`): il dettaglio dell'azione Disarm nel pannello Azioni ha il tratto bravado. Effetto collaterale voluto: le altre `ItemAlteration` `traits` su azioni di base/abilità/ascendenza (Change Shape per Kitsune/Tanuki/Yaoguai/Beastkin/Werecreature, Point Out di Empiricist's Eye, Demoralize di Raging Intimidation) sono ora lette; ho tolto da `ruleCoverage.json` le 6 voci ignorate che questo ha reso coperte (Change Shape ×5, Empiricist's Eye) e provato Kitsune e Empiricist's Eye con un test. `hasDisarmingFlair` (swashbucklerSimpleFeats.ts) non è toccata: il suo commento pre-Remaster resta (non è chiamata).
- **Pummeling Whirlpool: PARZIALE.** «At 17th level, the damage increases to 11d6». Il tiro in linea della descrizione (`@Damage[8d6]`) **resta 8d6**: la descrizione non conosce il personaggio. Quello che c'è: la riga «Danno al tuo livello: 11d6 contundente» nel dettaglio del talento dal 17° (`featInlineDamage.ts`, FeatsPanel e FeatBrowser). Il rilevatore K16 **NON** la conta coperta (revisione di #174): resta tra le non coperte finché il tiro in linea non usa il personaggio. **Seguito (lotto successivo): il parser delle annotazioni (`@Damage` della descrizione) con il personaggio**, che servirà anche agli altri talenti con `-inline-damage` (22). `featInlineDamageRead` resta solo il filtro della riga del dettaglio.
- **Rilevatore dei tratti del proprio Colpo** (revisione di #174): stessa condizione del lettore `alterStrike` (`itemId` proprio, non il solo predicato `item:id:{item|id}`), con un test sul caso solo-predicato.

### Audit e mappa
- `ruleCoverage.ts`: rilevatori per le regole lette (`featFrequencyNotRead` con `frequency-max`, `actionTraitAlterationRead`, `itemAlterationDamageType` (le `inline-damage` NON sono più contate coperte), tratti del proprio Colpo, GrantItem dal pacchetto d'avventura); la nota del tipo GrantItem aggiornata; il test elenca ora **tutte** le voci obsolete di `ignoredOccurrences` in una volta sola. `loader.fidelity.audit.test.ts`: voce `Enlarge|unmapped-key|CreatureSize` in `INTENTIONALLY_IGNORED` (le due regole di taglia le leggono `getCharacterSize`/`getCharacterReach`, provato in `enlargeEffect.test.ts`).
- `docs/MAPPA-APP.md`: tabella delle regole (ItemAlteration, DamageDice), D4 (risolto), libreria effetti (408 voci, Enlarge), ingresso dati (azioni d'avventura, `LoadedFeat.frequency`).

## Checklist (docs/DELEGA.md, «Prima di aprire la PR»)
1. **Test rosso prima del fix:** sì per frequenze (7 su 7 rossi), Enlarge (danno e taglia/portata rossi prima), Firework, Bestial, Pummeling, azioni d'avventura (2 su 4 rossi: le due di guardia erano già verdi). **Disarming Flair**: il test è nato col modulo (`getActionTraits` non esisteva): mai visto rosso; il test dell'Alchimista (Firework) e quelli di Kitsune/Empiricist's Eye sono nati dopo il codice: dichiarato.
2. **Stringhe EN e IT:** sì (`feats.frequency*`, `feats.inlineDamageAtLevel`, `effects.choice*`). I nomi italiani delle azioni nuove **mancano** (vedi «Decisioni richieste»).
3. **Nomi inglesi nell'interfaccia italiana:** le azioni Exhale Poison, Protector's Interdiction, Accidental Shot, Tail Toxin compaiono in inglese in italiano finché non c'è la traduzione.
4. **Slug e `_id`:** frequenze e azioni provate con `featId` rawId/slug (`entry(...)` usa `rawId || id`); `featFrequencyNote.test.ts` già copre entrambi.
5. **Livello:** Many Guises (8 vs 9), Poison Weapon (4 vs 10), Pummeling Whirlpool (16 vs 17).
6. **Righe inerti nel pannello situazionale:** nessuna riga aggiunta; Ingrandire non è una voce del pannello (è un effetto attivo).
7. **Dati calcolati non salvati nell'inventario:** nessuno (tipo e tratti calcolati a lettura, mai nell'oggetto).
8. **Desktop e mobile:** le note stanno nei dettagli (FeatsPanel, FeatBrowser) e nel dettaglio azione: vedi «Da ricontrollare nel browser» (non misurato: nessun browser).
9. **Doppia applicazione:** `damage-type` e `traits` del proprio Colpo sono idempotenti (override / set di tratti); i `damage-dice-faces` restano solo per le regole che nominano il Colpo.
10. **Il report dice quello che fa il codice:** vedi i limiti; verificato con test e grep.
11. **Regola dal manuale:** le description citate sopra; **non riletto il manuale**: per Ingrandire la pagina di Player Core non è stata verificata (il testo dell'effetto Foundry è quello Remaster).
12. **Advisor:** 2 consultazioni (prima: ordine L14→L15→L9→L16, Ingrandire come effetto della libreria, dati letti per intero; seconda, a fine lavoro: cumulo del +2, Firework con Quick Alchemy, `applies` solo per i tratti, test sulle voci tolte, Poison Weapon e Pummeling da dichiarare).

`test:guardie: esito` verde (98 s) sul commit prima dei ritocchi dell'advisor; rilanciato sul commit finale: vedi «Comandi eseguiti».

## Test visti rossi prima del fix
- `src/utils/featFrequencyMax.test.ts › Many Guises`, `› Poison Weapon`, `› Ancillary Motes`, `› Ka Stone Ritual`, `› Unbelievable Luck`, `› Dragonblood Paragon`, `› Rain of Bolts` (7 rossi).
- `src/utils/enlargeEffect.test.ts › +2 di stato al danno in mischia…` (rosso: il danno non cambiava); taglia e portata viste rosse nella sonda (size medium, reach 5) prima di `CreatureSize` negli effetti.
- `src/utils/featGrantedActions.adventure.test.ts › Iron Lung`, `› Protective Spirit Mask` (rossi).
- `src/utils/lottoH4Varie.test.ts › Firework Technician (fuoco)`, `› Bestial Manifestation`, `› Pummeling Whirlpool` (rossi); `› Disarming Flair` e `› Alchimista`, `› Kitsune/Empiricist's Eye` mai rossi (nati col codice).
- Aspettative di test esistenti cambiate: `featFrequency.test.ts` (da «16 su 18 lette» a «23 su 23», per costruzione del lotto) e `ruleCoverage.audit.test.ts` (lista delle voci obsolete).

## Da ricontrollare nel browser (non lanciato: nessun browser)
1. Effetti → «Ingrandire» → scelta Taglia (Grande/Enorme): taglia sulla scheda desktop e mobile, portata dei Colpi (il Pugno 3 m / 4,5 m), +2/+4 sul danno in mischia, Maldestro 1 con la fonte; spento: tutto torna.
2. Talenti → dettaglio di Many Guises/Shifting Faces, Ancillary Motes, Poison Weapon, Unbelievable Luck, Rain of Bolts (con Greater Augmentation): le righe «Frequenza»; a 375 px la riga non deve uscire.
3. Azioni → Iron Lung / Protective Spirit Mask: le righe Exhale Poison e Protector's Interdiction compaiono nel pannello Azioni (non solo in `getGrantedActionRows`); dettaglio di Disarm con Disarming Flair: tratto bravado.
4. Inventario → Fiala versatile con Firework Technician: tipo fuoco sulla carta del Colpo.
5. PG Q22h (Minotauro Grande) e Q10n (Folletto Minuscolo) con Ingrandire: taglia e portata.

## Comandi eseguiti
- `npm ci`; `npm run generate:pf2e-data` (dopo ogni modifica a `effect-library.json` e al generatore); `npx tsc -b` pulito; vitest mirati (enlargeEffect, featFrequency*, featGrantedActions*, lottoH4Varie, grantedStrike*, strike*, damageBreakdown, i18n, activeEffects); audit `ruleCoverage` e `loader.fidelity`; `npm run test:guardie` verde; `check:delegato` verde.

## Altri lettori controllati
Vedi le righe per lotto: `getCharacterSize`/`getCharacterReach`, `withStrikeDamageBuffs`, `getStrikeExistingBonuses`, i lettori delle `ItemAlteration` (`strikeData`, `grantedStrikeAlterations`, `grantedUnarmedStrikes`, `actionAlterations`, `featFrequency`), `featGrantedActions`, `ActionsPanel`, `FeatsPanel`, `FeatBrowser`. Nessun lettore «nascosto» trovato; l'ipotesi che la riga del dettaglio sia l'unico punto dove la frequenza si legge è nella mappa.

## Decisioni richieste
- **Termini italiani: CHIUSO (rilievo 3 della revisione di #174), approvati dall'utente il 2026-11-24:** Exhale Poison = Esalare Veleno, Protector's Interdiction = Interdizione del Protettore, Accidental Shot = Tiro Accidentale (prima «Colpo Accidentale»: corretto in `actions.it.json` e nei due punti dei testi dei talenti di `feats.it.json`), Tail Toxin = Tossina della Coda (già così). Nomi in `src/data/i18n/actions.it.json` (da lì li prendono la riga dell'azione e la riga «Frequenza», `getContentNameIt('action', …)`), glossario in `docs/GLOSSARIO-IT.md`, test in `featGrantedActions.adventure.test.ts`. **Resta in inglese il TESTO** delle due azioni d'avventura (descrizione): non era nell'approvazione, nessuna traduzione ufficiale.
- Pummeling Whirlpool: vuoi il tiro in linea corretto (lotto sul parser delle annotazioni) o basta la riga del dettaglio?
- Poison Weapon: testo della riga («Frequenza: N volte al giorno») da rivedere?

## Non verificato
- Suite completa, `test:isolated`, audit completo, build (CI).
- Pagina del manuale di Ingrandire e i casi «PG già Grande/Minuscolo» nel browser.
- Il tiro in linea di Pummeling Whirlpool (parziale).

## Anomalie / lezioni
- Lezione nuova: nessuna. Candidato strumento: un test che costruisca la scheda per ogni voce di `ignoredOccurrences` appena un lettore le copre (oggi basta il rilevatore, senza provarla: due voci le ho provate a mano).
