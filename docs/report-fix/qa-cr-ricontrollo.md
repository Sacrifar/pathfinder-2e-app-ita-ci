# QA-CR ricontrollo — fase «Correzioni rapide» (solo report)

- Branch lavoro/correzioni-rapide @ ca7ded27. Dev server proprio su porta 5183 (Vite dal node_modules del repo principale), un solo Chromium, lingua IT, profili persistenti (`mob` a 375x812 touch, `desk` a 1440x900).
- Cartella di lavoro e screenshot: `C:/Users/sacri/AppData/Local/Temp/claude/0a40d0c885f121c4/68d2db00-4815-4109-9f6a-89aff5dedfa7/scratchpad/qa/` (screenshot in `shots/`).
- PG seminati in localStorage da `mkchars.cjs` (fixture adattate): `qa-mago` (Mago L5 da B-mago), `qa-cin7` (Cineticista Aria L7 da E-cineta), `qa-guer` (Guerriero L6 da A-hardlight-buckler), `qa-inv` (Inventore L10, innovazione Mortaio Leggero `YbYrSnBL5VLGosxO`), `qa-rune` (Runefabbro L5), `qa-ranger10` (Ranger L10, `animal-companion-ranger` + `incredible-companion-ranger`, nessuna scelta).

## Percorsi

### R1 — B425: il dettaglio dei browser riparte dalla cima (375x812)
- Esito: OK
- Passi: 1) `qa-mago` → INCANTESIMI → «+ Aggiungi incantesimo» → «Palla di Fuoco», `.spell-detail` scorso a fondo; 2) cerca «Scudo», seleziona un altro incantesimo; 3) `qa-guer` → EQUIPAGGIAMENTO → «+ Aggiungi equip.»: seleziona un oggetto, scorre il dettaglio, ne seleziona un altro; 4) stesso test su tab Scudo e cambio tab Scudo/Armatura/Equipaggiamento.
- Atteso / osservato: scrollTop 0 dopo ogni nuova selezione / spell: 284 → 0 (nuovo dettaglio con altezza diversa 773); equip: 666 → 0 («Bilancia Impeccabile» → «Paraocchi», 792 → 0 dopo aver scorso), scudi: 387 («Brocchiere») → 0 («Targa dell'Incantatore»); il cambio tab azzera (0) e mostra «Seleziona un oggetto per vedere i dettagli».
- Screenshot: shots/r1-spell-second.png, shots/r1-equip-second.png
- File sospetto: n.d.
- Gravità: —

### R2 — B213: modali Mago / Cineticista / Inventore (375x812, poi 1440x900)
- Esito: **KO parziale**. Fascia vuota e testo tagliato: OK. Tab sticky del Cineticista: **KO (regressione di CR12)**. Desktop 1440: OK (invariato).
- Passi: 1) 375: `qa-mago`, `qa-cin7`, `qa-inv` → CREAZIONE → «Privilegi e scelte di classe»; per ogni tab del modale misura di `.modal-content`, `.modal-footer` e di tutti gli scroller interni; 2) Cineticista Panoramica: scroll di `.modal-content` a 400 e posizione di `.kineticist-tabs` (`position: sticky; top: 0`); 3) 1440x900: stessi tre modali, apertura dal nome classe («Meccaniche di classe»), misure per tab.
- Atteso / osservato:
  - Fascia vuota: nessuna. A 375 `.modal-content` 73→743 e footer «Chiudi» 743→812 (nessun intervallo), l'unico scroller è `.modal-content` (Mago Panoramica scrollHeight 1139 su 670, Scuola 9808, Cineticista 922, Inventore 1723); i `.{wizard,kineticist,inventor}-modal-content` hanno `max-height: none`. Nessun testo tagliato a metà riga sul bordo (screenshot Inventore e Cineticista), `scrollWidth` = 375 ovunque.
  - Sticky Cineticista (KO): con `.modal-content` scorso a 252 (max) la strip `.kineticist-tabs` va da y=101 a y=-151, cioè **scorre via insieme al contenuto invece di restare in cima** (sticky resta dichiarato nel computed style). Causa probabile: `.kineticist-modal-content` ha ancora `overflow-y: auto` (ma altezza libera, non scorre), quindi lo sticky si aggancia a lui e non allo scroller reale `.modal-content`. Rimedio probabile: su mobile `.kineticist-modal-content { overflow: visible }` (o `overflow-y: visible`) accanto a `max-height: none`. Stessa considerazione per Mago (`.wizard-tabs`) e Inventore se la loro strip dovesse essere sticky (non lo è).
  - 1440x900: scroller interno `max-height` 630px (Mago, Cineticista = 70vh) e 600px (Inventore), come prima; nessun overflow orizzontale. Nota (probabilmente preesistente, non indagata): il bordo basso dello scroller interno (813 / 783) supera quello di `.modal-content` (732), quindi a 900px di altezza c'è anche uno scroll di `.modal-content` (662 su 566).
