# Fix QA giro H, parte B (righe 19, 24, 27, «Playing Item», 10, n.p. 17/20/21/22, trappola dei dati)

## Esito
Branch `claude/fix-qa-h-b` da `origin/lavoro/migliorie-6` (e6ba3ae93). Tutte le righe sono fatte tranne i due nomi in attesa di approvazione (vedi «Decisioni richieste»). Non toccate le righe della parte A (bacchetta e riposo, titolo di Draining Strike, parentesi vuote, sezione Innati).

## File e comportamento
1. **Ricerca del pannello Azioni** (QA riga 19). Prima confrontava solo `a.name` (inglese) con descrizione e tratti; la card mostra il nome italiano. Ora [actionSearch.ts](../../src/utils/actionSearch.ts) (`actionMatchesSearch`) cerca nel nome mostrato, nel nome italiano dei file di traduzione (le azioni d'avventura stanno solo lì: «Esalare Veleno»), nel nome inglese («Exhale» si trova ancora), nella descrizione e nei tratti, **senza accenti e senza maiuscole**. [ActionsPanel.tsx](../../src/components/desktop/ActionsPanel.tsx) la usa (e `language` entra nelle dipendenze del filtro). **Preesistente ai lotti H**: il filtro sul solo nome inglese c'era da sempre; riga 19 va corretta a prescindere (fatto).
2. **«Piston Gauntlet»**: la condizione `piston-gauntlet` (opzione di tiro dei Guanti a Pistone) ora usa il nome dell'oggetto già in uso (`equipment.it.json`: «Guanti a Pistone»); chiave `situational.situation.piston-gauntlet` in en/it.
3. **«Divine Retribution» e «Playing Item»**: nessuna traduzione esistente (cercato in actions.it.json, translations.ts, equipment.it.json, glossario, it.ts). Proposte inviate al coordinatore: «Retribuzione Divina» e «Strumento in uso» (vedi «Decisioni richieste»).
4. **Scelta «3 az.» di Harm su mobile** (riga 10). `variantActions` era uno `useState` del pannello Incantesimi, che su mobile si smonta cambiando tab. Ora lo stato si ricorda per personaggio in `localStorage` (`pf2e-spell-variant-actions`; `readVariantActions` / `writeVariantActions` in [spellsPanelState.ts](../../src/utils/spellsPanelState.ts), stessa scrittura silenziosa di «ranghi aperti/chiusi»); si ricarica al cambio di personaggio. Valori accettati solo 1-3.
5. **Righe n.p.** (17, 20, 21, 22): vedi «Righe non provate».
6. **QA-PLAYBOOK.md**: nella Preparazione, punto 5, la trappola «dopo un merge o un cambio di branch: `npm run generate:pf2e-data` e riavvio di Vite» con i due sintomi del giro H. Provata anche qui: dopo il cambio di branch `getEffectByName('Enlarge')` dava `undefined` nei test finché non ho rigenerato il blob.
7. **MAPPA-APP.md**: tre voci nelle «Trappole» (nomi delle opzioni di tiro, ricerca Azioni, azioni scelte).

## Righe non provate: test sul risultato finale e passi per il browser
| Riga | Test sul risultato finale | Passi per il ricontrollo nel browser |
|---|---|---|
| 17 · Unbelievable Luck, Ancillary Motes | `featFrequencyMax.test.ts`: «Ancillary Motes … Crystalline Dust 1 + una per copia» (2 e 3 volte al giorno), «Unbelievable Luck: Accidental Shot … once per hour» | Seminare un PG **con i talenti già in `feats[]` nello slot giusto** (il QA li aveva messi nello slot sbagliato e cliccandoli compariva il picker dello slot, non il dettaglio): Ancillary Motes e Extraplanar Haze sono talenti dell'ascendenza Nephilim (`source:'ancestry'`, `slotType:'ancestry'`, livelli 9 e 5); Unbelievable Luck è un talento dell'archetipo Unexpected Sharpshooter (`slotType:'archetype'`, L8 o più) più un talento che dà l'azione Accidental Shot. Talenti → apri Extraplanar Haze: «Frequenza: 2 volte al giorno» con una copia di Ancillary Motes, 3 con due (L11); apri Unbelievable Luck: nel dettaglio «Accidental Shot … una volta all'ora» |
| 20 · Disarm con Disarming Flair | `lottoH4Varie.test.ts`: «Disarming Flair: Disarm ha il tratto bravado» | Q-Spadaccino (Swashbuckler) con Disarming Flair: tab Azioni → cerca «Disarmare» (in IT; con il fix della riga 19 trova anche «Disarm») → la card ha il tratto «Spavalderia» (bravado) |
| 21 · fiala versatile con Firework Technician | `lottoH4Unione.test.ts` e `lottoH4Varie.test.ts` (fiala di fuoco, tipo e tratto) | Alchimista con Firework Technician Dedication e una fiala versatile: tab Armi → la riga della fiala dice danno da fuoco e tratto fuoco; senza la Dedizione «acido» |
| 22 · Q22h (già Grande) | limite dichiarato nel report H4 (un PG già Grande resta Grande; non è un difetto nuovo) | Q22h-minotauro-L9 + Ingrandire Grande: la taglia resta Grande e compare Maldestro 1 «da Ingrandire»; nessun errore in console (il limite sulla portata di un PG già Grande è dichiarato in H4: non va segnalato come nuovo) |
| 22 · Q10n (Minuscolo) | **nuovo** `fixQaHbEnlargeTiny.test.ts` (Sprite: taglia Minuscola e portata 0; con Ingrandire Grande 10 ft; Enorme 15 ft; confronto con un Umano) | Q10n-folletto-firefly-scintilla-L5 → +Bonus → Effetti → «Ingrandire» → scelta Grande → Pugno: portata 3 m (10 ft); con Enorme 4,5 m |

## Comandi eseguiti
- `npm run generate:pf2e-data` (blob rigenerato dopo il cambio di branch).
- Vitest (maxForks 2): `actionSearch.test.ts` (5), `spellsPanelState.test.ts`, `lottoH3AreaSpunta.test.tsx`, `fixQaHbNomiIt.test.ts`, `fixQaHbEnlargeTiny.test.ts` (4): verdi.
- `tsc -b`: 0 errori. ESLint sui file toccati: 0 errori.
- Non lanciati (come da brief): `test:guardie`, `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: aspetto il via del coordinatore.

## Checklist
1. Test rosso prima del fix: vedi sotto.
2. Stringhe EN e IT: sì (`situational.situation.piston-gauntlet`).
3. Nomi inglesi in italiano: «Guanti a Pistone» (esistente); gli altri due in attesa.
4. Slug e `_id`: l'atomo `piston-gauntlet` è lo slug dell'opzione di tiro dell'arma.
5. Livello: nessuna regola dipende dal livello.
6. Righe inerti del pannello: nessuna aggiunta.
7. Dati calcolati non salvati: `variantActions` è stato di interfaccia (non nel PG).
8. Desktop e mobile: stessi componenti; da vedere nel browser.
9. Doppia applicazione: n.a.
10. Il report dice ciò che fa il codice: sì.
11. Regola dal manuale: la portata di Ingrandire da Minuscolo letta dalla description del JSON dell'effetto (+5 ft, +10 se Minuscolo; Enorme +10 / +15).
12. Advisor: non consultato (compito di correzioni piccole e indipendenti).

## Test visti rossi prima del fix
- `actionSearch.test.ts`: «Esala» e «Esalare Veleno» rossi con il filtro precedente (`a.name.toLowerCase().includes(q)`, solo inglese): visto rosso con la prima versione dell'helper, che non guardava `getContentNameIt` (2 test rossi) e verde dopo.
- `spellsPanelState.test.ts` (azioni scelte): le funzioni non esistevano: rosso per assenza (non eseguito prima di scriverle).
- `fixQaHbNomiIt.test.ts` (Guanti a Pistone): il rosso è per costruzione: senza la chiave `formatRollAtom` ricade su `prettifySlug` e dà «Piston Gauntlet» (letto nel codice, non eseguito).
- `fixQaHbEnlargeTiny.test.ts`: conferma, mai rosso (il comportamento era già giusto).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
A 1440 e 375, in IT:
- Tab Azioni → cerca «Esala», «Esalare», «Interdizione», «veleno» (PG Q01 + Golem Grafter Dedication + Iron Lung, Druid Dedication + Protective Spirit Mask): trovano le due card; «Exhale» ancora; con e senza accenti.
- Mobile 375: Q13c + Overwhelming Harm → Incantesimi → Innati → scegli «3 az.» su Harm → cambia tab (Difesa) → torna agli Incantesimi: resta «3 az.» e la colonna Area dice «emanazione di 9 m»; ricarica la pagina: resta; cambia PG: l'altro PG ha il suo (1 az. di default).
- Pannello situazionale con Guanti a Pistone in mano: «(solo se: Guanti a Pistone)».

## Non verificato
- Nessuna prova nel browser (solo test e tipi).
- Riga 22 Q22h: limite noto di H4, non toccato.
- Il test della persistenza di `variantActions` copre le funzioni di lettura e scrittura, non il rimontaggio del pannello (nessun test DOM del pannello intero).

## Decisioni richieste
- Approvate dal coordinatore: «Guanti a Pistone», «Strumento in uso» (Playing Item, in `ROLL_OPTION_LABEL_IT`). «Retribuzione Divina» (Divine Retribution, chiave `situational.situation.divine-retribution`) approvata dall'utente e scritta nel glossario (`docs/GLOSSARIO-IT.md`).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/` — dopo un cambio di branch il blob dei dati può essere vecchio anche per i test (`getEffectByName` dà `undefined`): rigenerare con `npm run generate:pf2e-data` prima di dubitare del codice (già nel QA-PLAYBOOK, punto 5).
