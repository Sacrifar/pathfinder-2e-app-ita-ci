# Fix lotto 1E «flussi» (ondata 1, giro 2): N33 e N34

## Esito

Fatto nel codice, con test unitari/di componente. La chiusura nel browser (`qa:flussi --abbassa`) la misura il coordinatore dopo l'unione: qui `qa:flussi` non è stato lanciato e `docs/audit/flussi-noti.json` non è stato toccato.
Branch `claude/fix-1e-flussi` da `origin/lavoro/migliorie-6` (e9dbf93d4). Commit: `348f95b15` (N33), `deace48f8` (N34), `579c89872` (Obsidian), più il commit di questo report.

## Seguito: «Opzioni» della Difesa (chiesto dal coordinatore, stessa causa di N33)

Commit `10019e469`. In `DefensePanel.tsx` i punti che costruivano una voce a partire dallo slot erano due, le bozze di `handleOpenArmorOptions` e `handleOpenShieldOptions`; le salvavano i quattro gestori «Salva gratis» e «Compra» (rune) di armatura e scudo. Ora la bozza viene da `keepEquippedDefenseItem`, come «Riponi»: ha un suo `instanceId` e continua a entrare nello zaino solo quando il modale salva («Annulla» non salva niente). Gli altri gestori del pannello (danni e riparazione dello scudo, alzare lo scudo, difese manuali, scelte del background, investitura) non creano voci.

Che cosa cambia nella voce, solo per lo slot senza voce:
- armatura: `worn` è `false`, come in tutte le altre strade che creano la voce di un'armatura indossata («Compra», «Aggiungi gratis», «Equipaggia», «Togli», «Riponi»); prima solo la bozza di «Opzioni» metteva `true`;
- l'ingombro di partenza è quello del catalogo, non quello già modificato da regole;
- un'armatura o uno scudo specifico mostra nel modale le rune incorporate.

Test (`ShieldHpOnSlotChange.dom.test.tsx`), sui pulsanti veri: quattro casi (armatura e scudo × «Salva gratis» e «Compra» runa), **visti rossi prima della correzione** (`instanceId` mancante); «Opzioni» e «Annulla» è una guardia, verde anche prima. Dopo: tutti i 28 file di test che citano il pannello, i due modali o `defenseEquip` sono verdi; test:guardie rilanciato, verde in 268 s; `audit:effects` rilanciato a PC libero, verde (61 file, 748 s). `check:delegato` e lint rilanciati sullo stesso stato: verdi.

## File e comportamento

| File | Che cosa cambia |
|---|---|
| `src/components/desktop/DefensePanel.tsx` | **N33.** «Riponi» di armatura e scudo passa da `keepEquippedDefenseItem`, la stessa funzione di «Togli»: uno slot senza voce ne riceve una con un `instanceId` suo (e, per lo scudo, i PF attuali). Resta un solo ramo che rinomina la voce indossata. Tolti gli import non più usati (`ShieldRunes`, `withShieldCurrentHp`; la funzione resta, la usano `grantedItems.ts` e `hardlightBuckler.ts`). |
| `src/components/desktop/CombatantStatsEditor.tsx` | **N34, Invio.** `ev.preventDefault()` sull'Invio nel campo: il fuoco passa alla barra mentre il tasto è ancora in gestione e il browser consegnava l'Invio al pulsante, che riapriva il riquadro. **N34, Esc.** La barra riprende il fuoco con `preventScroll: true`. Vale per ogni chiusura (Esc, Invio, «Danno», «Cura», «Imposta PF») e a ogni larghezza: chiudere il riquadro non sposta mai la pagina. |
| `ShieldHpOnSlotChange.dom.test.tsx` | Due test nuovi (scudo e armatura senza voce, «Riponi»). |
| `CombatantStatsEditorFocus.test.tsx` | Cinque casi nuovi. Cambiati lo stub di `focus` (registra anche le opzioni) e l'aiutante `enter` (ora l'evento ha `preventDefault`): nessuna aspettativa esistente è cambiata. |
| `scripts/obsidian/collegamenti.mjs` | Tolto il doppione `riquadro-pf-gm` (le due voci dei flussi sul riquadro e la riga C23). |
| `src/audit/obsidianEsporta.audit.test.ts` | «i doppioni si collegano nei due sensi» usa il doppione «status»; il membro che è un documento del repo, prima verificato con C23, ora è verificato con la guardia del glossario. |

