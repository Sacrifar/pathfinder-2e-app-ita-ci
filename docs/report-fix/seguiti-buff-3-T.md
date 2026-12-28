# Seguiti buff 3, lotto T: condizioni

Branch: `claude/buff3-t-8c6b48` (da `fix/seguiti-buff-3`, 9aa2f01d). Esito: 3 punti su 3 chiusi.

## Punto 1: Privo di sensi tolto, Prono resta — CHIUSO
- Regola dai dati (`src/data/pf2e/conditions/unconscious.json`): il GrantItem di Prone ha `onDeleteActions: { grantee: "restrict", granter: "detach" }`; Blinded ha solo `grantee: restrict`, Off-Guard è `inMemoryOnly`. Quindi alla rimozione del concedente spariscono Accecato e Impreparato, Prono resta.
- Causa: le condizioni concesse non sono mai in `character.conditions` (le espande `withGrantedConditions` a ogni calcolo), e `handleRemoveCondition` toglieva solo l'id.
- Fix: il loader legge `onDeleteActions.granter === 'detach'` in un nuovo campo `LoadedCondition.grantsDetached` (`pf2e-loader.ts`, solo parte condizioni). Nuova `removeConditionWithGrants(conditions, id)` in `conditionModifiers.ts`: toglie la condizione e, per le concesse "detach" (anche transitive: Morente → Privo di sensi → Prono), aggiunge una voce esplicita, salvo che sia già presente o ancora concessa da un'altra condizione rimasta. Id assente: lista invariata (stesso riferimento).
- **File fuori elenco toccato (1 riga + import)**: `src/components/desktop/DesktopCharacterLayout.tsx`, `handleRemoveCondition` ora chiama `removeConditionWithGrants`. Era l'unico punto di rimozione dell'interfaccia (usato dalle due istanze di `ActiveConditions`); senza questo il fix non arriva all'utente. Da confermare dal coordinatore.
- Prove (`conditionModifiers.test.ts`, describe "condizioni concesse e rimozione"): Privo di sensi tolto → solo `prone`, CA −2, attacco −2, Percezione 0; Prono già presente → nessun duplicato; Morente tolto → `prone`; Morente tolto con Privo di sensi esplicito → nessuna voce in più; Prono tolto → Impreparato concesso sparisce, nulla si aggiunge; solo `unconscious` ha `grantsDetached` nei dati reali.

## Punto 2: condizioni concesse visibili — CHIUSO
- `getGrantedConditions(active)` (esportata, ora base anche di `withGrantedConditions`, comportamento dei calcoli invariato) restituisce le concesse con lo slug del concedente.
- `ActiveConditions.tsx`: una card `active-effect-card condition granted-condition` per ogni concessa, testo `t('condition.grantedBy')` = "Prono (da Privo di Sensi)" / "Prone (from Unconscious)", senza pulsante X né controlli di valore. Una condizione già presente (es. Prono esplicito) non compare anche come derivata. Nessun CSS nuovo (classi esistenti della card).
- Stringhe: `condition.grantedBy` in `en.ts` e `it.ts`.
- Prove (`ActiveConditions.test.tsx`): in italiano compaiono "Prono/Impreparato/Accecato (da Privo di Sensi)"; 3 card derivate e una sola X; Prono già presente → solo 2 derivate; nessuna condizione → nessuna card.

## Punto 3: `conditionNameTranslations` con chiavi ereditate — CHIUSO
- Nuova `getConditionNameIt(slug)` in `translations.ts`, usata da `ActiveConditions`, `ConditionBrowser` e `getContentNameIt('condition')`.
- `tsconfig` ha `lib: ES2020`: `Object.hasOwn` non ha i tipi, quindi la funzione usa `Object.prototype.hasOwnProperty.call` (stesso controllo, come già in `icons/aliases.ts`).
- In più `conditionNameTranslations` è creato a prototipo nullo: così anche i lettori fuori lotto che lo indicizzano ancora direttamente (`AlchemistModal`, `SituationalEffectsPanel`, `useRollAtomFormatter`, `sourceNameLabel`) non ricevono più funzioni per `toString`/`constructor`. Non li ho toccati.
- Prove: `toString`, `constructor`, `hasOwnProperty`, `__proto__`, `valueOf` → `undefined` sia con la funzione sia con l'indice semplice; `prone`/`unconscious` restano tradotti.

## Comandi
- `npx vitest run src/utils/conditionModifiers.test.ts src/components/desktop/ActiveConditions.test.tsx`: 50 test verdi.
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: 0 errori (3 warning `no-explicit-any` preesistenti in `pf2e-loader.ts`).
- `npm run check:delegato -- --base fix/seguiti-buff-3`: vedi messaggio finale.

## NON verificato
- Suite completa, browser.
- L'ordine delle card: le derivate stanno dopo i chip dell'Oracolo e prima degli effetti della libreria (scelta mia).

## Da ricontrollare nel browser
- Scheda → "+Condiz." → Privo di sensi: compaiono le tre card derivate ("Prono (da Privo di Sensi)"…) senza X; 1440 e 375 px.
- Togliere Privo di sensi con la X: restano "Prono" (con X) e CA −2; Accecato e Impreparato spariscono.
- Aggiungere Morente, poi toglierlo: resta Prono.
