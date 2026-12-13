# sf2 scelte degli effetti: fatti del personaggio nelle scelte (punto 1) e Keen Follower (punto 2)

## Stato
- **Punto 2 (Keen Follower / Follow the Expert): FATTO** (branch `lavoro/sf2-scelte-effetti`, base `lavoro/seguiti-finali-2`, niente push). Lotto piccolo: nessun piano necessario.
- **Punto 1 (fatti del personaggio nelle scelte degli effetti): FATTO** dopo l'unione di `sf2-protective-sheath` (a4) nella base (vedi sotto).

## Punto 1: fatti del personaggio nelle scelte degli effetti

**Il difetto era in due punti, non uno.** Passare i fatti al selettore da solo non basta: `effectRollOptions` scartava comunque la scelta salvata (`shownChoices` senza fatti) e lo faceva dentro `buildSheetFacts`, **prima** che `facts.rollOptions` (le RollOption dei talenti) esista. Con il solo selettore corretto la scelta compariva, «yes» si salvava, e la Parata dava ancora +1. Per questo il test per primo è quello a calcoli fatti (Pistolero 2, Defensive Armaments, Parata con «yes», CA +2), rosso dopo la sola modifica del selettore.

### Cosa è cambiato
- `effectInstances.ts`: tipo `ChoiceFacts = ReadonlySet<string>` e parametro opzionale `facts` in `visibleEffectChoices`, `normalizeEffectChoices`, `defaultEffectChoices`, `effectChoicesComplete`, `effectRollOptions` (e `shownChoices`). Un atomo «nudo» del predicato di una scelta (`weapon-parry`) vale se è tra le scelte dell'effetto **o** tra i fatti passati. Senza `facts` il comportamento è esattamente quello di prima (i test della Parata di a4 passano invariati salvo il caso sotto). Solo atomi nudi, come a4; gli atomi `x:y` non cambiano.
- `effectChoiceFacts.ts` (nuovo): `effectChoiceFacts(character)` = `buildSheetFacts(character).rollOptions` (modulo a parte: `effectInstances.ts` non può importare `activeRules.ts`, ciclo).
- `activeRules.ts` (`buildSheetFacts`): la lettura delle scelte degli effetti resta com'era presto e se ne aggiunge una seconda **dopo** `applyRollOptionRules` con `facts.rollOptions`: le scelte che dipendono dai fatti (la Parata) arrivano ai predicati (`parry-bonus-upgrade:yes`) e quindi all'`AdjustModifier` di Defensive Armaments (`listEffectAdjustments` di a4).
- `situationalEffects.ts`: `effectPickAtoms` usa gli stessi fatti (altrimenti il pannello potrebbe richiedere di nuovo la conferma di una scelta già fatta).
- `effectDescribe.ts`: la riga dell'effetto acceso usa il numero che la scheda applica davvero (`adjustEffectValue`): la Parata con «yes» dice +2, non +1 (vale anche per Scout +1→+2 di a4).
- `EffectLibraryPicker.tsx`: un solo insieme di fatti (`useMemo` sul personaggio) passato a tutte e quattro le chiamate (valore di partenza, normalizzazione, completezza, select), così select, «Attiva» e scelta salvata concordano.
- i18n (it/en): titolo della scelta e valori `yes`/`no` (prima il select mostrava «no»/«yes» grezzi): «L'arma ha già il tratto parata (+2 invece di +1)» / «The weapon already has the parry trait (+2 instead of +1)», «Sì»/«Yes», «No»/«No». **Stringhe nuove da vagliare** (parole comuni, nessun termine di gioco nuovo; «tratto parata» come «Parata» già in uso).

### Chiamanti (una decisione ciascuno)
| Chiamante | Decisione |
|---|---|
| `EffectLibraryPicker` (scheda del giocatore) | **passa i fatti** (sopra) |
| `buildSheetFacts` / `collectSituationalEffects` (calcoli e pannello) | **passano i fatti** (seconda lettura / `facts.rollOptions`) |
| `GMEffectApplyPopover` / `gmEffectApply` (il Master applica a un giocatore) | **nessun fatto**: il Master non ha la scheda; una Parata applicata dal Master non porta la scelta e resta +1 |
| `MyAllyOffersSection` | **nessun fatto**: sono i fatti di chi offre, la scelta è per l'alleato (l'alleato non li ha qui); la Parata resta +1 |
| `allyEffects`, `allyOffers`, `sessionGift` | **invariati**: normalizzano scelte già fatte da altri senza la scheda del ricevente; scelte che dipendono dai fatti restano non chieste (+1), come prima |

