# Revisione mirata del correttivo della PR #798 (banco L4)

Ramo `claude/cert-l4`, punta `9536debd6`, diff del correttivo `39ae90329..9536debd6` (commit `22735ead6` e `9536debd6`).
Revisione in sola lettura. La revisione precedente è in `docs/report/revisione-798.md`.

## Esito

**Rilievi vecchi: 9 chiusi su 9 (M1-M3, B2-B6, C1). B1 è rimandato a L5, come dice il report.**
**Difetti nuovi: 0 alte, 0 medie, 1 bassa, 0 cosmetiche.** Per me il correttivo si può unire.

## Come ho verificato

- Ho estratto `src/certificazione` della punta con `git archive` in una copia nello scratchpad
  (`scratchpad/r798b`). `node_modules` e `src/data/pf2e` del worktree sono collegati con una junction, e una config
  vitest minima usa `maxForks=2`. Nel worktree non ho cambiato nulla, a parte questo report.
- Alla punta: `atteso.schema.test.ts` (98), `eccezioni.test.ts` (30), `talenti.test.ts` (12), `atteso.test.ts` (43), cioè
  **183/183 verdi**. È lo stesso numero dichiarato dal delegato.
- **Mutazioni eseguite** con gli script `scratchpad/mut798b.mjs` e `mut798b2.mjs`. Ognuna toglie una sola correzione dalla
  copia, lancia i test e poi ripristina il file con `git checkout`. Dopo l'ultima mutazione la copia è pulita.

## Rilievi vecchi

