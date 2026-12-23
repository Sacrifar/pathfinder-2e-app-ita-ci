# QA-CR mobile 375 — fase «Correzioni rapide»

- Porta: 5182 (Vite avviato da questa sessione con `node ../../../node_modules/vite/bin/vite.js`, perché il worktree non ha `node_modules` proprio), viewport 375x812 mobile touch, lingua IT, un solo Chromium (profilo `mob`).
- Cartella di lavoro e screenshot: `C:/Users/sacri/AppData/Local/Temp/claude/0a40d0c885f121c4/bb83db5c-f5a4-4756-b7fa-46c5ca509486/scratchpad/qa/` (screenshot in `shots/`).
- PG seminati (da `scripts/qa/fixtures/` modificati): `qa-cin7` (Cineticista Aria L7, da E-cineta-weapon-infusion), `qa-necro` (Necromante L5, feats vuoti, da H-necromante), `qa-ranger10` (Ranger L10, `animal-companion-ranger` + `incredible-companion-ranger` senza scelte), `qa-mago` (Mago L5, da B-mago-custom-pack), `qa-inv` (Inventore L5, Mortaio Leggero `YbYrSnBL5VLGosxO`), `qa-barb` (Barbaro L5, `instinct_dragon`), `qa-guer` (Guerriero L6 hardlight buckler).
- Console: i warning `[proficiency] Barbarian: …` dei validatori e il `meta apple-mobile-web-app-capable` deprecato sono rumore noto.

## Percorsi

### M1 — Cineticista L7, riga «Attacco impulso» (B047)
- Esito: OK
- Passi: 1) semina `qa-cin7`, apre `/sheet/qa-cin7` a 375; 2) tab ATTACCO; 3) legge `.impulse-proficiencies-header` e la card «Esplosione Elementale».
- Atteso / osservato: nessun separatore sovrapposto, voci leggibili, somma = valore della card / la riga mostra «Cos +5 · Prof +4 · Liv. +7 · Altri +1» su una riga sola, senza barre visibili (la `.separator` nel DOM esiste ma non si vede), nessun taglio; somma 5+4+7+1 = 17 = «+17 · 2d6» sul bottone della card. `scrollWidth` 375 = `innerWidth` (nessun overflow orizzontale). Non provato il buff +1 attacco (la somma regge già con «Altri +1»).
- Screenshot: `<scratchpad>/qa/shots/m1-header.png`, `m1-blast-card.png`
- File sospetto: n.d.
- Gravità: —
- Nota fuori lista: la card «Infusione Pacificante» mostra il tag in inglese «Infusion» (la card dice «Infusione Pacificante | Infusion»).

