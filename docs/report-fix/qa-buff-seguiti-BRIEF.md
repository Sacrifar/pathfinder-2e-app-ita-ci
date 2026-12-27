# Brief: QA nel browser, seguiti buff (lotti E, P e loader delle condizioni, 2026-11-13)

QA, solo report: nessun fix, nessuna modifica a `src/`. Kit e metodo: `docs/QA-PLAYBOOK.md` (leggilo prima), più `docs/LEZIONI-AGENTI.md`. Per fixture e modo di seminare i PG riusa `docs/report-fix/qa-seguiti3.md` e `scripts/qa/fixtures/` (es. `H-necromante-L5.json`, `E-cineta-*.json`, `utente-taren-voss-kineticist-L5.json`); non rifare la ricerca. Cosa è cambiato: `docs/report-fix/buff-E.md`, `buff-P.md` e il commit `5710711d` (condizioni con selettore a elenco).

- **Coordinatore** (unico destinatario del report): chi ti ha avviato. A budget finito: salva il report parziale e chiudi.
- **Stato**: worktree condiviso, branch `fix/buff-seguiti` (l'oggetto del test). Nessuno scrive in `src/`. Niente git che scrive.
- **Ambiente**: dev server sulla porta **5218** (se occupata, la prima libera sopra; chiudilo alla fine e verifica che la porta sia libera), un solo Chromium, lingua **italiano**. Desktop **1440×900 impostato esplicitamente**; 375×812 solo dove indicato.
- **Personaggi**: seminati in `localStorage` da JSON/fixture modificate via script. Condizioni e buff si aggiungono dall'interfaccia (sono l'oggetto del test).
- **Lista chiusa**: niente esplorazione libera; anomalie di passaggio in "Fuori lista", una riga.
- **Budget**: non indagare le cause; per ogni percorso al massimo due tentativi di preparazione, poi "NON PROVATO" con il motivo e avanti.
- **Report**: `docs/report-fix/qa-buff-seguiti.md`, scritto percorso per percorso appena concluso (esito OK/KO/NON PROVATO, passi, atteso/osservato con i numeri prima/dopo, screenshot, file sospetto, gravità), più errori di console.

Per ogni percorso annota i valori PRIMA di aggiungere la condizione/il buff e DOPO.

## Percorsi
- **Q1 Affascinato.** Un PG qualsiasi: aggiungi Affascinato → Percezione e abilità −2; CA, attacco dei Colpi e tiri salvezza INVARIATI.
- **Q2 Privo di sensi.** Aggiungi Privo di sensi → CA, Percezione e Riflessi scendono (−4 dalla condizione; annota anche eventuali condizioni collegate che l'app aggiunge, es. Prono/Impreparato/Accecato, e il totale); Tempra e Volontà non prendono il −4.
- **Q3 Assordato.** Aggiungi Assordato → nessuna penalità sempre attiva a Percezione, iniziativa o abilità (la penalità è situazionale; se nel pannello situazionale non c'è una spunta per Assordato è atteso: è un seguito noto, annotalo solo).
- **Q4 Non cumulo con Spaventato.** Affascinato + Spaventato 2 → Percezione −2 (non −4), attacco dei Colpi −2. Poi, su una statistica (CA o Percezione): Spaventato 2 + buff personalizzato "−1 di stato" → −2 (non −3); Eroismo (+1 di stato) + Spaventato 1 → invariata.
- **Q5 Attacco delle armi e degli incantesimi.** Scheda → Combattimento → un'arma: Spaventato 2 + buff "−1 di stato all'attacco" → "Tira attacco" mostra −2 rispetto al base (non −3); buff "−1 di circostanza" + Spaventato 1 → −2. Stesso test (Spaventato 2 + "−1 di stato") su attacco e CD nell'intestazione degli incantesimi di un incantatore → −2.
- **Q6 Negromante.** Fixture `H-necromante-L5.json`, Spaventato 1 → nel modale del Negromante CD e attacco scendono di 1; la riga "Attacco incantesimo" mostra il segno corretto ("+N" o "-1"), mai "+-1". Ripeti a 375×812.
- **Q7 Spirit's Wrath.** Barbaro 12° istinto spirituale con Spirit's Wrath: modale Barbaro → card Spirit's Wrath; aggiungi un buff +1 di stato all'attacco e +1 di stato al danno → attacco e danno mostrati +1; poi Spaventato 1 → attacco torna al base (stato: vale il migliore tra bonus e la peggiore penalità, si sommano tipo per tipo: +1 −1 = 0); il tiro usa il valore mostrato.
- **Q8 Bardo con Dedica del Cineticista e Esplosione.** Bardo 5° con Dedica del Cineticista (fuoco): tab Impulsi → le card dell'Esplosione Elementale del fuoco compaiono. Poi su un Cineticista (`utente-taren-voss-kineticist-L5.json` o `E-cineta-*.json`): Spaventato 2 + buff "−1 di stato all'attacco" → l'attacco dell'Esplosione scende di 2 (non 3). Un buff con selettore Colpi (es. buff personalizzato sui Colpi) cambia la card dell'arma ma NON la card Esplosione né la riga attacco degli incantesimi. Ripeti la vista Impulsi a 375×812.
