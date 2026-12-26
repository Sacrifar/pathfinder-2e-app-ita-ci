# Revisione PR #743: condizioni concesse con lo slug (2026-12-13)

Ramo `claude/fix-condizioni-concesse`, punta `b959143fb`, base `5999e7d48`. Report del delegato: `docs/report/fix-condizioni-concesse.md`.

## Esito

**Approvabile.** 0 alte, 0 medie, 0 basse proprie di questa PR. C'è una nota che riguarda la #742: la bassa B1 di `revisione-742.md` ora vale anche per l'Accecato concesso dal mutageno.

## 1. Nessuna condizione applicata due volte

- **Un solo risolutore.** `findConditionData` (`conditionModifiers.ts:147-150`) cerca prima l'`_id` e poi lo slug ricavato dal nome. È la stessa trasformazione di `getConditionSlug` (`:133-141`), quindi i due formati arrivano allo stesso dato.
- **Liste senza doppioni per slug.** Ogni punto che costruisce la lista confronta per slug:
  - `withDerivedConditions` (`own = out.find(c => getConditionSlug(c.id) === derived.id)`, sostituisce, non aggiunge);
  - il ramo dell'Oracolo in `getEffectiveConditions`;
  - `getGrantedConditions` (`seen` di slug).

  Una condizione messa a mano con l'`_id` e la stessa derivata con lo slug restano quindi una voce sola.
- **Nemmeno un doppione residuo potrebbe sommarsi.** Ho controllato tutte le `FlatModifier` di `src/data/pf2e/conditions/*.json`:
  - sono tutte `status` o `circumstance`, e nel calcolo vale la peggiore (`addTypedRulePenalty`);
  - l'unica `untyped` è `all-speeds` -10 dell'Ingombrato, che è una condizione di stato gestita per slug nello `switch`, non dalle regole dei dati.
- **Test di non raddoppio.** I test del delegato coprono Impreparato a mano più concesso, due Proni concessi, Combattimento Acquatico più Impreparato.

## 2. L'attesa riscritta di `stealDeath.test.ts`

- **Regola.** Sul Player Core, condizione Privo di Sensi: «When you gain this condition, you fall prone and drop items…». Svegliarsi o essere curati non toglie Prono. L'attesa nuova (Prono + Ferito 1) è giusta.
- **Formato `_id`.** `removeConditionWithGrants` tratta Prono come «detach» anche con gli `_id`, quindi l'attesa vecchia (solo Ferito) era dovuta al difetto.
- **Variante `_id`.** La variante aggiunta (stesse condizioni con l'`_id`, stesso risultato) chiude la parità fra i due formati.

## 3. Interazione con la #742 (Accecato)

- **Unione simulata.** `git merge-tree ffbbfb4a2 b959143fb`: **nessun conflitto**.
- **Codice unito.** In `calculateConditionPenalties` la riga `findConditionData(active.id)` della #743 e il salto `rule.selector === 'perception' && active.otherPreciseSense` della #742 convivono. Tutte e due le modifiche ad `ActiveConditions.tsx` ci sono (`findConditionData`, `condition.persistentRecoveryAuto`).
- **Ordine dei passi.** `withOtherPreciseSense` gira dopo `withDerivedConditions`, quindi l'Accecato concesso dal Mutageno Pallestesico riceve anche lui la segnalazione.
- **Risultato.** Con le due PR insieme l'Accecato del mutageno è riconosciuto dai dati (prima non lo era), ma il -4 resta tolto grazie all'ecolocalizzazione. Il test della #742 `perception(on) === perception(base)` resta verde per la ragione giusta.
- **Accecato concesso da Privo di Sensi.** È aggiunto da `withGrantedConditions` e non porta la segnalazione, quindi prende -4. Privo di Sensi dà già -4 di status alla Percezione, quindi il risultato non cambia.
- **Conseguenza per la #742.** La frase del report della #742 «quello concesso da un effetto non applica numeri» non sarà più vera dopo l'unione: lo dice già il report della #743. La bassa B1 della #742 (Assordato + ecolocalizzazione) ora vale anche per l'Accecato concesso dal mutageno, non solo per quello messo a mano. Va corretta lì.

## 4. Condannato 2 del Guerriero Leggendario e carta dell'Oracolo

- **Condannato.** `applyCursedDamageDoomed` salva `doomed` come slug. Ora la carta ha nome e valore, perché `findConditionData` trova `isValued`. I pulsanti `-`/`+` e la X passano `effect.id` (`'doomed'`) a `setConditionValueOnCharacter` / `removeConditionFromCharacter`, che lavorano sull'id salvato o per slug. I numeri di Condannato (massimo di Morente) erano già letti per slug. Il test nuovo controlla nome, valore 2 e pulsanti.
- **Oracolo.** La carta mostra il valore (`value: data?.isValued ? d.value : undefined`, `ActiveConditions.tsx:174`). Il test controlla «Maldestro 2».
- **Prono concesso.** Le condizioni portate da una concessa (Prono concesso → Impreparato) compaiono ora come riga in sola lettura, come per quelle messe a mano. È coerente con il calcolo, che già abbassava la CA.

## Altri controlli

- **Stampa (`printSheet.ts:265-268`).** Il numero compare solo se `isValued`, oppure per il Danno persistente, il cui valore è la quantità di danno della maledizione delle fiamme. Una condizione sconosciuta tiene il numero (`?? true`), il comportamento di prima. Corretto.
- **Altre ricerche solo per `_id`.** In `src` (fuori da `src/data/module` e dai test) l'unica rimasta è il ripiego dentro `getConditionSlug`, che è giusto lì. La guardia proposta dal delegato come «candidato strumento» è sensata.
- **Mostri del GM.** `monsterConditionRolls` converte già in `_id`: non cambia nulla.

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse
Nessuna propria di questa PR.

### Nota per la #742
La B1 di `revisione-742.md` (Accecato + Assordato con l'ecolocalizzazione: il -4 non torna) diventa visibile anche con l'Accecato concesso dal Pallestesico dopo l'unione delle due PR. Il fix resta quello indicato lì, in `withOtherPreciseSense`.

## Cosa non ho fatto

Non ho lanciato test né suite (li lancia il coordinatore in CI) e non ho aperto il browser. La regola di Privo di Sensi l'ho verificata sul `.txt` del Player Core.
