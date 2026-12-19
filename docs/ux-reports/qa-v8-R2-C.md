# QA v8 R2-C — report PARZIALE (budget sessione esaurito)

Build verificata: dist-final (produzione) su `vite preview` porta 5503. Playwright, un solo Chromium, profilo nuovo, serviceWorkers bloccati.
Personaggi di test: Investigatore/Guerriero/Mago livello 8 (clonati da horatio.json, senza talenti) + Horatio L6 (Investigatore Esoterica, 55 talenti), IT e EN, 390x844 touch.
Script e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\69225847-8bee-4b33-9a5c-690b047b5c0b\scratchpad\` (cartella `out/`).

## Conteggi: HIGH 0 — MEDIUM 5 — LOW 6 (tabelle larghe: non verificate, non conteggiate)

## A) Mobile 390x844

Esito OK:
- 0 overflow orizzontale di pagina su tutti i tab (9 per Investigatore/Guerriero, 10 con INCANTESIMI per Mago/Horatio), IT ed EN.
- Aperte tutte le modali dei privilegi per i 3 personaggi (Guerriero 103 voci, Investigatore 24, Mago 18, IT+EN): nessun overflow, nessun tap target <34px, 0 console.error/pageerror.
- Tap target tab/azioni principali ≥44px. Pannello situazionale leggibile, non stretto (Difesa, Investigatore).
- Riga 🔒 (Dedizione del Detective Palatino): al tap mostra "Concessa dalla tua scelta di Detective Palatino." — corretto.
- Cambio lingua EN: 0 stringhe italiane nei tab e nelle modali testate.

Problemi:
- **MEDIUM** — Picker talenti (modale "Talenti" da scheda mobile, es. tap su "Identificazione Rapida" in TALENTI): con "Filtri" aperto la lista risultati si riduce a ~1 riga visibile; il pannello dettaglio sotto resta tagliato (testo troncato con spazio vuoto), footer con "Seleziona" che va a capo su seconda riga (rosso disabilitato poco leggibile). Screenshot: `out/a7-it-filters-search.png`, `out/a6-it-featmodal.png`.
- **MEDIUM** — Browser `/browse/feats` e `/browse/spells` mobile: la striscia categorie ha etichette tagliate ("Class", "kgrou", "Talent", "antes", "aggia"); nelle card dei risultati il sottotitolo inglese è clippato (card troppo basse, badge LIV sovrapposto). Nessun pulsante "Filtri" nel browser: filtri sempre in vista (non verificabile cosa intendeste per "ricerca con Filtri": il Filtri collassabile esiste solo nel picker). Screenshot: `out/a5-it-browse-feats-search.png`.
- **MEDIUM** — Modale "Maestria con le Armi" (Investigatore, liv. 13): non esiste paragrafo per l'Investigatore nel testo condiviso (`class-features/weapon-mastery.json` elenca Barbaro, Comandante, Guardiano, Magus/Runefabbro/Taumaturgo), quindi il fallback mostra i paragrafi di 4 altre classi e nessuno della propria. Atteso: nessun paragrafo altrui (o testo generico). Altre modali (Esperienza con le Armi: "Strega, Mago ..."/"Campione, Esemplare, Investigatore, Magus, Runefabbro ...") filtrano correttamente ma l'etichetta di gruppo classi è inline, attaccata al testo senza separatore ("Strega, Mago Grazie alla sola esperienza…"; "Guerriero La tua abilità…").
- **LOW** — Escape non chiude la modale di dettaglio mobile (solo ×).
- **LOW** — Casella "Nascondi non disponibili" nel picker 16x16, checkbox situazionali 22–24px (la riga potrebbe essere comunque cliccabile), pulsante "Regole" 52x20.
- **LOW** — Barra inferiore mobile: "Personag/gi" va a capo a metà parola; tab "EQUIPAGGIAMENTO" troncato nella striscia (scorre).
- **LOW** — Tabelle larghe: NON verificate (nessuna feature di Investigatore/Guerriero/Mago contiene `<table>`; solo Kineticist gates, istinti Barbaro, Comandante creed — Barbaro L8 senza istinto scelto non le mostra).

## B) Lingua
- EN: 0 stringhe italiane (tab e modali testati).
- IT, stringhe inglesi residue:
  - **MEDIUM** — Picker talenti desktop: filtri categoria "ancestry / class / skill / general" in inglese.
  - **MEDIUM** — Talento "Tatuaggi Arcani": le opzioni del trucchetto sono slug grezzi ("shield, tangle-vine, daze, electric-arc, ghost-sound, void-warp, sigil") invece dei nomi italiani (Scudo, Liana Aggrovigliante…). Screenshot `out/c4-stuck-s0.png`. (Conta come MEDIUM: scelta obbligatoria illeggibile.)
  - **LOW** — "School of Civic Wizardry" (Dedizione del Mago, scelta scuola) non tradotto.
  - **LOW** — Tab Talenti: "Conoscenza Aggiuntiva (Politics)" mentre la creazione mostra "Conoscenza (Politica)"; "Lore: T2/T3" per Abilità Naturale.
  - **LOW** — "Archetipo l'Arciere Arcano" (grammatica); "4d6 senza tipo + 4 persistente sanguinamento" (ordine, dovrebbe essere "sanguinamento persistente"); "grimorio dal valore massimo di 10 ma" (probabile "mo") in Incantesimi del Mago; il testo cita la tabella "Incantesimi del Mago al Giorno" ma la tabella non c'è nella modale.


## C) Desktop 1366x768 — SOLO PARZIALE
Verificato:
- `/builder` carica senza errori; creazione stirpe Umano, retaggio Umano Versatile, background Esploratore, classe Guerriero, talento di retaggio/stirpe/classe, lingue, scelta Conoscenza (input), incrementi caratteristica L1 (2/2, 2/2, 1/1, 4/4) funzionano senza errori console.
- I slot dei livelli ≥2 restano non cliccabili (grigi) finché non si alza il livello col "+" (comportamento atteso, non verificato oltre).

NON verificato (budget finito): completamento fino al livello 5, salva/ricarica localStorage `pf2e-characters`, export/import JSON, import Pathbuilder (fixture horatio.json), finestra dadi, riposo, condizioni, builder-mode livello su/giù senza perdere scelte, tabelle larghe, EN picker/browse mobile. Lo script di creazione è `scratchpad/c6.mjs` (da `node` dal repo; riprende da alza-livello).

## Note ambiente
- Il server `vite preview` sulla 5503 non risultava più in ascolto a fine lavoro (non l'ho fermato io esplicitamente): rilanciare per riprendere.
- Errore console unico: "Service worker registration failed" (dovuto al blocco dei SW nei miei test, non un bug).
