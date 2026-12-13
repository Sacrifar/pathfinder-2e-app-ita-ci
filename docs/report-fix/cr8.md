# CR8 — riepiloghi scelte (seguiti della revisione di CR5/B308)

Esito: 2 punti chiusi, test mirati verdi (259 test in `src/components/desktop` + `planChoices`), `tsc -b` pulito, eslint 0 problemi, `check:delegato` verde.

## 1. Necromante: rimando al Piano e guida per la Fascinazione
- `NecromancerModal.tsx` (Panoramica): ripristinata, una sola volta in cima, la riga `builder.choicesInPlan`; con la Fascinazione macabra non scelta compare il testo guida nuovo `necromancer.chooseFascination` (en «Choose a grim fascination.», it «Scegli una fascinazione macabra.», stesso termine già in uso nel modale). Il riepilogo `PlanChoiceSummary` NON è tornato: nessun doppione «Non scelto».
- Test (`NecromancerModal.test.tsx`, en e it): PG senza scelte → `builder.choicesInPlan` 1 volta, `necromancer.chooseMethod` 1 volta, `necromancer.chooseFascination` 1 volta, «Non scelto» al più 1 volta.

## 2. Causa a monte: righe identiche in `PlanChoiceSummary`
- Ogni `PlanChoice` ha `label` (nome della scelta) e `prompt`; molti slot usano il prompt generico `builder.choice` («Scelta»), quindi più righe uguali. Nuova funzione pura `summaryPromptLabel` in `src/utils/planChoiceSummaryLabel.ts`: con prompt generico mostra `label`; con «Scelta N» mostra «<label> N»; un prompt specifico resta com'è; senza label resta il prompt.
- Effetto: Ranger/Druido con talento del compagno + Incredible Companion senza scelte → «Scegli il tipo di compagno: Non scelto» e «Scegli l'avanzamento…: Non scelto» (due righe distinte). Stesso vale per Witch, Champion, Cleric, Sorcerer, Animist, Runesmith, ecc.: oggi mostrano il nome della scelta invece di «Scelta: …». Nessuna modifica a `featurePlanChoices.ts` (le etichette c'erano già) né a `RunesmithModal.tsx`.
- Test (`PlanChoiceSummary.test.tsx`): helper (generico, numerato, specifico, senza label); Ranger con i due slot compagno in en e it → 2 righe con etichette diverse = `companion.chooseType` e `companion.chooseAdvancement`; slot con prompt specifico (Assurance, Athletics) non mostra «Choice:».

## Citazioni di descrizione
Non applicabile: nessun talento/privilegio/incantesimo nuovo, solo testo guida e etichette di interfaccia.

## Fuori ambito / segnalazioni
- `RunesmithModal.tsx` non toccato: se mostra `PlanChoiceSummary` ne beneficia senza modifiche.
- Slot di talento con due scelte a prompt generico dentro lo stesso talento condividerebbero ancora la stessa etichetta (nome del talento): non emerge oggi, non trattato.

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda → Necromante L5 senza scelte → apri modale Necromante → Panoramica: una riga di rimando al Piano in cima, guida sotto Metodo fatale e sotto Fascinazione macabra, nessun «Non scelto» doppio.
- Ranger (o Druido) con Animal Companion + Incredible Companion senza tipo scelto → tab Compagno: due righe con titoli diversi (tipo / avanzamento) e un solo rimando al Piano.
- Modali Strega, Campione, Chierico, Stregone, Animista: le righe di riepilogo mostrano il nome della scelta, non «Scelta:».
