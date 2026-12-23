# QA seguiti buff 3, sessione A: condizioni (A1-A8), 2026-11-13

- Porta: 5230 (dev server avviato da questa sessione, branch `fix/seguiti-buff-3`). Viewport: desktop 1440x900 impostato esplicitamente; 375x812 dove indicato. Lingua IT. Un solo Chromium (profili persistenti `pA` desktop e `pm` mobile nello scratchpad).
- PG: fixture `A-guerriero-rune-incorporate-L5.json` (Guerriero L5, PF 58, CA 20; condizioni/buff azzerati a ogni scenario, PF impostati nel seed dove serve). Condizioni da "+Condiz." (desktop) / "Aggiungi condizione" (tab DIFESA mobile).

## Percorsi

### A1 — Privo di sensi e concesse
- Esito: OK (spunta situazionale NON PROVATA)
- Passi: 1) seed Guerriero L5, 2) +Condiz. → Privo di sensi (1440 e 375), 3) X di Privo di sensi, 4) pannello situazionale: cercata la spunta "Privo di sensi" (due tentativi: Guerriero base, poi Campione L12 seminato con Aura di Fede / Salute Divina).
- Atteso / osservato:
  - Dopo l'aggiunta (1440 e 375): "Accecato (da Privo di Sensi)", "Impreparato (da Privo di Sensi)", "Prono (da Privo di Sensi)" senza X, più "Privo di Sensi" con X. CA 20 → 14, Percezione +9 → +5, Riflessi +9 → +5. OK.
  - X di Privo di sensi (1440 e 375): resta "Prono" con X, CA 18 (−2); Accecato e Impreparato di Privo di sensi spariscono. Resta però una card derivata "Impreparato (da Prono)" (concessa da Prono: regola corretta, il CA −2 non si somma due volte). Percezione +9, TS tornati +9. OK.
  - Overflow orizzontale a 375: scrollWidth 375 = innerWidth.
  - Spunta situazionale "Privo di sensi": nel pannello "Effetti situazionali" del Guerriero non compare nessuna riga "Privo di sensi" (c'è solo "Strappare i Denti"); col Campione L12 compaiono i gruppi "Dipendono dal bersaglio…" e "Modificatori opzionali…" ma nessuna spunta "Privo di sensi". Non ho trovato un PG che la mostri entro i due tentativi: NON PROVATA la parte "spunta accesa/spenta → resta Prono" (copre `situationalToggles.ts` righe 174-190; da coprire con test o con un PG che abbia una regola con predicato `self:condition:unconscious`).
- Screenshot: shots/a-a1-privo.png, a-a1-dopo-x.png, a-a1m-privo.png, a-a1m-dopo-x.png, a-a1-campione.png
- File sospetto: n.d.
- Gravità: nessuna (cosmetica: nell'etichetta concessa il nome è "Privo di Sensi" con S maiuscola, mentre la condizione si chiama "Privo di sensi")

### A2 — Perdere Morente
- Esito: OK (1440 e 375)
- Passi: 1) PF seminati a 0, +Condiz. Morente 2, X di Morente. 2) PF 0, Ferito 1 + Morente 1 (diventa Morente 2) , X di Morente. 3) PF 58 (pieni), Morente 2, X di Morente.
- Atteso / osservato (identico a 1440 e 375):
  - 0 PF: Morente sparito; compaiono "Privo di Sensi" (con X) con le concesse "Accecato/Impreparato/Prono (da Privo di Sensi)" e "Ferito 1" (X). Desktop: CA 14, Percezione +5.
  - 0 PF con Ferito 1: "Ferito 2" (una sola voce), Privo di sensi + concesse presenti, Morente sparito.
  - PF > 0: restano "Prono" (X), "Impreparato (da Prono)" e "Ferito 1"; nessun Privo di sensi. Desktop: CA 18, Percezione +9.
- Screenshot: shots/a-a2-0pf.png, a-a2-0pf-ferito1.png, a-a2-pfpieni.png, a-a2m-0pf.png, a-a2m-0pf-ferito1.png, a-a2m-pfpieni.png
- File sospetto: —
- Gravità: —

