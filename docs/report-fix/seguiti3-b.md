# Seguiti 3, sessione B (etichette di scelta e prerequisiti)

Branch: `claude/seguiti3-b-469bcd` (base `fix/seguiti-3`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito per punto
- **B1 — chiuso.** Il prerequisito di Magical Knowledge in IT: "addestrato in almeno una tra Arcano, Natura, Occultismo o Religione ed esperto in almeno un'altra" (dettaglio talento e avviso "Prerequisiti mancanti", entrambi passano da `localizePrerequisite`). Frase del dato: "trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other". Nuovo ramo in `localizePrerequisite` (`src/utils/spellText.ts`, fuori elenco del brief, autorizzato dal coordinatore). In EN il testo resta invariato.
- **B2 — chiuso (commit separato).** Le nove opzioni di Esecutore Virtuoso in IT: Recitazione, Commedia, Danza, Tastiere, Oratoria, Percussioni, Canto, Archi, Fiati (tabella delle specialità del talento in `feats.it.json`). Stesso meccanismo di B3: voci `PF2E.SpecificRule.VirtuosicPerformer.*` in `foundryOptionLabelTranslationsIt` (`translations.ts`), lette da `localizeFoundryOptionLabel`. Test in `seguiti3Labels.test.ts`; in EN restano Acting…Winds. Rimosso `houseOfPerfectionElement` da `KNOWN_GAPS` di `featPlanChoices.dedicationLabelsIt.test.ts` (ora coperto). La condizione "Azione: Perform:acting" nel pannello situazionale è un atomo di predicato (`choiceLabel.ts`, area A): non toccata.
- **B3 — chiuso.** Le quattro scuole dell'Allievo della Perfezione in IT: Fiamma Vigile, Onde Indomite, Vento Dispiegato, Ferro Dipanato; derivate dai nomi italiani degli incantesimi concessi in `spells.it.json` ("Aura della Fiamma Vigile", "Barriera dell'Onda Indomita", "Impeto del Vento Dispiegato", "Pilastro del Ferro Dipanato"). "Onde Indomite" è il plurale grammaticale di "Onda Indomita" (il nome della scuola in EN è plurale, i nomi degli incantesimi singolare): scelta da confermare. Tabella nuova `foundryOptionLabelTranslationsIt` in `src/data/translations.ts`, letta da `localizeFoundryOptionLabel` in `src/utils/featChoiceLabels.ts` (fuori elenco del brief: è dove passano le etichette Foundry delle opzioni; `getChoiceOptionText` è lì). I `value` (fire/water/air/earth) non cambiano.

## File cambiati
- `src/utils/spellText.ts` (B1), `src/utils/featChoiceLabels.ts` e `src/data/translations.ts` (B3), `src/utils/seguiti3Labels.test.ts` (nuovo: 3 test B1 + 1 test B3).
- Se A modifica `featChoiceLabels.ts` per B2 ci può essere un conflitto banale sulla stessa funzione `localizeFoundryOptionLabel` (io aggiungo una riga dopo `PF2E.NoneOption` e un import).

## Comandi
- `npx vitest run` su seguiti3Labels, featPlanChoices.dedicationLabelsIt, dedicationPrerequisitesIt, e11Labels, archetypeLowLabels, seguitiR1, FeatBrowserUnmetPrereq: 7 file, 81 test verdi (prima del fix 4 test rossi).
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `npm run generate:pf2e-data` lanciato (manca il file generato in un worktree nuovo); `public/assets/themes` ripristinato con `git checkout`.

## Da ricontrollare nel browser (desktop 1440 e mobile 375, in italiano)
- Slot del talento di abilità/Dedizione dell'Allievo della Perfezione: il menu della scuola mostra Fiamma Vigile / Onde Indomite / Vento Dispiegato / Ferro Dipanato.
- Dettaglio di Conoscenza Magica nel browser talenti e avviso "Prerequisiti mancanti" con una build che non lo soddisfa: testo tutto in italiano.

## Non verificato
- Nessun browser. Il test della scuola controlla le etichette del piano delle scelte, non il rendering del modale.
- Nota: `KNOWN_GAPS` di `featPlanChoices.dedicationLabelsIt.test.ts` elenca ancora `houseOfPerfectionElement` (lacuna ormai chiusa; non è mio e non l'ho toccato).
