# L-E2b: oggetti vari nella libreria degli effetti

Branch `claude/zealous-merkle-3ecd43` (base `origin/lavoro/effetti-stampa-forme`, e287a0339). Commit: vedi in fondo.

## Esito

7 voci nuove (9 nella prima versione; Occhiali Superiori/Maggiori tolti nei «Ritocchi») in `src/data/effect-library.json` (solo percorsi, schema L-E1/L-E2a), tutte provate in `activeEffects.test.ts` (blocco «L-E2b»: attivata → il valore cambia nel ricalcolo; spenta → torna come prima).

| Voce | Cosa cambia sulla scheda |
|---|---|
| Braccialetto dello Scatto | +10 di stato alla Velocità terrestre (1 minuto) |
| Occhiali d'Ossidiana (solo la base) | scurovisione finché l'effetto è attivo (Superiori/Maggiori: toggle dell'oggetto, vedi «Ritocchi») |
| Pantofole dell'Arrampicata del Ragno | Velocità di scalare 20 |
| Unguento Suturante | +2 oggetto a Medicina (1 round) |
| Collirio del Sole Assonnato | scurovisione (1 round) + nota «solo 9 m» |
| Nube Filata (Bianca) | +10 di oggetto alla Velocità terrestre (e di volo, se il PG ne ha una) |
| Nube Filata (Blu) | resistenza 5 all'elettricità |

Frasi delle description implementate: «You gain a +10-foot status bonus to Speed for 1 minute.» (Braccialetto); «you gain darkvision for 1 hour / until you deactivate it» (Occhiali); «you gain a 20-foot climb Speed» (Pantofole); «+2 item bonus to the triggering Medicine check» (Unguento); «darkvision to a range of 30 feet for 1 round» (Collirio); «+10-foot item bonus to its land Speed and fly Speed (if it has one)» (Nube Bianca); «resistance 5 to electricity while in the cloud» (Nube Blu).

## Doppio conteggio (verificato)

- **Braccialetto**: l'effetto Foundry ha solo `FlatModifier` di stato su `land-speed`; il +1 oggetto ad Acrobazia è una regola passiva del gear e l'effetto non la tocca. Test: nessun buff d'effetto su `skill-acrobatics` e modificatore di Acrobazia identico con/senza effetto. Con il Mutageno Teatrale (+5 di stato Velocità) attivo insieme, vale il più alto (+10), non +15 (test).
- **Occhiali**: il +1/+2/+3 oggetto alla Percezione (solo vista) è dell'oggetto, non dell'effetto (test: nessun buff d'effetto su `perception`). (CORREZIONE: nella prima versione avevo scritto che per Superiori/Maggiori l'app non ha toggle sugli oggetti: era falso, vedi «Ritocchi» punto 1.)
- **Pantofole, Unguento, Collirio, Nubi**: gli oggetti non hanno regole passive (`rules: []`), quindi nulla da duplicare. Nessun toggle esistente (modale di classe) copre questi oggetti.

## Cose NON applicate / decisioni

- **Unguento Suturante, «successo → critico» su Curare Ferite / Medicina da Battaglia**: è un `AdjustDegreeOfSuccess` che la libreria non applica (rimandato a L-E9). Resta nella descrizione; in `loader.fidelity.baseline.json` ho segnato 1 regola ignorata per «Skinstitch Salve». Il +2 a Medicina è quello dell'effetto Foundry, sempre attivo mentre l'effetto dura (1 round, si attiva subito prima del tiro): il testo dice «il tiro innescante», quindi altri tiri di Medicina nello stesso round prenderebbero il +2 per eccesso. Non l'ho reso opzionale perché l'effetto è di 1 round e l'attivazione stessa è il «contesto»; da rivedere se Coord-B preferisce un predicato. Il secondo uso dell'unguento (Somministrare Primo Soccorso con il suo modificatore fisso di Medicina +13) non è modellato.
- **Collirio, raggio 30 ft (9 m)**: la scheda non tiene alcun raggio per i sensi della vista (`senseDetail` in `recalcMovementSenses.ts` scarta `range` per darkvision & co. per scelta di progetto), quindi la scurovisione compare senza limite. Per non lasciarlo nascosto ho aggiunto una nota (`EFFECT_EXTRA_NOTES`, stesso meccanismo del Tocco Marino): «La scurovisione arriva solo a 9 m (la scheda la mostra senza limite di raggio)» in `it.ts`/`en.ts` (`effects.note.darkvision30`). Modificare la gestione del raggio era fuori area.
- **Nube Filata (Bianca)**: il bonus vale «a chi inizia il turno nella nuvola, fino alla fine del turno»: l'effetto si attiva a mano quando il PG è nella nuvola, come nel dato Foundry (durata 0 round, fine turno). Il volo prende il +10 solo se il PG ha già una Velocità di volo (test sul lato senza volo).
- **Nube Filata Nera/Verde/Rossa**: nel dato Foundry non esiste alcun effetto (`equipment-effects/` ha solo bianca e blu): non c'è nulla da aggiungere; test che lo documenta.
- **Pantofole**: «non servono le mani per Scalare» e «nessun beneficio su superfici unte, ghiacciate o oleate» restano nella descrizione (non applicabili).
- **Occhiali**: Superiori/Maggiori non sono in libreria (hanno il toggle nell'oggetto, vedi «Ritocchi»).

## Terminologia italiana

Nessun termine nuovo: tutti i nomi vengono da `equipment.it.json` (Braccialetto dello Scatto, Occhiali d'Ossidiana [Superiori/Maggiori], Pantofole dell'Arrampicata del Ragno, Unguento Suturante, Collirio del Sole Assonnato, Nube Filata [Bianca/Blu]), nessuna riga in `NAME_IT_OVERRIDES`. Stringa UI nuova: `effects.note.darkvision30` (distanza in metri in IT).

## File toccati

`src/data/effect-library.json`, `src/data/errataSystem.ts` (nota Collirio), `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/activeEffects.test.ts`, `src/utils/effectSuggestions.test.ts` (conteggio item 54 → 63), `src/audit/loader.fidelity.baseline.json` (Skinstitch Salve: 1), questo report. Nessun altro file.

## Verifiche

- `npx vitest run src/utils/activeEffects.test.ts src/utils/effectSuggestions.test.ts src/data/fixKnownTypos.test.ts`: verde (activeEffects 83 test).
- `npx vitest run src/audit/loader.fidelity.audit.test.ts --config vitest.audit.config.ts`: 10/11; rosso solo il ratchet per `effects/Benediction: 0 → 1` (preesistente, non toccato).
- `npx tsc -b`: pulito.
- `npm run check:delegato -- --base lavoro/effetti-stampa-forme --allow <file del report>`: **VERDE** (area, residui, stili, i18n, dati intatti, tsc 0 errori, eslint 0 problemi).

Non verificato: suite completa; nessuna prova nel browser.

## Da ricontrollare nel browser (1440 e 375 px)

1. Pannello effetti → «Aggiungi effetto» → «Collirio del Sole Assonnato»: la scurovisione compare tra i sensi e la riga di nota «arriva solo a 9 m» nell'elenco/anteprima dell'effetto.
2. «Braccialetto dello Scatto» attivo: Velocità terrestre +10 ft (in IT +3 m) e Acrobazia invariata.
3. «Nube Filata (Bianca)» e «(Blu)» compaiono nel selettore; «(Nera)» no.

## Ritocchi (revisione di Coord-B)

1. **Occhiali d'Ossidiana Superiori/Maggiori (M) — tolti dalla libreria.** Prova (sonda con gli occhiali Superiori, Maggiori e base indossati e investiti): `collectSituationalEffects` mostra per Superiori e Maggiori un gruppo con interruttore `obsidian-goggles-greater` / `obsidian-goggles-major` che contiene la scurovisione dell'oggetto; spento, i sensi sono vuoti; acceso (`setSituationToggle` + ricalcolo), compare `darkvision` (Superiori) / `greater-darkvision` (Maggiori). La base non ha interruttore. Quindi la voce di libreria sarebbe stata un secondo posto per la stessa scurovisione: rimosse le due voci da `effect-library.json` (restano 7 voci L-E2b; conteggio item in `effectSuggestions.test.ts`: 61). Il test `activeEffects.test.ts` ora dimostra che le due voci non esistono e che il toggle dell'oggetto compare e funziona. Il paragrafo «Occhiali» di questo report è corretto.
2. **Unguento Suturante (B)**: nota aggiunta in `EFFECT_EXTRA_NOTES` (`effects.note.skinstitchTrigger`, EN+IT): «Solo per il tiro che ha innescato l'unguento (Curare Ferite, Medicina da Battaglia o Somministrare Primo Soccorso)»; il testo EN accodato alla descrizione dice lo stesso. Test su descrizione e righe IT/EN.
3. **Collirio (B)**: `EFFECT_EXTRA_NOTES` ora ammette `text` opzionale; il Collirio ha solo la key (niente testo EN accodato, che duplicava i «30 feet» della descrizione). Commento di `errataSystem.ts` aggiornato («raggio che la scheda scarta»). Test: «30 feet» compare una sola volta.
4. **Nube Bianca con volo (B)**: test con Pozione del Volo (Standard) (volo 40) + Nube Bianca → volo 50, terrestre +10.
5. **Commento superato (B)** in `effectSuggestions.test.ts` sostituito col conteggio aggiornato.

File: `src/data/effect-library.json`, `src/data/errataSystem.ts`, `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/activeEffects.test.ts`, `src/utils/effectSuggestions.test.ts`, questo report. Comandi: `npx vitest run` su `activeEffects`, `effectSuggestions`, `fixKnownTypos` (100 test verdi), `npx tsc -b` pulito, `check:delegato` (sotto). Non verificato: suite completa, browser.
