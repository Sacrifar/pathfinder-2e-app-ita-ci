# G5: avviso in sessione per le tattiche che danno una reazione

Ramo `claude/feat-tattiche-reazione`, sopra `claude/feat-tattiche-uso` (PR #767): **da unire dopo #767** (che va dopo #766).

## Esito

Sulle carte delle tattiche preparate che danno una reazione a un alleato c'è «Avvisa gli alleati». Gli altri giocatori della sessione vedono in alto un avviso con il nome del Comandante, la tattica e il suo testo, finché non premono «Ho capito». `firestore.rules` non è toccato.

## File e comportamento

- `src/utils/tacticSignal.ts` (nuovo): le 32 tattiche (27 con reazione più 5 dove l'alleato agisce subito, per id Foundry), lettura del campo come dato non fidato, avvisi nuovi.
- `src/services/gmSession.ts`: `sendTacticSignal` scrive `tacticSignal` sul proprio documento membro (un numero d'invio nuovo ogni volta).
- `src/services/allyOffersStore.ts`: stesso ascolto dei membri delle offerte; tiene gli avvisi aperti.
- `src/components/desktop/TacticUseBlock.tsx`: il tasto, solo per il personaggio con cui si è in sessione; disattivato se la tattica a uso limitato è già usata o se lo stendardo spento la ferma (Dedizione).
- `src/components/desktop/TacticSignalNotices.tsx` + `styles/tactic-signal.css`, montato da `SessionQueue` (giocatore in sessione, in ogni pagina).
- `src/i18n/en.ts`, `it.ts`: 5 stringhe. `docs/buff-alleati/architettura.md`: §4.9. `docs/CSS-MAPPA.md`: il foglio nuovo.

## Comandi eseguiti

- `npx tsc -b`: pulito.
- `npx vitest run` su tattiche, Comandante, TacticsPanel, SessionQueue, `src/services`, `src/hooks`, pannello situazionale, i18n, `src/styles` (`maxForks=2`): 183 file, 2120 test, tutti verdi.
- `npm run lint`: 0 errori, 60 avvisi preesistenti.
- Visto rosso (modifiche poi rimesse): senza il punto di partenza per membro in `collectTacticSignals`, 2 test falliscono; senza il controllo della tabella in `readTacticSignal` e senza `role === 'self'` sul tasto, falliscono «accetta solo un id della tabella» e «fuori sessione non c'è il tasto».

## Checklist

1. Regole lette dalla description: sì, per le 32 tattiche e quelle rimaste fuori.
2. ID Foundry e slug: la tabella è per `_id`, lo stesso di `tactics.known/prepared`.
3. Builder a ritroso: il tasto segue le preparate visibili; il personaggio non ha dati nuovi.
4. Ricalcolo: nessuna statistica toccata.
5. Stringhe IT ed EN: sì.
6. Valori da `classAbilityProgressions`: non ce ne sono.
7. Effetti situazionali: nessun effetto applicato; è un avviso.
8. Niente righe inerti: il tasto c'è solo in sessione con quel personaggio.
9. Import `@/`: nessuno di valore.
10. Dati dalla rete non fidati: id in tabella, `n` corto, nome tagliato a 80.
11. `firestore.rules`: non toccato.
12. Stato di modulo nei test: avvisi azzerati, store azzerato con `resetAllyOffersStore`.
13. CSS: foglio proprio, registrato in CSS-MAPPA.
14. 44 px: `min-height` su tasto e «Cosa puoi fare»; il tasto sulla carta usa `.tactic-use-button`.
15. Accessibilità: regione `role="status"` sempre presente.
16. Test visti rossi: sopra.

Misure CSS: non misurato, nessun browser.

## Visto di passaggio

Il tasto c'è anche per Defensive Retreat, End It!, Insta-Ballista e Shadows in the Moonlight, dove l'alleato agisce subito con un'azione gratuita (deciso dal coordinatore), e per Passage of Lines: 32 tattiche in tutto. Restano senza tasto Mountaineering Training, Naval Training e Piranha Assault, più Wait For It: non chiedono un'azione immediata. Insta-Ballista è a uso giornaliero: segnalarla la spende, i suoi tiri restano disponibili.

## Correzioni dopo le revisioni della #769 (Claude e Gemini)

Valgono al posto di quanto scritto sopra dove differisce (conteggi, testo di Ombre, chiusura dell'avviso).

1. Passage of Lines ha il tasto: 32 tattiche. La guardia ora confronta con l'elenco esplicito dei nomi.
2. Ombre: chi non è addestrato in Furtività ha la spunta col proprio livello; la carta e «Dagli alleati» mostrano il promemoria (livello, tratto rumoroso) in italiano e in inglese.
3. Ombre ha un rollOption proprio: con Seguire l'Esperto attivo i due gradi non si sovrascrivono.
4. Rinnovo del grado: **il punto non era vero sulla punta attuale**. La correzione di Più Grandi Sono (`entry.offerChoicesFrom || entry.choices`) vale già per Ombre; il nuovo test passava senza altre modifiche. Le voci di libreria del catalogo (5) non hanno scelte.
5. `sendTacticSignal` aggiunto alla sessione finta del QA.
6. L'avviso si chiude da solo quando cambiano turno o round dell'iniziativa (il documento della sessione si ascolta solo finché un avviso è aperto). Senza iniziativa resta finché lo si chiude.

Visti rossi prima delle correzioni: tabella (31 contro 32), involucro QA, +livello, chiusura al cambio di turno. Dopo: `tsc -b` pulito, 228 file e 2802 test verdi, lint 0 errori e 60 avvisi preesistenti.

Da ricontrollare nel browser: avviso aperto, il GM passa il turno e l'avviso sparisce; con Ombre accettata da chi non è addestrato compaiono due spunte sul tiro di Furtività (+bonus e +livello).

## Secondo ricontrollo della #769

- M1: il segnale porta `round|currentTurn` letti all'invio; l'avviso si chiude quando la sessione lascia quel turno (o è già a un round successivo). «Chiudi se diverso» non bastava: la copia in cache del documento, più vecchia, è diversa anche lei. Senza turno noto resta finché lo si chiude. Il test del caso cache è stato visto rosso; non è riprodotto con Firestore vero.
- Bonus di competenza (anche i punti di Gemini): la spunta +livello di Ombre porta solo la parte che supera quello già sulla scheda (Seguire l'Esperto, Improvvisazione da Non Addestrato, Abilità Eclettica, effetti), sparisce se non supera nulla e con la competenza senza livello; due spunte di competenza non si sommano. Modulo `utils/proficiencyTicks.ts`.
- Le due spunte di Ombre hanno nomi distinti («… (competenza)»); «tratto Rumorosa»; la guardia segnala le tattiche nuove che parlano di reazione, azione gratuita o scambio.
- Ritirata una segnalazione precedente: «Seguire l'Esperto» di libreria **non** aggiunge il livello agli addestrati (`calculateSkills` tiene il più alto).

## Turno non noto all'invio (dopo il ricontrollo del revisore)

- Senza un turno in corso (o con l'ascolto caduto di chi invia) il segnale parte senza `turn`: prima partiva `1|` e chi riceveva a un round ≥ 2 chiudeva subito l'avviso.
- Un avviso senza turno si chiude al turno successivo a quello in cui lo si vede; i dati dei primi 3 secondi d'ascolto sono la partenza (cache e poi server). Se il server risponde dopo 3 secondi con un turno diverso dalla cache, si chiude subito: caso non coperto.
- C1, accettato: un avviso arrivato quando il suo turno è già passato, nello stesso round, resta fino al round successivo (o alla chiusura a mano).

## Ombre al Chiaro di Luna

Ha il tasto dell'avviso e un'offerta agli alleati (`ability:commander:shadows-in-the-moonlight`, anche per il Comandante): Seguire l'Esperto per le sole prove di Nascondersi e Muoversi Furtivamente, come spunta facoltativa sul tiro (+2/+3/+4; +1 con Keen Follower a esperto e maestro), fino alla fine del turno successivo. Il testo non dice chi è l'esperto: il grado lo sceglie chi offre (parte da Esperto). Chi non è addestrato in Furtività ha una seconda spunta col proprio livello; il tratto rumoroso ignorato sta nel promemoria della carta (italiano e inglese). Non è l'effetto di libreria «Seguire l'Esperto» perché quello conta su ogni prova di Furtività, iniziativa compresa. Al 17° le preparate sono cinque: la prova usa la tattica da sola.

Da ricontrollare nel browser: A prepara la tattica, la offre scegliendo «Maestro»; B accetta; sul tiro di Furtività compare la spunta +3 per Nascondersi o Muoversi Furtivamente.

Dopo le correzioni della #767 (unita in questo ramo) e questa aggiunta: `tsc -b` pulito; 228 file, 2797 test verdi; lint 0 errori, 60 avvisi preesistenti. Visti rossi prima della voce di catalogo: «si offrono solo le preparate», «il nome italiano di ogni voce» e la prova di Ombre.

Visto di passaggio: la `description` delle voci del catalogo agli alleati è solo in inglese (tutte le 82, preesistente); per Ombre le cose da ricordare sono anche nel promemoria della carta, che è nelle due lingue.

## Non verificato

- Niente browser, niente Firestore vero né emulatore: la scrittura di `tacticSignal` è ammessa dalle regole per come sono scritte (`members` non ha `hasOnly`), non provata.
- Suite completa, guardie, audit, build: CI.
- Aspetto dell'avviso (375 e 1440) non misurato.

## Da ricontrollare nel browser

Servono due giocatori nella stessa sessione (A = Comandante, B = alleato).

1. A, linguetta Tattiche, «Colpite Forte!» (Strike Hard!) preparata: c'è «Avvisa gli alleati»; premerlo mostra «Alleati avvisati: …». B (su qualunque pagina) vede in alto «<nome A> segnala <tattica>…»; «Cosa puoi fare» apre il testo; «Ho capito» lo chiude e non ritorna.
2. A preme due volte: B vede un avviso solo, rimesso dopo ogni invio.
3. B ricarica la pagina dopo aver chiuso: l'avviso non ricompare.
4. A, tattica a uso limitato (Carica Ruggente): premendo, risulta «Usata» e il tasto si disattiva fino a «Di nuovo disponibile» o al riposo.
5. A fuori sessione, e il GM: niente tasto.
6. 375 e 1440, IT ed EN: l'avviso non esce dallo schermo, i tasti sono alti almeno 44 px; chiuso, non copre la barra in alto.

## Decisioni

1. Campo nel documento membro, non un nuovo tipo di tiro: `rolls` ammette solo `roll` e `initiative`, e un documento nuovo avrebbe chiesto le regole.
2. L'avviso va a tutti gli altri giocatori, con «se sei tra i compagni segnalati»: niente scelta dei destinatari.
3. Segnalare una tattica a uso limitato la spende. «Usa» resta per chi la dichiara solo a voce e non invia nulla.
4. Il testo dell'avviso è la descrizione della tattica dai dati locali, non 27 frasi nuove; dalla rete si prende solo l'id.
5. Wait For It resta fuori: il suo bonus passa già dall'offerta agli alleati e la reazione in più dipende da un'azione Preparata.
6. L'avviso si chiude quando l'iniziativa lascia il turno di invio, o a mano; un nuovo segnale dello stesso Comandante lo sostituisce. Chi entra o ricarica non vede i segnali precedenti.
7. Il GM non riceve l'avviso.
