# Revisione PR #584: fix QA n254, GM e bestiario

- Commit 31392d7a4 e 268fe1691 su `lavoro/migliorie-6`.
- Merge pulito sulla base attuale (tree 8eb278a5b).
- Revisione in sola lettura: niente test e niente browser.

## Esito

**0 alte, 0 medie, 0 basse.**

## Verifiche

### stripTrailingAbilityName (`trailingAbilityName.ts`)

- **Testo uguale al nome:** restituisce `''` e `GMMonsterStatBlock.tsx:1058-1066` non disegna il paragrafo (`shownText &&`).
- **Nome con valore («Telepatia 1,5 km», «Rigenerazione 30 (…)»):** `TRAILING_VALUE` toglie il valore dal nome solo per il confronto. Il valore resta nell'intestazione della capacità, e il resto del testo («(Aura, Magico)», «15 m») rimane.
- **Lunghezze nel confronto:** il confronto usa `flat()` (minuscole, trattini → spazi). La sostituzione conserva la lunghezza, quindi `trimmed.slice(...)` resta allineato. Spazi doppi nel testo fanno fallire `endsWith` senza tagliare niente.
- **Falsi tagli:** se il nome compare ma non segue una fine frase o un numero, il testo resta («Poi usa la sua Congrega.», «Squarciare con gli Artigli»).
- **«Effetto: <Nome>»:** ho applicato `EFFECT_LABEL` a tutti i testi `en` e `it` di `src/data/i18n/creatures-*`.
  - Le corrispondenze sono 104 (52 coppie en/it) e sono tutte etichette di effetto, per esempio «Effetto: Fetore», «Effetto: Frenesia Lunare» e «Effetto: Frecce Riflettenti (Penalità)».
  - Nessuna è una frase vera. Una frase con il due punti e la minuscola resta (c'è un test).
- **Antimagia del Golem:** tolta anche senza punteggiatura, grazie a `ALWAYS_NOISE`.

### Chiavi delle traduzioni, guardie orphans, cleanCreatureText

- La modifica tocca solo quello che si vede a schermo. `stripTrailingAbilityName` ha un solo chiamante (`GMMonsterStatBlock.tsx:1058`).
- `cleanCreatureText` (`foundryCreatureToGMMonster.ts:45`) e i test `*.orphans.test.ts` non sono toccati.
- In `l28.it.json` e `l32.it.json` (Skarja, Myrna Rath) cambia solo il campo `it`, con il punto prima di «Tiro salvezza». Il campo `en`, che è la chiave, è identico.

### Glossario: costo non ripetuto

`withoutStatedCost` toglie «1 azione. » / «1 action. » solo se la spiegazione inizia con il costo già scritto accanto al nome (`gm.one`, `gm.two`, `gm.three`, `gm.reaction`). Per Stritolare Superiore la spiegazione ora inizia con «Come Stritolare…».

«Azione gratuita:», con i due punti, non viene toccata. Va bene così, perché lì il testo è diverso.

### Congrega

- Il campo `coven` viene scritto dalla conversione (`foundryCreatureToGMMonster.ts:320`, voce «Coven Spells») e conservato da `cleanGMMonster` (`gmMonsterStorage.ts:73`).
- Il titolo diventa «Incantesimi occulti innati (congrega)» (`monsterDisplay.ts:67`), con le chiavi `gm.spellcasting.coven` in it ed en.
- Le regole Firestore non elencano i campi dei mostri, quindi il campo nuovo non viene rifiutato.
- Le copie già salvate nel bestiario non hanno il campo: il delegato lo dichiara.

### it.ts

- **Condizioni maiuscole nelle chiavi `gm.*` / `gmCheat.*`:** Non Individuato, Afferrati, Occultato, Nascosto, Rotta. Sono tutte condizioni vere.
- **Guardia estesa:** `condizioniMaiuscoleUi.test.ts` copre ora `gm.*` e `gmCheat.*`, con una lista chiusa minima («PNG non ostile», cioè indole e non atteggiamento).
- **Tiri salvezza:** «sulla Tempra / sui Riflessi / sulla Volontà» → «su …» in 12 stringhe, con una guardia sul dizionario.

### CSS

- `mobile-character-sheet.css:625` sta dentro `@media (max-width: 767px)`, quindi il desktop non cambia.
- Il selettore `:not(:has(> a ~ b ~ c ~ d ~ e ~ f))` vale fino a 5 risultati, come dichiarato.
- Non è misurato nel browser: il delegato lo dichiara.

## «CD su Volontà»

Prendo atto della decisione dell'utente: la forma giusta è «CD su Volontà», quindi il mio B1 della #582 era sbagliato e va ritirato.

L'uniformazione in `it.ts` non è ancora pushata: il branch remoto è ancora 268fe1691. In `it.ts` restano 9 «CD di Tempra/Riflessi/Volontà» (4 Tempra, 4 Riflessi, 1 Volontà). La rivedrò quando arriva.

## RIEPILOGO

| Gravità | Numero |
|---|---|
| Alte | 0 |
| Medie | 0 |
| Basse | 0 |

- **Nome ripetuto e «Effetto:»:** corretti. 104 su 104 corrispondenze sono etichette vere, senza frasi tagliate. Chiavi delle traduzioni, `cleanCreatureText` e guardie orphans sono intatti.
- **Altre correzioni:** condizioni maiuscole in `gm.*`, «su» nei tiri salvezza, congrega, punto di Skarja, costo non ripetuto e CSS a 375 sono a posto.
- **Da rivedere quando arriva:** l'uniformazione a «CD su».
