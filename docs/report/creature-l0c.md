# Creature L0c: nomi dei mostri nel combattimento, nella lingua di chi legge

## Esito

Fatto il punto 4 proposto in [creature-l0a.md](creature-l0a.md). Branch `claude/creature-l0c` da `origin/claude/creature-l0a` (`aad5929dc`; all'unione il coordinatore riallinea). Nessuna traduzione nuova e nessun nome italiano nuovo.

**Regola applicata (coordinatore):** in sessione si scrive come prima; l'italiano si calcola solo per disegnare, sul nome salvato. I giocatori che leggono in inglese vedono l'inglese.

## File e comportamento

Moduli nuovi (foglie, senza dizionari):
- `src/utils/creatureNames.ts`: la tabella `creatures-summon.json` (nomi, tipi di drago, qualificatori, Colpi). Prima stava dentro `summonLocalization.ts`, che porta con sé `it.ts`, le traduzioni dei contenuti e i lotti dei testi: i pannelli dell'iniziativa della scheda del giocatore non devono caricarli. `summonLocalization.ts` la importa e riesporta `creatureNameIt`.
- `src/utils/sessionNames.ts`: `sessionNameIt` (nome salvato → italiano: copia numerata «Lupo 2» / «Lupo #3», omonimo con lettera «Lupo A», qualificatori, «(Elite)/(Weak)» → «(Élite)/(Debole)»; nome ignoto invariato), `shownEntryName` (solo righe di mostri con `monsterId`; veto per i mostri creati a mano), `writtenMonsterName` (il nome che entra in sessione), `localizeMonsterRoll` (registro).

Dove si traduce a schermo:
- **Tracciato dell'iniziativa** (`SessionPanel`): nomi, titoli, `aria-label` e pulsanti; il prossimo turno; il promemoria del danno persistente. La rinomina parte dal nome salvato (`setRenameVal(e.name)`), come tutte le scritture.
- **Registro dei tiri** (`SessionPanel`): per i tiri con `monsterId` e `monsterName`, il nome della creatura nel «chi» e nel prefisso dell'etichetta, e i Colpi che la tabella dei Colpi conosce. Un tiro vecchio senza parti: solo il prefisso. Il tiro salvato non cambia.
- **Pannelli del giocatore**: `SheetInitiativePanel` (scheda desktop) e `MobileInitiativePanel`. La tabella condivisa (`SharedInitiativeTable`, sessione senza GM) mostra via `SessionPanel`; le righe veloci non hanno `monsterId` e non si traducono.
- **GM** (`GMSessionManager`, `GMMonstersPage`): elenco «combattente» della scheda, sezione «Applica a…» dopo un Colpo, finestra degli effetti, rilevamento Furtività, piano dell'iniziativa di gruppo («d20 #1 → …»).
- **«Aggiungi creatura»** (`GMAddCreaturePopover`): l'elenco usa il nome mostrato e la ricerca trova anche quello (come l'Archivio).
- **Libreria incontri** (`GMEncounterLibrary`): menu delle creature, righe dell'incontro (anche in modifica), elenco «mancanti» dopo l'avvio. Sono due nomi distinti: `monsterName` (quello che si SALVA nella riga e che va in sessione) e `monsterShown` / `lineName` (quello che si DISEGNA).

Cosa si scrive in sessione (invariato, salvo un caso): il nome inglese; in italiano il nome italiano **scritto dal GM** (`nameIt`), come prima. **Unica modifica ai dati scritti:** il «(Élite)/(Debole)» composto da `applyAdjustment` quando il mostro non aveva un nome italiano è una traduzione dell'app: in sessione resta il nome inglese («Electric Eel (Elite)»), sia nelle aggiunte al tracciato sia nelle etichette dei tiri della scheda (`logName` e `nameLabelParts` di `GMMonsterStatBlock`). Un `nameIt` scritto dal GM, anche con «(Élite)», non si tocca.

## Chi non si traduce, e perché

- **Mostri creati a mano**, sul dispositivo del GM: il bestiario dice quali sono (nessuna `source`) e il tracciato, le liste e il registro non li traducono (`handMadeMonsterIds`). Sugli altri dispositivi **non si può saperlo**: un mostro a mano con lo stesso nome di una creatura dell'archivio e lo stesso `monsterId` di un mostro del bestiario si legge tradotto da chi non è il GM. Residuo dichiarato.
- **Righe veloci** (senza `monsterId`) e giocatori: mai.
- **Riga del tracciato rinominata dal GM** che conserva il suo `monsterId`: se il nuovo nome coincide con una voce della tabella, si legge tradotto (il nome scritto dal GM resta tale nei dati). Stesso limite, stesso rimedio, dei mostri a mano.
- **Tiri dell'iniziativa di gruppo**: portano `monsterName` ma non `monsterId` (`expandGroupInitiativeRoll`), quindi nel registro il nome del gruppo («Giant Rat ×3: …») resta in inglese accanto a un tracciato in italiano. Non aggiungo il campo: cambierebbe il documento condiviso e il veto dei mostri a mano non potrebbe comunque applicarsi (test: tiro senza `monsterId` invariato).
- **Nomi di capacità nel registro** («Stunning Shock», i contatori di ricarica): restano in inglese. Dipendono dai lotti dei testi, che L0b caricherà a richiesta; qui la foglia leggera non li ha.
- **Parti già bilingui** (`{ en, it }`: abilità, condizioni, tipi di danno, nomi di Colpi di una creatura evocata con nome italiano) e il testo `label` di ripiego, scritto nella lingua di chi tira: invariati, già pubblicati così.
- **Finestra dei dadi di chi tira** (`GlobalDiceDisplay`): mostra il testo `label` locale; per le copie dell'archivio il nome è quello inglese di sempre.
- **Figli che ricevono un nome tradotto** (letti uno per uno): `CombatantConditions` e `CombatantStatsEditor` lo usano solo in `aria-label`, titoli e sottotitoli; `GMEffectApplyPopover` e `StrikeEffectApply` mostrano solo l'etichetta e scrivono per `id`. **`PersistentDamageReminder`** invece mette il nome nell'etichetta dei suoi tiri (tiro del danno e prova semplice, che vanno nel registro del GM): ora riceve `name` (salvato, per i tiri) e `shownName` (per il titolo); test in `PersistentDamageReminder.test.tsx`. Revisione del coordinatore: i suoi due tiri (danno persistente e prova semplice) ora portano anche `monsterId` e `monsterName` (il nome salvato) quando la riga è un mostro del bestiario, così il registro li traduce alla resa («Ratto Gigante 2: …»); per i giocatori i campi non ci sono. Compatibilità del documento condiviso: sono campi già in `SESSION_ROLL_FIELDS`, e gli unici lettori di `monsterId` sul tiro guardano `kind === 'initiative'` (`gmSession.ts:829`, `gmSessionMonsterRolls.ts:221`) o `!s.gm` (`gmSession.ts:879`, qui il mittente è il GM): un tiro `roll` di un mostro è già quello dello statblock. `characterName` di questi tiri diventa il nome del mostro invece dell'etichetta intera, come per gli altri tiri del GM.

## Altri lettori controllati

- Scritture del nome (invariate): `addSessionMonsterCopies`, `addSessionMonsterBatch`, `rollSessionMonster` (`monsterName`), `updateSessionMonsterInitiative` (`name: monster.name`, in `SharedInitiativeTable` e `GMSessionManager`), rinomina, `selectedMonsterGroups`/`buildGroupInitiativeRoll` (nome del gruppo).
- Lettori dei nomi disegnati: `SessionPanel`, `SheetInitiativePanel`, `MobileInitiativePanel`, `GMSessionManager`, `GMMonstersPage`, `GMAddCreaturePopover`, `GMEncounterLibrary`, `StealthDetectionInfo` (via `stealthCombatants`).
- Non toccati: `GMEncounterDifficulty`, `GMTreasurePanel`, `PetsPanel`.
- `GMSessionPage`: usa i componenti sopra, nessun nome proprio.
- `monsterId` raggiunge i giocatori (nel documento della sessione che tutti leggono): verificato dalla riga `monsterId?` di `InitiativeEntry` e da `monsterInitiativeEntry`. `gmRollSecrets` toglie solo `hp`, `ac`, `note`, `cooldowns`, `initiativeSkill`.

## Chiavi degli elenchi noti

`src/audit/testoIt.known.ts`: nessuna riga nuova e nessuna riga chiusa da L0c (giro completo `AUDIT_FULL=1`: 0 difetti nuovi, nessuna riga già corretta). Aggiornate le intestazioni dei blocchi, dopo le correzioni di L0a: `GMMonsterStatBlock` da 17 a **10**, `GMCheatSheetContent` da 22 a **4** (era un numero della generazione), e tolta l'intestazione `WeaponsPanel` (0 righe). I totali nel commento di testa non sono toccati.

## Comandi eseguiti (con risultato)

Per ogni controllo, su quale stato: i commit sono `64deb526c` (codice) e `0cd57af13` (promemoria dei danni, test dei pannelli del giocatore, mappa, report). Le guardie, l'audit degli effetti e il lint sono partiti dopo `0cd57af13` (lavorano sull'albero di lavoro); il giro completo dei testi è di `64deb526c`.