### M2 — B140: dettaglio dei browser incantesimi ed equipaggiamento (375x812)
- Esito: B140 come descritto = OK (dettaglio non tagliato, il pulsante sticky non copre la prima riga). **KO nuovo (media)**: cambiando selezione dopo aver scorrso il dettaglio, il nuovo dettaglio si apre già scorso (titolo e prime righe nascosti).
- Passi: 1) `qa-mago` → tab INCANTESIMI → «+ Aggiungi incantesimo» → cerca «Palla di Fuoco» → seleziona; 2) misura `.spell-detail` a scrollTop 0 e a fine corsa; 3) scorre il dettaglio, cerca «Scudo», seleziona «Scudo di Vetro»; 4) `qa-guer` → tab EQUIPAGGIAMENTO → «+ Aggiungi equip.» → seleziona 2 oggetti (Bilancia Impeccabile di Abadar, poi Paraocchi della Sopportazione) con scroll in mezzo.
- Atteso / osservato:
  - Spell, 1ª selezione: dettaglio 399 px (413→812), titolo + badge + stats visibili a scrollTop 0; il pulsante «+ Impara incantesimo» (758→802) copre solo la parte bassa della griglia statistiche (4ª card), non la prima riga; a fine corsa (scrollTop 284) la descrizione termina a 730, sopra il pulsante: ultima riga raggiungibile. OK.
  - Equip, 1ª selezione: dettaglio 411 px, header/prezzo/ingombro visibili, barra «Compra/Regala» sticky 725→802; a fine corsa l'ultimo contenuto arriva a 802 = sotto la barra, raggiungibile. OK. Nessun overflow orizzontale (docSw = modale = 375).
  - Cambio selezione (KO): dopo aver scorso il dettaglio e selezionato un altro elemento lo `scrollTop` resta (spell: 212, equip: 656): il nuovo dettaglio parte a metà, titolo e badge fuori vista e senza segnale. Lo `scrollTop` andrebbe azzerato a ogni selezione (es. `key` sull'elemento dettaglio o effetto su `selected`).
  - Osservazione layout: con ricerca che lascia 1-3 righe, la lista occupa ~100 px e sopra al dettaglio resta uno spazio scuro vuoto (equip, 1 risultato: righe 295-400 vuote). Non bloccante.
- Screenshot: `<scratchpad>/qa/shots/m2-spell-detail-top.png`, `m2-spell-detail-bottom.png`, `m2-spell-second-select.png`, `m2-equip-detail-gear1.png`, `m2-equip-detail-gear2.png`
- File sospetto: `src/components/desktop/SpellsPanel.tsx` (`.spell-detail`), `src/components/desktop/EquipmentBrowser.tsx` (`.equipment-detail`); CSS in `src/styles/mobile-item-browsers.css` (`overflow-y:auto` sul dettaglio).
- Gravità: media (il difetto è nuovo rispetto alla voce B140; B140 originale chiudibile).

### M3 — B213: modali di classe a 375 (Mago, Cineticista, Inventore)
- Esito: KO (bassa): spazio vuoto anomalo confermato in tutti e tre i modali.
- Passi: 1) per `qa-mago`, `qa-cin7`, `qa-inv`: tab CREAZIONE → «Privilegi e scelte di classe» (`.mobile-primary-button`); 2) clic su ogni tab del modale (`wizard-tabs`, `kineticist-tabs`, `inventor-tabs`), misura di `.modal-content`, dello scroller interno e del footer; screenshot per tab.
- Atteso / osservato: nessuno spazio morto, il contenuto scorre fino al footer / `.modal-content` è alto 670 px (73→743) ma lo scroller interno ha un `max-height` proprio: Mago e Cineticista 568 px (`max-height: 70vh`, bottom 657), Inventore 600 px (`max-height: 600px`, bottom 689). Sotto lo scroller restano **86 px (Mago/Cineticista) e 54 px (Inventore) di fascia vuota** prima del footer «Chiudi»; il testo scorrevole viene tagliato a metà riga sul bordo dello scroller (es. «Usa Prosciugare l'Oggetto Legato» a y≈650, «Variante Munitions Master…» a y≈685) con vuoto sotto. Altre osservazioni: tab Cineticista «Impulsi (5)» e Mago «Grimorio (0)»/«Talenti (0)» sono contenuti brevi (vuoto sotto normale, non anomalo); la strip tab dell'Inventore va su 3 righe (grid a 2 colonne: Panoramica a larghezza piena, poi 2+2) e occupa ~130 px; l'etichetta «Innovazione (Innovazione Mortaio Leggero)» ripete la parola. Nessun overflow orizzontale (`scrollWidth` = 375 per modale e documento).
- Screenshot: `<scratchpad>/qa/shots/m3-qa-mago-tab0.png`, `m3-qa-inv-tab0.png`, `m3-qa-cin7-tab1.png`
- File sospetto: `src/styles/wizard-modal.css:7` (`max-height: 70vh`), `src/styles/kineticist-modal.css:5` (idem), `src/styles/inventor-modal.css:8` (`max-height: 600px`); su mobile basterebbe `max-height: none` + `flex:1` come già fa `mobile-character-sheet.css:337` per `.detail-modal .modal-content`.
- Gravità: bassa (cosmetica, nessuna perdita di funzione; il testo è raggiungibile scorrendo).

### M4 — B224: barra sottoschede Incantesimi, landscape 812x375 e 900x500
- Esito: OK (B224 non riprodotto); nota di affordance (cosmetica).
- Passi: 1) `qa-mago` tab INCANTESIMI a 375x812: misura `.spell-subtabs` (sottoschede Mago / Incantesimi di focalizzazione / Rituali / Incantesimi innati); 2) scorre la strip a fine corsa; 3) 360x740; 4) `setViewportSize` 812x375 + reload, poi 900x500 + reload: layout e `scrollWidth`.
- Atteso / osservato: etichette intere o raggiungibili scorrendo; nessuno scroll orizzontale della pagina / a 375 la strip è `overflow-x:auto`, `nowrap`, scrollWidth 563 contro 351 visibili; nessuna etichetta è troncata (`text-overflow: clip`, ogni bottone ha `scrollWidth ≤ clientWidth`); scorrendo a fine corsa «Rituali» e «Incantesimi innati» sono intere e dentro la strip (199→363). A 360 uguale. Allo stato iniziale «Rituali» appare solo come «Ri» al bordo destro: l'unico segnale che si può scorrere (nessuna ombra/freccia). Landscape 812x375 e 900x500: layout desktop (`.desktop-layout` visibile, nessun `.mobile-sheet-host`), `documentElement.scrollWidth` = `innerWidth` (812 e 900), nessun elemento che esce a destra a 900x500: niente scroll orizzontale della pagina.
- Screenshot: `<scratchpad>/qa/shots/m4-375-strip.png`, `m4-375-strip-end.png`, `m4-812x375.png`, `m4-900x500.png`
- File sospetto: n.d. (`.spell-subtabs` in `src/styles/…` mobile; per l'affordance basterebbe una sfumatura a destra).
- Gravità: cosmetica (solo l'affordance di scorrimento).

### M5 — Riepilogo scelte: Necromante L5 senza scelte, Ranger L10 con compagno + Incredible Companion senza scelte
- Esito: OK per ciò che il percorso chiedeva (rimando al Piano, nessun «Non scelto» doppio, nessun «::» nei titoli del riepilogo). KO nuovi fuori percorso: «Totale talenti Ranger::» (vedi sotto).
- Passi: 1) `qa-necro`: tab CREAZIONE → «Privilegi e scelte di classe» → Panoramica, conta «Non scelto» e «::»; 2) `qa-ranger10` (nessuna `classSpecializationId`, nessuna scelta compagno): scheda CREAZIONE e modale Ranger, tab Panoramica / Hunter's Edge / Compagno / Talenti, poi tab COMPAGNI della scheda.
- Atteso / osservato:
  - Necromante: una riga di rimando in cima («Scegli le opzioni concesse negli slot figli del piano del personaggio.»), guida sotto Metodo fatale («Scegli un metodo fatale.») e sotto Fascinazione macabra («Scegli una fascinazione macabra.»), «Non scelto» 0 volte, «::» 0, scrollWidth 375. OK.
  - Ranger, tab Compagno del modale: due righe distinte «Scegli il tuo compagno animale: Non scelto» e «Compagno Incredibile: scegli come avanza il tuo compagno: Non scelto», un solo rimando al Piano sotto, nessun «::» né «.:». OK.
  - Ranger, tab COMPAGNI della scheda: nessun «Non scelto» né testo di scelta (con compagno non aggiunto è la tab vuota, non è un difetto del riepilogo).