- Screenshot: shots/r2-mob-qa-inv-t0.png, shots/r2-mob-cin7-sticky.png, shots/r2-desk-qa-mago-t0.png
- File sospetto: `src/styles/kineticist-modal.css` (regola mobile aggiunta da CR12 + `.kineticist-tabs` sticky, riga ~10)
- Gravità: bassa (la strip tab si perde solo scorrendo la Panoramica lunga; resta raggiungibile risalendo)

### R3 — Modale Ranger L10 + Piano (1440x900)
- Esito: OK
- Passi: 1) `qa-ranger10` (Ranger L10, Compagno Animale + Compagno Incredibile senza scelte, nessun Vantaggio): Piano e modale «Meccaniche di classe», testo di ogni tab; 2) `qa-ranger10b` (stesso PG con `classSpecializationId: edge_flurry` e `rangerHuntPrey` vuoto, maxPrey 1): Panoramica e tab Vantaggio.
- Atteso / osservato: Panoramica «Totale talenti Ranger: 2» (un solo «:»); con Vantaggio e Cacciare la Preda «Prede attive: 0/1» (niente «::»; la riga sta nella Panoramica, sezione «Cacciare la Preda», e compare solo se `rangerHuntPrey` esiste); tab «Vantaggio del Cacciatore» (non più «Hunter's Edge») senza scelta: «Nessun Vantaggio del Cacciatore scelto: sceglilo tra le scelte del Ranger al livello 1 nel Piano.»; con scelta il titolo è «Fitta» e la descrizione italiana. Titoli del Piano: «VANTAGGIO DEL CACCIATORE — SCELTA», «SCEGLI IL TUO COMPAGNO ANIMALE — SCELTA» (niente «:» prima di « — »), «COMPAGNO INCREDIBILE: SCEGLI COME AVANZA IL TUO COMPAGNO — SCELTA» (il «:» interno è nel titolo, nessuna punteggiatura finale). Tab Compagno: «Scegli il tuo compagno animale: Non scelto» / «Compagno Incredibile: scegli come avanza il tuo compagno: Non scelto» e un solo rimando al Piano.
- Screenshot: shots/r3-tab0.png … r3-tab3.png, shots/r3b-tab0.png, shots/r3b-tab1.png
- File sospetto: n.d.
- Gravità: —
- Nota fuori lista (seed, non bug): nel Piano di `qa-ranger10b` la riga «VANTAGGIO DEL CACCIATORE — SCELTA» resta «Scelta richiesta» anche con `classSpecializationId: edge_flurry` seminato a mano (la scelta reale è salvata altrove, es. nel talento/slot di livello 1); il modale però legge l'edge dal campo seminato.

### R4 — Inventore, Runefabbro, Cineticista: testi (1440x900)
- Esito: OK sui punti del brief; **1 KO nuovo fuori perimetro (bassa)**: tipi di danno in inglese nel select «Potenziamento Offensivo».
- Passi: 1) `qa-inv` (Inventore L10, Mortaio Leggero): tutte le tab del modale; 2) `qa-inv2` (stesso a L2) Panoramica; 3) `qa-rune`: tab Panoramica/Rune/Talenti, poi aggiunta di «Atryl, Runa del Fuoco» al repertorio e «Incidi»; 4) `qa-cin7` tab Impulsi.
- Atteso / osservato:
  - Inventore: «Variante Maestro di Munizioni» (non più Munitions Master), tab Talenti «Dedizione del Maestro di Munizioni», «Innovazione Mortaio Leggero»; Sovraccarico «Danno Extra (successo / critico): metà Int +2 / Int +2» e «Danno extra: metà del mod. Int (successo) o mod. Int (critico), +1/+2/+3 ai livelli 3/7/15»; Esplodi «Area: emanazione di 1,5/3 m (a scelta)» e Lancio «esplosione di 3 m» (metri, niente ft); fallimento critico «5 danni da fuoco» a L10 e «1 danno da fuoco» a L2; «Potenziamento Offensivo (tipo di danno 1d6)» sbloccato a L15.
  - Runefabbro: dopo «Incidi», sezione «Rune incise (1/3)» con «Atryl, Runa del Fuoco» (nome italiano, azioni «Traccia»/«Cancella»).
  - Cineticista: card «Infusione Pacificante» con tag «Infusione»; nella pagina 0 occorrenze di «Infusion», 6 di «Infusione».
