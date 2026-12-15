# cert-l5: piano e inventario del banco di certificazione

## Esito

Fatto. L'inventario di Ladro e Bardo si genera dai dati e il piano lo assegna a **32 Ladri e 11 Bardi**, a seme fisso, solo sui dati (test di circa 3 s, più il caricamento). Copre tutti i 111 talenti di classe del Ladro e 95 dei 96 del Bardo; ogni opzione degli elenchi chiusi è scelta da qualcuno e ogni posto è pieno.

Resta scoperto **Chorus Companion** (chiede «mature animal companion», che un Bardo ha solo con talenti d'archetipo, fuori dal pilota): da aggiungere a `eccezioni.json` dopo L4.

Ramo `claude/cert-l5`.

**Dichiarazione:** ho scritto `docs/certificazione/prova-metodo.md` nel lotto `cert-banco`, quindi ne conoscevo il contenuto. In questo lotto non l'ho aperto né usato; inventario e piano sono classi generiche ricavate dai dati.

## Regole e casi limite

| Regola | Fonte | Dove nel codice |
|---|---|---|
| Un aumento di abilità porta a maestro solo dal 7° livello e a leggendario solo dal 15° | Player Core 2, «Skill Increases» delle classi | `LIVELLO_MINIMO`, `programma` |
| Un grado alla volta, un aumento per livello che lo dà | livelli dai dati della classe (`skillIncreaseLevels`) | `programma` |
| Un talento chiede i suoi prerequisiti quando lo si prende | campo `prerequisites` di ogni talento | `prendi`, `soddisfa` |
| Ambizione Naturale dà un talento di classe di 1° | description del talento (Umano) | posto di classe `ambizione` |
| Addestramento Generale dà un talento generale di 1° | description del talento | posto generale `addestramento generale` |
| Il Truffatore Mistico prende la Dedizione senza il requisito di livello, con gli altri | description della sottoclasse | `dedizione` in `costruisci` |
| «Se eri già addestrato, scegli un'altra abilità» | description di ogni Dedizione e sottoclasse | `leggiGiaAddestrato`, due varianti |
| Un'arma avanzata non comune si usa con «Unconventional Weaponry» | description del talento (Umano) | requisito `arma` |

Casi limite provati nel test: leggendaria prima del 15°, maestra prima del 7°, due leggendarie con la stessa scadenza, più abilità iniziali di quelle libere, prerequisito di forma sconosciuta (resta `ignoto`, non vale mai come soddisfatto), forma nuova di «già addestrato» (rossa).

## Valori scritti a mano e loro fonte

Il lotto non scrive `atteso/*.json` né `eccezioni.json`. Ciò che è scritto a mano e decide un esito:

| Valore | JSON (`src/data/pf2e/`) | Manuale (`Manuali txt`) |
|---|---|---|
| **Cricchetto `SCOPERTE`: Bardo, «Chorus Companion»** (`piano.test.ts`) | `feats/class/bard/level-12/chorus-companion.json`: description (r. 15) e prerequisiti «zoophonia muse», «mature animal companion» (r. 26) | `PF 2e - Howl of the Wild.txt`, r. 4291-4301 (Chorus Companion, talento 12) |
| Maestro dal 7°, leggendario dal 15° (`LIVELLO_MINIMO` e controllo nel test) | livelli degli aumenti dal JSON della classe | `01_PF2R - Player Core 2.txt`, r. 3792 e 4611 |
| Ambizione Naturale: un talento di classe di 1° | `feats/ancestry/human/level-1/natural-ambition.json` (le esclusioni sono nel `nor`, r. 45-58; il test le rilegge dal grezzo) | `PF 2e - Player Core.txt`, r. 5374 |
| Addestramento Generale: un talento generale di 1° | `feats/ancestry/human/level-1/general-training.json` | `PF 2e - Player Core.txt`, r. 5350 |
| «Unconventional Weaponry» per un'arma non abituale | `feats/ancestry/human/level-1/unconventional-weaponry.json` | `PF 2e - Player Core.txt`, r. 5392 |
| Al più +4 per caratteristica al 1° | — | `PF 2e - Player Core.txt`, r. 1880 |

«Chorus Companion» non è impossibile nel gioco: un Bardo ottiene il compagno maturo con un archetipo (per esempio Beastmaster, `feats/archetype/beastmaster/level-4/mature-beastmaster-companion.json`). È fuori dal pilota, che prende archetipi solo dove la sottoclasse li impone. Da spostare in `eccezioni.json` quando L4 è unita, col suo test positivo.

## File e comportamento

| File | Cosa fa |
|---|---|
| `src/certificazione/banco/seme.ts` (nuovo) | Confronto per codice (niente `localeCompare`), impronta, mulberry32: stesso piano su PC e CI |
| `banco/prerequisiti.ts` (nuovo) | Lettore dei prerequisiti dal testo, indipendente da quello dell'app; forme a elenco chiuso |
| `banco/inventario.ts` (nuovo) | Sottoclassi (dall'etichetta che il privilegio di classe fa scegliere), talenti di classe, Dedizioni, talenti di riempimento, scelte (ChoiceSet e solo testo), «già addestrato», privilegi col livello |
| `banco/piano.ts` (nuovo) | Il piano: varianti di sottoclasse, poi personaggi finché resta qualcosa; per ogni personaggio abilità per livello, caratteristiche minime, posti, scelte |
| `banco/piano.test.ts` (nuovo) | Guardia: indipendenza, lettore, programma delle abilità, copertura, e un controllo di legalità scritto a parte |
| `scripts/test-guardie.mjs` | Il test in `GUARDIE_MAIN` |

Il test gira nella suite normale (non è un `*.cert.test.ts`): un talento di classe nuovo senza posto lo rende rosso in CI.

**Forma del piano** (per L6): per ogni personaggio `sottoclasse`, `chiave`, `caratteristicheMinime`, `abilitaIniziali`, `aumenti` (livello, abilità, grado), `concessi`, `posti` (livello, tipo, talento, origine), `scelte` (fonte, casella, valore; `null` = la sceglie la sessione, `variante` = quale occorrenza), `giaAddestrato`. I talenti sono chiamati per nome.

## Cosa la sessione (L6) deve sapere

- `valore: null`: elenco aperto o scelta solo nel testo (casella `testo:<oggetto>`; `testo:altro` = forma non classificata, solo nei talenti di riempimento). `variante` diversa = valore diverso.
- Le scelte nel testo che si fanno giocando (bersaglio, alleato, debilitazione) non sono nel piano.
- `giaAddestrato` con `daScelta`: l'abilità viene da un'altra scelta (ordine, mistero, stirpe magica, divinità): va addestrata **prima** della concessione. Per Sorcerer, Summoner, Witch e Avenger il piano non nomina l'abilità: i due casi sono solo segnati, e li deve realizzare la sessione.
- Nel caso «non addestrata» di Cleric, Druid e Oracle (e dell'Avenger) l'abilità decisa dalla scelta non deve cadere fra le abilità iniziali del piano.
- `chiave` del Truffatore Mistico: `null` = Destrezza, altrimenti la caratteristica da incantesimo della Dedizione.
- Il piano contiene voci legacy (22 talenti di classe del Ladro, 12 del Bardo, lo stesso Truffatore Mistico).
- `Unconventional Weaponry` porta la casella `arma`: da verificare che l'app offra l'arma.
- La Dedizione dell'Avenger occupa il posto di classe di 2° (description); se l'app la concede da sola, il controllo dell'offerta lo vedrà.
- Il background non entra nel piano: deve essere neutro e non addestrare un'abilità di un caso «non addestrata».
- L'eredità umana e gli incantesimi (repertorio, firma) non sono nel piano.

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| `npx vitest run src/certificazione/banco/piano.test.ts --poolOptions.forks.maxForks=2` | 49 test verdi, 14 s (impronte del piano: Ladro `2516d681`, Bardo `60b751ee`) |
| `npx tsc -b` | verde |
| `npx eslint src/certificazione` | verde |
| `npm run test:guardie` | verde in 674 s: principale 96 file (con `piano.test.ts`), 5921 test e 32 saltati; audit 14 file; isolati 3 file |

Le impronte non sono asserite: servono a confrontare PC e CI.

## Cosa NON è verificato

- Che l'app offra davvero ciò che il piano considera legale: è il lavoro di L6.
- La lettura dei prerequisiti dei talenti di riempimento non è completa: uno di forma sconosciuta non viene usato (non è contato come soddisfatto).
- Le caratteristiche minime sono controllate solo nel totale (al più +4 l'una, nove incrementi): quali incrementi le danno è compito di L6.
- Le scelte nel testo di una fonte che ha già una ChoiceSet non sono annotate a parte.
- Le scelte solo nel testo sono trovate con «choose», «select», «of your choice»: una scelta scritta in altro modo sfugge; alcune trovate sono scelte al tavolo, non di costruzione.
- «Unconventional Weaponry» per la sciabola a denti di sega: la description chiede un'arma comune in un'altra cultura, giudizio del GM.
- La CI.

## Da ricontrollare nel browser

Niente: nessuna modifica all'app.

## Checklist

Test rosso prima del fix: n.a. (strumento nuovo; ogni controllo ha un ingresso finto che lo fa fallire). Stringhe IT/EN, pannelli, inventario salvato, desktop/mobile: n.a. (nessuna modifica all'app). Livello: sì (soglie 7° e 15°, requisiti al livello del posto). Slug e `_id`: n.a. (nomi). Report contro codice: sì. Advisor: sì.

## Test visti rossi prima del fix

Nessuna correzione dell'app. Durante il lavoro il test è stato rosso due volte su errori miei: «Multifarious Muse: Enigma» scoperta (il personaggio aggiuntivo era di musa Enigma) e sei scelte nel testo di voci di classe non classificate (ordine, stirpe magica, mente cosciente, eidolon, apparizione, sensi esclusi).

## Difetti dell'app trovati

Nessuno: il lotto legge solo i dati, non il codice dell'app.

## Visto di passaggio

- Dedizioni nell'inventario del Ladro: 12, cioè le 11 del Truffatore Mistico più quella dell'Avenger. Hanno la frase «se eri già addestrato» 10 Dedizioni di classe su 11 (l'Animista no); quella dell'Avenger la ha nella sottoclasse.
- Durante l'analisi un mio comando con una redirezione sbagliata ha creato il file vuoto `C:/Pathbuilder2e Ita/nulla` (fuori dal repo): verificato di 0 byte e appena creato, e rimosso.

## Decisioni

- Un talento dato dalla musa conta come usato (non occupa un posto).
- Gli elenchi fissi scritti nella ChoiceSet (abilità del Mastermind) sono chiusi: ogni opzione è scelta. Degli elenchi aperti bastano due valori.
- Le varianti di una sottoclasse si incrociano in parallelo (non prodotto): ogni valore almeno una volta.
- Le opzioni delle ChoiceSet dei talenti di riempimento si alternano, senza obbligo di coprirle tutte.
- Il background non è contato fra le abilità già addestrate, e l'Intelligenza non aggiunge abilità libere: il piano chiede meno di ciò che il personaggio può avere.
- Un prerequisito d'arma fuori competenza usa «Unconventional Weaponry».
- Il riempimento non aggiunge requisiti di caratteristica a quelli dei talenti di classe e della Dedizione.

## Altri lettori controllati

`src/certificazione/misura/` (L0) non importa i file di questo lotto né viceversa; nessun codice dell'app importa `src/certificazione` (guardia di L0); `scripts/test-guardie.mjs` è l'unico file esistente modificato.

## Advisor

Due consultazioni. La prima (prima del codice): lettore a forme chiuse, ordine senza `localeCompare`, test di indipendenza. La seconda (prima della consegna): verifica delle esclusioni di Ambizione Naturale contro i dati grezzi, scelte nel testo non classificate, `src/audit` nel test di indipendenza, casi rossi dei controlli nuovi.