- Anomalie fuori percorso (stesso modale/scheda):
  1. **Modale Ranger, Panoramica: «Totale talenti Ranger:: 2» (doppi due punti)**: l'etichetta contiene già «:» e il template ne aggiunge un altro. Gravità bassa. Screenshot `<scratchpad>/qa/shots/m5-ranger-pan.png`. File sospetto: chiave i18n/uso in `src/components/desktop/RangerModal.tsx` (cercare «Totale talenti»).
  2. Modale Ranger: etichetta di tab inglese «Hunter's Edge» in UI italiana; il contenuto della tab è completamente vuoto per un PG senza `classSpecializationId` (nessun testo guida «scegli un Vantaggio del Cacciatore»). Gravità bassa/cosmetica (può essere dovuto al seed senza scelta). Screenshot `m5-ranger-Hunter.png`.
  3. Plan (tab CREAZIONE) del Ranger: i titoli delle righe mostrano punteggiatura di coda dell'etichetta: «SCEGLI IL TUO COMPAGNO ANIMALE: — SCELTA» e «COMPAGNO INCREDIBILE: SCEGLI COME AVANZA IL TUO COMPAGNO. — SCELTA». Gravità cosmetica; stessa origine delle label companion (`featurePlanChoices.ts` righe ~384/388).
