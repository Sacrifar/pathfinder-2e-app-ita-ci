# Analisi PR #801: perché i correttivi non convergono

Analisi del revisore Claude (local_10c3c9af, 2026-12-15), copiata dal coordinatore. Riproduzioni in un worktree temporaneo, poi rimosso, su tre punte:
- `origin/lavoro/migliorie-6` (`7c2d712f8`), cioè il comportamento «di prima» per l'utente;
- `979e4d55b`, il terzo correttivo;
- `58f538f65`, il quarto correttivo, punta della PR.

Scenari: Guerriero con Rampollo Cheliaxiano o Cavaliere Aquila e con la Dedizione del Ladro, che concede Conoscenza Aggiuntiva. La scheda ha una vecchia copia bonus senza `grantedBy` e viene aperta con `prepareStoredCharacter`.
- **D1**: la copia «Devil» non ha concedente, la copia «Hell» è già etichettata `rogue-dedication`. Dopo l'apertura si sostituisce il Rampollo con Double Slice. Corretto se resta una sola copia.
- **N1**: una vecchia copia vuota. Corretto se la Conoscenza (Politica) è a maestro.
- **N2**: si usa «Svuota» su entrambi i concedenti. Corretto se non resta nessuna copia.

## 1. Riproduzione (casi rotti / casi)

| Scenario | Archetipo Gratuito | `lavoro/migliorie-6` | `979e4d55b` | `58f538f65` |
|---|---|---|---|---|
| D1 | sì, due Dedizioni al 2° | rotto 4/4 | ok | rotto 4/4 |
| N1 | sì | ok | rotto 2/4 | ok |
| N2 | sì | rotto 8/8 | rotto 8/8 | ok |
| D1, N1, N2 | no, classe singola (Rampollo al 2°, Ladro all'8°) | D1 e N2 rotti | ok | ok |

- La punta non peggiora niente rispetto al branch di lavoro: D1 era già rotto, N1 resta ok, N2 passa da rotto a ok.
- Su classe singola la punta risolve tutti e tre i casi.
- Con l'Archetipo Gratuito i correttivi si alternano: il terzo sistemava D1 e rompeva N1 e N2, il quarto fa il contrario.

## 2. Raggiungibilità con una classe singola

Nessuno dei tre casi è raggiungibile. Servono due concedenti della stessa copia allo stesso livello. Con una classe singola la seconda Dedizione arriva non prima dell'8°, e a quel punto `legacyMatchRank` separa i concedenti in base al livello.

Resta un caso teorico, non riprodotto: una Dedizione d'archetipo di classe concessa in automatico al 2° più una Dedizione presa con un talento di classe al 2°. **Scenari nell'ambito: 0.**

## 3. Causa

In `linkLegacyGrants` il codice non distingue due tipi di copie già etichettate:
- una copia salvata in precedenza è una prova valida per escludere quel concedente (D1);
- una copia creata nella stessa apertura non è una prova: usarla per escludere è circolare (N1/N2).

La riga `possible = (removed ? group : matches)` sceglie un comportamento solo per tutti e due i casi, e il verificatore trova ogni volta l'altro. In più `completeLegacyGrants:593` non assegna mai `grantedBy` a una copia storica che ha già una scelta.

## 4. Regola proposta, per la fase delle varianti

> Dopo l'apertura nessuna copia bonus che una Dedizione può concedere resta senza `grantedBy`: vince B. Il concedente si sceglie solo con le prove del salvataggio, in quest'ordine:
> 1. chiave del piano;
> 2. Conoscenza fissa;
> 3. posto;
> 4. livello;
> 5. capacità già consumata da copie etichettate nel salvataggio.
>
> Le copie create nella stessa apertura non contano. In caso di parità vera vince l'id più basso e la scelta resta sulla riga.

**Attenzione:** questa regola contraddice l'atteso R7e di `featSelection.test.ts`, secondo cui senza posto salvato la copia resta senza concedente. Va deciso esplicitamente, non si riscrive il test per farlo tornare verde.

## 5. D2

In `archetypeDedication.ts:804` il `continue` scarta la Dedizione concessa in automatico prima di guardare l'opzione `countClassArchetypeDedications`.
- Nessun codice di produzione passa `true` a quell'opzione.
- Il test `dedicationRule.test.ts:204-208` non usa il `grantedBy` della concessione automatica, quindi non vede il problema.

**Decisione del coordinatore:** D2 si corregge nella #801 con la correzione minima. D1 e la regola delle copie storiche vanno nei seguiti, per la fase delle varianti.
