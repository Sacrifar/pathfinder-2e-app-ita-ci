# Fix contrasti 2 (solo colori): FL-A4, FL-A9, FL-A10, 675-10, K1, K2, c, d, e, h

Base `origin/lavoro/migliorie-6` (49c708b65). Fonti: `qa-ricontrollo-49c708b65-A.md` e `-C.md`.

## Esito

Fatto, sul branch `claude/fix-contrasti-2` (PR in bozza verso `lavoro/migliorie-6`). Nessuna proprietà di dimensione, spaziatura o a capo cambiata. Restano sotto 4,5:1 solo testi spenti o bloccati apposta (elenco in «Non verificato»). L'app non ha un tema chiaro: tutto è misurato sull'unico tema.

## File e comportamento

| voce | causa | correzione |
|---|---|---|
| 675-10, FL-A10 | `--color-error: #ef4444` sotto 4,5 sui fondi scuri più chiari | `design-tokens.css`: `#f87171` (usato solo come testo e bordo) |
| FL-A9 | `.custom-pack-modal .cpm-footer button {color: inherit}` vinceva sul rosso | `custom-pack-modal.css`: stessa regola col contenitore |
| FL-A4 «Fondi insufficienti» | `#c0392b` in linea | `WeaponOptionsModal.tsx` usa la classe `insufficient-funds`; stile in `desktop.css` (stesso corpo e allineamento di prima) |
| K1 | `.mobile-character-sheet button:disabled {opacity:.4}` | `mobile-character-sheet.css`: «Compra» spento a opacità piena |
| K2 | opacità 0,6 sull'intera riga `.prereq-unmet` | `desktop.css`: si sbiadiscono nome, azione e metadati, non il distintivo «Manca: …»; il bordo arancio resta al 60% |
| c: danni nel catalogo armi | `--desktop-accent-red` come testo | `--color-primary-400` |
| c: categoria del talento e «Prerequisiti mancanti» nel dettaglio | colore dato con `style` dal .tsx | variabile ridefinita chiara solo su quegli elementi |
| c: nome della condizione scelta | le `.feat-name` globali delle finestre d'archetipo sconfinano | `condition-browser.css`: colore del testo nella sua finestra |
| e: distintivo PF nella riga scelta | verde velato sulla tinta rossa | fondo `--desktop-bg` sulla sola riga scelta |
| h: grado nel Polimata Esoterico | bianco su azzurro chiaro, in linea | tolti `background` e `color` in linea; `esoteric-polymath.css` usa `--desktop-accent-blue-strong` |
| FL-A4 e d: finestre di classe | testi a toni medi su pannelli `#34495e` | `thaumaturge`, `investigator`, `psychic`, `inventor`, `druid`, `oracle` `-modal.css`: pannelli a `--color-neutral-800`, tinte chiare, contatore della linguetta bianco |

Frase delle `description`: non applicabile (nessuna regola di gioco toccata).

Altri lettori controllati: `--color-error` è letto da `components.css` (`.tag-error`, `.avatar-message-error`), `critical-deck.css` (solo bordi), `custom-pack-modal.css`, `desktop.css` (`.stat-box.hp.low-hp`), `mobile-character-sheet.css` (`.mobile-buff button`, `.hp-live-change.damage`), `IntBonusSkillModal.tsx`, `PsycheActionsPanel.tsx`, `PsychicAmpPanel.tsx`: testo o bordo. `VariantRulesPanel.tsx` invece lo usava come **fondo** sotto testo bianco (distintivo «Esperto»): al primo giro l'avevo dato per testo, ed è il B1 della revisione, corretto nel giro 2. `.cpm-row-actions .danger` è usato anche fuori dal pacchetto (libreria dei bonus): la regola senza contenitore resta.

## Comandi eseguiti (con risultato)

- `npx vitest run src/styles src/components/desktop/classiCondiviseModali.test.ts …/WeaponOptionsModal …/FeatBrowser …` (area toccata, `maxForks=2`): 55 file, 490 test verdi.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (16 file cambiati; `tsc -b` 0 errori, eslint 0 problemi).
- test:guardie: al primo giro non lanciato (in attesa del via); l'esito è in «Misure e comandi del giro 2».
- Browser: Vite sulla 5203 e Playwright (`$HOME/.pf2e-qa`), nessun login; IT ed EN a 1440 e 375.

## Checklist

