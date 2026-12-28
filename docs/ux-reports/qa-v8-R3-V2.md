# QA v8 R3-V2 — verifica fix mobile (solo report)

Build: `dist-v8b` (produzione) servita con `vite preview` porta 5611. Playwright, un solo Chromium headless, `serviceWorkers: 'block'`, touch + mobile emulation, deviceScaleFactor 2.
Viewport: 390x844 e 360x640, IT ed EN (EN solo dove indicato). Personaggi: Horatio (Investigatore L6/L10/L20 da `horatio.json`), cloni di Horatio con classe cambiata (Ranger, Mago, Taumaturgo, L20) e un Guerriero creato da zero con la UI mobile fino al livello 3.
Script e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\97b204cf-da54-4134-aa3a-642d2c2e95e8\scratchpad\` (script `e3/e5/b1/t1/f2/f3/c4/g1.mjs`, immagini in `...\scratchpad\out\`).

## Conteggi: HIGH 0 — MEDIUM 4 — LOW 7

Console: 0 errori in tutte le sessioni (escluso "Service worker registration failed", dovuto al blocco SW) tranne il caso LOW-5 (URL `/browse` con categoria inesistente).

## Esito per punto richiesto

| # | Punto | Esito |
|---|---|---|
| 1 | Picker talenti mobile con "Filtri" | **Parziale**: titolo e footer a una riga OK, lista più lunga OK a 390x844; difetti MEDIUM-1 e MEDIUM-2 |
| 2 | `/browse` mobile | **OK** per talenti/incantesimi/equipaggiamento/azioni/condizioni/retaggi/divinità; **difetto** su stirpi/classi/background (MEDIUM-3) |
| 3 | Tatuaggi Arcani e simili in IT | **OK** (un'eccezione LOW-2) |
| 4 | Nav in basso e tap target | **OK** |
| 5 | Maestria con le Armi / Esperienza / Taumaturgo IT | **OK** |
| 6 | Scheda mobile generale | **OK** (creazione L1→L3, tab, riposo, dadi, livello su/giù); note LOW |

## Dettaglio per punto

### 1) Picker talenti (390x844 e 360x640, IT; 390 EN)
OK:
- Footer `Annulla / Svuota / Seleziona` su una sola riga (3 pulsanti, 44px) in tutti gli slot testati (classe, stirpe, abilità, archetipo gratuito, generale, libero, retaggio), IT 390 e 360, EN 390.
- Titolo: "Talento di classe", "Talento di stirpe", "Talenti" ecc., un titolo per slot; a 360 il titolo va su 2 righe (accettabile).
- Con "Filtri" aperto a 390x844 la lista mostra 6–10 righe intere (slot classe: 6, stirpe: 6–10, abilità: 7). Prima (R2-C) ~1 riga.
- Filtri categoria in IT (picker retaggio, unico che mostra `category-filters`): "Tutti / Stirpe / Classe / Abilità / Generale" localizzati; etichetta categoria nelle righe ("Classe", "Stirpe", "Generale", "Abilità") localizzata. In EN "All / Ancestry / Class / Skill / General".
- "Nascondi non disponibili": casella 24x24, riga cliccabile 350x36. Raggiungibile (scroll interno del pannello filtri), vedi MEDIUM-2 sulla visibilità.
- Link "Regole" nel dettaglio: 76x36 (IT) / 65x36 (EN), prima 52x20.

#### MEDIUM-1 — Footer a due righe quando compare "Rimuovi" (IT)
- Passi: IT, 390x844 o 360x640, scheda Horatio, aprire "Talento di stirpe" (o un altro slot già occupato), toccare la riga del talento già scelto ("Già selezionato").
- Atteso: Annulla / Svuota / Rimuovi / Seleziona su una riga (o comunque ordinati, 3 pulsanti d'azione a riga).
- Osservato: 4 pulsanti; "Seleziona" va a capo sulla seconda riga (y 736 e 788 a 390; 532 e 584 a 360); in EN i 4 pulsanti stanno su una riga (390). Screenshot: `...\scratchpad\out\e3-it-390-1-open-sel.png`, `e5-it-360x640-0-owned.png`.

#### MEDIUM-2 — Pannello Filtri troncato con scroll interno senza indizio; molto poco spazio a 360x640
- Passi: IT 360x640, slot "Talento di classe", toccare "Filtri".
- Osservato: il pannello filtri ha altezza massima e scorre internamente (`scrollHeight` > `clientHeight`): il secondo menu è tagliato e "Nascondi non disponibili" non è visibile senza scorrere dentro il pannello (nessun indicatore). La lista mostra ~2 righe intere + una parziale; il pannello dettaglio vuoto ("Seleziona un talento per vedere i dettagli") occupa ~140px a 360x640 (~260px a 390x844) prima di selezionare un talento. A 390x844 slot abilità e picker retaggio (che ha anche due righe di chip categoria) il terzo select / la casella sono tagliati allo stesso modo.
- Atteso: opzione "Nascondi non disponibili" raggiungibile senza intuire lo scroll interno, e più spazio alla lista (es. placeholder dettaglio compatto).
- Nota su R5b: il segnalato "Nascondi non disponibili resta tagliato in basso nel pannello filtri" è un difetto reale ma parziale: la casella è raggiungibile con scroll interno (verificato con `scrollIntoView`, non con gesto touch reale), è il design del pannello a limitare l'altezza.
- Screenshot: `e5-it-360x640-0-open.png`, `e3-it-390-3-open.png`, `e4-it-390-f.png`.

### 2) `/browse` mobile (390x844 e 360x640 IT, 390 EN)
OK: striscia categorie con scroll orizzontale (`overflow-x:auto`, ~1184px di contenuto in 358px), chip 46px di altezza non spezzati, chip attivo portato quasi al centro (scarto 0–31px dal centro, per i primi/ultimi chip il limite dello scroll impedisce di centrare), righe 56px senza overflow né testo clippato (talenti: nome troncato con "…" + sottotitolo inglese leggibile), massimo 3 tag per riga, 0 overflow orizzontale di pagina in tutte le categorie, IT/EN/360. Nessun errore console.

#### MEDIUM-3 — Stirpi / Classi / Background su mobile: layout a due pannelli con colonna destra vuota e tag tagliati
- Passi: 390x844, `/browse/classes` (idem `/browse/ancestries`, `/browse/backgrounds`).
- Atteso: lista a tutta larghezza come per talenti/incantesimi.
- Osservato: la lista occupa ~45% della larghezza, il resto è un pannello dettaglio vuoto (nessun testo finché non si seleziona); nelle righe i badge sono tagliati ("HP 8" a capo, "ARC…" tagliato, "REL…" nei background). 29 classi: 7 righe con elementi oltre il bordo a 390, 13 a 360; background: 14/15 righe.
- Screenshot: `b1-it-390-classes.png`, `b1-it-390-backgrounds.png`.

### 3) Tatuaggi Arcani e altri (IT)
OK: opzioni con nomi di incantesimo localizzati, non slug:
- Tatuaggi Arcani: Scudo, Liana Aggrovigliante, Stordimento, Arco Elettrico, Suono Spettrale, Distorsione del Vuoto, Sigillo.
- Sputo di Drago: Spruzzo Acido, Arco Elettrico, Accensione, Raggio di Gelo.
- Scoperta Parallela (Psichico): Stordimento, Individuazione del Magico, Parvenza, Morso Gelido, Guida, Accensione, Messaggio, Dardo di Fase, Scudo, Mano/Proiettile Telecinetico, Passo Deformante.
- Magia Celeste / Infernale / Metodica (Nefilim): nomi italiani (Mente Lucida, Luce Eterna, … / Mascherare la Magia, … / Serratura, Riparazione, …).
- EN: nomi inglesi coerenti (Shield, Tangle Vine, Daze…). Non verificato "Born of Elements" (Yaoguai): non ho costruito il personaggio Yaoguai.
- Screenshot: `t2-it-tat.png`, `t1-it-*.png`.

#### LOW-2 — "Produce Flame" non tradotto
- Nelle opzioni di Sputo di Drago (IT) l'incantesimo "Produce Flame" resta in inglese (nessuna voce in `spells.it.json`/`translations.ts`).

### 4) Nav mobile e tap target
OK:
- Barra in basso (`/browse/*`): 6 voci da 57–62px × 57px, "Personaggi" su una riga a 390 e 360 (IT), "Characters" su una riga (EN 360); solo "Sessione remota"/"Pannello GM" vanno a capo, ma a parole intere (nessuna parola spezzata). Altezza barra 72px.
- Nessun tap target <44px in nessuno dei 10 tab della scheda (Horatio L10, IT 390): i checkbox situazionali sono riga 340–344px × 44–102px (glifo 22px, riga cliccabile). "Regole" 36px di altezza, casella "Nascondi" 24px con riga 36px (≥36, <44).

#### MEDIUM-4 — `/characters` su mobile: nessun margine laterale, header schiacciato
- Passi: 390x844 o 360x640, aprire `/characters` con 3 personaggi.
- Atteso: gutter laterale come le altre pagine.
- Osservato: la pagina usa il layout `app-fullscreen` con `padding:0`: "Indietro" a x=0, titolo "I miei personaggi" compresso accanto al pulsante su 2 righe, pulsanti "Accedi con Google"/"+ Nuovo personaggio" e le card attaccati ai bordi (il pulsante cestino quasi a filo schermo). Nessuna barra di navigazione inferiore su `/` e `/characters` (probabile scelta di layout; non segnalato come difetto). Non verificato se preesistente a questa build.
- Screenshot: `n1-it-390-_characters.png`, `n1-it-360-_characters.png`.

### 5) Maestria con le Armi, Esperienza, Taumaturgo (IT, 390x844, personaggi L20)
OK (cloni di Horatio con classe cambiata):
- Investigatore, "Maestria con le Armi": una riga con la lista classi ("Campione, Investigatore, Magus, Ranger, Runefabbro, Spadaccino, Taumaturgo") e un solo paragrafo generico; **nessun** paragrafo di altre classi. Ranger e Taumaturgo mostrano lo stesso testo.
- Mago, "Esperienza in Riflessi": solo "Hai sviluppato un talento per schivare il pericolo…", nessun paragrafo Guardiano.
- Ranger, "Esperienza con le Armature Medie": solo il paragrafo proprio, nessun paragrafo Inventore.
- Taumaturgo: modale "Primo Implemento ed Esoterica" con implementi in italiano (Amuleto, Campana, Calice, Lanterna, Specchio, Regalia, Scudo, Tomo, Bacchetta, Arma) e testo italiano; tab "Implementi" della modale di gestione in italiano (Implementi posseduti, Aggiungi implemento, Amuleto…); "Potenziamento/Adepto/Paragone dell'Implemento", "Secondo/Terzo Implemento" in italiano. 0 overflow orizzontale nelle modali e nei tab testati.
- Non verificato in EN né a 360x640 (solo 390 IT).

### 6) Scheda mobile generale
OK:
- Creazione da zero (390x844 IT): Stirpe Umano, retaggio Umano Versatile, background Accolito, classe Guerriero, incrementi, abilità, lingue, talenti di stirpe/classe/abilità/generale/retaggio, scelte dei talenti (Acume Astuto, Abilità Naturale, Addestramento Generale…), aumenti di abilità. Il personaggio risulta di livello 3 salvato in `localStorage` (`pf2e-characters`) con 35 voci in `feats` (lo script ha riempito anche gli slot dei livelli successivi, vedi LOW-6). 0 errori console.
- Tab (Creazione, Difesa, Attacco, Equipaggiamento, Abilità, Talenti, Azioni, Iniziativa, Profilo; 390 IT e 360 EN): 0 overflow orizzontale, contenuto presente.
- Dadi: toccando il tiro di Acrobazia si apre il pannello dado 3D con risultato ("Totale 27 = 18 + 9"), si chiude con la × (44x44). 
- Pannello PF (44px target), "Riposo e recupero": Riposo breve/lungo, Curare ferite, testo italiano/inglese corretto.
- Builder-mode: livello 3→2→3: `feats` invariato (35 → 35 → 35), nessuna scelta persa.

## LOW

- **LOW-1** — Titolo picker retaggio: "Scegli il tuo talento di eredità" (3 righe a 390) mentre altrove si dice "Retaggio" ("Talento di retaggio"); in EN "Choose Your Heritage Feat".
- **LOW-2** — "Produce Flame" non tradotto in Sputo di Drago (vedi punto 3).
- **LOW-3** — Stringhe inglesi residue in IT: stirpe "Bugbear"; retaggi "Battle-Trained Human (BB)" e "Warden Human (BB)"; chip categoria "Background" nel browser; tab "Hunter's Edge" nella modale del Ranger (corpi dei tab Hunter's Edge/Compagno/Talenti vuoti nel mio Ranger sintetico: non verificato se è atteso).
- **LOW-4** — Escape non chiude il dialogo "Gestisci punti ferita" (si chiude con ×); coerente con il segnalato per i dettagli in R2-B/R2-C.
- **LOW-5** — `/browse/<categoria inesistente>` (es. `/browse/traits`) resta su "Caricamento..." e genera 2 errori console `TypeError: Cannot read properties of undefined (reading 'items')` (BrowsePage).
- **LOW-6** — Su mobile, con personaggio di livello 1, gli slot dei livelli successivi (fino al 20) sono cliccabili e compilabili (apre i modali e salva); su desktop R2-C/R2-B risultano non cliccabili finché non si alza il livello. Da decidere se voluto (builder-mode).
- **LOW-7** — Slot "Abilità Naturale — Addestramento abilità 1/2" mostrano ancora "Lore: T2/T3" (già segnalato in R2-C).

## NON verificato
- Born of Elements (Yaoguai) e Fiendish/Celestial/Methodical Magic costruiti con feat inseriti via JSON (clone di Horatio L10), non scelti da UI.
- Ranger, Mago e Taumaturgo sono cloni di Horatio con `classId` cambiato (non creati da zero); Taumaturgo senza implementi scelti.
- Punto 5 in EN e a 360x640; Taumaturgo/Mago/Ranger in EN.
- Creazione PG in EN e a 360x640; creazione di altre classi (Mago, Investigatore); scelta incantesimi di un incantatore.
- Scroll interno del pannello Filtri con gesto touch reale (usato `scrollIntoView`).
- Centratura esatta del chip attivo (scarto misurato 0–31px).
- Dadi: solo verificato l'apertura/chiusura del pannello e il totale; nessun tiro con vantaggio o danno.
- Tabelle larghe nelle modali dei privilegi.

Server `vite preview` (porta 5611) fermato; nessun file del repo modificato oltre a questo report.
