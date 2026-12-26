# Gruppo 4 · Incantesimi dei talenti

## Esito
Corretti B900–B903 sul ramo `claude/codex-s4inc`, senza commit, push o PR. Aggiornati registro, mappa, seguiti in attesa e nota K3.

## File e comportamento
In `src/utils`, `featChoiceParsing` completa le domande mancanti come quelle già presenti in Basic Captivator. `featSpellChoices` applica lo stesso filtro al menu (`featChoiceOptions`), al piano (`featPlanChoices`) e agli innati (`featSkillEffects`). `repeatableChoiceCopies` riconosce le due forme dello stesso incantesimo. `InnateSpellsTab` mostra grado e tradizione accanto al nome. `grantOwnership` ricostruisce la fonte precedente prima di decidere l'alternativa di Jalmeri.

| Talento e fonte | Frammento della description e verifica |
|---|---|
| Spell Runes, World Guide p. 119 | «a spell rune corresponding to a 2nd-rank arcane spell» e poi il 3° all'8°, un lancio al giorno per runa. |
| Spirit Spells, #163 Ruins of Gauntlight | «a 2nd-rank occult spell, and at 8th level, you gain a 3rd-rank occult spell» e «each of these spells once per day». Manuale assente. La description usa enchantment, il filtro Foundry usa mental. Esteso lo stesso filtro del 1° grado (divination, mental, necromancy). |
| Esoteric Spellcasting, Divine Mysteries pp. 288–289 | «a 2nd-rank spell of the same tradition you chose» e «a 3rd-rank spell, also of that tradition». Resta un uso giornaliero per grado. Se la vecchia scelta ammette entrambe, si propone la prima disponibile nell'ordine del JSON e si può cambiare. |
| Greater Esoteric Spellcasting, Divine Mysteries p. 289 | «choose a tradition from which you can cast innate spells due to the Esoteric Spellcasting feat». Verificata la casella del 4° grado con la sola magia divina. |
| Basic Captivator Spellcasting, Impossible Magic p. 92 | «either the illusion or mental trait». Già tre domande, una sola per grado anche dopo l'integrazione. Basic Skysage Divination aggiunge al repertorio, fuori dagli innati. |
| Student of Perfection, World Guide p. 83, e Jalmeri Heavenseeker, Impossible Lands p. 224 | «You gain the ... Qi Spells ... monk class feat», «If you already have the Qi Spells feat, you can instead choose a single 1st‐level monk feat». I manuali precedenti al Remaster separano Ki Strike e Ki Rush e Jalmeri parla di entrambi. Nessuna modifica alla regola di presa, solo parità alla riapertura. |

Altri lettori controllati: `levelSections`, `PlanChoiceModal`, `featChoiceMigration`, `recalcSpells.innateRowsAtLevel`, `innateRows`, `spellListData.getInnateSpellList`, `prepareStoredCharacter`, `addMissingRepeatableGrants`. Due fonti distinte conservano gli usi separati. In `recalcSpells` le vecchie spese seguono l'ID risolto, in `spellListData` la stessa fonte e copia compare una volta.

## Test visti rossi prima del fix
`CharacterSheetPage.innatiTalenti.dom.test.tsx` · nove rossi. «Vecchia scelta e nuovi gradi» per i quattro talenti (manca spell2 in tre, tradizione assente nel quarto), «una sola opzione» per fear e grease (due), «solo gradi e tradizioni ammessi» (409 voci con grease salvato contro 124), «due copie» (doppione ignorato), «K3» (due Qi).

Secondo giro, altri quattro rossi nello stesso file. «Lista degli innati» dava tre righe invece di due. Greater ammetteva anche la tradizione mancante. «Una risposta futura» toglieva Soothe al 7°. «K3, un Qi Spells a mano al 6°» dava tre copie invece di due. Le asserzioni aggiunte su lingua, titolo e contatore sono controlli integrativi.

## Comandi eseguiti
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Primo giro esteso, 43 file e 1.383 prove verdi. Dopo i due casi di livello, 25 file e 3.905 prove verdi incluse le 13 sulla scheda, 32 escluse da `qaFixtures.test.ts`. In totale 62 file distinti.
- `tsc --project tsconfig.s4-incantesimi.json --lib ES2022,DOM,DOM.Iterable` verde sui 11 file TS/TSX e dipendenze con configurazione temporanea rimossa. Al primo tentativo mancavano le dichiarazioni dei dadi, incluse da `src/types/**/*.d.ts`.
- ESLint sugli stessi file, zero errori e due avvisi `no-explicit-any` in `featChoiceOptions.ts` alle righe 246–247, già presenti in `66360b879`. `git diff --check` verde.
- test:guardie: non eseguito, nessuna PR. Controlli separati al posto di `check:delegato`, che non passa `--no-cache` ai test vicini.

## Checklist
1. Sì, rossi sopra.
2. Sì, riusate le diciture EN e IT.
3. Sì, nomi localizzati nel piano e nella lista.
4. Sì, slug e ID di talenti e incantesimi.
5. Sì, livelli 5, 6, 7, 8, 20 e ritorno.
6. N.a., nessuna voce situazionale.
7. N.a., nessuna modifica all'inventario.
8. Parziale, piano e pannello condivisi. DOM desktop.
9. Sì, controllo contro il registro e le altre copie.
10. Sì, confronto con il diff.
11. Sì, fonti e limiti in tabella.
12. Sì, due giri con cambi di tradizione e salvataggi minimi.
13. Sì, progressioni e filtri in tabella.
14. Sì, ricerca per nome, slug e ID, test vicini.
15. Sì, lettori sopra.
16. Sì, chiavi della fonte e della copia, usi separati.

## Da ricontrollare nel browser
Nessun CSS modificato. Letta la lista in CSS-MAPPA. La riga in `InnateSpellsTab.tsx` riusa `custom-item-hint` del pannello condiviso. Piano e pannello Innati provati nel DOM, resa a 1440 e 375 px non misurata.

A entrambe le larghezze, aprire `scripts/qa/fixtures/Q19b-investigatore-L9.json`. Nel piano (su telefono, Creazione e livelli) sostituire Prontezza del Detective al 4° con Lancio Esoterico di Incantesimi. Scegliere Occulto, poi Paura al 4°, Invisibilità al 6° ed Eroismo all'8°. In Incantesimi → Incantesimi innati, verificare che le tre righe mostrino rispettivamente «Grado 1», «Grado 2» e «Grado 3», tutte con «Occulto» e 1/1 leggibili.

## Non verificato
Nessuna suite completa, build, CI, audit, banco o browser. La progressione esaminata è quella al 6° e all'8°, non i gradi successivi delle versioni Greater.

## Decisioni richieste
Nessuna per i quattro difetti. Restano le differenze di edizione in tabella.

## Candidato strumento
Confrontare i ranghi citati nelle description delle concessioni progressive con i livelli delle caselle del piano.
