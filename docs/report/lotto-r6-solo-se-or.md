# Lotto R6: «solo se: A, B» con un `or` dice «A o B»

Branch `claude/lotto-r6-solo-se-or` da `origin/lavoro/migliorie-6` (eed19db62).

## Problema
Il pannello situazionale e le spunte del Colpo mostravano le condizioni di un predicato come elenco «solo se: A, B»: al tavolo sembra che servano tutte e due anche quando il predicato ha un `or` (Stonebane: «solo se: Tratto bersaglio: Costrutto, Tratto bersaglio: Terra», ne basta una).

## Cosa è cambiato
- Nuovo modulo foglia `src/utils/rollAtomTree.ts`: il predicato diventa un albero di atomi (`and` / `or`), con la negazione spinta sugli atomi (De Morgan). `collectRollAtoms` (che stava in `situationalEffects.ts`) ora è lì e dà gli stessi atomi di prima, con un'unica differenza voluta: `not`, `nor` e `nand` con un valore che non è una stringa ora portano `not:` su ogni atomo (prima gli atomi uscivano positivi: «né A né B» si leggeva «A, B»). `rollAtomsJoinOf(predicato, keep)` dice se gli atomi ancora mostrati vengono tutti da un solo `or` («or»), da un solo `and` («and») o da un misto/uno solo (nessun connettivo: elenco come prima).
- `situationalEffects.ts`: `SituationalEffect.rollAtomsJoin` (calcolato dopo i filtri che tolgono interruttori e atomi propri) e `OptionalRollModifier.conditionsJoin` (portato dalle due costruzioni delle spunte dal predicato). `weaponOwnRules.ts`: lo stesso per le regole proprie dell'arma (`or` con interruttore proprio = «or»). `persistentStrikeRolls.ts`: il connettivo passa ai pulsanti dei persistenti/schizzo.
- `rollAtomLabel.ts` `formatRollAtoms(atomi, ctx, fonte, join?)`: con `or` / `and` e almeno due etichette: «A o B», «A, B o C» (IT), «A or B» (EN), «A e B» / «A and B». Chiavi nuove `situational.joinOr` / `situational.joinAnd` in `it.ts` e `en.ts` («o», «e», «or», «and»: nessun termine di gioco nuovo).
- `useRollAtomFormatter` accetta il terzo argomento; i punti che mostrano l'etichetta lo passano: `SituationalEffectsPanel.tsx` (righe da confermare e spunte), `OptionalModifierTicks.tsx` (testo e `title`), `PersistentStrikeButtons.tsx`.

## Checklist (1-16)
Rilette tutte; toccano questo lotto:
- **15 Tutte le strade dello stesso dato.** Lettori seguiti fino allo schermo: `rollAtoms` del pannello situazionale (due righe: «non risolti» e spunte del Colpo del pannello), `OptionalModifierTicks` (usato dalla scheda desktop e dal mobile: stesso componente), `PersistentStrikeButtons` (persistenti e schizzo), `weaponOwnRules` (armi con regole proprie, `orOwn`). `adjustModifierRules.ts` unisce i predicati di due regole: nessun connettivo (resta l'elenco di prima, nel report come limite). `defenseDCs.ts` usa `rollAtoms` solo per filtrare, non per il testo. Inglese e italiano nei test.
- **16 Collisioni e doppioni.** Nessuna chiave React o deduplica cambia; la firma di deduplicazione degli effetti (`rollAtoms.join`) non guarda il connettivo (due effetti con gli stessi atomi ma connettivo diverso non esistono nei dati).
- Le altre voci non riguardano (nessun dato di gioco, nessuno storage, nessun testo di creatura).

## Test visti rossi prima del fix
Il test è nuovo e importa un modulo che prima non c'era; il comportamento vecchio è documentato dal caso «senza connettivo resta l'elenco di prima» (stesso output di prima: «A, B») e dalla frase del problema («solo se: Tratto bersaglio: Costrutto, Tratto bersaglio: Terra»). I casi `conditionsJoin === 'or'` (Stonebane) e `'and'` (Voice of the Elements) non esistevano nel codice precedente: prima il campo era assente.

## Test
- `src/utils/r6SoloSeOr.test.ts` (9 test): albero degli atomi (or, and, singolo, or accanto a un atomo tolto, misto, `not`/`nor`/`nand`/doppia negazione), formatter IT/EN (or, and, tre alternative, una sola), **Stonebane** (le due condizioni di bersaglio vengono da un `or` → «o» / «or»), **caso `and` reale dei dati** (Voice of the Elements: azione Fare colpo + bersaglio elementale → «e» / «and»), regole proprie dell'arma.
- `src/components/desktop/SituationalOnlyIfText.test.tsx`: la spunta renderizzata in IT e EN con `or`, con `and` e senza connettivo.

## Verifiche
- `tsc -b` pulito; eslint sui file toccati: nessun errore (solo avvisi react-refresh già presenti).
- vitest (maxForks=2): `r6SoloSeOr` e `SituationalOnlyIfText` 15 verdi. Il resto nel messaggio finale (test pertinenti e `test:guardie`).

## Correzione della revisione di #268: atomi «not:item:…» già decisi dall'arma
- Problema: con `nor`/`nand`/`not` gli atomi ora escono «not:item:…»; `weaponAtomOutcome` dava `unknown` a quelli, quindi `filterConditionsForWeapon` non li toglieva più (Point Blank Stance su un arco corto: «non raffica 20 piedi, non raffica 30…» già decisi dall'arma; stessa strada per Duelist's Challenge e Curse of the Perpetual Storm).
- `src/utils/weaponPredicateFilter.ts`: `weaponAtomOutcome` risponde a `not:item:…` con la negazione della risposta dell'arma (`negate(itemAtomOutcome(atom.slice(4), weapon))`), come per l'atomo positivo; copre anche i vecchi `{ not: "item:…" }`. Un `not:` di atomo non-item resta `unknown`.
- Test (`r6SoloSeOr.test.ts`), **visti rossi senza il fix** (2 test) e verdi con: `weaponAtomOutcome` su `not:item:trait:volley-30` (arco senza raffica = vero, con propulsive = falso, `not:target:…` = sconosciuto); predicato dei dati di Point Blank Stance su un arco corto: nessun atomo di raffica, resta `target:range-increment:1`; con un'arma con raffica la spunta non c'è (`null`).
- Verifiche: tsc/eslint puliti; 49 file pertinenti (anche fighter*, weapon*, situational*) 506 test verdi.

## Non verificato
Browser. Suite completa, audit completo.

## Da ricontrollare nel browser
Un Brawler di Pietra con Stonestrike Stance e Stonebane: sulla spunta del Colpo «+1d6 Flagello di Pietra (solo se: … o …)»; un personaggio con Voice of the Elements: «… e …». Nel pannello situazionale e sulla scheda mobile (375 px) e desktop (1440 px), in italiano e in inglese.
