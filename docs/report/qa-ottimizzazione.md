# QA fase Ottimizzazione (report)

- Sessione: agente QA delegato, solo report, nessun fix. Branch `lavoro/ottimizzazione`, worktree del coordinatore.
- Dev server: porta 5190 (P1-P6, P8), fermato a fine uso; per P7 build di produzione + `vite preview` sulla 5191. Chromium 1248, Playwright 1.64.1, un solo browser alla volta. Lingua IT (EN dove indicato).
- PG: `utente-taren-voss-kineticist-L5` (L5 originale e derivato `taren-L12`, livello portato a 12 nello scratchpad) e `utente-test1-investigator-L5` (derivato `inv-L10`), seminati con `seed()`. Entrambi hanno il piano compilato fino al 20 (talenti a quasi tutti i livelli).
- Screenshot: `docs/report/qa-ottimizzazione/`.
- Console: i warning `[proficiency] …` sono rumore noto e filtrati; in tutti i percorsi 1-6 e 8 nessun altro `console.error`/`pageerror`.

## P1 — Apertura `/sheet/<id>` desktop 1440 (Taren L5, Taren L12, Test 1 L10)
- Esito: OK
- Passi: 1) Seed del PG, `goto /sheet/<id>` a 1440x900. 2) Attesa della scomparsa di «Caricamento», lettura di testata/piano/tab. 3) Log console/pageerror.
- Atteso / osservato: scheda completa (testata con livello, PF, abilità, tab Armi/Impulsi/Difesa/Equipaggiamento/…/Note, piano livelli, effetti situazionali) in tutti e tre i PG. Nessun errore in console né pageerror. Tempo fino alla scheda visibile (dev server, indicativo): Taren L5 7,9 s (primo avvio, freddo), Taren L12 11,3 s, Test 1 L10 11,6 s (tutto compreso il caricamento dei dati in dev).
- Screenshot: p1-taren5.png, p1-taren12.png, p1-inv10.png
- File sospetto: n.d.
- Gravità: n.d.

## P2 — Apertura `/sheet/<id>` mobile 375
- Esito: OK
- Passi: 1) Stessi tre PG a 375x812 touch. 2) Clic su tutti i tab principali (CREAZIONE, DIFESA, ATTACCO, EQUIPAGGIAMENTO, ABILITÀ, INCANTESIMI, TALENTI, AZIONI). 3) Misura `scrollWidth - innerWidth`.
- Atteso / osservato: nessun errore; ogni tab mostra contenuto (testo 764-5800 caratteri), overflow orizzontale 0 in tutti i tab, per tutti e tre i PG. Tempo fino alla scheda: 4,1 / 7,9 / 8,8 s (indicativo).
- Screenshot: p2-taren5.png, p2-taren12.png, p2-inv10.png (e `-tabs`)
- File sospetto: n.d.
- Gravità: n.d.

