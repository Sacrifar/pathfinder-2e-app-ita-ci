# QA seguiti buff 2, parte A (V1-V4), 2026-11-13

- Porta: 5220 (dev server avviato da questa sessione). Branch `fix/buff-seguiti-2`. Viewport: desktop 1440x900 impostato esplicitamente; 375x812 dove indicato. Lingua IT. Un solo Chromium (profilo persistente nello scratchpad, cartella `qaA`).
- PG: fixture `A-guerriero-rune-incorporate-L5.json` (Guerriero L5, condizioni/buff azzerati a ogni scenario); condizioni da +Condiz., buff da +Bonus.
- Percorsi assegnati a questa sessione: V1, V2, V3, V4 (V5-V8 sono dell'altro agente).

## Percorsi

### V1 — Condizioni concesse
- Esito: OK
- Passi: 1) seed Guerriero L5, valori base. 2) +Condiz. "Privo di sensi". 3) reset, +Condiz. "Prono". 4) reset, "Privo di sensi" + "Prono" + "Impreparato" insieme.
- Valori (CA / Percezione / Tempra Riflessi Volontà / iniziativa / "Tira attacco" Pugno e Mazza):
  - Base: CA 20, Percezione +9, TS +9 +9 +9, iniziativa +9, Pugno +10, Mazza +11.
  - Privo di sensi: CA 14 (−6), Percezione +5 (−4), TS +9 +5 +9 (Riflessi −4, Tempra e Volontà invariate), iniziativa +5; attacco Pugno +8 (−2, dal Prono concesso). `conditions` salvate: solo "Privo di sensi" (le concesse non entrano nella lista).
  - Prono: CA 18 (−2), Percezione +9, TS invariate, attacco Pugno +10 → +8 (−2), Mazza +11 → +9 (−2).
  - Privo di sensi + Prono + Impreparato: CA 14 (−6, non di più), Percezione +5, TS +9 +5 +9, attacco +8.
- Screenshot: shots/a-v1-base.png, a-v1-privo.png, a-v1-prono.png, a-v1-tre.png
- File sospetto: —
- Gravità: —

### V2 — Assordato
- Esito: OK (con una nota sulla posizione della spunta)
- Passi: 1) Guerriero L5 + +Condiz. "Assordato". 2) clic sull'iniziativa (Percezione) senza e con la spunta armata. 3) aggiunto Spaventato 1, prova di Diplomazia (dado accanto alla riga abilità) senza e con spunta. 4) iniziativa con Furtività e spunta "Tutte le abilità" armata.
- Atteso / osservato:
  - Iniziativa (Percezione): base +9; con Assordato nel pannello "Effetti situazionali" → "Modificatori opzionali per un tiro" compaiono "-2 Stato – Iniziativa (Percezione) (Assordato)" e "-2 Stato – Tutte le abilità (Assordato; solo se: Effetto con tratto: Uditivo)", entrambe spente; senza spunta il tiro è "+9" (finestra dadi: "Iniziativa (Percezione)"); armata la prima, il tiro è "+7" e il titolo diventa "Iniziativa (Percezione) (-2 Assordato)"; dopo il tiro la spunta si disarma da sola. Nome "Assordato" in italiano sia nel pannello sia nel titolo del tiro.
  - Nota: la spunta NON compare dentro la finestra dadi dell'iniziativa (la finestra si apre già col tiro fatto, `.optional-tick` vuoto); sta nel pannello situazionale della scheda, che va armato PRIMA del tiro. Il brief diceva "nella finestra dadi compare la spunta": il comportamento funziona, la posizione è nel pannello. Da decidere solo se il brief va corretto (nessun difetto a mio avviso).
  - Assordato + Spaventato 1, Diplomazia (non addestrata, base +0): riga scheda −1 (Spaventato); tiro senza spunta "−1"; con la spunta armata "−2" (titolo "Prova di Diplomazia (-2 Assordato)"): −2 totale rispetto al base, non −3. Spunta consumata dopo il tiro.
  - Iniziativa con Furtività (select "Abilità per l'iniziativa" → Furtività; il tiro si abilita solo spuntando "Stavo evitando l'individuazione…", comportamento dell'app): con la spunta "Tutte le abilità" armata il tiro è "Iniziativa (Furtività)" senza modificatore e senza "(-2 Assordato)", la spunta resta armata (non consumata). Una normale prova di Furtività con la stessa spunta armata applica "−2 Assordato", come atteso.
  - Osservazione minima: con Furtività selezionata la riga "-2 Stato – Iniziativa (Percezione)" resta elencata nel pannello (non si applica al tiro). Cosmetica.
- Screenshot: shots/a-v2-ini-pannello.png, a-v2-armata-scheda.png, a-v2-ini-armata.png, a-v2-diplo-condizioni.png, a-v2-diplo-armata.png, a-v2-ini-furtivita3.png
- File sospetto: —
- Gravità: —

### V3 — Bonus personalizzato
- Esito: OK
- Passi: 1) Guerriero L5 (fixture rune incorporate), +Bonus → tab "Bonus personalizzato", lettura del select "Si applica a". 2) selezione "Tiri per colpire dei Colpi" → stato di "Salva come modello"; poi "CD degli incantesimi". 3) buff "QA Colpi +2" (Stato, Colpi) creato su un Mago (fixture B, senza pack) con le armi del Guerriero copiate: confronto attacchi armi e attacco/CD incantesimi prima e dopo. 4) stesso menu a 375x812.
- Atteso / osservato:
  - Opzioni di "Si applica a": CA, Tiro tempra/riflessi/volontà, Tutti i TS, Percezione, Tiri per colpire, **Tiri per colpire dei Colpi**, **CD degli incantesimi**, Tiri danno, Velocità, Tutte le abilità, Resistenza (tipo di danno). Presenti entrambe le voci richieste.
  - Colpi: "Salva come modello" disabilitato; il `title` (tooltip nativo, non visibile negli screenshot) dice: "La libreria non ha un effetto equivalente per questo bersaglio (tiri per colpire dei Colpi): il bonus si può solo aggiungere a questo personaggio". CD: attivo, `title` "Salva questo bonus nella libreria per riusarlo su qualsiasi personaggio".
  - Buff Colpi +2 (salvato come `selector: strike-attack`, `type: status`): "Tira attacco" armi +3 → +5 (le righe attacco delle cinque armi salgono tutte di 2: +3/-1/-5 → +5/+1/-3, ecc.); incantesimi invariati: CD 14 → 14, attacco incantesimo +4 → +4.
  - Mobile 375x812: stesso menu (il +Bonus sta nella tab Difesa, bottone "Aggiungi bonus personalizzato"), stesse opzioni, stessi stati di "Salva come modello" (Colpi disabilitato, CD attivo), nessun overflow orizzontale (scrollWidth 375 = innerWidth), pulsanti Annulla / Salva come modello / Aggiungi bonus in vista.
