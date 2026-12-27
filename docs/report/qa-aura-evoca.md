# QA browser — Aura su sé e Evoca dagli innati (PR #102, branch `lavoro/aura-copertura`)

- Data: 2026-11-16. Solo report, nessun fix al codice.
- Porta dev server: **5221** (Vite avviato da questo worktree; fermato a fine QA). Playwright 1.65.0 con Chromium 1248 (cache locale), un solo Chromium per script.
- Viewport: desktop 1280x800 (P1-P6), mobile 375x812 touch (P7). Lingua IT.
- PG seminati in `localStorage['pf2e-characters']` da JSON e aperti nella scheda (passano dal ricalcolo):
  - Taren: `scripts/qa/fixtures/utente-taren-voss-kineticist-L5.json`. P1, P2, P7: livello 13 e `featId` di Summon Air Elemental = `569SxRBvTCDiHlbW` (il fixture ha già il talento a livello 13 con slug; all'apertura la scheda lo riscrive in slug). P3, P6b: fixture com'è (L5).
  - Campione: `G-campione-aura-L14.json` (P4, P6).
  - Athamaru: `src/utils/__fixtures__/char-fighter-L20.json` adattato in memoria (livello 5, stirpe Athamaru `Cg1AMgp3zrGmimWd`, retaggio Hopeful Athamaru `yEQSw61sNRvgPy4T`) (P5).
- Screenshot: `docs/report/qa-aura-evoca/` (i vecchi p1-p4 del tentativo interrotto sono stati sovrascritti dai nuovi).
- Console: errori rossi / `pageerror` in tutti i percorsi: **nessuno**. Solo warning noti dei validatori `[proficiency]` (dev) e il deprecato `apple-mobile-web-app-capable`.

## Tabella esiti

| # | Percorso | Esito |
|---|---|---|
| P1 | Taren L13, Summon Air Elemental: tab Pet, riga innata, selettore, creatura | OK |
| P2 | Taren L12 / ritorno a L13 | OK |
| P3 | Taren L5: spunta Aura cinetica, Velocità +3 m | OK |
| P4 | Campione L14, Aura di Vita: una spunta, no «Privo di sensi», resistenza Vuoto 5 | OK |
| P5 | Athamaru Hopeful: nessuna spunta su sé, nessun +1 TS contro paura | OK |
| P6 | Libreria effetti: Aura di Vita non tra i suggeriti | OK |
| P7 | P1 a 375x812: tab, «Evoca…», selettore senza scroll orizzontale | OK |

Nessun KO.

### P1 — Taren L13, Evoca Elementale dall'innato
- Esito: OK
- Passi: 1) seminato Taren L13 con `featId` `569SxRBvTCDiHlbW`; 2) tab della scheda: compare **Compagni** (la tab Pet); 3) Incantesimi > «Incantesimi innati»: riga «Evoca Elementale (5)» con pulsante «Evoca…»; 4) «Evoca…» apre «Evoca una creatura»: i tre select (Incantesimo = Evoca Elementale, Rango = 5, Elemento = Aria) sono tutti `disabled`; elenco «Creature: 12 · livello massimo 5», tutte con tratto Aria; 5) scelta «Turbine Vivente» (liv. 5): compare la scheda; 6) «Evoca»: il modale si chiude; 7) tab Compagni: sezione «Creature evocate» con «Turbine Vivente — Livello 5 · Evoca Elementale · rango 5», PF 50/50, «Congeda».
- Atteso / osservato: come atteso. In `localStorage` il pet salvato ha `type: "summon"`, `creatureId: living-whirlwind`.
- Screenshot: p1-selettore.png, p1-creatura-scelta.png, p1-tab-pet.png
- File sospetto: n.d.
- Gravità: –

### P2 — Taren L12 e ritorno a L13
- Esito: OK
- Passi: dalla scheda a L13 (tab Compagni presente, riga innata presente) → pulsante «−» del livello → L12 → tab: **Compagni assente**; Incantesimi > innati: nessun «Evoca…» e nessuna riga «Evoca Elementale» → «+» → L13: tab Compagni e riga/«Evoca…» tornano. Il talento resta in `character.feats` (livello 13) durante tutto il giro (invariante builder).
- Screenshot: p2-L12.png, p2-L13-ritorno.png
- File sospetto: n.d. · Gravità: –