| Rilievo | Esito | Prova |
|---|---|---|
| M1 prova positiva come sottostringa | **chiuso** | `provaMancante` ora usa `titoliDiTest`: analisi AST con `typescript`, solo il primo argomento letterale di `it`/`test`/`.each`, esclusi `skip`, `todo`, `skipIf` e i `describe` spenti. Rimettendo `includes` diventano rossi 3 test («una parola del codice» = `expect`, «una frase di un commento», «un pezzo di un nome»). Togliendo il divieto del file stesso ne diventano rossi 2 (anche con un'altra maiuscola). Togliendo il salto dei `describe` spenti diventa rosso «contano solo i titoli…». Lo schema respinge i percorsi con `.`/`..` e i titoli fatti solo di segnaposto (casi nuovi in «forma di una eccezione»). Nel sorgente il controllo si applica alle voci vere (`eccezioni.test.ts:74`). Resta aperta una parte del vecchio M1: non si controlla che il file giri in una configurazione di vitest. Il delegato la dichiara come limite e non blocca. Il test spento con le opzioni è il nuovo N1. |
| M2 livello dei `forcedFeats` | **chiuso** | `rimandi` passa l'oggetto intero, con `level` e `slot`. `validaRiferimenti` confronta il livello con quello della voce e, poiché `slot: 'class'` è obbligatorio nello schema (`uno('class')`), vuole un talento di classe a quel livello. Rimettendo `map(({slug,id}))` sulle sottoclassi diventano rossi «Avenger Dedication al 1°» e «…a un livello senza talento di classe»; sugli archetipi diventa rosso «Wellspring Mage Dedication al 20°». Spegnendo il controllo dello slot diventa rosso il caso relativo. In più `controIDati` (nel test) confronta il livello con «as your Nth-level class feat» del privilegio, e sulle tabelle vere passa. |
| M3 numeri delle scelte | **chiuso** | `invariantiScelte` lega 1° e 10° rango al repertorio, i trucchetti al repertorio e, cumulati, a `state.cantrips`, i distintivi cumulati a `signatureSpells`, `N+Int` (anche quello dell'Avenger) ad `additionalBeforeInt`, e musa, racket, caratteristica e debilitazioni ai rispettivi privilegi. Togliendo la chiamata diventano rossi 22 test. Le mie tre mutazioni della prima revisione (1° 2→3, trucchetti 5→6, distintivo 1→2) sono ora casi del test e sono rosse. Prove in più: musa `optional: true` è rossa sulle tabelle vere; con scelta e repertorio cambiati insieme (1° = 3, oppure trucchetti 6 ovunque) diventa rosso `atteso.test` (slot/repertorio contro Foundry), quindi lo strato di contenuto copre il caso coerente. |
| B2 Conoscenza Bardica | **chiuso** | Ogni `<x>-lore` in `subclasses[].trainedSkills.fixed` deve avere un talento concesso con `lore:<x>` nella voce (`abilitaCanonica`). Spegnendo il controllo diventano rossi 2 test (`lore:bardc` nella voce, `bardc-lore` nella tabella). Restano due grafie, ma ora sono legate e la conversione è esportata per L7. |
| B3 `classFeatOptions` di troppo | **chiuso** | Spegnendo la riga diventa rosso «conteggio dei talenti dove non c'è il talento». |
| B4 valori liberi | **chiuso** | Con `free: uno(4)` riportato a `intero(1,6)` diventa rosso «tre aumenti liberi». Tradizione, caratteristica e `slotModifier` (anche `cantrips`) sono confrontati con il testo Foundry in `controIDati`: 5 casi rossi e le tabelle vere passano. Questo vuol dire che le regex trovano davvero il testo: se non lo trovassero si avrebbe `NaN`, cioè rosso. `chooseOne` ripetuto o già fra le `fixed` dà errore. |
| B5 vocabolari | **chiuso** | `statisticaNota`, `abilitaDiVoceNota` e `TIPI_RIGA` sono esportati dallo schema e usati da `talenti.test.ts`. Lo schema accetta ora le 22 statistiche e le forme `skill:`/`proficiency:`, con `choice` aggiunto. Il grado di `trainedSkills` è 1 in entrambi. Con le 10 `STATISTICHE` di prima diventa rosso «vocabolario delle voci: statistica semplice è ammesso». Togliendo `choice` da `DIPENDE_DA` diventa rosso «…abilità che dipende da una scelta è ammesso». |
| B6 divinità dell'Avenger | **chiuso** | Il livello delle `subclasses[].choices` deve essere quello in cui si sceglie la sottoclasse. Spegnendo solo il confronto `c.level !== sottoclasseAl` diventa rosso «divinità scelta al 5°». |
| C1 indice singolo | **chiuso** | `[n]` è ammesso, purché dentro la tabella. Rimettendo la regex dei soli intervalli diventa rosso «un indice singolo… ammesso, uno oltre la tabella no». |
| B1 eccezione mai confrontata | rimandato (voluto) | Il report lo dice in modo esplicito: «non in questa PR (coordinatore): la chiude L5 dopo l'unione di L4…», ripetuto anche in «Non verificato». |

### `talenti.test.ts` (solo costanti): nessuna guardia indebolita

- Statistiche: le 22 `SIMPLE_STATS` sono identiche a `STATISTICHE`, e `PROFICIENCIES` è identico a `COMPETENZE`.
  `statisticaNota` fa lo stesso controllo di prima. Il controllo `^[1-4]$` sui `proficiency:` resta, con `startsWith` al
  posto di `split`, che è equivalente.
- Abilità: prima il controllo usava `common.skills` da `comune.json`, ora `ABILITA`. È equivalente perché lo schema impone
  `comune.skills` = `ABILITA` (`elenco(uno(...ABILITA), { esatte: 16 })` più `ripetuti`). `DIPENDE_DA` ha gli stessi 8 valori.
  La Conoscenza passa da `/^lore:./` a `/^lore:[a-z-]+$/`, quindi il controllo è **più stretto**.
- `ADDED_TYPES` → `TIPI_RIGA`: sono gli stessi 12 tipi. `expect(t.rank).toBe(1)` è invariato.
- Effetto collaterale voluto: lo schema e `talenti.test` non sono più indipendenti sul vocabolario, come chiedeva B5.

## Difetti nuovi (solo nel diff del correttivo)

### Basse

**N1. Un test spento con l'oggetto di opzioni vale ancora come prova positiva (`eccezioni.test.ts`, `titoliDiTest`).**
`it('titolo', { skip: true }, fn)` è una forma valida di vitest, che lo salta, ma `titoliDiTest` guarda solo il nome chiamato
e il primo argomento, quindi lo conta. **Eseguito:**
- un file con quella riga dà in vitest 2.1.9 «1 passed | 1 skipped»;
- aggiungendo la stessa riga al sorgente di esempio di «contano solo i titoli di test che girano», il test diventa rosso,
  perché `titoliDiTest` restituisce anche quel titolo.

Per `{ todo: true }` il caso è lo stesso, ma non l'ho eseguito. Lo stesso vale per un `it` dentro un ramo che non gira
mai (`if (false) { … }`, una funzione che nessuno chiama). Il report del delegato dichiara altri limiti (file che non gira in
nessuna config, `it.concurrent`/`it.for` che danno rosso), ma non questo, che invece va verso il verde.
Proposta: scartare le chiamate il cui secondo o terzo argomento è un oggetto letterale con `skip` o `todo` a `true`. Basta
un caso in «contano solo i titoli di test che girano». Non blocca: con 0 voci è latente, e il resto si vede in revisione.

### Note (nessun rilievo)

- `invariantiScelte` scrive nel codice `muse`/`racket` e gli slug `debilitating-strike`/`double-debilitation`. Con una
  classe nuova che ha un altro `subclassTag` (per esempio `school`), il ciclo guarda solo musa e racket, si aspetta 0 e
  passa: l'invariante «una scelta di sottoclasse al 1°» si spegne senza dire nulla, cioè sbaglia dalla parte del verde.
  `sottoclasseAl` indefinito dà rosso solo se qualche sottoclasse ha le sue `choices`. Oggi non conta, perché `Classe` è
  `'rogue' | 'bard'`. Va però ricordato a chi aggiunge una classe, che deve estendere quel ciclo. Il delegato dichiara gli
  slug scritti nello schema, ma non questo effetto.
- Gli incantesimi di 1° rango scelti al 2° livello del Bardo (repertorio `rank 1, count 1`) non hanno una voce in `choices`,
  e l'invariante ne vieta una. Segue la forma attuale della tabella, ma L7 dovrà leggere quel numero dal repertorio, non
  dalle scelte.
- `controIDati` sta nel test ed è scritto per `rogue`/`bard`, come il resto del banco (`Classe` = `'rogue' | 'bard'`).

## Report del delegato contro codice

Coincide con il codice per ogni rilievo. In particolare:
- M2: «in più il livello è quello scritto nel privilegio» corrisponde a `controIDati`.
- M3: l'elenco delle uguaglianze coincide con `invariantiScelte`, comprese le scelte tolte che diventano errori.
- B5: la riga su `talenti.test.ts` («le costanti del vocabolario sono sostituite da import dallo schema; nessun atteso
  cambiato») è esatta.
- La correzione delle due affermazioni troppo larghe della prima consegna (livello dei talenti imposti, «gradi») è presente:
  ora dice che il grado anticipato lo vede solo `atteso.test.ts`.
- Unica omissione: il caso N1 non compare fra i limiti dichiarati della prova positiva.
- Il report dice che `test:guardie` non è stato rilanciato dopo gli ultimi 10 casi, con il motivo «non esegue i file di
  questo lotto». È coerente: `eccezioni.test.ts` non è ancora fra le guardie, e questo è il «candidato strumento» per L5.

## Non verificato

- `tsc -b` e lint sulla punta: non eseguiti (il delegato li dichiara puliti).
- Nessuna rilettura delle fonti di regole: ho controllato solo che i test leghino i valori ai testi Foundry. La lettura
  delle fonti è nella revisione precedente.
- `test:guardie` non eseguito.

## Da ricontrollare nel browser

Niente: la PR non tocca l'app.
