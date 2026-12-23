# SF2 audit toggle — report

Branch `lavoro/sf2-audit-toggle` (da `lavoro/seguiti-finali-2`). Strumento (test), nessun fix dei talenti.

## Esito

Nuovo test [src/utils/situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts) (suite principale, ~4 s, 8 test verdi). Per ogni talento di `getFeats()` con una regola `RollOption` `toggleable: true` costruisce un personaggio di livello 20 col solo talento (classe e ascendenza dai tratti del talento, altrimenti Guerriero) e controlla che l'opzione compaia nel pannello situazionale: come **gruppo** di `collectSituationalEffects` (`group.toggle === option`) oppure come **scelta** di `listFeatDailyPicks` (opzioni con `suboptions`). Se la RollOption esiste solo con uno stato del pannello (predicato `self:effect:rage` di Guard's Fury, `disabledIf` `not self:effect:tiger-stance`) lo stato viene acceso con `setSituationToggle`, come fa il pannello.

- Un talento nuovo con una spunta senza posto nel pannello e fuori da `KNOWN_MISSING` → rosso (il messaggio elenca `talento|opzione`).
- Una riga di `KNOWN_MISSING` che ora è coperta → rosso (si toglie, l'elenco non invecchia).
- Formato del motivo controllato: `da implementare (alta|media|bassa): …` oppure `eccezione: …`.
- Prova richiesta: tolto il gruppo `guards-fury-adjacent` (condizione `false &&` in `situationalEffects.ts`, poi ripristinata) il test diventa rosso con `guard's-fury|guards-fury-adjacent`. Nel file anche un test fisso che lo prova con un `collect` sostitutivo (senza toccare il sorgente).
- `TOGGLE_AUDIT_OUT=<file>` fa scrivere al test le righe in JSON (serve a rigenerare l'elenco).

## Numeri

523 spunte `toggleable: true` in 505 talenti. 257 coperte (gruppo o scelta). **266 senza posto**, tutte in `KNOWN_MISSING`:

| classe | n |
|---|---|
| eccezione: gestito altrove (il talento o l'opzione compaiono in un modulo di classe: swashbuckler, druido, bardo, necromante, oracolo, chierico, campione, inventore…) | 100 |
| eccezione: toggle condizionato (`disabledIf`/predicato su armatura, un altro talento, tratti: il test non riproduce lo stato, verifica a mano) | 34 |
| **da implementare** | **132** |
| — alta (regole numeriche DamageDice/FlatModifier/Resistance/velocità/taglia sotto l'opzione, nessun gruppo) | 20 |
| — media (EphemeralEffect, ActiveEffectLike, AdjustModifier, DamageAlteration, AdjustStrike, RollTwice…) | 15 |
| — bassa | 97 |

Escluse per decisione utente: le 13 spunte `toggleable: 'totm'` (bersaglio del momento: restano descrittive o spunta sul tiro).

La classe «bassa» è quasi tutta (75) la famiglia delle scelte al lancio/azione (`spellshape`, `spell-trickster`, `spell-shift`, `alternate-amp`, `finisher`, `unstable-state`…) dei talenti per cui nessuna barra o modale le legge; gli altri: 8+1 solo `ItemAlteration`, 6 solo `Note`, 4 opzione non letta da nessuna regola, 3 solo luce/icone del token.

## Primi 10 «da implementare» per impatto (alta; livello basso e diffusione)

Ordine mio, a stima: numeri che cambiano tiri comuni, talenti di livello basso o condivisi.

1. `united-assault|united-assault` (talento di classe condiviso, L2): +1 circostanza al danno degli Strike, `AdjustModifier` che lo porta a 1-4 secondo la scelta; ha suboptions ma nessuna scelta/gruppo.
2. `tiger-slash|tiger-slash` (Monaco L6, con Tiger Stance): `DamageDice` + `FlatModifier` sul selettore `tiger-claw-damage`, non letto.
3. `rune-ward|rune-ward` (Runista L1): +1 circostanza a CA e tiri salvezza contro incantesimi; il predicato `item:type:spell` non si valuta senza contesto e l'effetto cade.
4. `agile-shield-grip|agile-shield-grip` (L1): `DamageDice` + `ItemAlteration` dello scudo.
5. `twitchy|twitchy-initiative` (Goblin L1): bonus all'iniziativa che sale a +4 (`AdjustModifier`).
6. `dragon-roar|dragon-roar` (L6): `FlatModifier` sotto l'opzione.
7. `cutthroat-grapple|cutthroat-grapple` (Ladro L16): 1d6 sanguinamento persistente (`DamageDice` con `category: persistent`, non offerto).
8. `aerial-piledriver|aerial-piledriver` (L10), `goring-charge|goring-charge` (Minotauro L9, selettore `horns-damage`), `blazing-talon-surge`, `stasian-smash`, `culvert's-collapse`, `feverish-enzymes`, `artokus's-fire`: `DamageDice` (selettori di colpo o danno persistente che il pannello non legge).
9. `battle-scars|self:battle-scars` (Hellbreaker L10): resistenza `custom` con `definition` (floor(livello/2)) contro contundente/tagliente; la regola non ha un `predicate`, quindi non genera gruppo.
10. `ironblood-surge|ironblood-surge` (L14): `FlatModifier` + `Resistance` (anche condizionata da `disabledIf`, verificare).

Seguono: `inhale,-exhale!`, `agile-hand|spell-trickster`, `jotun's-heart|jotuns-heart-reach` (taglia/portata), `celestial-rebirth`. Elenco completo con la riga di ognuno in `KNOWN_MISSING`.

## Limiti (da dire a chi usa l'elenco)

- «Gestito altrove» è una **prova indiziaria**: lo slug del talento o l'opzione compaiono in un modulo fuori dal pannello (non in tutta la logica: per una spunta di Spellshape non dice che il modulo la applichi). Non è una verifica di correttezza.
- Le 34 spunte condizionate (armatura, talento padre, tratti) non sono verificabili qui: il test non sa creare lo stato.
- Coperti solo i talenti (`getFeats()`); non patrimoni, privilegi di classe, effetti, oggetti.
- Il classificatore di gravità e le eccezioni sono euristiche scritte nei motivi: se un buco «bassa» si rivela reale (es. Spellshape di Stregone/Mago senza barra), va riclassificato a mano nella riga.

## Controlli

- `npx vitest run src/utils/situationalToggleCoverage.audit.test.ts`: 8/8 verdi.
- `npx tsc -b`, `npx eslint` sul file: puliti.
- `check:delegato`: vedi sotto.

## Lezione nuova
Nessuna.
