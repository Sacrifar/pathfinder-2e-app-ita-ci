# sf2-monk-slug-remaster: i 43 rilevatori del Monaco con slug assente dai dati

## Seguito (decisione del coordinatore: togliere i rilevatori di talenti inesistenti)
Stessa decisione presa per lo Stregone. Sullo stesso branch:
- **Tolti 41 rilevatori** da `monkSimpleFeats.ts` (121 → 80 `has*`): tutti quelli con slug assente dai dati, tranne `hasPathToPerfection` (privilegio di classe vero, lo usa `classSimpleFeats.activeFeats.a.test`). Elenco in `REMOVED_DETECTORS` di `monkSimpleFeats.featId.test.ts`, con un test che controlla che non tornino.
- **`MonkModal.tsx`**: tolti `hasAbundantStep` e `hasEvasion` (import) e le loro due righe («Abundant Step» nelle abilità qi, «Evasion» nelle abilità speciali): nel Remaster non esistono e non comparivano mai.
- **i18n** (`en.ts`, `it.ts`, Edit piccoli): tolte `monk.abundantStep`, `monk.teleportQiAction1Focus`, `monk.evasion` (usate solo da quelle due righe; verificato con grep, comprese le chiavi dinamiche `monk.acType.*`, non toccate). Test di parità i18n verdi.
- **Lasciato e segnalato** (non toccato, fuori dal brief): le icone `abundant-step` (`src/icons/aliases.ts`, `src/icons/names.ts`) e `evasion` ora non più usate da `MonkModal`; la tabella dei costi ki `'abundant-step': 1` in `monkKiPool.ts:80` (dati di costo, non un rilevatore); le classi CSS `ki-ability-item`, `special-ability-item` ecc. restano usate dalle altre righe; `getMonkFeatsByLevel` (nessun chiamante) elenca ancora gli slug vecchi.
- **Equivalenti probabili dei 3 dubbi** (senza chiamanti, rimossi; NON agganciare senza una regola scritta): `iron-blood` → `ironblood-stance` (livello 8) / `ironblood-surge` (livello 14); `slow-fall` → forse assorbito da `dancing-leaf` (livello 2); `quaking-palm` → `one-millimeter-punch` (livello 16). Altri: `ki-rush` → incantesimo `qi-rush`; `evasion`: il Monaco Remaster non ha Evasion; `abundant-step`: assente da Player Core 2.
- **`featSlugUnknown.known.ts`**: la riga di debito del Monaco è tolta; resta un solo caso, voluto, tra i VOLUTI: `utils/monkSimpleFeats.ts::hasPathToPerfection::path-to-perfection` (privilegio di classe). Audit `featSlugUnknown` + `featSlugOnly`: 4 file / 33 verdi.
- Test: `monkSimpleFeats.featId.test.ts` ora 84 verdi (80 rilevatori, un solo slug fuori dai dati, i 41 rimossi non esportati, Lightning Qi). Gruppo monk*/MonkModal/classSimpleFeats/livello/importCycles/rawFeatsReads/situationalToggleCoverage/i18n: 25 file / 382 verdi.
- `docs/audit/archetype-testmatrix.md` lo rigenera il coordinatore (non toccato).

