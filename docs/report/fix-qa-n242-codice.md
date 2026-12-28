# Fix QA n242: parte di codice e interfaccia

Lotto «fix-qa-n242-codice». Branch `claude/fix-qa-n242-codice`, nato da `origin/lavoro/migliorie-6` (`aad40d055`). PR in bozza verso `lavoro/migliorie-6`.
Fonte: `docs/report/qa-n242.md` (branch `claude/qa-creature-n234`): KO 7b, «Ricette da correggere», fuori lista FL1, FL3, FL5, FL7, FL8, FL10, FL11.

## Esito per punto

| # | Voce | Esito | Cosa è cambiato |
|---|---|---|---|
| 1 | FL1 (media): «tramite Intrattenere» mai visibile | fatto, con test | Dettagli sotto. |
| 2 | KO 7b: testo lungo della stirpe Elementale | ricetta corretta | Scelta sotto. |
| 3 | FL3: «per Make An Impression» nel talento Versatile Performance | fatto, con test | Corretto per ogni azione con parole brevi nel nome. Dettagli sotto. |
| 4 | FL5: «di 2° Rango» nelle pergamene | fatto, con test | Le pergamene dal 2° al 9° rango ora dicono «rango» minuscolo, come quelle di 1° e 10° (`equipment.it.json`). Le bacchette restano «(Incantesimo di N° Rango)», tutte uguali fra loro: il QA le ha date OK. Test `scrollRankNamesIt.test.ts`. |
| 5 | FL7: Cat's Eye Elixir «to Flat DC 5» | fatto, con test | Dettagli sotto. |
| 6 | FL8: Élite della Bestia Intagliata | non riprodotto; leggibilità migliorata, con test | Dettagli sotto. |
| 7 | FL10: «Stirpe» due volte nella barra laterale dello Stregone | fatto | Il privilegio Bloodline ora si chiama «Stirpe Magica» (`classFeatureNamesIt.ts`, maiuscola dopo la revisione #518). Lo stesso nome vale per la scelta della specializzazione (`classSpecializations.ts`). La stirpe del personaggio resta «Stirpe». Le stirpi singole restano «Stirpe: Elementale» ecc. |
| 8 | FL11: «Deceptive Tactics:» in `it.ts` | fatto | «Tattiche Ingannevoli:», il nome del talento in `feats.it.json`. |
| 9 | Ricette: ciarlatano e guerrafondaio | annotato | Nell'archivio si trovano solo come «Charlatan» e «Warmonger». I nomi delle creature li traduce un altro lotto; qui non cambia niente. Quando quel lotto sarà unito, le ricette dovranno cercare il nome italiano. |

### 1. FL1, Versatile Performance nelle azioni di abilità

**La regola.** Il talento (description completa, Player Core) permette di usare Intrattenere al posto di:
- Diplomazia, per Fare Buona Impressione;
- Intimidire, per Demoralizzare;
- Inganno, per Impersonare, con una recitazione.

L'azione base resta disponibile: è una scelta in più.

**Il difetto.** `SkillActionsModal.tsx` aggiungeva la variante solo se l'azione base mancava. Queste tre azioni non richiedono addestramento e ci sono sempre, quindi la variante non compariva mai.

**Ora** la variante «tramite Intrattenere» è una voce in più, subito dopo l'azione base:
- aprendo Diplomazia, Intimidire o Inganno compare la variante di quell'abilità;
- aprendo Intrattenere compaiono tutte e tre.

**Perché serve davvero.** La riga sotto il nome mette a confronto i due modificatori della scheda, per esempio «Usando Intrattenere (+12) al posto di Diplomazia (+3)». Così al tavolo si vede subito quale prova conviene.

**Codice:**
- l'elenco delle varianti è in `versatilePerformance.ts` (`versatilePerformanceActionsFor`);
- i modificatori arrivano da `DesktopCharacterLayout` (prop `skillModifiers`);
- stringa nuova `skillAct.usingPerformanceMods`, in IT ed EN.

**Test:** `SkillActionsModal.versatilePerformance.dom.test.tsx`, 5 test:
- le varianti seguono il testo del talento;
- Diplomazia, Intimidire e Inganno mostrano la variante con i modificatori;
- Intrattenere mostra tutte e tre le azioni;
- senza il talento non compare nessuna variante.

### 2. KO 7b, la scelta

Ho corretto la ricetta e non ho mostrato la descrizione lunga, con la scheda da tavolo come criterio. La descrizione lunga della stirpe (`classFeatureDescriptionsIt/sorcerer.ts`) elenca quattro cose, e la modale dello Stregone le mostra già in forma ordinata:

| Dato | Dove si vede già |
|---|---|
| Tradizione | Panoramica |
| «Abilità della stirpe: Intimidire, Natura» | Panoramica |
| Incantesimi dono e della stirpe | scheda Incantesimi |
| Magia del Sangue, con la scelta dell'effetto | Panoramica |

Il resto del testo lungo sono rimandi («vedi Influenze Elementali più avanti») e la tabella delle influenze, che si sceglie una volta sola. Mostrarlo ripeterebbe le stesse informazioni in forma più lunga.

La ricetta 7 di `uniformazioni-notte.md` ora si aspetta la riga «Abilità della stirpe: Intimidire, Natura» nella Panoramica.

### 3. FL3, nomi delle azioni con parole brevi

**Causa.** `[[/act make-an-impression]]` diventava «Make An Impression», con le iniziali maiuscole. Il nome dell'azione invece è «Make an Impression», quindi la traduzione non si trovava.

**Correzione.** Se il nome non si trova, ora si riprova con le parole brevi in minuscolo (an, a, the, of, to…), in `pf2eAnnotationParser.ts`, `replaceInlineCommand`, solo in italiano. Vale per tutte le azioni di questo tipo, non solo per questo talento.

**Test** in `pf2eAnnotationParser.test.ts`:
- «per Fare Buona Impressione e»;
- Create a Diversion tradotto;
- il talento intero senza nomi d'azione in inglese.

### 5. FL7, Cat's Eye Elixir

**Il difetto.** Nell'app in inglese l'elisir diceva «reduce the flat check to target Hidden creatures to Flat DC 5». La frase nomina già la prova semplice, quindi ora dice «to DC 5».

**Correzione.** La funzione nuova `labelEnglishFlatChecks` dà all'annotazione l'etichetta «DC 5». Lavora solo nei due percorsi di visualizzazione in inglese:
- `cleanDescriptionForDisplay`;
- la vista ricca, `parseDescriptionBlocks`.

**Perché non in `cleanAndParseDescription`.** Lì il testo inglese fa da chiave per i testi italiani delle creature, e la stessa frase compare in diverse creature: monster core, npc core, bestiari d'avventura. Cambiarlo avrebbe staccato quelle traduzioni. Un test lo controlla.

**In italiano** il testo era già giusto: «riduci la CD della prova semplice … a 5».

### 6. FL8, Élite della Bestia Intagliata

**Non riprodotto.** Il valore dopo la freccia è completo: «2d8+7 contundente più Sgambettare». L'ho verificato due volte:
- con un test sulla creatura vera;
- sul server del QA, porta 5181, archivio → Bestia Intagliata → Élite, leggendo il DOM.

**La causa probabile** è la colonna stretta, circa 174 px. Il testo va a capo e «→ 2d8+7» finisce a fine riga, mentre «contundente più Sgambettare» scende sotto, mescolato al valore «prima».

**Correzione.** I valori «prima» e «dopo» sono ora blocchi in linea (`gm-creatures.css`, `.gm-adjust-from` / `.gm-adjust-to`). Quando vanno a capo, il valore nuovo sta intero sulle sue righe. L'ho provato iniettando la regola nella pagina del QA: i valori brevi («+15 → +17») restano su una riga.

**Test** in `GMMonsterStatBlock.qaN241.dom.test.tsx`:
- la riga della Bestia Intagliata;
- un controllo puro su sei forme di danno, con +2 e −2: il valore «dopo» ha gli stessi pezzi di quello «prima», cambia solo il primo numero.

Le forme di danno controllate:
- effetto del Colpo;
- persistente;
- spinta;
- afferrare migliorato;
- danno a schizzo;
- effetto extra.

## Comandi eseguiti

| Comando | Esito |
|---|---|
| Test mirati (`--poolOptions.forks.maxForks=2`): 36 file | 681 verdi |
| `npx eslint` sui 14 file `.ts`/`.tsx` toccati | 0 errori, 4 avvisi già presenti prima (export in `DesktopCharacterLayout.tsx`, `any` in `pf2e-loader.ts`) |
| `npx tsc -p tsconfig.json --noEmit` | pulito |
| Revisione #518, test mirati: parser, vista ricca, creatureTextKey, creatureTextGuards, stirpi nuove, SorcererModal, bloodlineSkills, sorcererGaps, levelSections, scansioni delle descrizioni, parità IT/EN, glossario vietati, Versatile Performance (21 file) | tutti verdi |
| Revisione #518, `npx tsc -p tsconfig.json --noEmit` ed eslint sui file toccati | puliti (0 errori, 3 avvisi `any` già presenti in `pf2e-loader.ts`) |
| Revisione #518, `npm run test:guardie -- --skip-audit` | verde in 231 s |

I 36 file di test comprendono:
- parser e vista ricca;
- tutte le scansioni delle descrizioni (markup, tiri salvezza, prova semplice);
- livelli della barra laterale e Stregone;
- statblock GM;
- parità IT/EN, glossario vietati, nomi duplicati, stampa.

## Cosa NON è verificato

- `test:guardie -- --skip-audit`: lanciato dopo la revisione #518, verde. L'ultima correzione di B2 (il link a un'altra voce non blocca l'etichetta) è venuta dopo le guardie ed è coperta dai test mirati, non da un secondo giro.
- Suite completa, `test:isolated`, build e audit: in CI o al coordinatore.
- I testi italiani delle creature non dipendono dalle modifiche: il percorso delle chiavi inglesi non cambia. Gli orfani di `test:isolated` però non li ho lanciati.
- Nel browser ho visto solo FL8, sul server del QA, con la regola CSS iniettata a mano. Il resto è coperto dai test, non dal browser.

## Da ricontrollare nel browser

1. **FL1, Bardo con Versatile Performance**
   - Fixture: QLV-09 Bardo LV L15, musa Polimata. Clic sul nome di Diplomazia, poi Intimidire, Inganno e Intrattenere. A 1440 e a 375.
   - Atteso in Diplomazia: «Fare Buona Impressione» e subito sotto «Fare Buona Impressione (tramite Intrattenere)», con «Usando Intrattenere (+N) al posto di Diplomazia (+M)» e i valori della scheda.
   - Atteso in Intimidire e Inganno: lo stesso, con Demoralizzare e Impersonare.
   - Atteso in Intrattenere: le tre voci «(tramite Intrattenere)».
2. **FL3, Versatile Performance**
   - Passi: Sfoglia → Talenti, Versatile Performance (IT).
   - Atteso: «… invece di Diplomazia per Fare Buona Impressione e invece di Intimidire per Demoralizzare …», nessun «Make An Impression».
3. **FL5, pergamene**
   - Passi: Sfoglia → Equipaggiamento, cerca «Pergamena di Incantesimo».
   - Atteso: dal 1° al 10° sempre «di N° rango» minuscolo.
4. **FL7, Cat's Eye Elixir (app in inglese)**
   - Passi: Browse → Equipment.
   - Atteso: «…to target Hidden creatures to DC 5, and you don't need…».
   - In italiano invariato: «… a 5».
5. **FL8, Bestia Intagliata**
   - Passi: GM → Archivio creature → Carved Beast → Élite, a 1440 e a 375.
   - Atteso: riga «Danno: Statua» con «2d8+5 contundente più Sgambettare», la freccia e «2d8+7 contundente più Sgambettare» come blocco unico.
   - Atteso nelle righe brevi: «+15 → +17» su una riga.
6. **FL10, Stregone**
   - Fixture: Q22 Stregone Bastone QA L5.
   - Atteso nella barra laterale al livello 1: «Stirpe» per la stirpe del personaggio e «Stirpe Magica» per il privilegio Bloodline.
   - Atteso nella scelta della specializzazione: «Stirpe Magica».
   - La scheda della modale dice ancora «Stirpe (Elementale)»: è l'etichetta `sorcerer.bloodline`, voluta, perché lì non c'è ambiguità.
7. **KO 7b, ricetta corretta**
   - Passi: lo stesso Stregone con la stirpe Elementale, modale di classe → Panoramica.
   - Atteso: «Abilità della stirpe: Intimidire, Natura».
8. **FL11, Comandante con Deceptive Tactics**
   - Passi: azioni di Inganno → Creare un Diversivo.
   - Atteso: la nota comincia con «Tattiche Ingannevoli:».
9. **Revisione #518 B2, app in inglese**
   - Passi: Browse → Feats, Versatile Performance.
   - Atteso: «… for Diplomacy to Make an Impression …», con «an» minuscolo, non «Make An Impression».
   - Nel GM, in inglese, le creature restano come prima («Make An Impression»): è voluto, vedi sotto.
10. **Revisione #518 P1, stirpi dello Stregone**
   - Passi: nuovo Stregone, scelta della Stirpe Magica, in italiano e in inglese, a 1440 e a 375. Si legge il dettaglio di ogni stirpe nel selettore.
   - Atteso per Elementale: «Tradizione: primordiale. Abilità della stirpe: Intimidire, Natura. Magia del Sangue (Furia Elementale): …», senza resistenze.
   - Atteso per Draconica: «Tradizione: quella del tuo esemplare di drago …», senza resistenze né arma a soffio.

## Revisione #518

- **B1.** «Stirpe Magica» con la maiuscola, in `classFeatureNamesIt.ts` e in `classSpecializations.ts`. Il glossario ha la riga nuova «Bloodline (privilegio dello Stregone, nome del privilegio) = Stirpe Magica».
- **B2.** In inglese i comandi `[[/act make-an-impression]]` e `[[/act cast-a-spell]]` senza etichetta ora si leggono «Make an Impression» e «Cast a Spell».
  - **Differenza dal brief.** Il brief diceva che le chiavi delle creature non cambiano. Invece cambierebbero. La chiave di un testo italiano di creatura è l'hash (cyrb53) dell'output inglese di `cleanCreatureText`, che usa `cleanAndParseDescription` in inglese. Le creature con `[[/act …]]` senza etichetta danno quindi «Make An Impression». Ventisei file di testi italiani delle creature conservano quel testo inglese esatto nel campo «en», con 42 occorrenze: «Make An Impression» 35, «Command An Animal» 3, «Palm An Object» 3, «Maneuver In Flight» 1. Esempi: `creatures-bestiary-texts/lotto-2.it.json` (ciarlatano, mitflit) e `creatures-tranche-texts/l02.it.json`. Con il cambio in `replaceInlineCommand` quelle traduzioni sarebbero diventate orfane.
  - **Soluzione.** Come per FL7: la funzione nuova `labelEnglishActionLinks` dà al comando l'etichetta con le parole brevi minuscole, solo nei due percorsi di vista in inglese (`cleanDescriptionForDisplay` e `parseDescriptionBlocks`). `replaceInlineCommand` in inglese resta «Make An Impression». L'etichetta non si mette solo dopo un link @UUID che nomina la stessa azione, con lo stesso confronto di `cleanInlineCommands`: così la scorciatoia che toglie il comando ripetuto continua a funzionare.
  - **Test** in `pf2eAnnotationParser.test.ts`:
    - vista semplice e vista ricca;
    - etichetta già presente;
    - link @UUID alla stessa azione e link a un'altra voce;
    - il talento vero Versatile Performance in inglese;
    - `cleanAndParseDescription` invariato.

    `creatureTextKey` e `creatureTextGuards` sono verdi. In `src/audit`, `docs/audit` e `scripts` nessuna lista nota contiene questi nomi.
  - **Percorsi esclusi.** Le attivazioni degli oggetti (`ItemActivationsSection`) chiamano `cleanAndParseDescription` direttamente, quindi lì resta la forma vecchia.
  - **Rimane:** nel GM in inglese le creature dicono ancora «Make An Impression». Sistemarlo vuol dire rigenerare le chiavi dei testi delle creature: è un lavoro a parte.
- **P1.** Le descrizioni brevi delle 18 stirpi (`SORCERER_BLOODLINES`) erano inventate. Ora dicono, in EN e IT, tre cose prese dalla description Foundry del privilegio «Bloodline: <Nome>»:
  - la tradizione;
  - le abilità della stirpe;
  - la Magia del Sangue in breve, con il nome dove la Foundry lo dà.

  Le descrizioni brevi si leggono nel dettaglio della scelta della specializzazione (`ClassSpecializationBrowser`): area scorrevole, `pre-line`, senza tagli. Nessun altro testo le sovrascrive: `classSpecializationDescriptionsIt.ts` non ha voci per le stirpi.

  Per la Draconica, tradizione e seconda abilità dipendono dall'esemplare. Le fonti dell'app (`SORCERER_BLOODLINE_TRADITIONS`, `BLOODLINE_SKILLS`) erano già giuste, quindi non è servito correggerle.
  - **Test** nuovo `src/data/sorcererBloodlineDescriptions.test.ts`:
    - tradizione e abilità della descrizione EN e IT uguali alle tabelle, e le tabelle uguali al JSON Foundry;
    - bonus e penalità della Magia del Sangue presenti nel testo Foundry, con lo stesso numero di voci in italiano;
    - niente «resistenze» né «arma a soffio».

## Decisioni prese (scelte consigliate, l'utente dorme)

- FL1: la variante è una voce in più con i due modificatori, non un interruttore sulla prova.
- KO 7b: ricetta corretta, descrizione lunga non mostrata.
- FL10: «Stirpe Magica» come nome del privilegio. Dopo la revisione #518 ha la maiuscola come gli altri privilegi, e il glossario ha la riga «Bloodline (privilegio) = Stirpe Magica».
- Revisione #518 B2: «Make an Impression» in inglese solo nella vista (vedi sotto), perché l'output inglese del parser è la chiave dei testi delle creature.
- FL8: non riprodotto, corretta solo la leggibilità.
