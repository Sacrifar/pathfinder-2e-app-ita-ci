# Rigenerazione come campo distinto (branch `claude/rigenerazione`)

Base: `lavoro/effetti-stampa-forme` (aab7e852c). Commit: `92669ba26`.

## Esito
Le regole Foundry `FastHealing` con `type: "regeneration"` non finiscono più in guarigione rapida: vanno in `character.regeneration` (nuovo tipo `RegenerationEntry`: `id`, `value`, `deactivatedBy?`, `origin`, `source`, `conditional?`). Le regole normali restano guarigione rapida.

## Cosa è cambiato
- `src/types/character.ts`: `RegenerationEntry` + `Character.regeneration?`.
- `src/utils/recalcDefenses.ts` (`recalculateResistances`): separa per `rule.type === 'regeneration'`, legge `deactivatedBy`; come per la guarigione rapida vale solo la più alta tra le voci non condizionali, le condizionali restano.
- Visualizzazione: `DefensePanel.tsx` (desktop; il mobile riusa lo stesso pannello) mostra «Rigenerazione N (disattivata da acido, fuoco)» / «Regeneration N (deactivated by acid, fire)» con i nomi dei tipi localizzati da `localizeDefenseType`. Helper nuovo `regenerationDeactivatedText` in `defenseTypeLabel.ts`.
- Descrizione dell'effetto attivo (`effectDescribe.ts`): stessa dicitura al posto di «Guarigione rapida».
- Stampa: `printSheet.ts` (`defenses.regeneration`), `printLayout.ts`, `PrintSheet.tsx` (riga «Rigenerazione» sotto «Guarigione rapida»; valore `15 (disattivata da acido, fuoco)`).
- i18n en/it: `defense.regeneration`, `defense.deactivatedBy`, `print.regeneration`.
- Test: nuovo `src/utils/regeneration.test.ts` (5 test: Regenerate → 15, `deactivatedBy` acid/fire, nessuna guarigione rapida; spento l'effetto sparisce; Soothing Tonic resta guarigione rapida 5; descrizione EN/IT; riga di stampa EN/IT). `activeEffects.test.ts`: il controllo «nessuna voce inerte» conta anche `regeneration`; `sweep.audit.test.ts`: `regeneration` tra i campi derivati confrontati.

## Tick di inizio turno
Non c'è nessun tick automatico per la guarigione rapida (`turnEffects.ts` conta solo le durate a fine turno), quindi non ne ho inventato uno per la rigenerazione. Nemmeno la disattivazione («fino alla fine del turno successivo») è modellata: è solo testo accanto al valore.

## Riga da aggiungere in libreria (da fare a cura del coordinatore)
Il Codex of Destruction and Renewal è l'effetto `equipment-effects/effect-codex-of-destruction-and-renewal.json` (nome nel bundle «Effect: Codex of Destruction and Renewal», regola `FastHealing` `regeneration` valore 20, senza `deactivatedBy`). In `src/data/effect-library.json` va aggiunta una voce `{ "category": "item", "path": "equipment-effects/effect-codex-of-destruction-and-renewal.json" }` (stessa forma della riga di Soothing Tonic, che ha categoria `item`), poi `npm run generate:pf2e-data`. Dopo l'aggiunta: togliere `'Codex of Destruction and Renewal'` dall'elenco `gone` in `activeEffects.test.ts` (commento già aggiornato) e correggere i conteggi in `effectSuggestions.test.ts` (+1 item, il commento «(+ the Codex…: 5 item)» non vale più).

## Verifiche
- `npx vitest run` su regeneration, recalcDefenses, activeEffects, printSheet, printLayout, effectSuggestions: verde (prima del fix del nome nel nuovo test erano 4 rossi solo in `regeneration.test.ts`; poi 5/5).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/effetti-stampa-forme`: VERDE (13 file; residui, !important, i18n allineati, dati intatti, tsc 0 errori, eslint 0 problemi). Nota: «aspetto toccato» segnalata per `DefensePanel.tsx` (solo una riga in più nell'elenco, nessun CSS nuovo).

## Non verificato
- Nessun controllo nel browser (non richiesto).

## Da ricontrollare nel browser
- Scheda con l'effetto «Regenerate» attivo (da Effetti): nel pannello Difese compare «Rigenerazione (disattivata da acido, fuoco) 15» e NON «Guarigione rapida»; stesso in italiano; su mobile (stesso pannello).
- Anteprima di stampa: riga «Rigenerazione: 15 (disattivata da acido, fuoco)» nella sezione Difese e pagina 1 ancora in una pagina.
