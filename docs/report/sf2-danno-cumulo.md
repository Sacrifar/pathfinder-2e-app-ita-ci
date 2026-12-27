# sf2-danno-cumulo: cumulo dei bonus tipizzati sul danno delle armi e sul danno delle forme di battaglia

## Esito
Fatto, entrambi i punti. Branch `lavoro/sf2-danno-cumulo` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.
- Punto 1: corretto (e, con lo stesso meccanismo, anche il tiro per colpire, che aveva lo stesso `[]`).
- Punto 2: la regola dice che i bonus di status e di circostanza (e le penalità) si applicano alle statistiche speciali della forma, danno compreso: corretto.

## Regole (manuali)
- Player Core 1 («Bonuses», capitolo regole): bonus dello stesso tipo non si sommano, vale il più alto (e per le penalità la peggiore); tipi diversi si sommano; senza tipo si sommano sempre. Già implementato in `stackOptionalBonus`; mancava solo l'elenco dei bonus già presenti nel tiro.
- Player Core 1, tratto *Polymorph* (p. 301, colonna «Polymorph», nel .txt righe ~23093-23097; stessa frase nei testi degli incantesimi, es. *Plant Form*): «If you take on a battle form with a polymorph spell, the special statistics can be adjusted only by circumstance bonuses, status bonuses, and penalties.» Le statistiche speciali sono quelle elencate dall'incantesimo (CA, modificatore di attacco, bonus al danno, Atletica): quindi al bonus al danno della forma si applicano solo bonus di status, di circostanza e penalità; non quelli di oggetto né senza tipo.

## File e comportamento
- `src/utils/strikeData.ts`: nuova `getStrikeExistingBonuses(character, weapon, runes?, customization?)` → `{ attack, damage }`: i buff già dentro bonus di attacco e formula del danno, con lo stesso filtro dei due calcoli (niente buff condizionali, filtro `weaponTraits`, `strike-damage` = `damage`, selettori d'attacco come in `getWeaponAttackBonus`, runa di potenza/ABP/bonus dell'arma come bonus di oggetto).
- `src/types/dice.ts`: `WeaponRollData.existingBonuses?`.
- `src/components/desktop/WeaponsPanel.tsx`: riempie `existingBonuses` nel `weaponData`.
- `src/components/common/GlobalDiceDisplay.tsx`: tiro per colpire, tiro di danno e anteprima dei titoli dei bottoni passano `weaponData.existingBonuses` invece di `[]`.
- `src/utils/battleFormView.ts`: il modificatore di danno di ogni attacco della forma somma i bonus di status/circostanza e le penalità dei buff `damage`/`strike-damage` (più alto per tipo, via `typedAddend`); niente penalità da condizione (Enfeebled colpisce il danno basato sulla Forza, il bonus della forma è un numero fisso: scelta mia, segnalata sotto).
- Effetto: United Assault +3 (circostanza) + spunta circostanza +2 → totale +3 (prima +5); con spunta +4 → +4; spunta di status +2 si somma (tipo diverso). Forma di battaglia con status +2 al danno: ganasce 2d8+1 → 2d8+3.

