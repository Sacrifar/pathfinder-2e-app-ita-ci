# Report F6 L17-6b · UI delle ricariche nello statblock GM

Esito: 3 punti fatti, test verdi, `tsc -b` pulito, eslint 0 problemi, `check:delegato` verde sull'area (unico KO: `docs/report-fix/s11-materiali-scudi.md`, già modificato non committato all'avvio della sessione, di altri; non toccato).

## File
- `src/utils/monsterRechargeUi.ts` (+ `.test.ts`, 15 test): funzioni pure. `rechargeActionStates(actions, cooldowns)` -> stato per azione (modo roll/fixed/manual/count, stato idle/recharging/ready/spent, left, used, canUse); `startActionOp` (pulsante «Usa»), `readyNowOp`, `adjustWaitOp`, `resetUsesOps`, `hasUsesToReset`, `newlyReadyActions(before, after)` (left 1→0), `trackerRechargeChips`. Nota: la funzione si chiama `startActionOp` e non `useActionOp` perché il lint react-hooks tratta `use…` come hook.
- `src/services/gmCombatantStats.ts` (+ test in `gmCooldowns.test.ts`): nuove op `cooldown-count` (`delta` relativo: contatore usi n/N e segno «spesa» delle ricariche manuali) e `cooldown-wait` (`delta` relativo: − / + dei round da aspettare). Funzioni `countUse` e `adjustWait`, stessa sanitizzazione delle altre (nomi, tetti, `__proto__`), stesso oggetto se nulla cambia. Nessuna nuova regola Firestore: `isCooldownOp` (`kind.startsWith('cooldown-')`) le instrada già nella transazione di L17-5.
- `src/components/desktop/GMMonsterStatBlock.tsx` (+ `GMMonsterStatBlockRecharge.test.tsx`, 5 test): prop `recharge?: MonsterRechargeLink` (`cooldowns`, `round`, `onOp` che rigetta se non salva); riga sotto ogni azione con ricarica/frequenza contabile; «Usa (1d4)» tira con `roll()` esistente (segreto/pubblico come l'interruttore) e scrive i round solo quando i dadi 3D si sono fermati (`isRollFinal`, totale provvisorio prima); «In ricarica: n round» con −/+ e «Ricarica ora»; chip «Pronta»; contatore «Usi: n/N»; «Azzera usi» per creatura; errore di scrittura = `role="alert"` «Non salvato (offline?). Riprova.».
- `src/components/desktop/SessionPanel.tsx` (+ `SessionPanelRecharge.test.tsx`, 4 test): chip `Soffio 2` / `Soffio ✓` accanto alle condizioni (solo con `onOpenStatBlock`, cioè GM), clic = apre lo statblock; avviso «<azione> ora disponibile» (`role="status"`, classe `gm-session-hint-box` come gli altri messaggi) quando il contatore del mostro di turno passa da 1 a pronto.
- `src/components/desktop/GMSessionManager.tsx`: solo prop `onOpenCombatant` -> `onOpenStatBlock` del pannello.
- `src/pages/GMMonstersPage.tsx` (FUORI ELENCO, necessario: è la pagina che passa `combatantId`/`conditions` allo statblock; avvisato il coordinatore): stato `sessionRound`, `openCombatant(monsterId, rowId)` (sceglie mostro + riga; su telefono apre la vista Mostro), prop `recharge` solo se GM della sessione, sessione non gmless e riga legata.
- `src/i18n/en.ts` / `it.ts`: chiavi `gm.recharge.*` (17).
- CSS: `gm-session.css` (chip e avviso del tracker, sotto "Conditions in the line", caricato su /gm/monsters via GMSessionManager/CombatantConditions), `gm-monsters.css` (riga e piè dello statblock: l'unico file CSS del brief raggiungibile dalla pagina; le regole dello statblock restano però fuori da `gm-creatures.css`, che governa il resto dello statblock). Niente `!important`, niente `style={{}}`.

## Prove attese del brief (tutte nei test)
1. Soffio usato al round 1, tiro 2 → «In ricarica: 2»; tick round 2 → 1; tick round 3 → pronta; due combattenti della stessa creatura indipendenti (`monsterRechargeUi.test.ts`, "Soffio usato al round 1 con tiro 2").
2. `newlyReadyActions`: 1→0 segnala, già pronte / senza lettura precedente / ancora in attesa = nessuna; test componente: l'avviso compare al tick, sparisce al turno dopo e non rispunta.
3. 3/giorno, tre usi → 3/3 e Usa disattivo; Azzera usi → 0/3 e contatore dimenticato; split/merge senza `cooldowns` nel documento pubblico (`gmCooldowns.test.ts`, "cooldown-count e cooldown-wait").

## Decisioni mie (da riportare / cambiare)
- Ricarica manuale (su evento, ore, giorni): «Usa» segna l'azione «Usata» (stato `spent` = `used>0` senza attesa, derivato, nessun campo nuovo); «Ricarica ora» la libera (`cooldown-ready`) e «Usa» di nuovo la spende. Termine IT nuovo: «Usata».
- Frequenze per settimana/mese/anno/secolo trattate come giorno (contatore con «Azzera usi»); solo turno/round senza contatore (come da brief).
- Una frequenza combinata a una ricarica (Soffio 1/giorno con 1d4 round) condivide `used`: «Usa» è disattivo sia durante l'attesa sia a usi esauriti.
- «Ricarica ora» è offerto anche durante l'attesa di una ricarica a dado (il GM può liberarla prima).
- Il chip del tracker non compare per frequenze né per azioni «Usata» a mano (solo attesa e pronta).

## Non verificato
Niente browser né suite completa (come da brief). Dado 3D → scrittura del contatore (effetto su `isRollFinal`) provata solo per ragionamento: nessun test d'integrazione con i dadi veri.

## Da ricontrollare nel browser (desktop 1440 e mobile 375)
1. /gm/monsters con sessione GM attiva e un drago in tabella: nello statblock (legato alla riga) «Usa (1d4)» sotto Soffio; clic → compare il tiro nel registro (segreto/pubblico secondo l'interruttore) e, a dadi fermi, «In ricarica: n round» con −/+.
2. Avanzare turno fino al turno del drago: chip «Soffio n» nella riga, scala a ogni suo turno; all'arrivo a 0 chip «Soffio ✓» e avviso «Soffio ora disponibile» sotto la barra del tracker; tornare indietro e avanzare di nuovo non scala due volte.
3. Clic sul chip del tracker con un altro mostro selezionato: lo statblock passa al drago e alla riga giusta; su 375 px apre la vista Mostro.
4. Due draghi della stessa creatura: contatori indipendenti (cambiare «Combattente in tabella»).
5. Azione «Frequency three times per day»: «Usi: 0/3», tre clic → 3/3 e Usa disattivo, «Azzera usi» → 0/3.
6. Ricarica su evento / 1 giorno: «Usa» → «Usata» + «Ricarica ora» → chip «Pronta».
7. Offline (rete spenta o regole che rifiutano): «Usa» mostra l'avviso rosso «Non salvato (offline?)».
8. A 375 px nessuno sbordo orizzontale: riga di ricarica (a capo, pulsanti 40 px), chip del tracker e avviso; senza GM / fuori sessione / dall'archivio creature nessun pulsante «Usa».

## Autorizzazione GMMonstersPage.tsx
Coord-A ha autorizzato la modifica a `src/pages/GMMonstersPage.tsx` (solo calcolo della prop `recharge` e passaggio allo statblock, stesso schema di strikeApplyTargets). Nota di trasparenza: oltre a `recharge` la modifica contiene anche `sessionRound` (stato letto da watchSession, serve al round dell uso) e `openCombatant` + prop `onOpenCombatant` verso GMSessionManager (serve al clic sul chip del tracker). Se il coordinatore vuole la pagina ridotta al solo `recharge`, il clic sul chip va rimosso.

## Giro di correzioni (revisione pf2e-reviewer)
1. MEDIA: `pendingUse` ora cattura al clic roll, stato dell azione, round e `onOp` del combattente che tira; il tiro si cerca per id nel registro dadi; a dado fermo scrive su quel combattente anche se lo statblock ha cambiato combattente/mostro. Totale che non da attesa = `gm.recharge.saveFailed`. Test: `GMMonsterStatBlockRechargePending.test.tsx` (3). LIMITE: se lo statblock si smonta del tutto mentre il dado rotola non c e piu un componente che scriva o mostri l avviso (non gestito).
2. BASSA: `newlyReadyActions` richiede anche `tickedRound` aumentato; `-` fino a 0 e «Ricarica ora» non fanno piu comparire l avviso (test util + SessionPanel).
Verifiche: test mirati verdi, tsc -b 0, eslint 0, check:delegato OK tranne docs/report-fix/s11-materiali-scudi.md (preesistente, non mio).
