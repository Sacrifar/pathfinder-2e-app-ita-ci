# Stampa L3b: pagine 2 e 3

Branch `claude/stampa-L3b` (base `origin/lavoro/effetti-stampa-forme` 7852f11eb). Nessun push. Commit: ff27f94db (pagine, layout, test), 20828b88b (inventario adattivo, azioni a 0 righe, fixture, controlli PDF) + il commit con report e lezioni.

## Esito
Fatto. `/sheet/:id/print` ora ha **3 pagine A4 fisse**: P1 statistiche (invariata), P2 tabella livelli 1-20 + inventario + ricchezza, P3 biografia, note, alleati/nemici/organizzazioni, azioni. P4 incantesimi resta a L3c.

## File
- `src/utils/printPages.ts` (nuovo): `buildPrintPage2` (= `getFeatsByLevel` + `getInventoryGroups`), `buildPrintPage3` (campi biografia, divinità con editti/anatema, note, `getPrintActions`), `htmlToPlainText` (le note della scheda sono HTML dell'editor: paragrafi/elenchi → righe, entità decodificate). Nessuna formula nuova.
- `src/utils/printLayoutPages.ts` (nuovo, puro): capienza. `layoutLevelTable` (righe adattive, la più alta si accorcia per prima, «+N altri» in cella), `layoutInventory` (due colonne, intestazione mai sola in fondo, righe vuote da scrivere, «+N altri» come ultima riga), `layoutPage2` (inventario e tabella si dividono 280 mm: l'inventario parte da quanto gli serve, min 8 / max 17 righe per colonna, ciò che la tabella non usa torna all'inventario come righe vuote), `clampLines` / `clampPage3Box` (testo a righe fisse con «…»), `layoutActions` (testo da 4 a 0 righe per scheda, poi «+N altri»).
- `src/utils/printLayout.ts`: solo `moreLabel` esportata (era nel componente).
- `src/components/print/PrintPage2.tsx`, `PrintPage3.tsx`, `printParts.tsx` (Field/Section/PageHead tolti da `PrintSheet.tsx`), `PrintSheet.tsx` (monta le tre pagine; intestazione P2/P3 = nome + «Livello N · classe»).
- `src/styles/print-sheet.css`: regole `ps-*` delle pagine 2-3 nello stesso file di L3a (unico CSS della vista di stampa, vedi CSS-MAPPA/report L3a). Altezze in mm uguali alle costanti di `printLayoutPages.ts`.
- `src/i18n/en.ts`, `it.ts`: 21 chiavi `print.*` nuove; il resto riusa chiavi esistenti (`builder.*Feat`, `builder.skillIncrease`, `builder.abilityBoost`, `currency.*`, `biography.*`, `deity.edicts/anathema`).
- Fixture nuova `scripts/qa/fixtures/stampa-biografia-azioni-L5.json` (derivata da `E-cineta-weapon-infusion-L5`: biografia completa, divinità Abadar, note lunghe con elenco, 20 oggetti, 11 azioni). `scripts/qa/print-pdf.mjs`: default 3 pagine e nuova fixture, controlli P2/P3 (sotto).
- Test: `printPages.test.ts` (10), `PrintPages23.test.tsx` (2), `PrintSheet.test.tsx` (+1: 3 sezioni, 20 righe di livello, etichette IT).

## Contenuto
- **P2**: 20 righe livello. Colonna sinistra = slot di stirpe, generali, abilità + riga «Incremento di caratteristica · Aumento abilità: X» (X = `________` se non scelta); destra = slot di classe e archetipo, talenti gratuiti e privilegi di classe (liste «a, b, c»). Slot non scelto = riga con etichetta del tipo e sottolineato puntinato. Inventario: gruppi In mano / Indossati / Consumabili / Gemme e opere d'arte / Altri oggetti, riga per oggetto con quantità, contenitore, casella piena se investito e Ingombro della pila; fascia con Ingombro totale (= `getBulkStatus.currentBulk`, soglia di sovraccarico e massimo), investiti n/10 e ricchezza MP · MO · MA · MR.
- **P3**: riquadro schizzo (immagine solo se `data:` URL, altrimenti vuoto), etnia, nazionalità, luogo, età, genere e pronomi, altezza, peso (una riga, «…» se lunghi), aspetto, atteggiamento, divinità + credenze, editti, anatema, piaceri, odi, motti, note di campagna (5 righe), alleati/nemici/organizzazioni (5 righe), azioni a due colonne (simbolo ◆/◆◆/◆◆◆ o «Libera»/«Reazione», nome, tratti, innesco, testo troncato).

## Decisioni
- **Segno «non valido» (decisione aperta da L2c)**: nome del talento **barrato** + «(non valido)» in corsivo piccolo a destra. Resta leggibile in bianco e nero e non serve un glifo. Test di presentazione in `PrintPages23.test.tsx`.
- Slot di classe e archetipo a destra con i privilegi, il resto a sinistra (come la scheda ufficiale «Ancestry and General / Class Feats and Features»; i talenti di abilità stanno a sinistra).
- Editti e anatema della divinità sono in **inglese** anche nella scheda italiana: i dati del gioco non hanno traduzione (come in `DeityBrowser`). Il nome della divinità è localizzato.
- Il Chierico non ha azioni intrinseche (`getPrintActions` vuoto, nota L2c): «ogni azione di classe ha una riga» è provato con la Cineticista (11 azioni) e l'Alchimista; sul Chierico il riquadro azioni resta vuoto.
- Un PG con molte azioni (Evocatore con eidolon: 29) mostra 20 schede con solo nome/tipo/tratti e «+9 altri»: limite di capienza dichiarato, non un taglio muto.
- Terminologia IT nuova (da confermare): «Gemme e opere d'arte», «sovraccarico oltre N · max M», «Investiti», «Schizzo del personaggio», «Genere e pronomi», «Divinità o filosofia», «Atteggiamento», «Note di campagna», «Azioni e attività», «(non valido)».

## Bug trovato dai test
`htmlToPlainText` produceva righe vuote tra paragrafo ed elenco (`</p>` + `<li>` davano due a capo): corretto con un solo a capo tra righe.

## Comandi e risultati
- `npx vitest run src/utils/printPages.test.ts src/components/print src/utils/printLayout.test.ts src/utils/printSheet.test.ts src/utils/printLevels.test.ts src/utils/printInventory.test.ts src/utils/printActions.test.ts` → 65/65 verdi.
- `npx tsc -b` → 0 errori. `npx eslint` sui file toccati → pulito.
- Prove: Investigatore L5 — i talenti salvati con slug (natural-skill L1, known-weaknesses L1, toughness L3, general-training L5) compaiono al livello atteso, e `toughness` salvato con l'`_id` Foundry compare uguale; oggetti dell'inventario = oggetti dell'equipaggiamento, ciascuno con Ingombro, totale = `getBulkStatus(c).currentBulk`; tabella in 280 mm senza «+N altri».
- Browser (porta 5280, un solo Chromium, server fermato): `PRINT_MODE=route node scripts/qa/print-pdf.mjs` → **6/6 ok** (investigatore, chierico, guerriero, cineta L12, molte-righe, biografia-azioni): 3 pagine A4 su ciascuno, 0 pagine vuote, angoli bianchi, 0 elementi oltre il bordo inferiore, 0 `.ps-clamp` con testo oltre il riquadro, 20 righe di livello, ogni talento/oggetto/azione non accorciato dal CSS presente nel testo del PDF, Ingombro e ricchezza presenti, `?print=1` una sola volta, Menu → Stampa apre la rotta. In più Evocatore (29 azioni) e Cineta L5: ok. Scatti 1440 e PDF in `print-out` dello scratchpad (non versionati).
- Misure usate per tarare le costanti (Chromium 1248): riga di tabella 3 mm di testo + 1,55 di spazi; riga inventario 3,4 mm; riquadro biografia 0,6+0,8+0,6+etichetta 2,6 + righe da 3,1 mm; pagina 280 mm utili.

## Non verificato
- Dialogo di stampa vero di Chrome/Edge (solo `page.pdf` con `preferCSSPageSize`); Chrome stabile non provato.
- Suite completa e lint globale non lanciati (solo i file toccati). `check:delegato`: vedi il messaggio al coordinatore.
- A 375 px non rilanciato (la pagina scorre di lato come in L3a).
- Le righe di testo troncate dal CSS con «…» (nome lungo di talento o azione) non si leggono per intero sulla carta: sono contate dal controllo PDF ma non cercate.
- Il troncamento dei testi usa una stima di caratteri per riga (`PAGE3_CHARS`, `ACTION_CHARS`): con un font di sistema diverso da Arial le righe possono contenere meno caratteri; il riquadro ha comunque `overflow: hidden` (taglio senza «…»).

## Da ricontrollare nel browser (1440 e 375)
- `/sheet/<PG>/print` con la fixture `stampa-biografia-azioni-L5`: P2 (tabella, inventario in due colonne con righe vuote) e P3 (biografia, note troncate con «…», 11 schede d'azione); a 375 la pagina scorre di lato.
- Dialogo di stampa vero: anteprima = 3 pagine, nessuna pagina bianca finale, caselle piene (investito) nere.
- PG con archetipo gratuito e talento di stirpe non valido: nome barrato + «(non valido)» nella tabella.
- Fixture `stampa-biografia-azioni-L5`: aggiungere una riga alla tabella «Personaggi pronti» di `docs/QA-PLAYBOOK.md` (il coordinatore; fuori dall'area di questo brief).

## Ritocchi (revisione Coord-A)
Fatti i punti 1-3; il punto 4 NON è fatto (budget di sessione esaurito).
1. **Editti/anatema tradotti (M)**: `printPages.ts` usa `getDeityText(deity, 'edicts'|'anathema', language)` (fallback inglese). Test in `printPages.test.ts`: Abadar in italiano = testo di `DEITY_BLOCKS`, non l'inglese. (Corregge la decisione «restano in inglese» sopra.)
2. **Tratti delle azioni (M)**: `PrintPage3` riceve `language` e usa `localizeTrait(tr, language, t)` (come il resto dell'app); `PrintPages23.test.tsx`: con traduttore italiano esce «Attacco», non `attack`.
3. **Title oggetto investito (B)**: `PrintPage2` usa `gear.invested`.
4. **Talenti sopra il livello corrente in grigio/corsivo (B)**: DA FARE. Idea: `PrintLevelSlot` ottiene `planned?: true` quando `feat.level > character.level` (in `printLevels.ts`, il livello del PG è già in `character.level`), `PrintPage2` aggiunge la classe `ps-slot-planned` (CSS: `font-style: italic; color: var(--ps-muted)`; il blocco globale di stampa forza `color: black !important`, quindi in stampa va usato `font-style: italic` + `font-weight: normal`, non il solo grigio). Test: talento di livello 7 su PG di livello 5 → `planned`.
Comandi: vitest su `src/components/print` + `printPages.test.ts` 18/18; `npx tsc -b` 0; eslint pulito. `check:delegato` e `print-pdf` NON rilanciati dopo i ritocchi.
