# Lotto K2: ricalcolo e regole dei talenti (D2, D3, D6)

## Esito
Fatto (D2, D3, D6 risolti). Branch `claude/lotto-k2-regole-524a1b`, PR in bozza verso `lavoro/migliorie-6`. Non è stato spezzato: i tre debiti toccano due file di ricalcolo (`recalcModifiers.ts`, `strikeData.ts`) più l'errata dei dati.

## File e comportamento
- `src/utils/strikeData.ts` (D6): `withStanceRunes` ora risolve sempre le rune di ogni Colpo della postura (`resolveUnarmedRunes`, poi `withVirtualRunes` solo se una ItemAlteration le alza) e marca `runesResolved: true`, come il ramo normale. Numeri invariati (a valle la seconda risoluzione era identica).
- `src/utils/recalcModifiers.ts` (D2): `processFeatFlatModifiers` legge `getActiveRules(character, ['FlatModifier'])` (secondo argomento opzionale, per i test), scarta le regole di aura (le legge il ramo delle aure) e usa `selections` per il valore e `factsForRule` (`entryChoiceOptions`) per il predicato. Un valore testuale non risolvibile (scelta non fatta) ora non dà buff: prima il testo grezzo finiva come `bonus` del buff (difetto latente, mai visto nei dati con i predicati che passano).
- `src/utils/recalcModifiers.ts` (D3): senza `type` (o `untyped`) il default è «senza tipo» (`penalty`, il genere che si cumula) per talenti, aure, gear e privilegi. Untrained Improvisation resta senza tipo per lo stesso motivo (non più eccezione per sorgente, `proficiency` degli altri talenti resta `circumstance`, B10 invariato).
- `src/data/errataSystem.ts` + `pf2e-loader.ts` (D3): `withDefaultType` in `FEAT_RULE_SHAPE_FIXES` (Body Shield, Mighty Bulwark, Chemical Trail, Crown of the Saumen Kar, Monumental Maestro = circostanza) e `fixKnownGearRuleTypes` (Everair Mask ×4, Token of Salt and Earth, Bands of Force ×3 = oggetto; Trusty Helmet = circostanza). Il testo di ciascuno nomina quel tipo che il dato Foundry omette: numeri invariati.
- `docs/MAPPA-APP.md`: D2, D3, D6 segnati risolti; B7 e §«Tipo di default» aggiornati; B10 invariato (Pathfinder Agent / Martial Experience restano `circumstance`).

## Regola sul cumulo (checklist 11)
Player Core (Playing the Game, «Bonuses and Penalties»): «Unlike bonuses, penalties can also be untyped, in which case they won't be classified as "circumstance," "item," or "status." Unlike other penalties, you always add all your untyped penalties together rather than simply taking the worst one.» Il glossario: «untyped penalty: a penalty that doesn't list a type and is cumulative with other untyped penalties». Il manuale parla solo di penalità senza tipo; per i bonus senza tipo seguo Foundry (si sommano), come già faceva la scheda per gli effetti.

