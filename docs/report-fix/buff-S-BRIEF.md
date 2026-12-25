# Brief lotto S: incantesimi (Psiche scatenata a vista, Guarigione come cura, Potenza stregonesca) (2026-11-13)

Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`. Report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Contesto: `docs/report-fix/analisi-buff.md` (decisione utente: si seguono le regole per buff e debuff; bonus ai danni su ogni tiro per i danni, stesso tipo vale il più alto), `docs/report-fix/buff-A.md` (lotto incantesimi già unito: da lì vengono questi seguiti). Leggi la descrizione completa di privilegi e incantesimi nel JSON prima di implementare.

## Punto 1 (bassa): Psiche scatenata ovunque si mostri il danno
Il bonus ai danni di Psiche scatenata (`src/utils/psychicUnleashPsyche.ts`) entra nel tiro e nella riga principale dell'incantesimo, ma non nel modale di dettaglio, nell'anteprima, nelle righe degli incantesimi innati/da oggetto e nel ramo a varianti di `src/components/desktop/SpellRow.tsx` (~196): la riga può differire dal tiro. Fai passare tutti questi punti dalla stessa funzione che calcola il danno del tiro.
Prove (test): Psichico con Psiche scatenata attiva, incantesimo con varianti → il danno della variante mostrato = quello del tiro; incantesimo innato di danno → bonus presente.

## Punto 2 (bassa): Guarigione usata come cura
Guarigione (Heal) e incantesimi analoghi con `kinds` danno+cura: quando sono usati per curare, la formula mostra il +1 dei buff ai danni. Regola: i bonus ai tiri per i danni non si applicano alle cure. Applica i buff ai danni solo al ramo danno.
Prova (test): buff +1 di stato ai danni, Guarigione → cura "1d8" (rango 1, senza +1); danno ai non morti "1d8+1".

## Punto 3 (bassa, caso limite): riduzione di Potenza stregonesca
`src/utils/sorcererPotency.ts`: la riduzione/non cumulo di Potenza stregonesca con altri bonus di stato ai danni scatta anche quando il bonus di Potenza non è entrato nella formula (es. incantesimo senza danno valido o di rango che non lo prevede). Fai scattare la regola solo se il bonus si applica davvero.
Prove (test): incantesimo di danno con Potenza + buff +1 di stato → vale il più alto (non somma); incantesimo senza bonus di Potenza + buff +1 → +1 pieno.

## File
Modificabili: `src/components/desktop/SpellRow.tsx`, `src/components/desktop/SpellsPanel.tsx`, `src/utils/spellRollModifiers.ts`, `src/utils/psychicUnleashPsyche.ts`, `src/utils/sorcererPotency.ts`, i componenti di dettaglio/anteprima degli incantesimi che trovi (segnalali nel report), i rispettivi `*.test.ts`, `src/i18n/en.ts`/`it.ts` solo se servono stringhe nuove. Esclusi (altri lotti in parallelo): `src/data/pf2e-loader.ts`, `src/utils/conditionModifiers.ts`, `src/utils/situationalEffects.ts`, `src/utils/situationalToggles.ts`, `src/components/desktop/CustomBuffModal.tsx`, `src/utils/damageBreakdown.ts`, `src/utils/impulseRollModifiers.ts`, `src/components/desktop/ImpulsePanel.tsx`. Se ti serve un file fuori elenco, finisci il resto e scrivimi.
Worktree DEDICATO (base `fix/buff-seguiti-2`); `npm install` all'inizio; commit sul tuo branch, niente push. Chiusura: `npm run check:delegato -- --base fix/buff-seguiti-2 --allow "<glob dei tuoi file>"` verde. Niente browser né dev server.
Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.
Report: `docs/report-fix/buff-S.md` nel tuo worktree (esito, file, comandi, non verificato, "Da ricontrollare nel browser" a 1440 e 375 px, decisioni richieste).
Fatto = test verdi con le prove sopra, `npx tsc -b` pulito, check:delegato verde, commit, report, SendMessage al coordinatore con branch e SHA.