N33 non è citata nei file di Obsidian; N34 non ci è più citata. L'unico riferimento ai percorsi rimasto è la tabella percorso → zona di `scripts/obsidian/fonti.mjs`.

Una differenza rispetto a prima, solo per lo slot senza voce: la voce creata da «Riponi» salva l'ingombro del catalogo (come «Togli») e non quello già modificato da Costruzione Pesante o dagli oggetti indossati, che è un valore calcolato.

Sempre solo per lo slot senza voce, un'armatura o uno scudo specifico riceve sulla voce le sue rune incorporate (`withBaseRunes`), come con «Togli».

Altri lettori controllati: la voce creata si legge con `getEquippedArmorEntry` / `getEquippedShieldEntry` (nessun cambio); `keepEquippedDefenseItem` è la stessa funzione già usata da «Togli», «Scambia» ed «Equipaggia»; il ricaricamento (`migrateCharacter`) trova ora l'`instanceId` già presente; `CombatantStatsEditor` è montato solo da `SessionPanel` (test `turnEnd` e `tiebreak` verdi). Ho letto il passo «slot senza voce: «Riponi» (C11)» di `inventario.mjs`: chiede una sola voce per oggetto, con un `instanceId` unico, e 11 PF sullo scudo. Aggiornata la riga di `MAPPA-APP.md` §2.8, che diceva «"Riponi" salva per conto suo».