## Bonus il cui cumulo cambia (checklist 13)
Cercati: tutte le regole FlatModifier senza `type` di talenti, oggetti e privilegi (158 righe, di cui la parte che diventa un buff su selettori non di velocità/PF/danno: scansione con toggle accesi). Una riga per caso che cambia:
1. **Barbarian Dedication**, AC −1 in Furia. Frase: «While raging, you take a –1 penalty to AC.» (nessun tipo). Era circostanza (non si sommava a una penalità di circostanza, p. es. −2); ora si somma (−3). Test: `flatModifierDefaultType.test.ts` › «Barbarian Dedication e Guard's Fury…» e «sulla CA mostrata…».
2. **Guard's Fury**, AC −1 in Furia. Frase: «While raging, you take a –1 penalty to AC.» Stesso caso, stesso test.
3. **Desperate Wrath**, AC −1 e TS −1 (regola `untyped` esplicita nel dato). Frase: «a –1 penalty to AC, and a –1 penalty to saves». Era circostanza. Test: «Desperate Wrath (`untyped` esplicito)».
4. **Triangle Shot**, −2 ai Colpi a distanza. Frase: «you take an additional –2 penalty». Era circostanza. Nessun test dedicato (il buff nasce con il toggle del talento; il default è lo stesso dei casi 1-3).
5. **Cross the Final Horizon**, −2 ai Colpi. Frase: «each at a –2 penalty». Come il 4.
6. **Armor of the Holy Warrior** (oggetto, aggiunto dalla revisione), TS +1 (FlatModifier `saving-throw` senza tipo, via `addFlatModifierBuffs`). Frase: «your item bonus from the greater resilient rune increases from +2 to +3». Era `item` (si fondeva con l'oggetto +2 della runa: restava +2, sbagliato); ora senza tipo si somma: +3. Test: `flatModifierTypeErrata.test.ts` › «Armor of the Holy Warrior…» (+1 rispetto alla stessa armatura con le stesse rune; con il default `item` sarebbe 0).
7. **Untrained Improvisation** (B7): invariato, già senza tipo.
Penalità di Double Slice, Double Shot, Dual Finisher, Bullet Split, Cornered Animal, Hamstringing Strike, Impossible Volley, Diverse Lore, Underhanded Assault, Agile Hand e Infinite Blades: testo «penalty» senza tipo; non diventano buff sempre accesi (predicati di azione o di tiro: modificatori opzionali), nessun cambio di numero sulla scheda.
Ereditarietà (errata `fixKnownHeritageRuleTypes`, tipo scritto = circostanza, nessun cambio): Ascetic Tanuki «+2 circumstance bonus to Perception checks» (cercare cibo), Deny the Traitor's Rebirth «+1 circumstance bonus to Perception checks», Waxing Moon Sarangay «+2 circumstance bonus to Athletics checks». Gourd Leshy («The DC of checks to Steal … increases by 4», `perception-dc`): il testo non nomina un tipo, resta senza tipo. Test: `flatModifierTypeErrata.test.ts`.
Mantenuti con il tipo del testo (errata, nessun cambio): Body Shield «+2 circumstance bonus to AC», Mighty Bulwark (bonus del tratto bulwark, circostanza), Chemical Trail «+1 circumstance bonus», Crown of the Saumen Kar «+1 circumstance bonus to Stealth», Monumental Maestro «+2 circumstance bonus», Everair Mask «+1 item bonus to Fortitude», Token of Salt and Earth «+1 item bonus to Stealth», Trusty Helmet «+1 circumstance bonus to your AC». Bands of Force (Athletics +14 = totale fisso dell'attivazione, non un bonus): `item` come prima.
Nessun bonus senza tipo cambia verso l'alto: Sun Sight («+2 bonus to Perception checks that involve sight», senza tipo nel testo) resta senza tipo nel dato; il suo ramo è un tiro opzionale, non un buff.
Con gli effetti degli speed (Fleet, Swift, ecc.) il buff `speed` cambia tipo ma `recalculateSpeed` non legge i buff derivati: nessun effetto.

## Comandi eseguiti (con risultato)
- Snapshot dei buff di ogni talento con FlatModifier o Aura (anche con tutti i toggle del talento accesi) e di 7 fixture, prima e dopo il refactoring D2: nessuna differenza (file temporaneo, tolto).
- Test mirati (maxForks=2): `strikeStanceRunes`, `strikeResolvedRunes`, `strikeAlterationRunes`, `grantedUnarmedStrikes`, `featFlatModifierReader`, `flatModifierDefaultType`, tutti i `*.test.ts` che nominano `processFeatFlatModifiers`, `processEquipmentBonuses`, `processClassFeatureFlatModifiers` o i talenti/oggetti toccati (19 file, 311 test verdi), e 29 file di ricalcolo/regole/Colpi (331 test verdi).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (avvisi già presenti).
- `npm run test:guardie` (dopo il merge di `lavoro/migliorie-6`): primo giro rosso solo su `qaFixtures.test.ts` (6 test, 3 fixture: Q08, Q19b, QFA-02), perché il buff `speed` di Swift e Fleet salvato nelle fixture cambia tipo da `circumstance` a `penalty` (D3; la velocità non legge quei buff, nessun numero cambia). Fixture rigenerate con `QA_FIXTURES_WRITE=1` (3 righe cambiate, nient'altro); `qaFixtures.test.ts` verde (1610 test). Gli altri 36 file delle guardie, la config audit e la config isolata erano verdi. Secondo giro delle guardie: tutto verde (37 file / 3183 test, audit 8 file / 74 test, isolata 1 file / 2 test).

## Checklist
1. Test rosso prima del fix: parziale. Rosso visto: `featFlatModifierReader` › «il valore da scelta…» (il testo grezzo finiva come bonus). Gli altri test (D6, D3) sono nati insieme al codice e non sono stati visti rossi con il codice vecchio.
2. Stringhe EN/IT: n.a. (nessun testo nuovo).
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: sì, `getFeatById(source.id)` risolve entrambi; la scansione ha usato `rawId`.
5. Livello: invariato (`getActiveRules` salta i talenti sopra il livello; lo snapshot usa il 20°).
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, nessun campo nuovo salvato.
8. Desktop e mobile: n.a. (nessuna UI).
9. Doppia applicazione: sì, le regole di aura sono lette solo dal ramo delle aure (test dedicato).
10. Il report dice quello che fa il codice: sì, i casi vengono dalla scansione e dai test.
11. Regola dal manuale: sì (sezione «Regola sul cumulo»).
12. Advisor: n.a. (non consultato in questa sessione).
13. Estensione ad altri oggetti: sì (elenco sopra, uno per caso).
14. Test di tutta l'area: sì (grep dei nomi e dei moduli toccati, tutti verdi).

## Test visti rossi prima del fix
- `featFlatModifierReader.test.ts` › «il valore da scelta usa le selections del talento; senza scelta nessun bonus».
- Gli altri non visti rossi: nati dopo il codice, con lo snapshot D2 che prova l'invarianza.

## Non verificato
- Suite completa, `test:isolated`, audit degli effetti, `test:guardie` (coordinatore).
- Un cambio di numero reale al tavolo per Triangle Shot / Cross the Final Horizon (non c'è un test sul tiro).
- Una scheda salvata con la Furia attiva e Barbarian Dedication mostra ora una CA più bassa di 1 solo se ha anche un'altra penalità di circostanza alla CA.
- Con un `activeToggles` che contiene la chiave manuale di una regola (conferma manuale dal pannello) `getActiveRules` toglie il predicato: ora vale anche per i talenti (prima no); non c'è un caso in cui ne cambi il numero oggi, ma è un cambiamento di lettore.

## Da ricontrollare nel browser
Nessuna schermata tocca la UI. A tavolo: Barbaro con Furia accesa e Colto alla sprovvista mostra la CA −3 rispetto alla base.

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna.
