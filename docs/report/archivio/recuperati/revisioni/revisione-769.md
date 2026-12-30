# Revisione PR #769: avviso in sessione per le tattiche (G5) e Ombre al Chiaro di Luna

- **Punta:** 856de9fcc, ramo `claude/feat-tattiche-reazione`.
- **Diff:** contro 07f961fe5, 4 commit.
- **Report del delegato:** `docs/report/feat-tattiche-reazione.md`.

## Esito
**Approvabile dopo 1 bassa (B1).** 0 bloccanti, 0 alte, 0 medie. In più c'è una preesistente (PE1 della #767: descrizioni delle offerte solo in inglese), che qui tocca la voce nuova di Ombre.

## 1. Quali tattiche hanno il tasto
Ho confrontato con uno script le 37 tattiche (description) con `SIGNAL_TACTIC_IDS`. La tabella ha **28** voci, non 31 come dice il brief: tutte le 27 con «reaction», tranne Aspetta... (fuori per scelta, decisione 5 del report, motivata), più Ombre al Chiaro di Luna. Gli ID corrispondono ai nomi. Le tattiche escluse senza reazione o azione dei compagni (Alpinistico, Navale, Piranha, Per Talmandor) sono giuste fuori: valgono sulla scheda o con il tiro del Comandante.

## 2. Il segnale: scadenza, pulizia, doppi avvisi
- **Scrittura:** `sendTacticSignal` scrive `{ tactic, n }` più `updatedAt` sul proprio documento membro, allo stesso modo di `heartbeatSession` (il GM non scrive). Ho letto `firestore.rules` senza toccarlo: l'`update` del membro controlla uid, `updatedAt == request.time` e i campi noti, e non ha `hasOnly`. Il campo nuovo è quindi ammesso, come dice il report. Non l'ho provato su Firestore.
- **Lettura:** `readTacticSignal` accetta solo un id della tabella e un `n` di 40 caratteri al massimo. Nome e testo arrivano dai dati locali, il nome del personaggio è tagliato a 80 e l'HTML mostrato è la description locale, non qualcosa che arriva dalla rete. Va bene.
- **Doppi avvisi:**
  - `seen` (uid → ultimo `n`) fa da punto di partenza la prima volta che vede un membro: ricaricare la pagina o entrare a sessione iniziata non ripete i segnali vecchi;
  - lo stesso `n` non avvisa due volte;
  - un segnale nuovo dello stesso Comandante sostituisce il suo avviso aperto;
  - un membro non aggiornato (`isMemberFresh`) non avvisa.
  - C'è un solo ascolto (`sessionListening`), e i test coprono partenza, ripetizione e sostituzione.
- **Pulizia:**
  - `stopWatching` svuota avvisi e `seen`;
  - il campo resta sul documento, ma non fa danni grazie al punto di partenza;
  - se un'altra scrittura del documento lo cancellasse, `seen` tiene l'ultimo `n` (`signal?.n ?? previous`), e non nasce un avviso finto.
- **Scadenza:** l'avviso non scade e resta finché lo si chiude (decisione 6). Lo accetto. Consiglio facoltativo: toglierlo da solo quando cambia il turno nell'iniziativa, perché un avviso rimasto aperto per tre round («puoi agire») confonde. Non è un rilievo.

## 3. GM, sessione senza GM, uso limitato
- **GM:** non ha il tasto (`role === 'self'` e `!s.gm`) e non riceve avvisi (`SessionQueue` monta l'avviso solo per il giocatore). Decisione 7.
- **Sessione senza GM:** chi la crea entra con `gm: false`. La scrittura e la lettura dei membri sono le stesse del gioco con GM, quindi l'avviso funziona. Non l'ho provato.
- **Uso limitato:** segnalare una tattica limitata la spende. Il tasto si disattiva se la tattica è già usata, oppure se lo stendardo spento la ferma (solo con la Dedizione), come i tiri.

## 4. Ombre al Chiaro di Luna
- **Regole:** «you and each ally count as Following the Expert for any checks to Hide or Sneak». L'offerta dà la spunta facoltativa sul tiro, solo con `action:hide` o `action:sneak`:
  - +2/+3/+4 secondo il grado che sceglie chi offre;
  - +1 con Keen Follower a esperto e a maestro (Keen Follower dà +3/+4).
- `includesSelf` è giusto («you and each ally»). Ferma allo stendardo spento perché il testo nomina l'aura.
- Il livello per chi non è addestrato e il tratto rumoroso stanno nel testo e non sono calcolati. È accettabile, ma il testo è solo in inglese (PE1 della #767).

## 5. Lingua e 44 px
- **Lingua:** le 5 chiavi sono in en e in it. «Avvisa gli alleati», «Alleati avvisati: …», «… segnala …. Se sei tra i compagni segnalati, puoi agire.», «Cosa puoi fare», «Ho capito»: tutto a posto.
- **44 px:** `min-height: 44px` sul tasto, su «Ho capito» e su `summary`, e il tasto sulla carta usa `.tactic-use-button` (44). L'avviso è fisso in alto, largo al massimo 520 px, con margini di 8 px, alto al massimo 70vh e scorrevole. Da vuoto ha `pointer-events: none`, quindi non copre la barra in alto. Non l'ho misurato.

## B1 (bassa): quattro tattiche in cui i compagni agiscono subito non hanno il tasto
- **Le tattiche:** Ritirata Difensiva («each can immediately Step up to three times as a free action»), Finiscila! (Passo gratuito), Balista Istantanea (Falcata gratuita, con i compagni scelti alla preparazione) e Passaggio tra le Linee («each can swap positions with another willing ally»).
- **Il problema:** i compagni devono muoversi nel turno del Comandante, esattamente come con una reazione, ma non ricevono l'avviso. Il report lo segnala e consiglia le prime tre. Passaggio tra le Linee ha lo stesso bisogno, perché lo scambio lo fanno i compagni.
- **Fix:** aggiungere i quattro id a `SIGNAL_TACTIC_IDS` e aggiornare il test che li confronta con le description. Il brief parla di 31 tattiche: con questi quattro sarebbero 32, con i tre consigliati 31.

## Da ricontrollare nel browser
- Le sei ricette del report e quella di Ombre.
- Con B1 corretta: Ritirata Difensiva preparata, «Avvisa gli alleati», e l'altro giocatore vede l'avviso.

## Non verificato
- Niente browser, niente Firestore vero, niente suite e niente test delle guardie.
- Ho letto il diff, `firestore.rules` (solo lettura), le description delle 37 tattiche (con uno script) e quella di Ombre.