Obiettivo di `--allow`: `src/components/desktop/DefensePanel.tsx,src/components/desktop/CombatantStatsEditor.tsx,src/components/desktop/ShieldHpOnSlotChange.dom.test.tsx,src/components/desktop/CombatantStatsEditorFocus.test.tsx,scripts/obsidian/collegamenti.mjs,src/audit/obsidianEsporta.audit.test.ts,docs/report/fix-1e-flussi.md,docs/MAPPA-APP.md` (il brief non dava l'elenco: è quello dei file delle due cause, di Obsidian e della mappa).

Fotografie riscritte (fixture QA, baseline, `__reference__`): nessuna. Nomi italiani nuovi: nessuno. Nessuna regola di gioco toccata, quindi nessun controllo sui manuali.

## Comandi eseguiti (con risultato)

- `npm install` (il worktree non aveva `node_modules`) e `npm run generate:pf2e-data`: ok.
- `ShieldHpOnSlotChange`, `DefensePanelStoredName`, `DefensePanelGrantedInactive`, `WeaponShieldSavedMaterial`, `defenseEquip`, `hardlightBuckler`: 6 file verdi.
- `CombatantStatsEditorFocus`, `CombatantStatsEditorStates`, `SessionPanel.turnEnd`, `SessionPanel.tiebreak`, `testResetModulesScan`: 5 file verdi.
- `obsidianEsporta.audit.test.ts` (config audit): verde.
- `npm run obsidian:esporta -- --vault <cartella nello scratchpad>`: 582 file, **avvisi 0**. Mai sul vault vero.
- test:guardie: verde, 211 s (3 corse: 63, 12 e 1 file di test).
- `npx eslint` sui file toccati: nessun errore (`collegamenti.mjs` è escluso dal lint per configurazione).
- `audit:effects` (`maxForks=2`, PC libero): verde, 61 file di test, 625 s; nessun file riscritto.
- `check:delegato --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): VERDE (area, residui, parità i18n, dati, `tsc -b` 0 errori, eslint, fixture QA, test dei file cambiati).
- `npm run lint`: 0 errori, 62 avvisi.

## Checklist

1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun testo nuovo; il nome salvato sulla voce resta inglese come prima (`STORED_NAME`).
4. Slug e `_id`: n.a., nessun rilevatore.
5. Livello: n.a., nessun effetto che dipende dal livello.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: sì, la voce nuova salva i dati del catalogo (anche l'ingombro).
8. Desktop e mobile: sì per il codice (stessi componenti alle due larghezze); non visto nel browser.
9. Doppia applicazione: sì, i PF dello scudo li salva ora solo `keepEquippedDefenseItem` (tolta la seconda scrittura con `withShieldCurrentHp`).
10. Il report dice quello che fa il codice: sì, controllato con grep e con il diff.
11. Regola dal manuale: n.a.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a., nessuna estensione (vedi «Decisioni richieste»).
14. Test di tutta l'area: sì, i file elencati sopra, più le guardie.
15. Tutte le strade dello stesso dato: sì per `DefensePanel`: «Riponi», «Togli», «Opzioni» e rune passano da `keepEquippedDefenseItem` (vedi «Seguito»).
16. Collisioni e doppioni: sì, una sola voce per «Riponi» (il test conta le copie).

## Test visti rossi prima del fix

- `ShieldHpOnSlotChange.dom.test.tsx` › scudo imbracciato senza voce a 11: «Riponi» gli dà una voce con un instanceId suo e i suoi PF
- `ShieldHpOnSlotChange.dom.test.tsx` › armatura indossata senza voce: «Riponi» le dà una voce con un instanceId suo
- `CombatantStatsEditorFocus.test.tsx` › «3» + Invio, «=12» + Invio, «+4» + Invio: l'azione predefinita del tasto è annullata (3 casi)
- `CombatantStatsEditorFocus.test.tsx` › Esc: la barra riprende il fuoco senza scorrere la pagina
- «un tasto qualunque non viene annullato» è una guardia: non è mai stato rosso, impedisce di annullare tutti i tasti.

## Da ricontrollare nel browser

- Difesa (1440 e 375), scheda vecchia con armatura e scudo nello slot senza voce nello zaino, «Riponi»: l'oggetto resta nello zaino. Devono sparire da `flussi-noti.json` le 4 voci `inventario-stati` (`@1440` e `@375`, «armatura riposta» e «scudo riposto: la voce ha un instanceId suo»).
- Tracker del GM a 1440, riquadro dei PF di una creatura, numero + Invio: i PF scendono una volta sola e il riquadro si chiude. Deve sparire `gm@1440|PF della creatura dal riquadro|numero + Invio chiude il riquadro, come il pulsante «Danno»`.
- Tracker del GM a 375, riquadro aperto, barra scorsa fuori schermo, Esc: il riquadro si chiude e la pagina resta dov'è. Deve sparire `gm-scorrimento@375|Esc con la barra dei PF fuori schermo (QA #310)|Esc non sposta la pagina`.
- Difesa (1440 e 375), scheda con armatura e scudo senza voce, «Opzioni», una runa, «Compra» (o «Salva gratis»): il modale si apre come prima, l'oggetto compare nello zaino una volta sola e resta indossato o imbracciato.
- Tracker del GM a 1440, riga a filo del bordo della lista: «Danno» e «Cura» chiudono il riquadro senza spostare la lista.

## Non verificato

- Il DOM finto e happy-dom non riproducono il clic generato dall'Invio né lo scorrimento da `focus()`: i test provano il meccanismo (`preventDefault`, `preventScroll`), non il sintomo.
- `qa:flussi` e le prove nel browser.
- L'esportazione Obsidian dopo che le sei voci saranno uscite da `flussi-noti.json`: il test non ne nomina più nessuna (grep), ma lo stato abbassato non è stato simulato.
- `tsc -b` completo, suite completa, `test:isolated`, build: al coordinatore.

## Decisioni richieste

- Nessuna decisione di regole o di nomi.
- Il seguito su «Opzioni» e rune è stato confermato dai test e corretto in questa PR (vedi «Seguito»).
- Le righe N33 e N34 in `piano-fix-ondate.md` e nel registro dei bug risultano ancora aperte: non le ho toccate.

## Advisor

2 consultazioni. La prima (prima del codice) ha confermato il passaggio da `keepEquippedDefenseItem`, ha distinto le due correzioni di N34 (`preventScroll` non risolve l'Invio) e ha chiesto che Obsidian resti verde anche senza le voci dei flussi. La seconda (a lavoro committato) non ha trovato difetti nel codice; ha fatto leggere il passo C11 del percorso e la mappa (da lì la riga di §2.8 da aggiornare) e precisare il report.

## Candidato hook

`npx vitest` in un worktree senza `node_modules` → scarica un altro vitest, che rifiuta `--poolOptions`: lanciare prima `npm ci` / `npm install` (lezione già in `docs/lezioni/dev-server-browser.md`, I5).

## Candidato strumento

«Una voce di inventario nasce senza `instanceId`» è tornato in più punti (B732, N33, ora «Opzioni») → un test di scansione che vieti letterali di voce di inventario senza `instanceId` fuori da una funzione comune li vedrebbe.
