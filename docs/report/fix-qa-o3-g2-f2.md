# Fix QA giro 2 (ondata 3), area Esemplare e Sputare la Magia Ambientale (F2)

## Esito
Fatti tutti e quattro i punti, sul branch `claude/fix-qa-o3-g2-f2`, partito da `origin/lavoro/migliorie-6` (ba402ebef). La PR in bozza va verso `lavoro/migliorie-6`. Fonti: `qa-ondata3-g2-B.md` (ST2, FL-1, FL-2) e `qa-ondata3-g2-G.md` (righe 1, 11, 13, 18, 20).

## File e comportamento
1. **Etichette delle spunte −2 dell'Esemplare** (`src/utils/exemplarImmanence.ts`).
   - Le due spunte del tiro per colpire si leggono ora:
     - «-2 Il Cielo Porta una Fine: Colpo a distanza, danno spirituale»;
     - «-2 Colpo dello Spirito Fluente: secondo Colpo, danno spirituale».
   - In inglese: «-2 Heaven Rains an Ending: ranged Strike, spirit damage» e «-2 Flowing Spirit Strike: second Strike, spirit damage».
   - Prima si leggevano «-2 Freccia Celeste delle Lame Infinite» e «-2 Colpo dello Spirito Fluente».
   - Coerenza con le altre spunte dell'Esemplare: tutte hanno la forma «valore + `sourceIt`», cioè «<nome>: <effetto>». Per esempio «+2 Lama Scintillante: +2 spirituale» o «Sguardo…: colpo critico (…)». Il valore «-2» lo antepone già `OptionalModifierTicks`, quindi non è ripetuto nel testo.
   - I numeri non cambiano: bonus, selettori e id sono invariati. `nameIt`, letto dal registro dei tiri, resta com'era.
   - Le ricette dei passi 6 e 8 di `fix-st2.md` sono allineate al nuovo testo.
2. **Riga grezza dell'immanenza nel pannello** (`src/utils/situationalEffects.ts` e `src/utils/rollAtomWordsIt.ts`).
   - Regola del pannello, dopo la revisione della PR #447: la stessa spunta, con lo stesso id e lo stesso store, c'era già sotto la CA (`SurvivalHeader` con `acOptionalModifiers`; sul telefono la tab Difesa, `MobileCharacterSheet`). Nel pannello situazionale era quindi un doppione.
   - `generalPanelModifiers` (`src/utils/weaponOptionalModifiers.ts`) ora esclude le spunte che hanno solo il selettore `ac`: si spuntano solo sotto la CA. La traduzione di fonte e condizione resta, perché la usa la spunta sotto la CA (`OptionalModifierTicks`).
   - La fonte ora è il nome dell'ikon con «(immanenza)», preso da `getBuffDisplayName`, lo stesso usato in `ActiveConditions`. Non compare più `exemplar-ikon-immanence`.
   - Le tre condizioni scritte a mano dei buff d'immanenza sono tradotte nella nuova tabella `EXEMPLAR_IMMANENCE`, letta da `formatRollAtoms`:
     - Gaze: «contro gli attacchi a distanza»;
     - Spot: «contro gli attacchi in mischia (i nemici hanno −1 ai tiri per colpire in mischia contro di te)»;
     - Belt: «Disarmare, Afferrare, Spingere o Sgambettare (o i tiri salvezza per resistervi)».
   - Nessun termine nuovo: i nomi delle azioni vengono da `translations.ts`.
   - In inglese la fonte è «Gaze Sharp as Steel (immanence)» e la condizione resta «Against ranged attacks».
3. **«Pioggia di Colpi» → «Raffica di Colpi»** (`src/data/i18n/feats.it.json`, descrizione di Colpi Stordenti `8bMmGBO6gsMfWZk3`). Era l'unica occorrenza nei JSON i18n. Il glossario dice «Flurry of X» = «Raffica di X», e il prerequisito usa già «Raffica di Colpi».
4. **Sputare la Magia Ambientale**
   - (a) `src/components/desktop/levelSections.ts`: il dettaglio aperto dal piano dei livelli e dalla colonna di Creazione, cioè la riga `grantedAction-…` letta da `LevelSidebar`, usa ora lo stesso testo della carta Azioni (`getCharacterActions(...).rawDescription`): dadi del livello e tipo scelto con Versatile Mutation. La modifica vale solo per questa azione: le altre azioni concesse sono invariate.
   - (b) `src/components/desktop/SpitAmbientMagicCard.tsx`: l'etichetta dei tre tiri finisce con «(2d6 fire)». In `labelParts` è l'ultima parte. Nella finestra dei dadi `DamageLabel` la rende come formula più icona del tipo, con `title`/`aria-label` in italiano, come nelle altre finestre di danno.