### Test
- `src/utils/effectChoiceFacts.test.ts` (12): Pistolero con Defensive Armaments → la scelta (no/yes) compare, senza fatti no; Guerriero senza il talento → non compare nemmeno con i suoi fatti; default «no», completezza, normalizzazione; **CA: +1 senza scelta e con «no», +2 con «yes»**; ricalcolo idempotente; effetto spento; Guerriero con «yes» salvato a mano: +1; talento per slug e per `_id`; talento sopra il livello: +1 e salendo di livello torna +2 (la scelta salvata non si cancella); nessun interruttore/riga in più nel pannello; **ratchet**: per ogni effetto della libreria con una scelta a predicato un Guerriero vede le stesse scelte con e senza i suoi fatti; riga dell'effetto +2/+1 in en e it; titolo e `yes`/`no` tradotti.
- `src/components/desktop/EffectLibraryPicker.choiceFacts.dom.test.tsx` (3, picker montato): Pistolero → select con titolo e opzioni tradotte (en e it), parte da «No», «Attiva» abilitato; «yes» → l'anteprima dice +2, l'effetto attivato porta `{parry-bonus-upgrade: yes}` e la CA sale di +2; Guerriero → nessun select, «Attiva» abilitato, nessuna scelta.
- `parryEffect.test.ts` (a4): un caso **ribaltato di proposito** («Defensive Armaments non può portare la Parata a +2» era vero solo perché la scheda non passava i fatti): ora Defensive Armaments + «yes» = +2, senza il talento una «yes» salvata a mano non conta. Motivo: il testo del talento («increase the circumstance bonus to AC it grants when used to parry from +1 to +2»). Un titolo corretto.
- **Mutazioni provate** (ripristinate): tolta la seconda lettura in `buildSheetFacts` → i test a calcoli e la riga dell'effetto rossi; tolti i fatti dal select del picker → picker e anteprima rossi.

