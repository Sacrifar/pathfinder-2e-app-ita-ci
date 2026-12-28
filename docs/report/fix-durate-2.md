# Seguiti di contatori e durate

Branch `claude/fix-durate-2`, da `lavoro/migliorie-6` (7db2d1f15, con la #709).

## Esito

Fatti i nove punti e i due seguiti della revisione. Unita `lavoro/migliorie-6` (2199754c5); `tsc -b`, `check:delegato` e `test:guardie` verdi (sotto, «Controlli finali»).

| Punto | Commit | Esito |
| --- | --- | --- |
| 1. `applyMutagen`, durata dei mutageni | eb995bffb | funzione morta tolta; la durata non è più «1 ora» per tutti |
| 2. `exploitVulnerability()` | eb995bffb | tolta |
| 3. Riposo lungo e forme non di Furia | 17b432d74 | le forme a tempo finiscono |
| 4. Furia Rivitalizzante | 81bb3bc72 | basta il turno successivo intero |
| 5. Offerte che comprendono chi lancia | bf7e724e6 | accendono la carta propria |
| 6. Rango iniziale dei focus | 8c9f7c7af | parte dal rango a cui si potenziano |
| 7. Una sola composizione | e08d0df8d, 54eddd198 | accenderne una nuova chiude la vecchia |
| 8. Contatore su doni, posture, Sintonia | 41632940e | aggiunto |
| 9. Durate delle voci di libreria | fb70efcfe | dieci corrette |

## Seguito dopo la revisione (due punti del coordinatore)

- **Chatterer of Follies** (5e60f0ebc). Testo della bacchetta: «Until the end of your turn, that creature takes a –1 status penalty», dove «your» è chi impugna. La carta sta sulla scheda del bersaglio: ora, in sessione, cade appena passa il turno in corso (`hasTurnPassed`, `endPassingTurnEffects` in `turnEffects.ts`, chiamate da `useTurnEffects`), anche se non tocca ancora al bersaglio. Fuori sessione non c'è un turno da seguire: resta la caduta a fine turno di chi ha la carta, o si toglie a mano. Test `useTurnEffects.sourceTurn.dom.test.tsx`: 3 visti rossi, 1 di non regressione.
- **Codice morto**. Via `utils/activeCompositions.ts`, il campo `activeCompositions` e la sua migrazione; via il campo `activeMutagen` con `getActiveMutagenData`, `getActiveMutagen`, `hasActiveMutagen`, `removeMutagen`, `decreaseMutagenDuration`, `endMutagenEarlyWithRevivifying`, `getMutagenDurationDisplay` e la chiave `alchemist.activeMutagen`. Letti solo dal proprio modulo, dai conteggi di turno e dai test (grep su `src` e `scripts`). Una scheda salvata coi vecchi campi si carica e il turno li ignora (test in `turnEffects.test.ts`, di non regressione). Tolti i due test dei vecchi contatori (mutageno 600→599, composizioni a round).
- **Fixture QA**: 302 rigenerate con `QA_FIXTURES_WRITE=1` (perdono `"activeCompositions": []`; in 6 il campo resta, ereditato dalla scheda di partenza, e cambia solo di posto). Un ramo che aggiunge fixture generate prima di questa unione va rigenerato, altrimenti `qaFixtures.test.ts` esce rosso.
- Test dell'area: 165 file, poi 40 file che leggono le fixture. Unico rosso rimasto, **preesistente sulla base**: `strikeDamageCaratterizzazione.test.ts`, all'istantanea mancano le 14 fixture `DCP*` (solo righe aggiunte, nessun numero cambiato).
- Visto di passaggio: Tempest Touch, Chaotic Spell e Forge dicono «until the end of **your** next turn» (di chi lancia), la carta del bersaglio cade alla fine del turno successivo del bersaglio. Restano `getAvailableMutagens`, `formatMutagenEffects` e `canCreateMutagen`: non leggono il campo tolto, fuori da questo punto.
- Superata la voce «Catena dei mutageni» e `activeCompositions.ts` di «Visto di passaggio» qui sotto.

## Controlli finali (al via del coordinatore)

- **Unione** di `origin/lavoro/migliorie-6` (2199754c5), bdfcd3fb9. Un solo conflitto, l'elenco dei passi di `applyTurnStartEffects` in `turnEffects.ts`: tenuti `tickRageWaitAtTurnStart` (nome di questo ramo) e la rimozione di `decreaseMutagenDuration`, aggiunto `endCompanionSupport` della base col suo commento. La chiamata di `endCompanionSupport` in `applyCombatResetEffects` si è unita da sola.
- **Fixture**: rigenerate le 5 arrivate dalla base (`DCP15`-`DCP18`, `I7a`), ognuna perde solo `"activeCompositions": []`. L'istantanea `strikeDamage` è verde sulla base unita: il rosso segnato sopra non c'è più.
- `npm run generate:pf2e-data`, poi `npx tsc -b`: un errore di questo ramo (54eddd198), l'offerta finta di `MyAllyOffersSection.test.tsx` senza il campo `kind`; corretto, rilanciato: 0 errori.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/**,scripts/qa/**,docs/**"`: **VERDE** (345 file cambiati, eslint 0 problemi su 34 file, fixture QA e 30 file di test dei file cambiati verdi).
- `test:guardie`: esito **verde** in 484 s, audit compresi (94 + 14 + 3 file). Prima del lancio ha aspettato che finissero `tsc -b` e vitest di un altro worktree (`busy-brahmagupta-021f4c`).
- I 4 rossi noti della base (`condizioniMaiuscole.altri`, `equipmentSpellNamesCase`, `k16Occorrenze`, `tabelleMano`) non sono comparsi: non risultano nell'elenco di `test:guardie`, quindi qui non sono stati eseguiti.

## File e comportamento

- `alchemistMutagens.ts`, `AlchemistModal.tsx`, `en.ts`, `it.ts`: via `applyMutagen`; la linguetta Mutageni scrive «1 minuto, 10 minuti o 1 ora, secondo il mutageno» (con Mutageno Persistente resta «fino alle prossime preparazioni»).
- `thaumaturgeExploitVulnerability.ts`: via `exploitVulnerability()`.
- `druidWildShapeBattleForm.ts` (`endTimedFormsOnRest`), `RestModal.tsx`: il riposo lungo chiude le forme di battaglia e la Forma Selvatica a tempo; quelle senza scadenza restano.
- `turnEffects.ts` (`tickRageWaitAtTurnStart`, `tickRageFullTurnLock`), commenti in `barbarianRage.ts`, `rageTempHp.ts`, `character.ts`.
- `effectPickerRank.ts`, `MyAllyOffersSection.tsx`: trucchetti **e** incantesimi di focalizzazione di chi li ha partono da metà livello per eccesso, nel selettore della libreria e in «Le mie offerte».
- `compositionLimit.ts` (nuovo), `compositionDuration.ts`, `allyOffers.ts`, `MyAllyOffersSection.tsx`: accendere o offrire una composizione conosciuta ritira offerta e carta della precedente; con Armonizzare o Sinfonia della Musa restano e il modulo non dice «Sostituisce».
- `allyBuffCatalog.ts` (`includesSelf`), `allyOffers.ts` (`ownCardEffect`, `lightOwnCard`): Benedire, Benedizione, Benedizione della Sfida, Stendardo del Cavaliere e Aura Ectoplasmatica offerte accendono la carta di chi lancia.
- `compositionDuration.ts` (`timedLibraryEffect`), `sessionGift.ts`, `impulseStanceEffects.ts`, `terrainAttunementEffect.ts`: contatore sui doni del GM, sull'Ascesa Ciclonica (100 round) e sulla Sintonia del terreno (1 round). Un dono identico rimandato rinnova i round.
- `errataSystem.ts` (`EFFECT_DURATION_FIXES`), `compositionDuration.ts` (`VARIABLE_DURATION_EFFECTS`): punto 9.
- `docs/MAPPA-APP.md`: righe su `activeEffects`, offerte manuali, quando cala una durata, attesa dopo la Furia.

## Punto 9: durate delle voci di libreria

Riletta la lista delle 330 voci col contatore contro la description di chi le dà; le dubbie anche sui manuali.

| Voce | Prima | Testo | Ora | Manuale |
| --- | --- | --- | --- | --- |
| Chatterer of Follies | 1 round, fine turno | «Until the end of your turn» | 0 round, fine turno | Secrets of Magic |
| Prayer-Touched Weapon | 1 round, fine turno | «Until the end of your turn» | 0 round, fine turno | Knights of Lastwall |
| High-Speed Regeneration (Velocità) | 1 round, fine turno | «until the end of your turn» | 0 round, fine turno | Dark Archive (Remastered) |
| Guiding Words | 1 round, inizio turno | «before the end of their next turn» | 1 round, fine turno | Divine Mysteries |
| Hand Chords | 1 round, inizio turno | «before the end of your next turn» | 1 round, fine turno | Battlecry! |
| Sulfur Bomb | 1 round, inizio turno | «until the end of its next turn» | 1 round, fine turno | Grand Bazaar |
| Entreat Spirit | 1 round | «Duration 1 minute» | 10 round | Divine Mysteries |
| Body of Air | 50 round | fino a fine del prossimo turno, Sostenibile fino a 5 minuti | senza contatore | Rage of Elements |
| Eye of the Arclords | 10 round | 1, 2 o 5 minuti secondo il grado in Arcano | senza contatore | World Guide |
| Wand of Fey Flames | 50 round | lancia Revealing Light, la penalità dura «as long as they are affected»: 2 round, 1 minuto o 10 minuti secondo il tiro salvezza | senza contatore | description della bacchetta (Pathfinder Feybound) e di Revealing Light (Player Core) |

Lasciate come sono, con un dubbio: Starlight Armor (il testo non dà una durata), Arcane Propulsion (5 minuti; illimitata solo col talento di potenziamento).

Lasciate perché corrette sul testo: reazioni e bonus innescati (Energy Absorption, Flame Barrier, Enduring Might, Bottle the Storm, Repel Metal, Call the Ten, Battlefield Persistence, Vanguard's Shield, Skinstitch, Orchestral Brooch, pietre Aeon), elisir, mutageni, pozioni, trappole e cuori incantati, Whispering Staff (Ally, 1 minuto). Per le voci non elencate il controllo è stato sulla description del JSON, non sul manuale.

## Comandi eseguiti

- `npm run generate:pf2e-data`: una volta, a inizio lavoro.
- `npx vitest run <file pertinenti> --poolOptions.forks.maxForks=2`: per ogni punto, verdi.
- File di test dell'intera area (grep dei moduli toccati), a lotti: 205 file, 3704 test. Un solo rosso, `featLevelReaders.audit.test.ts` (`compositionLimit.ts` usava `getActiveFeats` per rilevare un talento): corretto con `getEffectiveFeats`, rilanciati quel file e quelli delle composizioni, verdi.
- `npx eslint` sui file toccati: 0 errori, 5 avvisi preesistenti (`MyAllyOffersSection.tsx`, `errataSystem.ts`).
- `test:guardie`, `tsc -b`, `check:delegato`: in «Controlli finali».

## Checklist

1. Test rosso prima del fix: **no** per il punto 1 (etichetta dei mutageni: test scritto dopo) e per due prove di non regressione del punto 7 e una guardia del punto 8; sì per il resto.
2. EN e IT: sì; una sola chiave nuova, `alchemist.durationByMutagen`.
3. Nomi inglesi in italiano: sì, nessun nome nuovo a schermo.
4. Slug e `_id`: sì per Armonizzare e Sinfonia della Musa (`getFeatById`); le correzioni di durata vanno per nome di voce.
5. Livello: sì (Armonizzare sotto il 6°, Sinfonia al 20, attesa di Furia Rivitalizzante col 17° preso dopo, rango di Acquazzone).
6. Righe inerti: n.a., nessuna riga situazionale nuova.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: la logica è condivisa; schermate in «Da ricontrollare» a 1440 e 375.
9. Doppia applicazione: sì; una carta sola quando un effetto è acceso a mano e poi offerto.
10. Report e codice: sì.
11. Regola dal manuale: sì, sotto in «Decisioni» e nella tabella del punto 9; il libro è indicato, la pagina no (i .txt non la riportano in modo affidabile).
12. Advisor: sì.
13. Estensione ad altri oggetti: offerte con `includesSelf` (5 voci sopra; escluse le aure, le posture del cineta, Inno di Valore e Chiamata alle Armi, che sono solo per gli alleati, e gli incantesimi a bersaglio); durate (tabella del punto 9); focus e trucchetti (38 effetti coperti dal test).
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: contatore letto da libreria, doni, posture, Sintonia; le offerte accettate prendono i round del catalogo. Durata corretta: la legge `getEffectLibrary` (contatore e riga «Durata»).
16. Collisioni e doppioni: sì; carta propria con id `offer:<chiave>`, sostituisce quella accesa a mano dello stesso effetto e lascia quella ricevuta.

Altri lettori controllati: `removeLibraryEffect`, `setActiveEffectRounds`, `maxActiveEffectRounds`, `endTimedEffectsOnRest`, `dropOrphanedParts`, `acceptAllyOffer`.

## Test visti rossi prima del fix

- `RestModal.rageForm.dom.test.tsx` › «anche una forma a tempo che non è di furia finisce…», «Forma Selvatica a tempo…»
- `barbarianRageEnd.test.ts` › i due test sul turno successivo intero
- `effectPickerRank.test.ts` › «chi ha l'incantesimo parte dal rango a cui lo lancia»; `MyAllyOffersSection.test.tsx` › «Acquazzone (focalizzazione)…»
- `compositionDuration.test.ts` › «una sola composizione per volta» (5 di 7); `MyAllyOffersSection.test.tsx` › «con Armonizzare non lo dice»
- `compositionDuration.test.ts` › «offerte non di composizione che comprendono chi le usa» (8)
- `libraryEffectCounter.test.ts` › «doni del GM, Ascesa Ciclonica e Sintonia del terreno» (4), «durate ricontrollate sui manuali…», «durata che dipende da altro…»

Test cambiati perché si aspettavano la vecchia regola:

| File | Prima | Ora |
| --- | --- | --- |
| `RestModal.rageForm.dom.test.tsx` | una forma non di Furia «resta com'era» | finisce se è a tempo (tre test) |
| `compositionDuration.test.ts` | Benedire non accende carte | Resistere all'Energia e Protezione non ne accendono |

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Tutte a 1440 e 375, in italiano; dove c'è testo anche in inglese. «Le mie offerte» compare solo in sessione da giocatore (pannello degli effetti situazionali).

1. `Q17a-alchimista-bombe-L12` → finestra Alchimista → Mutageni: la durata è «1 minuto, 10 minuti o 1 ora, secondo il mutageno» / «1 minute, 10 minutes or 1 hour, by mutagen».
2. `Q16-druido-forme-ordini-L12` → attivare una forma a tempo (Forma Indomita, 1 minuto) → Riposo lungo: la forma non è più attiva.
3. `Q04-barbaro-guardia-ulfen-L18` (ha Furia Rivitalizzante), sessione GM (5181) → giocatore (5182): il GM passa il turno a un altro dopo il giocatore, il giocatore termina la Furia; quando il GM torna sul giocatore l'avviso dell'attesa c'è ancora, quando passa oltre è sparito.
4. `G-bardo-composizioni-L5`: offrire Inno Coraggioso → carta propria; scegliendo Inno di Raccolta il modulo dice «Sostituisce Inno Coraggioso (una sola composizione per volta).»; offrirlo → una sola offerta e una sola carta. Poi accendere Inno Coraggioso dalla libreria degli effetti: l'offerta di Raccolta è ritirata, la carta è una sola. Aggiungendo il talento Armonizzare (dal 6°): niente frase e restano entrambe.
5. `G-bardo-composizioni-L5`: offrire Benedire → carta «Benedire» con 10 round, +1 ai tiri per colpire; la composizione accesa resta; ritirare → carta sparita.
6. `G-necromante-aura-ectoplasmatica-L18`: offrire Aura Ectoplasmatica → carta propria, +1 di circostanza alla CA, 100 round.
7. `Q08-cinetista-body-of-air-L14`: accendere la postura Ascesa Ciclonica dalla carta dell'impulso → carta con 100 round.
8. Sessione GM (5181) → giocatore (5182): donare l'effetto «Parole Guida» → carta con 1 round; quando il GM passa il turno al giocatore resta (0), quando passa oltre è sparita.
9. `G-bardo-composizioni-L5`, libreria degli effetti (senza sessione): «Bomba di Zolfo» e «Zampogna a Mantice» (1 round), «Arma Toccata dalla Preghiera» (fino a fine turno), «Implorare lo Spirito» (10 round), «Corpo d'Aria», «Occhio degli Arcilord», «Bacchetta delle Fiamme Fatate» (nessun contatore, resta la durata scritta).
10. Sessione GM (5181) → giocatore (5182), col turno su un PNG: accendere dalla libreria «Chiacchierone delle Follie»; quando il GM passa il turno, anche a un altro PNG, la carta sparisce.

## Non verificato

- Nulla nel browser.
- Suite intera, `test:isolated`, `audit:effects` completo e build.
- Punto 9: le voci non elencate nella tabella sono state confrontate solo con la description del JSON.
- Ricette: un test temporaneo ha confermato che le fixture 3-6 offrono o hanno ciò che serve; non verificata sulla fixture l'attivazione dall'interfaccia della forma (2) e della postura (7).
- Punto 6 nel browser: **nessuna ricetta**, nessuna fixture ha Acquazzone (né un altro incantesimo di focalizzazione con rango da scegliere); copertura solo dai test.
- Chatterer of Follies: accesa o donata **dopo** che il GM ha già passato il turno di chi impugna, la carta cade al passaggio successivo.

## Visto di passaggio (non toccato)

- **Catena dei mutageni senza chi la scrive**: `activeMutagen`, `decreaseMutagenDuration`, `getMutagenDurationDisplay` («1 ora» fisso), la riga in `maxState` e i loro test. I mutageni vecchi sono stati tolti dalla finestra con f6834ee6e.
- **`ThaumaturgeModal`** elenca ancora gli sfruttamenti che nessuno crea.
- **`utils/activeCompositions.ts`** (`addActiveComposition` e simili): nessuna schermata la scrive.
- **PF temporanei di un effetto a tempo**: restano quando l'effetto finisce (già segnalato nel lotto precedente).

## Decisioni (scelta consigliata, senza fermarsi)

- Punto 3: finiscono al riposo solo le forme **a tempo**.
- Punto 4: Player Core 2, Revitalizing Rage: «you need only to spend at least one full turn not in a Rage».
- Punto 6: il rango resta selezionabile; cambia solo quello di partenza.
- Punto 7: Player Core, Composition: una composizione per turno e una sola attiva; «composizione» = incantesimo col tratto composizione. Vale solo per quelle che il personaggio conosce (le carte accese a mano per un altro bardo restano). Con Armonizzare o Sinfonia della Musa la scheda non sa quale è armonizzata, quindi non ne spegne nessuna.
- Punto 5: `includesSelf` solo dove il testo dice «tu e gli alleati»; fuori le aure e le posture del cineta (le accende chi le ha dalla sua barra).
- Punto 8: un dono del GM uguale e rimandato rinnova i round; le posture senza durata restano senza contatore.
- Punto 9: dove la durata dipende da una scelta o da un tiro, niente contatore invece di un numero sbagliato.

## Lezione nuova / Candidato

Lezione nuova: docs/lezioni/test-tipi-lint.md — con ~200 percorsi `npx vitest run $files` fallisce su Windows con «La riga di comando è troppo lunga»; spezzare l'elenco (`split -l 50`) e lanciare a lotti.

## Advisor

Consultato prima di scrivere il codice (ordine dei punti e trappole) e prima di dichiarare finito.