Altri lettori controllati:
- spunte: `OptionalModifierTicks` (carta e finestra), `SituationalEffectsPanel` (usa `sourceIt`), `qaFixturesO3S4` `tickLabel`;
- testo dell'azione: `characterActions` (carta Azioni), `LevelSidebar` (`DetailModal` + `RichDescription`);
- buff: `ActiveConditions` (già con `getBuffDisplayName`);
- etichette dei tiri: `DamageFormula` (`DamageLabel`/`DamageTypeIcon`).

## Comandi eseguiti (con risultato)
- `npx vitest run` sui test pertinenti, con `maxForks=2`: `exemplarImmanence`, `fix3dActions`, `rafficaDiColpi`, `SpitAmbientMagicCard`, `rollAtomWordsIt`, `rollAtomLabel`, `buffDisplayName`, `levelSections`, `qaFixtures`: tutti verdi (2423 passati nell'ultimo giro d'area).
- `npx tsc -b`: pulito. `npx eslint` sui 9 file toccati: pulito.
- test:guardie: verde, uscita 0. Config principale: 4265 test passati e 30 saltati. Config audit: 160 passati. Config isolata: 2 passati. Durata circa 5 minuti, lanciato con il PC libero.
- `check:delegato --base origin/lavoro/migliorie-6 --allow "<12 file>"`, senza `--audit`: tutto OK (area, residui, i18n, tsc, eslint, fixture QA, 7 file di test verdi).

## Checklist
1. Test rosso prima del fix: sì, tutti e cinque (vedi sotto).
2. Stringhe in entrambe le lingue: sì. Ogni testo ha la versione EN e la IT, provate tutte e due nei test.
3. Nomi inglesi nell'interfaccia italiana: sì. Spariti lo slug e la condizione inglese. Il tipo «fire» nell'etichetta del tiro si vede come icona con la parola italiana.
4. Slug e `_id`: n.a. (nessun rilevatore nuovo).
5. Livello: sì. Il dettaglio del dardo è provato al 10° (3d6); i dadi per livello sono già coperti dal test DIF-2.
6. Righe inerti nel pannello: sì, controllato. La riga dell'immanenza cambia la CA mostrata, quindi resta.
7. Dati calcolati non salvati: sì, solo testo di resa.
8. Desktop e mobile: sì. Pannelli e carte sono condivisi; `levelSections` serve sia la barra desktop sia la tab Build mobile. Le schermate sono elencate sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a. (solo testi). Le frasi di regola sono già in `fix-st2.md` (War of Immortals rr. 1838, 2001).
12. Advisor: non consultato (punti piccoli e diretti).
13. Estensione ad altri oggetti: la traduzione delle condizioni copre tutti e tre i buff d'immanenza con condizione (Gaze, Spot, Belt), uno per uno nel test FL-2.
14. Test di tutta l'area: sì. Ho lanciato i file trovati con grep su `buff:exemplar`, `exemplar-ikon-immanence`, Spit, Heaven Rains, Flowing Spirit e `8bMm…`.
15. Tutte le strade dello stesso dato: sì. Spunta sulla carta, nella finestra e nel pannello; testo dell'azione nella carta Azioni e nel piano.
16. Collisioni e doppioni: gli id dei modificatori sono invariati, quindi nessuna collisione di chiavi.

## Test visti rossi prima del fix
- `src/utils/exemplarImmanence.test.ts` › «PR #447 review: an AC-only tick (Gaze immanence) is ticked under the AC, never also listed in the situational panel» (rosso: la riga dell'immanenza era nel pannello). Rune Ward non è stato provato: il test controlla in generale che nel pannello non resti nessuna spunta solo-CA.
- `src/utils/exemplarImmanence.test.ts` › «QA g2 ST2: the -2 ticks of Flowing Spirit Strike and Heaven Rains an Ending say the effect…»
- `src/utils/exemplarImmanence.test.ts` › «QA g2 FL-2: the conditional immanence rows (Gaze, Spot, Belt) name the ikon and read in Italian…» (rosso: `exemplar-ikon-immanence`)
- `src/data/i18n/rafficaDiColpi.test.ts` › entrambi i test
- `src/utils/fix3dActions.test.ts` › «il dettaglio del dardo nel piano dei livelli ha i dadi del livello e il tipo scelto…» (rosso: niente «3d6»)
- `src/components/desktop/SpitAmbientMagicCard.test.tsx` › «l'etichetta del tiro porta formula e tipo tra parentesi…» (rosso: etichetta senza «(3d6 bludgeoning)»)

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Fixture importate dalla UI: «Personaggi» → «Importa da file». Due larghezze, 1440 e 375.

