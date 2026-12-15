# Lotto L4 del banco di certificazione: schema dell'atteso ed eccezioni

## Esito

Fatto, con il correttivo della revisione e quello del giro finale di Codex (sotto; in `22735ead6`, `9536debd6`, `9cb74cb00` e nel
commit del giro finale). Branch `claude/cert-l4`, PR in bozza
[#798](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/798) verso `lavoro/migliorie-6`. Nessun codice dell'app toccato.

## File e comportamento

| File | Cosa fa |
|---|---|
| `src/certificazione/atteso.schema.ts` | Tipi e validatore delle tabelle di classe, di `comune.json` e delle voci dei talenti; invarianti interne; riferimenti fra le tabelle; forma e confronto a cricchetto delle eccezioni; vocabolario delle voci |
| `src/certificazione/atteso.schema.test.ts` | Tabelle vere senza errori; un guasto per volta con il percorso atteso nell'errore; valori che vengono da un testo dei dati |
| `src/certificazione/eccezioni.json` | Parte vuoto |
| `src/certificazione/eccezioni.test.ts` | Numero di voci fissato (0), nessuna voce per classi certificate, ogni voce con un test vero che la prova |
| `src/certificazione/talenti.test.ts` | Fuori dalla riga L4, autorizzato dal coordinatore solo per il rilievo B5: le costanti del vocabolario sono sostituite da import dallo schema; nessun atteso cambiato |

Come lo usa il banco (L5-L10):

- `caricaAtteso()` restituisce `{ classi: { rogue, bard }, comune, talenti: Map<slug, voce> }`, tipizzati, o lancia con l'elenco
  completo degli errori. Chiave sconosciuta o mancante = errore.
- `caricaEccezioni()` e `confrontaEccezioni(eccezioni, controllo, classe, rilievi)`: il controllo pretende vuoti sia
  `nonDichiarati` (rosso nuovo) sia `superate` (voce non più vera). Va chiamato con **tutti** i rilievi di quel controllo per
  la classe, non con quelli di una sola parte del job a matrice.
- `abilitaCanonica('bardic-lore')` = `lore:bardic`: la forma in cui confrontare le Conoscenze.

Cosa controlla in più di `atteso.test.ts` e `talenti.test.ts`: chiavi chiuse a ogni livello, vocabolari chiusi, livelli 1-20
in ordine, PF = `hpPerLevel` × livello, gradi fra 0 e 4 che non scendono (un grado anticipato lo vede solo `atteso.test.ts`),
slot e Riserva di Focalizzazione che non scendono, campi da incantatore e Attacco Furtivo presenti a tutti i livelli o a
nessuno, numeri delle scelte uguali a quelli che ripetono, ogni talento citato in una tabella di classe con la sua voce
(stesso `_id` e livello, talenti imposti compresi), percorsi delle `interpretations` che portano a qualcosa.

## Correttivo della revisione (#798, punta 39ae90329)

| Rilievo | Cosa fatto | Fonte |
|---|---|---|
| M1 prova positiva | `prova.test` deve essere il titolo esatto di un `it`/`test` che gira (analisi del sorgente con `typescript`): commenti, stringhe, pezzi di nome, `skip`/`todo`/`skipIf` e `describe` spenti non contano, anche spenti con le opzioni (`{ skip: true }`, `{ todo: true }`, opzioni non scritte sul posto: N1 della revisione mirata); un titolo di soli segnaposto (`%s`) è respinto; `eccezioni.test.ts` non vale come prova, neanche con `.`, `..` o un'altra maiuscola nel percorso | progetto del banco §2.4 |
| M2 talenti imposti | il livello dei `forcedFeats` è quello della voce e lì c'è un talento di classe; in più il livello è quello scritto nel privilegio | `class-features/avenger.json`, `wellspring-magic.json` («as your 2nd-level class feat») |
| M3 numeri delle scelte | incantesimi di 1° e 10° = repertorio al livello in cui il rango compare; trucchetti = repertorio e, cumulati, `state.cantrips`; distintivi cumulati = `signatureSpells`; `N+Int` = `additionalBeforeInt` di classe e Avenger; racket o musa e caratteristica: una al 1°; debilitazioni: una dove arriva Debilitating Strike, due dove arriva Double Debilitation («apply two debilitations simultaneously»). Anche una di queste scelte tolta è un errore | Player Core .txt 7727-7731; `classes/rogue.json`, `bard.json`; `class-features/avenger.json`, `debilitating-strike.json`, `double-debilitation.json` |
| B2 Conoscenza Bardica | ogni `<x>-lore` di una sottoclasse vuole un talento concesso con `lore:<x>` nella voce; `atteso/` non toccato | `feats/class/bard/level-1/bardic-lore.json` (`system.skills.bardic-lore`) |
| B3 conteggio dei talenti | `classFeatOptions` senza talento di classe: «di troppo» | `classes/*.json` (`classFeatLevels`) |
| B4 valori liberi | aumenti liberi al 1° = 4 (schema); abilità a scelta ripetute o già fisse (schema); tradizione, caratteristica degli incantesimi e `slotModifier` contro il testo dei dati (test) | Player Core .txt 2329-2332, 7721-7723, 12955-12958; `class-features/bard-spellcasting.json`, `wellspring-magic.json` |
| B5 vocabolari | uno solo, esportato dallo schema (`statisticaNota`, `abilitaDiVoceNota`, `TIPI_RIGA`) e usato da `talenti.test.ts`; grado delle abilità 1 | costanti di `talenti.test.ts` (#792) |
| B6 divinità dell'Avenger | al livello in cui si sceglie il racket | `class-features/avenger.json` |
| C1 indice singolo | `levels[18]` è ammesso nei percorsi, gli indici oltre la tabella no | formato di `interpretations` |
| B1 eccezione mai confrontata | **non in questa PR** (coordinatore): la chiude L5 dopo l'unione di L4, con una verifica che ogni voce appartenga a una coppia (controllo, classe) confrontata | |

## Giro finale di Codex (#798, punta 9cb74cb00): 26 rilievi, 13 medi e 13 bassi

Tutti e 26 verificati sul codice e sul JSON: **nessuno falso**. Ogni caso nuovo è stato visto rosso sul codice di `9cb74cb00`
prima del fix (83 rossi: 29 in `eccezioni.test.ts`, 54 in `atteso.schema.test.ts`); fanno eccezione i 25 e 26, che sono difetti
dei test e si provano per mutazione (sotto). Nessun rilievo chiede di cambiare il formato di `atteso/`.

**Guardie di `titoliDiTest` (1-8): principio invariato.** Resta la lettura statica del sorgente con il titolo confrontato per
intero, ma da elenco di forme che spengono a **lista bianca**: conta solo `it`/`test` scritto per esteso, con titolo e funzione
scritti sul posto, come istruzione diretta del file o del corpo di un `describe` semplice; ogni altra forma non dà titoli e va
verso il rosso. L'alternativa «il titolo è fra i test registrati da vitest» (lanciare vitest sul file della prova) è più
robusta ma lenta e annidata: non l'ho implementata, la proposta resta aperta. Cambia però **che cosa si può citare**:
`prova.test` è il titolo del singolo caso (non del modello), e una tabella con funzioni, `as const` o una variabile nelle righe,
o con righe a oggetto (vitest cita i testi dei campi: `caso 'x'`, letto da `formatTitle` di `@vitest/runner`), non dà titoli:
chi scrive una prova in L5 o L9 cita un `it` semplice o una tabella di letterali. Dopo la consultazione dell'advisor la lista
bianca chiude anche: `return`/`throw` prima del test, `it`/`test`/`describe` che non siano quelli importati da `'vitest'` (alias,
altro file, ridichiarati), qualunque `.only` nel file, il contesto del test usato per altro che `ctx.<non skip>`.

| N. | Rilievo | Vero | Correzione e test |
|---|---|---|---|
| 1 | opzioni in una variabile (anche con la funzione nominata, o in coda) | sì | la funzione deve essere scritta sul posto e le opzioni sul posto, con `skip`/`todo` solo `false` e chiavi note; casi «opzioni in una variabile…», «skip e todo accesi o dubbi» |
| 2 | `if (false) it(...)`, funzione mai chiamata | sì | si entra solo nel file e nel corpo dei `describe`; casi «dentro un if», «dentro una funzione mai chiamata», «dentro un ciclo o un gancio» |
| 3 | `it.each([])` e `describe.each([])` | sì | una tabella dà un titolo per riga, quindi zero; `describe.each` non si apre; casi «tabella vuota», «gruppo con tabella» |
| 4 | tutti i file letti come TSX | sì | `.ts` o `.tsx` secondo l'estensione e, se il file non si legge (errori di sintassi), nessun titolo; casi «un file .ts con una funzione generica…», «un file rotto…», «i file veri del banco…» (`atteso.schema.test.ts:22` ha una funzione generica) |
| 5 | `describe .skip(...)` con spazio o a capo | sì | il chiamante deve essere l'identificatore `describe`, non un testo; casi «gruppo spento con un punto a capo / con spazio prima del punto» |
| 6 | `ctx.skip()` immediato | sì | il contesto del test si può usare solo come `ctx.<non skip>` o destrutturato senza `skip` né `...`: non conta un test che lo passa, lo assegna a un altro nome o chiama `skip` (anche condizionato); casi «skip chiamato subito», «skip preso dal contesto», «il contesto con un altro nome / passato a una funzione» |
| 7 | titolo `[%s] %s: %s` | sì | dopo aver tolto i segnaposto servono due parole fatte di lettere o cifre; casi «titolo di soli segnaposto e punteggiatura», «… e trattini», «… di una parola sola» |
| 8 | titolo di una tabella senza il caso | sì | `prova.test` deve essere il titolo del singolo caso (segnaposto `%s %d %i %f %j %# %%` formattati come `formatTitle` di vitest; `$campo`, `%o %O %p`, righe a oggetto e tabelle non leggibili sul posto non contano); casi del gruppo «tabelle: …» (una riga tolta fa sparire il titolo) |
| 9 | talenti imposti non verificati | sì | contro il privilegio: nome e livello di ogni «You must select X as your Nth-level class feat» devono coincidere con `forcedFeats` (anche vuoto o scambiato); `class-features/wellspring-magic.json`, `avenger.json`; casi «Wellspring senza/con un altro talento imposto», «Avenger senza talento imposto» |
| 10 | divinità dell'Avenger tolta o doppia | sì | schema: una sola scelta `deity` se e solo se c'è `deityDivineSkill`; dati: il `ChoiceSet` con `itemType: deity` di `avenger.json`; casi «divinità … tolta / doppia / scelta da chi non ne prende l'abilità», «Avenger senza divinità né abilità della divinità» |
| 11 | abilità a scelta della Mente Criminale | sì | schema: una `chooseOne` non può essere già concessa dalla classe (se la sottoclasse non sostituisce la base); dati: sono le abilità del `ChoiceSet` di `mastermind.json`; casi «già concessa dalla classe», «… tolta», «… cambiata» |
| 12 | Dedizione gratuita del Truffatore Mistico | sì | schema: l'elenco delle Dedizioni e la concessione con `choiceList` vanno insieme, e la concessione vuole l'elenco; dati: `eldritch-trickster.json` ha `ChoiceSet` e `GrantItem` da elenco; casi «Truffatore senza concessione», «concessione senza elenco», «elenco delle Dedizioni tolto» |
| 13 | `ability` delle Dedizioni scartata | sì | dati: la caratteristica è quella che il talento dice («Your key spellcasting attribute … is Intelligence», `wizard-dedication.json`) o, dove non la dice (Psychic, Summoner), quelle dei prerequisiti; caso «caratteristica della Dedizione del Mago» |
| 14 | concessioni di sottoclasse (livello, completezza, tipo) | sì | schema: ogni concessione arriva al livello in cui si sceglie la sottoclasse; dati (il documento si cerca per `_id`, non solo per slug, e deve avere anche il nome scritto; casi «slug e _id di un altro talento col nome giusto», «privilegio con un _id che non è suo»): i `GrantItem` del privilegio (Hunt Prey, `maestro.json`, `enigma.json`), l'incantesimo della musa («Muse Spell X») e il tipo del documento dell'`id` (talento, incantesimo, azione; `sVjATEo8eqkAosNp` è il talento, `irTdhxTixU9u9YUm` l'incantesimo); casi «incantesimo del Maestro al 20°», «Hunt Prey tolta», «_id del talento al posto di quello dell'incantesimo», «incantesimo della musa tolto / cambiato» |
| 15 | livello del requisito delle debilitazioni | sì | `requires.level` passa al controllo incrociato con la voce; casi «livello di Vicious Debilitations», «… della seconda debilitazione dello stesso talento», «… con due talenti». **Fuori dal lotto:** la `Map` di `atteso.test.ts:365-372` sovrascrive il livello per slug e perde l'errore; file non mio, segnalato al coordinatore (lo schema ora lo vede comunque da `caricaAtteso`) |
| 16 | racket del requisito non verificato | sì | dati: i prerequisiti del talento (`vicious-debilitations.json`: «ruffian racket» e Debilitating Strike) dicono il racket; casi «racket sbagliato / tolto / in più» |
| 17 | scelte facoltative e scambi | sì | schema: `optional` solo sullo scambio, e lo scambio è esattamente uno per livello dal 2° in cui c'è il repertorio (Player Core .txt 7794-7803: «Each time you gain a level and learn new spells, you can swap…»); casi «seconda musa facoltativa», «scambio di due / tolto / che non è facoltativo» |
| 18 | `what` e `from` indipendenti | sì | schema: tabella scelta → fonte ammessa, e le scelte da elenco (muse, racket, debilitazioni) vogliono il loro elenco non vuoto; casi «musa dai racket», «musa senza fonte», «trucchetti dalla fonte degli incantesimi», «scambio con una fonte», «elenco … tolto / vuoto» |
| 19 | campi di una classe sull'altra | sì | schema: `gains.repertoire` e le scelte di incantesimi solo per chi lancia; Attacco Furtivo in `state` se e solo se il privilegio `sneak-attack` è nella tabella; casi «Ladro con repertorio / con incantesimi distintivi», «Bardo con Attacco Furtivo», «Ladro senza il privilegio…» |
| 20 | `countByLevel: {}` | sì | `countByLevel` vuole almeno una voce; caso «conteggio per livello vuoto» |
| 21 | `+N` senza limite | in parte | `+N` fra 1 e il tetto (`cap`, o il massimo: 3 Punti Focalizzazione, Player Core .txt 7783; 10 trucchetti; 5 slot); casi «trucchetti in più di zero», «punti di focalizzazione oltre il tetto / il massimo». **Non chiuso:** il valore esatto contro il testo (Cantrip Expansion `+1` con due trucchetti da scegliere passa); il legame fra `delta` e `choices` non vale per tutte le voci (Psychic `+1`, Witch `+1` con scelta di 2, Wizard `+2` con altre scelte da 4), quindi serve un confronto col testo di ogni talento, che spetta a `talenti.test.ts` (#792): in «Non verificato» |
| 22 | `lore:---` | sì | nome fatto di parole minuscole separate da un solo trattino, in una sola definizione per voci e tabelle; casi «Conoscenza senza nome / con due trattini», «il vocabolario condiviso… rifiuta» |
| 23 | `talenti/non-esiste` | sì | un percorso `talenti/` deve essere `talenti/<slug>.<campo>`; caso «percorso di talento senza campo» |
| 24 | percorsi con sintassi residua e intervalli | sì | grammatica intera del percorso; `[n..m]` vuole il campo a **tutti** i livelli del tratto (`[]` basta uno); casi «percorso con punti di troppo / parentesi di troppo / solo di punti», «intervallo con un livello senza il campo», «un intervallo… resta ammesso» |
| 25 | «preso sotto il suo livello» passava per un altro errore | sì | il caso vecchio (`takenAt = 0`) ora si chiama «… a un livello che la forma non ammette» e il nuovo usa Twin Parry (4°) preso al 3°. **Mutazione:** con il controllo di `validaRiferimenti` spento il vecchio resta verde e il nuovo diventa rosso |
| 26 | voce ripetuta con slug e `_id` insieme | sì | due casi indipendenti (solo slug, solo `_id`). **Mutazione:** tenendo solo il controllo sullo slug diventa rosso «lo stesso _id», solo su `_id` «lo stesso slug»; il caso vecchio restava verde in entrambe |

## Secondo giro di Codex (#798, punta 2c67b36ac): 45 rilievi, tutti Bassa o Cosmetica

Smistamento deciso dal coordinatore (A: lettore statico, B: schema e Foundry, C: mutazioni non coperte, D: cosmetica). Esito:
**veri e corretti 26** (6, 8, 12-29, 40-45), **fuori ambito 9** (1-5, 7, 9-11, motivati sotto; 1, 2 e 7 poi corretti nel terzo giro), **parziale 1** (30), **casi di copertura
aggiunti 9** (31-39).
Ogni caso nuovo visto rosso: i casi dei lettori (A) con le guardie spente a mano (16 rossi), i casi dello schema (B) sul codice
di `2c67b36ac` (20 rossi), quelli di copertura (C) con le mutazioni di Codex rifatte (13 rossi); le mutazioni sono state
ripristinate e la suite è tornata verde.

**Modello di minaccia della prova positiva** (scritto in testa a `eccezioni.test.ts`): la lettura dei titoli protegge dagli
**errori onesti** di chi scrive una prova (test spento, titolo inesistente, file che non gira, titolo ambiguo). Non protegge da chi
vuole aggirarla di proposito: nessuna forma di elusione deliberata è inseguita una per una. Che la prova provi davvero
l'eccezione resta alla revisione.

| N. | Esito | Correzione e test |
|---|---|---|
| 1 | fuori ambito, poi corretto nel terzo giro | `return` condizionale che rende irraggiungibile un test: la verifica di Codex ha obiettato che può dipendere da una configurazione; vedi «Terzo giro» |
| 2 | fuori ambito, poi corretto nel terzo giro | `({'skip': salta}) => salta()`: la chiave fra virgolette è sintassi ordinaria; vedi «Terzo giro» |
| 3 | fuori ambito | `ctx.task.context.skip()`: si arriva al contesto per un percorso che nessuno scrive per caso |
| 4 | fuori ambito | `arguments[0].skip()`: elusione deliberata |
| 5 | fuori ambito | `task.pending = true`: elusione deliberata |
| 6 | vero | un gancio `beforeEach`/`beforeAll`/`afterEach`/`afterAll` che non è una funzione scritta sul posto, o che usa il contesto per altro che `ctx.<non skip>`, azzera i titoli del file; casi «un gancio che salta i test / con skip destrutturato / che non si legge / che non usa il contesto» |
| 7 | fuori ambito, poi corretto nel terzo giro | `{ repeats: -1 }` o `{ retry: -1 }`: un valore negativo può venire da un calcolo sbagliato; vedi «Terzo giro» |
| 8 | vero | l'opzione `{ only: true }` passata a `it`/`test`/`describe`/`suite` conta come `.only` (anche su un gruppo); casi «l'opzione only di un altro test / di un gruppo» |
| 9 | fuori ambito | `const { only } = it`: elusione deliberata |
| 10 | fuori ambito | funzione generatrice come test: forma che non si scrive per caso |
| 11 | fuori ambito | `it` ridichiarato dentro un'espressione di funzione nominata: elusione deliberata |
| 12 | vero | un `throw` al livello del file o del corpo di un gruppo fa fallire la raccolta di vitest: nessun titolo vale, nemmeno quelli prima; il caso che lo consolidava è invertito; casi «un throw al livello del file / nel corpo di un gruppo» |
| 13 | vero | la formattazione dei segnaposto è quella di `format` di `@vitest/utils` (`%d` come `Number`, `%i` come `parseInt`, `%f` come `parseFloat`); casi «%d con un decimale», «%i e %f con un testo», «%f» |
| 14 | vero | si leggono tanti valori quanti `%` e i valori che avanzano si accodano; `%c` ne consuma uno; un segnaposto senza valore resta com'è (il caso che lo respingeva è corretto); casi «valori che avanzano», «%c consuma un valore», «segnaposto senza valore resta com'è» |
| 15 | vero | `-0` con `%s` dà `-0`; con `%f` vale la regola di `formatTitle` (rivista nel terzo giro, D3); casi «-0 con %s», «-0 con %f» |
| 16 | vero | `prova.test` deve comparire **una sola volta** fra i titoli letti (`esitoDellaProva`: 0 volte «assente», 2 o più «ambiguo»); caso «un titolo che compare due volte non vale» (due `describe`, o una tabella che dà lo stesso titolo a due righe) |
| 17 | vero | il file della prova deve essere negli `include` di una configurazione di vitest (principale, isolata, banco, audit; non l'emulatore) e non nei suoi `exclude`, letti dai file `vitest*.config.ts`; casi «il file gira in una configurazione: …» e «un file che non gira in nessuna configurazione» |
| 18 | vero | il falso rosso: `.only` conta solo se la catena parte da `it`/`test`/`describe`/`suite`; `expect(record.only)` e `{ only: true }` come dato non contano; caso «un campo only che non è di un test» |
| 19 | vero | `avenger.json` concede l'azione di `Compendium.pf2e.actionspf2e` (`Hunt Prey`, `_id` `JYi4MnsdFu618hPm`): la cartella del documento si ricava dal compendio del `GrantItem`, non si accetta più il privilegio omonimo (`0nIOGpHQNHsKSFKT`); caso «Hunt Prey con l'_id del privilegio omonimo» |
| 20 | vero | una concessione senza `slug` né `id` saltava il confronto: ora lo schema chiede «serve slug e id» a ogni concessione che non è da elenco; caso «concessione senza slug né _id» |
| 21 | vero | la concessione da elenco (`GrantItem` `{item|flags…eldritchTrickster}`) concede un talento di Dedizione: deve essere `type: feat`; caso «Dedizione gratuita come azione» |
| 22 | vero | il confronto era booleano: ora il numero di concessioni da elenco è uguale a quello dei `GrantItem` da elenco; caso «due Dedizioni gratuite» |
| 23 | vero | l'incantesimo di focalizzazione è quello che il talento concesso dice di insegnare («You learn the … focus spell», `lingering-composition.json`); stesso insieme, in entrambi i versi; casi «… a chi non ha il talento», «… del Maestro tolto» |
| 24 | vero | il documento dell'incantesimo di focalizzazione ha il tratto `focus` (`spells/focus/lingering-composition.json`; `soothe.json` non lo ha); l'incantesimo della musa ha il rango del documento; casi «Soothe come incantesimo di focalizzazione di Enigma», «incantesimo della musa di un altro rango» |
| 25 | vero | una sottoclasse senza privilegio nei dati non salta più: errore «nessun privilegio con questo slug»; caso «sottoclasse senza privilegio nei dati» |
| 26 | vero | l'abilità richiesta è quella dei prerequisiti («trained in Medicine», `bloody-debilitation.json`) e il tiro quello della descrizione («critically succeed», `critical-debilitation.json`); casi «Bloody Debilitation senza l'abilità / con un'altra», «abilità richiesta a chi non la chiede», «Critical Debilitation senza il tiro», «tiro richiesto a chi non lo chiede» |
| 27 | vero | `signature-spells.json`: «For each spell rank you have access to, choose one spell of that rank»: il primo livello con distintivi ne dà uno per rango accessibile (conteggio = rango del repertorio, fonte «one per accessible rank»), i successivi uno per rango nuovo («new rank»); casi «distintivi del 5° dichiarati “uno per rango”», «del 3° dichiarati “nuovo rango”», «del 3° che non coprono i ranghi» |
| 28 | vero | regressione mia: un segmento può cominciare con una cifra (`medium.13`, `countByLevel.18`); casi «un percorso con segmenti numerici si risolve» e quello di talento |
| 29 | vero | un `countByLevel` deve avere almeno una chiave non oltre il livello del talento; caso «conteggio per livello che non parte dal livello del talento» (unico uso vero: Deep Lore, 18) |
| 30 | **parziale** | `spellSlots` ora al massimo `+1` (Perfect Encore, «an additional 10th-rank spell slot», è l'unico del perimetro; il limite si alza col testo davanti); un controllo contro il testo (`deltaControITesti`) confronta il numero dei trucchetti e degli slot **dove il testo lo dice** («add/prepare/learn two additional cantrips», «gain an additional … spell slot»): Cantrip Expansion `+1` e Perfect Encore `+2` diventano rossi. Le Dedizioni, il cui testo non dice un numero in quella forma, restano controllate solo come intervallo: dichiarato in «Non verificato» |
| 31 | coperto | casi «Punti Focalizzazione oltre un tetto più basso del massimo» (rosso con `tetto = massimo`) |
| 32 | coperto | casi «trucchetti oltre il massimo», «slot oltre l'unico» (rossi con i massimi a 99) |
| 33 | coperto | caso «il livello del secondo talento di un requisito con due» (rosso con un solo slug dell'`anyOf`) |
| 34 | coperto | caso «caratteristica della Dedizione dello Psichico» (rosso senza il ramo dei prerequisiti) |
| 35 | coperto | caso «un intervallo con il campo mancante al primo livello non porta a nulla» (rosso se si guarda solo l'ultimo) |
| 36 | coperto | casi «percorso: …» (selettore per slug, slug inesistente, segmento per tipo; rossi senza il confronto) |
| 37 | coperto | caso «incantesimo della musa cambiato per intero (nome, slug e _id)» (rosso senza il confronto del nome) |
| 38 | coperto | caso «talento imposto con il solo _id sbagliato» (rosso senza il confronto dell'_id) |
| 39 | coperto | caso «elenco delle Dedizioni vuoto» (rosso se basta che l'elenco esista) |
| 40 | vero | caso «`describe` importato con il nome di `it`» (rosso senza il controllo degli alias) |
| 41 | vero | caso «opzioni in una variabile, funzione scritta sul posto» (la funzione nominata nascondeva il controllo; l'altra guardia sulle opzioni in coda resta e copre da sola: nessuna mutazione singola lo rende rosso) |
| 42 | vero | casi «%f» e «indice dei casi» (rossi con `%f` disabilitato e con l'indice sempre 0) |
| 43 | vero | caso «funzioni classiche» (`function () {}` e `async function () {}`; rosso senza `isFunctionExpression`) |
| 44 | vero | «Punti Focalizzazione» (glossario) nel commento di `atteso.schema.ts` e nei titoli dei test |
| 45 | vero | spazi dopo la virgola in due righe di `eccezioni.test.ts` |

## Terzo giro: verifica di Codex sul correttivo (80959df50..85c069c9c)

Codex ha chiuso 36 rilievi su 45 e ne ha lasciati aperti 9 (6, 8, 16, 26, 27, 30 e le motivazioni «fuori ambito» di 1, 2, 7),
più 4 difetti nuovi (D1-D4), tutti di gravità bassa. Il coordinatore ha chiesto di correggerli, e per 1, 2 e 7 di correggere se
la correzione è piccola e locale, altrimenti di precisare la motivazione. Tutti e tre erano piccoli e locali: **nessuno resta
fuori ambito fra questi**. Restano fuori ambito, con la motivazione che Codex ha accettato, 3, 4, 5, 9, 10 e 11.

| N. | Esito | Correzione e prova (rossa prima, mutazione ripristinata) |
|---|---|---|
| 6 | fatto | i ganci si riconoscono anche importati con un altro nome (`import { beforeEach as setup }`) o dall'import «tutto» (`v.beforeEach`): `nomiLocaliDi`. Casi «un gancio rinominato che salta i test», «… innocuo», «un gancio dell'import “tutto”». Rosso se l'alias non si guarda |
| 8 | fatto | l'opzione `{ only: true }` si trova anche in una `const` del file passata al test (`it('x', opts, …)`, anche in coda); una funzione scritta in una variabile non è un oggetto e non conta. Casi «only in una variabile, funzione sul posto / in coda», «una variabile con only spento», «una funzione con il nome di una variabile». Rosso se l'identificatore non si risolve |
| 16 | fatto | un titolo uguale scritto in una forma che la lista bianca non legge (`it.concurrent`, `it.skip`, `it.each`, `it` importato con un altro nome) conta lo stesso: `titoliScrittiInQualunqueForma`; le volte sono il più alto dei due conteggi. Casi «con un omonimo» e «con un omonimo saltato» nel test «un titolo che compare due volte non vale». Rosso senza il secondo conteggio |
| 26 | fatto | il trigger di Critical Debilitation, oltre a esserci, deve essere un successo critico («critically succeed» nel testo): «failure on the Strike» ora è rosso. Caso «Critical Debilitation con un altro esito del tiro». Rosso senza il controllo del valore |
| 27 | fatto | tutte le righe di «signature spells» del livello devono avere la fonte giusta (prima si guardava solo la prima: «uno per rango» + «nuovo rango» da uno ciascuno passava). Caso «distintivi del 3° in due righe, una per fonte». Rosso con il vecchio `find` |
| 30 | fatto | `deltaControITesti` legge anche «gain two cantrips» (Minor Magic: «gain two cantrips from the common cantrips…»): `+1` diventa rosso. Caso aggiunto nel test «i delta di numero dicono quello che dice il testo del talento». Rosso con la vecchia espressione. Le Dedizioni restano a intervallo (vedi «Non verificato») |
| D1 | fatto | `documentoDi` ora controlla che la cartella del compendio sia quella del tipo scritto (`CARTELLA_DEL_TIPO`): Hunt Prey scritta come `feat` o `focusSpell` non trova più il documento. Casi «Hunt Prey scritta come talento / come incantesimo». Rosso senza il controllo (il secondo era già rosso per un'altra via) |
| D2 | fatto | `haUnSoloQuesto` conosce i nomi con cui il file importa `it`/`test`/`describe`/`suite` (`import { test as spec }`, `import * as v`): `spec.only(…)` non passa più. Casi «.only di un test importato con un altro nome / dell'import “tutto”». Rosso senza gli alias |
| D3 | fatto | il «-» di `%f` segue la regola vera di `formatTitle` di vitest: l'i-esimo `%f` lo prende se l'i-esimo **valore della riga** è `-0`, non per ogni `-0` della riga (letto in `@vitest/runner/dist/index.js`, `formatTitle`). Prima la riga intera era scartata. Casi «-0 che non appartiene al %f» (`prova numeri 1 0`), «-0 al posto del primo valore, %d poi %f» (`n 0 -0`), «-0 con %f» (`v -0`). Rossi senza la regola |
| D4 | fatto | il test inserisce davvero Soothe (documento vero, senza il tratto `focus`) fra le concessioni di Enigma come `focusSpell` e pretende l'errore preciso «Soothe non è un incantesimo di focalizzazione». **Provato:** con il controllo del tratto `focus` spento il caso diventa rosso (visto). Il controllo «insegna» scatta lo stesso, ma ha un messaggio diverso: il caso guarda il messaggio del tratto |
| 1 | fatto | un `if` che contiene un `return` (non in una funzione annidata) ferma la raccolta, come un `return`: `haUnReturn`. Casi «un return in un if», «… annidato», «un return di una funzione annidata non conta». Rossi senza |
| 2 | fatto | il nome della proprietà si legge anche fra virgolette (`{ 'skip': salta }`), una chiave calcolata o una destrutturazione annidata del contesto contano come pericolose. Casi «skip con la chiave fra virgolette / calcolata», «destrutturazione annidata del contesto», «una chiave fra virgolette che non è skip». Rosso con il vecchio `getText()` |
| 7 | fatto | `retry` e `repeats` ammessi solo come numero scritto senza segno (con `-1` il test non gira). Casi «retry negativo», «retry e repeats numerici». Rosso con l'ammissione di qualunque valore |

Mutazioni del terzo giro: 12 mutazioni insieme sul codice, **16 rossi** (11 in `eccezioni.test.ts`, 5 in `atteso.schema.test.ts`), tutte
ripristinate a mano e verificate con la suite verde (385/385). Non rosso da solo: «Hunt Prey scritta come incantesimo» (già
respinto dal tipo `spells` senza il documento). Le prove D4 e D1 sono nelle righe sopra.

## Per L5 e L9: come citare la prova di un'eccezione

Regola pratica (confermata dal coordinatore: la lettura sbaglia solo verso il rosso, mai verso un verde falso). `prova.file` e
`prova.test` di ogni eccezione citano **un `it`/`test` semplice** oppure **una riga di una tabella di letterali**:

- `it`, `test` e `describe` importati da `'vitest'` con il loro nome, mai alias né ridichiarati;
- titolo e funzione scritti sul posto (una stringa e una funzione freccia o `function`), opzioni solo `timeout`/`retry`/`repeats`;
- come istruzione diretta del file o del corpo di un `describe(...)` semplice, prima di qualunque `return`/`throw`;
- nessun `.only` (né l'opzione `{ only: true }`) nel file, nessun `ctx.skip()` (il contesto del test, se c'è, si usa solo come
  `ctx.<altro che skip>`), nessun gancio `beforeEach`/`beforeAll` che non sia una funzione scritta sul posto senza contesto, nessun
  `throw` al livello del file;
- il titolo compare **una sola volta** nel file, e il file è fra gli `include` di una configurazione di vitest (non
  `src/audit/*.test.ts` senza `.audit`, non `*.emulator.test.ts`);
- in una tabella, righe fatte solo di letterali (testo, numero, vero/falso, nullo) e segnaposto `%s %d %i %f %j %# %%`;
  `prova.test` è il titolo **del caso** già formattato.

Esempio che passa:

```ts
import { describe, it } from 'vitest';

describe('eccezione: Wellspring', () => {
    it('il -1 di Wellspring non entra nel modificatore', () => { /* … */ });
    it.each([['occulto', 1], ['primitivo', 2]])('tradizione %s, rango %d', (_t, _r) => { /* … */ });
});
// prova.test: "il -1 di Wellspring non entra nel modificatore"
//          o "tradizione primitivo, rango 2"
```

Esempi che **non** passano (nessun titolo, quindi `provaMancante` dà rosso): `it.each(righe)(…)` con `righe` in una variabile,
righe a oggetto con `$campo`, righe con funzioni dentro, `it.concurrent`, `it.for`, `describe.each`, titolo composto con `${…}`,
test dentro un `if`, un ciclo o una funzione.

## Fonti (per la revisione riga per riga)

L4 **non scrive valori attesi né eccezioni**: `atteso/` è invariata ed `eccezioni.json` è vuoto. Vincoli dello schema che
dipendono dalle regole, oltre a quelli della tabella sopra:

| Vincolo in `atteso.schema.ts` | Fonte |
|---|---|
| PF di classe = `hpPerLevel` × livello | `classes/rogue.json`, `bard.json` (`system.hp`); Player Core .txt 2680-2686, 7424-7428 |
| `focusPoints` e `focusPointsAtFirstLevel` al massimo 3 | Player Core .txt 7783 |
| `maxSkillRank` fra 2 e 4 | Player Core .txt 13040-13043 (Ladro), 7939-7943 (Bardo) |
| Gradi di competenza 0-4 | Player Core .txt 30766-30772 |
| Al massimo un talento per tipo e un aumento di abilità per livello | `classes/*.json` (`*FeatLevels`, `skillIncreaseLevels`) |
| Aumenti di caratteristica al massimo 4 per livello | Player Core .txt 12955-12963, 7721-7729 |
| PF per livello di una classe fra 6 e 12; slot per rango al massimo 5 | limiti larghi di sanità, non regole |
| Gradi, slot, trucchetti, Riserva e Attacco Furtivo non scendono salendo di livello | Player Core .txt 12890-12941, 7664-7707 |

## Casi

Il lotto non aggiunge regole di gioco: la tabella dei casi è quella dei test (`it.each`).

| Gruppo | Casi |
|---|---|
| Tabelle vere | 3 |
| Guasti alle tabelle di classe, più la radice di tipo sbagliato | 25 |
| Guasti a `comune.json` e alle voci dei talenti | 17 |
| Riferimenti fra le tabelle | 12 |
| Rilievi della revisione (schema, riferimenti, vocabolario, dati) | 41 |
| Giro finale di Codex: tabelle, talenti, riferimenti e dati (rilievi 9-26 e nomi uguali con documenti diversi) | 62 |
| Forma di un'eccezione | 17 |
| Prova positiva di un'eccezione e lettura dei titoli (rilievi 1-8 e lista bianca) | 56 |
| File delle eccezioni e cricchetto | 7 |

## Test visti rossi prima del fix

- Primo giro: `atteso.schema.test.ts` contro uno stub che non controllava nulla, 49 rossi su 52, di cui 48 per il motivo
  giusto (il quarantanovesimo era uno slug di esempio sbagliato nel test); il caso «versione dello schema» dopo il rosso è
  passato da 1 a 2. `eccezioni.test.ts` contro funzioni vuote, 12 rossi su 18. Due casi sui percorsi delle interpretazioni
  aggiunti dopo, non visti rossi.
- Correttivo: con le mutazioni del revisore, **40 rossi** sul codice di `39ae90329` (35 in `atteso.schema.test.ts`, 5 in
  `eccezioni.test.ts`; il controllo contro i dati e la ricerca dei titoli partivano da stub vuoti). Non rossi fra i nuovi:
  `skill:volo` e `proficiency:volo` (già respinti), i due «contro i dati … passa», «una prova che esiste passa», «file che non
  c'è», «nome mai scritto».
- Altri **10 rossi** sul codice di `22735ead6`, trovati prima di consegnare: titolo `%s` e percorsi con `.`, `..` o maiuscola
  (5); scelta di musa, racket, caratteristica e delle due debilitazioni tolta (5).
- N1: il caso «contano solo i titoli di test che girano», con le righe delle opzioni e di `suite.skip`, rosso sul codice di
  `9536debd6`.
- Giro finale di Codex: **83 rossi** sul codice di `9cb74cb00` (29 in `eccezioni.test.ts`, 54 in `atteso.schema.test.ts`), poi
  altri **17 rossi** sul codice di `b67cf078e` per i rilievi dell'advisor (13 sulla lettura dei titoli, 3 su nomi uguali con
  documenti diversi, 1 sulle tabelle a oggetto), poi verdi 295/295. Non rossi fra i casi nuovi, e perché: le guardie di forme già riconosciute («il contesto usato per altro», «gruppi
  dentro gruppi», «un intervallo… resta ammesso») e i casi 25 e 26 (difetti dei test, provati per mutazione, vedi tabella).
- Secondo giro di Codex: 16 rossi nei casi dei lettori (guardie spente a mano), 20 rossi nello schema sul codice di `2c67b36ac`,
  13 rossi nei casi di copertura con le mutazioni rifatte; non rossi alla prima corsa: «un throw prima…» (invertito), «opzioni in
  una variabile, funzione scritta sul posto» (copre un'altra guardia), «Soothe come incantesimo di focalizzazione» (già respinto da
  un altro controllo) e i casi del confronto con il testo (`deltaControITesti` è codice del test: i casi negativi lo provano).
- Cambiato un caso esistente: la «statistica inventata» era `ac`, che nel vocabolario unico è valida; ora è `fortuna`; il caso
  «talento preso sotto il suo livello» ora si chiama «… a un livello che la forma non ammette» (rilievo 25); la lettura dei
  titoli prima era `titoliDiTest(sorgente)`, ora `titoliDiTest(sorgente, nomeFile)` con la lista bianca.

## Comandi eseguiti

- `npx vitest run` su `atteso.schema.test.ts` (200), `eccezioni.test.ts` (130), `talenti.test.ts` (12), `atteso.test.ts` (43),
  forks 1-2: 385/385 (dopo il terzo giro; 361/361 alla punta `85c069c9c`).
- `npx tsc -b`: pulito.
- `npx eslint` sui quattro file `.ts` toccati: pulito.
- `npm run test:guardie`: tutto verde in 546 s (95 file principali, 14 di audit, 3 isolati), su `22735ead6`; non rilanciato
  dopo (quota stretta, e non esegue i file di questo lotto).
- `npm run check:delegato -- --base lavoro/migliorie-6` (senza `--audit`, `--allow` sui sei file del lotto): VERDE.

## Checklist

1. Test rosso prima del fix: sì per i rilievi; l'elenco dei mai rossi è sopra.
2. Stringhe in entrambe le lingue: n.a., nessun testo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, i riferimenti fra tabelle confrontano entrambi.
5. Livello: sì, per le invarianti che vanno per livello e per i talenti imposti.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, le due affermazioni troppo larghe della prima consegna (livello dei talenti
    imposti, «gradi») sono corrette.
11. Regola dal manuale: sì, fonti nelle due tabelle.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: i quattro file che leggono `certificazione/atteso` o lo schema.
15. Tutte le strade dello stesso dato: sì, `atteso.test.ts` è invariato; `talenti.test.ts` usa lo stesso vocabolario dello
    schema.
16. Collisioni e doppioni: sì, voci ripetute (talenti, sottoclassi, eccezioni, abilità) sono errori.

Altri lettori controllati: `atteso/*.json` è letto da `atteso.test.ts`, `talenti.test.ts` e dallo schema; `eccezioni.json`
solo dallo schema e dal suo test.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: il lotto non tocca l'app.

## Non verificato

- Nessuno strato del banco usa ancora `caricaAtteso` e `confrontaEccezioni`: i tipi possono rivelarsi scomodi in L7 e L8.
- Il testo libero (`situational`, `effects`, `value` non numerici, `filter`, `options`) è controllato solo come non vuoto.
- `rankValues`, formule di `comune.json`: forma, non contenuto.
- La prova positiva dimostra che un test con quel nome esiste e non è spento, non che provi davvero l'eccezione: quello resta
  alla revisione. Non controlla nemmeno che il file giri in una configurazione di vitest; `it.concurrent`, `it.for` e i
  titoli calcolati non sono riconosciuti (l'errore va verso il rosso).
- **Rilievi 21 e 30 non chiusi del tutto:** `delta.value` è controllato come intervallo e, dove il testo del talento dice il numero
  («add two additional cantrips», «an additional … spell slot»), contro quel numero; per le Dedizioni (e per i Punti Focalizzazione)
  resta solo l'intervallo.
- **Elusioni deliberate della prova positiva** (rilievi 3, 4, 5, 9, 10, 11 del secondo giro; 1, 2 e 7 sono stati corretti nel terzo): non sono inseguite, vedi il modello di minaccia
  in testa a `eccezioni.test.ts`. Il controllo dei ganci e del `.only` è per catena `it`/`test`/`describe`/`suite`: un `.only` di un
  altro nome (`const { only } = it`) non si vede.
- **Configurazioni di vitest:** il glob dei file `vitest*.config.ts` supporta `**`, `*` e `{a,b}`; un glob con altro (`?`, `[]`,
  `!`) non corrisponde a nulla, quindi il file non certifica. Se una configurazione cambia forma (`include` calcolato) la prova
  diventa rossa, non verde.
- Il controllo «una sola volta» vede solo i titoli che la lista bianca legge: un omonimo scritto in una forma non letta (`it.for`,
  tabella in una variabile) non si conta.
- La lista bianca dei titoli non riconosce `it.concurrent`, `it.for`, `it.each` con tabella in una variabile o con
  template-literal, `describe.each`, titoli calcolati, né `ctx.skip()` passato a una funzione: tutti vanno verso il rosso, e chi
  scrive la prova usa la forma semplice. Non si controlla che il file giri in una configurazione di vitest.
- I controlli sui dati Foundry sono in `atteso.schema.test.ts` e leggono `class-features`, `feats`, `spells`, `actions` per
  slug; una sottoclasse senza privilegio con quel nome nei dati viene saltata, non segnalata.
- `atteso.test.ts:365-372` (non è un file di questo lotto) perde il livello di due debilitazioni dello stesso talento: lo
  schema ora lo vede, ma quel test resta com'è finché un lotto che lo possiede non lo corregge.
- Il numero di scambi per livello (uno dal 2° in cui il repertorio cresce, nessuno altrove) è ricavato dalla tabella vera:
  se una regola prevedesse uno scambio anche al 20° (nessun nuovo incantesimo), la tabella e lo schema andrebbero cambiati insieme.
- Con un `subclassTag` che non finisce in `muse` o `racket` (una classe nuova) l'invariante «una scelta di sottoclasse al 1°»
  si spegne senza errore.
- Fino a L5 un'eccezione superata diventa rossa solo se qualcuno chiama `confrontaEccezioni` (B1).

## Candidato strumento

`eccezioni.test.ts` è un cricchetto ma non è in `scripts/test-guardie.mjs` (file della riga L5): aggiungerlo lì con il test
del piano.

## Decisioni

- **Punto 2 della riga L4** («contro i JSON delle classi»): il confronto del contenuto c'è già in `atteso.test.ts` (#792), non
  l'ho ripetuto.
- **Valori del pilota** (occulto, Carisma, −1 di Wellspring): controllati nel test contro il testo dei dati, non scritti nello
  schema.
- **Slug scritti nello schema:** `debilitating-strike` e `double-debilitation`, i privilegi che decidono quante debilitazioni
  si scelgono. Una classe senza di essi non ha la scelta.
- **Livello delle concessioni = livello della scelta della sottoclasse** (rilievo 14): invariante ricavata dalle due tabelle (le
  concessioni arrivano quando si sceglie la sottoclasse: racket o musa al 1°); una classe che concede qualcosa a un altro livello
  avrebbe bisogno di un campo in più o di cambiare questa regola.
- **Altri slug e vocabolari scritti nello schema (giro finale):** `sneak-attack` (l'Attacco Furtivo c'è in `state` se la classe
  prende il privilegio) e la tabella «scelta → fonte» (`FONTE_DELLA_SCELTA`, stesse stringhe di `DA_DOVE`, quindi già nel
  vocabolario di `atteso/`; nessun cambiamento di formato).
- **Lettura dei titoli a lista bianca** (rilievi 1-8): il principio della prova positiva non cambia (titolo letto dal sorgente e
  confrontato per intero); cambia che conta solo ciò che si riconosce. Proposta aperta per il coordinatore: se serve di più,
  eseguire vitest sul file della prova con il reporter JSON e cercare lì il titolo (più robusto, più lento, annidato).
- **Confronto delle eccezioni in `atteso.schema.ts`** (confermato dal coordinatore): la riga L4 non ha un `eccezioni.ts`.
- **Numero di voci uguale, non solo «non superiore»:** chi aggiunge o toglie una voce cambia il numero in `eccezioni.test.ts`.
  Regola del coordinatore: L5 e L9 possono alzarlo solo nella stessa modifica che aggiunge la voce, e ogni voce nuova ha il
  suo test positivo.
- **`controllo` è un elenco chiuso** (le parti del banco del §2.1).

## Advisor

Secondo giro di Codex (45 rilievi): **nessuna consultazione** (quota stretta, smistamento già deciso dal coordinatore).

Totale 6 consultazioni prima del secondo giro. Giro finale di Codex: **una sola, dopo il commit e prima della consegna; nessuna prima del codice** (il
correttivo N1 non ne ebbe). Ha trovato quattro forme che ancora contavano come prova (`return`/`throw`, alias e import, `.only`,
contesto con un altro nome), nomi uguali con documenti diversi nei controlli sui dati, il privilegio cercato solo per slug,
`$campo` non fedele a vitest, e che il rilievo 21 non era chiuso: tutto corretto o dichiarato qui sopra.

Prima: primo giro 2 consultazioni, correttivo 2. Prima del codice: un solo sorgente per tipo e controllo, vocabolari dai valori veri,
niente doppioni di `atteso.test.ts`. Prima della prima consegna: rilanciare i test dopo i casi aggiunti e dichiarare i mai
rossi. Prima del correttivo: casi rossi con le mutazioni del revisore, invarianti nello schema e valori dai testi nel test,
titoli dei test letti dal sorgente. Prima della consegna del correttivo: provare due aggiramenti della prova positiva (c'erano:
`%s` e il percorso con `.`) e le scelte tolte (non segnalate: ora obbligatorie), leggere la fonte di Double Debilitation,
dichiarare i limiti della prova e gli slug scritti nello schema.

## Quarto correttivo (Codex)

Base `b4d7c2089` su `claude/cert-l4`. La verifica elenca 8 rilievi aperti e 4 nuovi. Per le 14 righe del brief conto
separatamente i due campi del 7 e la regressione del 12 segnalata in N1.

### Test visti rossi prima del fix

Con le sole regressioni aggiunte, Vitest ha dato 22 rossi e 330 verdi nei due file. Dopo aver separato i conteggi e corretto il
26, ho visto «test assente» per 1, 2, 6, 7 (entrambi), 8, 12, D2 e N1. Il 16 e N4 passavano ancora come prove positive.
N2 dava ancora «ambiguo» e N3 «assente». La prova sul solo titolo scritto e i 201 test dello schema erano verdi.

| Rilievo | Esito | Prova |
|---|---|---|
| 1 | Rosso → verde | `if (!disponibile) return` prima della prova in un gruppo. Anche i titoli precedenti al ramo cadono. |
| 2 | Rosso → verde | `({'skip': salta}) => salta()` e destrutturazione di `expect` in un altro test. |
| 6 | Rosso → verde | `beforeEach as setup` con `setup(ctx => ctx.skip())`. Il gancio rinominato innocuo resta ammesso. |
| 7 retry | Rosso → verde | `retry: -1` nella prova e `retry: n` su un altro test. |
| 7 repeats | Rosso → verde | `repeats: -1` nella prova e `repeats: n` su un altro test. I letterali positivi restano ammessi. |
| 8 | Rosso → verde | Un altro test riceve `opts` con `only: true`. Le opzioni in variabile invalidano il file anche in coda e con `only: false`. |
| 12 | Rosso → verde | `throw` al livello del file dopo la prova. |
| 16 | Rosso → verde | `it.each(['positiva'])('prova %s', …)` e `it.concurrent('prova positiva', …)`. Il modificatore invalida il file. |
| 26 | Rosso → verde | `atteso.schema.test.ts`, «Critical Debilitation estesa al successo normale». Il confronto con `critical success on the Strike` respinge `critical success or success on the Strike`. |
| D2 | Rosso → verde | `test as spec` con `spec.only`. Il lettore rifiuta l'alias. |
| N1 | Rosso → verde | `it.skip`, `it.todo` e `describe.skip`, ciascuno in un file distinto. |
| N2 | Rosso → verde | `import * as v` con `v.expect('prova positiva')`. L'errore segnala l'import, prima risultavano due titoli. |
| N3 | Rosso → verde | Due `opts` in ambiti diversi e prova parametrizzata. L'errore segnala le opzioni, prima risultava soltanto «test assente». |
| N4 | Rosso → verde | Prova parametrizzata, `if (configOk) return` e poi `throw`. Anche il solo `throw` condizionale invalida il file. |

Player Core, p. 175 e `critical-debilitation.json` concordano. La descrizione dice «Whenever you critically succeed at an attack roll
against an enemy and use Debilitating Strike, add the following debilitation to the list you can choose from.» Un successo normale
non basta. Il valore esatto è quello di `atteso/rogue.json`. Il controllo appartiene a `controIDati`, lo schema generale resta invariato.

### Lettore e file reali

`leggiTest` raccoglie in un solo albero i titoli eseguibili e quelli scritti. Un costrutto di registrazione non supportato
azzera la raccolta con un motivo esplicito. `esitoDellaProva` richiede un titolo eseguibile unico e usa i titoli scritti
solo per respingere un omonimo. La prova «un titolo soltanto scritto non certifica la prova» era rossa sulla base.
I test sintetici usano il medesimo esito finale di `provaMancante`. Le verifiche di percorso e configurazione usano i file su disco.

Ho aggiornato le aspettative degli esempi in cui il brief esclude ora anche il resto del file (opzioni in variabile, funzione
nominata, contesto destrutturato, uscita condizionale e modificatori). Ho separato gli esempi validi da quelli da respingere.
I casi aggiuntivi su omonimi letterali e `skipIf` non sono stati visti rossi singolarmente sulla base. Per gli omonimi restano
controlli distinti su due test eseguibili, due righe uguali e una seconda dichiarazione dopo un `return`.

**File reali e prove positive.** Al primo giro integrato erano verdi 411/411, ma una tabella non leggibile poteva ancora
nascondere un omonimo. Ho visto rossi tre casi ulteriori (tabella in variabile, riga calcolata e formato `%o`) su quello stato
intermedio. Ora sono verdi. Il lettore rifiuta l'intero file anche in questi casi.

Un file di test che fa da prova positiva deve usare solo `it` e `describe` con titoli letterali; le tabelle `it.each` vanno in file che non fanno da prova.

Ho riportato la regola in [progetto-banco.md, §2.4](../certificazione/progetto-banco.md). Nel completamento del correttivo
ho riprodotto il rosso di «i file veri del banco si leggono per intero» e aggiornato le aspettative su indicazione del coordinatore.
Il lettore è rimasto invariato. I due nuovi casi di rifiuto verificano un comportamento già presente e sono nati verdi.

- Il test di lettura completa controlla una volta ogni file citato da `eccezioni.json` e sempre `talenti.test.ts`. Esige
  almeno un titolo e la corrispondenza tra titoli eseguibili e scritti. Oggi il registro è vuoto e `talenti.test.ts` passa
  anche attraverso `provaMancante` con «una voce, e una sola, per ogni talento nel perimetro».
- In `atteso.schema.test.ts` la prima tabella di `it.each` usa `as const` e le successive contengono funzioni. Il test esige
  il motivo «tabella non verificabile» con il titolo della prima tabella ed entrambi gli elenchi vuoti.
- Una voce di esempio cita «caricano senza errori e sono intere», dichiarato prima della tabella. `provaMancante` restituisce
  «file non verificabile» con percorso e motivo. I 201 test dello schema continuano a girare in Vitest.

Altri lettori controllati: `provaMancante`, `esitoDellaProva`, test dei titoli, `controIDati` e confronto delle debilitazioni
in `atteso.test.ts`. Nessun dato di gioco, scheda o percorso dell'app è cambiato.

### Verifiche del quarto correttivo

- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/atteso.schema.test.ts src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts --poolOptions.forks.maxForks=2` ha dato **416/416** in 18,40 s.
  Nell'ordine, 160/160, 201/201, 43/43 e 12/12.
- `npx tsc -b --noEmit`, `npx eslint src/certificazione/eccezioni.test.ts src/certificazione/atteso.schema.test.ts` e `git diff --check` verdi.
- `npm run check:delegato -- --base b4d7c2089 --allow "src/certificazione/eccezioni.test.ts,src/certificazione/atteso.schema.test.ts,docs/report/cert-l4.md,docs/certificazione/progetto-banco.md"` **verde**. Area e residui regolari, zero errori di tipo e di lint, fixture QA e test dei due file modificati verdi.
- `test:guardie` non eseguito. Il brief esclude gli audit e non prevede l'apertura di una PR. Nessuna suite completa, build, CI o prova nel browser.

### Checklist del quarto correttivo

1. Sì, regressioni dei 14 punti viste rosse sulla base, con le precisazioni sopra per i casi supplementari.
2. N.a., nessuna stringa dell'interfaccia.
3. N.a., nessuna etichetta visibile.
4. N.a., identificatori invariati.
5. N.a., nessuna soglia di livello.
6. N.a., nessuna modifica al pannello.
7. N.a., nessun dato salvato.
8. N.a., desktop e mobile invariati.
9. N.a., nessuna applicazione di effetti.
10. Sì, verificati nel diff e con Vitest la lettura delle prove positive e il rifiuto del file dello schema.
11. Sì, Player Core e descrizione di Critical Debilitation riportati sopra.
12. N.a., Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna estensione ad altri talenti.
14. Sì, eseguiti i quattro file del banco richiesti.
15. Sì, lettori elencati sopra.
16. Sì, provati omonimi scritti, eseguibili e parametrizzati.

## Quinto correttivo (Codex)

Corretti N5, N6 e N7 in `src/certificazione/eccezioni.test.ts` sul branch `claude/cert-l4`, base `0d6849cbe`.

### Test visti rossi prima del fix

| Rilievo | Esito | Prova |
|---|---|---|
| N5 | Rosso → verde | «N5 ammette le chiavi it e test e gli accessi alle proprietà». Prima la chiave `it: 'Ladro'` invalidava il file. Ora la prova che legge `nome.it` e `nome.test` passa. La forma abbreviata `{ it }` continua a usare la variabile. |
| N6 | Rosso → verde | «N6 ammette un namespace di Vitest importato solo per i tipi». Prima `import type * as V from 'vitest'` causava l'errore `import * da vitest`. Ora `ctx: V.TestContext` passa e il caso N2 continua a respingere l'import di valori. |
| N7 | Rosso → verde | «N7 it.each senza segnaposto invalida il file di prova» e «N7 test.each con un altro titolo invalida il file di prova». Prima entrambe le prove passavano. Ora il lettore scarta l'intero file e svuota entrambi gli elenchi. Il caso aggiuntivo con `describe.each` era già verde sulla base. |

Con il filtro `-t 'N5|N6|N7'` sulla base ho visto quattro fallimenti e un successo. Dopo il primo giro verde ho esplicitato l'import di `expect` nell'esempio con `it.each`.

Altri lettori controllati: `provaMancante` e la guardia «i file delle prove positive si leggono per intero» usano la modalità predefinita di `leggiTest`, che rifiuta le tabelle come previsto dal [§2.4](../certificazione/progetto-banco.md). Solo `titoliDiTest` e il test sugli omonimi richiedono l'elenco con i titoli espansi. Le nuove regressioni verificano l'esito finale tramite `esitoDellaProva`.

### Verifiche del quinto correttivo

- `npx vitest --run src/certificazione/eccezioni.test.ts src/certificazione/atteso.schema.test.ts src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts --poolOptions.forks.maxForks=2` ha dato **421/421** in 23,64 s. Nell'ordine, 165, 201, 43 e 12 test.
- `npx tsc -b --noEmit` e `npx eslint src/certificazione/eccezioni.test.ts` verdi.
- `npm run check:delegato -- --base 0d6849cbe --allow "src/certificazione/eccezioni.test.ts,docs/report/cert-l4.md"` **verde**. Due file nell'area consentita, zero errori di tipo e di lint, fixture QA e test del file modificato verdi. Anche `git diff --check` è pulito.
- `test:guardie` non eseguito per questo correttivo della PR già aperta. Nessuna suite completa, audit, build, CI o verifica nel browser.

### Checklist del quinto correttivo

1. Sì, ogni rilievo ha almeno un test visto rosso sulla base.
2. N.a., nessuna stringa dell'interfaccia.
3. N.a., nessuna etichetta visibile.
4. N.a., identificatori di gioco invariati.
5. N.a., nessuna soglia di livello.
6. N.a., pannello situazionale invariato.
7. N.a., nessun dato salvato.
8. N.a., schede desktop e mobile invariate.
9. N.a., nessun effetto di gioco.
10. Sì, esiti confrontati con Vitest e modifiche controllate nel diff.
11. N.a., nessuna regola di gioco.
12. N.a., Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna estensione a talenti o oggetti.
14. Sì, eseguiti i quattro file del banco richiesti.
15. Sì, controllati entrambi i percorsi delle prove positive.
16. Sì, verificate le collisioni fra nomi di proprietà e funzioni di Vitest, oltre ai titoli duplicati.
