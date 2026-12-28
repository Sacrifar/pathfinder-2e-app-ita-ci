# Revisione PR #640, delta dopo l'unione della base: `1a77ed039` → `fe3729c47`

Il delta comprende:
- il merge `0ba8186a3`, che unisce `origin/lavoro/migliorie-6` con Rianimatore #642 e Sacred Spells;
- il commit `fe3729c47` (test `signatureSpellGrants.test.ts` e report del delegato).

Ho rivisto solo le risoluzioni del merge (`git show --cc`) e il test nuovo.

**Esito: 0 alte, 0 medie, 1 bassa.**

## Rilievi

### B1 (bassa): `warnings()` toglie i distintivi gratuiti al livello attuale, ma conta i posti al livello 20
`src/utils/signatureSpellRules.ts`, funzione `warnings`:
```ts
const grown = { ...character, level: 20 };
return conflictsOf(candidatesOf(character, countedChoices(character), ALL_RANKS), placesOf(grown, ALL_RANKS));
```
`countedChoices` passa da `getCountedSignatureSpells` (`isReanimatorSignature` → `hasReanimatorFeat` → `getEffectiveFeats`) e da `isSacredSignature` (`sacredFeat` → `getEffectiveFeats`). Entrambi dipendono dal livello. I posti invece si contano su `grown`, cioè con i talenti presi più in alto, come dice il commento: «chiedono di togliere solo ciò che è di troppo anche risalendo di livello». Le scelte gratuite usano il livello attuale, i posti il livello 20: i due lati non sono allineati.

I distintivi si hanno dal 3° livello (revisione 640), quindi il caso richiede un talento preso a uno slot sopra il 3°.

Caso concreto (stesso scenario del test nuovo):
1. Stregone di livello 8 con Evoca Non Morto spuntato. Reanimator Dedication è preso allo slot di 6° (una dedica si può prendere a qualunque slot di archetipo successivo).
2. Preso il talento, la firma diventa gratuita e il giocatore spunta Paura (rango 1). Lo stato è pulito, come prova il test.
3. In modalità builder scende al livello 3 o 4. Il talento è sopra il livello, quindi Evoca Non Morto torna a contare. Gli avvisi considerano tutti i ranghi e i posti del livello 20: due candidati di rango 1 per un solo posto di rango 1. Compare l'avviso «togline uno», anche se risalendo al 6 tutto torna a posto.

Lo stesso vale, più facilmente, per Sacred Spells (talento di 4°): scendendo al 3 con il sacro già spuntato e il suo rango occupato da un'altra scelta. Che il badge del livello più basso mostri un posto in più è corretto, perché vale il livello attuale. È sbagliato solo l'avviso che chiede di togliere: va contro l'invariante del builder («scendere di livello non fa togliere scelte»).

**Correzione proposta:** in `warnings` calcolare le scelte che contano sulla stessa scheda dei posti:
```ts
return conflictsOf(candidatesOf(character, countedChoices(grown), ALL_RANKS), placesOf(grown, ALL_RANKS));
```
`isReanimatorSignature` e `isSacredSignature` leggono `knownSpells`, `itemGrantedSpells`, `choiceMap` e la classe, che `grown` non cambia. Quindi la sola differenza è che i talenti presi più in alto valgono.

Test proposto in `signatureSpellGrants.test.ts`:
- partire dalla scheda del primo caso dopo `toggleSignatureSpellOf(c, other)`;
- portarla a `level: 3`, con il talento salvato a `level: 6` (il caso del test usa il 2, che a livello 3 resta attivo);
- controllare che `getSignatureSpellState(...).conflicts` sia `[]`.

Oggi il test va rosso e con la correzione diventa verde.

