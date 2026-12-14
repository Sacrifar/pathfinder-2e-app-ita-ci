# Lotto 3F-b: T25, basi dei nomi delle rune di proprietà

Branch `claude/fix-3f-t25` da `lavoro/migliorie-6` (`cd9cdd0b9`). Decisione dell'utente (2026-11-28): vince il nome del catalogo (`equipment.it.json`).

## Cosa cambia

Le tre tabelle (`weaponRunes.ts`, `armorRunes.ts`, `shieldRunes.ts`) portano il `nameIt` **intero** del catalogo, grado compreso, per tutte le 95 voci che differivano (48 di armi, 45 di armature, 2 di scudi: sono le 55 coppie «base della tabella / base del catalogo» dell'elenco `RUNE_BASI_DIVERSE`, contate dalla sonda sul codice). Nessun id e nessun dato salvato cambia; nessun nome nuovo: ogni voce ha la sua nel catalogo (nessun caso «catalogo senza la runa»).

Esempi: «Fiammante» → «Infuocata», «Gelo» → «Gelida», «Impattante» → «Incisiva», «Affilato» → «Affilata», «Santo» → «Sacro», «Àncora» → «Ancoraggio», «Spegnefuoco» → «Estinzione»; i gradi come nel catalogo: «Radicante Vero» → «Radicamento (Supremo)», «Temibile (Moderata)» → «Terrore (Moderato)», «Stanchimento Vero» → «Emostatico (Supremo)». Le differenze di genere (Pronta/Pronto, Animata/Animato…) seguono il catalogo, anche dove una stessa voce di un'altra tabella ha l'altro genere (per lo scudo: «Animata», «Ritorno»).

Altre tre righe di testo, nelle tabelle, che nominavano la runa base col nome di prima: «Come la runa trascinante / decadente / cinerea» → «Trasporto / Decadimento / Cenerina» (`weaponRunes.ts`, descrizioni della versione superiore). Non è un nome nuovo.

Dove si vede: tendine delle opzioni di arma, armatura e scudo; nome composto delle armi, armature e scudi («+1 Infuocata Gelida (Superiore) Spada Lunga»); dettaglio del danno e carta del Colpo (etichetta della runa); pannello situazionale; formule del Runefabbro.

## Dati salvati

- **Nome composto salvato nell'inventario** («+1 Fiammante Spada Lunga»): le rune stanno salvate per id e il nome si ricompone da lì (`getRecomposedItemName`): la scheda vecchia mostra il nome nuovo. Test: `runeBaseNamesIt.test.ts`.
- **Artigianato** (progetti salvati per nome): `CraftingPanel` salva il nome dell'**oggetto del catalogo** (`findCraftingProjectItem` su oggetti di gioco), che non è cambiato; la tabella dei nomi vecchi di `alchemicalCraftingFormulas.ts` (2T) non va toccata. Le formule del Runefabbro non diventano progetti di artigianato.
- **Formule del Runefabbro** (`RunesmithModal`, `runesmithFormulas.ts`): si salvano per chiave `weapon:<id>` / `armor:<id>`; il nome si legge dalla tabella solo per mostrarlo.
- **Talenti con scelta giornaliera** (`featDailyPicks.ts`, `mindSmithWeapon.ts`): salvano l'id della runa; il nome è solo l'etichetta della tendina.
- **Scelte salvate** (`propertyRunes`, opzioni di scudo e armatura): per id.
- **Nomi vecchi fuori dalle tabelle:** cercati nei test (solo un titolo di test e le coppie fabbricate dell'audit, che restano volute), in `scripts/qa` (nessuna corrispondenza con una runa: «Mutaforma» è la Creatura Mutaforma) e negli elenchi `docs/audit/*-noti.json` (nessuna). Titolo del test di `GlobalDiceDisplay` aggiornato; le sue asserzioni non nominano la runa.
- Nessuna `nameIt` uguale a un'altra nella stessa tabella dopo il cambio (controllato a parte: gli unici doppioni, «Resistente all'Energia» e «Vulnerabilità all'Energia», c'erano già e sono varianti per energia).
- Fotografia `strikeDamage.json`: 3 etichette (`Fiammante`/`Gelo`/`Santo` → `Infuocata`/`Gelida`/`Sacro`), con Edit.

## Audit

- `tabelleRicalcolo.known.ts`: `RUNE_BASI_DIVERSE` e `KNOWN_CASES` vuoti (tolta anche la costante `NOME`, non più usata).
- `tabelleMano.audit.test.ts`: due test riscritti perché il loro campione erano proprio le coppie ora corrette. «le coppie già viste a mano escono» rimette nelle tabelle i nomi di prima e controlla che escano le quattro coppie; «una voce in più con la stessa differenza…» ora prova che una base che torna diversa è rossa (cricchetto e conteggio). Il controllo ha lo stesso scopo e la stessa forza di prima.

## Misure CSS

Nessun CSS toccato.

## Controlli

- Test dell'area (117 file: nominano tabelle delle rune, nomi composti, Opzioni, dettaglio del danno, Colpi, Runefabbro): 1 rosso, la fotografia `strikeDamage.json` (corretta e rilanciata, verde).
- `test:guardie`: VERDE (63 + 12 + 1 file).
- `audit:effects`: la corsa intera è finita con 63 file su 64 e 6 errori «Timeout calling onTaskUpdate» di comunicazione del test (nessuna asserzione rossa; `k9Invariants` non si è chiuso). Rilanciati da soli, con la stessa configurazione, `k9Invariants`, `k9Names`, `testoIt`, `testoItEn`, `tabelleMano`: 5 file, 69 test, VERDI. L'audit intero non è stato ripetuto.
- `testoIt` e `testoItEn` sono quelli dell'audit (completi): verdi.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE. Lint: 0 errori, 62 avvisi (tetto 62).
- In tutto i file dell'audit sono verdi nelle due corse (la corsa intera con 63/64 file e i 6 errori di comunicazione; i 5 file rilanciati da soli).

## Checklist

1. Test rosso prima del fix: sì, sotto.
2. Stringhe in due lingue: n.a.; l'inglese non cambia, tutti i `nameIt` sono quelli del catalogo.
3. Nomi inglesi in italiano: sì (audit testoIt).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.; la riga «L'arma agisce come se avesse…» legge le tabelle e cambia da sola.
7. Dati calcolati non salvati: sì; non si salva niente di nuovo.
8. Desktop e mobile: stessi testi; non provato nel browser (voce sotto).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: conteggi (94 voci, 55 righe) presi dalla sonda sul codice.
11. Regola dal manuale: n.a.; solo nomi.
12. Advisor: una consultazione a lavoro finito: ha fatto verificare davvero cosa salvano artigianato, Runefabbro e talenti, cercare i nomi vecchi in test e script QA, e correggere conteggi e dichiarazioni dei test visti rossi.
13. Estensione ad altri oggetti: le 95 voci sono nell'elenco della sonda (tabella|id|inglese|nome prima|nome catalogo), una per una uguale al catalogo; l'audit le verifica tutte.
14. Test di tutta l'area: sì (117 file).
15. Tutte le strade dello stesso dato: nome composto, tendine, dettaglio del danno, carta del Colpo, pannello situazionale, Runefabbro, artigianato (sopra).
16. Collisioni: nessuna chiave basata sul nome; `nomiDuplicati` fa parte delle guardie.

## Test visti rossi prima del fix

- `runeBaseNamesIt.test.ts` › «il nome composto salvato con le basi di prima si mostra col nome nuovo» e «armatura»: visti rossi con le tabelle vecchie.
- `tabelleMano.audit.test.ts` › «ogni base diversa dal catalogo è nota (e nessuna riga è vecchia)»: **non l'ho visto rosso con le tabelle vecchie** (ho cambiato prima le tabelle, poi svuotato l'elenco). La prova che il test morde è il nuovo «una base che torna diversa dal catalogo è rossa», che rimette una base vecchia nelle tabelle e verifica che il cricchetto la segnali. Il test del campione («le coppie già viste a mano escono») prova il confronto sulle quattro coppie di prima.

