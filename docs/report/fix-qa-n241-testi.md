# Fix QA n241: testi delle creature

- **Branch:** `claude/fix-qa-n241-testi`, da `origin/lavoro/migliorie-6` (867888065). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/486
- **Fonte:** `docs/report/qa-n241-ricontrollo.md` (branch `claude/qa-creature-n234`), fuori lista 3 e «Ricette da correggere».
- **File toccati:**
  - testi delle creature: `creatures-bestiary-texts/lotto-1.it.json` e `lotto-2.it.json`, `creatures-extra-texts/x04.it.json`;
  - report: `fix-qa-n240-testi.md`, `fix-qa-n240-codice.md` e questo;
  - glossario: la riga del QA n240 su Drain Life.

## Esito

| # | Punto | Esito |
|---|---|---|
| 1 | FL3, «risucchio vitale» nella prosa dei Wight | Corretto: 3 testi, ora «Prosciugare la Vita» |
| 2 | Ricette da correggere nei report | Corrette 4 ricette (libreria degli effetti, Respiro Cremisi, Presa Acida, Thunderstone) |
| 3 | Testi che citano le note «while posing as» / Inhabiting | Tradotti i 7 testi del Vermlek Centauro; il resto è nell'elenco sotto |

## 1. Drain Life nella prosa

Testi corretti:
- `lotto-1.it.json:4173`, Ultimo Rancore (Final Spite) del Wight dei Tumuli, comprese le varianti G4 e PFS 3-09. Prima: «…Punti Ferita temporanei da risucchio vitale». Ora: «…da Prosciugare la Vita».
- `lotto-1.it.json:4174`, Ultimo Rancore del Prowler Wight (anche Smokesight ed Elite). Stessa correzione.
  - In più, «Il prowler wight» è diventato «Il wight vagabondo».
  - Il motivo è uniformare il testo allo stesso file: Spawn Prowler Wight è già «Generare Wight Vagabondo» e la sua prosa dice «wight vagabondo».
  - Questo allineamento non era nel brief.
- `lotto-2.it.json:4208`, Lamento Funebre (Funereal Dirge) del Wight dei Tumuli. Prima: «…ai tiri salvezza contro il risucchio vitale». Ora: «…contro Prosciugare la Vita».

Le forme «da Prosciugare la Vita» e «contro Prosciugare la Vita» seguono un precedente: in `e02.it.json` (Final Spite del Wight) c'era già «da Prosciugare la Vita».

Ho fatto un controllo su tutti i testi delle creature: ogni voce con «drain life» nell'inglese ora contiene «Prosciugare la Vita» nell'italiano. In nessun testo resta «risucchio vitale». L'incantesimo di focalizzazione «Risucchio Vitale» (`spells.it.json`) non è stato toccato.

Nel glossario, la riga del QA n240 ora dice che Drain Life delle creature si rende «Prosciugare la Vita» anche nella prosa.

Ci sono ancora note su «Risucchio Vitale» in alcuni report vecchi: `creature-t06-t07.md`, `creature-t13-t15.md`, `evocazioni-e01-e03.md` e `evocazioni-e04-e06.md`. Raccontano scelte superate dal QA n240 e non sono ricette, quindi le ho lasciate come sono.

## 2. Ricette corrette

- **`fix-qa-n240-testi.md`, #0 (Drain Life).** Il controllo si fa solo nelle schede delle creature: la libreria degli effetti della scheda non contiene gli effetti del bestiario. Ho tolto la frase sulla libreria.
- **`fix-qa-n240-codice.md`, #19.** Il nome dell'incantesimo è «Respiro Cremisi» (Crimson Breath), non «Respiro del Dio Mantide». Ho cambiato il titolo e il termine da cercare. Il report è di un'altra sessione: ho toccato solo questa ricetta.
- **`fix-qa-n240-codice.md`, #18 (Presa Acida).** La ricetta indicava già la scheda. Ho aggiunto che il controllo si fa solo lì, perché Sfoglia non permette di scegliere il rango e mostra solo quello base.
- **`fix-qa-n240-testi.md`, Pietra Tonante.** Ho aggiunto che in Sfoglia → Equipaggiamento non c'è un oggetto Thunderstone: nel Remaster è «Pietra Esplosiva». «Pietra Tonante» compare solo nei testi, cioè in Kanker e nelle descrizioni di altri oggetti.

## 3. Note «while posing as» / Inhabiting

**Dove stanno le note.** Ho cercato «posing as», «Inhabiting a Centaur», «while piloting» e «while Dug In» nei dati Foundry. Le note che la scheda mostra accanto ai valori sono in tre creature:
- **Bestia Intagliata**:
  - CA «(24 while Dug In)»;
  - Furtività «when posing as a mundane wooden statue».
- **Vermlek Centaur (3-4 e 5-6)**:
  - CA «(23/26 while Inhabiting a Centaur Body)»;
  - Velocità «40 feet (while Inhabiting a Centaur Body) … (while not Inhabiting…)».
