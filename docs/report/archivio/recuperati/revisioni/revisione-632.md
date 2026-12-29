# Revisione PR #632: Fonte divina, lancio dalla riga

Branch `claude/fonte-divina-lancio`, head `04e88b1ea`, base `origin/lavoro/migliorie-6`. Ho letto codice e manuali; non ho lanciato test.

## Esito

**0 alte, 0 medie, 0 basse.**

## Regole

- **Divine Font** (Player Core, txt righe 8829-8845): «4 additional spell slots each day at your highest rank of cleric spell slots… only heal/harm», che diventano 5 al 5° livello e 6 al 15°. Conteggio e rango non sono cambiati. Le righe nuove mostrano l'incantesimo al rango dello slot, potenziato con `getHeightenedDisplay`, e il d10 di Healing/Harming Hands lo applica lo stesso passo delle righe preparate.
- **Fonte versatile** (FEAT 2, riga 9140): permette di preparare *heal* o *harm* negli stessi slot. Le due righe condividono un solo contatore (`restrictedIndex` uguale): ognuna spende dallo stesso gruppo, ed è giusto. Le icone restano un contatore a mano: scelta accettata, perché con due incantesimi non saprebbero quale tirare.
- Le altre otto fonti di slot ristretti (tabella del report) hanno le righe coerenti con le citazioni. Master Summoner e Conscious Spell Specialization sono limitati al repertorio, quindi non compare l'elenco di tutte le evocazioni del gioco.

## Doppio consumo

- «Lancia» su una riga ristretta chiama solo `castRestrictedSlotOf` ed esce subito (`return`): non arriva mai a `handleConsumeSpellSlot` né a `castPreparedSlot`. Quindi nessuno slot normale viene speso, e lo slot ristretto si spende una volta sola.
- `spendRestrictedSlot` rifiuta se `used >= max`. Il pulsante si disattiva con `restricted.used < restricted.max`.
- Il plasmaggio si consuma con `applySpellshapesOnCast`, che conosce incantesimo e rango; il clic sulle icone usa ancora `consumeArmedSpellshape`, come prima. Uno solo dei due percorsi scatta per ogni spesa.
- Aprire il tiro dall'icona delle azioni non spende nulla (test `86dd5c7de`). «Evoca…» sulle righe ristrette apre il selettore, che non tocca gli slot.
- Sulla riga ristretta sono spenti «Rimuovi», firma e potenziamenti, e `isFocusSpell` è falso: non si spende mai un Punto Focalizzazione.

## Persistenza (builder)

- Le righe si ricavano a ogni disegno da `allowed`: non si salva nulla di nuovo.
- `used` resta salvato nello slot ristretto. Il test dei livelli 9 → 3 → 9 conferma che il conteggio non si perde.
- Doppia Classe: `restrictedSlots` è una chiave di classe (`KEY_OWNER`). Con un Chierico come seconda classe gli slot stanno nel suo blocco, e la sotto-linguetta della #625 li disegna con lo stesso `RestrictedSlots`. Nessun conflitto con la prima classe.

## IT/EN e CSS

- Nessuna stringa nuova: le intestazioni delle colonne riusano le chiavi delle altre righe. Corretto anche l'errore che c'era già: gli slug grezzi (`raise-dead`, `bane`, `bless`, menti dello Psichico) ora sono nomi localizzati (`getSpellBySlug` anche per gli slug senza apostrofo).
- Nessuna classe CSS nuova: `spell-rows` e `spell-row-header` sono quelli dei gruppi di rango. Lo `style={{ margin }}` inline c'era già.

## Note (non rilievi)

- Le azioni 1/2/3 della riga della Fonte sono condivise con le righe preparate dello stesso incantesimo: scegliendo 2 azioni nella Fonte cambiano anche le righe di *heal* preparate. È voluto e coerente con due slot preparati uguali, ma va visto al tavolo (riga sotto).
- I due difetti già presenti segnalati dal delegato (firma illimitata dell'Evocatore; evocazioni senza `heightening`) vanno assegnati a parte.

## Da ricontrollare nel browser

Le sei righe del report del delegato. In più:
- `Q13-chierico-fonte-divina-L12`, entrambe le larghezze. Scegliere 2 azioni sulla riga «Guarigione» della Fonte. Atteso: la riga *heal* preparata in uno slot normale mostra anche lei 2 azioni. Poi «Lancia» dalla Fonte: lo slot normale di quel rango non cambia.
