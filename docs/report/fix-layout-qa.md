# Fix di layout e forma dal QA di ricontrollo 49c708b65 (voci A e C)

## Esito
Fatto: gli otto difetti del brief. Branch `claude/fix-layout-qa` da `origin/lavoro/migliorie-6` (49c708b65), commit del fix `f955d32f6` (più questo ritocco al report), PR in bozza. Secondo giro con i due fuori lista della revisione; `check:delegato` e `test:guardie` verdi.

## File e comportamento
- **m (Polimata, «Aggiungi» a 375)** — `esoteric-polymath.css`: la zona filtri non si schiaccia più (55 px → 194 px, 296 con «Filtri» aperto): «Cerca», «Filtri» e la spunta «Aggiungi come incantesimo da pergamena» si vedono tutti. Su uno schermo molto basso scorre l'intera finestra e l'elenco tiene almeno 200 px. Causa: `.browser-filters` prendeva `max-height: 40dvh; overflow-y: auto` da `mobile-character-sheet.css` e si restringeva come elemento flessibile.
- **FL-A3 (amp dello Psichico)** — `PsychicAmpPanel.tsx`, `psychic-modal.css`: ogni numero ha la sua riga (testo + il suo «Tira danni»); se non ci sta, va a capo il tasto intero. Vale a tutte le larghezze: a 1440 e 768, nelle carte strette da 207 px, il tasto sta sotto il testo e la prima carta cresce da 381 a 419 px (voluto).
- **FL-A5 (Prosciugare l'Oggetto Legato)** — `WizardModal.tsx`, `wizard-modal.css`: i due tasti usano `btn-secondary` (non più `wizard-tab`, la linguetta trasparente), con spazio tra loro e aspetto spento. **Estensione** (stessa causa): i cinque tasti delle tesi in `WizardThesisPanels.tsx` (Usato/scaduto, Scambia, +, Prepara bastone, −1).
- **FL-A6 (Magus, carte bianche)** — `magus-modal.css`: riquadri e carte sui token scuri. **Estensione**: oltre a «Talenti» avevano fondi chiari anche «Studio Ibrido» e «Colpo Magico» (stesso foglio, stessa causa). I colori del testo di quelle carte cambiano di conseguenza (il grigio scuro era pensato per il fondo bianco): possibile sovrapposizione con il lotto dei contrasti. Restano bianchi i pulsanti sul riquadro magenta del Colpo Magico (voluti).
- **FL-A8 (runa scelta)** — `components.css`, `desktop.css`: l'effetto al passaggio vale solo per le carte né spente né scelte (armi e armature).
- **FL-A11 (modificatore opzionale su due colonne a 768)** — `desktop.css`: **interpretazione mia** (la voce non ha ricetta): sono i tasti «Danno persistente» del blocco dei modificatori opzionali dei Colpi; la regola che li fa scorrere come testo esisteva solo ≤767,98 px, ora vale sempre. Le spunte semplici (casella + testo) non si spezzavano.
- **FL-A13 (distintivo «Intensificato» a 375)** — `mobile-character-sheet.css`: numero da 10 px a 16 px, pastiglia 74×44.
- **l (Riposo, tasti spenti)** — risolto dalla regola generale del secondo giro (sotto).
- Test: nuovi `src/styles/layoutQaFix.css.test.ts` e `src/components/desktop/layoutQaFix.dom.test.tsx`; aggiornati `telefonoDadiImpulsi.css.test.ts` (la regola ora è di base, non solo telefono) e il tetto `magus: 85 → 83` in `classiCondiviseModali.test.ts` (due selettori in meno).

## Secondo giro: i due fuori lista della revisione (`revisione-683.md`, approvata con 0 rilievi)
- **Tasto dei dadi fuori dalla carta** — `desktop.css`, blocco `max-width: 1023.98px`: la riga dell'attacco va a capo; prima riga «Attacco» + tasto, sotto a tutta larghezza portata, gittata e note. Succedeva anche a 375 con armi a distanza o note lunghe (tasto schiacciato fino a 11 px e fuori di 20). A 1440 e 1024 misure identiche; tra 769 e 1023 px vale la stessa disposizione su due righe, non misurata. **Effetto sul telefono:** nelle carte da mischia la portata passa sotto e la carta cresce di 17-24 px.
- **Tasti spenti che si sollevano** — `index.css`: `button:is(:disabled, [aria-disabled="true"]):hover { transform: none }`, che batte anche i `:hover` di una classe (`.btn-primary` li alzava di 2 px, non solo il `button:hover`). Tre regole più specifiche escludono gli spenti da sé (`.weapon-options-modal .give-btn`, `.modal-actions-gear .restore-btn` e `.swap-btn`). Tolti i `transform: none` doppi di Riposo e Mago.
- Altri lettori controllati: i `transform` a riposo (13 regole senza `:hover`) contro i 266 `<button>` che possono spegnersi: nessun incrocio, la regola generale non sposta nulla. Aggiunta la riga in `docs/CSS-MAPPA.md` («Regole generali che vincono sulle altre»).
- Resta, non toccato: su alcuni tasti spenti il passaggio cambia ancora ombra o colore (regole `:hover` delle singole classi).

| carta dell'arma (L×A px della riga d'attacco; sporgenza del tasto) | prima | dopo |
|---|---|---|
| 1440, mischia / arco | 874×40, dentro | invariato |
| 1024, mischia | 458×40, dentro | invariato |
| 768, mischia | 202×84, fuori di 29 / 11 / 21 | 202×64, dentro |
| 768, arco | 202×163, fuori di 21 | 202×89, dentro |
| 768, con nota «Vista Superiore» | 202×204, fuori di 133 | 202×174-199, dentro |
| 375, mischia | 325×56-63, dentro | 325×80, dentro |
| 375, arco | 325×63, fuori di 6 | 325×105, dentro |
| 375, con nota | 325×123-132, fuori di 17-20 | 325×149-174, dentro |