- `npx tsc -b`: 0 errori (dentro `check:delegato` e a mano dopo il codice).
- test:guardie: esito **verde** in 205 s (principale 63 file, 3.712 test; audit 12 file, 160; isolati 1 file, 2).
- `npm run audit:effects` (833 s, `maxForks=2`): **64 file, 696 test verdi** (5 saltati).
- `AUDIT_FULL=1` di `testoIt` e `testoItEn` su `64deb526c` (1.749 s): 2 file verdi, 0 difetti nuovi, nessuna riga nota da togliere. Nessuna riga di `testoIt.known.ts` cambia; dopo, solo le intestazioni dei blocchi (commenti): il giro a campione di `testoIt` è dentro `audit:effects`, verde.
- `npm run lint`: 0 errori, 62 avvisi (il tetto).
- Test dei file dell'area, a mano: i 38 file dell'elenco sono 37 verdi più uno rimasto in coda; poi il file dei pannelli del giocatore, che **non finiva** (oggetti nuovi a ogni render nei suoi mock → ciclo infinito), corretto e girato da solo: 4 su 4; promemoria dei danni e pannello: 15 su 15. `check:delegato` rilancia i file cambiati: **18 file verdi**.
- `npm run check:delegato -- --base origin/claude/creature-l0a --allow …` (senza `--audit`): tutti i controlli OK (area, residui, stili, CSS, i18n, dati, `tsc -b`, eslint 0 problemi su 19 file, fixture QA, 18 file di test); l'unico KO era la riga «test:guardie: esito» di questo report, ora presente. La base è L0a: la PR contro `lavoro/migliorie-6` mostrerà anche i commit di L0a finché non è unita.
- `npm run qa:lingua-layout -- --solo gm-combattimento,gm-aggiungi-creatura,gm-incontri,sessione-pg-pagina,gm-scheda-mostro,gm-archivio-creatura` (sola lettura, 1440 e 375): **verde**, 0 voci nuove; restano le 8 note del Goblin Warrior. Nessun `--aggiorna` né `--abbassa`.

