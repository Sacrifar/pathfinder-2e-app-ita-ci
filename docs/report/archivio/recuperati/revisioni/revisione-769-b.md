# Revisione PR #769 (ricontrollo delle correzioni): avviso delle tattiche del Comandante

Ramo `claude/feat-tattiche-reazione`, punta `c0889bce0`, diff contro `856de9fcc` (i due commit delle correzioni: `ae4fb9c39`, `c0889bce0`).
Metodo: prima il diff e i chiamanti, poi le schede, poi le description; solo alla fine il report del delegato.

## Esito

**0 alte, 1 media, 0 basse, 3 cosmetiche.**

## Rilievi

### Medie

**M1. L'avviso può chiudersi da solo appena compare, se il giocatore non è sulla scheda (cache persistente di Firestore).**
`TacticSignalNotices` apre un `watchSession` quando compare il primo avviso e prende il **primo** snapshot come punto di partenza del turno. Firestore qui usa `persistentLocalCache` (`services/firebase.ts:23`): un ascolto nuovo su un documento già in cache riceve prima la copia della cache, poi quella del server se è diversa. Sulla scheda non succede, perché `useTurnEffects` tiene già aperto l'ascolto del documento della sessione e la cache è aggiornata. Ma l'avviso è montato da `SessionQueue` su **ogni** pagina, e su `/characters`, `/builder` e `/browse` nessuno ascolta il documento.
Scheda: B gioca in sessione, apre la scheda al round 2 (turno di X) e poi va su `/characters`. Il GM fa avanzare i turni; al round 3, nel turno del Comandante A, A preme «Avvisa gli alleati». B riceve l'avviso, l'ascolto nuovo legge dalla cache `2|X` come partenza, poi arriva dal server `3|A`: `next !== turn` e l'avviso si chiude subito, prima che B lo legga.
È il caso che la chiusura automatica doveva evitare al contrario (un avviso vecchio che resta), e su queste pagine toglie l'avviso a chi lo dovrebbe vedere.
Correzione proposta: prendere come partenza solo uno snapshot del server, per esempio con un piccolo `watchSessionTurn(code, next)` che usa `onSnapshot(ref, { includeMetadataChanges: true }, …)` e scarta `snapshot.metadata.fromCache`; in alternativa il segnale porta con sé `round|currentTurn` letti dal Comandante all'invio, e l'avviso si chiude quando il turno è diverso da quello. Test: un primo dato «vecchio» seguito da quello corrente non deve chiudere l'avviso.

### Cosmetiche

**C1. Nota italiana di Ombre: «stai seguendo l'esperto» in minuscolo.** Il nome dell'azione è «Seguire l'Esperto» (`actions.it.json:195`), e il testo tradotto della stessa tattica dice «contate come se Seguiste l'Esperto». Proposta: «stai Seguendo l'Esperto».

**C2. Commento di `SIGNAL_TACTIC_IDS` non aggiornato** (`tacticSignal.ts:9`): dice ancora «tacticSignal.test.ts le confronta con le descrizioni», ma il test ora confronta un elenco esplicito di nomi.