### Twin Parry (rilievo MEDIA della revisione), sopra le mani libere di c18
Con i fatti la domanda `parry-bonus-upgrade` compare anche a chi ha Parata Gemella (RollOption `weapon-parry`). Il suo AdjustModifier è `{or: [{gte: [hands-free, 1]}, 'parry-bonus-upgrade:yes']}`: la guardia che scartava ogni regola con `hands-free` è stata tolta da c18 (mani libere ricavate dall'equipaggiamento, `handsFree.ts`, spunta `held-object`), quindi «Sì» non è più muto. Base (c18) unita senza conflitti, `generate:pf2e-data` lanciato.
Test aggiunti in `parryEffect.test.ts` (blocco «Parata Gemella: la scelta… (Guerriero 8)», 5 casi, dentro quello delle mani libere): la scelta (no/yes) compare per il Guerriero con Parata Gemella e non per quello senza; **due armi a una mano (nessuna mano libera): Sì → +2, No → +1, nessuna scelta → +1**; una sola arma (mano libera): +2 comunque, anche con «No»; con «oggetto in mano» (−1 mano libera) e una sola arma: No → +1, Sì → +2; mai +3 (con Parata da Duello restano +2), ricalcolo idempotente. Mutazione provata (tolta la seconda lettura delle scelte) → 3 rossi, ripristinata. Il titolo del caso di c18 «Parata Gemella: +2 solo con una mano libera… (la scelta del tratto parry non c'è sulla scheda)» è stato corretto: il risultato non cambia (senza scelta +1) ma la scelta ora c'è. Nessuna correzione al codice è servita: «Sì» dà +2 sopra le mani libere di c18.

### Etichette di Follow the Expert (rilievo BASSA)
Le opzioni del grado non portano più il numero («Esperto» / «Maestro» / «Leggendario»): con Keen Follower valgono +3 / +4 e il numero lo dice l'anteprima. Test in `keenFollower.test.ts`.

### File fuori dall'elenco del brief (dichiarati)
`activeRules.ts`, `situationalEffects.ts`, `effectDescribe.ts`, `effectChoiceFacts.ts` (nuovo), `parryEffect.test.ts`, `src/i18n/en.ts` e `it.ts`. `featAdjustModifiers.ts` e `effect-library.json` non toccati.

### Seguiti
- Il Master che applica una Parata (o una Parata ricevuta da un alleato) non può chiedere la scelta: resta +1. Per chiederla servirebbero i fatti del giocatore lato Master (non disponibili) o una scelta al momento della ricezione.
- Gli atomi non nudi (`x:y`) di una scelta non sono valutati sui fatti della scheda: nessuna scelta di libreria oggi ne ha bisogno (il ratchet lo tiene d'occhio).

## Punto 2: Keen Follower
**Detto in testa**: non ho usato né la scelta dell'effetto né `featAdjustModifiers.ts` (né il meccanismo `listEffectAdjustments` di a4, ancora non unito). Il bonus dell'effetto cambia per errata, leggendo il possesso del talento con l'atomo `feat:keen-follower`. Motivo: la regola Foundry dipende solo da un fatto (il talento) e dal grado scelto sull'effetto; una scelta «sì/no» farebbe scegliere al giocatore una cosa che la scheda già sa, e dipenderebbe dal punto 1.

### Come Foundry imposta quei flag (letto nei dati e nel modulo, non a memoria)
- `effect-follow-the-expert.json`: la ChoiceSet `followTheExpertProficiency` ha `actorFlag: true`, `rollOption: follow-the-expert:proficiency:rank` e i valori 2/3/4. Il modulo (`src/data/module/rules/rule-element/choice-set/rule-element.ts`, righe 88-93 e 233-237, lettura sola): alla scelta scrive la selezione sia sui flag dell'oggetto (`item.flags.system.rulesSelections.<flag>`, che le regole dell'effetto leggono come `@item.flags...`) sia, con `actorFlag`, sul personaggio (`actor.flags.system.<flag>`): è quello che legge la formula di Keen Follower.
- `keen-follower.json` (talento generale, livello 3): `AdjustModifier` mode `upgrade`, slug `follow-the-expert-circumstance`, selettore `skill-check`, valore `@actor.flags.system.followTheExpertProficiency + 1`, predicato: effetto `follow-the-expert` acceso **e** grado 2 o 3. Quindi: esperto +2 → +3, maestro +3 → +4, leggendario (4) invariato. Il testo conferma: «+3 if the ally you are following is an expert and +4 if your ally is a master».
- Perché non si applicava: la formula legge un flag attore che la scheda non ha, i predicati `follow-the-expert:proficiency:rank:2/3` non coincidono con i valori della scelta della scheda (`fte-expert`/`fte-master`/`fte-legendary`, errata L-E3) e lo slug `follow-the-expert-circumstance` non esiste più nell'effetto (una regola per grado).

### Cosa ho fatto (`src/data/errataSystem.ts`, blocco `followTheExpert`)
Per ogni grado la regola del bonus di circostanza diventa due regole mutuamente esclusive: senza il talento (`{ not: 'feat:keen-follower' }`) il numero di base (+2 / +3), con il talento (`feat:keen-follower`) +1 (+3 / +4); il leggendario resta una regola sola (+4). L'atomo `feat:<slug>` lo legge già `buildSheetFacts` (`featSlugs`: solo i talenti attivi, sotto o al livello del personaggio, per slug o per `_id`): non serve altro. Il testo sul solo ramo «Follow the Expert in exploration mode» è già l'effetto stesso (acceso = attività in corso).

### Test (`src/utils/keenFollower.test.ts`, 14; rossi prima, verdi dopo)
Esperto +3, maestro +4, leggendario +4 con il talento; +2/+3/+4 senza (invariato); talento salvato per slug e per `_id`; talento sopra il livello: +2 (resta nella scheda); mutua esclusione: un solo bonus di circostanza dell'effetto (mai +2 e +3 insieme); totale dell'abilità (non addestrata e addestrata) +1; riga dell'effetto in en e it (una riga col +3, nessun +2) e anteprima; nessuna riga, interruttore o spunta nel pannello situazionale e nessun `listFeatAdjustments` per lo slug (prima e dopo: stessi gruppi senza il talento). Mutazione provata: tolto il `not` dalla regola di base → 7 rossi; ripristinato.

### Quiet Allies
La frase «se l'alleato ha Quiet Allies… possono usare il tuo modificatore» riguarda il tiro di gruppo dell'esplorazione: resta descrittiva (nessun tiro di gruppo nella scheda).

## Verifiche (3 fork, un comando per blocco)
Punto 2: `keenFollower.test.ts` 14 verdi. Punto 1: `effectChoiceFacts` 12 + picker montato 3 verdi; 252 test su Parata di a4, aggiustamenti, libreria, scelte, suggerimenti, UI della libreria, Master, alleati, regali di sessione; 248 su regole attive, aggiustamenti dei talenti, ricalcolo idempotente, pannello, fortuna/sfortuna, durata del picker, cicli di import; `src/i18n` 9 file / 60 verdi; `audit:effects` 27 file / 210 test verdi; `tsc -b` 0 errori; `check:delegato` VERDE (14 file). Suite completa non lanciata.

## Conflitti con a4 (non unito)
`sf2-protective-sheath` tocca in `errataSystem.ts` solo `EFFECT_EXTRA_NOTES` (riga Scout): nessuna sovrapposizione col blocco `followTheExpert`. Il suo report cita «B6 Keen Follower» come lotto in coda: è questo, già chiuso qui; quando a4 verrà unito la riga B6 va letta come risolta.

## Seguiti
- Il punto 1 (fatti nelle scelte) quando a4 è unito.
- Se in futuro a4 estendesse `listEffectAdjustments` a Follow the Expert, la regola `-keen-follower` di questo errata andrebbe tolta per non applicare due volte (ora non c'è nessuna doppia fonte: i dati dell'effetto non hanno più lo slug letto da quel meccanismo).

## Da ricontrollare nel browser
- Un personaggio con Keen Follower: effetti → «Seguire l'Esperto», abilità Furto, alleato «esperto»: il bonus di circostanza è +3 (maestro +4, leggendario +4); senza il talento +2/+3/+4.

Lezione nuova: nessuna.
