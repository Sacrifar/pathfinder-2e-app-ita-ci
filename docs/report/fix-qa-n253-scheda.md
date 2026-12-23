# Fix QA n253: scheda e talenti

## Esito
Fatto, branch `claude/fix-qa-n253-scheda` (base `lavoro/migliorie-6`, b6da378d7). Punto 9, parte «ranger»: nessuna stringa trovata (vedi «Non verificato»).

## File e comportamento
- `SheetTabContent.tsx`: «Sfoglia talenti» passa `onAddFeat`; il talento si aggiunge fuori dagli slot del piano, al livello del personaggio, senza sostituirne altri; un talento non ripetibile già presente ha il pulsante spento «Già nel personaggio» (`FeatsPanel.tsx`, nuova chiave `feats.alreadyTaken`). Il ricalcolo lo fa `applyFeatSelection`. Solo desktop: il mobile non ha il pulsante (`hideBrowse`).
- `thaumaturgeArchetype.ts`: `getThaumaturgeDC` legge `getClassDC` (la stessa fonte del riquadro della scheda, penalità delle condizioni comprese).
- `ThaumaturgeArchetypeModal.tsx`: tolti «Riserva di Esoterica», contatore e «Rifocalizza»; testo dell'esoterica riscritto; il beneficio iniziato compare solo con il talento Iniziato dell'Implemento.
- Regola (Dark Archive Remastered, Thaumaturge Dedication e riquadro «Key Terms»): l'esoterica è una raccolta di oggetti; le azioni con il tratto esoterica richiedono di averli con sé. Nessuna riserva, spesa o Rifocalizzare. Description: «You also gain a few esoterica, allowing you to use esoterica actions.» e «Choose an implement; you can use it to Glimpse Vulnerability, but don't gain its benefits.»
- Le funzioni della riserva in `thaumaturgeArchetype.ts` e il campo salvato restano, non più usati dalla finestra.
- Testi: `thaumaturgeImplement.ts` (incanalare, depistaggio e destrezza di mano, «implementi regalia»), «Dedizione acquisita» nelle 5 finestre d'archetipo, `feats.it.json` (Intravedere la Vulnerabilità, Araldo Mortale, Arma Verdeante, Ricarica del Frombolieri, talento di lignaggio), `equipment.it.json` (Occhio di Abaddon, «Abbigliamento (da Deserto)»), `it.ts` (condizioni maiuscole di veleni, riposo, ladro; `builder.choicesInPlan` riscritta; nessuna chiave `gm.*`), `alchemistPoisons.ts` («Maldestro», non «goffo»).
- Occhio di Abaddon: il testo inglese usa il vecchio nome «planar binding» per il rituale Binding Circle; ho usato il nome già in app, *Cerchio Vincolante*.

## Comandi eseguiti (con risultato)
- 80 file di test collegati (`maxForks=2`): 79 file eseguiti, 2025 test verdi.
- `npx tsc -b`: pulito. `eslint` sui file di codice toccati: 0 errori, 3 avvisi `capitalizeFirst` non usato già presenti.
- test:guardie: verde (75 + 12 + 2 file), circa 8 minuti, rieseguito sullo stato finale.
- Dopo la revisione: 55 file di test collegati, 1023 verdi; `check:delegato`: VERDE (tsc 0, eslint 0).

## Checklist
1. sì: i tre test nuovi visti rossi. 2. sì: testi EN e IT. 3. sì: niente inglese nuovo. 4. n.a.: nessun rilevatore nuovo. 5. n.a. 6. n.a. 7. sì: nessun dato calcolato salvato. 8. sì: «Sfoglia talenti» è solo desktop; la finestra è comune. 9. n.a. 10. sì. 11. sì (sopra). 12. vedi Advisor. 13. n.a. 14. sì. 15. sì: CD letta da finestra e scheda. 16. sì: aggiunta in coda senza sostituire.

## Test visti rossi prima del fix
`qaN253Scheda.dom.test.tsx`: «Aggiungi al personaggio» (0 talenti), CD (18 contro 20), riserva di esoterica.