1. **ST2, passo 6** (`O3S2-esemplare-trascendenza-L18`).
   - Passi:
     1. Armi → carta «Martello leggero» → «Riponi» (il Martello impugnato non ha una riga nell'inventario); poi Equipaggiamento → «Arco Lungo» → «Impugna». È il percorso corretto dalla #445.
     2. Effetti situazionali: accendi «Il Cielo Porta una Fine».
     3. Armi, carta «Arco lungo»: guarda le spunte sotto la carta.
     4. Clic sul tiro per colpire e guarda la finestra dei dadi.
   - Atteso: la spunta «-2 Il Cielo Porta una Fine: Colpo a distanza, danno spirituale», sotto la carta e nella finestra. In inglese (pulsante lingua) «-2 Heaven Rains an Ending: ranged Strike, spirit damage». Nessuna «Freccia Celeste delle Lame Infinite».
2. **ST2, passo 8** (`O3S2-esemplare-lama-fluente-L12`).
   - Passi:
     1. Effetti situazionali: accendi «Colpo dello Spirito Fluente».
     2. Armi, carta «Spira d'Aspide»: guarda le spunte e poi la finestra dei dadi del tiro per colpire.
   - Atteso: «-2 Colpo dello Spirito Fluente: secondo Colpo, danno spirituale», sotto la carta e nella finestra.
   - Sull'Ascia da battaglia non c'è nessuna spunta −2: è l'arma non legata.
3. **FL-2, riga dell'immanenza** (`O3S2-esemplare-spunte-L12`, ikon immanente «Sguardo Tagliente come l'Acciaio»).
   - Passi:
     1. Guarda la spunta sotto la CA: a 1440 nella testata Difesa in alto (`SurvivalHeader`); a 375 nella tab Difesa.
     2. Apri Effetti situazionali → gruppo «Modificatori opzionali per un tiro».
   - Atteso sotto la CA, in italiano: la spunta «+2 Sguardo Tagliente come l'Acciaio (immanenza) (solo se: contro gli attacchi a distanza)». In inglese: «+2 Gaze Sharp as Steel (immanence) (only if: Against ranged attacks)».
   - Accendendo la spunta, la CA sale di 2 (da registrare il valore prima e dopo). Spegnendola torna come prima.
   - Atteso nel pannello: in «Modificatori opzionali per un tiro» NON c'è nessuna riga dell'immanenza, né «exemplar-ikon-immanence».
4. **Colpi Stordenti** (`Q25-monaco-dinamo-L10`).
   - Passi: «Livello 4» (a 375: «Creazione» → «Livello 4») → «Talento di classe» → cerca «Colpi Stordenti» → dettaglio.
   - Atteso: la descrizione dice «Il potere concentrato della tua Raffica di Colpi…», e «Pioggia di Colpi» non compare. Il prerequisito resta «Raffica di Colpi».
5. **FL-1, dettaglio dal piano** (`O3S2-guerriero-ostilli-L8`, energia scelta: fuoco).
   - Passi:
     1. Effetti situazionali → «Scelte giornaliere» → «Mutazione Versatile» → «Fuoco».
     2. A 1440: nella barra dei livelli a sinistra (livello 2) clic sulla carta «Sputare la Magia Ambientale». A 375: «Creazione» → «Livello 2» → stessa carta.
   - Atteso: il dettaglio dice «2d6» seguito dall'icona o dalla parola del fuoco, senza «(1 + un quarto di (il tuo livello - 2)…)» e senza «perforanti». Il dettaglio è uguale a quello aperto dalla linguetta Azioni.
6. **Finestra dei dadi del dardo** (`Q20b-surki-ostilli-L6`, senza scelta: perforante, CD 22).
   - Passi: Azioni → carta «Sputare la Magia Ambientale» → «Danno (TS fallito) (2d6)».
   - Atteso: il titolo della finestra è «Sputare la Magia Ambientale — Danno (TS fallito) (2d6 [icona perforante])». L'icona ha `title`/`aria-label` «perforante».
   - Stesso schema per «Fallimento critico» (2d6 con ×2 sotto) e per la metà.
   - Nel registro dei tiri, la riga ha lo stesso testo.

## Non verificato
- Browser non aperto: le etichette sono verificate sulle stringhe prodotte dal codice, non a schermo.
- La forma esatta delle parti mostrate nella finestra (icona e testo tra parentesi) viene dal codice di `DamageLabel`.
- Le audit (`testoIt`, `testoEn`) non sono lanciate in locale: vanno fatte nei controlli completi del coordinatore.

## Nomi italiani nuovi
Nessuno: frasi composte da termini già presenti.