## P3 — Livello +1 e −1 (coerenza di piano e liste)
- Esito: OK
- Passi: 1) Taren L12 e Test 1 L10: istantanea A = (testo di tutte le righe del piano + testo di tutta la pagina fuori dal piano: PF, abilità, TS, CA, ecc.) e liste offerte dai selettori di 4 slot (Taren: Talento di classe#3 [18 voci], generale#1 [232], abilità#1 [162], stirpe#1 [39]; Test 1: classe#2 [23], generale#1 [232], abilità#1 [157]). 2) +1 (istantanea B + liste), 3) −1 sul livello di partenza (C), 4) −1 ancora (D), 5) di nuovo +1 (E).
- Atteso / osservato: A = C = E identici, byte per byte, per entrambi i PG (piano, PF/abilità/TS e liste dei selettori). Le liste restano uguali anche a L±1 per lo stesso slot (stesso livello → stesse voci). Il numero dei talenti salvati resta invariato (56 e 55: nessun talento perso al giro). Differenze a L±1 solo quelle attese: Test 1 a L11 compare «LINGUE 9 / Non selezionato» (nuovo slot lingua per Int) e a L9 le due scelte richieste «Studioso di Bestiari» / «Offuscamento Magistrale» non sono segnate «Scelta richiesta» (talenti di livello 10); per Taren il piano a L13 e L11 coincide con quello a L12.
- Screenshot: p3-taren12-plus1.png, p3-taren12-back.png, p3-inv10-plus1.png, p3-inv10-back.png
- File sospetto: n.d.
- Gravità: n.d.
- Nota (fuori lista, non indagata): Test 1 a L10 ha due scelte aperte «Scelta richiesta» già nel fixture (Studioso di Bestiari, Offuscamento Magistrale).

## P4 — Vista Plan: selettore di un talento a livello futuro
- Esito: OK
- Passi: 1) Taren L5 (piano fino al 20). 2) Apro 3 slot di livello futuro (generale#3 = L11, di classe#5, di abilità#3). 3) Cerca «Robustezza» / «Fulmin» / «Medicina»; filtro assurdo; svuoto il filtro.
- Atteso / osservato: elenchi popolati (260 / 25 / 214 voci). Filtro «Robustezza» → 1 voce; «Fulmin» → «Scatto Fulmineo»; «Medicina» → 4 voci tutte con «Medicina». Filtro «zzzzqq» → 0, campo vuoto → torna all'elenco completo.
- Screenshot: p4-selettore-filtro.png
- File sospetto: n.d.
- Gravità: n.d.

## P5 — Descrizioni in /browse (IT ed EN)
- Esito: OK
- Passi: 1) `/browse/feats`, `/browse/spells`, `/browse/equipment` in IT e poi in EN. 2) Prima 2 voci per categoria cercate per nome (Robustezza, Scatto Fulmineo, Palla di Fuoco, Cura, Corda; EN Toughness, Heal, Healing Potion, Rope…). 3) Poi scansione larga: 10 parole di ricerca per categoria e lingua, prime 3 voci di ciascuna (165 modali totali) con ricerca di `@UUID|@Damage|@Check|@Template|@Localize|[[ ]]|&lt;|&amp;|&nbsp;|tag HTML|{{` nel testo e nell'HTML.
- Atteso / osservato: nessun marcatore grezzo in nessuna delle 165 voci (IT 82, EN 83). Nessuna descrizione vuota o sotto le 12 parole. In IT le descrizioni sono in italiano (parole inglesi trovate: 0-2 per voce, solo termini comuni); in EN testo inglese. Esempio IT «Robustezza: Il tuo corpo può sopportare più punizioni…», EN «Toughness: Your body can withstand…». Misure IT usano i metri (es. «Raggio: 150 m», «15 m di corda»).
- Note minori (non regressioni note): «Lancio: 2» (IT) / «Cast: 2» (EN) senza l'unità «azioni» su Palla di Fuoco; «Prezzo: 0.5 mo, Ingombro: 0.1» con il punto decimale in IT; ricerca IT «Pozione di Guarigione» non dà risultati nell'equipaggiamento (i nomi IT sono altri); un refuso nella traduzione IT di Scatto Fulmineo («in un linea»).
- Screenshot: p5-it-feats.png, p5-it-spells.png, p5-it-equipment.png, p5-en-feats.png, p5-en-spells.png, p5-en-equipment.png
- File sospetto: n.d. (le note minori sono di contenuto/traduzioni: `src/data/translations.ts` / dati `src/data/i18n/*.it.json`)
- Gravità: cosmetica

