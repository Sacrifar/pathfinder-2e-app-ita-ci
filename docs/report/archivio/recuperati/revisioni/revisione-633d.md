# Revisione delta #633d: Riserva dell'Animista dalla principale attiva, guardia allargata (commit 0357f454c)

Commit `0357f454c`, riportato su #638 e #644. Tocca 7 file, +40/−13:

- `focusCalculator.ts`;
- `animistApparitions.ts`;
- `AnimistModal.tsx`;
- 3 test: `animistAudit`, `focusCalculator`, `animistBoundReadsScan`;
- il report `seconda-classe-privilegi.md`.

**Esito: 0 alte, 0 medie, 1 bassa.**

## Cosa cambia

- **`focusCalculator.ts`.** `classHasOwnFocusSpell('Animist')` ora legge `getActivePrimaryApparition` invece del campo grezzo. Una principale parcheggiata sopra il livello non dà più il suo incantesimo del vaso. Al suo posto vale quello della prima apparizione attiva, come fa ogni altro lettore (#621).
- **`getSavedPrimaryApparition`.** È il valore salvato così com'è. Lo usa `getActivePrimaryApparition` e, fuori dal modulo, **solo** `AnimistModal.tsx`, in quattro punti: bozza iniziale, confronto «modifica non salvata», principale parcheggiata che sopravvive a «Salva», «Annulla». Sono tutte letture della scelta da modificare, non di ciò che vale ora, e devono vedere anche la principale parcheggiata. L'uso è corretto.
- **Guardia `animistBoundReadsScan`.** I tre schemi cercano ora anche `primaryApparition`: `.primaryApparition`, `['primaryApparition']` e la destrutturazione da `animistApparitions`. Gli esempi negativi aggiunti mostrano che la scrittura di un oggetto letterale (`{ animistApparitions: { …, primaryApparition: 'a' } }`) non viene segnalata.

## Riserva sugli Animisti reali

- **Q15** (`Q15-animista-forest-heart-L16`): `boundApparitions` = `[crafter-in-the-vault, impostor-in-hidden-places]`, principale `crafter-in-the-vault`. È tra le attive, quindi `getActivePrimaryApparition` restituisce lo stesso id. L'incantesimo del vaso c'è e la Riserva resta 3/3, invariata.
- **Q262 e QID-08** (Animisti senza `animistApparitions`): la Riserva era 0 e resta 0, perché senza principale salvata `getActivePrimaryApparition` restituisce `undefined`, come prima.
- **Nessun campo vecchio da migrare:** nel codice non c'è `attunedApparitions`, e `boundOf` legge solo `boundApparitions`. Un Animista reale salvato dalla finestra ha sempre la principale tra le legate, perché `setPrimaryApparition` accetta solo un'apparizione legata.
- **I due test corretti** (`animistAudit`, `focusCalculator`) costruivano personaggi con la principale ma senza `boundApparitions`, un caso che la finestra non può produrre. Ora hanno la principale tra le legate, più il caso negativo «principale salvata senza apparizioni attive → nessuna Riserva». La correzione è legittima: i test descrivevano un dato impossibile e non sono stati riscritti per ottenere il verde.

## Rilievi

### B1 (bassa): `getSavedPrimaryApparition` è una scappatoia della guardia, senza controllo

**Dove:** `src/utils/animistApparitions.ts:789-795` e `src/utils/animistBoundReadsScan.test.ts`.

**Il problema.** La guardia vieta la lettura grezza di `primaryApparition` fuori dal modulo, ma la funzione esportata restituisce proprio quel valore grezzo. Il commento dice «ONLY for the Animist modal», ma nessun test lo impone. Un lettore futuro, per esempio una stampa, il pannello delle apparizioni o la seconda classe della PR 7, può importarla e reintrodurre il difetto della #621, cioè la principale parcheggiata trattata come attiva, senza che la guardia diventi rossa. Oggi gli usi sono corretti: è un buco di prevenzione, non un difetto attivo.

**Correzione proposta.** In `animistBoundReadsScan.test.ts` aggiungere un caso: ogni file di produzione che contiene `getSavedPrimaryApparition` deve essere in un elenco ammesso, cioè `utils/animistApparitions.ts` e `components/desktop/AnimistModal.tsx`. Va aggiunto anche l'esempio negativo, per esempio un file finto `components/desktop/X.tsx` che la chiama e viene segnalato. È lo stesso schema delle altre guardie con eccezioni nominali del repo.

## Da ricontrollare nel browser

1. **Q15** (Animista L16): la Riserva di Focalizzazione resta 3. L'incantesimo del vaso di «Artigiano nella Cripta» è tra gli incantesimi di focalizzazione.
2. **Animista L1 con tre apparizioni legate e la principale sulla terza** (parcheggiata, perché al 1° livello ne valgono 2):
   - la Riserva è quella dell'incantesimo del vaso della prima apparizione attiva;
   - la finestra dell'Animista mostra ancora la principale salvata sulla terza;
   - risalendo al 7° la principale torna quella salvata.

## Comandi eseguiti

- `git show 0357f454c`.
- `git grep` di `getSavedPrimaryApparition`, `boundOf` e `attunedApparitions`.
- Lettura delle fixture Q15, Q262 e QID-08.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).
