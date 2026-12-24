# QA seguiti buff 3, ripresa B (B6-B8)

- Porta 5233 (dev server avviato da questa sessione), Chromium profilo proprio `c6d`/`c6m`, desktop 1440×900 e mobile 375×812, lingua IT.
- PG seminati in `localStorage`: Cineta L18 (fixture `E-cineta-weapon-infusion-L5.json` portata a L18, cinque cancelli aria/legno/metallo/fuoco/acqua, impulsi di B6/B7/B8) e la stessa a L14. Buff "+1 stato ai tiri danno" seminato (`{type:'status', selector:'damage', bonus:1}`).
- Nota di seed: nel JSON ereditato `hell-of-1-000-000-needles` e `oceans-balm` come slug NON vengono riconosciuti da `ImpulsePanel` (le card non compaiono); con l'`_id` Foundry (`mGGnDgk4wWpCMon8`, `1gtWb6lKWMw1Wp1q`) sì. Non è un difetto dell'app (l'interfaccia salva l'`_id`), è un errore di seed.
- Per i tiri: nella finestra dadi la formula è nel `title` del bottone "Danno" (`Tiro del danno: …`) e il risultato nel log dei tiri.

## B6 — Impulsi: tiri a parte e buff

### B6.1 Inferno di 1.000.000 Aghi (L18, +1 stato ai danni), 1440
- Esito: OK
- Passi: tab Impulsi → card "Inferno di un Milione di Aghi" → bottoni → ciascuno apre la finestra dadi → "Danno".
- Atteso / osservato: card `13d6+1`, bottoni "Danno al mantenimento · 3d12+1" e "Danno terreno · 7" / identici. Titoli finestra: "…" , "(DANNO AL MANTENIMENTO)", "(DANNO TERRENO)"; `title` dei bottoni Danno: `13d6+1`, `3d12+1`, `7`. Totali tirati 54 / 21 / 7 (compatibili con le formule). Nel log: "Inferno di un Milione di Aghi (Danno al mantenimento)" e "(Danno terreno)".
- Screenshot: shots/B6-bottoni-Inferno-di-1440.png

### B6.2 Pioggia di Rasoi (L18, +1), 1440
- Esito: OK
- Atteso / osservato: card `12d6+1`, "Danno terreno · 7" (6+1); tiro `12d6+1` e terreno `7` / identici.

### B6.3 Pioggia di Rasoi L14 con Consume Power
- Esito: OK
- Passi: PG L14 (+1 stato); spunta "Consuma Potere" nella card Esplosione Metallo; card Rasoi e tiri.
- Atteso / osservato: senza Consuma Potere `10d6+1` + "Danno terreno · 5"; con Consuma Potere `10d6+7` (Consuma Potere = metà livello = 7, stato non cumulabile col +1) e terreno ancora `5` (solo +1, niente Consuma Potere sul terreno). Tiri: `10d6+7` e `5`, coerenti con la card.
- Screenshot: shots/B6-rasoi-L14-consume-buff.png

### B6.4 Bottoni non sovrapposti, 1440 e 375
- Esito: OK con un difetto cosmetico
- Atteso / osservato: nessuna sovrapposizione né overflow orizzontale (scrollWidth = innerWidth) su entrambe le card, a 1440 e 375. A 1440 la card Inferno ha tre bottoni da 85 px: "Danno al mantenimento" è tagliato di qualche pixel a destra ("mantenimento" a scrollWidth 98 su 85, `overflow:hidden`); il valore `3d12+1` resta leggibile. A 375 i bottoni sono 103 px e il testo va a capo spezzando la parola ("mantenim/ento · 3d12+1").
- Screenshot: shots/B6-bottoni-Inferno-di-1440.png, shots/B6-card-Inferno-di-375.png, shots/B6-card-Pioggia-di-Rasoi-375.png
- File sospetto: `src/styles` dei `.impulse-secondary-roll` / `.blast-dice-btn` (non indagato)
- Gravità: cosmetica

## B7 — Impulsi: extra e cure (stesso PG, +1 stato ai danni seminato, 1440)

### B7.1 Accendere il Sole (L18)
- Esito: OK
- Atteso / osservato: card `7d6+1` (7d6 + il +1 di stato; niente "+ 1d6"); `title` del bottone Danno `7d6+1`, critico `2× 7d6+1`; tiro eseguito, totale 26.

### B7.2 Incoronato dalla Furia della Tempesta (L18)
- Esito: OK
- Atteso / osservato: card `2d12+1`, tiro `2d12+1` (totale 13). Spunta "Furia della Tempesta" sulla card Esplosione Elementale d'aria (1 azione): card `5d6+1` → `5d6+1d12+1`, `title` Danno `5d6+1d12+1` (tiro totale 28); stessa cosa sulla variante a 2 azioni (`5d6+6` → `5d6+1d12+6`).
- Screenshot: shots/B6-esplosione-aria-furia.png