**C3. Il report del delegato si contraddice nelle parti vecchie.** La sezione «Correzioni» dice di valere su quanto scritto sopra, ma restano frasi opposte: «Visto di passaggio» (Passage of Lines «senza tasto»), il paragrafo «Ombre al Chiaro di Luna» («il livello… sta nella descrizione, senza numeri automatici»; «la description… solo in inglese») e la decisione 6 («L'avviso non scade»). Basta togliere o correggere quelle righe.

## Schede provate sul codice (reggono, salvo M1)

`TacticSignalNotices` (chiusura al cambio di turno):
- Due giocatori in sessione con GM, B sulla scheda: `useTurnEffects` tiene la cache viva, il primo dato è il turno corrente; al passaggio di turno o di round (`round|currentTurn`) l'avviso si chiude. Regge.
- Senza iniziativa (`currentTurn` vuoto, `round` 1 fisso): la chiave non cambia, l'avviso resta finché si preme «Ho capito». Regge, come dichiarato.
- Il GM azzera l'iniziativa (`clearSessionInitiative`): `currentTurn` → '' e l'avviso si chiude. Accettabile (finisce il combattimento).
- Sessione senza GM: `activeSession().gm` è falso per tutti, quindi `watchSession` prende il ramo leggero (un solo ascolto, senza gli effetti del GM su statistiche e salute). `SessionQueue` monta l'avviso solo con `!active.gm`: il ramo del GM non si raggiunge mai. Regge.
- Aggiornamenti del documento che non toccano il turno (tiri, mostri): chiave uguale, nessuna chiusura. Regge (test «non se il turno è lo stesso»).
- Avviso chiuso a mano con altri aperti: `open` resta vero, l'ascolto resta e la partenza resta valida. Ultimo chiuso: l'ascolto si chiude (`useEffect` con `[open]`). Regge.
- Secondo avviso che arriva mentre il primo è aperto, nello stesso turno: l'ascolto non riparte, e al cambio di turno si chiudono tutti e due. Regge.
- B esce dalla sessione con l'avviso aperto: `SessionQueue` smonta il componente (`playerSessionActive` falso), l'ascolto si chiude. Regge.

Ombre al Chiaro di Luna (`allyBuffCatalog.ts`):
- Alleato non addestrato in Furtività (livello 5): `{ not: 'skill:stealth:rank:1' }` vale, perché il fatto è `>=` (`activeRules.ts:1271`). Compaiono il +grado e il +5 di competenza, solo per Nascondersi e Muoversi Furtivamente. Per le regole è corretto: «add your level as a proficiency bonus … even if you're untrained» (description di Follow the Expert).
- Alleato addestrato, esperto o maestro: il predicato fallisce (`>= 1`), niente +livello (chi è addestrato ha già livello + 2). Regge.
- Alleato che ha già Seguire l'Esperto (effetto di libreria) su un'altra abilità: con il rollOption proprio (`shadows-in-the-moonlight:proficiency:rank`) le due scelte non si sovrascrivono più. Nessun altro lettore usa il vecchio atomo per Ombre (`git grep`). Keen Follower: Ombre ha i suoi `feat:keen-follower` e nessuno `slug`, quindi l'`AdjustModifier` di Keen Follower non la tocca due volte. Regge.
- Offerta rinnovata con un altro grado: passa da `offerChoicesFrom || choices` (test nuovo). Regge.
- IT/EN: chiave `effects.note.shadowsInTheMoonlight` presente in tutti e due i dizionari, «Nascondersi» e «Muoversi Furtivamente» come nel glossario (riga 150), «rumoroso» come nel testo tradotto della tattica. Regge (salvo C1).

`SIGNAL_TACTIC_IDS` (32 tattiche), confrontato con la description di ogni tattica nei dati:
- Aggiunte Defensive Retreat («each can immediately Step up to three times as a free action»), End It! («Step as a free action»), Insta-Ballista («Stride as a free action») e Passage of Lines («each can swap positions»): l'alleato agisce subito. Corrette.
- Fuori: Mountaineering e Naval Training (passive), Piranha Assault (bonus di 1 minuto, nessuna azione), For Talmandor! For Freedom! (contrasta lo stesso Comandante), Wait For It... (decisione documentata). Corrette.

`scripts/qa/sessione-finta.mjs`: `sendTacticSignal` esportato, coperto dal test che legge il file. Regge.

## Non verificato

- Nessun test eseguito da me (ramo non in questo worktree); niente browser, niente Firestore vero: M1 è dedotto dal comportamento documentato di `persistentLocalCache`, non riprodotto.
- Alleato non addestrato con **anche** Seguire l'Esperto di libreria su Furtività: due righe di competenza +livello sul tiro. Non ho trovato se le spunte facoltative applicano il cumulo per tipo (`proficiency`); se si sommano, spuntarle tutte e due darebbe il livello due volte. È un caso raro e in parte preesistente (l'effetto di libreria ha la sua riga +livello anche per chi è addestrato, vedi il commento in `errataSystem.ts:697`).

## Confronto con il report del delegato

- Dichiarato e fatto: Passage of Lines e guardia con elenco esplicito, +livello per i non addestrati, nota IT/EN, rollOption proprio, rinnovo del grado (solo test, motivato), sessione finta del QA, chiusura al cambio di turno o di round.
- Fatto ma non detto: l'ascolto della sessione parte su ogni pagina, non solo sulla scheda: da qui M1.
- Detto ma superato nel testo: vedi C3.

## Da ricontrollare nel browser

- B su `/characters` (dopo aver aperto la scheda in un turno precedente), A segnala: l'avviso resta visibile fino al cambio di turno successivo (dopo la correzione di M1).
- Ombre accettata da un alleato non addestrato: due spunte sul tiro di Furtività (+grado, +livello), con le etichette distinguibili; a 1440 e 375, IT ed EN.
