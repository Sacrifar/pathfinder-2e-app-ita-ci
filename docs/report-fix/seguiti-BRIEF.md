# Brief: seguiti del lotto audit (2026-11-13)

Implementazione. Regole comuni: `AGENTS.md` (sezione delegati) e `docs/DELEGA.md`; prima leggi `docs/LEZIONI-AGENTI.md`, alla fine aggiungi lì gli ostacoli nuovi. Chi tocca un CSS legge prima `docs/CSS-MAPPA.md`.

- **Coordinatore** (unico destinatario di report e domande): `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`. Se finisci il budget, scrivi subito il report parziale e manda un messaggio al coordinatore.
- **Stato**: worktree condiviso, branch `fix/seguiti-audit-2` = main `765695bf`, pulito all'avvio. Altre sessioni scrivono in parallelo su aree diverse: tocca solo i file della tua sezione; niente git che scrive (commit, stash, checkout, reset).
- **File condivisi** `src/i18n/en.ts` / `it.ts`, `src/data/translations.ts`, `src/audit/suboptions.handlers.ts`: solo aggiunte o modifiche puntuali, rileggi la zona subito prima di ogni Edit.
- **Baseline** (main `765695bf`): validate:data ok, `tsc -b` 0, lint 0 errori/141 warning, suite 481/481 file (5344 test), isolata 27/27.
- **Metodo**: per ogni talento/oggetto leggi la `description` completa nel JSON (`src/data/pf2e/`, sola lettura: correzioni ai dati solo via errata) e VERIFICA nel codice che la gestione manchi davvero prima di scrivere. Effetti situazionali: toggle o modificatore opzionale, mai sempre attivi, mai solo testo. Mai cancellare scelte per livello (invariante builder). Stringhe nuove in entrambe le lingue.
- **Verifiche**: test pertinenti durante il lavoro; alla fine `npm run check:delegato`. Niente suite completa, niente browser.
- **Lista dei passi**: `update_plan` passo per passo (piano completo al primo messaggio).
- **Report**: file indicato nella sezione, con esito per punto, file cambiati, comandi ed esito, cosa NON è verificato, righe "Da ricontrollare nel browser" (fixture, clic, atteso).
- Se un punto si rivela più grande del previsto (motore da estendere, file centrali fuori area), completa gli altri, descrivi il problema nel report e fermati su quel punto.

## S1 — opzioni dei talenti: scelte predefinite (report `docs/report-fix/seguiti-s1.md`)
Area: `src/utils/featDailyPicks.ts`, `src/utils/situationalEffects.ts`, `SituationalEffectsPanel.tsx`, `featOptionPicks.test.ts`. Contesto: `docs/report-fix/fix-qa-1.md` (sezione "Seguito": tabella dei 20 talenti) e `lotto-d.md`.
1. **Discerning Strike**: l'1d6 di precisione spetta sempre, la scelta serve solo al sanguinamento; oggi senza scelta il d6 non è offerto. Atteso: senza scelta il d6 è offerto come modificatore opzionale; con la scelta che dà sanguinamento si aggiunge quello. Test: nessuna scelta → d6 offerto, niente sanguinamento; scelta → entrambi.
2. **Counterclockwork Focus**: +2d6 contro i costrutti a prescindere dal materiale (esiste la voce "none"). Atteso: senza scelta vale come "none" (dadi offerti, nessun effetto legato al materiale). Test analogo.
3. **Web Walker senza scelta**: il pannello elenca ancora la riga "Modifica del grado di successo… (solo se: Ragnatele)" (qa-ricontrollo fuori lista). Atteso: senza scelta nessuna riga del talento; con "Ragnatele" la riga compare senza il "solo se". Test.
Il meccanismo deve restare generale (una proprietà "scelta predefinita"/"regola che vale senza scelta"), non un `if` sul nome del talento; gli altri 18 talenti della tabella non devono cambiare (test di non regressione su almeno due).

