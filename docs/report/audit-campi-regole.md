# Audit «campi delle regole che nessuno legge» (P1 dell'inventario di copertura)

Branch `claude/audit-campi-regole`, base `lavoro/migliorie-6`. Il codice dell'app non cambia: sotto `src/` cambia solo `src/audit/`.

## Che cosa fa

K16 (`ruleCoverage`) guarda il **tipo** di una regola Foundry. Un tipo «gestito» può però avere un campo che nessun lettore guarda: così sono passati B739 (la Velocità `force` di una forma del Mutaforma trattata come «la più alta»: lo squalo in forma animale teneva la Velocità di terra) e B740 (le due sedie: il `force` nei dati e la spunta `value: true` non accesa di partenza). L'audit nuovo ha due livelli, sulle regole come le vede l'app (errata e regole aggiunte comprese, stessa raccolta di K16).

1. **Tipo × campo.** Per ogni coppia cerca il campo nei lettori del tipo: i file di `types[tipo].where` di `ruleCoverage.json`, obbligatorio per i tipi `handled` e `partial` (senza `where`, cosa che ormai capita solo fuori dal cricchetto, sono lettori i file che scrivono il nome del tipo); `errataSystem.ts` escluso, perché nomina i campi per correggerli. I sorgenti si leggono con l'albero sintattico di TypeScript:
   - la lettura deve partire da un oggetto che è una regola (`rule.force`, `ar.rule.force`, `(rule as X).force`, `'force' in rule`, destrutturazione); `foo(bar).force` non conta;
   - un nome di tipo conta solo se è **confrontato con una `key`**: `x.key === 'T'`, `case 'T'` di uno switch su `.key`, `['T', …].includes(x.key)` o `.has(…)`, `getActiveRules(c, ['T'])`, `getAppliedClassFeatureRules`, `getClassFeatureRules`, `activeItemRules`, anche con l'elenco in una costante usata così **dentro la funzione** (vedi i Limiti) o con una variabile presa da `.key`. `name: 'Strike'`, `kind === 'Note'` o `{ key: 'T' }` di una regola costruita dall'app non decidono niente;
   - vale per i soli tipi del **contesto più vicino** che ne nomina uno. Il ramo di un `if` vale con la sua condizione, un `case` con la sua etichetta; nell'`else` e nel `default` i tipi degli altri rami sono esclusi, e così un tipo uscito prima con `if (rule.key === 'X') continue`;
   - se quel contesto è una **funzione intera che nomina più tipi**, la lettura è ambigua e non prova niente. Un aiutante senza nomi prende i contesti dei punti dello stesso file che lo chiamano;
   - le letture vere che il testo non lega al tipo stanno in `READ_PROOFS`: file, **riga di codice** e perché, lette a mano. La prova vale finché la riga sta nel file (se sparisce: rosso), e va tolta quando non serve più;
   - una lettura che copre **un uso solo** non rende letta la coppia: sta in `PARTIAL_READERS` (il suo file non vale come prova) e la coppia resta in `UNREAD_FIELDS` col lettore parziale nel motivo e il numero di casi, così un caso nuovo è rosso. Se un altro file arriva a leggere il campo, la riga diventa vecchia: rosso;
   - i nomi comuni (`value`, `label`, `slug`, `selector`) non sono mai «letto»: al massimo «non dimostrabile». Per `type` vale la forma stretta.

   Le coppie «non dimostrabile» sono a cricchetto come elenco (`UNPROVABLE_FIELDS`, nei due versi). Non hanno `KNOWN_CASES`: non sono difetti noti, e il numero cambierebbe a ogni regola aggiunta.