## Non verificato

- Il browser (voce sotto), la suite completa, `test:isolated`, la build.
- L'audit degli effetti intero in una sola corsa (vedi sopra).
- La prosa delle descrizioni del catalogo e dei dati che cita i nomi di prima nel corso del testo (per esempio «runa decadente» nel catalogo), fuori dalle tabelle: l'audit non la confronta.
- `docs/GLOSSARIO-IT.md` non è stato toccato: non c'è una regola di glossario per queste coppie.

## Da ricontrollare nel browser

A 1440 e 375, in italiano.
1. Opzioni arma → tendina delle rune di proprietà: «Infuocata», «Gelida (Superiore)», «Radicamento (Supremo)»…
2. Opzioni armatura → «Scivolosità», «Estinzione (Maggiore)», «Terrore (Moderato)»; opzioni scudo con «Animata» / «Ritorno» se compaiono.
3. Carta del Colpo, inventario e stampa di un'arma con più rune: i nomi composti sono un po' più lunghi di prima in alcuni casi («Protezione dei Consanguinei», «Assorbente di Energia (Superiore)»): controllare che vadano a capo senza tagli.
4. Una scheda salvata con «+1 Fiammante …» nello zaino: mostra «+1 Infuocata …».
5. Artigianato → Progetti: un progetto di una runa si apre e si ritira.

## Decisioni richieste

Nessuna.
