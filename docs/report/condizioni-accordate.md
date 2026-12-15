# Condizioni accordate nelle traduzioni (QA n241, KO #9 generale)

Lotto «condizioni-accordate». Branch `claude/condizioni-accordate`, nato da `origin/claude/fix-qa-n241-oggetti` (`c49fc53ae`, PR #487). PR in bozza verso `lavoro/migliorie-6`: va unita dopo la #487.

## Il difetto

Un link a una condizione senza etichetta, `@UUID[Compendium.pf2e.conditionitems.Item.Hidden]`, l'app lo mostra col nome base maschile singolare («Nascosto»). Dopo un soggetto femminile o plurale esce sgrammaticato:
- «le creature Nascosto»;
- «la creatura è Impreparato».

Lo stesso succede con le etichette già scritte al maschile («La creatura è {Spaventato 2}»).

La correzione aggiunge o accorda solo l'etichetta: `…Item.Hidden]{Nascoste}`, `{Spaventata 2}`. Il nome base (`Item.Xxx]`) non cambia mai.

## Come ho lavorato

1. **Prima ondata, i link senza etichetta.** Sono partito dall'elenco euristico consegnato al coordinatore, rigenerato su contesto più ampio: 595 candidati. Un subagente per file, così due agenti non scrivono mai sullo stesso JSON. Ogni caso è stato riletto nel contesto e ogni falso positivo è stato dichiarato con il motivo. Sono state accordate anche le altre condizioni della stessa catena («è Accecata e Assordata»).
2. **Seconda ondata, le etichette già scritte al maschile.** Erano 276 candidati («{Spaventato 2}» dopo «La creatura è»). A questi ho aggiunto i casi fuori euristica segnalati dalla prima ondata.
3. **Controllo finale su tutti e 7 i JSON.** Ho confrontato i file con la base, togliendo le etichette dei link alle condizioni: il testo è identico. Le sole altre differenze sono 7 parole di testo semplice accanto alle etichette accordate, corrette a mano:
   - «e stordito 1» → «stordita 1»;
   - «infiacchito 1» → «infiacchite 1»;
   - «prosciugato 1» → «prosciugate 1»;
   - «stupefatto 1» → «stupefatta 1», ×2;
   - «infiacchito 2» → «infiacchita 2»;
   - «nauseato 2» → «nauseata 2».

   Non ci sono etichette attaccate alla parola successiva. Questo errore era comparso durante il lavoro, perché lo strumento di modifica perde lo spazio finale, ed è stato corretto. I JSON sono validi.

4. **Terza ondata, soggetto lontano (secondo lotto, richiesto dal coordinatore).** Il rilevatore ha una seconda regola. Nella frase che precede il link (dal punto, dai due punti, dal punto e virgola o da un tag) cerca l'ultimo soggetto non retto da una preposizione:
   - se è femminile o plurale («La creatura subisce danni pieni ed è {Stordito 1}», «I nemici … o diventare {Spaventato 1}»), il link va accordato;
   - un soggetto maschile singolare più vicino lo annulla («rendendo il nemico», «sei», «facendolo»).

   I casi trovati erano 399. Li hanno lavorati tre subagenti, uno per gruppo di file, con lo stesso metodo delle prime due ondate. Il confronto con HEAD, tolte le etichette, è identico. L'unica eccezione è una parentesi di testo semplice, «(Spaventato 1 …)» → «(Spaventati 1 …)», dove il soggetto è «I nemici» (`equipment-combat` `Pzqgbtp3iVpW0pLY`).

## Conteggio per categoria

| File | 1ª ondata: corretti | 1ª ondata: catene | 2ª ondata: etichette accordate | Falsi positivi in baseline |
|---|---|---|---|---|
| talenti (`feats.it.json`) | 238 | 19 | 92 | 32 |
| equipaggiamento (`equipment.it.json`) | 152 | 10 | 123 | 14 |
| incantesimi (`spells.it.json`) | 120 | 15 | 110 | 9 |
| azioni (`actions.it.json`) | 21 | 2 | 6 | 4 |
| equipaggiamento da combattimento | 11 | 4 | 26 | 1 |
| background | 1 | 1 | 0 | 0 |
| condizioni (`conditions.it.json`) | 4 | 1 | 0 | 0 |
| **Totale** | **547** | **52** | **357** | **60** |

Prime due ondate: circa 950 etichette aggiunte o accordate.

Terza ondata (soggetto lontano):

| File | Casi | Corretti | Falsi positivi |
|---|---|---|---|
| equipaggiamento | 145 | 143 | 2 |
| talenti | 126 | 112 | 14 |
| incantesimi | 96 | 84 | 12 |
| equipaggiamento da combattimento | 22 | 20 | 2 |
| azioni | 8 | 8 | 0 |
| condizioni | 2 | 2 | 0 |
| **Totale** | **399** | **369** | **30** |

A questi si aggiungono 5 etichette di catena nella stessa frase. Esempi:
- «È {Immobilizzata}» detto della creatura;
- «{Maldestra 2}» nel Fallimento Critico;
- «mentre è nauseata, è anche {Rallentata 1}».

Correzioni di termine trovate lungo il lavoro:
- Concealed = «Occultate», non «Nascoste»: 2 etichette in azioni ed equipaggiamento da combattimento.
- Enfeebled = «Infiacchito», non «Debilitato»: 3 voci di incantesimi in cui l'etichetta andava comunque accordata.
- Stupefied = «Stupefatto», non «Stordito»: un'etichetta di talento (`BmWRjrnv7yWAvPr4`, ora «Stupefatta 1») e l'incantesimo Distorsione Temporale (vedi sotto).

## Enfeebled = «Infiacchito» (richiesta del coordinatore dopo la #487)

Il glossario dice enfeebled = «Infiacchito». Restavano rese vecchie, ora tutte corrette con l'accordo:
- **Etichette sui link `Item.Enfeebled`:**
  - 15 «Indebolito N»: azioni 2, equipaggiamento 6, equipaggiamento da combattimento 2, incantesimi 5;
  - 20 «Debilitato N»: incantesimi 19, equipaggiamento 1.
  - Gli accordi diversi dal maschile singolare sono due: «Le creature buone sono Infiacchite 2» e «La creatura che porta Azarim diventa Infiacchita 2». Gli altri casi hanno un soggetto maschile singolare o sono stadi di afflizione (nome base).
- **Testo semplice nelle traduzioni:**
  - Scorbuto Avanzato, stadi 1 e 2: «infiacchito 1»;
  - Stagione Insonne: «un bersaglio affaticato non diventa infiacchito»;
  - Distorsione Temporale: «diventa infiacchito; con un 3, diventa stupefatto» e «maldestro 1, infiacchito 1 o stupefatto 1». Anche «stordito» era sbagliato: in inglese è stupefied.
- **Testi scritti a mano:**
  - maledizione dell'oracolo (`oracleCurseEffects.ts`, gradi 1-4);
  - debilitazione del ladro (`rogueDebilitations.ts`);
  - Scintilla Energizzata dell'Exemplar (`exemplarEpithets.ts`);
  - reazione del campione (`championReactionSystem.ts`);
  - rune di Distruzione dei Non Morti e Uccisione dei Giganti (`weaponRunes.ts`);
  - beneficio del Paragone del taumaturgo;
  - etichetta della matrice k10 dell'audit.
- **Guardia nuova `src/i18n/enfeebledTermScan.test.ts`**, gemella di `drainedTermScan`, in `test:guardie`. Vieta:
  - «Indebolito N» / «Debilitato N» (con il grado, maiuscolo o minuscolo) in tutto `src`;
  - ogni etichetta su `Item.Enfeebled` che non inizi per «Infiacchit-», quindi anche «Indebolito» e «Debilitato» senza grado.

  Restano liberi gli usi generici senza grado («lascia la vittima indebolita»), «Colpo Debilitante» e Weakened = «Indebolito» nei nomi delle creature. Glossario aggiornato.

### Rilievo della revisione #491 (M1)

Nella maledizione Cosmo dell'oracolo, gradi 1-4 (`oracleCurseEffects.ts`), si leggeva «Infiacchito1;». La causa è un replace_all che ha perso lo spazio finale. Ora c'è lo spazio.

`enfeebledTermScan` ha un test in più: vieta ogni nome di condizione attaccato al grado, in tutti i sorgenti ts, tsx e json.
- Copre tutte le condizioni italiane in ogni genere e numero, maiuscole e minuscole, più le rese vecchie: «Infiacchito1», «Prosciugata2», «spaventati3».
- Escluse con il motivo solo `audit/k10Matrix.ts` e `audit/k10Lib.ts`: «prosciugato2», «indebolito2» lì sono id della matrice, non testo.
- Fuori da quei due file la guardia ha trovato solo le 4 righe dell'oracolo.

## Rete Tenace (`feats` `YndH82FX7KLawNBW`)

La frase è riscritta al singolare: «fili vaganti della rete si attaccano alla creatura, che resta Impreparata fino all'inizio del suo prossimo turno». Ho accordato anche «una creatura che hai Afferrata». Le sue due voci sono uscite dalla baseline.

**Testi delle creature (`creatures-*`).** Non contengono link a condizioni (0 link, 0 casi): non c'era niente da contare né da correggere.

## Falsi positivi rimasti (baseline della guardia)

Sono 88, tutti dichiarati in `src/i18n/condizioni-accordate-baseline.json`. Erano 60: Rete Tenace ne ha tolti 2 e la terza ondata ne ha aggiunti 30. Le ragioni:
- il soggetto è «tu», «il bersaglio», «quel nemico», «l'attaccante», «il non morto», «un membro del tuo raccolto» o «un oggetto»;
- aggettivi invariabili al femminile singolare o sempre invariabili: In Fuga, Invisibile, Morente, Scortese;
- la condizione è usata come nome di regola: «Le condizioni valide sono Clumsy, Drained…», «riduce le sue condizioni Drained, Clumsy…», «ad esempio, Scortese anziché Indifferente»;
- participio con avere dopo «che», dove l'accordo è facoltativo: «una creatura che hai Afferrato».

## Guardia

**`src/i18n/condizioniAccordateScan.test.ts`**, aggiunta a `test:guardie`. È un cricchetto: un caso nuovo fa fallire il test, e una voce della baseline che il rilevatore non trova più va tolta, quindi la baseline può solo scendere. Il rilevatore segnala:
- i link senza etichetta;
- le etichette al maschile singolare dopo un indizio di plurale o di femminile nella stessa frase («le creature», «gli alleati», «sono», «diventano», «gettate», «la creatura», «la rende»…);
- con la regola nuova, anche i casi in cui il soggetto femminile o plurale è a inizio frase, lontano dal link. Gli autocontrolli coprono: «La creatura subisce danni pieni ed è {Stordito 1}», «Una creatura che fallisce … cade anche Prono», «I nemici … o diventare {Spaventato 1}». Coprono anche i casi da NON segnalare: etichetta già accordata, «ma sei», «rendendo il nemico» e il soggetto retto da preposizione («dalle creature»).

Altri controlli:
- un test separato vieta le etichette attaccate alla parola dopo («{Abbagliata}per»);
- un autocontrollo verifica che il rilevatore veda «le creature Nascosto» e «La creatura è {Spaventato 2}», e che non segnali né le etichette accordate né «la condizione Nascosto» né «Il bersaglio è».

Ho aggiunto a `test:guardie` anche `drainedTermScan.test.ts` della #487, che mancava dall'elenco.

## Comandi eseguiti

- Guardia nuova più `conditionLabelsQaN241`, `drainedTermScan` e `descriptionSaveTextScan`, con `--poolOptions.forks.maxForks=2`: verdi.
- `npx eslint` sulla guardia: pulito.
- I 7 JSON sono validi; il confronto con la base, tolte le etichette, è pulito.
- `npm run test:guardie`, con le due guardie nuove nell'elenco: **tutto verde in 324 s**.
- Dopo Enfeebled, Rete Tenace e la terza ondata:
  - guardie `condizioniAccordateScan`, `enfeebledTermScan` e `drainedTermScan`, più `conditionLabelsQaN241` e `descriptionSaveTextScan`: verdi;
  - test delle maledizioni dell'oracolo, delle rune, del campione, dell'Exemplar e del ladro, più le guardie di glossario e testi IT (8 file): 144 verdi;
  - i JSON sono validi e il confronto con HEAD, tolte le etichette, è identico (salvo la parentesi dichiarata);
  - eslint sulle guardie: pulito;
  - `npm run test:guardie`: **tutto verde in 362 s**.
- Ho unito in questo branch `origin/claude/fix-qa-n241-oggetti` con i fix della revisione #487 (`d02d97fad`).

## Cosa NON è fatto o NON è verificato

- **Residui che nessuno dei due rilevatori vede.**
  - Frasi ellittiche che rimandano a un'altra frase: «Come il fallimento, ma {Maldestro 2}». Il soggetto sta nel paragrafo precedente.
  - Soggetti diversi da quelli dell'elenco del rilevatore (creatura, vittima, persona, preda, alleati, nemici, bersagli, avversari, attaccanti).
  - Il rilevatore li perde in silenzio: non ce n'è un conteggio.
- **Dubbi dei subagenti, lasciati come sono:**
  - `spells` `KSAEhNfZyXMO7Z7V` e `equipment-combat` `zPSImy0ENQjnRJNs`: gli atteggiamenti citati come esempio («Scortese anziché Indifferente») sono restati al singolare;
  - `spells` `AoRVRNaLpHZyhoSt`: «fino a un massimo di Prosciugato 4» è un valore usato come nome, quindi resta maschile.
- Suite completa, `test:isolated`, build e audit: in CI o al coordinatore.

## Da ricontrollare nel browser

1. **Incantesimo, plurale**
   - Passi: Sfoglia → Incantesimi, «Nebbia» (Mist).
   - Atteso: «Tutte le creature all'interno della nebbia diventano Occultate».
2. **Incantesimo, femminile**
   - Passi: Sfoglia → Incantesimi, «Luce Rivelatrice».
   - Atteso: «Una creatura colpita … è Abbagliata. Se la creatura era Invisibile, diventa invece Occultata».
3. **Talento**
   - Passi: Sfoglia → Talenti, un talento con «Fallimento Critico La creatura è Spaventata 3 …».
   - Atteso: etichette al femminile, nessun «Spaventato» dopo «La creatura».
4. **Equipaggiamento**
   - Passi: Sfoglia → Equipaggiamento, «Elisir dell'Occhio di Gatto» e un oggetto con «Fallimento: La creatura è stupefatta 1 per 1 minuto e Rallentata 1».
   - Atteso: tutto al femminile.
5. **Scheda: dettaglio di un talento o incantesimo del personaggio**
   - Passi: apri lo stesso testo dalla scheda.
   - Atteso: le stesse etichette, nella vista ricca e nell'anteprima in elenco (testo semplice).
6. **Inglese**
   - Passi: app in inglese, apri gli stessi testi.
   - Atteso: invariati; le etichette sono solo nelle traduzioni italiane.

7. **Soggetto lontano (terza ondata)**
   - Passi: Sfoglia → Equipaggiamento, «Pironite» (`6CnuU7AhzzAMGzAM`), sezione «Fallimento Critico La creatura subisce danni doppi, cade Prona, è Stordita 1».
   - Atteso: Prona e Stordita al femminile.
8. **Enfeebled**
   - Passi: Sfoglia → Incantesimi, «Distorsione Temporale».
   - Atteso: «Maldestro 1, Infiacchito 1 o Stupefatto 1», poi «maldestro 1, infiacchito 1 o stupefatto 1». Nessun «Indebolito», «Debilitato» o «stordito».
   - Poi un Oracolo con la maledizione al grado 2: «Infiacchito 2; penalità di stato -2 …».
9. **Rete Tenace**
   - Passi: Sfoglia → Talenti, «Rete Tenace» (talento ascendenza tripkee).
   - Atteso: «… alla creatura, che resta Impreparata fino all'inizio del suo prossimo turno».

## Decisioni richieste

Nessuna. Il coordinatore ha deciso i tre punti aperti: secondo lotto, Enfeebled, Rete Tenace. Sono tutti fatti in questa PR.
