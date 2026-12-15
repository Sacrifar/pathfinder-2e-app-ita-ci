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
- Cambiato un caso esistente: la «statistica inventata» era `ac`, che nel vocabolario unico è valida; ora è `fortuna`; il caso
  «talento preso sotto il suo livello» ora si chiama «… a un livello che la forma non ammette» (rilievo 25); la lettura dei
  titoli prima era `titoliDiTest(sorgente)`, ora `titoliDiTest(sorgente, nomeFile)` con la lista bianca.

## Comandi eseguiti

- `npx vitest run` su `atteso.schema.test.ts` (160), `eccezioni.test.ts` (80), `talenti.test.ts` (12), `atteso.test.ts` (43),
  forks 1-2: 295/295.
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
- **Rilievo 21 non chiuso del tutto:** `delta.value` è controllato come intervallo, non contro il testo del talento.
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

Totale 6 consultazioni. Giro finale di Codex: **una sola, dopo il commit e prima della consegna; nessuna prima del codice** (il
correttivo N1 non ne ebbe). Ha trovato quattro forme che ancora contavano come prova (`return`/`throw`, alias e import, `.only`,
contesto con un altro nome), nomi uguali con documenti diversi nei controlli sui dati, il privilegio cercato solo per slug,
`$campo` non fedele a vitest, e che il rilievo 21 non era chiuso: tutto corretto o dichiarato qui sopra.

Prima: primo giro 2 consultazioni, correttivo 2. Prima del codice: un solo sorgente per tipo e controllo, vocabolari dai valori veri,
niente doppioni di `atteso.test.ts`. Prima della prima consegna: rilanciare i test dopo i casi aggiunti e dichiarare i mai
rossi. Prima del correttivo: casi rossi con le mutazioni del revisore, invarianti nello schema e valori dai testi nel test,
titoli dei test letti dal sorgente. Prima della consegna del correttivo: provare due aggiramenti della prova positiva (c'erano:
`%s` e il percorso con `.`) e le scelte tolte (non segnalate: ora obbligatorie), leggere la fonte di Double Debilitation,
dichiarare i limiti della prova e gli slug scritti nello schema.