Test riscritti sulla regola: `lotto2jDettaglio.dom.test.tsx` (esoterica), `SF2Qa1eModals.dom.test.tsx` («Dedizione acquisita»).

Ritocchi aggiunti dopo la revisione, sulle stesse frasi in altre righe (Scintilla Radiante: *Cerchio Vincolante*; `druidGaps.ts`: Arma Verdeante; Vista Superiore del ranger, racket e spunte del ladro: condizioni maiuscole).

## Altri lettori controllati
CD di classe: `getClassDC` (riquadro della scheda e ora la finestra). Talenti aggiunti: `FeatsPanel`, `recalculateCharacter`. Regola della CD d'archetipo: la dedizione dà addestrato nella CD di classe del taumaturgo, attributo Carisma (description: «You become trained in thaumaturge class DC»; `subfeatures.proficiencies.thaumaturge`: cha, rango 1); CD = 10 + attributo + competenza (Player Core, regole delle CD di classe; pagina non annotata).

## Termini nuovi
«Dedizione acquisita» (anche nelle finestre Pistolero, Psichico, Spadaccino, Licantropo), «depistaggio», «destrezza di mano», «Già nel personaggio», *Cerchio Vincolante* al posto di «vincolo planare», «Abbigliamento (da Deserto)» (gli altri «Abbigliamento (…)» sono già naturali; «Del Deserto» in altri nomi propri è lasciato).

## Da ricontrollare nel browser
Fixture `scripts/qa/fixtures/QID-07-campione-L8.json` (livello 8, Car 14), 1440 px.- Scheda Talenti, «Sfoglia talenti», cerca «Dedizione del Taumaturgo», «Aggiungi al personaggio»: compare in lista e il totale sale di 1. Riaprendolo il pulsante è spento, «Già nel personaggio».
- Riquadro CD di classe e finestra Archetipo Taumaturgo: Taumaturgo 22 in entrambi; sottotitolo «Dedizione acquisita».
- Linguetta Esoterica (anche 375): nessun contatore né «Rifocalizza», testo «raccolta di piccoli oggetti soprannaturali».
- Testata della stessa finestra: la frase sulle scelte nel piano parla di «caselle rientrate sotto il talento»; controllare che nel piano siano davvero rientrate (anche 375).
- Linguetta Implemento: «implementi regalia», «depistaggio», «incanalano».
- Sfoglia talenti, descrizioni di: Arma Verdeante, Ricariche Allenate («Ricarica del Frombolieri»), Discendente di Molti Piani («lignaggio»), Dedizione dell'Araldo Mortale (in coda «Araldo Mortale»).
- Equipaggiamento: «Abbigliamento (da Deserto)», Occhio di Abaddon (*Cerchio Vincolante*).
- Riposo lungo: «Prosciugato e Condannato».

## Non verificato
- Nessun browser. Veleni dell'alchimista, suggerimenti di ladro e ranger: solo testo, senza ricetta con fixture.
- «Sfoglia talenti» non controlla i prerequisiti (come prima).
- «bonus oggetto» resta in molte altre descrizioni dell'equipaggiamento: corretto solo l'Occhio di Abaddon (serve un lotto a parte).
- Journal di `feats.it.json`: tradotte tutte le etichette in inglese (25, nomi presi dalle dedizioni esistenti); restano i nomi propri (Harrower, Lich, Magus, Ranger).

## Seconda revisione (PR #578)
Talenti ripetibili per descrizione di nuovo aggiungibili (`isRepeatableFeat`); «Abbigliamento (Per il Deserto)» (sostituisce «da Deserto»); 9 condizioni maiuscole più 2 in `gmCheat.*`, con guardia `condizioniMaiuscoleUi.test.ts`; in Recuperare il Potere «indebolito/stordito» corretti in «Infiacchito/Stupefatto» come in inglese.

## Advisor
Una consultazione: ha aggiunto la guardia sui doppioni, i testi mancati (Scintilla Radiante, druido, ladro, ranger) e i test con `_id` e Car +2.