- KO nuovo (bassa): nel select del «Potenziamento Offensivo» (tab Innovazione) le opzioni sono i valori inglesi `cold, fire, electricity, bludgeoning, slashing, piercing, acid` in UI italiana (atteso: freddo, fuoco, elettricità, contundente, tagliente, perforante, acido).
- Screenshot: shots/r4-inv-tab1.png, shots/r4-rune-engraved.png, shots/r4-cin-impulsi.png
- File sospetto: select «Potenziamento Offensivo» in `src/components/desktop/InventorModal.tsx` (o dove sono elencati i tipi di danno)
- Gravità: bassa
- Fuori lista (una riga l'una, non indagate): «Raggio di invocare runa: 30 ft» (Runefabbro Panoramica) e «Gittata 60 ft» (card Cineticista) con unità inglesi in IT; refuso «Ur-, Runa Diacritica dell'Intensita» (manca l'accento: Intensità) nel select del repertorio.

### R5 — «Legno Crepuscolare» in armature di legno, armi, scudi, /browse (1440x900)
- Esito: OK
- Passi: 1) `qa-guer`: Difesa → Equipaggia armatura → «Armatura di Rattan» (Regala) → «Opzioni armatura»: select materiale; scelta di Legno Crepuscolare e «Regala»; riapertura; 2) materiale legacy `darkwood` scritto a mano in `customization.material` dell'armatura, ricarico la scheda e riapro; 3) «Opzioni scudo» (Scudo di Legno); 4) Armi → «Arco Corto» (Regala) → «Opzioni arma»; 5) `/browse/equipment`: ricerca «Legname» / «Crepuscolare», dettaglio.
- Atteso / osservato: select armatura (21 voci) con «Legno Crepuscolare (Liv. 11, 1400 mo)», nessun Darkwood/Mitral legacy nell'elenco, nessun «Duskwood»; salvato `customization.material = "duskwood"` e alla riapertura il select mostra «Legno Crepuscolare (Liv. 11, 1400 mo)»; con `darkwood` salvato il select mostra «Legno Scuro (Liv. 3, 40 mo)» e lo tiene in elenco (22 voci, builder invariant); scudo e arma: stessa etichetta «Legno Crepuscolare (Liv. 11, 1400 mo)» (21 voci), senza Darkwood/Mithral; `/browse/equipment`: «Ramo / Legname / Violino di Legno Crepuscolare…» con sottotitolo inglese (nome EN mostrato sotto, come per tutte le voci), descrizione italiana «Il legno crepuscolare è un legno molto leggero…» e tabella «Oggetti in Legno Crepuscolare», nessun «duskwood» nel testo del dettaglio.
- Screenshot: shots/r5-armor-options.png, shots/r5-reopen-duskwood.png, shots/r5-legacy-darkwood.png, shots/r5-weapon-options.png, shots/r5-browse-legname.png
- File sospetto: n.d.
- Gravità: —