- Screenshot: `<scratchpad>/qa/shots/m5-necro-pan.png`, `m5-ranger-Compagno.png`, `m5-ranger-pan.png`
- File sospetto: n.d. per l'esito del percorso; vedi sopra per le anomalie.
- Gravità: —

### M6 — Modale Inventore (Panoramica, Talenti) e Barbaro con Istinto del Drago (375)
- Esito: OK per i punti di CR4 (Modifiche Iniziali in italiano, Talenti con nomi, select tipo drago in italiano); residui inglesi cosmetici nel testo dell'Inventore.
- Passi: 1) `qa-inv` (Mortaio Leggero): modale → tab Panoramica, Innovazione, Talenti; scansione di sovrapposizioni, testo tagliato, scroll orizzontale, parole inglesi; 2) `qa-barb` (`instinct_dragon`): modale → tutte e 4 le tab; tab Furia → select «Drago dell'istinto» (51 opzioni), scelta di «Cenere (Fuoco)».
- Atteso / osservato:
  - Inventore Panoramica: «Modifiche Iniziali:» con voci in italiano (Schegge Contenute, Schegge Potenziate, A Molla), «Sovraccarico», «Azioni instabili» ecc.; nessuna sovrapposizione reale (i "match" dello scanner erano solo testo scorrevole sotto il footer «Chiudi»), nessun taglio orizzontale, scrollWidth 375. Tab Talenti: «Talenti Inventore (1)» con «Dedizione del Maestro di Munizioni» (nome, non id). OK.
  - Barbaro: tab Panoramica/Furia/Istinto/Abilità senza sovrapposizioni né overflow; il select mostra «Non scelto» e poi «Adamantino (Contundente)», «Cenere (Fuoco)», «Diabolico (Fuoco)», … (51 opzioni, tutte con tipo in italiano); selezionando «Cenere (Fuoco)» il valore resta e il select (135→330 px) sta nella card senza uscire. OK. Il modale riapre senza errori.
- Residui inglesi (fuori da CR4 ma visibili; cosmetici, bassa): Inventore Panoramica/Innovazione: «Variante Munitions Master» (titolo) e «Devi prendere Munitions Master Dedication come talento di classe di 2° livello» (la tab Talenti la chiama «Dedizione del Maestro di Munizioni»), «Danno Extra (successo / critico): half Int +1 / Int +1» («half»), «Il danno extra di Sovraccarico e Offensive Boost si applica ai Lanci…» («Offensive Boost»). Barbaro tab Istinto: la riga «Istinto Istinto del Drago» è etichetta + badge (corretto). Il modale ha lo stesso spazio vuoto sotto lo scroller già descritto in M3 (B213).
- Screenshot: `<scratchpad>/qa/shots/m6-inv-pan.png`, `m6-inv-talenti.png`, `m6-barb-select.png`, `m6-barb-select-cenere.png`
- File sospetto: testi dell'innovazione Mortaio Leggero in `src/data/` (descrizione IT dell'innovazione, `…it.json`) per i residui inglesi.
- Gravità: bassa (cosmetica).