- **Yoh Souran**:
  - CA «42 while piloting Solar Jian II»;
  - tiri salvezza «+4 to all saves while piloting…».

La resa italiana di queste note è codice, affidato a un'altra sessione.

**Capacità che le citano.**
- **Bestia Intagliata:** nessuna capacità cita «posing as». Dig In e Top-Heavy citano «Dug In» e sono già italiani: «Finché ha Rafforzato la Posizione…». Non c'era niente da allineare.
- **Vermlek Centaur:** tutte e 7 le capacità erano ancora in inglese. Le ho tradotte in `x04.it.json`, ricalcando i testi già approvati del Vermlek (`t03.it.json`):
  - Contraccolpo delle Occasioni Sprecate;
  - Abbandonare il Corpo («Requisiti Il vermlek sta Abitando il Corpo del Centauro»);
  - Abitare il Corpo del Centauro;
  - Calpestare (CD 21 e CD 23);
  - Movimento Inquietante (CD 20 e CD 23).

  Lo script di controllo ora le dà tutte in italiano. Il testo di Movimento Inquietante con CD 20 è lo stesso del Veteran Vermlek, quindi anche quella capacità ora è italiana.

**Da segnalare alla sessione del codice.** Nei testi ho usato la forma del nome della capacità già approvato, «Abitare il Corpo del Centauro»: per esempio «sta Abitando il Corpo del Centauro». La nota della CA, nella ricetta codice #17, è «mentre abita un corpo di centauro». La differenza di/del e le maiuscole sono da uniformare.

**Rimasti in inglese.** Altre capacità citano stati simili ma appartengono a creature non tradotte. Fanno parte del grosso dei testi inglesi con nome italiano (10.899, QA n240) e non le ho tradotte qui:
- **Yoh Souran:** 5 capacità che citano «piloting» (Ancestral Airship Link, Deploy Countermeasures, I'll Get You into Position!, Punch It, Shake 'Em!).
- **Mengkare:** Change Shape («posing as the human wizard Lamond Breachton») e il resto della creatura.
- **Festering Vermlek e Veteran Vermlek:** Abandon Body, Inhabit Body, Unsettling Movement (la versione del Festering), Recoil (la versione del Veteran). I loro testi inglesi sono diversi da quelli del Vermlek di t03.
- **Altre creature:** Granite Vulture e Stone Spider (Bonded Vessel, Inhabit Vessel, Spirit Body, Reconstitution, Spirit Receptacle), Water Elemental Vessel, Silsyche, Lyrt Cozurn, The Caretaker, Xenia Spirit.

Il nome della creatura «Vermlek Centaur», ancora in inglese (FL8 del QA n241), non sta nei testi delle capacità: non l'ho toccato.

## Comandi

- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2`: 13 file verdi. I file sono creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, glossarioVietati, summonTexts (2 file), luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt e scansioneIt.
- Test isolati, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: 2 file e 3 test verdi. Questa config non accetta `--poolOptions.forks.maxForks=2` (RangeError), come dice già la lezione in `docs/lezioni/test-tipi-lint.md`.
- `npm run test:guardie`: tutto verde in 326 s, comprese le corse audit e isolati. È girato sullo stato finale dei testi.
- Script nello scratchpad (`vite-node`, con `collectBestiaryTexts` + `summonTextIt`): ho elencato i testi con «posing as», «inhabit», «piloting» e «dug in» e lo stato della traduzione di ognuno.

## Da ricontrollare nel browser

1. **Wight dei Tumuli:**
   - Passi: GM → Archivio creature, cerca «tumuli», apri «Wight dei Tumuli» (anche G4 e PFS 3-09).
   - Atteso in Ultimo Rancore: «Con questo Colpo non ottiene Punti Ferita temporanei da Prosciugare la Vita.»
   - Atteso in Lamento Funebre: «…penalità di stato di –2 ai tiri salvezza contro Prosciugare la Vita.»
2. **Prowler Wight:**
   - Passi: archivio, cerca «Prowler Wight» (anche Smokesight).
   - Atteso in Ultimo Rancore: «Innesco Il wight vagabondo è ridotto a 0 Punti Ferita Effetto Il wight vagabondo effettua un Colpo…», che finisce con «…da Prosciugare la Vita.»
3. **Vermlek Centaur (3-4) e (5-6):**
   - Passi: archivio, cerca «Vermlek».
   - Atteso: Abitare il Corpo del Centauro comincia con «(Manipolare) La maggior parte dei vermlek abita umanoidi Medi, ma Urxehl…».
   - Atteso: Abbandonare il Corpo contiene «sta Abitando il Corpo del Centauro» e «15 Punti Ferita».
   - Atteso: Calpestare dice «Media o più piccola; zoccolo; tiro salvezza base su Riflessi CD 21» (CD 23 nella 5-6).
   - Atteso: Movimento Inquietante dice «CD 20» (CD 23 nella 5-6).

## Decisioni richieste

Nessuna. Da passare alla sessione del codice: il nome di Inhabiting nella nota della CA e della Velocità del Vermlek Centaur. Vedi il punto 3.