### B7.3 Falò Vivente
- Esito: OK
- Atteso / osservato: card senza danno e senza bottone Tira (nessun `.blast-dice-btn`), sia nel gruppo Legno sia in quello Fuoco (la card compare due volte, una per elemento: probabile effetto di "Composite", vedi Fuori lista).

### B7.4 Pizzico d'Erbe ("Tocco di Erbe" in italiano)
- Esito: OK
- Atteso / osservato: a L8 card `3d8+4` senza parentesi e bottone "Cura alternativa · 3d10+4", con il +1 ai danni attivo le cure NON hanno il +1; tiro `3d8+4` (25) e alternativo `3d10+4` (21), titolo finestra "(CURA ALTERNATIVA)". A L6: `2d8+4` / `2d10+4`; a L18: `8d8+4` / `8d10+4` (scala di 1d8 ogni 2 livelli). La card Prodotti Freschi (L6) `3d4+11`, senza +1.

### B7.5 Balsamo dell'Oceano
- Esito: OK
- Atteso / osservato: un solo tiro (cura): L18 `9d8`, L6 `3d8`, nessun +1, nessuna spunta (`.optional-tick` assente) nella finestra dadi.

## B8 — Inno e riga Attacco impulso

### B8.1 Inno Coraggioso armato su impulso con danno iniziale + persistente
- Esito: OK (con il limite che l'interfaccia non mostra quale parte riceve il +1)
- Passi: Bardo L18 seminato (classId Bardo, Dedica del Cineticista con cancello metallo, impulso Rigurgito di Ruggine / Retch Rust `9d10 + 7d4` slashing + persistente 7d4); nessun buff ai danni; tab Impulsi → card → apre la finestra dadi → compare la spunta "+1 Inno Coraggioso" (unica) → armata → "Danno".
- Atteso / osservato: `title` del bottone resta `9d10 + 7d4` (la spunta non cambia la formula); il tiro esce con titolo "Rigurgito di Ruggine (+1 Inno Coraggioso)" e il totale mostra un solo `+1` (`modifier-result`), non +2: il +1 vale una volta sola (sulla parte iniziale), non anche sul persistente. Totali 81 e 59 su due tiri (compatibili con 9d10+7d4+1).
- Screenshot: shots/B6-inno-Rigurgito.png
- Non verificato: quale dei due termini porti il +1 (il log mostra solo totale e +1); lo scorporo per parte sta nei test.

### B8.2 Riga "Attacco impulso" a 375 (e 1440)
- Esito: OK (con una differenza di etichetta)
- Atteso / osservato: a 375 la riga (`Cos +6 | Prof +6 | Liv +18 | Altri +1`) sta su una sola riga di 293 px dentro 351 px (non serve andare a capo), nessuna sovrapposizione fra i pezzi, nessun overflow orizzontale (scrollWidth 375 = innerWidth). Somma 6+6+18+1 = 31 = bonus della card Esplosione Elementale (`+31 · 5d6`). Uguale a 1440. Badge TEML coerenti (T E M accesi, L no, Prof +6 = Maestro). Nota: il brief parla di "Oggetto", l'interfaccia scrive "Altri" (qui l'oggetto Gate Attenuator +1): non è un errore ma l'etichetta non coincide.
- Screenshot: shots/B6-riga-attacco-impulso-375.png, shots/B6-riga-attacco-impulso-1440.png

## Console
Nessun `pageerror` né `console.error` in tutto il giro (desktop e mobile). Solo i warning del validatore di sviluppo `[proficiency] <classe>: weapon:… reaches expert/master at level N (usually level …)` (rumore noto, non legato a questi percorsi).

## Fuori lista (una riga l'una)
- Falò Vivente compare come due card identiche (gruppo Legno e gruppo Fuoco): probabile effetto del tratto "Composite"; non indagato.
- Le card cura (Tocco di Erbe, Balsamo dell'Oceano, Prodotti Freschi) hanno il bottone nella finestra dadi chiamato "Danno"/"Critico" e `title` "Tiro del danno": per una cura l'etichetta è fuorviante (cosmetica; il log dei tiri non dice "cura").
- Seed: con lo slug `hell-of-1-000-000-needles` / `oceans-balm` le card non compaiono (serve l'`_id` Foundry): solo un errore di seed, non dell'app.

## Non verificato
- La ripartizione per parte (iniziale/persistente/terreno) del +1 oltre ai totali e ai `title` dei bottoni (si vede solo `modifier-result`).
- Corona della Furia della Tempesta e Falò Vivente solo a 1440 (non a 375).
- Hell of 1.000.000 Needles solo a L18 (a L20 la formula passa a 17d6/7).

## Stato di chiusura
Porta 5233 usata; dev server da fermare/verificare a fine sessione (vedi sotto).