- Screenshot: shots/a-v3-colpi.png, a-v3-cd.png, a-v3-colpi-armi.png, a-v3-colpi-incantesimi.png, a-v3m-colpi.png, a-v3m-cd.png
- File sospetto: —
- Gravità: —

### V4 — Indebolito (Infiacchito)
- Esito: OK
- Passi: 1) Guerriero L5 (fixture rune incorporate), "+ Aggiungi arma" → "Spadone" (= Longsword, il nome IT; secondo risultato) e "Arco Corto" (semplice, non il Composito), "Regala". 2) lettura delle righe Attacco/Danni delle due card. 3) +Condiz. "Infiacchito" valore 2. 4) riletta la riga; "Tira attacco" → finestra dadi → "Danno" per ciascuna arma.
- Atteso / osservato:
  - Spadone: riga Danni `1d8+1 tagliente` → `1d8-1 tagliente` (−2); attacco +10/+5/+0 → +8/+3/-2 (−2 sul tiro per colpire, atteso dall'Infiacchito su FOR).
  - Arco Corto: riga Danni `1d6 perforante` invariata; attacco +8/+3/-2 invariato (basato su Des).
  - Tiro: "Tiro del danno: Spadone (tagliente)" → TOTALE 1 con modificatore −1 mostrato (dado 2, 1d8−1): coincide con la riga. "Tiro del danno: Arco Corto (perforante)" → TOTALE 4, nessun modificatore.
  - Condizione salvata: `conditions = [{id: MIRkyAjyBeXivMa7, value: 2}]`.
- Screenshot: shots/a-v4-prima.png, a-v4-dopo.png, a-v4-spadone-prima.png, a-v4-spadone-dopo.png, a-v4-dmg-spadone.png, a-v4-dmg-arco.png (a-v4-armi-aggiunte.png e a-dbg-* sono residui di tentativi di preparazione)
- File sospetto: —
- Gravità: —

## Fuori lista (parte A)
- V2: con Furtività selezionata per l'iniziativa la riga "-2 Stato – Iniziativa (Percezione)" resta elencata nel pannello situazionale (cosmetica, non si applica al tiro).
- V3: il tooltip di "Salva come modello" è un `title` nativo, quindi non compare negli screenshot; testo verificato via attributo.

## Console
- `pageerror`: vedi `console.log` della sessione (scratchpad qaA); nessun errore bloccante rilevato durante V3/V4 (vedi riepilogo al coordinatore).

## Chiusura
- Porta 5220: dev server (avviato dal giro precedente, riusato) fermato a fine lavoro; Chromium chiuso da `done()`.