### A3 — Entrare in Morente e massimi
- Esito: OK (desktop; mobile non richiesto)
- Passi: 1) 0 PF, aggiunto Ferito 2 dal browser condizioni (valore 2), "+" fino al blocco, "−", X. 2) Morente 1, "+" fino al blocco, "−". 3) pulito, Ferito 1 poi Morente 1 dal browser.
- Atteso / osservato: Ferito aggiunto con valore 2 → "Ferito 2"; "+" porta a 3 e si disabilita (ulteriori clic ignorati), "−" torna a 2, X lo rimuove. Morente 1 → "+" 2, 3, 4 e a 4 il "+" è disabilitato; "−" torna a 3. Con Ferito 1 presente, aggiungere Morente 1 dal browser dà "Morente 2". Tutto come atteso.
- Screenshot: shots/a-a3-ferito-max.png, a-a3-morente-max.png
- File sospetto: —
- Gravità: —

### A4 — Guarigione
- Esito: OK (1440 e 375)
- Passi: gestione PF (barra PF → "PF personalizzati" → Applica). 1) 0 PF con Morente 2 → cura 5. 2) 0 PF con Privo di sensi a mano → cura 5. 3) PF 10 con Privo di sensi a mano (sonno) → cura 3.
- Atteso / osservato (identico a 1440 e 375):
  - Morente 2 a 0 PF, cura 5 (PF 5): spariscono Morente e Privo di sensi (e le sue concesse Accecato/Impreparato di lui); restano "Prono" (X), "Impreparato (da Prono)" e "Ferito 1".
  - Privo di sensi a mano a 0 PF, cura 5: Privo di sensi sparisce, resta "Prono"; niente Ferito.
  - PF 10 + Privo di sensi a mano, cura 3 (PF 13): Privo di sensi resta con le sue concesse.
- Screenshot: shots/a-a4-morente.png, a-a4-privo-0pf.png, a-a4-sonno-10pf.png, a-a4m-morente.png, a-a4m-privo-0pf.png, a-a4m-sonno-10pf.png
- File sospetto: —
- Gravità: —

### A5 — Riposo e Curare ferite
- Esito: OK (1440 e 375)
- Passi: 1) 0 PF, Morente 2 → Riposo → Riposo lungo → "Esegui Riposo Lungo (8 ore)". 2) 0 PF con Privo di sensi + Ferito 1 a mano, Medicina addestrata (seed `backgroundId` = Field Medic) → Riposo → Curare ferite, CD 15, Successo, totale dadi 10 → "Applica curare ferite".
- Atteso / osservato (identico a 1440 e 375):
  - Riposo lungo da Morente 2 a 0 PF: Morente e Privo di sensi spariscono, "Ferito 1" compare; PF 0 → 5 (livello 5, Cos +0: minimo 1 × livello). Resta "Prono" (X, esplicito, come nel lotto T) con "Impreparato (da Prono)".
  - Curare ferite riuscito (2d8 = 10 → PF 10): Privo di sensi e Ferito spariscono; resta "Prono" con "Impreparato (da Prono)".
  - Nota preparazione: con Medicina non addestrata il bottone "Applica curare ferite" è disabilitato ("Richiede Medicina addestrata"): comportamento corretto.
- Screenshot: shots/a-a5-lungo.png, a-a5-curare.png, a-a5m-lungo.png, a-a5m-curare.png
- File sospetto: —
- Gravità: —

### A6 — Assordato e iniziativa
- Esito: OK (1440 e 375)
- Passi: Assordato da +Condiz. / "Aggiungi condizione"; select "Abilità per l'iniziativa" Percezione → Furtività; lettura del pannello "Effetti situazionali" (mobile: tab DIFESA; il select sta nella tab INIZIATIVA).
- Atteso / osservato: con Percezione il pannello elenca "-2 Stato – Iniziativa (Percezione) (Assordato)" e "-2 Stato – Tutte le abilità (Assordato; solo se: Effetto con tratto: Uditivo)"; con Furtività resta solo la riga "Tutte le abilità (uditivo)", nessuna "Iniziativa (Percezione)". Uguale su desktop e mobile.
- Screenshot: shots/a-a6-percezione.png, a-a6-furtivita.png, a-a6m-percezione.png, a-a6m-furtivita.png
- File sospetto: —
- Gravità: — (la cosmetica notata nel giro 2 è chiusa)

