# SR4c: distanze in metri, residuo di SR4a (B432)

Regola utente 2026-11-15: in italiano metri (5 ft = 1,5 m), mai «ft»/«piedi» come distanza; l'inglese resta in ft. Sorgente: sezione «Residuo» di [sr4a-metri.md](sr4a-metri.md).

## Stato: FATTO

## Punto 1: testi italiani riscritti a mano (Edit)
Convertiti i campi IT (`*It`, `it:`, `add('EN', "IT")`, argomento IT di `ability(...)`):
- `exemplarEpithets.ts` (20 righe: 11 `descriptionIt` + 9 riepiloghi), `witchPatron.ts` (11), `eidolonTemplates.ts` (10 descrizioni IT), `graveSpellEffects.ts` (4), `monkStances.ts` (4), `clericReminders.ts` (4), `wizardSpellshape.ts` (3).
- Righe singole: `alchemistElixirs`, `animistApparitions`, `barbarianTotems`, `guardianTaunt`; forme doppie ripulite in `championBlessingSystem` («+1,5 m (5 ft)» → «+1,5 m») e `runesmithFamiliar` («7,5 metri (25 ft)» → «7,5 metri»).
- Già a posto, nessuna modifica: `exemplarIkons`, `kineticistBlast`, `inventorInnovation`, `psychicAmpData`, `oracleCurseEffects`, `necromancer*`, `armorRunes`, `thaumaturgeImplement`, `sorcererEvolutions`, `rogueDebilitations`, `gunslingerWay`, `fighterStanceSystem`, `alchemistPoisons/Bombs`, `inventorLightMortar`, `ActionsPanel`: gli «ft» rimasti sono solo nel testo inglese o nei commenti di codice.
- Non toccati per brief: `runesmithRunes.ts`, `runesmithRunesIt.ts`, `traitLabel.ts`, `druidGaps.ts` (SR1b), `src/data/i18n/**` (SR4b), talenti Chronoskimmer / Golden Dragon's Bounty / Attunement Shift (SR5), campi di input in piedi dei Custom Pack (decisione utente pendente).
- Residui voluti: nessuno nei file assegnati (gli «ft» che restano sono EN o commenti).

Prova: `src/utils/italianMetersSr4a.test.tsx`, nuovo `describe('SR4c…')`: per ognuno dei 31 file legge il sorgente e verifica che la parte italiana di ogni riga (dopo l'ultimo marcatore `*It:`/`it:`, o il secondo argomento di `add(...)`; commenti esclusi) non contenga `\d[-\s]*(ft|piedi)`; più un controllo a runtime sulle descrizioni IT di `eidolonTemplates`. Verificato che sul commit precedente lo scanner trovava 20 / 4 / 4 / 1 righe in exemplarEpithets / graveSpellEffects / clericReminders / guardianTaunt.

## Punto 2: elenchi con virgola nella rete di sicurezza
`convertFeetInItalianText` ora converte «10, 15 o 20 ft» → «3, 4,5 o 6 m» (virgola seguita da spazio come separatore; «1,5» resta un numero). Test in `formatDistance.test.ts` (anche «5, 10, 15 e 20 ft» → «1,5, 3, 4,5 e 6 m»).

## Punto 3: campi di inserimento in metri (decisione utente 2026-11-15)
In italiano gli input di distanza mostrano e accettano metri (virgola o punto, campo testuale `inputMode=decimal`, etichetta «(m)»); il valore SALVATO resta in piedi (m → ft arrotondato al multiplo di 5 ft più vicino all'ingresso, ft → m con `distanceNumber` in visualizzazione). In inglese nulla cambia (input numerico in piedi). Nessuna migrazione dei dati salvati.
- Nuovo [DistanceInput.tsx](../../src/components/desktop/DistanceInput.tsx) (tiene il testo digitato mentre il valore salvato corrisponde, così «1,» o «-» non vengono riscritti); helper `metersToFeet`, `parseMetersInput`, `inputToFeet` in `formatDistance.ts`.
- Usato in: `CustomAncestryEditor` (velocità), `CustomItemModal` (portata del senso, velocità del modificatore «speed»), `CustomEffectEditor` (portata senso, velocità con parola «land»), `CustomGearModal` (portata arma a distanza; in più la «Pen. velocità» di armature/scudi, anch'essa in piedi, non elencata nel brief).
- Etichette `it.ts`: `customItem.range` «Portata (m)», `customItem.speedFeet` «Velocità (m)», `customPackUi.range` «Raggio (m)», `customEffect.speedValue` «Velocità (m o land)», `customOriginUi.speed` «Velocità (m)». `en.ts` invariato.
- Prove: `formatDistance.test.ts` («9» → 30 ft, «1,5»/«1.5» → 5 ft, EN «30» → 30 ft, andata e ritorno per 5/15/30/60/120 ft) e `DistanceInput.test.tsx` (30 ft si mostra «9» in IT e «30» in EN; 5 ft «1,5»; etichette IT senza ft/piedi). Non ci sono jsdom/testing-library nel progetto: la digitazione reale non è provata da test.
- Limite noto: un valore salvato non multiplo di 5 ft (es. 3 ft) si mostra con decimali (0,9 m) e, riscritto, tornerebbe a multiplo di 5.

### Da ricontrollare nel browser (1440 e 375 px, IT e EN)
- Impostazioni → Pacchetto personalizzato → Ascendenza: campo «Velocità (m)»: digitare «9» → anteprima «9 m»; salvare e riaprire: «9»; in EN «30».
- Oggetto personalizzato → modificatore Velocità e Senso: «Velocità (m)», «Portata (m)», digitare «1,5» e «1.5», cancellare il campo, digitare «-» (penalità) senza che il testo venga riscritto.
- Effetto «Velocità»: scrivere «land» (incolla) e un numero.
- Arma personalizzata a distanza: «Portata (m)» (min 1,5, max 300).

## Verifiche
- Test mirati (26 file: formatDistance, italianMetersSr4a, exemplarEpithets, witch, monk, cleric, grave, wizardSpellshape, barbarian, animist, guardian, alchemist, runesmithFamiliar, eidolon, championBlessing): verdi.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (18 file, tsc 0 errori, eslint 0).
- Suite completa NON eseguita (la fa il coordinatore).

## Decisione di test da segnalare
`src/utils/exemplarEpithets.test.ts` («use the Italian action names and feet, never metres…») imponeva i metri VIETATI e i piedi OBBLIGATI: contraddice la decisione utente 2026-11-15. Invertito (ora vieta `N ft`/`N piedi`), fuori dall'elenco file del brief ma necessario; il coordinatore confermi.

## Da ricontrollare nel browser (1440 e 375 px, lingua IT)
- Modale Esemplare, scheda Epiteti: testi con «9 m», «3 m», «18 m».
- Pannello Famiglio/Strega: patrono con abilità del famiglio (es. Nevicata Oscurante «1,5 m»).
- Pannello Eidolon: abilità con aure/emanazioni in metri.
- Modale Monaco, posizioni: «1,5 m», «3 m».
- Promemoria Chierico (Abbattere, Recupero eroico, Anatema/Benedizione eterni).
