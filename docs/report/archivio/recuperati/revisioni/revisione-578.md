# Revisione PR #578: fix del QA n253 su scheda, talenti e Taumaturgo

- Branch `claude/fix-qa-n253-scheda` (punta 52ada77be), merge-base b6da378d7.
- Merge verso `lavoro/migliorie-6` (2278b8890): pulito (`git merge-tree` restituisce solo l'albero).
- Revisione in sola lettura. Nessun test eseguito e nessun browser. Regole controllate su «PF 2e - Dark Archive (Remastered).txt».

## Esito
0 alte, 1 media, 3 basse.

## Verifiche richieste

**CD del Taumaturgo d'archetipo: 20 è il valore giusto con Car 10 al livello 8.**
- Il manuale (Dark Archive Remastered, Thaumaturge Dedication, riga ~3567) dice: «You become trained in thaumaturge class DC».
- Calcolo: CD di classe = 10 + modificatore dell'attributo chiave (Carisma per il taumaturgo) + competenza (addestrato = 2 + livello). Quindi 10 + 0 + 2 + 8 = 20; con Car +2 viene 22, come nel test nuovo.
- Nessun talento dell'archetipo alza la competenza. Basic Thaumaturgy e Advanced Thaumaturgy danno solo talenti; «expert» compare solo nella progressione della classe (riga ~2437).
- La vecchia formula `10 + livello + Car` dimenticava il +2 dell'addestrato e dava 18.
- Ora la finestra legge `getClassDC`, la stessa fonte del riquadro della scheda, quindi i due numeri non possono più divergere.
- Il 22 visto dal QA in uno dei due punti era quasi certamente un personaggio con Car +2 (oppure il riquadro, mentre la finestra dava 18). Da confermare nel browser con la fixture del report.
- Nota: la dedizione richiede Carisma +2, quindi la fixture con Car 10 non rispetta il prerequisito. L'aritmetica resta corretta, ma un caso più realistico dà 22.

**Riserva di Esoterica e Rifocalizza: toglierle è giusto.**
- La dedizione dice «You also gain a few esoterica, allowing you to use esoterica actions».
- Nella descrizione della classe (riga ~2251) le capacità con il tratto esoterica richiedono solo di avere con sé l'esoterica: non c'è una riserva né un costo.
- Il testo nuovo della finestra («raccolta di piccoli oggetti soprannaturali… non si consumano») è fedele alla regola.
- La funzione `refocusEsoterica` e il campo salvato restano nel codice senza lettori. Si possono togliere con una pulizia separata; il campo può restare nei salvataggi.

**Termini nuovi.**

| Termine | Esito |
|---|---|
| «Dedizione acquisita» | Sostituisce «Dedizione Presa» nelle 5 finestre d'archetipo; altrove non c'è un'altra forma. Va bene. |
| «depistaggio», «destrezza di mano» | Rendono misdirection e sleight of hand (implemento specchio); prima erano «malversazione» e «prestigio», sbagliati. Va bene. |
| «Già nel personaggio» | Etichetta di stato del pulsante, nessun conflitto. Va bene. |
| *Cerchio Vincolante* | È il nome del rituale in `spells.it.json:125` (Binding Circle, che nel Remaster sostituisce planar binding). Va bene. |
| «Abbigliamento (da Deserto)» | Le voci accanto hanno la maiuscola dentro la parentesi: «(Per il Freddo)», «(Pregiato)», «(Ordinario)». Vedi B1. |
| Altri | «Intravedere la Vulnerabilità» (`actions.it.json:209`), «Arma Verdeante» (`translations.ts:3441`), «Ricarica del Frombolieri» (GLOSSARIO-IT:108, approvata dall'utente), «lignaggio» (30 usi in feats e translations), «Araldo Mortale»: tutti coerenti. |

## Rilievi

### Media

**M1. «Già nel personaggio» blocca talenti ripetibili che il navigatore permette** (`src/components/desktop/FeatsPanel.tsx:233-235`)
- `alreadyTaken` decide solo da `maxTakable`. L'app ha però `isRepeatableFeat` (`src/utils/repeatableFeat.ts:17`), che riconosce come ripetibili anche i talenti la cui descrizione dice di prenderli più volte (`REPEATABLE_PHRASES`). Il FeatBrowser usa quella funzione (`FeatBrowser.tsx:63`).
- Scenario: un talento con `maxTakable` assente nei dati ma «you can select this feat more than once» nel testo, già sulla scheda. In «Sfoglia talenti» il pulsante è spento, «Già nel personaggio», anche se la regola permette una seconda copia.
- Correzione: `!isRepeatableFeat(feat) && character.feats.some(…)`.

### Bassa

**B1. «Abbigliamento (da Deserto)»: minuscola diversa dalle voci accanto** (`src/data/i18n/equipment.it.json:1084`)
- Le voci accanto sono «(Per il Freddo)» (`:1083`), «(Pregiato)» e «(Ordinario)».
- Correzione: «Abbigliamento (Per il Deserto)», parallelo a «Per il Freddo». In alternativa «(Da Deserto)».

**B2. Restano 9 condizioni minuscole nelle stringhe non-gm di `it.ts`**
- Le chiavi: `pets.familiar.immunity.paralyzed`, `runesmith.num.sickened`, `runesmith.num.stupefied`, `monk.stunningValue` («Valore stordito»), `necromancer.reclaimPower`, `weapons.largeClumsyHint` («è maldestra 1»), `alchemist.invigoratingCounteract`, `alchemist.bombEffect.shock-bomb` («è impreparato»), `sorcerer.bloodMagic.fey.text` («diventare occultato»).
- Le ho trovate con la regex `CONDITION` del test delle creature applicata a `it.ts` sulla punta della PR. Sono condizioni di gioco, non usi comuni.
- Correzione: maiuscola in tutte e 9; volendo, un test come quello delle creature su `it.ts`, escluse le chiavi `gm.*`.

**B3. Etichette dei rimandi ai journal ancora in inglese in `feats.it.json`**
- La PR corregge solo quella dell'Araldo Mortale; il delegato dichiara di non averle cercate a fondo.
- Correzione: una scansione delle etichette `JournalEntryPage…]{English}` in un lotto a parte, con la lista chiusa delle eccezioni.
- Non blocca questa PR: è un fuori lista dello stesso tipo.

## Controllato e a posto
- **`onAddFeat`.** Passa da `applyFeatSelection` con indice oltre la fine, quindi il talento si aggiunge in coda e non sostituisce niente. Il ricalcolo è incluso. Il test nuovo copre due aggiunte di seguito.
- **Beneficio dell'iniziato.** Compare solo con Implement Initiate, come vuole la regola: la dedizione dà l'implemento «but don't gain its benefits».
- **Testi.** Gli implementi «incanalano» (prima «canaleggiano»); Regalia resta in originale come il nome dell'implemento. «Maldestro» sostituisce «goffo». Le condizioni del ladro, del ranger e del riposo sono maiuscole. In *Occhio di Abaddon* e *Scintilla Radiante* compare *Cerchio Vincolante*.
- **Test aggiornati.** I test riscritti (`lotto2jDettaglio`, `SF2Qa1eModals`) seguono la regola, non il codice.

## Da ricontrollare nel browser
- Con la fixture del report a 1440: la CD del Taumaturgo è 20 sia nel riquadro sia nella finestra.
- La linguetta Esoterica senza contatore, anche a 375.
- «Sfoglia talenti»: aggiunta di un talento e pulsante spento sul secondo tentativo.

## RIEPILOGO
0 alte, 1 media, 3 basse.
- M1: `alreadyTaken` ignora i talenti ripetibili per descrizione; va usata `isRepeatableFeat`.
- B1: «(da Deserto)» → «(Per il Deserto)».
- B2: 9 condizioni minuscole rimaste in `it.ts`.
- B3: etichette dei journal in inglese, da trattare in un lotto a parte.

CD 20 confermata (10 + Car 0 + addestrato 2 + livello 8). La rimozione della riserva di esoterica è confermata dal manuale. Merge pulito. Nessun test eseguito.