## Cosa ho controllato (a posto)
- **`current()` e `getSignatureRefusal`** usano `countedChoices`: le firme del Rianimatore (dedotte, anche se già spuntate) e il sacro scelto non occupano posti. La casella resta bloccata sulla firma del Rianimatore (`isReanimatorGrant` in `SpellRow`), quindi non si può togliere né rispuntare da lì.
- **Coordinamento con la #642.** `canAddSignatureSpellOfRank` e `applyUltimatePolymathEffects` non hanno più riferimenti in `src`: la nota della mia revisione 640 è chiusa. `characterRecalculator` resta senza Ultimate Polymath scritto, che ora è ricavato in `isSignatureSpell`, e tiene `applyReanimatorRitual` dalla base.
- **`SpellRow`.** La risoluzione tiene sia `!isFixedSignature` (base) sia `!hasUltimatePolymath(character)` (#640). Il titolo usa `isReanimatorGrant` e, per il rifiuto, la chiave di `getSignatureRefusal`. Un solo dettaglio: `?(t(` senza spazio dopo `?`, che è estetica e non un rilievo.
- **`availableRanks`.** Ora include i ranghi di Master Summoner (`getSummoningSlotRanks`, < 10), come `getAvailableSpellRanks`: un rango con il solo slot d'evocazione resta un rango a cui si ha accesso. Il delegato lo dichiara senza test dedicato. È coerente con la regola («each spell rank you have access to»), ma va nella riga del browser qui sotto.
- **`qaFixtures.ts`, `MAPPA-APP.md`.** Risoluzioni che tengono entrambe le parti (`QA_SPECS_J` + SACRED, EVOCATORE, RIANIMATORE; le righe distintivi, innalzamento, Master Summoner e Rianimatore).
- **Test nuovo.**
  - Primo caso: Reanimator già spuntato, poi `getSignatureRefusal(other)` null e toggle, con controprova senza talento (`'rank'`).
  - Secondo caso: Sacred Spells con `choiceMap.sacredSpell0`.
  - Va bene così; manca solo il caso della discesa di livello (B1).

## Comandi eseguiti
- `git show --cc 0ba8186a3`, `git show fe3729c47` e `git show fe3729c47:<file>` per `signatureSpellRules.ts`, `reanimatorFeats.ts` e `sacredSpells.ts`; `git grep` delle funzioni tolte. Tutto in sola lettura.
- Nessun test lanciato (revisione in sola lettura).

## Da ricontrollare nel browser
1. Fixture REA1 (Stregone Rianimatore di livello 8): Evoca Non Morto distintivo con casella bloccata; un altro incantesimo di 1° rango si può spuntare; badge senza Evoca Non Morto nel conteggio.
2. SS1 o SS3 (Sacred Spells preso al 4°), con un altro incantesimo spuntato nel rango del sacro e la scheda portata al livello 3 in modalità builder: oggi compare l'avviso di conflitto (B1), dopo la correzione nessun avviso. Lo stesso vale per REA1 se la dedica è salvata a uno slot sopra il 3°.
3. SS1 o SS3 (Sacred Spells, beneficio distintivo): il sacro scelto è distintivo e non occupa il suo rango.
4. EVF2 (Master Summoner, livello 7): il rango del solo slot d'evocazione accetta un distintivo.

---

## Delta `fe3729c47` → `9c34802e0`: correzione di B1

**Esito: 0 alte, 0 medie, 0 basse. B1 è chiusa.**

- **`signatureSpellRules.ts`, `warnings()`.** Ora usa `countedChoices(grown)`, cioè scelte e posti calcolati sulla stessa scheda al livello 20. Il commento spiega il perché. `current()` e `getSignatureRefusal` restano al livello attuale, quindi il badge e la casella del livello basso contano ancora la firma come scelta normale. È giusto, perché lì il talento non c'è.
  - `grown` cambia solo `level`. `isReanimatorSignature` e `isSacredSignature` leggono repertorio, `itemGrantedSpells`, `choiceMap` e classe come prima: l'unica differenza è che i talenti presi più in alto valgono.
- **Test nuovo** «scendendo sotto il livello del talento non si chiede di togliere nulla». Usa uno Stregone di 3° (distintivi già attivi) con Sacred Spells salvato al 6° e Reanimator Dedication al 4°, entrambi sopra il livello. L'incantesimo dato e Paura sono entrambi di 1° rango, spuntati e in repertorio, e il test si aspetta `conflicts` uguale a `[]`.
  - Senza la correzione: due candidati per l'unico posto di 1° rango (lo Stregone non ha l'espansione), quindi il test è rosso.
  - Il delegato l'ha visto rosso sul primo caso. Il ciclo si ferma lì, per cui il caso del Rianimatore non è stato visto rosso da solo; passa però dallo stesso ramo di `countedChoices`, quindi non è un rilievo.
- **Il parametro `level = 5` di `sorcerer()`** lascia invariati i due casi esistenti.

### Comandi eseguiti
- `git show 9c34802e0`, in sola lettura. Nessun test lanciato: mi baso sull'esito del delegato (6 file dell'area con 113 verdi, `tsc -b` ed eslint puliti).

### Da ricontrollare nel browser
- Riga 2 qui sopra: dopo la correzione, nessun avviso scendendo al 3.
