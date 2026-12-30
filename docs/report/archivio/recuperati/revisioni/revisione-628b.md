# Revisione #628, delta della M1 (`38bb3a7ec` → `a7c647e4d`)

Ho letto il codice; nessun test lanciato.

## Esito

**0 alte, 0 medie, 0 basse. La M1 è chiusa.**

## Cosa ho controllato

- **Riga `second-psychic-subconscious`** (`featurePlanChoices.ts`):
  - si vede solo con la seconda classe Psichico attiva (`secondClassName` deriva da `getActiveSecondaryClassId`, quindi con la Classe Doppia spenta la riga non c'è);
  - è figlia della specializzazione della seconda classe, la mente cosciente, che per lo Psichico esiste;
  - scrive solo `psychicSubconsciousMind`, senza il suggerimento del potenziamento di classe, che appartiene alla prima classe. Il test controlla che `abilityBoosts` non cambi.
  - Il valore mostrato è `getPsychicSubconsciousMind(character)`, lo stesso campo che la proiezione legge con `getPsychicClassKeyAbility` (fix M1 della #623).
- **Effetto:** il test passa da una mente con Intelligenza a una con Carisma e controlla il blocco salvato (`keyAbility: 'cha'`) e i numeri della proiezione: +2 a modificatore, CD e attacco con Car 18 / Int 14. Controlla anche che la scheda si assesti in un ricalcolo, e che con un'altra seconda classe (Druido) la riga non ci sia.
- **Etichette:** `choice.psychicSubconscious`, `choice.keyAttribute` (EN «Key attribute», IT «Attributo chiave») e i nomi delle menti in tutte e due le lingue (`nameIt`). Nessuna chiave nuova.
- **`CLASS_OWNED_FIELDS.Psychic`** (`psychicSubconsciousMind`, `psychicConsciousMind`, campi veri di `Character`, `character.ts:1725`):
  - **Seconda classe:** passando da Psichico ad altro la mente se ne va (test Psichico → Druido: torna Saggezza). Se la seconda classe vecchia coincidesse con la prima, `applySecondaryClassSelection` non pulisce, come per Mago e Stregone.
  - **Prima classe:** ora anche cambiare la prima classe da Psichico a un'altra toglie le due menti. Prima restavano salvate, senza effetto grazie alla guardia della #623. È lo stesso trattamento delle altre classi e coerente con `classSpecializationId` azzerato. La Dedizione dello Psichico ha il suo stato (commento), quindi non viene toccata.
  - L'invariante del builder non è toccata: la pulizia scatta solo quando cambia la classe, mai quando cambia il livello.

## Da ricontrollare nel browser

- DC2 (Guerriero + Mago) con la seconda classe cambiata in Psichico, IT ed EN, 1440 e 375.
  1. Nel piano, sotto «Seconda classe: Psichico», scegliere la mente cosciente.
     - Atteso: sotto compare «Mente subconscia» con le quattro menti, ciascuna con l'attributo chiave tra parentesi.
  2. Scegliere una mente di Carisma.
     - Atteso: la sotto-linguetta «Psichico» degli Incantesimi passa a Carisma.
     - Atteso: la CD di classe e gli attributi del Guerriero non cambiano.