## P6 — Descrizioni nella scheda (talento, incantesimo, privilegio di classe)
- Esito: OK
- Passi: 1) Taren L12: riga «Aura Cinetica» del piano (privilegio di classe) IT/EN. 2) Tab Talenti → «Sfoglia talenti», 3 voci (Affinità con le Aberrazioni, Vista Acuta, Manipolazione Abile; EN Aberration Kinship, Acute Vision, Adroit Manipulation), IT/EN. 3) Test 1 L10: tab Incantesimi → «+ Aggiungi incantesimo», dettaglio di Spruzzo Acido ed Esplosione Caustica, IT/EN.
- Atteso / osservato: privilegio IT «Aura Cinetica: Attraverso il tuo portale cinetico, gli elementi fluiscono da un piano elementale…» (624 car.), EN «Kinetic Aura: Through your kinetic gate…»; talenti con descrizione completa e prerequisiti (IT/EN), incantesimi con tratti, gittata, danni, descrizione e potenziamenti (IT «Lanci un grumo di acido…», EN «You splash a glob of acid…»). Nessun marcatore grezzo (`@UUID`, `@Damage`, tag HTML, entità) in nessuno. Console senza errori.
- Nota minore: nella descrizione EN di Aura Cinetica «floatin snowflakes» e «colorful wicks of flame stars of raw metal» sono refusi/punteggiatura mancante del testo dati (fonte Foundry, non dell'ottimizzazione).
- Screenshot: p6-it-privilegio.png, p6-en-privilegio.png, p6-it-talento-dettaglio.png, p6-en-talento-dettaglio.png, p6-it-incantesimo-dettaglio.png, p6-en-incantesimo-dettaglio.png
- File sospetto: n.d.
- Gravità: n.d.

## P7 — Build di produzione con font Google bloccati / con rete normale
- Esito: OK
- Passi: 1) `npm run build` (ok), `vite preview` sulla 5191. 2) Profilo nuovo con `page.route` che fa abort di `fonts.googleapis.com` e `fonts.gstatic.com`: apertura home e `/sheet/<id>` (Taren L12). 3) Profilo nuovo con rete normale: stesse aperture e lettura di `document.fonts`.
- Atteso / osservato: blocco font: home visibile in 1,7 s, scheda completa in 4,4 s (font di sistema; `body` usa Inter con fallback `-apple-system, Segoe UI, system-ui`; i titoli passano a un serif di sistema), unico errore = la richiesta del CSS dei font (`net::ERR_FAILED` su `fonts.googleapis.com/css2?family=Cinzel…`), nessun altro errore/pageerror. Il `<link>` dei font resta `media="print"` (l'`onload` non scatta: nessun blocco del render). Rete normale: home 1,8 s, scheda 4,3 s, nessun errore, `<link>` con `media="all"`, `document.fonts` con 34 facce Cinzel/Inter definite; risultano caricate (status `loaded`) Cinzel 600, Inter 400/500/600 (sottoinsiemi unicode-range usati dalla pagina); Cinzel 700 ancora non caricato sulla scheda perché non usato lì (`check('700 16px Cinzel')` = false).
- Nota: nella lettura di `document.fonts` il conteggio «loaded» con regex `loaded` include per errore `unloaded` (34): i caricati reali sono quelli sopra.
- Screenshot: p7-home-blocco.png, p7-sheet-blocco.png, p7-home-rete.png, p7-sheet-rete.png
- File sospetto: n.d.
- Gravità: n.d.
- File del repo dopo la build: `public/assets/themes/default/*.json` NON modificati; `docs/audit/archetype-testmatrix.md` risultava modificato già prima dell'inizio della sessione (stato iniziale di git) e non l'ho toccato; nessuna nuova modifica ai file tracciati (solo `docs/HANDOFF.md`, anch'esso già modificato all'inizio, e i nuovi file di report).

## P8 — Modifica di un dato usato dal piano (talento sostituito)
- Esito: OK
- Passi: 1) Taren L12 (Robustezza al L3, PF 176, velocità 9 m). 2) Slot Talento generale (L3): scelgo «Piè Veloce» (sostituisce Robustezza). 3) Poi «Competenza nelle Armature» (aggiunge una scelta). 4) Poi di nuovo «Robustezza». Letti a ogni passo PF, velocità, riga dello slot, tutte le righe del piano.
- Atteso / osservato: passo 2: PF 164 (−12 = il livello, niente più Robustezza), velocità 10,5 m (Piè Veloce), riga «Talento generale / Piè Veloce». Passo 3: velocità torna 9 m, compare «COMPETENZA NELLE ARMATURE — SCELTA / Seleziona… / Scelta richiesta» e sparisce «Piè Veloce»; PF 164. Passo 4: PF 176, velocità 9 m, righe del piano identiche a quelle iniziali (confronto totale = true, nessuna riga vecchia residua né scelta orfana).
- Screenshot: p8-acume.png (passo 3), p8-ripristino.png
- File sospetto: n.d.
- Gravità: n.d.
- Nota (fuori lista): «Svuota» su uno slot di talento generale rimuove tutti e 5 i talenti generali a ogni livello, con avviso in un `confirm` («Svuota non libera solo questo slot: rimuove tutti i 5 talenti di questo tipo, a ogni livello»): il PG ha perso tutti i generali. Comportamento dichiarato dall'app, riportato perché può sorprendere; non legato all'ottimizzazione. Nella scelta «Competenza nelle Armature» le opzioni sono «Medium Short» (in inglese nella UI IT; non indagato).

## Non verificato
- Confronto di prestazioni prima/dopo i lotti: nessun baseline misurato, i tempi sono solo indicativi (dev server, primo avvio freddo, macchina condivisa).
- Equivalenza del piano scelte con la versione pre-memo (lotto B) non confrontata direttamente: verificata solo la coerenza interna (stato dopo +1/−1 uguale a quello iniziale) su due PG.
- Cambio di livello su altre classi/archetipi con piano diverso da Cineticista e Investigatore.
- Descrizioni di tutte le voci dei dati (controllate 165 + 12 voci a campione, non l'intero set).
- Mobile per P3-P6 e P8 (solo desktop 1440).
- P7: nessuna misura di prestazioni comparata (FCP/LCP) con e senza il caricamento non bloccante; solo desktop, Service Worker non ispezionato.

## Lezione nuova / Candidato strumento
- Candidato hook: `import … from 'C:/…/scripts/qa/lib.mjs'` (ERR_UNSUPPORTED_ESM_URL_SCHEME; lezione già in `dev-server-browser.md`) → `file:///C:/Percorso%20con%20spazi/…/lib.mjs`. Ripetuto anche `sed -i` su un file dello scratchpad (bloccato dall'hook) → Edit. Non ho scritto lezioni nei file: le righe sotto vanno aggiunte dal coordinatore.
- Lezione nuova (da aggiungere in `docs/lezioni/qa-browser-5.md`; nessuna riga scritta da me) — nel picker dei talenti le voci già prese hanno classe `already-owned` e `prereq-unmet`: «Seleziona» resta disabilitato e `click` va in timeout a 30 s; scegli con `.browser-item:not(.already-owned):not(.prereq-unmet)`.
- Candidato strumento: script QA `scripts/qa/livello-giro.mjs` che fa il giro +1/−1 su un PG seminato e confronta piano, liste dei selettori e statistiche (qui scritto ad hoc in `p3.mjs`): utile per ogni lotto che tocca il ricalcolo.