## Correttivo (reviewer: 1 media, 1 bassa)
- MEDIA, Indebolito sul danno della forma: ora `damageAddend` usa `getDamagePenaltyParts(penalties, true)`, come l'attacco usa `getAttackPenaltyParts`. Regola (PC1 «Bonuses» + Polymorph «and penalties»): un bonus e una penalità dello stesso tipo si applicano entrambi (bonus più alto + penalità peggiore; due penalità dello stesso tipo: la peggiore). Orso 2d8+1: Indebolito 2 → 2d8-1; Indebolito 2 + status +2 → 2d8+1 (+2 −2); Indebolito 2 + penalità status −1 da buff → peggiore −2 → 2d8-1. Applicato a tutti gli attacchi della forma (come l'attacco); ritiro quindi la scelta precedente.
- BASSA, `getStrikeExistingBonuses`: aggiunge le penalità di condizione già dentro i numeri (attacco: `getAttackPenaltyParts` con la caratteristica d'attacco; danno: `getDamagePenaltyParts` con `weaponDamageUsesStrength`, quindi niente Indebolito su arco non lanciato/propulsivo) e i flat tipizzati dei privilegi di classe (`classStrike.flat` passato da `WeaponsPanel`: solo circostanza/status/oggetto; precisione e senza tipo non assorbono nulla). Test: Spaventato 1 + spunta −1 status → −1 totale; spunta −2 → −2 totale; Indebolito 1 + spunta −1 → nessun aggiunto; flat di status +2 del privilegio assorbe una spunta di status +2.
- Impulsi e incantesimi (`existing = []`): NON toccati, serve una sessione a parte. Motivo: l'Inno Coraggioso e la Potenza stregonesca sono già ridotti in anticipo dal bonus di status sempre attivo (`resolveSpellDamage().alwaysOnStatus` → `getCourageousAnthemScopedRollModifiers`, `reduceStatusOptionalDamage`); passare anche `existing` al tiro li scalerebbe due volte. Va scelto un solo punto di riduzione per ogni tiro (attacco spell, danno spell, cura, impulso) e coperto da test sull'Inno e sulla Potenza.

## Secondo correttivo (battleFormView)
- MEDIA: Indebolito (penalità di status alle prove e ai danni basati sulla Forza) ora vale per attacco e danno solo sugli attacchi della forma basati sulla Forza: senza `range`, oppure con tratto `thrown`/`propulsive` (stessa regola di `weaponDamageUsesStrength`). Gli attacchi a distanza puri (Element Embodied fuoco «fire-mote»: 4d8+6 anche con Indebolito 2; Angel Form «piercing-hymn»; Insect Form «web») non lo prendono. Caratteristica dell'attacco = `strike.ability` se indicata (es. «tendril» Des), altrimenti Forza per mischia/lanciati e Destrezza per la distanza pura; calcolata per attacco (prima 'str' per tutti, anche nel tiro per colpire).
- BASSA: un attacco senza dadi (`damage.dice` 0/assente, Insect Form «web») non riceve nessun bonus o penalità: niente danno fatto di solo modificatore.
- Test: fire-mote invariato e tendril −2 con Indebolito 2; attacco del fire-mote senza Indebolito; web invariato con Indebolito 2 + status +3; arma propulsiva a distanza con Indebolito in `strikeExistingBonuses.test.ts`.

## Comandi eseguiti (con risultato)
- Secondo correttivo: merge di `lavoro/seguiti-finali-2` ok; battleFormView + strikeExistingBonuses 53 test verdi; tsc/eslint puliti.
- Correttivo: `git merge lavoro/seguiti-finali-2` (nessun conflitto); test pertinenti 123 verdi (battleFormView, strikeExistingBonuses, WeaponsPanel*, GlobalDiceDisplay*, printStrikes, classFeatureStrikes*); `tsc -b` e eslint puliti.
- `npm install` + `npm run generate:pf2e-data`: ok.
- `npx vitest run` su `strikeExistingBonuses`, `battleFormView`, `optionalRollStore`, `featAdjustModifiers`: 81 test verdi.
- `npx vitest run` su GlobalDiceDisplay*, WeaponsPanel*, GearPanelGrantedWeapon, EnchantingShotReminder, printStrikes, strikeAttackSelector, strikeEffectApply, bardComposition, criticalDamageRules, attackRollDegree: 109 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (3 warning react-refresh preesistenti in GlobalDiceDisplay).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## Test aggiunti
- `src/utils/strikeExistingBonuses.test.ts` (nuovo, 9): +3 circ. e spunta +2 → +3; spunta +4 → +1 di differenza; tipo diverso si somma; United Assault spento → +2 pieno; arma a distanza (`ranged-damage`); anteprima uguale al tiro e non consuma; buff con filtro tratti non coincidente escluso; attacco: runa di potenza +1 e spunta oggetto +1 → 0, +2 → +1; circostanza senza buff → pieno.
- `src/utils/battleFormView.test.ts` (+8): senza buff 2d8+1; status +2 → +3; United Assault (`strike-damage`) circ. +3; `spell-damage` escluso; stesso tipo il più alto, tipi diversi si sommano; oggetto e senza tipo esclusi; penalità; buff condizionale escluso; ogni attacco + `totalFormula`.

## Da ricontrollare nel browser
- Scheda → Armi: acceso United Assault con 3 alleati, aprire il dado di un'arma da mischia e un arco; spuntare un modificatore opzionale di circostanza al danno (es. Courageous Anthem +1/+2): il titolo del bottone Danno e il tiro non devono sommarlo al +3 (resta +3; con una spunta maggiore di +3 solo la differenza).
- Stessa prova con un bonus di status (Heroism/Anthem di status) spuntato: si somma.
- Tiro per colpire con runa di potenza +1 e spunta di oggetto +1: nessun aumento.
- Scheda → tab Forma (forma di battaglia attiva, es. Animal Form orso): con un buff di status +2 al danno le ganasce mostrano 2d8+3 e il tiro lo usa; con un buff di oggetto +2 resta 2d8+1.

## Non verificato
- Nessun test in browser (non richiesto dal brief).
- Scelta di non applicare Enfeebled al danno della forma: il testo dice «penalties» in generale ma il danno della forma non usa il modificatore di Forza; se il coordinatore preferisce applicarlo, è una riga (`damageAddend` con `getDamagePenaltyParts`).
- Altre fonti già nel danno non tracciate come bonus tipizzato (es. furia, privilegi di classe): non sono in `character.buffs` e restano fuori; l'elenco dei bonus già presenti copre solo i buff e la runa di potenza.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato hook: `cat >> src/utils/x.test.ts <<EOF` → Edit con ancora univoca (già in LEZIONI B5; l'hook ha bloccato correttamente al primo tentativo, nessuna riga nuova).
- Candidato strumento: tutti i punti che chiamano `applyArmedModifiers`/`applyArmedToFormula` con `[]` (impulsi, incantesimi: `GlobalDiceDisplay.tsx` righe di `impulse-attack`, `spell-attack`, `spell-damage`, `spell-healing`) hanno lo stesso difetto potenziale → un test di scansione/lint che segnali `[]` come argomento `existing` dove il valore già contiene buff tipizzati.
