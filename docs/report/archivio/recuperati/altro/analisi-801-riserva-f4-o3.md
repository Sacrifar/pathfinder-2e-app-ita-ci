# Analisi PR #801: perché i correttivi non convergono

Sola lettura sul repo. Le riproduzioni girano in un worktree temporaneo (rimosso alla fine) con un test di prova, sempre lo stesso, su tre punte: `origin/lavoro/migliorie-6` (`7c2d712f8`, «prima» per l'utente), `979e4d55b` (terzo correttivo) e `58f538f65` (quarto, punta della PR). Comando per punta: `npm test -- --run src/utils/zzRepro801.test.ts --poolOptions.forks.maxForks=2`, uno alla volta. Il test stampa l'esito senza fallire. Sorgente: `C:\Users\sacri\AppData\Local\Temp\claude\s\619603754511\scratchpad\repro801.test.ts`; log: `r801-base.log`, `r801-979.log`, `r801-58f.log` nella stessa cartella.

Il test segue le schede descritte dal verificatore (stessa costruzione di `featSelection.test.ts` alla punta): Guerriero, Rampollo Cheliaxiano / Cavaliere Aquila e Dedizione del Ladro (che concede Conoscenza Aggiuntiva), vecchia copia bonus senza `grantedBy`, apertura con `prepareStoredCharacter`.
- **D1**: «Devil» senza concedente e «Hell» già etichettata `rogue-dedication`. Dopo l'apertura il Rampollo viene sostituito con Double Slice (`applyFeatSelection`). Esito OK se resta una sola copia.
- **N1**: una vecchia copia vuota. Esito OK se Conoscenza (Politica) è maestro e la copia dell'Aquila porta Politica.
- **N2**: Devil, poi si compila la copia nuova con Hell e si usa «Svuota» sui posti. Esito OK se non resta nessuna copia e nessuna Conoscenza addestrata.

Ogni scenario gira in tutti gli ordini dei genitori e posti (classe/archetipo). Il conteggio nella tabella è «casi rotti / casi».

## 1. Riproduzione

| Scenario | Archetipo Gratuito | `lavoro/migliorie-6` | `979e4d55b` | `58f538f65` |
|---|---|---|---|---|
| D1 (sostituzione con copia già etichettata) | sì, due Dedizioni al 2° | **rotto** 4/4 | ok 0/4 | **rotto** 4/4 |
| N1 (copia vuota, Aquila con Conoscenza fissa) | sì | ok 0/4 | **rotto** 2/4 (ordine non inverso: Politica addestrata, due copie vuote senza concedente) | ok 0/4 |
| N2 (Svuota di entrambi i concedenti) | sì | **rotto** 8/8 | **rotto** 8/8 | ok 0/8 |
| D1 | no, classe singola (Rampollo al 2°, Ladro all'8° nei posti di classe) | **rotto** 2/2 | ok | ok |
| N1 | no, classe singola (copia al 2° o all'8°) | ok | esito ok (Politica maestro); con la copia al 2° la riga dell'Aquila resta senza «Politics» scritta | come 979 |
| N2 | no, classe singola | **rotto** 2/2 | ok | ok |

In sintesi:
- Sulla base nessuna copia storica viene collegata: il difetto originale della #794/#795. D1 e N2 sono rotti anche lì.
- Rispetto alla base, **la punta non peggiora nessuno dei tre scenari**: D1 era rotto anche prima, N1 era ok e lo resta, N2 era rotto e ora è ok.
- Su classe singola, la punta (come il 979) risolve tutti e tre.
- Con Archetipo Gratuito il quarto correttivo ha scambiato D1 con N1+N2: il 979 risolveva D1 e rompeva N1/N2, il 58f fa il contrario. È l'altalena descritta nell'ipotesi.

Alla punta, dopo l'apertura, la copia storica «Devil» resta **senza `grantedBy`** in D1 e N2. In N2 la salva solo `linkGrantsForRemoval`, che ricollega prima di «Svuota». La sostituzione (`applyGrantedFeats`) non passa di lì, quindi D1 resta rotto.

## 2. Raggiungibilità con una classe singola

**Nessuno dei tre è raggiungibile** senza Archetipo Gratuito e senza Doppia Classe, neanche con una Dedizione presa col talento di classe.

Servono due concedenti della stessa copia **allo stesso livello**. Con una classe singola le Dedizioni stanno su talenti di classe a livelli diversi: la seconda Dedizione arriva dopo due talenti della prima, quindi non prima dell'8°. A quel punto `legacyMatchRank` (+1 per il livello, e −1 se un genitore non ha nessun indizio) separa i due concedenti e la copia storica ha un solo candidato al rango massimo. Le varianti su classe singola lo confermano: ok al 979 e alla punta.

Caso teorico residuo, non riprodotto: una Dedizione d'archetipo di classe concessa in automatico al 2° (Detective Palatino) più una Dedizione presa col talento di classe al 2°, entrambe con la stessa concessione. Va considerato un seguito.

**Scenari in ambito: 0.** Per la regola d'ambito («Archetipo Gratuito solo se la PR rompe ciò che funzionava»), D1 non è un blocco della #801: era rotto anche su `lavoro/migliorie-6`. Va nei seguiti.

## 3. La distinzione che il codice perde

**Sì, è quella.** In `linkLegacyGrants` alla punta:

- `archetypeDedication.ts:539-546`: `matches` comprende le copie già etichettate (rango +16), che consumano la capacità del concedente: `pending.delete(grant)` al rango più alto.
- `archetypeDedication.ts:558`: `const possible = (removed ? group : matches)…`. All'apertura (`removed` indefinito) il conteggio dei candidati usa `matches`, che contiene ancora il Ladro anche se la sua capacità è già esaurita. Così «Devil» risulta pari e non si collega (D1). Al 979 la riga era `group.filter(...)` (`:563`): il Ladro, esaurito, era fuori da `group` e «Devil» andava al Rampollo.

Il quarto correttivo è passato a `matches` per N1/N2. Lì la capacità era consumata da copie create **nella stessa apertura**: le proposte di `completeLegacyGrants`/concessioni automatiche hanno già `grantedBy`. Quelle non sono prova storica, quindi escludere per eliminazione portava la copia al genitore sbagliato.

Le due situazioni sono identiche per il codice: in entrambe c'è «una copia bonus con `grantedBy` del Ladro». Il codice non sa se quella copia **era nel salvataggio** (prova valida: in D1 l'esclusione è giusta) o **è appena nata** (non è prova: in N1/N2 l'esclusione è circolare, perché la copia è nata proprio dal mancato collegamento). Manca un'informazione di provenienza; il ramo `removed ? group : matches` sceglie un lato per tutti i casi e il verificatore trova l'altro.

In più, `completeLegacyGrants:593`: `if (!hasPick(held)) filled.set(...)`. Una copia storica **con una scelta** coperta da una proposta non riceve mai il concedente: si toglie la proposta e la riga resta senza `grantedBy`. È il punto in cui A vince su B in modo definitivo (N2, D1).

## 4. Invariante proposta

> **Dopo l'apertura nessuna copia bonus che una Dedizione può concedere resta senza `grantedBy` (B vince).**
> Il concedente si sceglie con le sole prove del salvataggio, in quest'ordine:
> 1. chiave del piano;
> 2. Conoscenza fissa;
> 3. posto;
> 4. livello;
> 5. capacità già consumata da copie **etichettate nel salvataggio**.
>
> Le copie create nella stessa apertura non consumano capacità e non sono prove. Se dopo queste prove restano più concedenti alla pari (ambiguità vera), la copia storica va al concedente con l'id più basso, tiene la sua scelta, e il concedente rimasto riceve la copia nuova.

Perché vince B:
- Nell'ambiguità vera i due concedenti danno lo stesso talento. Sbagliare genitore (A) cambia solo quale Conoscenza resta se in futuro si rimuove uno dei due, e il giocatore lo vede e lo corregge.
- Una copia senza concedente (B) è un talento in più senza fonte, che sopravvive a rimozione e sostituzione in silenzio (D1, N2 alla base).
- La Conoscenza fissa resta tutelata dal punto 2. Una copia vuota pari prende la proposta fissa: è già il comportamento di `{ ...held, ...covered }`, e così N1 resta ok.
- A resta vero dove ha senso: si esclude solo con prove storiche, mai con copie create nella stessa apertura.

Traccia d'implementazione (a chi corregge):
- `linkLegacyGrants` riceve l'insieme delle righe del salvataggio (prima di aggiungere le proposte) e a `:539-546` conta come capacità consumata solo le righe etichettate di quell'insieme. Poi `possible` usa sempre `group`, togliendo il ramo `removed ? group : matches`.
- In `completeLegacyGrants` (`:593`), anche con `hasPick(held)` la riga riceve `grantedBy` (e posto/livello) dalla proposta coperta, conservando le proprie scelte.
- Così `linkGrantsForRemoval` diventa una rete di sicurezza, non più l'unico rimedio.

**Attenzione:** l'invariante contraddice un atteso attuale. `featSelection.test.ts` alla punta, caso R7e (`lore[0].grantedBy` `toBe(saved ? … : undefined)`), vuole che senza posto salvato la copia storica resti **senza** concedente: è A scritto nel test. Con l'invariante quell'atteso diventa «concedente con l'id più basso». È una decisione di design da prendere esplicitamente: non è un test da riscrivere per avere verde.

## 5. D2 (`countClassArchetypeDedications` ignorata)

- Riga: `archetypeDedication.ts:804` alla punta: `if (isClassArchetypeDedicationGrant(charFeat.grantedBy)) continue;`, in `evaluateDedications`, prima di ogni valutazione dell'opzione. Una Dedizione d'archetipo di classe **concessa in automatico** (con l'etichetta di concessione) non entra mai nel conteggio, nemmeno con l'opzione accesa.
- Chi usa l'opzione: nessun codice di produzione passa `true`. Il valore predefinito è `CLASS_ARCHETYPE_DEDICATION_COUNTS_IN_RULE = false` (`:233`); la leggono `openConstraintsOf` (`:329`) e `isRuleSubject` (`:697`). La passano solo i test di `dedicationRule.test.ts:93,155,162,208`.
- Il test attuale (`dedicationRule.test.ts:204-208`) costruisce la scheda con `withFeats` (`:27-31`: `source: 'class'`, nessun `grantedBy`). Usa quindi una Dedizione del Detective Palatino **senza** l'etichetta di concessione automatica, non passa dalla riga 804 e non può vedere la regressione. È così.
- Trattamento proposto (basso, nessun effetto oggi per l'utente): rendere condizionato lo scarto, cioè `continue` solo se l'opzione (o la costante) è spenta, e lasciare a `isRuleSubject` la decisione sulla regola. Aggiungere al test lo stesso caso con `grantedBy` di concessione automatica (id da `classArchetypeDedication.ts`, `GRANT_PREFIX`). Può stare nella #801 come correzione minima, oppure andare nei seguiti, perché nessun lettore di produzione la vede.

## Non verificato

- Il test di prova ricostruisce le schede del verificatore a mano: il percorso è lo stesso dei test della PR (`prepareStoredCharacter`, `applyFeatSelection`, `setFeatPlanChoice`, `clearFeatSlotType`), ma niente browser.
- Varianti su classe singola senza i due talenti d'archetipo tra le Dedizioni (la regola dei due talenti dà solo un avviso e non tocca il collegamento).
- `node_modules` del worktree temporaneo era un collegamento a quello di questo worktree.
- L'invariante non è stata implementata né provata.

ESITO: invariante proposta sì, scenari in ambito 0
