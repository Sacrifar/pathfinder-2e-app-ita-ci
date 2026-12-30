# QA-B seguiti (mobile 375x812) — report

> Cartella di lavoro QA-B (script `util2.mjs`, `feat.mjs`, `mkchars.cjs`, PG in `chars/`, screenshot in `shots/`): `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\b54772c9-6ffc-4455-a106-744b89801065\scratchpad\qa\`

- Sessione QA-B, brief di Coord-A. Base: punta 6e98bab0 del worktree del coordinatore (branch `lavoro/seguiti-registro`).
- Dev server: porta **5192** (avviato da QA-B; stato a fine lavoro in fondo). Playwright 1.64.1 da cartella esterna, un solo Chromium.
- Viewport 375x812 (mobile) salvo dove indicato; lingua IT salvo dove indicato. Desktop 1280x800 solo per i controlli rapidi segnalati.
- Personaggi: varianti seminate in `localStorage` derivate da `scripts/qa/fixtures/F-guerriero-monk-dedication-L16.json` (nome/id/classe/livello/talenti cambiati) e `A-guerriero-rune-incorporate-L5.json`; nessun dato nuovo.
- Screenshot nello scratchpad della sessione (`…/scratchpad/qa/shots/`).

---

### P1 — sr4a-metri (barra, Difesa, Armi, Inventore, browser incantesimi)
- Esito: **OK**
- Passi: 1) PG Guerriero L5 (Umano): barra superiore desktop «Velocità 9 m»; tab Difesa desktop e mobile: «Velocità 0 m» è la penalità dell'armatura, non la velocità. 2) Gnomo Sensitivo (velocità 25 ft): barra superiore e tab Difesa desktop «Velocità 7,5 m», sensi «Visione in penombra, Fiuto (impreciso 9 m)»; mobile (tab Profilo) stessi valori. 3) Nano (Dwarf Rock): «Velocità 6 m», «Scurovisione». 4) Tab Armi (desktop) / Attacco (mobile) con arma da lancio: IT «Incremento di gittata 3 m (max 18 m)»; EN (mobile, tab Offense) «Range increment 10 ft (max 60 ft)». 5) Modale Inventore mobile, costrutto (Innovazione Costrutto, livello 8, Prototype + Advanced Companion): «Velocità 7,5 m», nessun tipo di danno in inglese, nessun «ft/feet/piedi» in nessuna tab del modale. 6) Inventore Mortaio Leggero: «Lancio (1 azione, incremento di gittata 36 m): 3d6 contundente, esplosione di 3 m». 7) `/browse/spells` mobile IT, Palla di Fuoco: «Raggio: 150 m», «esplosione di 6 m».
- Atteso / osservato: tutto in metri in IT, in ft in EN / come atteso.
- Nota: la riga «Scurovisione (18 m)» citata nel report SR4a non è riproducibile con la sola Scurovisione (non ha portata nei dati): verificato con un senso a portata reale (Fiuto 9 m). Non è un difetto.
- Screenshot: shots/p1b-m-gnome-difesa.png, shots/p1d-m-Innovazione.png
- File sospetto: n.d.
- Gravità: —

### P2 — sr4c-metri-residui (Custom Pack «(m)», oggetto custom, arma a distanza, Monaco, Esemplare)
- Esito: **OK con 3 note minori** (nessun KO bloccante)
- Passi (mobile 375, IT salvo EN indicato): 1) Custom Pack → Ascendenze → «+ Nuovo»: campo «Velocità (m)» con default «7,5». Digitato «9» → anteprima «Velocità 9 m»; «1,5» e «1.5» → «1,5 m»; campo vuoto, «-», «-3» → anteprima «0 m» e testo del campo NON riscritto (resta «», «-», «-3»); salvato e riaperto con «Modifica»: «9»; salvato nel pack come `speed: 30`; in EN etichetta «Speed (feet)» con valore «30». 2) Effetto «Velocità di movimento» (editor ascendenza): campo «Velocità (m o land)» default «land»; incollati «land», «9», «1,5», «lan», vuoto: sempre accettati e mai riscritti; digitato tasto per tasto «12» e «land» ok. 3) Oggetto personalizzato (Equipaggiamento → «+ Aggiungi equip.» → «+ Crea oggetto personalizzato» → «Aggiungi modificatore»): Tipo «Velocità di movimento» → «Velocità (m)» (default 6); Tipo «Senso» → «Olfatto» → «Portata (m)». In entrambi i campi «1,5», «1.5», «9», vuoto, «-», «-3», «12» restano come digitati. 4) Custom Pack → «+ Arma personalizzata» → Tipo di attacco «Distanza» → «Portata (m)»: tasto per tasto «10», «1,5», «30», «4,5» ok; «301» → «300» (tetto); «-3» → «1,5» (minimo); riempimento con `fill('0,5')` → «1,5». 5) Modale Monaco (tab Posizioni): «Velocità di almeno 6 m», «Passo per 3 m», «+1,5 m», «0,6 m in verticale», «15 m», «9 m», «3 m»: tutto in metri. 6) Modale Esemplare (tab Ikons): «9 m», «4,5 m», «+3 m», «18 m», «6 m», «1,5 m»: tutto in metri, nessun «ft/piedi».
- Atteso / osservato: come atteso. Note:
  - (a) **Monaco, tab Posizioni, IT**: i tag del danno sotto le posizioni sono in inglese («1d8 piercing», «1d8 slashing», «1d6 bludgeoning»…) e il testo della posizione dice «ridotte di 1,5 metri» (altrove «m»). Il tipo di danno è stampato crudo: `src/components/desktop/MonkModal.tsx:218` e `:320` (`{stance.damageDice} {stance.damageType}`). Gravità **bassa** (lingua), fuori dall'obiettivo SR4c ma visibile.
  - (b) Arma a distanza, «Portata (m)»: un «-» isolato resta nel campo anche dopo il blur (cosmetico, verosimilmente ignorato al salvataggio; non verificato).
  - (c) Il campo ha `type=text` senza `min/max` HTML: il tetto/minimo è applicato dal codice, tasto per tasto (digitando «0,5» il primo «0» viene subito portato a «1,5»: per valori < 1,5 non si può scrivere il decimale). Cosmetico.
- Screenshot: shots/p2a-anc-9.png, shots/p2b-mod-scent.png, shots/p2c-arma-range.png, shots/modal-qa-monk-m-it-Posizioni.png
- File sospetto: `src/components/desktop/MonkModal.tsx:218,320` (solo nota a).
- Gravità: bassa

### P3 — sr12-low-ui (nav in basso 360x640 IT/EN, filtro livello del selettore talenti)
- Esito: **OK** (con una differenza rispetto al testo del report SR12, vedi nota)
- Passi: 1) `/browse/feats` a 360x640 e 390x844, IT ed EN: misurati i 6 elementi `.mobile-nav-item` (larghezza 60 px a 360, 62 a 390). «Personaggi» (IT) e «Characters» (EN) su una sola riga, `scrollWidth == clientWidth` (57/57 e 55/55: nessun taglio né ellissi); «Sessione remota» e «Pannello GM» (IT), «Remote session» (EN) vanno a capo su due righe per parole intere; «GM Panel» una riga; Home/Nuovo/Sfoglia invariati. A 390 identico. 2) Guerriero 8 (seminato), scheda mobile → Creazione → Livello 8 → «Talento di classe» → «Filtri» (chiuso di default su mobile: va aperto): tab «Classe» (69): opzioni del filtro livello «Tutti, 1, 2, 4, 6, 8» (niente 3, 5, 7). Scelto «Livello 4» → 16 voci; passando a «Talenti di archetipo» (opzioni «Tutti, 2») il filtro torna a «Tutti i livelli» (3 voci); idem «Archetipi di classe» (13 voci); tornando a «Tutti»/«Classe» il 4 si riapplica (32 / 16 voci); «Dedizioni» conserva il 4.
- Atteso / osservato: come atteso. **Nota**: il report SR12 dice che passando a «Tutti» le opzioni 3, 5, 7 «riappaiono»; qui anche «Tutti» (305) offre solo «1, 2, 4, 6, 8» (nessun talento di quel set è di livello dispari), quindi non si vede nessuna differenza tra «Classe» e «Tutti» sul filtro. Non è un difetto visibile, solo un'aspettativa del report non riproducibile con questo slot.
- Screenshot: shots/p3a-it-360-nav.png, shots/p3a-en-360-nav.png, shots/p3b-picker.png
- File sospetto: n.d.
- Gravità: —

### P4 — sr14-slot-occupante (Guerriero 10, Wizard Dedication allo slot 8 e allo slot 4)
- Esito: **OK**
- Passi (mobile 375, IT): 1) Guerriero 10 seminato con «Dedizione del Mago» nello slot di classe del livello 8 (Creazione → Livello 8 → riga «Talento di classe / Dedizione del Mago»): aperto lo slot, ricerca e selezione di «Arcana di Base» (liv. 4) → «Seleziona» DISABILITATO, «Prerequisiti mancanti: Dedizione del Mago»; «Lancio di Incantesimi Base del Mago» idem disabilitato; «Ampiezza Arcana» disabilitata (manca «Lancio di Incantesimi Base del Mago»). 2) Stesso PG con la Dedizione nello slot del livello 4 e lo slot 8 vuoto: «Arcana di Base» → «Seleziona» ABILITATO, nessun «prerequisito mancante»; «Lancio di Incantesimi Base del Mago» abilitato; «Ampiezza Arcana» ancora disabilitata (corretto). 3) Slot vuoto (caso 2): nessuna differenza di comportamento.
- Atteso / osservato: come atteso. La Dedizione era seminata come `slotType:'class'` (non un slot «archetipo» separato: la scheda non ne ha).
- Screenshot: shots/p4-slot8-picker.png, shots/p4-slot8-Arcanadi Base (nome troncato: `p4-slot8-ArcanadiBase.png`), shots/p4-slot4-ArcanadiBase.png
- File sospetto: n.d.
- Gravità: —

### P5 — sr13-prerequisiti (Jalmeri Heavenseeker Dedication)
- Esito: **OK** (con una nota di lingua)
- Passi (mobile 375, IT): Guerriero 6 senza Student of Perfection Dedication → Creazione → Livello 4 → Talento di classe (la dedica è di livello 4: allo slot di livello 2 non compare, corretto) → ricerca «Jalmeri» → tab «Dedizioni (1)»: «Dedizione di Jalmeri Cercacieli · Liv. 4 · Non Comune · Legacy». Dettaglio: «Seleziona» abilitato; sotto il testo del prerequisito compare in arancione «⚠ Non verificabile in automatico, controlla tu: …» (non rosso, non bloccante).
- Atteso / osservato: come atteso. **Nota (bassa, lingua)**: il testo del prerequisito e il suo avviso sono in inglese nell'interfaccia italiana («Student of Perfection Dedication, or you've trained with a champion of the Challenge of Sky and Heaven»). Il resto del dettaglio è in italiano.
- Screenshot: shots/p5-it-detail.png
- File sospetto: `src/utils/spellText.ts` (`localizePrerequisite`) per la nota; resto n.d.
- Gravità: bassa (solo la nota di lingua)

### P6 — sr18b-mental-forge + sr17-ui-fonti (PARZIALE: Mind Smith fatto, sr17 NON provato)
- Esito: **OK per la parte Mind Smith 8 (sr18b)**; **non provato** per Guerriero 12 con Blessed One + Efreeti (budget finito)
- Passi (mobile 375, IT, Guerriero 8 con Mind Smith Dedication L2, Mental Forge L4, Malleable Mental Forge L8 in slot di classe): 1) Creazione: righe «Forma dell'arma mentale» (4 forme), «Forgia Mentale: primo/secondo tratto»; slot 1 = 5 opzioni (Lotta, Modulare, Non letale, Spinta, Sgambetto); scelto Sgambetto → slot 2 = 4 opzioni, senza Sgambetto; salvato `mental-forge: [trip, modular]`. 2) Tab Attacco: card «Arma mentale · Accurata · Sgambetto · Modulare · 1d6+3 contundente». 3) Dedizione senza forma scelta, tab Difesa: nessuna riga «danno dell'arma mentale» e nessuna sezione «Scelte giornaliere»; con forma scelta compare «Dedizione del Fabbro Mentale (danno dell'arma mentale)» (Contundente/Perforante/Tagliente) e il testo nuovo «Scelte dei preparativi giornalieri; senza scelta l'effetto non si applica…». 4) Malleable: due select «Forgia Mentale Malleabile (primo/secondo tratto)»; con Forgia trip+modular lo slot 1 non offre Modulare e lo slot 2 non offre Sgambetto; scelto slot1=Lotta → slot 2 senza Lotta; slot2=Spinta → slot 1 senza Spinta; attacco «Lotta, Spinta» (due tratti diversi).
- Atteso / osservato: come atteso.
- Non provato: Guerriero 12 + Blessed One Dedication + Efreeti Magic (tab Incantesimi → Focus/Innati). Nota per chi riprende: `efreeti-magic` è un talento di stirpe di livello 9 con tratto `naari` (versatile heritage Naari): il PG va seminato con retaggio Naari, altrimenti la riga non compare. Mind Smith: Mental Forge è lv 4, Malleable lv 8.
- Screenshot: shots/p6d-m-atk.png, shots/p6d-panel.png
- File sospetto: n.d.
- Gravità: —

### P7 — sr19b-editor-tradizione
- Esito: **non provato** (budget di sessione finito)

### P8 — sr10-condizioni-custom punti 1-3 + sr15-etichetta-lore
- Esito: **non provato** (budget di sessione finito)

## Stato a fine lavoro
- Fatti: P1-P5 (tutti OK, note minori), P6 solo la parte Mind Smith (OK). Da fare: P6 (sr17), P7, P8.
- Console: nessun errore o warning rilevante (solo i `[proficiency]` e la meta apple-mobile-web-app, rumore noto) in tutti gli script.
- Anomalie fuori lista: (1) browser incantesimi mobile: «Lancio: 2» senza «azioni» nel dettaglio di Palla di Fuoco (cosmetico, forse voluto: icona azione).
- Dev server 5192 avviato da QA-B: stato = ancora in esecuzione se non fermato (vedi messaggio); Chromium chiuso da `done()`.
- Materiale per riprendere: scratchpad `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\b54772c9-6ffc-4455-a106-744b89801065\scratchpad\qa\` (script `util.mjs`, `util2.mjs`, `feat.mjs`, `mkchars.cjs` che genera i PG in `chars/`, `p*.mjs`).
