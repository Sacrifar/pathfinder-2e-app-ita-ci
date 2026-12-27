# Stampa L3c: pagina 4 (incantesimi) e due seguiti

Branch `claude/stampa-L3c` (base `lavoro/effetti-stampa-forme` 0749986d2). Nessun push. Commit: 8b696384b (punto 2), 8c5746ebf (punti 1 e 3) + il commit con report e lezioni.

## Esito
Fatti i tre punti. `/sheet/:id/print` ha ora **3 pagine A4 fisse** (statistiche, livelli e inventario, biografia e azioni) e una **quarta, degli incantesimi, solo se il PG ha incantesimi, focus, innati, oggetti con incantesimi o rituali**. Il vecchio `window.print()` della scheda viva (L1) resta come ripiego Ctrl+P: `characterExport.ts` e `index.css` non toccati.

## Punto 1: pagina 4
- `src/utils/printSpellPage.ts` (nuovo, puro): parte da `getSpellPrintDataOrNull` (L2d: stessi numeri e liste del pannello, già in parità nei test di L2d) e lo trasforma in righe a altezza fissa: voce di incantesimi (tradizione · tipo, caratteristica, attacco, CD, competenza), trucchetti (n/limite), un blocco per rango con le caselle degli slot (spesi pieni; preparati: una casella e una riga per slot, esaurito = piena, vuoto = riga puntinata da compilare; spontanei: nomi noti e potenziati «↑R<rango proprio>», firma ★, «Repertorio n/limite»), slot ristretti (Fonte divina…), focus (punti, caselle spese piene, numeri propri, incantesimi col rango), innati (numeri della fonte come il pannello, frequenza ∞ / Costante / caselle usi), incantesimi da oggetti (con l'oggetto e gli usi), rituali (rango e costo). Azioni dell'incantesimo: ◆/◆◆/◆◆◆, «Libera»/«Reazione» a parole, tempi lunghi col testo localizzato.
- `src/components/print/PrintPage4.tsx` (solo presentazione), `PrintSheet.tsx` (monta la pagina solo se `buildPrintPage4` non è `null`), `print-sheet.css` (classi `ps-sp-*`, stesse altezze in mm di `LINE_MM`), 4 chiavi `print.*` nuove in en/it; il resto riusa chiavi esistenti (`traditions.*`, `spellcasting.type.*`, `spells.*`, `stats.focus*`, `proficiency.*`).
- **Capienza: decisione = una pagina sola con «+N altri», niente pagina in più.** Motivo: il numero di pagine resta fisso come per le altre (3 o 4), e anche un incantatore preparato a livello 20 (10 ranghi × ~4 slot + trucchetti, focus, innati) occupa circa 60-90 righe di 3,5 mm su 2 × 76 disponibili; più voci (classe + due archetipi) sono blocchi nello stesso flusso. Se non stanno, la seconda colonna chiude con «+N altri» col numero esatto di incantesimi e slot tolti (mai un taglio muto); le righe vuote da scrivere (repertorio e trucchetti non pieni) sono le prime a saltare. Se tutto sta in una colonna sola le due colonne si equilibrano a un inizio di rango/sezione.
- Test: `printSpellPage.test.ts` (16): chierico preparato con focus (slot 3+3+2, nomi = quelli dei dati, caselle, focus, italiano), stregone spontaneo (potenziati, firma, caselle, repertorio), guerriero con dedica da Mago + innati + rituale, PG senza incantesimi → `null`, flusso a due colonne (equilibrio, intestazioni orfane, «+N altri» col conteggio esatto, righe vuote che saltano); `PrintPage4.test.tsx` (3, presentazione); `PrintSheet.test.tsx`: PG vuoto → 3 sezioni e nessuna `data-page="4"`, chierico → 4.

## Punto 2: talenti pianificati (seguito L3b)
`PrintLevelSlot.planned` (`printLevels.ts`) quando `feat.level > character.level`; `PrintPage2` aggiunge `ps-slot-planned` (corsivo, peso normale: in stampa il colore è forzato a nero). Test: chierico L5 con un talento di livello 7 → `planned: true`; livelli ≤ 5 e slot vuoti no; riportato a livello 7 il segno sparisce (nulla è stato cancellato). Presentazione in `PrintPages23.test.tsx`.

## Punto 3: riga Rigenerazione (seguito)
`PrintSheet.tsx`: la riga «Rigenerazione:» compare solo se `defenses.regeneration` ha voci (layoutPage1 non la conta). Test in `PrintSheet.test.tsx`: Chierico senza rigenerazione → nessuna riga («Regeneration» assente, «Fast healing:» presente); con l'effetto Regenerate → «Regeneration:» + «15 (deactivated by acid, fire)» e in italiano «Rigenerazione:».

## Comandi e risultati
- `npx vitest run src/utils/printSpellPage.test.ts src/components/print src/utils/printPages.test.ts src/utils/printLayout.test.ts src/utils/printSheet.test.ts src/utils/printSpells.test.ts src/utils/printSpellsPanelParity.test.ts src/utils/printLevels.test.ts src/utils/regeneration.test.ts` → verde (30 + 78 nelle ultime due tornate).
- `npx tsc -b` → 0 errori. `npx eslint` sui file toccati → pulito.
- Browser (porta 5300, un solo Chromium 1248, server fermato a fine lavoro): `PRINT_MODE=route node scripts/qa/print-pdf.mjs` → **9/9 ok**: investigatore (4 pagine, innati Esoterica con 3 righe di numeri), chierico L5 (4), guerriero (3, nessuna P4), cineta L12 (4: solo gli incantesimi da oggetti, senza numeri), molte-righe (3), biografia-azioni (4, come la cineta), chierico L9 `stampa-incantesimi-L9` (4: 19 incantesimi, 2 slot vuoti, focus, rituale, Fonte divina), bardo spontaneo (4: caselle di slot, repertorio, righe da scrivere, focus), strega preparata (4). Per ogni PG: pagine = sezioni, 0 pagine vuote, angoli bianchi, 0 elementi oltre il bordo inferiore, 0 colonne che non contengono le loro righe, ogni voce e ogni incantesimo non accorciato dal CSS presente nel testo della pagina 4 del PDF, attacco incantesimo scritto dove ci sono numeri. Scatti e PDF in `print-out` dello scratchpad (non versionati).
- `scripts/qa/print-pdf.mjs`: pagine attese 3 o 4 per PG (elenco `WITH_SPELLS`), controlli P4; nuova fixture `scripts/qa/fixtures/stampa-incantesimi-L9.json` (derivata da `G-chierico-L5`: livello 9, slot preparati ai ranghi 1-5, focus, rituale; gli innati scritti a mano si perdono al ricalcolo, vedi `docs/LEZIONI-AGENTI.md`).

## Termini IT nuovi (da confermare)
«Incantesimi da oggetti» (titolo della sezione), «Repertorio» (n/limite per rango), «CD» (già in uso), «R» come abbreviazione di Rango (`R3`, `↑R1` = potenziato dal rango proprio 1). Riusati: «Trucchetti», «Incantesimi di focalizzazione», «Punti focalizzazione», «Incantesimi innati», «Rituali», «Costante».

## Non verificato
- Dialogo di stampa vero di Chrome/Edge (solo `page.pdf` con `preferCSSPageSize`); Chrome stabile non provato (Chromium 1248 sì).
- Suite completa e lint globale non lanciati (solo i file toccati e i test mirati). `check:delegato`: vedi il messaggio al coordinatore.
- PG con molte voci reali (classe + due archetipi, livello 20 pieno): la capienza è provata dai test del flusso e dal chierico L9, non da un PG reale così pieno; «+N altri» sulla pagina 4 non compare in nessuna fixture.
- Incantesimi innati da fonti diverse da Carisma/Esoterica (più righe di numeri) provati solo con l'investigatore.
- A 375 px non rilanciato (la pagina scorre di lato come in L3a/L3b).
- I nomi lunghi di incantesimo troncati con «…» dal CSS non si leggono per intero sulla carta (contati nel controllo PDF ma non cercati).

## Da ricontrollare nel browser (1440 e 375)
- `/sheet/<PG>/print` con `stampa-incantesimi-L9` e con `G-bardo-composizioni-L5`: pagina 4 a due colonne equilibrate, caselle piene/vuote, righe puntinate da compilare.
- Dialogo di stampa vero: anteprima = 4 pagine per un incantatore e 3 per un guerriero, nessuna pagina bianca finale.
- Un PG con talento salvato sopra il suo livello (es. chierico L5 con un talento di livello 7): in corsivo nella tabella.
- Fixture `stampa-incantesimi-L9`: aggiungere una riga alla tabella «Personaggi pronti» di `docs/QA-PLAYBOOK.md` (il coordinatore; fuori dall'area di questo brief).

## Ritocchi (revisione pf2e-reviewer)
1. **Rango dei focus** (`printSpellPage.ts`): i focus non trucchetto stampano `getAutoHeightenRank(character.level)` (metà livello per eccesso), non il rango proprio; `buildSpellPageLines(data, language, level?)` riceve il livello (senza, resta il rango proprio). Test: chierico L5 con Dazzling Flash → R3, stesso PG a L9 → R5.
2. **Costo del rituale**: `note` col costo solo in inglese; in italiano la riga del rituale non ha costo (testo inglese non tradotto). Test en/it.
3. **Talenti gratuiti planned** (`printLevels.ts`): nuovo `PrintLevelRow.plannedFreeFeats` (nomi dei `freeFeats` con livello > livello PG); `LevelLine` «features» ha `planned?: string[]` e `PrintPage2` mette in corsivo (`ps-slot-planned`) solo quei nomi nella riga «a, b, c». Toccato anche `printLayoutPages.ts` (fuori dall'elenco del brief, ma è il tramite fra dati e riga: 4 righe). Test: PG L5 con talento bonus di livello 7 → planned; livello 3 no; riportato a L7 sparisce; render in `PrintPages23.test.tsx`.
4. **«Libera/Reazione»**: chiavi `print.cost.free` / `print.cost.reaction` in en.ts e it.ts (`actions.free` in italiano è «Gratuita», quindi non riusabile: la stampa scriveva «Libera»); `castOf` usa `makePrintTranslator`. Test su incantesimi reali a azione libera e reazione, en/it.
5. **Glossario**: riga «Incantesimi da oggetti» (e Repertorio, R, Libera/Reazione) in `docs/GLOSSARIO-IT.md`.

Verifiche: `npx vitest run` sui test print* (9 file, 100 test) verde; `npx tsc -b` 0 errori; eslint sui file toccati pulito. Non rilanciato il PDF nel browser (modifiche di dati/testi, nessun cambio di altezze di riga). Da ricontrollare nel browser: chierico L5 con un talento bonus di livello 7 in corsivo nella riga dei talenti gratuiti.