### R6 — B029: emulazione stampa della scheda (1440x900)
- Esito: OK (nota cosmetica)
- Passi: 1) `qa-guer` (tab Armi, la sola visibile in stampa perché `.character-tabs` è nascosto); 2) `page.emulateMedia({media:'print'})`; 3) per ogni nodo di testo visibile calcolo del contrasto fra colore del testo e primo sfondo opaco degli antenati, prima (schermo) e dopo (stampa); 4) screenshot e zoom sugli indicatori.
- Atteso / osservato: testo nero su bianco, indicatori visibili / `body` rgb(0,0,0) su rgb(255,255,255); 297 nodi di testo, 0 con contrasto < 3 (a schermo 316 nodi, 0); screenshot: titolo e statistiche, caselle Punti Eroe (1 piena, 2 vuote), barra PF nera, riquadri T/E/M/L e card armi leggibili.
- Nota (cosmetica): nei riquadri di competenza T/E/M/L in stampa gli stati `.prof-badge.active` si distinguono solo per il bordo arancione contro grigio (sfondo trasparente, testo nero uguale per tutti): su stampante in bianco e nero la differenza è debole. Suggerimento: grassetto o riempimento per l'attivo.
- Screenshot: shots/r6-print-sheet.png, shots/r6-print-prof.png
- File sospetto: `src/styles/index.css` (`@media print`) / stile `.prof-badge` in stampa
- Gravità: cosmetica

### R7 — B032: righe «Concessi da oggetti investiti» a 1280x800
- Esito: non riprodotto (con gli oggetti provati)
- Passi: 1) `qa-guer-item` (Guerriero L6, nessun incantesimo di classe) e `qa-mago-item` (Mago L5) con «Passage Charm» (Oscurità) e «Primeval Mistletoe» (Arma Runica, Corpo Runico, Unione con le Piante) indossati e investiti; 2) tab Incantesimi → sottotab «Incantesimi innati»; 3) lettura della sezione «Concessi da oggetti investiti» e della striscia statistiche.
- Atteso / osservato: righe con le statistiche dell'intestazione al posto di quelle dell'oggetto (B032) / nessuna riga mostra CD o attacco (solo nome · oggetto, durata, gittata, area, usi 1/1, «Lancia»). Guerriero: la striscia innati mostra «CD 18 · Attacco +8 · Car +0 | Prof +2 | Liv. +6 | Oggetto +0» (valori dell'intestazione, coerenti con la formula; nessuna riga li ripete); Mago: nessuna striscia innati (le statistiche sono quelle della classe). Nessun overflow orizzontale a 1280 (scrollWidth 1280). Gli oggetti elencati in `spellGrantingItemsFixed.ts` non hanno incantesimi con tiro salvezza/attacco (Oscurità non ha CD), quindi la divergenza dichiarata dal registro (dati senza CD strutturata) non si vede in questi casi; il caso reale richiede un oggetto con incantesimo a CD (non presente fra quelli seminabili qui).
- Screenshot: shots/r7-qa-guer.png, shots/r7-qa-mago.png
- File sospetto: `src/components/desktop/SpellsPanel.tsx` (righe ~1977-2005 striscia, ~2120-2175 righe oggetto; il tiro usa `rollSpellDC` dell'intestazione)
- Gravità: —
- Fuori lista: il nome dell'oggetto resta inglese nelle righe («Oscurità · Passage Charm», «Primeval Mistletoe»): se esiste un nome italiano in `equipment.it.json` non è usato (`itemNameIt` assente per questi id); unità «ft» nelle colonne gittata/area.

### R8 — «ACTIONS» in inglese nei tab incantesimi (1024 e 1440) e durezza Dragon Shield in /browse
- Esito: OK
- Passi: 1) `qa-mago` (IT) a 1024x800 e 1440x800, tab Incantesimi, sottotab Mago / Incantesimi di focalizzazione / Rituali / Incantesimi innati: ricerca di «ACTIONS» nel testo visibile, negli attributi `data-label`/`title`/`aria-label`/`placeholder` e nel `content` di `::before`/`::after`; 2) `/browse/equipment` a 1440: «Dragon Shield» → dettaglio. Valore atteso dal JSON Foundry (`src/data/pf2e/equipment/dragon-shield.json`): `system.hardness` 5 + `system.runes.reinforcing` 3 = 8, e la descrizione dice «Hardness 8, HP 84, BT 42».
- Atteso / osservato: nessun «ACTIONS» / nessuna occorrenza in nessun posto e in nessuna sottotab; intestazione colonne «INCANTESIMO | AZIONI | GITTATA | DANNI» a 1024 e «INCANTESIMO | AZIONI | DURATA | GITTATA | DANNI | AREA» a 1440. `/browse` mostra «Scudo di Drago · Livello 13 · Bonus CA +2 · **Durezza: 8**» e la descrizione italiana «(Durezza 8, PF 84, SR 42)»: coerente col dato.
- Screenshot: shots/r8-spells-1024.png, shots/r8-spells-1440.png, shots/r8-dragon-shield.png
- File sospetto: n.d.
- Gravità: —