test:guardie: esito verde (205 s).

## Test visti rossi prima del fix

- `SessionPanel.nomiItaliani.dom.test.tsx`: rossi prima di toccare `SessionPanel` (nomi del tracciato, aria-label, nome nel registro): 4 test su 8.
- `sessionNames.test.ts`: il caso «(Elite)» era rosso (`Ratto Gigante (Elite)`), corretto nella funzione; gli altri sono nati insieme al modulo, mai rossi per un'asserzione (solo per il modulo mancante).
- **Mai rossi** (codice scritto prima del test, dichiarato): `IniziativaGiocatore.nomiItaliani.dom.test.tsx` (scheda e telefono; la sua prima versione non terminava, vedi comandi), il test del promemoria dei danni con nome mostrato diverso (la correzione è nata dalla revisione), il test di `GMAddCreaturePopover` («copia dell'archivio in italiano») e quello della copia Élite in `GMMonsterStatBlock.resaItaliana.dom.test.tsx` («scrive il nome inglese»). Tutti provano il comportamento finale; il secondo e il terzo hanno anche la prova inversa (inglese, mostro a mano, nome del GM).
- **Test di caratterizzazione** (non potevano essere rossi): le scritture in sessione sono già fissate dai test di L0a (`sessionPayloads`) e dai test del popover (`onAddCopies` riceve il mostro com'è); aggiunto il caso Élite sopra.

## Test esistenti modificati

Nessuno. `GMAddCreaturePopover.test.tsx` ha un test in più, nessuno cambiato.

## Checklist

1. Test rosso prima del fix: **parziale**, vedi sopra.
2. Stringhe in entrambe le lingue: **n.a.**, nessuna chiave nuova.
3. Nomi inglesi nell'interfaccia italiana: **parziale**: i nomi delle capacità nel registro e nei contatori restano inglesi (L0b).
4. Slug e `_id`: **n.a.**
5. Livello: **n.a.**
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati non salvati: **sì**: nessun nome tradotto si salva; test sul nome scritto e sul registro salvato (immutato).
8. Desktop e mobile: **sì**: scheda desktop e telefono del giocatore, tracciato del GM; QA a 1440 e 375.
9. Doppia applicazione: **sì**: un `nameIt` del GM non si ritraduce; il «(Élite)» composto si traduce solo a schermo.
10. Il report dice quello che fa il codice: **sì**, controllato con grep sui siti dei nomi.
11. Regola dal manuale: **n.a.**
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì** (comandi sopra).
15. Tutte le strade dello stesso dato: **sì** per il nome del mostro; elenco in «Altri lettori controllati».
16. Collisioni e doppioni: **sì**: la numerazione dei doppioni (`Lupo 2`) e i nomi con lettera sono gestiti; due mostri con la stessa traduzione ma nomi inglesi diversi si leggono uguali (esempio: «Giant Rat» e un nome che la tabella rende uguale): la riga resta distinta dall'`id`, e `buildStrikeApplyTargets` numera i nomi **mostrati** uguali.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano, con una sessione di prova (GM e un giocatore collegato; anche un giocatore in inglese):

| Schermata | Cosa fare | Atteso |
|---|---|---|
| GM → Combattimento → «+ Creatura» | cercare «ratto»; aggiungere due copie di una creatura dall'archivio copiata nel bestiario | l'elenco dice «Ratto Gigante»; il tracciato dice «Ratto Gigante» e «Ratto Gigante 2»; la riga inglese di un giocatore collegato in inglese dice «Giant Rat» e «Giant Rat 2» |
| GM → Tracciato → Rinomina | aprire «Rinomina» su una riga tradotta | il campo parte da «Giant Rat 2» (nome salvato); il pulsante e il titolo dicono il nome italiano |
| GM → Tiro dell'iniziativa e un Colpo dalla scheda | guardare il registro | prefisso con il nome italiano e Colpo della tabella («Fauci»); da giocatore inglese: «Giant Rat: Jaws» |
| GM → un mostro creato a mano chiamato «Wolf» | aggiungerlo al tracciato | resta «Wolf» (sul dispositivo del GM) |
| Giocatore → scheda desktop, pannello iniziativa | aprirlo | mostri tradotti, il giocatore e le righe veloci no |
| Giocatore → telefono, iniziativa | idem | idem; nome lungo senza taglio |
| GM → Libreria incontri | nuovo incontro con una creatura dell'archivio, poi avviarlo | menu e righe tradotti; il tracciato riceve il nome salvato |
| GM → Élite sulla copia, poi «+ Creatura» | aggiungerla | in sessione «Electric Eel (Elite)»; a schermo «Anguilla Elettrica (Élite)» |

## Non verificato

- Nessuna prova a mano in sessione reale (due dispositivi, lingue diverse): solo test con pannelli montati e servizi simulati e il QA in lettura delle schermate.
- Il QA del browser usa una sessione finta senza giocatori collegati: i pannelli del giocatore sono coperti solo dai test.
- La traduzione di un nome salvato lontano dal tavolo (cloud, bestiario sincronizzato) non è provata.
- I nomi delle capacità nel registro e i contatori di ricarica restano inglesi (vedi sopra).

## Lezione nuova / Candidato

- Candidato strumento: i nomi mostrati nel combattimento si controllano solo a mano; uno scan che cerchi `.name` di `InitiativeEntry` disegnato senza passare da `shownEntryName` lo vedrebbe (oggi sono 14 siti).

## Decisioni richieste

1. **Il residuo dei mostri a mano sui dispositivi dei giocatori** (sopra): accettato come limite o si vuole un indicatore nel documento della sessione (richiede campo in più e controllo in `firestore.rules`). Consiglio: accettarlo, il caso è raro e innocuo (un nome italiano al posto di uno inglese uguale).
2. **Nomi delle capacità nel registro:** decidere con L0b se tradurli (richiede i lotti caricati anche sui dispositivi dei giocatori) o lasciarli inglesi.

## Advisor

Due consultazioni. La prima, prima del codice: tradurre solo a ogni punto di disegno e mai a monte (le scritture leggono i nomi salvati), foglia leggera per i pannelli del giocatore, veto dei mostri a mano sul dispositivo del GM e dichiarazione del residuo, prove dei tre percorsi (italiano, inglese, veto) e test di caratterizzazione. La seconda, a lavoro committato: il file di test dei pannelli del giocatore non era mai finito (oggetti instabili nei mock; ora 4 su 4), il promemoria dei danni persistenti scriveva il nome tradotto nelle etichette dei suoi tiri (ora `name` salvato e `shownName` mostrato, con test), i tiri dell'iniziativa di gruppo e le righe rinominate dal GM vanno tra i limiti dichiarati, la riga della mappa di L0a va aggiornata, e le verifiche vanno riportate commit per commit.