### A7 — Abilità dopo la pulizia CSS
- Esito: OK (con riserva sull'anteprima di stampa: nessun confronto "prima" possibile)
- Passi: 1) seed Guerriero L5 con Medicina addestrata e Atletica esperta (gradi diversi), colonna abilità desktop 1440 e tab ABILITÀ a 375: allineamenti, colori dei gradi, overflow. 2) anteprima di stampa emulata (`emulateMedia print`, schermata intera). 3) lettura del diff del commit `cb2087e1` sugli stili (`git show`, sola lettura).
- Atteso / osservato:
  - Desktop: righe `.skill-item` allineate (nome a sinistra, grado, modificatore a destra, dado a destra), gradi: "N" grigio, "A" bianco, "E" verde; nessun overflow (1440/1440). Mobile: righe-card con dado, nome + modificatore, badge A/E/M/L (Atletica A+E verdi, Medicina A bianca), colonne Car/Comp/Ogg allineate, nessun overflow (375/375).
  - Il diff dei CSS toglie solo i selettori `.skills-panel` (nome, modificatore, blocco 320px, media query 1024, voce nella lista di stampa di `index.css`), tutti senza uso nei `.tsx`; restano intatte `.combat-column .skill-name` e `.combat-column .skill-modifier-container`. Nessuna regola viva persa.
  - Stampa (emulazione): le righe abilità e le card appaiono con fondo scuro e testo scuro poco leggibile (schermata `a-a7-stampa.png`). NON ho un "prima" per confrontare e la voce tolta in `index.css` (`.skills-panel`) non era usata, quindi lo ritengo preesistente, ma lo segnalo: da guardare nella stampa reale (Ctrl+P non è eseguibile in headless; l'emulazione `print` non riproduce l'impaginazione).
- Screenshot: shots/a-a7-abilita.png, a-a7m-abilita.png, a-a7-stampa.png
- File sospetto: `src/styles/index.css` blocco `@media print` (solo se la stampa risultasse peggiorata rispetto a prima)
- Gravità: bassa (solo se confermata come regressione)

### A8 — Ladro e Indebolito
- Esito: OK (desktop 1440)
- Passi: 1) seed Ladro L5 (`classId` Rogue, `classSpecializationId = racket_thief`, For 10 (+0), Des 16 (+3), senza talenti dal fixture, equipaggiamento vuoto). 2) "+ Aggiungi arma" → "Fioretto" (= Rapier in IT) → Regala. 3) lettura riga DANNI della card e "Tira attacco" → finestra dadi → "Danno". 4) +Condiz. Infiacchito 2, stessa lettura.
- Atteso / osservato:
  - Base: card "1d6+3 perforante"; tiro "Tiro del danno: Fioretto (perforante)" TOTALE 5 con modificatore +3 (dado 2). Stessa Des (+3) su riga e tiro.
  - Infiacchito 2: card ancora "1d6+3 perforante"; tiro TOTALE 6, modificatore +3 (dado 3). Né riga né tiro perdono 2. Controllo: "Colpo di Scudo" (basato su For) passa a "1d4-2" (−2 da Infiacchito) nella stessa schermata; attacco del Fioretto +12 invariato (Des).
- Screenshot: shots/a-a8-card-base.png, a-a8-base.png, a-a8-card-infiacchito.png, a-a8-infiacchito.png
- File sospetto: —
- Gravità: —

## Console
- `pageerror`: nessuno in tutti i giri (desktop e mobile). Nessun errore di console rilevante registrato.

## Fuori lista
- A1: etichetta delle concesse con "Privo di Sensi" (S maiuscola) mentre il nome della condizione è "Privo di sensi" (cosmetica).
- A5: dopo il Riposo lungo da Morente a 0 PF (e dopo Curare ferite) resta una voce esplicita "Prono": coerente con il lotto T (Prono si stacca da Privo di sensi), ma il giocatore deve toglierla a mano; non è un difetto.

## Non verificato
- A1: spunta "Privo di sensi" nel pannello situazionale (nessun PG a disposizione la mostrava dopo due tentativi; logica in `situationalToggles.ts`, coperta da test del lotto Z).
- A7: anteprima di stampa reale (Ctrl+P): solo emulazione `print` in headless e lettura del diff CSS; nessun "prima" per il confronto pixel.
- A3, A6 mobile non richiesti per A3; A6 provato anche a 375. A8 solo desktop.

## Chiusura
Porta usata 5230, dev server fermato a fine lavoro (vedi messaggio al coordinatore).