## Console
Nessun errore nuovo in tutta la sessione (sheet, modali, browse, stampa). Solo il rumore noto: warning `[proficiency] <Classe>: weapon:… reaches … at level …` dei validatori in dev e il `meta apple-mobile-web-app-capable` deprecato.

## Sintesi esito
- OK: R1 (B425), R3, R4 (sui punti del brief), R5, R6 (B029), R8; R7 (B032) non riprodotto.
- **KO**: R2 — tab sticky del Cineticista a 375 non resta in cima (regressione di CR12: `.kineticist-modal-content` con `overflow-y: auto` intercetta lo sticky; proposta `overflow: visible` nel blocco mobile). Gravità bassa.
- **KO nuovo (bassa)**: R4 — select «Potenziamento Offensivo» dell'Inventore con tipi di danno in inglese (`cold, fire, electricity, bludgeoning, slashing, piercing, acid`).

## Anomalie fuori lista (una riga l'una, non indagate)
- Runefabbro, Panoramica: «Raggio di invocare runa: 30 ft»; card Cineticista «Gittata 60 ft»; Incantesimi innati «120 ft» / «esplosione di 20 ft»: unità in piedi in UI italiana (il resto dell'app usa i metri in alcuni testi: incoerenza nota?).
- Select repertorio Runefabbro: «Ur-, Runa Diacritica dell'Intensita» senza accento.
- Righe «Concessi da oggetti investiti»: nome oggetto non tradotto («Passage Charm», «Primeval Mistletoe»).
- Modali di classe a 1440x900: il bordo basso dello scroller interno (max-height 70vh/600px) supera quello di `.modal-content` (183→813 contro 167→732), quindi compare anche lo scroll del contenitore (probabilmente preesistente).
- Seed: nel Piano la riga «VANTAGGIO DEL CACCIATORE» resta «Scelta richiesta» con `classSpecializationId: edge_flurry` messo a mano (non è un difetto dell'app).

## Non verificato
- R2: Mago e Inventore non hanno strip sticky, quindi lo sticky è provato solo sul Cineticista; non provato il modale a 360 px.
- R3: Prede attive provate solo con `rangerHuntPrey` seminato (la riga dipende da quel campo, che il Ranger reale ottiene usando Cacciare la Preda).
- R4: «1 danno» provato a L2 con innovazione seminata; la creazione dall'interfaccia della Dedizione/innovazione non è stata percorsa.
- R5: l'acquisto («Compra») con costo del materiale non provato (usato «Regala»).
- R6: solo la tab Armi (le altre tab sono nascoste in stampa); nessuna stampa reale su carta.
- R7: nessun oggetto con incantesimo a CD/attacco disponibile fra quelli seminabili; la divergenza di B032 non è esclusa per oggetti diversi.
- Non provato il tema chiaro e nessun altro viewport oltre ai richiesti.

## Chiusura
Dev server su 5183 avviato da questa sessione, fermato a fine lavoro; Chromium chiuso a ogni script (`done()`).
