# Fix dei rilievi del QA E1-2

Branch `claude/fix-qa-e1-2` (da `lavoro/migliorie-6`). Rilievi di partenza: D e F di `docs/report/qa-e1-2.md`. Il rilievo E (talento concesso da un talento non più valido) è fuori ambito.

## D. Season of Ghosts: le tre scelte

**Regola** (dalla description dei JSON; la guida dell'avventura non è tra i manuali in .txt). La modifica è facoltativa. **Famiglia**: si sceglie Litigiosa, Molto unita o Nella norma al posto del talento di abilità; «Nella norma» lo conserva. **Trovatello**: al posto del talento si sceglie Rancoroso (Sguardo Intimidatorio), Misterioso (Scaltro di Strada) o Estroverso (un beneficio settimanale, nessun talento).

**Cosa è cambiato**
- `errataSystem.ts` → `fixKnownBackgroundRules`: la seconda scelta ha il flag `variantFamily`, la terza `variantFoundling`. La prima resta `variant`. Il JSON non è toccato. Ho preferito flag distinti a «flag + indice»: tutti i lettori continuano a usare la mappa flag → valore.
- La scelta del ramo lasciato (Famiglia → Trovatello) resta salvata ma non conta. Il filtro vale anche per le eredità, ma una scansione di retaggi e background trova scelte condizionate da un'altra scelta solo in 15 casi, tutti nei 7 background; in ognuno la scelta che condiziona viene prima, ha un elenco di opzioni e offre il valore richiesto. Senza questo filtro un «Nella norma» rimasto darebbe due talenti. Motore e finestre usano la stessa funzione (`activeChoiceSets.ts`). La finestra «Scelte del background» alla conferma scarta le scelte nascoste (come prima); il piano livelli le conserva, e tornando al ramo di prima il valore vale di nuovo.
- Schede salvate (`backgroundChoiceMigration.ts`, da `migrateCharacter`): un valore salvato in `variant` che la prima scelta non offre passa al suo flag, e `variant` prende il ramo giusto (`bitter` → `variant: foundling`, `variantFoundling: bitter`; `typical` → `family` + `typical`). I talenti già concessi restano le stesse voci.
- Piano livelli: con due caselle, ognuna mostra la sua domanda («Origine», «La tua famiglia», «Da trovatello») invece di «Scelta». In inglese «Close-Knit», come nel testo.
- Le sei descrizioni italiane usano i nomi dei pulsanti (Litigiosa, Molto unita, Nella norma, Rancoroso, Misterioso, Estroverso). Il titolo «Seasonal Boon (…)» è diventato «Dono Stagionale (nome italiano del background)»; il rimando all'effetto mostra «Effetto: Famiglia Litigiosa», letto dalla mappa dei nomi (`effectNamesIt.ts`). In Abitante della Periferia, «Competenza nel Terreno» è diventato il nome del talento, «Esperienza del Terreno».

### Dalla revisione di #319

- **Talento del background (B3).** Senza nessuna scelta, o con la sola «Famiglia», il talento non veniva dato. In errata il predicato del talento di base nei 6 background passa da «Nessuna modifica oppure Nella norma» a «nessuna scelta che lo sostituisce»: `nor` di Trovatello, Litigiosa, Molto unita. Il motore gestiva già `not` e `nor`, ma un'opzione di background non scelta restava «incerta», e anche la sua negazione. Ora le scelte non fatte dei background valgono «non scelte», come già quelle dei retaggi (`originChoiceRollOptions`; restano fuori le scelte di abilità, che hanno un lettore a parte). Le schede salvate senza scelta, o con la sola «Famiglia», ricevono il talento all'apertura.
  - La stessa preparazione tocca Brevic Noble e Magical Experiment. Ho confrontato le righe del pannello con e senza, in tutte le 727 combinazioni di scelte. Brevic Noble non aveva righe né prima né dopo. Magical Experiment senza scelta ne aveva di «da confermare a mano» (resistenza e sensi), che ora non ci sono più: in 576 combinazioni prima c'erano, dopo nessuna. Una spunta salvata smetterebbe di valere, quindi all'apertura **la riga spuntata diventa la scelta** (`migrateConfirmedBackgroundRows`, come il B1 di #317): un senso → «Sensi Potenziati» con quel senso; la sola visione in penombra o al buio → «Sensi Potenziati»; una resistenza → «Pelle Resistente». Una scelta già fatta non cambia.
- **Famiglia Litigiosa (M1).** Interruttore «Famiglia Litigiosa: +1 di stato ai TS» nel pannello situazionale (inglese «Bickering Family: +1 status to saves»), solo con la scelta Litigiosa attiva. In errata ognuno dei 6 background riceve il FlatModifier dell'effetto Foundry `effect-bickering-family` (`saving-throw`, di stato, +1), con le condizioni «scelta Litigiosa» e `self:effect:bickering-family`. La libreria Effetti non porta il pacchetto `campaign-effects`: non c'è un secondo posto dove accenderlo.
  - `processFeatFlatModifiers` leggeva i FlatModifier del background solo se venivano da un'aura. Ora legge anche quelli la cui condizione è vera. Ho ricalcolato i 31 background con un FlatModifier, con ogni combinazione di scelte, senza spunte e con tutte (848 schede). Oltre ai 6 di Season of Ghosts il lettore ne tocca 3, elencati sotto; gli altri dipendono da bersaglio o tiro e restano tiri facoltativi.
  - **Tre background che avevano interruttori inerti.** Le righe erano già nel pannello e, accese, non spostavano nessun numero: né bonus, né tiro facoltativo (verificato spegnendo il lettore nuovo). Ora funzionano, senza raddoppi.

    | Background | Interruttori | Description | Effetto ora |
    |---|---|---|---|
    | Sun Dancer | `fascinate-outdoors-in-bright-sun` | «outdoors in direct sunlight, you gain a +1 circumstance bonus to the skill check» (Fascinating Performance) | +1 di circostanza a Intrattenere finché è acceso |
    | Tide Watcher | `discern-weather`, `nighttime-with-visible-moon`, `near-the-ocean` | «during the night when you can see the moon… +1… +2 if you're in the vicinity of the ocean» | Sopravvivenza +1; con l'oceano +2 (non si sommano) |
    | Wished Alive | `make-a-wish` | «+2 circumstance bonus on the first skill check you attempt before the end of your turn» | +2 di circostanza alle abilità: si spegne a mano dopo il tiro |

    Una spunta già salvata su una di queste righe ora vale. Per Tide Watcher il lettore crea un bonus per regola: con una sola chiave per abilità il +2 andava perso.
  - La regola dice «fino alla fine del tuo turno successivo»: l'interruttore si spegne a mano.
  - Se si cambia scelta, la spunta resta salvata ma non dà nulla; tornando a Litigiosa vale di nuovo.
- **Nome dell'effetto (B1).** Tolte le 6 etichette scritte a mano: il nome è quello già approvato, «Famiglia Litigiosa».
- **Legame Stretto (B2).** «Reenactment Festival» → «Festival della Rievocazione», due volte.
- **Glossario.** Segnato «Dono Stagionale (nome del background)», approvato dall'utente il 2026-11-26.

### Stesso difetto in Magical Experiment (settimo background)

La terza scelta (il senso) non ha flag: prendeva quello di partenza, `magicalExperiment`, uguale alla prima. Scegliere il senso cancellava «Sensi Potenziati» e la visione in penombra. L'ho corretto con la stessa tabella (`magicalExperimentSense`) e la stessa conversione delle schede. Il nuovo test «nessun retaggio o background ha due scelte sullo stesso flag» trovava solo questi 7.

Nella stessa finestra:
- il valore `thoughtsense` veniva scambiato per il talento omonimo (pulsante e descrizione presi dal talento). Ora è un talento solo il riferimento `Compendium.…`; tra le opzioni di retaggi e background dei dati era l'unico caso senza quel prefisso (retaggi e background personalizzati non hanno regole);
- il testo italiano chiama i sensi come i pulsanti (Fiuto, Percezione dei Pensieri, Percezione Tellurica, Percezione delle Onde). Sono nomi già usati dall'app.

### Dal ricontrollo di #319

- **Simbionte Meccanico (B1).** La riga compariva nel pannello, anche senza la scelta, come «Entity Is Aiding» e con l'abilità mancante («+1 Circostanza – (Simbionte Meccanico)»). Accesa non dava nulla. Il selettore del FlatModifier richiama la scelta del background (`{item|…entitySkill}`) e non veniva risolto né nel ricalcolo né nel pannello. Ora:
  - con la scelta, la riga nomina l'abilità («+1 Circostanza – Diplomazia») e accesa dà +1 di circostanza solo a quella; cambiando scelta il bonus si sposta;
  - senza la scelta la riga non c'è (sarebbe inerte) e una spunta salvata non dà nulla. La spunta `entity-is-aiding` resta nella scheda: appena si sceglie l'abilità vale di nuovo, anche se era stata messa quando la riga non faceva nulla.
  - È l'unico background dei dati con un selettore che richiama una scelta. Description: «Any time you attempt a skill check for the entity's skill, the GM can offer you a +1 circumstance bonus to the check, as though the entity were Aiding you». L'interruttore resta acceso finché non si spegne; il «Stunned» sul fallimento resta nel testo.
- **Nomi degli interruttori (B2).** I cinque approvati sono in `it.ts` ed `en.ts` e nel glossario.
- **Guardia** `backgroundToggleNames.test.tsx` (in `test:guardie`): per ogni background e combinazione di scelte, ogni riga del pannello deve avere un titolo italiano diverso da quello inglese (circa 4 s). Prima del fix elencava 8 interruttori: i 5 approvati, quello di Simbionte Meccanico e due non segnalati prima, di Fleshwarp Researcher e Navigatore Notturno. Ai tre senza nome ho dato un nome, poi approvato, senza toccarne le meccaniche.

Nel browser, a 375 e 1440, **prima** della correzione delle abilità qui sotto: Simbionte Meccanico con Diplomazia mostrava «L'entità ti aiuta — +1 Circostanza – Diplomazia»; accesa, Diplomazia era a +1 con Carisma +0 (allora non addestrata). Con l'abilità addestrata, al 1° livello il totale atteso con la riga accesa è +4: questo caso non l'ho riguardato nel browser. I primi cinque nomi sono coperti solo dai test.

### Abilità scelta dal background (richiesta dopo il ricontrollo)

**Regola.** Simbionte Meccanico: «You're trained in the Arcana skill and an additional skill in which the clockwork entity is well-versed, determined by the GM». Gli altri otto: «You're trained in either X or Y…». Player Core, creazione del personaggio, passo 5: se un'abilità risulta già addestrata (di solito per il background), se ne può addestrare un'altra.

**Causa.** L'addestramento è un `ActiveEffectLike` su `system.skills.<scelta>.rank`. Il ricalcolo lo leggeva solo per le scelte col flag `skill`, che hanno un selettore a parte. Con ogni altro flag l'abilità restava non addestrata, anche se il talento collegato veniva dato.

**Fix.** Un lettore unico (`backgroundPickedSkills.ts`), usato da:
- `recalculateSkills`;
- i posti liberi di addestramento: se l'abilità scelta è già addestrata dalla classe c'è un posto in più; l'abilità scelta non conta tra quelle spese dal giocatore. È lo stesso trattamento delle scelte col flag `skill`.

**Controllo su tutti i background** con un'abilità presa da una scelta (50):

| Background | Scelta | Prima | Ora |
|---|---|---|---|
| Simbionte Meccanico (`entitySkill`) | una delle 15 abilità senza Arcano | non addestrata | addestrata |
| Beast Seeker (`choice`) | Atletica o Furto | non addestrata | addestrata |
| Child Of Notoriety | Diplomazia o Intimidire | non addestrata | addestrata |
| Child of the Polis | Diplomazia o Società | non addestrata | addestrata |
| Conservator | Artigianato o Furto | non addestrata | addestrata |
| Dedicated Delver | Atletica o Sopravvivenza | non addestrata | addestrata |
| Glory Hound | Intimidire o Intrattenere | non addestrata | addestrata |
| Historical Reenactor | Intrattenere o Società | non addestrata | addestrata |
| Obari Wanderer | Acrobazia o Sopravvivenza | non addestrata | addestrata |
| Anti-Thrune Saboteur (flag `skill`) | Inganno o Furto | **nessun selettore**, né abilità né talento | selettore, abilità e talento (Diversione Prolungata / Colpo Sporco) |
| gli altri 40 col flag `skill` | – | già addestrata | invariato (test su ogni opzione) |

Anti-Thrune Saboteur ha un'altra causa: le sue opzioni sono oggetti `{ slug, feat }` e il loader leggeva solo opzioni scritte come testo. Ora le legge, col talento collegato.

**Schede salvate.** Quattro effetti all'apertura:
- chi per rimediare aveva messo quell'abilità in un posto libero riottiene il posto: la voce resta salvata ma non conta, **finché non si modificano i posti** dal piano o dalla finestra; la prima modifica la cancella (vedi «Posti di addestramento oltre il limite»);
- chi ci aveva speso un aumento di abilità ora la trova a esperto;
- se la classe addestra già l'abilità scelta, compare un posto libero in più da riempire;
- una scheda con Anti-Thrune Saboteur ha una scelta nuova da fare (l'abilità del background).

**Finestra dell'addestramento** (`SkillTrainingModal.tsx`): segna come fisse le abilità che il ricalcolo rende addestrate, quindi quella scelta non si può spuntare; il conteggio dei posti viene da `getSkillTrainingSlots` e `getSkillTrainingPicks`. L'elenco che passa alla conferma non la contiene, ma la conferma passa da `recalculateCharacter`, che la ripristina. L'ho letto nel codice, non provato nel browser.

**Eredità:** le sole tre con un'abilità presa da una scelta (Ancient Ash, Skilled Human, Waning Moon Sarangay) usano il flag `skill`, che il loro lettore gestisce: nessun caso.

**Seguito, non corretto:** Child Of Notoriety lega la Conoscenza alla scelta (con Intimidire, Conoscenza (Malavita)). L'app dà Genealogy Lore in entrambi i casi e per questo background il piano non offre un selettore della Conoscenza.

**Nel browser:** a 1440, Anti-Thrune Saboteur: la scheda «Abilità del background» offre Inganno e Furto; con Inganno l'abilità è «A» (+3) e arriva Diversione Prolungata. A 375, Beast Seeker: scelto Colpo Sporco, Furto è «A» (+3).

### Posti di addestramento oltre il limite (ultimo ricontrollo)

**Prima:** nessun avviso.
- Il piano, desktop e mobile, crea solo tanti posti quanto è il totale: con 4 abilità spese su 3 posti mostrava 3/3 con la spunta, e la quarta non si vedeva.
- La finestra mostrava il contatore «4/3» e basta.
- Il ricalcolo addestra tutte le abilità salvate (invariato).

**Caso riprodotto** con le scritture del piano: Alchimista (la classe addestra già Artigianato) col Conservator su Artigianato ha un posto in più; speso, e passato il background a Furto, il totale scende da 4 a 3 e le 4 abilità restano salvate.

**Ora:** `getSkillPicksOverLimit` conta le scelte oltre il totale. Nulla viene cancellato.
- Piano: la riga conta le abilità spese e sotto scrive «Uno slot oltre il limite: togli un'abilità.» (o «Slot oltre il limite: N. Togli N abilità.»). Usa la nota già presente nelle righe desktop e mobile, senza CSS nuovo. «Slot», come i contatori della finestra e il resto di `it.ts` (decisione del coordinatore).
- Finestra: lo stesso avviso sotto «Selezionate». Togliere un'abilità e applicare lo fa sparire.

**Nel browser**, a 1440 e 375, con quel caso: la riga del piano mostra l'avviso (a 375 anche «4 / 3»); nella finestra l'avviso occupa tutta la riga sotto i contatori (642 px su 666 a 1440, 311 su 335 a 375, una riga di testo, nessuno scorrimento orizzontale del riquadro; nella prima stesura finiva in una colonna di 69 px). A 375, tolta Inganno e applicato: restano 3 abilità, la riga torna «3 / 3» senza avviso. Nel browser il testo diceva ancora «posto»: dopo il passaggio a «slot» è coperto dai test, non l'ho riguardato.

L'avviso vale per qualsiasi causa: posto in più perso, Intelligenza più bassa, cambio di classe, un'altra scelta del background. Le schede salvate già in questo stato ora lo mostrano.

**Falsi avvisi:** passato `getSkillPicksOverLimit` su tutte le schede di prova di `scripts/qa/fixtures`, caricate come fa l'app: 196 schede, 14 con abilità spese salvate, nessun avviso. Nessuna è a doppia classe. Il conteggio dei posti (da prima) guarda solo la classe principale, come l'addestramento di classe del ricalcolo.

**Limiti:**
- su desktop la riga oltre il limite tiene l'icona di riga completa e non entra tra le «scelte da fare»: la segnala solo la riga di testo;
- con zero posti in tutto e una scelta salvata, l'icona su desktop mostrerebbe un numero negativo e la riga risulterebbe da fare. Con le classi dei dati non si arriva a zero (almeno 2 posti, Intelligenza iniziale non sotto -1): non l'ho cambiato.

**Lo scenario come descritto nella revisione non porta oltre il limite** (Guerriero: un posto su Furto, poi il background passa a Furto, poi si spende il posto liberato). Piano e finestra, quando salvano, riscrivono l'elenco con le sole scelte che contano in quel momento: la scelta «ignorata» su Furto **viene cancellata** alla prima modifica. Tornando ad Artigianato si è a 3 su 3, e quella scelta non c'è più. Succedeva già per le abilità date dalla classe. **Decisione del coordinatore: resta così.** È coerente con il comportamento della classe, e in quel momento il giocatore sta scegliendo di nuovo i suoi slot.

## F. 375 px: nome del talento sotto l'icona

Causa: nella riga `.browser-item .item-header` non si andava a capo e il blocco con livello, categoria e avviso non si restringeva. Al nome restava lo spazio avanzato, anche 0 px. Ora la riga va a capo, il nome parte da `10rem` e il blocco non supera la larghezza della riga. Il difetto era più esteso di quello visto nel QA e c'era anche a 1440.

La base di `10rem` vale solo per `.browser-item .item-header .item-name`. Nel selettore delle evocazioni il nome è figlio diretto di una riga impilata in verticale, dove la base diventerebbe un'altezza.

## Misure CSS

File: `src/styles/desktop.css` (in `docs/CSS-MAPPA.md` è il file del browser dei talenti; nessuna classe base ridefinita, nessun `!important`). Misure nel browser, personaggio di prova, lingua italiana. «Rovinata» vuol dire: nome sovrapposto a icona o badge, nome fuori dal suo riquadro, o badge fuori dalla riga.

| Elenco | Larghezza | Righe rovinate prima → dopo | Righe di testo del nome (massimo) | Altezza media riga | Scorrimento orizzontale dell'elenco |
|---|---|---|---|---|---|
| Talenti di abilità, livello 2 (154 righe, 142 con avviso) | 375 | 104 → 0 | 4 → 1 | 78 → 72 px | 0 dopo |
| Talenti di abilità, livello 2 | 1440 | 26 → 0 | 4 → 2 | 52 → 54 px | 279 → 0 px |
| Talenti di stirpe, Animale Nuotatore (10 righe) | 375 | 1 («Spiccare il Volo») → 0 | 3 → 1 | la riga passa da 99 a 70 px | – |

Le 12 righe senza avviso dell'elenco di abilità hanno la stessa altezza prima e dopo, a 375 e a 1440. Le righe con avviso a 375 ora hanno nome sopra e badge sotto; a 1440 ne sono cambiate 63 (43 più alte, 20 più basse).

Gli altri usi di `.browser-item`, confrontando vecchie e nuove regole sulla stessa finestra, a 375 e 1440:
- selettore delle lingue (118 righe) e delle tattiche (15 righe): nessuna riga cambia altezza;
- finestra di scelta del piano (3 righe, «Origine»): larghezza e altezza di nomi e righe identiche;
- selettore delle evocazioni: non misurato nel browser. Non ha `.item-header` e le tre regole cambiate lo richiedono tutte, quindi non lo toccano.

Il server di sviluppo di questo worktree non rilegge il CSS modificato finché non lo si riavvia. La lezione c'è già in `docs/lezioni/dev-server-browser.md`: l'ho cercata solo dopo averci perso tempo.

## Test visti rossi prima del fix

- `src/utils/originChoiceVariants.test.ts`, primo giro: 19 rossi su 22. Tra questi: «nessun retaggio o background ha due scelte sullo stesso flag», i sette percorsi dei 6 background, «piano livelli: due caselle distinte…», «la finestra delle scelte e il motore vedono le stesse scelte attive», le schede salvate dei 6 background (anche col solo `variant`), «Sensi Potenziati e il senso scelto convivono», «scheda salvata con il solo senso».
- I 3 verdi fin dall'inizio fissano ciò che non deve cambiare: la voce del talento già concesso, un altro background o un valore sconosciuto, le resistenze di «Pelle Resistente».
- Filtro delle scelte inattive: tolto per prova, diventa rosso «cambiata la prima scelta, quella dell'altro ramo resta salvata ma non conta»; poi ripristinato.
- Descrizioni: i 6 casi «la descrizione chiama le scelte come i pulsanti» sono nati dopo la correzione dei testi. Sui testi di prima (letti da git con le stesse condizioni, in uno script fuori dal repo) falliscono tutti e sei.
- «il testo italiano chiama i sensi come i pulsanti»: visto rosso (mostrava il nome del talento «Pensiero Sensoriale»).
- F è solo CSS: nessun test automatico, vedi le misure.
- Revisione di #319, prima del codice: 27 rossi su 46 in `originChoiceVariants.test.ts` e `SituationalBackgroundBickering.test.tsx`. Tra questi: «senza nessuna scelta o con la sola «Famiglia»…» (6 background), «con «Litigiosa» c'è una riga…» (6), cumulo, «un solo posto…», nome italiano della riga, le 6 descrizioni (nome dell'effetto), le schede salvate con la sola «Famiglia». I verdi in quel giro fissavano ciò che non deve comparire (nessuna riga con le altre scelte o in un altro background). Il confronto sul totale del tiro salvezza (`calculateSavingThrow`) è stato aggiunto dopo, a codice scritto.
- Tre background con interruttori inerti: i test sono nati a lettore scritto. Il caso «+2 vicino all'oceano» di Tide Watcher è stato visto rosso (1 invece di 2). Per gli altri tre casi la prova del «prima» è una sonda fuori dal repo col lettore spento: bonus 0 con le spunte accese.
- Righe spuntate di Magical Experiment: 3 rossi su 40 prima della conversione («un senso spuntato…», «la sola visione in penombra…», «una resistenza spuntata…»).
- Posti oltre il limite, prima del codice: 5 rossi su 6 in `skillTrainingOverLimit.dom.test.tsx` (piano e finestra in IT ed EN, plurale). Verde fin dall'inizio quello che fissa che il ricalcolo non cancella le scelte.
- Abilità del background, prima del codice: 16 rossi su 17 in `backgroundPickedSkills.test.ts` (i 9 background, cambio di scelta, aumento di abilità, posto in più, posto non consumato, i 2 casi di Anti-Thrune, la guardia sul flag `skill`). Verde fin dall'inizio solo l'elenco dei 9. La prima stesura della guardia leggeva il loader e dava per rotti anche tre background «un'abilità a scelta», che invece l'app gestisce in `data/backgrounds.ts`: corretta prima del codice.
- Ricontrollo di #319, prima del codice: 5 rossi. I 4 casi di Simbionte Meccanico («accesa, +1…», «la riga in italiano dice quale abilità», «cambiata la scelta…», «senza la scelta non c'è la riga…») e la guardia «ogni interruttore ha un nome italiano» (8 nomi inglesi).

## Verifiche

- Test pertinenti: 344 file (quelli di prima più quelli su abilità, posti di addestramento e piano livelli), tutti verdi. Dopo quel giro ho cambiato solo la larghezza dell'avviso nella finestra: il suo test è ripassato con `check:delegato`.
- test:guardie: esito verde in 129 s (52 + 9 + 1 file) sullo stato finale. `originChoiceVariants.test.ts`, `backgroundToggleNames.test.tsx` e `backgroundPickedSkills.test.ts` sono nell'elenco delle guardie, perché controllano tutti i retaggi o i background.
- `check:delegato --base origin/lavoro/migliorie-6`: verde (`tsc -b` 0 errori, eslint 0 problemi).
- Non eseguiti: suite completa, build, CI, audit degli effetti completo.

## Checklist

1. Test rosso prima del fix: sì, vedi sopra (eccezioni dichiarate).
2. Stringhe in entrambe le lingue: sì, undici chiavi nuove in `en.ts` e `it.ts` (nove nomi di interruttori, due per l'avviso dei posti); domande, opzioni e avviso provati in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: sì, via «foundling», «typical», «Seasonal Boon» e l'effetto in inglese.
4. Slug e `_id`: non applicabile, nessun rilevatore di talenti nuovo.
5. Livello: sì per l'abilità del background (sotto il 3° resta addestrata, al 3° l'aumento la porta a esperto); le scelte del background non dipendono dal livello.
6. Righe inerti nel pannello situazionale: sì, l'unica riga nuova (Famiglia Litigiosa) cambia i tre tiri salvezza e compare solo con quella scelta (test).
7. Dati calcolati non salvati nell'inventario: non applicabile.
8. Desktop e mobile: sì, piano livelli e browser dei talenti guardati a 1440 e 375.
9. Doppia applicazione: sì, il filtro delle scelte inattive impedisce il doppio talento; il +1 della Litigiosa non è anche un tiro facoltativo né un effetto di libreria, e non si somma agli altri bonus di stato (test).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: in parte. La guida di Season of Ghosts non c'è (regola dalla description); per l'abilità già addestrata, Player Core, creazione del personaggio, passo 5.
12. Advisor: sì, consultato sul disegno prima dei test e alla fine.
13. Estensione ad altri oggetti: sì. Magical Experiment (flag condiviso, righe spuntate); le due modifiche al motore toccano Brevic Noble e Magical Experiment (scelte non fatte, vedi B3) e Sun Dancer, Tide Watcher, Wished Alive (FlatModifier del background, tabella in M1); Simbionte Meccanico (selettore dalla scelta). Una riga e un test per ciascuno. Fleshwarp Researcher e Navigatore Notturno: solo il nome dell'interruttore, coperto dalla guardia. Abilità del background: tabella dei 10 corretti, un test per ciascuno.
14. Test di tutta l'area: sì, 344 file.
15. Tutte le strade dello stesso dato: sì, motore, talenti concessi, piano livelli, finestra delle scelte, pannello Difesa (mostra solo scelte senza condizione: non toccato), caricamento delle schede. Per la Litigiosa: pannello situazionale, ricalcolo, totale del tiro salvezza, tiri facoltativi, elenco dei bonus attivi desktop e mobile (i bonus ricostruiti dal ricalcolo non vi compaiono).
16. Collisioni e doppioni: sì, le tre caselle avevano lo stesso identificatore; ora sono distinte.

## Non verificato e seguiti

- Nel browser ho guardato Monello di Willowshore; gli altri 5 background e Magical Experiment sono coperti solo dai test. Prima della revisione: una scheda col solo `bitter` salvato, che si apre con le due caselle compilate. Dopo la revisione: senza scelte Bugiardo Affascinante c'è; scelte Famiglia e Litigiosa dal piano, il talento va via; a 1440 la riga accesa porta Tempra, Riflessi e Volontà da +5/+5/+3 a +6/+6/+4; a 375 la riga sta nella larghezza e Volontà è +4; con «Molto unita» la riga e il +1 spariscono; il testo mostra «Effetto: Famiglia Litigiosa» e «Dono Stagionale (Monello di Willowshore)».
- I benefici di Molto unita (CD di Aiutare e Primo Soccorso) ed Estroverso restano descrittivi: deciso nella revisione di #319.

## Decisioni richieste

Nessuna.

Decisioni prese dal coordinatore sull'ultimo ricontrollo:
- la cancellazione di una scelta di addestramento coperta da un'altra fonte, quando si modificano gli slot, resta com'è (coerente con la classe; il giocatore sta scegliendo di nuovo);
- nell'avviso si dice «slot», come nei contatori e nel resto di `it.ts`.

L'utente ha approvato il 2026-11-26 «Dono Stagionale (nome del background)» e gli otto nomi degli interruttori, compresi «L'entità ti aiuta», «Cura di una creatura Carnedeforme» e «Stelle ben visibili» (glossario). Il coordinatore ha confermato che la riga di Simbionte Meccanico resta nascosta finché non c'è un'abilità scelta.

## Da ricontrollare nel browser

- 1440 e 375: ciascuno dei 6 background di Season of Ghosts, i due rami: due caselle con le domande giuste, nessun valore inglese, talento giusto nella scheda.
- 1440 e 375: background di Season of Ghosts senza scelte: il talento del background c'è già.
- 1440 e 375: con «Litigiosa», nel pannello situazionale la riga «Famiglia Litigiosa: +1 di stato ai TS»; accesa, i tre tiri salvezza salgono di 1; con un'altra scelta la riga sparisce.
- Scheda salvata prima del fix (per esempio con «Rancoroso» o «Nella norma» scelto): si apre con le due caselle già compilate.
- Cambio Famiglia → Trovatello: resta un solo talento del background.
- Finestra del background: nomi uguali ai pulsanti, «Dono Stagionale (…)».
- Magical Experiment: «Sensi Potenziati» + un senso (anche Percezione dei Pensieri): visione in penombra e senso nella scheda.
- Magical Experiment, scheda salvata prima del fix senza scelta e con una riga spuntata a mano (senso o resistenza): si apre con la scelta fatta e l'effetto resta.
- 1440 e 375: Danzatore del Sole, Osservatore delle Maree e Desiderato in Vita: nome italiano degli interruttori; accesi, Intrattenere +1, Sopravvivenza +1 (+2 con «Vicino all'oceano»), abilità +2; spenti, niente.
- 1440 e 375: Simbionte Meccanico senza scelta (nessuna riga) e con un'abilità: la riga la nomina e accesa dà +1 solo a quella; cambiando scelta il bonus si sposta.
- 1440 e 375: nomi italiani degli interruttori di Ricercatore di Deformazioni e Navigatore Notturno.
- 1440 e 375: Simbionte Meccanico e almeno un background tipo Beast Seeker: l'abilità scelta risulta «A» nella lista; cambiando scelta si sposta.
- 1440 e 375: Anti-Thrune Saboteur: compare la scelta dell'abilità del background; con Inganno o Furto l'abilità è addestrata e arriva il talento.
- Creazione con una classe che addestra la stessa abilità: nella finestra dell'addestramento c'è un posto libero in più.
- 1440 e 375: Alchimista col Conservator su Artigianato, tutti i posti spesi, poi Furto: avviso nella riga del piano e nella finestra; tolta un'abilità e applicato, sparisce; senza togliere nulla, tornando ad Artigianato sparisce e non si è perso niente.
- 375 e 1440: browser dei talenti con righe con avviso (stirpe e abilità), nome leggibile, icona delle azioni accanto al nome.