- Tasti spenti al passaggio (1440, 768, 375): il tasto vero «Aggiungi» delle opzioni dell'arma e un banco di prova con dodici classi: spenti fermi, accesi si muovono ancora.
- Test visti rossi prima del fix: `layoutQaFix.css.test.ts` › «tasti spenti sotto il mouse» (4 casi) e «carta dell'arma stretta» (2 casi). Il vecchio test del Riposo è sostituito da quello generale.
- Misure CSS: lette di nuovo le regole di `docs/CSS-MAPPA.md`; regole in `desktop.css` accanto a `.weapon-attack-section` e in `index.css` accanto a `button:hover`.
- Test del secondo giro (`maxForks=2`): 69 file, 750 test verdi.
- Da ricontrollare nel browser: `Q18-ranger-gittata-L8`, 768 e 375 → Armi: tasto dei dadi dentro la carta, accanto ad «Attacco». Opzioni dell'arma, «Aggiungi» col campo vuoto: non si muove.

## Comandi eseguiti
- Test pertinenti (`vitest`, `maxForks=2`): tutti i file di test che nominano componenti e fogli toccati più `src/styles`: 74 file, 951 test verdi.
- Browser (Playwright sul kit `scripts/qa`, porta 5204, senza login): prima/dopo a 1440 e 375 (768 dove serviva) in italiano; dopo a 1440 e 375 in inglese; Polimata anche con finestra alta 600 px.
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (area, residui, stili, misure CSS, i18n, `tsc -b` 0 errori, eslint 0 problemi, fixture QA, test dei file cambiati).
- Finale, dopo il via del coordinatore (su `c2ec586c5`, senza unire la base avanzata con #682 e #684: `check:delegato` non ha segnalato nulla): `check:delegato -- --base origin/lavoro/migliorie-6` VERDE, un avviso (soglia 1023,98 px in `desktop.css`, voluta: è la fascia tablet).
- test:guardie: tutto verde in 373 s (principale 89 file / 4954 test, 30 saltati; audit 12 / 160; isolati 3 / 14).

## Checklist
1. Test rosso prima del fix: sì, entrambi i giri.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo; schermate provate in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun testo toccato.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì, misure e righe di ricontrollo a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; ciò che non è coperto sta in «Non verificato».
11. Regola dal manuale: n.a., solo aspetto.
12. Advisor: sì, vedi «Advisor».
13. Estensione ad altri oggetti: sì, le due estensioni (tasti delle tesi del Mago, altre schede del Magus) sono dichiarate sopra.
14. Test di tutta l'area: sì, tutti i `*.test.ts(x)` che nominano componenti e fogli toccati.
15. Tutte le strade dello stesso dato: n.a., nessun valore cambiato.
16. Collisioni e doppioni: sì, la chiave React delle righe dell'amp è invariata.

Altri lettori controllati: `.property-rune-card` (WeaponOptionsModal e ArmorOptionsModal, coperti dalle due regole); `.wizard-bond-actions` (WizardModal e i due pannelli tesi); `PsychicAmpPanel` (solo PsychicModal); `.persistent-strike-btn` (PersistentStrikeButtons, scheda desktop e telefono); `.spell-browser-overlay` / `.spell-browser-panel` (solo `EsotericPolymathModal`: `deep-lore.css` le definisce, nessun altro componente le usa).

## Test visti rossi prima del fix
- `layoutQaFix.css.test.ts` › «la zona dei filtri è alta quanto il contenuto…»
- `layoutQaFix.css.test.ts` › «se lo schermo è basso scorre tutta la finestra…»
- `layoutQaFix.css.test.ts` › «./components.css: il passaggio del mouse non copre…» e «./desktop.css: …»
- `layoutQaFix.css.test.ts` › «tasti spenti sotto il mouse» (sostituisce il test del Riposo del primo giro).
- `layoutQaFix.css.test.ts` › «nessun riquadro o carta con il fondo chiaro…» e «il testo delle carte non è più il grigio scuro…»
- `layoutQaFix.css.test.ts` › «il numero si legge…»
- `layoutQaFix.dom.test.tsx` › «hanno la classe di un tasto…» e «ogni numero ha la sua riga…»
- `telefonoDadiImpulsi.css.test.ts` › «i tasti «Danno persistente» dei Colpi scorrono come testo a ogni larghezza…»

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Niente `!important` né stili in linea nuovi; le regole da telefono stanno nel blocco `max-width: 767.98px`.
- Dove stanno le regole e perché: nel foglio dell'area (`esoteric-polymath`, `psychic-modal`, `wizard-modal`, `rest-modal`, `magus-modal`); quelle delle finestre con `:where(.x-modal-content)`; runa e persistente corretti nella regola che già li governava (`components.css`, `desktop.css`); distintivo in `mobile-character-sheet.css` accanto alle altre righe degli incantesimi. Il selettore del Polimata è lungo (`html body:has(.mobile-sheet-host) .modal-overlay …`) per battere quello di `mobile-character-sheet.css`.
- Tema: l'app ha solo il tema scuro (il chiaro è la stampa).

| elemento (L×A px) | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Polimata `.spell-browser-panel` | 700×720 | 700×720 | 335×650 | 359×684 |
| Polimata `.browser-filters` (Filtri chiusi) | 698×171 | 698×171 | 333×55 (contenuto 221) | 357×194 |
| Polimata `.browser-filters` (Filtri aperti) | n.a. | n.a. | 333×72 (contenuto 373) | 357×296 |
| Polimata `.browser-spell-list` | 698×483 | 698×483 | 333×515 | 357×427 (325 aperti) |
| Psichico `.cantrip-item` (prima carta) | 207×381 | 207×419 | 319×301 | 319×339 |
| Psichico riga del numero | 126×67 | 181×82 | 233×51 | 293×70 |
| Psichico «Tira danni» | 102×35 | 102×35 | 109×44 | 109×44 |
| Mago tasto di Prosciugare | 257×44 (linguetta) | 289×38 (tasto) | 281×44 | 285×58 |
| Magus `.feat-level-group` | 466×156 (fondo chiaro) | 466×156 (rgb 26) | 319×156 | 319×156 |
| Magus `.feat-card` | 211×85 (bianca) | 211×85 (rgb 45) | 287×85 | 287×85 |
| `.property-rune-card.selected` | 463×293 | 463×293 | 305×437 | 305×437 |
| Tasto di Riposo | 450×43 | 450×43 | 293×44 | 293×44 |
| «Danno persistente» (primo) | 331×24 | 327×24 | 325×82 | 325×82 |
| `.heightened-badge` | 34×19, 10 px | 34×19, 10 px | 64×48, 10 px | 74×44, 16 px |

- Runa scelta al passaggio: prima il bordo diventava grigio e la carta scivolava di 4 px; dopo resta il bordo rosso, senza spostamento.
- Riposo spento al passaggio: prima `translateY(-1px)`, dopo nessuno; l'acceso si solleva ancora.
- «Danno persistente» a 768: prima 220×66 spezzato in colonne e fuori dalla carta; dopo 202×38/52, testo continuo dentro la carta.

## Da ricontrollare nel browser
Fixture in `scripts/qa/fixtures/`.
- `Q12-bardo-composizioni-L20`, 375 → Preparazione giornaliera del Polimata Esoterico → «Aggiungi»: «Cerca», «Filtri» e la spunta pergamena visibili senza scorrere; «Filtri» aperto mostra i ranghi.
- `Q12-bardo-composizioni-L20`, 375 → Incantesimi, intensificare un incantesimo: il numero del distintivo si legge (16 px).
- `Q21d-psichico-L14` con mente `the-oscillating-wave`, 375 e 1440 → Gestione Psichico, amp: ogni danno sulla sua riga con il suo «Tira danni».
- `O3S2-mago-risorse-L10`, 375 e 1440 → Gestione Mago: i tasti del Legame hanno forma di tasto; con tesi `staff-nexus` anche «+», «Prepara bastone», «−1» (spento riconoscibile).
- `O3S2-magus-maelstrom-L5`, 375 e 1440 → Gestione Magus, tutte le schede: nessuna carta bianca, testo leggibile.
- `Q01-guerriero-arsenale-L12`, 1440 → opzioni dell'arma, runa di proprietà scelta: al passaggio resta il bordo rosso. Riposo: il tasto spento non si muove.
- `Q04-barbaro-guardia-ulfen-L18` con istinto `instinct_bloodrager`, 768 → Azioni «Entra in Furia» → Armi: i tasti «Danno persistente» sono testo continuo.

## Non verificato
- iOS/Safari (fuori ambito per decisione utente).
- Magus: provato con quattro talenti aggiunti alla fixture; non tutte le combinazioni di studio ibrido.
- Tesi del Mago diverse dal Nesso del Bastone: nel browser non aperte (stessa classe `btn-secondary`).
- Dopo i fix i contrasti delle carte del Magus non sono misurati (lotto parallelo).
- Spunte semplici dei modificatori opzionali (`Q06-ladro-presa-L16`, 768): guardate solo nello scatto «prima» (una casella e il suo testo, niente colonne), non rifotografate dopo; il fix non le tocca.

## Seguiti (non corretti, fuori lotto)
- FL-A7: «(4 sanguinamento persistente)» ripetuto nel testo del tasto (`classFeatureStrikes.ts`).
- (Tasto dei dadi a 768 e tasti spenti sollevati: corretti nel secondo giro.)
- Rapporto C: K1 («Compra» spento a 375) e h) (`.spell-rank` nel browser del Polimata) sono colori: lotto dei contrasti.

## Advisor
Tre consultazioni (la terza, sul secondo giro: controllare i `transform` a riposo cancellati dalla regola generale, coprire `aria-disabled` sui tre tasti più specifici, riga in CSS-MAPPA, precisare 769-1023).
1. Prima delle modifiche: misure «prima», report subito, tema chiaro n.a., guardie dei CSS da lanciare, server da fermare. Aveva suggerito di limitare il Magus alla scheda Talenti: esteso comunque dopo aver visto che altre due schede avevano carte bianche.
2. Prima del push: ha fatto ricontrollare la scheda «Colpo Magico» (il pulsante bianco ha testo scuro `#880e4f`, leggibile) e chi usa le classi del browser del Polimata (solo lui); aggiunte le righe su crescita delle carte dello Psichico, 768 e spunte non rifotografate. Nessuna modifica al codice.

## Candidato hook / strumento
- Candidato hook: `( cd <scratchpad> && node s.mjs > out.log )` → l'hook B6 giudica il percorso relativo contro il worktree e blocca (già in `docs/lezioni/shell-comandi.md`): lasciare l'output a video o usare il percorso assoluto.