## Esito (prima parte)
Parziale per scelta motivata: UN rilevatore corretto (`lightning-ki` → `lightning-qi`), gli altri 42 NON hanno un equivalente Remaster nei dati e restano com'erano, ognuno con il suo motivo nel test e nell'audit. Branch `lavoro/sf2-monk-slug-remaster` (da `lavoro/seguiti-finali-2`, base con l'audit `featSlugUnknown`), worktree dedicato (il vecchio `sf2-slug-monk` era unito e senza modifiche: rimosso), commit sul branch, nessun push.

## Metodo
Per ognuno dei 43 slug: ricerca del file per slug e per nome in `src/data/pf2e/feats`, `class-features` e `spells` (ATTENZIONE: i privilegi stanno in `class-features`, non `classfeatures`), elenco dei talenti Remaster del Monaco (`feats/class/monk/level-*`), manuale Player Core 2 (avanzamento del Monaco, righe 7205-7216; ricerca «Abundant Step», «Evasion»), elenco dei chiamanti (grep su `src`).

## Risultato per i 43
- **Corretto (1):** `hasLightningKi` — il talento Remaster di livello 20 è `lightning-qi` (rinomina ki → qi; `monkKiPool.hasLightningKi` lo usa già, test `monk.activeFeats`). Ora slug e `_id` (dai dati) sono riconosciuti; aggiornata anche la voce di `getMonkFeatsByLevel` (nessun chiamante). Chiamanti di `monkSimpleFeats.hasLightningKi`: nessuno, quindi nessun numero cambia.
- **Privilegio di classe, non un talento (2):** `path-to-perfection` esiste in `class-features/path-to-perfection.json` (Monaco 7°, Player Core 2) ma non è una voce di `character.feats`: `hasPathToPerfection` non ha chiamanti vivi (solo `classSimpleFeats.activeFeats.a.test`, che prova la regola attivo/inattivo con una voce salvata per slug) → lasciato, motivato. `evasion`: nel Remaster il Monaco NON ha Evasion (l'avanzamento di Player Core 2 non la elenca; `classes/monk.json` non la contiene; `class-features/evasion.json` è dei Guns & Gears) → `hasEvasion` resta falso e la riga «Evasion» di `MonkModal` resta nascosta, come prima: comportamento giusto per il Remaster.
- **Incantesimo, non un talento (2):** `ki-rush` (= incantesimo `qi-rush`, `spells/focus`, concesso da Qi Spells) e `gentle-breeze` (solo incantesimo di rango 2).
- **Nessun equivalente nei dati (38):** abundant-step (assente anche da Player Core 2: `MonkModal` mostra «Abundant Step» solo con la voce nella scheda, mai, come prima), adamantine-mountain-soul, calm-of-the-forest, deflecting-burst, disorienting-foil, elemental-resists, empty-body, evasion-14, expansive-windmill, fast-movement, fist-of-the-unbound-air, flowing-motion, focused-deflection, focused-shot-12, form-of-the-flying-star, imitation-devilry, iron-blood, kata-form, ki-stand, ki-strike-burst, ki-strike-push, ki-vibration, mastery-of-the-stars, mind-palace, mirrored-pose, mystic-acuity, mystic-resistance, mystic-shadows, quaking-palm, rebounding-form, resonant-reflections, returning-obi, slow-fall, steady-from-the-storm, stillness-of-the-forest, tongue-of-sun-and-moon-14, unbalancing-wind, zen-transcendence. Nessun file con quel nome o slug; non indovinati. Casi dubbi lasciati nell'elenco: ad esempio «iron-blood» ricorda `ironblood-stance` (livello 8) e `ironblood-surge` (livello 14), «slow-fall» potrebbe essere assorbito da Dancing Leaf, «quaking-palm» da `one-millimeter-punch`: senza chiamanti e senza regola scritta non c'è nulla da accendere, e un'associazione sbagliata attiverebbe un effetto che non c'è.

## Chiamanti e comportamento
Solo `MonkModal.tsx` chiama due dei 43: `hasAbundantStep` (riga 381) e `hasEvasion` (479). Entrambi restano falsi, quindi nessun effetto della scheda cambia. Gli altri 41 non hanno chiamanti (solo test).

## Altro, scoperto e sistemato
- La base aveva l'audit `featSlugUnknown` rosso su questo file: dichiarava 146 casi, ma il mio alias locale `has(character, '…')` non è un nome che lo scanner riconosce (conta 0) e perdeva di vista i 43 slug. Alias rinominato `hasEffectiveFeat` (nome riconosciuto): ora l'audit vede 42 casi e la riga `monkSimpleFeats.ts` di `featSlugUnknown.known.ts` è aggiornata a 42 col motivo reale.
- Nota per c18 (audit `featSlugUnknown`): lo scanner non riconosce l'alias `has` (usato anche in `weaponRange`, `rogueManualTicks`): i loro letterali sono reali (verificato), ma un alias con quel nome nasconderebbe slug sbagliati.

## Test
- `src/utils/monkSimpleFeats.featId.test.ts`: `SLUG_NOT_IN_DATA` ora è un registro slug → motivo (42, ognuno con ragione di almeno una frase, e uguale all'insieme reale calcolato sul sorgente); nuovo test su `lightning-qi` (slug e `_id` dai dati → true, concorda con `monkKiPool.hasLightningKi`, lo slug vecchio non è più un talento); test che i due chiamanti vivi (Evasion, Abundant Step) restano falsi senza il talento. Rosso con lo slug vecchio (2 test), verde con `lightning-qi` (84 test).

## Comandi eseguiti (con risultato)
- `npx vitest run --maxWorkers=2 src/utils/monk src/components/desktop/MonkModal src/utils/classSimpleFeats src/utils/livello.activeFeats.test.ts src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts src/utils/situationalToggleCoverage.audit.test.ts src/utils/featIdMatch.test.ts`: 17 file / 329 verdi.
- `npx vitest run --config vitest.audit.config.ts src/audit/featSlugUnknown src/audit/featSlugOnly`: 4 file / 33 verdi.
- `npx tsc -b` pulito; eslint 0; `npm run audit:effects` e `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi esito nel messaggio al coordinatore.

## Da ricontrollare nel browser
Scheda di un Monaco → modale del Monaco: si apre e mostra le stesse righe di prima (la sezione «Abilità speciali» e la lista delle abilità qi senza le due righe tolte, che comunque non comparivano mai); nessuna sezione vuota né errore in console, a 1440 e 375 px. Nessun CSS toccato.
Verifiche di questo seguito (con `--maxWorkers=2`, un comando alla volta): `audit:effects` con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` (la config dell'audit non accetta `--maxWorkers`: «minThreads and maxThreads must not conflict»): 22 file / 134 verdi; `check:delegato --base … --allow …`: VERDE; `docs/audit/archetype-testmatrix.md` rigenerato dall'audit e ripristinato (lo rigenera il coordinatore).

## Non verificato
Nessun browser. Le associazioni non fatte (i 38 + dubbi) vanno decise sui manuali solo se si vuole davvero un rilevatore per quel talento; per ora nessun codice li chiama.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — `class-features` (con il trattino) è la cartella dei privilegi di classe nei dati, non `classfeatures`: una ricerca nella cartella sbagliata dà «nessun privilegio» e fa passare per inventati slug che esistono.
- Candidato strumento: lo scanner `featSlugUnknown` dovrebbe riconoscere anche gli alias locali di `characterHasEffectiveFeatId` (qualunque `const x = characterHasEffectiveFeatId`), o vietare l'alias `has`, per non perdere casi dopo una riscrittura.