### P3 — Aura cinetica (Taren L5)
- Esito: OK
- Passi: Effetti situazionali: «Aura cinetica — spento»; Velocità in testata **9 m** → spunta → **12 m** (stato «ATTIVO», badge 1) → tolta → **9 m**.
- Atteso / osservato: +3 m come atteso. Il pannello descrive anche «Modificatore +2 Stato – Furtività» (da L13) e «+10 Stato – Velocità di terra, Velocità di volo».
- Screenshot: p3-prima.png, p3-accesa.png, p3-spenta.png
- File sospetto: n.d.
- Gravità: – (vedi anomalia 1 per l'etichetta «+10»)

### P4 — Campione L14, Aura di Vita
- Esito: OK
- Passi: Effetti situazionali: **una sola** spunta «Aura del campione» (raggruppa Aura di Vita e Aura di Rettitudine) più, separata, «Aura del Maresciallo» (Dedizione del Maresciallo). Nessuna riga «Privo di sensi» (cercato su tutto il testo della pagina). Difesa > «Resistenze e immunità» prima: «Nessuna». Accesa «Aura del campione»: Difesa mostra **Vuoto 5 (Aura di Vita)** ed **Empio 5 (Aura di Rettitudine)**. Compare anche, tra i modificatori opzionali, «+1 Stato – Tutti i tiri salvezza (Aura di Vita; solo se: Effetto con tratto: Vuoto)».
- Screenshot: p4-situazionale-prima.png, p4-life-accesa.png
- File sospetto: n.d. · Gravità: –
- Nota: il brief diceva «una sola spunta dell'aura»: la spunta è una, ma raggruppa le due aure del Campione (Vita + Rettitudine), non una per aura.

### P5 — Athamaru, Hopeful Athamaru
- Esito: OK
- Passi: la scheda (L5, taglia Grande, velocità «7,5 m, nuotare 7,5 m») mostra il retaggio «Athamaru Speranzoso». Il pannello Effetti situazionali contiene solo «Dipendono dal bersaglio o dal tiro» (Dedizione del Lottatore): **nessuna spunta di aura**, nessuna riga che citi «paura» o «Speranzoso» né in scheda né in Difesa; `buffs` salvati: solo Fleet.
- Screenshot: p5-scheda.png, p5-difesa.png
- File sospetto: n.d. · Gravità: –

### P6 — Libreria effetti, Aura di Vita non suggerita
- Esito: OK
- Passi: Campione L14 > «+Bonus» > tab «Effetti»: **nessuna sezione «Suggeriti per questo personaggio»** (`.effect-library-suggested` assente). «Aura di Vita» compare solo nell'elenco generale (347 effetti; ricerca «Aura» → 7 voci incluse Aura di Vita, Aura di Rettitudine, Aura del Maresciallo; non come suggerita). Controllo positivo: sul Taren L5 la sezione suggeriti esiste (con «Piastre Ablative per Armatura (Superiore)», dall'oggetto), quindi il rilevamento funziona; investigatore: nessun suggerito.
- Screenshot: p6-campione-effetti.png, p6-taren-effetti.png, p6-ricerca-aura.png
- File sospetto: n.d. · Gravità: –

### P7 — Percorso 1 a 375x812
- Esito: OK
- Passi: scheda mobile (tab CREAZIONE/DIFESA/ATTACCO/EQUIPAGGIAMENTO/ABILITÀ/INCANTESIMI/COMPAGNI/…): `scrollWidth` = `innerWidth` = 375 su scheda, Incantesimi, modale e Compagni. Incantesimi > sottotab «Incantesimi innati» > «Evoca…» visibile; il selettore occupa 375x812 senza elementi oltre il viewport; i tre select (disabilitati) stanno dentro 20-355 px; scelta «Turbine Vivente» → il footer «Annulla / Evoca» resta in vista (top 756, bottom 800), «Evoca» disabilitato prima della scelta e abilitato dopo; evocazione → tab COMPAGNI mostra «Creature evocate / Turbine Vivente».
- Screenshot: p7-selettore.png, p7-creatura-scelta.png, p7-tab-pet.png
- File sospetto: n.d. · Gravità: –

## Anomalie fuori lista (non indagate)
1. Etichette degli effetti dell'Aura cinetica (pannello situazionale, P3): «Modificatore +10 Stato – Velocità di terra, Velocità di volo» mostra «+10» (piedi) senza unità, mentre la velocità nella testata cambia di +3 m (9 → 12). In una UI italiana in metri l'etichetta dovrebbe dire +3 m. Bassa/cosmetica; da verificare se è un formato noto delle etichette dei modificatori.
2. Statblock delle creature evocate (P1, modale «Evoca una creatura»): in UI italiana restano in inglese i testi delle abilità del Turbine Vivente («(Air) Trigger The living whirlwind…», «Forceful Winds · 2 azioni», «Immunità: bleed, paralyzed…», «fly 15 m»). Probabile contenuto senza traduzione (non segnalabile come bug di app); Despairing Pall, Spark Moth, Comozant Wyrd, Jaathoom restano con il nome inglese nell'elenco. Cosmetica.
3. Aura del campione (P4): lo stesso +1 Stato ai TS di Aura di Vita compare sia come «Modificatore +1 Stato – Tiri salvezza (… dipende anche dal tiro)» sotto la spunta sia come riga opzionale «+1 Stato – Tutti i tiri salvezza (solo se: Effetto con tratto: Vuoto)»: coerente con la regola (solo contro il vuoto), ma a schermo sembra una duplicazione. Cosmetica, solo se il coordinatore lo vuole rivedere.

## Non verificato
- Valori numerici esatti dei TS dell'Athamaru con/senza retaggio (P5): verificata l'assenza di spunte/righe sulla paura e di bonus in `buffs`, non il confronto di totali.
- Evocazione con rango/elemento diversi o con altri talenti di evocazione (fuori lista).
- Il GM/sessione Firestore (non pertinente).

## Stato finale
Dev server 5221 e Chromium fermati a fine lavoro (vedi nota di chiusura nel messaggio a Coord-A).