## S2 — inglese residuo nei modali di classe (report `docs/report-fix/seguiti-s2.md`)
Area: `src/components/desktop/SummonerModal.tsx`, `NecromancerModal.tsx`, `src/utils/necromancer*.ts` / `summoner*.ts` se le etichette nascono lì, `it.ts`/`en.ts`, `translations.ts`. Contesto: `docs/report-fix/qa-ricontrollo.md` (anomalie fuori lista) e `fix-qa-3.md`.
1. **Modale Evocatore**: "Link Spells", "HP" (→ "PF") e ogni altra stringa inglese visibile in italiano nelle sue tab.
2. **Modale Necromante**: "void", "vitality" (tipi di danno: usa la funzione di traduzione dei tipi di danno già esistente), "thrall" residui, "Grave Focus", nomi di talenti lasciati in inglese nei testi (`necromancer.infuseVoid`, `necromancer.skeletalExtension` in `it.ts`): coerenti con `translations.ts` e `docs/GLOSSARIO-IT.md` ("sepolcrale", "schiavo").
3. **Visiera Pharasmina**: "Senso: See Invisibility" non tradotto nella scheda (sensi concessi dagli oggetti: cerca dove nasce l'etichetta del senso e usa il nome localizzato).
Prova attesa: un test per punto dove esiste una funzione pura o un dizionario (le chiavi IT non contengono più le parole inglesi elencate); il resto in "Da ricontrollare nel browser".

## T1 — talenti con scelta di abilità rimasti fuori dal lotto C (report `docs/report-fix/seguiti-t1.md`)
Area: `src/utils/featChoiceParsing.ts`, `featProficiencies.ts`, `featSupplementRules.ts`, `featPlanChoices.ts`, test accanto. Contesto: `docs/report-fix/lotto-c.md` (perché furono lasciati) e `fix-revisione-cde.md`.
1. **Magical Knowledge**.
2. **Adept Storyteller**.
Per ciascuno: descrizione completa → cosa concede/fa scegliere → implementazione con lo stesso meccanismo del lotto C (ChoiceSet supplementare, opzioni filtrate, copie distinte). Prova attesa: test con un personaggio che prende il talento → la scelta compare con le opzioni giuste, la scelta fatta produce la competenza/l'effetto, e scendere di livello non cancella la scelta.

## R1 — incantesimi innati/focus a scelta (report `docs/report-fix/seguiti-r1.md`)
Stato all'avvio: S1, S2, T1, T2 consegnati e NON committati (non toccare le loro modifiche; vedi `git status`). Area: `src/data/innateSpellSources.ts`, `src/utils/archetypeSpellFeats.ts`, `src/data/devotionSpellSources.ts`, `featChoiceParsing.ts`/`featChoiceOptions.ts` (solo inserimenti), test accanto. Contesto: `docs/report-fix/lotto-b.md` (Punto 3 e come sono fatti i talenti con dominio a scelta).
1. **Awakened Jewel** (`XVQ0grwx919KQ6ak`): un trucchetto della lista occulta a scelta, innato a volontà. Prova attesa: il talento offre la scelta tra i trucchetti occulti; scelto uno, dopo `recalculateCharacter` compare tra gli innati a volontà; senza scelta nessun innato; sotto il livello del talento l'effetto sparisce e la scelta resta.
2. **Perfect Ki Expert / Grandmaster / Exemplar** (`xCuPob9TuSBKz6Gn`, `9v3wpgvEEiZHO0SJ`, `ST6AhCbEDSMxXf20`): dipendono dalla School of Perfection scelta con Student of Perfection Dedication, che nel codice non c'è. Prima verifica quanto è grande: se la Dedizione richiede solo una scelta della scuola (ChoiceSet) più gli incantesimi focus per scuola, implementa Dedizione + i tre talenti (incantesimo della scuola, punto focus, eventuale aumento di competenza); se serve estendere il motore, fermati e descrivi nel report. Prova attesa: scuola scelta → incantesimo ki giusto tra i focus e riserva aumentata; scuola non scelta → nessun incantesimo.

## R2 — dominio, impulso composito, tratti d'arma giornalieri (report `docs/report-fix/seguiti-r2.md`)
Stato all'avvio: come R1. Area: `src/utils/archetypeDomainFeats.ts` (+ test), area cineta (`src/utils/kineticist*.ts`, `featSupplementRules.ts` solo inserimenti), `src/utils/featDailyPicks.ts` (solo inserimenti: S1 ha appena aggiunto `DEFAULT_OPTION_PICKS`, non modificarlo). Contesto: `docs/report-fix/lotto-c.md` (Punto 3) e `lotto-b.md`. R1 lavora in parallelo su `featChoiceParsing.ts`/`featChoiceOptions.ts`: lì solo inserimenti, rileggendo la zona prima di ogni Edit.
1. **Holy Bloom** (`p6TGLeRmYINvbLNW`) / **Holy Flower** (`C0lm4rtptGdRbLem`): scelta del dominio libertà o zelo, incantesimo di dominio iniziale (Bloom) e avanzato dello stesso dominio (Flower), riserva focus. Stesso meccanismo dei talenti del lotto B. Prova attesa: Bloom con dominio scelto → incantesimo iniziale tra i focus, riserva +1; Flower → incantesimo avanzato del dominio scelto con Bloom; senza scelta nulla.
2. **Elemental Overlap** (`mIL5Qw3mBgvNggZ0`): concede un talento di impulso composito che include il proprio elemento, di livello inferiore a quello in cui si prende il talento; ripetibile con impulso diverso. Prova attesa: le opzioni sono solo impulsi compositi con l'elemento del cineta e livello inferiore; la seconda copia non offre quello già scelto; il talento concesso compare tra i talenti.
3. **Malleable Mental Forge** (`PccekOihIbRWdDky`): scelta giornaliera di due tratti d'arma tra quelli di Mental Forge. Prova attesa: la scelta giornaliera offre i tratti di Mental Forge, se ne scelgono due distinti, e l'arma mentale li riporta; azzerata ai preparativi giornalieri se il meccanismo esistente lo prevede. Se l'arma mentale non ha un punto dove leggere tratti aggiunti, fermati su questo punto e descrivi.

## T2 — oggetti con modalità rimasti fuori dal lotto E (report `docs/report-fix/seguiti-t2.md`)
Area: `src/utils/itemRuleChoices.ts`, `weaponOwnRules.ts`, `weaponOptionalModifiers.ts`, `src/utils/choiceLabel.ts` (tabella IT), `itemModes.test.ts`, `src/audit/suboptions.handlers.ts`. Contesto: `docs/report-fix/lotto-e.md`, `fix-qa-1.md` (select della testa in `WeaponOptionsModal.tsx`).
1. **Chimera Flail**: stesse teste di Chimera's Claw, sceglibili dalle opzioni dell'arma; modificatore attivabile solo con la testa giusta.
2. **Nosoi Charm (Greater)**: stessa modalità del Nosoi Charm base, con i valori della versione superiore.
Prova attesa: test in `itemModes.test.ts` (senza scelta → nessun effetto; con scelta → effetto giusto), etichette IT in `choiceLabel.ts` con test, riga rimossa dalle "non coperte" dell'audit suboptions se applicabile.