2. **Campi che cambiano il significato.** Le Velocità `force` (sostituiscono quella del personaggio) sono ammesse solo dalle fonti dichiarate, dopo aver letto la description. Ogni spunta `value: true` deve risultare accesa di partenza (provata con una scheda che porta l'oggetto) oppure stare nell'elenco col motivo.

Cricchetto: una riga nuova è rossa, una riga che non serve più è rossa, ogni motivo è «eccezione: …» oppure «da verificare (alta|media|bassa): …».

**Conteggio dei casi (requisito per tutti gli audit):** ogni riga dei quattro elenchi ha il suo numero in `KNOWN_CASES`, confrontato con `!==`. L'audit non lo faceva nella prima stesura: aggiunto, con quattro prove «una regola in più sotto una riga nota → rosso», una per elenco. Per i campi di sola presentazione il numero è per nome di campo, sommato su tutti i tipi.

**Dove gira:** solo in `audit:effects`, **non in `test:guardie`** (decisione del coordinatore). La corsa del solo `ruleFields.audit.test.ts` ha dato **22,2 s e 30,7 s** in due corse su questo PC con `maxForks=2` (avvio e caricamento dei dati compresi; i test da soli 6-7 s; sul PC girano anche altre sessioni), troppo per guardie di circa 2 minuti. Il test della libreria da solo dura 14,5 s (quasi tutto avvio, i test 33 ms): in guardie non c'è mai stato e non l'ho aggiunto, perché prova lo scanner su sorgenti finti e non scandisce la base di codice. Non serve `AUDIT_FULL=1`.

**Stato che cambia da solo (`dateAdded` del libro degli incantesimi):** non riguarda questo audit, che non confronta due schede ricalcolate. Legge il testo dei sorgenti e, per le spunte degli oggetti, chiama `getItemDefaultOnToggles` su una scheda costruita apposta.

## Numeri

| Voce | Quante |
|---|---|
| Coppie tipo × campo | 292 |
| nel cricchetto («letta») | 249: letto 115, non dimostrabile 47, non letto 87 |
| i 115 letti | 98 dimostrati dal testo + 17 da una prova dichiarata (`READ_PROOFS`) |
| gli 87 non letti | 74 righe di `UNREAD_FIELDS` (3 con un lettore parziale) + 13 coppie tipo × campo con uno dei 10 nomi di sola presentazione |
| solo lettore dedicato / tipo non gestito / categoria non letta | 16 / 24 / 3 (contate, non nel cricchetto) |
| Campi non letti registrati (`UNREAD_FIELDS`) | 74 |
| Coppie «non dimostrabile» elencate (`UNPROVABLE_FIELDS`) | 47 |
| Campi di sola presentazione (`PRESENTATION_FIELDS`) | 10 |
| Spunte `value: true` spente (`DEFAULT_ON_KNOWN`) | 35: 13 oggetti in attesa del lotto H2, 6 stati con comandi propri, 3 spellshape, 13 senza «acceso di partenza» |
| Fonti con Velocità forzata | 2 (Werecreature Dedication 5 regole, Animal Fleetness 3) |
| Righe con numero di casi (`KNOWN_CASES`) | 121 |
| Motivi di `UNREAD_FIELDS` + `DEFAULT_ON_KNOWN` | 69 bassa, 39 media, 1 eccezione, 0 alta |

Le gravità sono una **stima sul campo**, non un controllo caso per caso: «da verificare» non vuol dire difetto provato.

## Rilievi (da controllare, nessuno corretto qui)

- **Refuso dei dati, provato con un test di prova fuori dal repo** (`parseGrantedItems` + `applyGrantedFeats`): in Elemental Existence il campo è `preselectCoices` invece di `preselectChoices`. Col dato di oggi la voce concessa di Adopted Ancestry non ha scelte; con il campo corretto ha `choices: ["oread"]` e `choiceMap: { ancestry: "oread" }`. Non provato nel browser. Rimedio tipico: errata nel loader.
- `requiresEquipped: false` (7 tipi di regola, sempre `false`): la regola vale anche con l'oggetto non in uso.
- `GrantItem.allowDuplicate: false` (201 regole): nessun lettore del tipo guarda il campo.
- `Resistance.doubleVs` (Ghostly Resistance, Spell Effect: Ancestral Form).
- `RollOption.alwaysActive` / `disabledValue` / `selection` (selection: Rowan Rifle, The Brass Dwarf, Cry Havoc!).
- `FlatModifier.ability` (7 regole, tra cui Devise a Stratagem; fra le fonti c'è anche Thief, che l'app può gestire con codice scritto a mano: da controllare fonte per fonte).
- `MartialProficiency.kind: defense`, `SubstituteRoll.required` e `selectors`, `CraftingAbility.predicate`, `Strike.otherTags` (Torch).
- `EphemeralEffect` non ha un lettore generico.
- Emersi con l'attribuzione stretta (prima risultavano letti perché un file li leggeva per un altro tipo): `FlatModifier.removeAfterRoll` (14 regole: Aid, Tempt Fate, Treat Poison; letto solo per RollTwice), `AdjustModifier.damageType` (7), `DamageDice.toggleable` (3: Clobber, Demolish Defenses), `Resistance.override` (The Devil Inside), `Resistance.priority`, `AdjustDegreeOfSuccess.type` (73), `Immunity.definition` (Angelic Opera Cloak), `AdjustStrike.itemType`, `Aura.traits`, `ItemAlteration.definition` / `label` / `selector`.

## Dopo la revisione (1 media, 3 basse)

**Media: «letto» attribuito troppo largo.** Prima: bastava che un file nominasse il tipo e leggesse il campo ovunque, anche per un altro tipo (B739). Ora vale il disegno descritto sopra.

- «Stessa funzione» da sola non bastava: in `recalcMovementSenses.ts` la funzione che legge `ar.rule.force` per `BaseSpeed` nomina anche `FlatModifier` e `AdjustModifier`, il filtro sta 54 righe sopra e il nome più vicino sopra la lettura è quello sbagliato. Per questo la funzione con più tipi è ambigua, e `BaseSpeed.force` poggia su una prova dichiarata (la riga di B739).
- La stretta ha portato 31 coppie a «non letto», rilette una per una: **21 letture vere → prove dichiarate**, **10 non lette → righe nuove**, con un motivo scritto per ciascuna. Altre due prove vengono da righe che avevo registrato fra i non letti: `Aura.level` (un mio sbaglio: `auraSelfEffects` chiama la regola `aura`) e `AdjustModifier.sheetCarry` (prima «eccezione»). La rilettura qui sotto ha aggiunto altre 2 righe. In tutto: 23 prove e `UNREAD_FIELDS` da 61 a 71.
- Nel grezzo (`rule-fields.json`, `read`) ogni coppia «letto» ha il numero di file che la provano, i lettori del tipo, la riga di ciascun file e fra quanti tipi è condiviso il contesto.

**Rilettura a mano** (dalle righe del grezzo):

| Insieme | Coppie lette | Esito |
|---|---|---|
| provate da un solo file, con 3 o più lettori | 28 | 27 vere; **1 falsa**: `AdjustDegreeOfSuccess.type` (riga in un `default`, che attribuiva i tipi dei `case`) |
| provate solo da contesti condivisi da 3 o più tipi | 8 | 7 vere; **1 falsa**: `Immunity.definition` (il ramo delle immunità esce con `continue` prima della lettura) |

Per ogni coppia ho guardato la riga e, dove la riga da sola non diceva il tipo, il codice intorno (filtro del ciclo, condizione, funzione che chiama). Un test chiede anche che ogni riga di prova compaia una volta sola nel suo file.

I due falsi erano errori dello scanner (`default`/`else`, uscita con `continue`), corretti con un caso nel test della libreria. Corretti anche, trovati per strada, il ramo `then` che perdeva la sua condizione e il `case` vuoto che cade nel successivo.

**Basse.** «Non dimostrabile» a cricchetto, `type` fuori dai nomi comuni. `other-tags` conta letta solo se la stessa voce ha una `Strike`, con la nota che le `Strike` contano lette solo per i privilegi concessi (la concessione K16 non la controlla); le righe non lette dei privilegi di stirpe sono le stesse di prima (ogni `other-tags` stava già in una voce con una Strike).

## `ruleCoverage` (voce `ancestryfeatures`, punto P2 dell'inventario)

La voce era sbagliata come diceva P2: dei privilegi di stirpe K16 contava lette solo Resistance, Weakness, Immunity e FastHealing, mentre l'app legge anche le loro `Strike` e le `ItemAlteration` con `property: other-tags` (`ancestryStrikeFeaturesOf`). Ora la regola è la funzione esportata `isPartiallyReadRule`, usata da K16 e da questo audit, e il `_doc` di `ruleCoverage.json` la descrive (prima `partial-defensive` non era descritto). K16 dopo la modifica: 22 test verdi; fra le non lette restano una sola `ItemAlteration` (di altro genere) e gli altri tipi. La correzione vale **per tipo, non per forma**: le `Strike` dei privilegi di stirpe passano ora dal rilevatore delle Strike di K16, scritto per il lettore generico e non per `ancestryStrikeFeaturesOf`. Che il rilevatore non segni righe scoperte non prova che quel lettore ne applichi ogni forma.

### Decisioni del coordinatore dopo la revisione

I numeri della sezione qui sopra sono quelli di prima di queste decisioni; quelli aggiornati sono nella tabella «Numeri».

1. **Coppie lette per un uso solo** (`RollOption.domain` 194 regole, `ItemAlteration.priority` 155, `GrantItem.onDeleteActions` 15): ora in `UNREAD_FIELDS` col lettore parziale nel motivo (`PARTIAL_READERS`), con tre prove «una regola in più → rosso». Le prime due servivano anche per la decisione 2: aggiunto il file a `where`, il testo da solo le avrebbe date di nuovo per lette.
2. **`where` completato** in `ruleCoverage.json` per CreatureSize, GrantItem, ItemAlteration, RollOption e MultipleAttackPenalty. Tre prove sono diventate superflue (il test «serve ancora» è diventato rosso e le ha nominate: `CreatureSize.reach`, `GrantItem.alterations`, `MultipleAttackPenalty.predicate`) e il testo le dimostra sulle stesse righe. Nessun altro campo è cambiato di stato. K16 resta verde.
3. **`ruleFields` esce da `test:guardie`** e resta in `audit:effects`.

### Secondo ricontrollo (2 basse)

1. **Quali stringhe sono un tipo.** Prima bastava qualunque stringa uguale a un nome di tipo (`name: 'Strike'` nello stesso blocco di `rule.priority` rendeva la lettura «delle Strike»). Ora conta solo il confronto con una `key` (elenco sopra). Le forme sono state censite sui sorgenti prima di scegliere: oggi in maggioranza uguaglianze con `.key`, `case` e liste passate ai filtri; fuori restano soprattutto gli oggetti `{ key: 'T' }`. **Sui dati veri non cambia niente:** stesse coppie letto / non dimostrabile / non letto (115 / 47 / 87) e stesse righe di prova prima e dopo (grezzi confrontati). La correzione chiude un varco, non un falso «letto» presente oggi.
2. **`where` obbligatorio.** Fra i tipi `handled` o `partial` presenti in una categoria letta, senza `where` ce n'era **uno solo**: `EphemeralEffect`. Completato con `strikeActionTicks.ts`, che gestisce il fuori guardia riconoscendo il talento (i campi della regola non li legge: restano in `UNREAD_FIELDS`). Un test ora chiede `where` a ogni tipo di quel genere; non è servito il ripiego «non dimostrabile». `where` qui segue il significato di K16, «dove il tipo è gestito».

Insieme: anche le uscite con `continue` o `return` riconoscono la `key` dentro `String(…)` o in una variabile presa da `.key` (prima solo `x.key === 'T'`). Sui dati veri non cambia niente.

## Test visti rossi prima del fix

Non c'è una correzione dell'app. Le prove sono sull'audit:

- Prima corsa con gli elenchi vuoti: 10 rossi e 4 verdi (le righe vere erano tutte non registrate).
- **B739** reintrodotto: al lettore vero (`recalcMovementSenses.ts`) si toglie `.force` dal testo passato allo scanner → la prova dichiarata non regge più e `BaseSpeed.force` risulta non registrato (coi sorgenti veri è «letto»).
- **B739 su un altro tipo** (revisione): una `FlatModifier` con `force`, campo che quel file legge solo per `BaseSpeed`. **Vista rossa sullo scanner di prima** (`FlatModifier.force` non compariva fra i non letti), verde con quello nuovo.
- **B740** reintrodotto in due parti: le regole grezze delle due sedie (senza errata) → compaiono due fonti con Velocità forzata non dichiarate; la funzione delle spunte accese senza `in-the-chair` → le due spunte risultano non registrate.
- Quattro prove «un caso in più → rosso».
- Secondo ricontrollo, **visti rossi sullo scanner di prima**: «`name: 'Strike'` non decide il contesto» (la prova chiesta), «un elenco di nomi non usato sul `.key` non decide» e «ogni tipo gestito o parziale ha `where`» (nominava `EphemeralEffect`). Del primo è stata vista rossa solo la prima asserzione (il test si ferma lì): quelle su `kind === 'Note'` e sulla regola costruita dall'app no. I casi che elencano le forme ammesse erano già verdi, e così quello sulla costante di modulo. Vista rossa anche l'uscita scritta con `String(rule.key)`; quella con la variabile presa da `.key` sta nello stesso test, dopo, e non è stata vista rossa.

Limite delle prove: non ho rimesso indietro il codice dell'app. Le prove passano allo scanner il testo, le regole o la funzione com'erano prima (stessi punti di ingresso del controllo vero).

## Limiti

- La lettura è dimostrata sul **testo**: «letto» vuol dire che un lettore del tipo nomina il campo su un oggetto che sembra una regola, non che lo applichi bene o per tutte le fonti. Un lettore che chiama la variabile in un altro modo (`aura`, `alt`) risulta «non letto» (un rosso in più, da risolvere con una prova).
- **Falsi verdi ancora possibili.** L'attribuzione non segue il flusso: dentro un blocco che nomina più tipi la lettura vale per tutti, salvo `else`, `default` e le uscite con una condizione che è il solo nome del tipo (un'uscita con condizione composta o tramite una funzione non esclude). I ricevitori `r`, `el`, `raw` contano anche su oggetti che non sono regole. Delle 115 coppie «letto» ho riletto a mano le 17 con prova e 37 di quelle dimostrate dal testo (le 34 della tabella sopra, tolte le due false, e le 3 passate da prova a testo); le altre 61, provate da più file oppure da un tipo con meno di 3 lettori, no.
- Una **prova dichiarata** dice che quella riga esiste, non che la legga ancora per quel tipo se cambia il codice attorno.
- **Altre letture parziali possono esserci fra i «letto»:** `PARTIAL_READERS` contiene le tre che ho riconosciuto fra le prove, non è un controllo su tutte le coppie.
- Un confronto con una `key` che non è quella di una regola (`voce.key === 'Strike'` su un elenco dell'interfaccia) conta lo stesso. Un filtro per tipo con un nome di funzione nuovo non è riconosciuto: le letture risultano «non letto» (un rosso in più), e il nome va aggiunto a `KEY_FILTERS`.
- Un tipo con `where` ha **solo** quei lettori: se `where` è incompleto il campo risulta «non letto». Un test controlla che ogni file scritto in `where` esista.
- Fra le 61 righe della prima stesura ho cercato letture dello stesso nome con altre variabili nei soli lettori del tipo: l'unica vera era `Aura.level`. Gli accessi a `when.outcome` nascono dal predicato (`d20WhenOf`), non da `AdjustDegreeOfSuccess.outcome` (che sulla sua unica fonte, Discarded Fleshwarp, ripete `adjustment`: eccezione), e `tags` è quello dell'arma. Per le 12 righe aggiunte dopo la stretta ho controllato le letture su regole in tutto `src` (`candidates` del grezzo): nessuna è attribuita al tipo della riga. Fuori da queste due ricerche non ho cercato.
- «Non letto» riguarda i lettori **generici** del tipo: un modulo scritto a mano può produrre lo stesso effetto senza guardare il campo.
- I 47 «non dimostrabile» e le coppie fuori dal cricchetto non sono controllati: se il lettore smette di leggere uno di quei campi comuni, l'audit se ne accorge solo se il nome sparisce da tutti i lettori del tipo.
- `pf2e-loader.ts` conta come lettore dove è fra i lettori del tipo; oggi nessuna coppia «letto» dipende da lui.
- Per i tipi senza `where` (oggi solo fuori dal cricchetto), un file è lettore solo se scrive il nome del tipo fra virgolette.
- **Costanti di modulo:** i nomi di un elenco dichiarato fuori dalla funzione (`EFFECT_KEYS`, `APPLIED_KEYS`, `EFFECT_RULE_KEYS`…) non arrivano al punto in cui lo si usa, perché la risalita del contesto si ferma sotto il file. È un rosso in più, non un falso verde: la lettura vera va in `READ_PROOFS` (per questo `RollTwice.predicate` ha una prova). Fissato da un caso del test della libreria.

## Checklist

1. Test rosso prima del fix: sì per l'audit (vedi sopra) e per la correzione della media (prova su `FlatModifier` vista rossa sullo scanner di prima). Nel test della libreria la prima stesura è nata verde; dei casi nuovi ho visto rosso quello del `case` vuoto, gli altri no. Non visti rossi neppure il caso del lettore parziale e le tre prove «una regola in più» sulle coppie parziali.
2. Stringhe in entrambe le lingue: non applicabile, nessun testo dell'interfaccia.
3. Nomi inglesi nell'interfaccia italiana: non applicabile.
4. Slug e `_id`: non applicabile (le fonti sono `categoria/nome`).
5. Livello: non applicabile (le schede delle spunte sono al livello 20 per non nascondere regole con soglia).
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati: non applicabile.
8. Desktop e mobile: non applicabile.
9. Doppia applicazione: non applicabile.
10. Il report dice quello che fa il codice: sì, i numeri vengono dalla corsa dell'audit e dal file degli elenchi.
11. Regola dal manuale: non applicabile, nessuna regola di gioco cambiata. Le due Velocità forzate dichiarate riportano nel motivo la frase o la tabella che le giustifica.
12. Advisor: consultato prima di cominciare (due livelli, ricevitore della lettura, nomi comuni, esclusione di `errataSystem`), a lavoro committato, prima della correzione della media e dopo, sulle decisioni del coordinatore e sul secondo ricontrollo.
13. Estensione ad altri oggetti: non applicabile.
14. Test di tutta l'area: lanciati solo i file dell'audit toccati, come chiede il brief.
15. Tutte le strade dello stesso dato: non applicabile.
16. Collisioni e doppioni: le spunte sono deduplicate per fonte e opzione; i casi contano le regole.

## Verifiche

- `ruleFields.audit.test.ts` (23) + `ruleFieldsLib.audit.test.ts` (55) + `ruleCoverage.audit.test.ts` (22): 100 test verdi, circa 22 s i tre file insieme.
- `ruleCoverage.audit.test.ts`: 22 test verdi.
- `tsc -b` ed eslint sui file toccati: puliti.
- `check:delegato` senza `--audit`, ultima corsa contro `777daf571` (il punto di partenza del branch: la base è andata avanti di un commit di soli documenti): VERDE (i file in `src/audit` non hanno «test vicini» per lo script: sono quelli lanciati sopra).
- test:guardie: **non lanciato** (il brief chiede di lanciare solo i propri file). `scripts/test-guardie.mjs` non cambia rispetto alla base: l'audit non è nelle guardie.
- Suite completa, `test:isolated`, build: non lanciati.

## Lezione

Lezione nuova: `docs/lezioni/sessioni-messaggi.md` — cartella del proprio worktree vuota e senza `.git`: i comandi git agiscono sul repo principale; controllare `git rev-parse --show-toplevel` prima del primo comando git del turno.

## Da ricontrollare nel browser

Niente: l'app non cambia. Se si apre il rilievo di Elemental Existence: prendere il talento e vedere se Adopted Ancestry arriva già con la stirpe oread.