1. Test rosso prima del fix: sì per 6 casi (sotto); il settimo (rossi dati con `style`) è stato scritto dopo la correzione.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo; misure in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, tutto misurato a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, tabella ricavata dal diff.
11. Regola dal manuale: n.a.
12. Advisor: no, non disponibile (vedi «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, 55 file.
15. Tutte le strade dello stesso dato: sì per `--color-error` (elenco dei lettori sopra).
16. Collisioni e doppioni: sì, i selettori nuovi nelle finestre partono dal contenitore (guardia `classiCondiviseModali`).

## Test visti rossi prima del fix

- `src/styles/contrastoCss.test.ts` › coppia spezzata `.custom-pack-modal .cpm-footer .danger`
- `src/styles/contrastoCss.test.ts` › coppia spezzata `.custom-pack-modal .cpm-row-actions .danger`
- `src/styles/contrastoCss.test.ts` › coppia spezzata `.badge.hp` sulla riga scelta
- `src/styles/contrastoCss.test.ts` › il testo rosso `--color-error` sta sopra 4,5:1 su ogni fondo scuro
- `src/styles/contrastoCss.test.ts` › la riga col prerequisito mancante sbiadisce il contenuto, non il distintivo
- `src/styles/contrastoCss.test.ts` › sul telefono il «Compra» spento resta a opacità piena

Non visto rosso: «i rossi del catalogo talenti dati con `style`…» (scritto dopo; senza `.detail-prereqs-unmet` nell'elenco fallisce per costruzione). `--color-primary-400` era già verde. L'elenco `NOTI` resta vuoto, tetto 0.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; ogni regola sta nel foglio dell'area; testo rosso su scuro = `--color-primary-400`, viola = `--desktop-accent-purple-light`.
- Dimensioni: nel diff non cambia nessuna proprietà di dimensione (`font-size` e `align-self` di «Fondi insufficienti» sono quelli che erano in linea; il bordo di `.prereq-unmet` resta 3px). Quindi px prima = px dopo; qui sotto i px sono quelli del «dopo», il «prima» in px non è stato misurato.
- Contrasti «prima»: dai report QA per le voci singole, da una mia scansione per le finestre di classe. Contrasti «dopo»: colore calcolato sul fondo composto, con le opacità.

| elemento | 1440 prima → dopo | px 1440 | 375 prima → dopo | px 375 |
|---|---|---|---|---|
| `.weapon-item-damage` (riga / scelta) | 3,09 / 2,72 → 6,29 / 5,54 | 20×18 | 3,09 / 2,72 → 6,29 / 5,54 | 20×18 |
| `.buy-weapon-btn` spento (K1) | 4,89 → 4,89 | 203×36 | 1,9 → 4,89 | 172×68 IT, 172×44 EN |
| «Manca: …» (K2, anche riga scelta) | ~3,2 → 4,67 | 164×21 | ~3,2 → 4,67 | 164×21 |
| `.item-category`, `.detail-category` | 3,09 → 6,27 | 35×17 | 3,09 → 6,27 | 35×17 |
| `.detail-prereqs-unmet` | 3,09 → 6,27 | — | 3,09 → 6,27 | — |
| nome della condizione scelta | 4,01 → 15,33 | 248×20 | 4,01 → 15,33 | 344×23 |
| distintivo PF riga scelta (e) | 3,8 → 6,99 | 39×23 | 3,8 → 6,99 | 39×23 |
| «Fondi insufficienti» | 2,82 → 5,54 | 113×20 | 2,82 → 5,54 | 113×20 |
| errore avatar (FL-A10) | 3,89 → 5,29 | 754×39 | 3,89 → 5,29 | 349×60 |
| `.spell-rank` Polimata (h) | 2,75 → 4,97 | 40×22 | 2,75 → 4,97 | 17×22 |
| pacchetto: «Rimuovi», «Elimina» (FL-A9) | bianchi → rossi 6,45 | 162×30 | bianchi → rossi 6,45 | 162×44 |
| Chierico: descrizione del dominio (al passaggio) | 4,49 → 6,05 (5,17) | 398×18 | 4,49 → 6,05 (5,17) | 251×36 |
| Alchimista: distintivo del campo | 4,23 (QA) → 4,67 | 122×26 | n.d. → 4,67 | 122×26 |
| Oracolo: «Maledizione Oracolare» | 4,12 → 5,7 | 432×20 | 4,12 → 5,7 | 285×20 |
| Oracolo: «Togli 1» | 4,45 (QA) → 13,98 | 102×38 | 4,45 (QA) → 13,98 | 102×44 |

Chierico, Alchimista e «Togli 1»: non ho toccato nulla di loro; le misure di oggi sono già sopra soglia (le cifre del QA A non si sono riprodotte).

Finestre di classe (scansione di tutte le linguette, uguale a 1440 e 375; «dopo»: nessun testo acceso sotto soglia, in IT e in EN):

| finestra | peggiori «prima» |
|---|---|
| Taumaturgo | titoli 1,99; talento chiave 1,76; implementi 3,18–3,26; contatore linguetta 3,41 |
| Investigatore | bonus di indagine 2,35–2,87; talenti di indagine 2,71; metodologia 2,95–4,13; contatore 3,59 |
| Psichico | fonte 2,82; «Scatenare la Psiche» 3,82; trucchetti 4,16; talento mancante 3,78 |
| Inventore | titolo innovazione 2,23; sovraccarico 2,95–4,46; contatore 3,70 |
| Druido | forma 3,23; livello del talento 3,26; contatore 3,65; anatemi 3,97 |
| Oracolo | segmento attivo 2,8; titoli ed effetti rossi 4,01–4,12; dominio 4,13 |

Nota sullo strumento: a 375 la scansione automatica dà 3,08 al pannello di dettaglio del catalogo talenti perché prende la tinta più chiara dell'ombra di scorrimento (10 px ai bordi). I pixel dello scatto dietro il testo sono `rgb(26,26,26)`: vale il valore di 1440.

## Da ricontrollare nel browser

- Catalogo armi, Guerriero senza monete, 375: «Compra» spento leggibile e riconoscibile come spento.
- Catalogo talenti → Dedizioni: righe bloccate sbiadite, «Manca: …» pieno, bordo arancio.
- Finestre Taumaturgo, Investigatore, Psichico, Inventore, Druido, Oracolo: aspetto dei pannelli ora più scuri (1440 e 375).
- Pacchetto personalizzato e libreria dei bonus: «Elimina» rossi.
- PF bassi e danno nella finestra PF: il rosso `--color-error` è un tono più chiaro.
- Vedi anche l'elenco del giro 2 più sotto.

## Non verificato

- Voci lasciate sotto soglia perché spente o bloccate apposta: segmenti non ancora raggiunti della maledizione e rivelazioni bloccate dell'Oracolo; livello, categoria e «Legacy» nelle righe talento bloccate (2,73–3,31, la categoria 2,73 quando la riga bloccata è scelta).
- Catalogo interno di `FeatsPanel` (`.feat-item-category`): sulla scheda è nascosto (`hideBrowse`), non misurato.
- `--color-error` come testo o bordo in `IntBonusSkillModal`, pannelli Psichico, PF bassi, carte dei critici: coperto dal test sul token, non aperto a schermo.
- Righe «prima» in pixel, suite completa, build.

## Giro 2 (revisione della #685)

B1 e i fuori lista del primo giro, corretti nella stessa PR. Solo colori, più l'opacità della posizione non disponibile del Monaco (0,5 → 0,75).

| dove | prima | correzione |
|---|---|---|
| Regole varianti: «Base», «Avanzato», «Esperto» | 2,3 / 2,1 / 2,77 | fondi scuri sotto testo bianco: 5,09 / 5,17 / 5,63 |
| Regole varianti: «Chiudi»; titolo della sotto-opzione accesa | 3,68; 4,05 | blu scuro; azzurro chiaro (visti misurando, non erano nel rilievo) |
| Comandante: riquadri dello stendardo | 1,14 (bianco su azzurro) | testo scuro; il campo dei compagni di squadra con fondo e testo propri |
| Comandante: gradi delle tattiche, categoria, spunta, titolo dei talenti | colori medi su carta chiara | toni scuri |
| Esemplare: linguette, contatori, distintivi di tipo e «Attiva» | 1,17–3,66 | fondi più scuri, contatore bianco |
| Monaco: posizioni non disponibili | 3,54–4,14 | opacità 0,75 |
| Evocatore: carte degli eidolon, titoli rossi, contatore | 1,58–4,06 | `--color-neutral-800` e tinte chiare |
| Guardiano: linguetta attiva e secondari | 4,49 (meno al passaggio) | sfumatura più scura |
| Fantasma: elenco dei cambiamenti | 2,33 | `--desktop-text-secondary` |
| Archetipi Pistolero, Psichico, Spadaccino, Taumaturgo, Mutaforma | 1,58–4,06 | carte a `--color-neutral-800`, tinte chiare, contatore bianco |
| Pistolero e Inventore: titoli viola e arancio in riquadri non disegnati dal PG di prova | calcolati ~3,3–3,9 | tinte chiare (non misurati a schermo) |

Regole che sconfinavano (i cinque fogli d'archetipo sono caricati con la scheda): tolto il colore da `.feat-name` e `.feat-level` senza contenitore (dentro la propria finestra vincevano già `.feat-card .feat-name` di `desktop.css` e la `.feat-level` col contenitore); i colori di `.cantrip-item`, `.implement-card` e `.prof-value` ora stanno nel contenitore. Dimensioni e spaziature restano nelle regole di prima. Cambia anche, di riflesso:

- i nomi in `FeatsPanel` e nella scelta del background tornano al colore del testo di `desktop.css`;
- `.prof-value` del catalogo delle classi torna blu (prima arancio del Pistolero);
- il nome dell'implemento nella finestra del Taumaturgo di classe torna chiaro (prima arancio dell'archetipo).

`.feat-card` degli archetipi resta senza contenitore: cambia solo il valore del fondo, e tutte le altre finestre che disegnano `.feat-card` hanno un fondo proprio.

Test visti rossi nel giro 2:

- `contrastoCss.test.ts` › i colori di `getLevelColor` reggono il testo bianco (prima del fix)
- rimettendo per un momento il valore vecchio, a correzioni fatte: `getTierColor` del Comandante; testi sulla carta `.eidolon-card`; «i nomi condivisi si colorano solo nella propria finestra» (psychic); `classiCondiviseModali` › il bianco si legge su `.exemplar-tab`

Non visti rossi: i casi del campo dello stendardo e dei fondi in linea di `VariantRulesPanel` (scritti con la correzione), e gli altri casi delle stesse tabelle.

### Misure e comandi del giro 2

Fatti sullo stato unito con `origin/lavoro/migliorie-6` (95317ecad, con #682, #683, #684).

- Tutte le finestre di classe e le otto d'archetipo, ogni linguetta, IT ed EN a 1440 e 375: 144 aperture, nessun errore; sotto 4,5:1 restano solo gli elementi spenti o bloccati apposta di Oracolo (2,38–3,98) e Ladro (2,69).
- Regole varianti con tutte le regole accese, IT ed EN, 1440 e 375: nessun testo sotto soglia; distintivi 44–76×19 px, uguali alle due larghezze.
- Stendardo, 1440 e 375: campo `#212121` su bianco, segnaposto `#666` su bianco.
- Catalogo classi e catalogo background, 1440 e 375: `.prof-value` blu e `.feat-name` bianco, sopra soglia.
- Pixel prima → dopo: nel giro 2 non cambia nessuna proprietà di dimensione (il bordo trasparente di 1px di `.cantrip-item` e `.implement-card` sostituisce quello colorato di 1px).
- Test mirati (`src/styles`, `classiCondiviseModali`, finestre toccate; `maxForks=2`): 50 file, 389 verdi.
- Dopo il via del coordinatore, su `dc855a554`: `npm run check:delegato -- --base origin/lavoro/migliorie-6` VERDE (33 file; `tsc -b` 0 errori, eslint 0 problemi); `npm run test:guardie` (audit compreso) tutto verde in 335 s (4988 test con 30 saltati, 160, 14).

Checklist del giro 2: 1 in parte (elenco dei test rossi sopra); 2 n.a. (nessun testo nuovo); 3-7 n.a.; 8 sì; 9 n.a.; 10 sì; 11 n.a.; 12 sì; 13 n.a.; 14 sì; 15 sì (lettori di `.feat-name`, `.feat-level`, `.feat-card`, `.cantrip-item`, `.implement-card` e delle classi schiarite controllati su tutti i `.tsx` e i fogli); 16 sì (guardia `classiCondiviseModali`).

Da ricontrollare nel browser (giro 2):

- Menu → «Configura regole varianti»: i tre distintivi, «Chiudi», la sotto-opzione dell'Archetipo Gratuito accesa.
- Comandante → Stendardo: riquadri azzurri e campo dei compagni di squadra.
- Finestre d'archetipo, Evocatore, Esemplare, Monaco (posizioni non disponibili): aspetto dei nuovi toni.

Advisor: consultato a metà giro. Seguito: colori sconfinanti divisi invece di spostare le regole intere; controllo di chi perde il colore; campo dello stendardo (il suo dubbio era fondato: 1,46, corretto).

## Aggiunta chiesta dal coordinatore

- Catalogo dei background, distintivi delle abilità (`.badge.skill`, `desktop.css`; preesistenti): 3,64–4,02 → nessuno sotto soglia, IT a 1440 e 375, 53–64×23 px uguali alle due larghezze. Caso nella guardia (velo composto su ogni fondo scuro), scritto con la correzione: non visto rosso.
- Il 3,67 a 375 sul paragrafo di descrizione (cataloghi classi e background) **è l'ombra di scorrimento**. Misura sui pixel, col testo reso trasparente: fondo dietro il testo `rgb(26,26,26)` → 7,49; i pixel chiari stanno solo nelle bande di circa 10 px in alto e in basso (peggiore `rgb(74,74,74)` → 3,81, 24 pixel su 78273 nel background; `rgb(38,38,38)` → 6,51 nelle classi). Nessuna modifica.

## Fuori dalle voci (non corretto)

- Nulla di nuovo.

## Advisor

Una richiesta a lavoro committato, non riuscita (advisor sovraccarico): nessuna consultazione utile.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: misura del contrasto composto (opacità di gruppo, fondi velati) da aggiungere a `scripts/qa`: tre giri di QA di fila hanno rifatto lo stesso calcolo a mano.
