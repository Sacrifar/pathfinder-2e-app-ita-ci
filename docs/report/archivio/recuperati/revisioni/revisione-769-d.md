# Ricontrollo breve PR #769: punta 4d505da21 (diff contro 74f6da319)

Correzione della C2 di `revisione-769-c.md` (turno sconosciuto all'invio).

## Esito

**0 alte, 0 medie, 0 basse, 1 cosmetica.** La C2 è chiusa: con `running: false` (nessun turno in corso, sessione chiusa o ascolto caduto, quando `useTurnEffects` pubblica `1, '', false`) il segnale parte senza `turn`. M1 non si riapre: per un avviso senza turno conta come partenza solo l'ultimo dato dei primi 3 secondi d'ascolto.

## Cosmetica

- **C1: un cambio di turno vero nei primi 3 secondi diventa la partenza.** Se il GM passa il turno subito dopo la comparsa di un avviso senza turno, quel cambio non lo chiude e l'avviso dura un turno in più. Succede solo fuori iniziativa o con l'ascolto caduto di chi invia, ed è il rovescio della finestra che protegge da M1. Non c'è nulla da cambiare.

## Schede provate sul codice

### `sendTacticSignal`
- **Iniziativa in corso** (`running` vero): `turn: '3|gm'` come prima (test). **Regge.**
- **Iniziativa a riposo** (`currentTurn ''`): niente `turn`. Prima partiva `'1|'`. **Regge** (test).
- **Ascolto caduto di chi invia** (`publish(1, '', false)`): niente `turn`, quindi chi riceve al round 4 non chiude più l'avviso subito. Chiude la C2. **Regge** (test).
- **Sessione chiusa con `currentTurn` rimasto** (`running = !!currentTurn && !closed` è falso): niente `turn`. **Regge.**
- **Turno dell'archivio di un'altra sessione:** niente `turn`, come prima. **Regge.**

### `isSignalTurnOver` senza `sent` + `SETTLE_MS`
- **Cache vecchia (2|goblin), poi server (3|com) entro 3 s, poi 3|goblin a dati assestati:** si chiude solo all'ultimo dato (test). **Regge**, M1 resta chiusa.
- **Stesso turno ripetuto a dati assestati** (altri campi del documento cambiano): `current === previous`, quindi resta aperto (test). **Regge.**
- **Avviso fuori iniziativa, poi il GM avvia l'iniziativa:** `1|` diventa `1|A`, si chiude. È ragionevole: la tattica segnalata fuori combattimento non vale più.
- **Secondo avviso senza turno con l'ascolto già attivo** (`open` resta vero, l'effetto non riparte): `settled` è già vero e `previous` è il turno in cui arriva, quindi si chiude al cambio successivo. **Regge.**
- **Avviso con `sent`:** `settled` non viene letto, il percorso resta quello di 74f6da319. **Regge.**
- **Server che risponde dopo 3 s con un turno diverso dalla cache:** l'avviso si chiude subito. È il caso residuo dichiarato: capita con una rete lenta o una scheda in background al momento dell'apertura, e l'unico effetto è un avviso chiuso prima del tempo.

## Confronto con il report del delegato

- I tre punti nuovi (niente `turn` senza turno noto, partenza dopo 3 s con il residuo dichiarato, C1 della revisione c accettata) coincidono col codice.

## Non verificato

- Nessun test eseguito (ramo non in questo worktree), niente browser né Firestore vero.
