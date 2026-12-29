# Report P1 — store dei modificatori e finestra dei dadi (sf2-qa1-p1)

## Esito
Tutti i punti di P1 e la revisione (giro 2, regola unica «se manchi») chiusi sul branch `claude/sf2-qa1-p1-f13dab`, niente push. Nessun CSS toccato. File toccati: `optionalRollStore.ts`, `GlobalDiceDisplay.tsx`, `useDiceRoller.tsx` e i test sotto.

## File cambiati
- `src/utils/optionalRollStore.ts`: `startedSharedTickIds` e `acceptForNewStrike` (l'unica selezione di «cosa entra nel prossimo Attacco», usata da `beginStrike` e dal title); azzeramento alla riattivazione (b); spesa immediata dopo il solo danno (c); `takeHalfOnMissModifier(…, spendAll)`.
- `src/components/common/GlobalDiceDisplay.tsx`: il title dell'Attacco usa `acceptForNewStrike`; il Danno sul colpito noto passa `knownHit` come `spendAll`.
- Test: `optionalRollStore.sharedStrike.test.ts` (tabella, nuovo), `GlobalDiceDisplay.miraMortale.dom.test.tsx` (nuovo, due clic veri), `GlobalDiceDisplay.finalizzatori.dom.test.tsx` (+2), `rangerDeadlyAim.test.ts` (+1).

## Tabella degli stati di Mira Mortale
Stati nel negozio: OFF (spenta), FRESH (armata, nessun tiro), ATK (armata, attacco usato). «Solo danno usato» non esiste come stato: non può più dare nulla a un attacco, quindi si spende subito (decisione c). «Entrambi usati» = OFF.

| Evento | OFF | FRESH | ATK |
|---|---|---|---|
| Attacco | 10 → OFF | 8 (−2) → ATK | nuovo Colpo: spesa, 10 → OFF (title identico) |
| Danno / critico | 1d6 → OFF | 1d6+4 → OFF (danno per primo) | 1d6+4 → OFF (Colpo completo) |
| spunta tolta | OFF | OFF | OFF (i rami serviti si dimenticano alla riattivazione) |
| spunta rimessa | → FRESH | già armata: nulla | già armata: nulla |
| chiusura finestra / fine lancio | OFF | resta FRESH | spesa → OFF |
| riapertura della stessa arma | OFF | resta FRESH | spesa → OFF |
| altra arma | nulla | nulla | nulla |

Tolta + rimessa da ATK → FRESH (caso b: un nuovo Colpo nella stessa finestra). Il test `optionalRollStore.sharedStrike.test.ts` esegue la tabella (16 righe + invariante «title = modificatore del tiro» a ogni Attacco).

## Decisioni
- **(a)**: la causa era il solo-danno: il title mostrava −2 (tick armato, ramo attacco non usato) mentre il clic spendeva la spunta con `beginStrike`. Ora due difese: la spunta si spende subito dopo il danno (c), e il title passa dalla stessa selezione del tiro (`acceptForNewStrike`).
- **(b)**: `setArmedModifier(on)` azzera `sharedBranchesUsed` solo sulla transizione spenta→attiva, solo per id `weapon:` con `sharedAcross`. Le spunte degli incantesimi (Potenza stregonesca: id non `weapon:`) non cambiano: test dedicato. Aggiornato il commento sopra la funzione.
- **(c) casella a metà Colpo**: accesa finché la spunta può ancora dare qualcosa (FRESH, ATK); a danno già tirato si spegne subito. Realizzato nello store (spesa in `consumeArmed` quando restano solo rami d'attacco su una spunta `weapon:`), senza toccare `OptionalModifierTicks.tsx`.
- Punto 2: sul colpito noto si spendono tutte le spunte «metà danno / pieno se manchi» dell'arma. (Giro 1: sul mancato ne restava una per volta; dal giro 2 vale la regola unica sotto: il Danno le spende tutte quando l'attacco del Colpo è stato tirato.)

## Rosso senza il fix (eseguito togliendo il fix a mano)
- (b): rosso senza l'azzeramento. Punto 2: rosso senza `spendAll`.
- (a): rosso (2 test: riga della tabella e DOM) togliendo la spesa dopo il solo danno. Per `acceptForNewStrike`: il test «spunta a tre rami» mostra che senza di essa il title promette −2 (8) e il tiro no (10); il tiro dell'Attacco ora usa la stessa selezione, calcolata prima di `beginStrike`.
- Scostamento da «pura»: `startedSharedTickIds` legge lo stato del modulo (`sharedBranchesUsed`) come tutto lo store; non riceve lo stato in ingresso.
- «valore dalle regole»: il test falsa le regole del talento (−3 / +5) nell'oggetto caricato e verifica spunta, tiro (7) e danno (+5); le ripristina in `finally`.

## Rilievi per il coordinatore
- Filtro su `scopeKey` (GlobalDiceDisplay.tsx, `lastAttack`): il test di giro 1 («attacco con A, poi incantesimo») NON lo rendeva rosso; sostituito nel giro 2 (vedi sotto), ora rosso senza il filtro. Con la UI reale l'unico modo di avere un tiro contro la CA senza arma nella finestra di A è iniettarlo (aprire un incantesimo svuota i tiri).
- Finestra chiusa col controllo vero (`.dice-box-close` → `handleClose`) e riaperta: DOM test (Mira Mortale iniziata spesa, non iniziata resta armata). Nel giro 1 avevo fissato «dopo un colpito noto, chiusura e riapertura la spunta ancora armata vale come mancato»: SUPERATO dalla regola unica (la spunta viene spesa alla chiusura).

## Giro 2 (revisione del coordinatore): regola unica per le spunte «se manchi»
Merge di `lavoro/seguiti-finali-2` fatto (pulito). Un Colpo finisce col Danno (qualunque pulsante), con un nuovo Attacco della stessa arma o quando i tiri della finestra si svuotano. Allora si spendono le spunte `halfOnMiss`/`fullOnMiss` dell'arma che erano ARMATE quando l'attacco di quel Colpo è stato tirato nell'app (`markStrikeAttackRolled` ne ricorda gli id: decisione del coordinatore al giro 3). Una spunta armata dopo quell'attacco appartiene al Colpo successivo e sopravvive.
- Store: `markStrikeAttackRolled`, `endStrike`, `endAllStrikes`, `strikeAttackWasRolled`; `beginStrike` chiama `endStrike` prima di aprire il Colpo nuovo; `finishCastModifiers` (chiusura e apertura di un incantesimo) chiama `endAllStrikes`. `useDiceRoller.tsx`: `endAllStrikes` in `clearRolls`, `openDiceBoxWithWeapon` e `openDiceBoxWithImpulse` (le altre aperture passano da `finishCastModifiers`). Verificato: l'apertura di un'altra riga NON passa da `handleClose`, per questo l'aggancio sta dove i tiri vengono svuotati.
- `GlobalDiceDisplay.tsx`: l'Attacco segna il Colpo, il Danno chiama `endStrike` dopo aver preso la spunta (il critico la spende, fuori dalla formula).
- Le 8 righe della tabella sono test DOM «regola unica 1…8» in `GlobalDiceDisplay.finalizzatori.dom.test.tsx`. Le righe 1 e 6 (spunta armata prima dell'attacco sopravvive all'attacco; nessun attacco nell'app → dimezzato) passano.
- **Test invertito di proposito:** «Danno critico non prende MAI il tick…» (finalizzatori, ~riga 105) diceva «resta armato»; ora il Critico spende la spunta (fuori dalla formula) e il Danno dopo è pieno. **Eccezione alla clausola «solo se l'attacco è stato tirato nell'app»**: il Critico è un colpito, spende anche senza attacco tirato (`takeHalfOnMissModifier(..., spendAll)`). Il commento sopra il Danno è aggiornato.
- **Fine Colpo senza notifica:** `endStrike` non avvisa i `consumeListeners` (nessun tiro ha usato quelle spunte e `useSpentEffects` dice che chiudere la finestra non spende effetti); il Critico, che è un tiro, avvisa come prima.
- **GIRO 3 — riga 4b RIBALTATA (decisione del coordinatore):** Attacco 1 mancato senza Danno, armo il Finalizzatore PRIMA dell'Attacco 2, Attacco 2 (senza CA), Danno → dadi dimezzati, poi spunta spesa. `markStrikeAttackRolled` ricorda gli id armati al momento dell'attacco, `endStrike` spende solo quelli. Righe 1, 6 e 7 invariate; Mira Mortale invariata (logica `sharedAcross`, tabella verde). Test nuovi: riga 4b invertita, riga 10 (armo, Attacco, «Svuota» → spunta spenta; rosso senza `endAllStrikes` in `clearRolls`), riga 9b (altra arma e incantesimo a pannello aperto), riga 11 (Potenza stregonesca e spunta d'impulso armate + listener dei consumi: chiusura della finestra → restano armate, listener non chiamato). Il testo qui sotto sulla vecchia 4b è SUPERATO:
- (superato) **Riga 4b (giro 2):** Attacco mancato senza Danno, armo la spunta DOPO, Attacco 2, Danno senza CA → danno pieno: la spunta è del Colpo 1, che finisce con l'Attacco 2. La frase «una spunta armata prima dell'attacco del Colpo sopravvive a quell'attacco» regge (righe 1 e 6), ma questa sequenza naturale (finalizzatore armato dopo aver visto il mancato, poi un altro Attacco) non la protegge: se vuoi che sopravviva serve ricordare gli id armati al momento dell'attacco.
- **Riga 9:** armo, Attacco, apro un impulso a pannello aperto, senza chiudere → spunta non più armata (rosso senza `endAllStrikes` in `openDiceBoxWithImpulse`).
- Conseguenza dichiarata: dopo un mancato noto, chiudendo e riaprendo la finestra la spunta è spesa e la CA persa; per tirare il danno del mancato serve rimettere la spunta. Il test «finestra chiusa e riaperta dopo un colpito noto» del giro 1 è stato sostituito dalla riga 5 (ora: danno pieno, casella spenta).
- Filtro su `scopeKey` tenuto. Il test precedente non lo rendeva rosso (il colpito veniva perso comunque: `outcomeState` segue l'ultimo tiro). Ora: attacco di A, tiro d'impulso con `degreeRoll 'ac'` senza arma, CA 15 digitata per l'impulso (colpito), Danno di A → dimezzato; senza il filtro sarebbe pieno. Verificato rosso togliendo il filtro; la riga 5 verificata rossa togliendo `endAllStrikes` da `finishCastModifiers`.

## Decisioni richieste
- Conferma di (b): togliere e rimettere la spunta di un'arma azzera i rami già serviti (nuovo Colpo con la stessa spunta).
- Conferma di (c): la casella si spegne subito dopo il solo Danno; resta accesa dopo il solo Attacco.

## Non verificato
- Il browser: nessuna prova a mano (solo happy-dom). `check:delegato --audit`: esito in «Comandi» (un rosso transitorio, ripassato da solo).

## Comandi
- Giro 1: vitest mirato 29 file / 254 test verdi. Giro 2: `src/components/common src/utils/optionalRollStore src/utils/rangerDeadlyAim src/utils/finalizzatoriEsito src/utils/strikeOutcomeNotes src/hooks` (3 fork): 47 file, 583 test verdi (prima delle ultime tre modifiche); `GlobalDiceDisplay.finalizzatori.dom.test.tsx` dopo di esse: 29 verdi.
- `npx tsc -b`: pulito. eslint sui file toccati: 0 errori (3 warning react-refresh già presenti).
- `check:delegato --base lavoro/seguiti-finali-2 --audit`: tutti i controlli OK (area, residui, stili, i18n, dati, tsc, eslint) tranne l'audit: 1 rosso in `situationalToggleCoverage.audit.test.ts` con errore `realpath` su `src/data/pf2e/class-features/perfected-form…` (lettura file, non un'asserzione). Rilanciato da solo: 10 test verdi. Lo considero transitorio (stessa famiglia della lezione sui test che falliscono una volta mentre un'altra sessione scrive sui dati); il comando intero non l'ho ripetuto.
- **Stato finale (giro 2, commit `2909ef6a0`):** `check:delegato --base lavoro/seguiti-finali-2 --audit` ESITO VERDE (tutti i controlli OK, audit 435 test in 32 file verdi; il rosso `realpath` del giro 1 non si è ripresentato).
- **Stato finale (giro 3, commit `5f4258726`):** `check:delegato --base lavoro/seguiti-finali-2 --audit` ESITO VERDE (435 test audit in 32 file); vitest mirato 45 file / 541 test verdi.
- NON eseguita: la suite completa (compito del coordinatore).

## Da ricontrollare nel browser
- Spadaccino con Stratagemma Certo / Finalizzatore Sicuro e Preciso: armare, Attacco (mancato e colpito), Danno e Danno critico, secondo Attacco, chiudere e riaprire, aprire un'altra riga.
- Ranger con Mira Mortale e un arco: armare la spunta, Attacco due volte (title e tiro uguali), togliere e rimettere la spunta tra due Colpi, Danno prima dell'Attacco (la casella si spegne).

## Advisor
3 consultazioni (2 al giro 1, 1 al giro 2: ha fatto invertire il test del Critico, coprire la sequenza «Attacco mancato, armo, Attacco 2», aggiungere il test rosso dell'apertura di un'altra riga e rendere `endStrike` silenzioso per `useSpentEffects`). Giro 1: 1ª, prima dell'approccio: confermato l'impianto; ha fatto verificare che gli id `weapon:` non toccassero gli incantesimi (Potenza stregonesca), chiesto di trattare lo stato «solo danno» con la regola della casella, `spendAll` solo sul colpito noto, test rosso prima del fix. 2ª, prima della consegna: ha trovato tre buchi, tutti chiusi: `check:delegato` non eseguito; test «finestra chiusa» che non chiudeva davvero (ora usa `handleClose`, più il caso del colpito noto); `acceptForNewStrike` senza test rosso e non usata dal tiro (ora usata da entrambi, test a tre rami, prova rossa eseguita).

Lezione nuova: nessuna. Candidato hook: `cd src; …` in Bash ha spostato la cartella di lavoro per le chiamate dopo (percorsi assoluti o subshell); Grep su `src` senza esclusioni → timeout (restringere il path).