### M7 — Modali opzioni di arma, armatura e scudo a 375: select Materiale
- Esito: OK.
- Passi: 1) `qa-guer` (Guerriero L6): tab ATTACCO → «+ Aggiungi arma» → Spada da Duello Aldori → «Regala» → icona «Opzioni arma»; 2) tab DIFESA → «Equipaggia armatura» → Cotta di Maglia (Regala) → «Opzioni armatura»; 3) armatura di legno: `equippedArmor` = Armatura di Rattan (seminata) → «Opzioni armatura»; 4) «Opzioni scudo» (Scudo di Legno); 5) bonus CR10: `customization.material='mithral'` seminato su scudo e arma → apertura, cambio materiale su «Argento dell'Alba», riselezione.
- Atteso / osservato:
  - Elenco materiali (21 voci) senza Mitral/Mithral e senza Darkwood in arma, cotta di maglia (non di legno) e scudo; «Argento dell'Alba» (Dawnsilver) presente in tutti. «Duskwood (Liv. 11, 1400 mo)» presente per arma, scudo di legno e Armatura di Rattan, assente per la Cotta di Maglia (non di legno, corretto). OK.
  - Mitral salvato (CR10): con `material='mithral'` l'elenco ha 22 voci e la select mostra «Mitral (Liv. 3, 45 mo)»; dopo il cambio su «Argento dell'Alba» la voce «Mitral» resta in elenco e si può riselezionare (valore torna `mithral`), sia per l'arma sia per lo scudo. OK.
  - Layout: nessun scroll orizzontale in nessuno dei tre modali (`scrollWidth` = `clientWidth` = 375, documento 375); nel modale arma il footer Annulla/Regala/Compra (~120 px) resta sempre in vista.
  - Cosmetica: «Duskwood» compare in inglese nell'elenco materiali (gli altri sono italiani: «Argento dell'Alba», «Legno di Pesco»), il titolo del modale arma col mitral salvato è «Mitral Spada da Duello Aldori»; le voci standard hanno «(Standard)» ripetuto, es. «Standard (Acciaio/Ferro) (Standard)».
- Screenshot: `<scratchpad>/qa/shots/m7-weapon-options.png`, `m7-rattan-options.png`, `m7-shield-mithral.png`, `m7-weapon-mithral.png`
- File sospetto: n.d. (traduzione «Duskwood» in `src/data/translations.ts` / materiali).
- Gravità: cosmetica.

## Anomalie fuori lista (una riga l'una)
- Card «Infusione Pacificante» del Cineticista: tag «Infusion» in inglese (M1).
- Tab «Hunter's Edge» del modale Ranger in inglese e vuota senza scelta (M5).
- «Totale talenti Ranger:: 2» nella Panoramica del modale Ranger (M5).
- Titoli del Plan del Ranger con punteggiatura di coda («…COMPAGNO ANIMALE: — SCELTA», «…COMPAGNO. — SCELTA») (M5).
- Residui inglesi nel testo dell'innovazione Mortaio Leggero (Munitions Master, Offensive Boost, «half Int») (M6).
- Il layout «Impara incantesimo»/lista del browser lascia fascia vuota con ricerche a 1-3 risultati (M2).

## Cosa non è stato verificato
- Nessuna prova a 1440 px (percorsi solo mobile come da brief) né il buff +1 attacco su M1 (la somma regge con «Altri +1»).
- M3: provati solo Mago, Cineticista, Inventore (come da richiesta); le altre classi non misurate.
- M2: solo la seconda selezione con scroll in mezzo per spell ed equip; non provati i filtri né il tab Armatura/Scudo del browser equipaggiamento.
- M5: Ranger senza `classSpecializationId` (Vantaggio del Cacciatore non scelto), quindi la tab «Hunter's Edge» vuota può dipendere dal seed.
- M7: modale Armatura provata con la Cotta di Maglia e l'Armatura di Rattan (quest'ultima seminata, non equipaggiata dal picker); il Darkwood non è offerto in nessun caso (non c'è un'armatura di legno scuro nel seed).

## Stato a fine QA
- Console: nessun errore nuovo; solo warning noti `[proficiency] Barbarian: …` (validatori in dev) e `meta apple-mobile-web-app-capable` deprecato.
- Dev server porta 5182: da fermare a fine lavoro (vedi nota di chiusura); un solo Chromium, chiuso da `done()` a ogni script.
