# B385 — CA con armatura indossata e gradi concessi da dediche/talenti

**Esito**: corretto. Un Mago con Dedica Campione in cotta di maglia ha ora CA 19 al 2° (addestrato), esperto dal 13°.

## Causa
`initializeArmorProficiency` (`src/utils/recalcDefenses.ts`) imposta `armorClass.proficiency` dalla sola progressione di classe; `applySubfeaturesProficiencies` (poi `applyCustomProficiencies`) aggiorna solo `armorProficiencies`. Il grado finale non tornava mai nella CA.

## Modifica
- `src/utils/recalcDefenses.ts`: nuova `syncArmorClassProficiency(character)`. Prende la categoria dell'armatura indossata (media → medium, pesante → heavy, altre → light, come nel codice esistente) o "unarmored" se non c'è armatura, legge il grado in `armorProficiencies` e lo applica ad `armorClass.proficiency` solo se è più alto di quello già calcolato (mai abbassato; armatura non trovata nei dati → invariato).
- `src/utils/characterRecalculator.ts` (**un file fuori dall'elenco assegnato, una riga + import**): la nuova funzione è chiamata subito dopo `applyCustomProficiencies`, quindi vede anche i gradi concessi da effetti custom "Set Proficiency" sull'armatura. Senza questo richiamo la correzione non può funzionare.
- Test: `it.fails` → `it` in `src/utils/__reference__/dedications.test.ts` (nessuna `known` diventata superflua, ratchet verde); nuovo `describe` in `src/utils/recalcDefenses.test.ts` (Mago senza dedica in cotta di maglia = non addestrato; con Dedica Campione L2 = addestrato e CA 19, L12 addestrato, L13 esperto).
- `docs/BUG-REGISTRO.md`: B385 → corretto.

## Comandi
- `npx vitest run src/utils/recalcDefenses.test.ts src/utils/__reference__`: 11 file, 968 test verdi.
- `npm run check:delegato -- --base lavoro/fase5`: VERDE (residui, stili, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi su 4 file). Area (`--allow`) non verificata. Suite completa non lanciata (la fa il coordinatore).

## Osservazione (non toccata, fuori ambito)
In `initializeArmorProficiency` il ramo `else if (lightArmorProf)` fa sì che un'armatura media (o pesante) senza grado di categoria usi il grado dell'armatura leggera della classe (es. Ladro in cotta di maglia → addestrato invece di non addestrato). La correzione appena fatta non lo peggiora (prende il massimo), ma l'errore resta: candidato a un bug a parte.

## Da ricontrollare nel browser
Mago L2 con Dedica Campione (leggera e media) e cotta di maglia indossata: nel pannello Difesa la CA deve mostrare competenza "Addestrato" nel dettaglio (+L+2) e al L13 "Esperto".
