# Revisione PR #579, secondo giro — atteggiamenti

Intervallo b02da482e..d91888511 (commit 557a46461 docs, d91888511 talenti). Base lavoro/migliorie-6 6075f6aa5, merge pulito (tree 34f36b505c3d…).

## Verifiche
- **Diff**: su tutte le 6485 descrizioni, una volta sostituito «sfavorevole/i» con «scortese/i», base e punta coincidono a meno delle maiuscole: 0 violazioni; chiavi e sezione dei nomi invariate.
- **Scortese**: Unfriendly = «Scortese» in `translations.ts:4355`; gli 11 «sfavorevole» cambiati sono tutti l'atteggiamento. Resta «condizioni sfavorevoli» (Peyf3L7c9esRTsgR, meteo): corretto.
- **Criterio del coordinatore** (maiuscolo per lo stato o il cambio di atteggiamento, minuscolo negli usi descrittivi): i 9 punti di M1 del primo giro sono tutti maiuscoli. Una scansione di tutte le descrizioni, cercando gli atteggiamenti minuscoli vicino a «atteggiamento / confronti / Richiesta / Fare Impressione / Diplomazia», non trova nulla. Minuscoli rimasti: solo «è disponibile per l'uso» (WAx7RABHDvVVcRI8, TNpoEG0cUEAuSju7), giusti.
- **Test**: `ATTITUDE_FEATS` è una lista chiusa di 22 id, con regex sulle sei forme. Gli usi comuni in quei talenti sono elencati in `ATTITUDE_COMMON`, a lista esatta. Copre solo i talenti elencati, scelta dichiarata nel commento: va bene come guardia di regressione.
- «più Amichevoli del normale» (talento del famiglio): è al limite, ma vuol dire «non migliora l'atteggiamento», quindi il maiuscolo regge.

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna (M1 del primo giro chiusa).

### Basse (dal primo giro, ancora aperte: il commit non le tocca)
- **B1** `feats.it.json` `lmAuoHPxzQdaSUmN` (Cartwheel Dodge): «o Sovraccarico» traduce «overburdened», che non è una condizione e ripete Encumbered. Riformulare, es. «o oltre il limite di Ingombro».
- **B2** `vcfeHDoaWEZtEcfz` (Distracting Shadows): «rimanere nascosto» → «Nascosto»; togliere l'id da EXCEPTIONS `condizioniMaiuscole.feats.test.ts:60`.
- **B3** `5npovgLMUlvtot2J` (Wrestler Dedication): «non sei sovraccarico» (unencumbered) → «Sovraccarico»; togliere l'id da EXCEPTIONS `condizioniMaiuscole.feats.test.ts:70`.

## RIEPILOGO
0 alte, 0 medie, 3 basse (B1-B3 del primo giro, non ancora corrette). Atteggiamenti e «Scortese» corretti, diff verificato, merge pulito.
