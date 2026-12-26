# QA: confronto HTML tra due basi + contenuto dichiarato delle fixture (strumento «e», pulizia-strumenti punto 5)

Branch `claude/qa-confronta-html` da `origin/lavoro/migliorie-6` (2e7e95ed2).

## Revisione #280 (2 medie, 2 basse)
- Media 1: `pulisciInPagina` aggiunge `{checked=…}`, `{value=…}`, `{selected=…}`, `{disabled=…}` letti come proprietà per input, select, textarea, option; test su happy-dom (`qaConfrontaHtml.dom.test.ts`).
- Media 2: testo diverso a markup uguale = differenza, con il blocco «testo leggibile» e senza blocco markup; test.
- Bassa 1: lo script esce con codice 2 se la cartella corrente è dentro il repo; esempio del playbook con `cd <scratchpad>`.
- Bassa 2: `expect(withSpells).toBeDefined()` prima del ramo incantesimi.
- Test visti rossi prima: il test su `checked/value` non poteva passare con la vecchia funzione (nessuna proprietà nell'output) e quello sul rapporto con markup uguale e testo diverso dava «uguale».
- test:guardie dopo la revisione: esito verde (89 s), lanciato a PC libero dopo i controlli del coordinatore; tsc pulito; prova nel browser su 5181/5182 ripetuta (uguale).

## Cosa c'è
1. `scripts/qa/confronta-html.mjs` (+ `confronta-html.d.mts`): cattura l'HTML ripulito e normalizzato (una riga per tag/testo, indentata; `style`, id generati e riferimenti aria scartati, classi ordinate) dei selettori indicati, su una base A e una B, a 1440 o 375 px, in IT/EN, con `--fixture`, `--tab`, `--sel`/`--sel-file`, `--ignora-attr`, `--tieni-stile`, `--out .md|.diff`. Stampa righe tolte/aggiunte e il testo leggibile. Exit 0/1/2. Parti pure (`diffRighe`, `rapporto`, `leggiSelettori`, `GENERATED_ID`) provate da `src/utils/qaConfrontaHtml.test.ts`.
2. `src/utils/qaFixtures.test.ts`: nuovo test «contiene davvero ciò che la specifica dichiara» (stirpe, retaggio, background, ogni talento di `feats`, ogni oggetto di `items`, ogni incantesimo di `spells`) con lista chiusa `KNOWN_INCOMPLETE` e un test che prova che il controllo vede davvero cosa manca (stirpe, talento, oggetto, incantesimo tolti).
3. `docs/QA-PLAYBOOK.md`: sezione «Confronto HTML tra due basi» (ricetta, comando, esempio, limiti); `docs/DELEGA.md`: una riga per i QA.

**Esito del controllo fixture**: oggi nessuna fixture del manifest (`QA_SPECS`, 1772 test) fallisce il controllo sul contenuto dichiarato, quindi `KNOWN_INCOMPLETE` è vuota. Le «6 fixture incomplete» di sf2-qa2-r3 erano incomplete rispetto alle RIGHE DELLA LISTA QA (colonna «Fixture»), non rispetto alla specifica: la specifica è la fonte da cui il file è generato, quindi per costruzione lo contiene. Il test chiude la lacuna dal lato della specifica (se un domani il costruttore scarta in silenzio un talento, un incantesimo o un oggetto, il test diventa rosso); il confronto con le righe della lista QA resta manuale (la lista non è un dato leggibile dal codice). Lo dichiaro come limite.

## Prova dello script
Contro i due server della sessione QA (5181 e 5182, NON toccati; profilo proprio `confronta-html` in una cartella del mio scratchpad): fixture `Q01-guerriero-arsenale-L12`, selettori `.character-tab,main,body`, 1440 px, IT: `body` 1590 righe, markup uguale; `.character-tab` uguale; `main` assente in entrambe (segnalato, non conta). Esito: tutto uguale (exit 0), rapporto `.md` e `.diff` scritti. I due server servono lo stesso codice, quindi «uguale» è l'esito atteso; il rilevamento delle differenze è provato dal test unitario.

## Checklist (DELEGA.md)
- Solo Edit/Write per i file del repo: sì.
- Stato fixture/test: `qaFixtures.test.ts` verde (1773 test) con il test nuovo.
- Server 5181/5182 non fermati né riavviati: sì (solo letture, finestra propria).
- Tipi/lint: `tsc -b` pulito; eslint 0 problemi sui file `.ts` (lo script `.mjs` di `scripts/` è fuori dal lint del repo come gli altri).
- Documentazione: playbook + DELEGA aggiornati.

## Test visti rossi prima del fix
Strumento nuovo, nessun fix: il controllo sul contenuto dichiarato nasce verde sulle fixture esistenti; la prova che sa diventare rosso è il test «il controllo … vede davvero ciò che manca» (stirpe/talento/oggetto/incantesimo tolti → voci riportate).

## Controlli
- test:guardie: esito verde (103 s, `--skip-audit`; sul PC solo i dev server QA fermi e nessun altro comando pesante).

## Da ricontrollare nel browser
- Su mobile (375 px) `--tab` non trova `.character-tab` (i tab mobile sono altri): la ricetta dice di scegliere i selettori; la cattura a 375 con `--sel body` senza `--tab` non è stata provata.

Candidato strumento: un test che legga le righe della lista QA con colonna «Fixture» e controlli il contenuto citato (richiede un formato leggibile della lista).
