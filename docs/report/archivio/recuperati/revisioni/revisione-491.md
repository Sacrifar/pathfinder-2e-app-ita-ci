# Revisione #491: condizioni accordate, Enfeebled = «Infiacchito» (claude/condizioni-accordate)

HEAD `c3a29ff41`. Il branch nasce da `d02d97fad` (la #487), quindi i JSON li ho confrontati con quel commit: il diff a due punti contro la punta di `lavoro/migliorie-6` mostrerebbe come «tolti» i gradi della #488, unita dopo.

L'unione con `origin/lavoro/migliorie-6` (`git merge-tree`) non ha conflitti, e i gradi della #488 restano: «Guanti Scottanti (Supremi)», «Catena di Fuoco Fatuo (Suprema)».

La revisione è in sola lettura. Gli script sono nello scratchpad, in `r491/`:
- `cmp.mjs` toglie le etichette dei link alle condizioni, confronta i 7 JSON ed elenca ogni etichetta cambiata con il suo contesto;
- `mt/` è una copia estratta dello **stato unito**, su cui ho lanciato le tre guardie (sotto).

## Esito: 0 alte, 1 media, 0 basse

## Rilievi

### M1: «Infiacchito1» senza spazio nella maledizione Cosmo dell'oracolo (regressione di questa PR)
`src/utils/oracleCurseEffects.ts:60-63`, maledizione `cosmos`, gradi 1-4:
- prima della PR: «Indebolito 1; penalità di stato -1 …»;
- dopo: «**Infiacchito1**; penalità di stato -1 …».

Lo spazio tra condizione e grado si è perso nella sostituzione. È lo stesso difetto delle «etichette attaccate» che il report dice di aver tolto, ma in un testo scritto a mano. Si vede nella scheda di ogni oracolo con il mistero Cosmo. La ricetta 8 del report si aspetta proprio «Infiacchito 2; penalità di stato -2 …».

Non lo vede nessuna guardia: `enfeebledTermScan` cerca solo «Indebolito/Debilitato N», e i test dell'oracolo non controllano il testo italiano.

**Proposta:**
- rimettere lo spazio nelle 4 righe;
- aggiungere un autocontrollo che vieti `Infiacchit[oaie]\d` (e, già che c'è, `Prosciugat[oaie]\d`) nei sorgenti.

## Controlli

### 1. Campione di accordi: 86 a passo fisso più 34 mirati, tutti giusti
- **A passo fisso:** una etichetta ogni 16 delle 1.372 cambiate, su tutti i 7 file (azioni 41, background 2, condizioni 7, equipaggiamento da combattimento 64, equipaggiamento 439, talenti 465, incantesimi 354).
  - Il soggetto accordato è quello vero in tutti gli 86 casi.
  - Esempi: «tratta tutte le altre creature come Occultate», «le parole siano Nascoste», «gli alleati … siete Velocizzati», «i bersagli … sono Immobilizzati … anche Trattenuti», «cade Prona», «Le creature empie … sono Infiacchite 2».
- **Mirati, i casi a rischio:** 34 etichette accordate al femminile o al plurale con «sei», «tu», «il bersaglio», «il nemico», «l'attaccante» o «ti rende» nelle 90 battute prima.
  - Anche qui il soggetto vero è sempre la creatura o il plurale: «Non sei Impreparato nei confronti di creature Nascoste», «una creatura da cui sei nascosto è Impreparata».
  - I soggetti misti sono al maschile plurale: «tu e il tuo drago diventate Condannati 1», «tu e gli incantatori secondari diventate Prosciugati 3».
  - «Ogni creatura … (te compreso) è Occultata» si accorda con «ogni creatura».

### 2. Baseline: le 88 voci sono tutte falsi positivi veri
Le ho lette una per una. Si dividono in sei gruppi:
- **soggetto maschile singolare o «tu»:** «ti rende», «sei», «eri», «diventi», «il bersaglio», «quel nemico», «l'attaccante», «il non morto», «un alleato», «un membro del tuo raccolto», «un oggetto»;
- **aggettivi invariabili:** In Fuga (13 voci), Invisibile, Morente, Scortese;
- **condizioni usate come nomi di regola:** «Le condizioni valide sono…», «le sue condizioni Drained, Clumsy…», «la condizione Confused o…», «immune alle condizioni Grabbed, Prone e…»;
- **atteggiamenti citati come esempio:** «Scortese anziché Indifferente»;
- **«che hai/avevi Afferrato»:** l'accordo del participio con avere dopo «che» è facoltativo;
- **stadi di afflizione,** che restano col nome base: «Stadio 1 Nauseato 1», «Fase 1 … come se fosse Confuso».

Nessuna voce andava corretta.

### 3. Tolte le etichette, il testo è identico
- Sono cambiate 872 chiavi e 1.372 etichette.
- Il testo, tolte le etichette, ha solo **12 differenze, tutte dichiarate:**
  - le 7 parole di testo semplice accordate («stupefatta» ×2, «stordita», «infiacchite», «prosciugate», «infiacchita», «nauseata»);
  - Rete Tenace;
  - la parentesi «(Spaventati 1 …)» di `Pzqgbtp3iVpW0pLY`;
  - i 3 testi Enfeebled: Stagione Insonne «infiacchito», Distorsione Temporale «infiacchito/stupefatto», Scorbuto Avanzato «infiacchito 1».
- Le chiavi aggiunte o tolte sono 0, e ogni chiave ha lo stesso numero di link.
- **Nessuna etichetta attaccata alla parola dopo:** in 1.372 casi, 0 lettere o cifre subito dopo la `}`.

### 4. Testi a mano e Distorsione Temporale
- **Corretti e accordati al soggetto:**
  - ladro: «Infiacchito 1»;
  - campione: «il nemico diventa infiacchito 2»;
  - rune: «il non morto / il gigante è infiacchito 1»;
  - Exemplar: «il bersaglio è Infiacchito 1»;
  - taumaturgo: elenco del Paragone;
  - k10: etichetta «Infiacchito 2»;
  - glossario aggiornato.
- **Fa eccezione l'oracolo** (M1).
- **Distorsione Temporale** (`UbHK19RYbxRXWgWX`): «con un 2, diventa infiacchito; con un 3, diventa stupefatto», e le etichette «Maldestro 1, Infiacchito 1 o Stupefatto 1» al maschile, con il soggetto «il bersaglio»/«il nemico». Stupefied = stupefatto è giusto.

### Guardie sullo stato unito
Le tre guardie girano sulla copia unita con `lavoro/migliorie-6`, quindi anche sulla tranche l01-l03 e sui gradi della #488: **3 file, 10 test verdi** (50 s, 1 fork). Sono `condizioniAccordateScan` (il cricchetto non vede casi nuovi), `enfeebledTermScan` e `drainedTermScan`.

## Non verificato
- Suite completa, `test:guardie` intero, build e prove nel browser.
- Le 1.252 etichette fuori dai due campioni le hanno controllate solo il confronto e il rilevatore. I residui dichiarati dal delegato (frasi ellittiche, soggetti fuori elenco) restano senza conteggio.
