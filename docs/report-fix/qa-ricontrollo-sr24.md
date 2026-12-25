# QA-H: ricontrollo dei fix SR24 (desktop 1440 + mobile 375)

- Commit provato: 3ba2066c (branch lavoro/seguiti-registro, SR24 già unito), worktree del coordinatore.
- Dev server: porta 5196 (fermato a fine lavoro). Chromium `chromium-1248`, Playwright 1.64.1 (cartella di un QA precedente). Lingua IT.
- Viewport: 1440x900 e 375x812 (touch).
- PG seminati da JSON in `localStorage` (derivati dai seed di QA-E: `p2c-monaco-stances` e `p2b-guerriero10`):
  - `qa-h-r1-monaco-embers`: Monaco 10, Qi Spells (scelta Inner Upheaval), Student of Perfection Dedication, Perfect Ki Adept/Expert, Mountain/Crane/Dragon/Tiger Stance + `rain-of-embers-stance`.
  - `qa-h-r3-were`: Guerriero 10 Felinide con il solo `werecreature-dedication`.
- Cartella di lavoro e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\8da25306-9e5a-4fe1-87a5-c561fe796941\scratchpad\qa` (`shots/`, `out/` con i testi della pagina, `console.log`).

## Percorsi

### R1 — Monaco con Posizione della Pioggia di Braci: «1d4 fuoco»
- Esito: OK a 1440, OK a 375.
- Passi: 1) seed e apertura di `/sheet/qa-h-r1-monaco-embers` (mobile: pulsante «Privilegi e scelte di classe» invece del clic su `.character-class`). 2) Modale «Gestione Monaco» → tab Posizioni. 3) Clic sulla card «Posizione della Pioggia di Braci» (diventa «Attiva»). 4) Tab Panoramica.
- Atteso / osservato:
  - Tab Posizioni, chip della Pioggia di Braci: «1d4 fuoco» (con «+1 CA (stato)») / OK. Le posizioni fisiche mantengono «1d8 contundente» (Montagna, ecc.), «contundente/perforante/tagliente» presenti nelle altre card / OK. Nessun residuo inglese (`\d+d\d+ fire|bludgeoning|…` non trovato).
  - Panoramica con la posizione attiva: «BONUS CA +1 (stato)», «DANNO 1d4 fuoco», «MOVIMENTO INCREDIBILE +4,5 m» / OK.
  - Mobile: card attiva leggibile, chip e pulsante «Chiudi» in vista, nessun taglio evidente.
- Screenshot: shots/r1-posizioni-1440.png, shots/r1-posizioni-attiva-1440.png, shots/r1-panoramica-1440.png, shots/r1-posizioni-375.png, shots/r1-posizioni-attiva-375.png, shots/r1-panoramica-375.png
- File sospetto: n.d.
- Gravità: nessuna (OK)

### R2 — Monaco con Qi Spells (Sconvolgimento Interiore): selettore del tipo di danno
- Esito: OK a 1440, OK a 375.
- Passi: 1) stesso PG di R1. 2) Tab Incantesimi → sottotab «Incantesimi di focalizzazione» (nel modale Monaco la tab si chiama «Qi», ma il selettore sta nella scheda). 3) Select `title="Tipo di danno"` della riga «Sconvolgimento Interiore»: letto l'elenco delle opzioni, poi selezionati a turno forza / spirito / vitalità / vuoto. 4) Ricarica della pagina e rilettura.
- Atteso / osservato:
  - Opzioni: `force|forza`, `spirit|spirito`, `vitality|vitalità`, `void|vuoto` / OK.
  - Testo del danno accanto: «2d6 forza», «2d6 spirito», «2d6 vitalità», «2d6 vuoto» (coincide con la scelta a ogni passo) / OK.
  - Dopo la ricarica il selettore resta su «vuoto» e il testo dice «2d6 vuoto» / OK.
  - Mobile: selettore e testo sotto «DANNI» leggibili, senza overflow.
- Screenshot: shots/r2-selettore-1440.png, shots/r2-force|spirit|vitality|void-1440.png, shots/r2-selettore-375.png, shots/r2-force|spirit|vitality|void-375.png
- File sospetto: n.d.
- Gravità: nessuna (OK)

### R3 — Werecreature Dedication: select di Cambiare Forma
- Esito: OK a 1440, OK a 375.
- Passi: 1) seed `qa-h-r3-were`, apertura della scheda. 2) Pannello «Effetti situazionali» (desktop: `.situational-header`; mobile: tab DIFESA, in fondo) → sezione «Opzioni dei talenti», riga «Dedizione della Creatura Mutaforma». 3) Lettura delle opzioni; scelta «Ibrida»; ricarica e rilettura; scelta «Animale»; ricarica e rilettura.
- Atteso / osservato:
  - Opzioni: «— nessuna —», «Ibrida» (valore `hybrid`), «Animale» (valore `animal`); nessuna etichetta inglese / OK.
  - Dopo la ricarica il valore resta `hybrid`, poi `animal` dopo la seconda scelta / OK.
  - Mobile: la sezione sta nella tab DIFESA (non in una tab propria), select leggibile.
- Screenshot: shots/r3-situ-1440.png, shots/r3-scelta-1440.png, shots/r3-ricarica-1440.png, shots/r3-situ-375.png, shots/r3-scelta-375.png, shots/r3-ricarica-375.png
- File sospetto: n.d.
- Gravità: nessuna (OK)

## Anomalie fuori lista
- Nessuna indagata. Nota informativa (già nota, QA-E P1): nella tab Focus del Monaco compaiono due strisce statistiche «(Divino)» e «(Occulto)» con valori identici (Sag +3, +17, CD 27).

## Non verificato
- Console: non letti riga per riga i log di error/warning/pageerror (in `console.log` della cartella di lavoro); nessun crash o pagina bianca osservati.
- I valori di danno dei tipi forza/spirito/vitalità/vuoto sono letti dal DOM, non tirati con i dadi.
- Nessun altro PG o classe oltre ai due seminati.

## Chiusura
Dev server 5196 fermato; Chromium chiuso da `done()` a fine di ogni script.
