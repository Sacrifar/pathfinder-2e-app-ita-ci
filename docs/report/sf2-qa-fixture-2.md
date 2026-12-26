# sf2-qa-fixture-2: fixture per le 66 righe «da costruire dalla UI»

Branch `lavoro/sf2-qa-fixture-2` (base `lavoro/seguiti-finali-2`), nessun push.

## Esito

Le 66 righe della colonna «Fixture» di `side-session-notes/qa-sf2-lista.md` sono tutte aggiornate: 58 fixture nuove in `scripts/qa/fixtures/` (Q24-Q52, QFA-06…QFA-26, QID-07/08, QLV-07…QLV-12), definite in `src/utils/__fixtures__/qaFixturesF.ts` e registrate in `qaFixtures.ts`. Le 61 fixture precedenti non sono cambiate. Cinque righe restano **non costruite** (elenco sotto, con il motivo reale: non cercato, non «impossibile»).

## I nomi «non trovati» esistevano (verificati con ricerca nei dati e nelle traduzioni)

| Cercato | Dove stava |
|---|---|
| Underwater Marauder / Corsaro Sottomarino | archetipo `Marine Marauder` (Dedication) |
| Schianto Aereo, Spezzaschiena, Presa di Sottomissione, Titan Wrestler | archetipo `Wrestler` |
| Water Gate + giunzione | specializzazione `Water Gate` (id `MvunDFH8Karxee0t`) + `kineticistJunctions` |
| Warrior of Legend | **privilegio di classe** alternativo del Guerriero (`fighterWarriorOfLegend`): concede Diehard (`class-feature:warrior-of-legend:diehard`) e la Dedizione; non e' un talento scelto (correzione della revisione) |
| Combat Flexibility, Improved Flexibility, Heavy Construction, Laughing Shadow | **privilegi di classe**, non talenti |
| Rissoso, Eldritch Trickster, Vindicator, Ordine Animale | specializzazioni `racket_ruffian`, `racket_eldritch_trickster`, `edge_vindication`, `order_animal` |
| Capriola (alle Spalle) | `Tumble Behind (Rogue)` (feats.it.json: «Capriola Alle Spalle») |
| Siamo Uno | `We Are One` (Beast Lord 14), **non** United Assault (corretto rispetto alla prima versione) |
| Apertura Opportuna | `Opportune Opening` (Blackjacket 10) |
| Esecuzione | `Execution` (Gray Gardener 14, richiede Vigilante Dedication) |
| Mira Mortale / Protezione Runica / Poligrafo Esoterico / Danza Ribaltante | `Deadly Aim` (Ranger 8) / `Rune Ward` / `Esoteric Polymath` / `Toppling Dance` |
| Cicatrici di Battaglia / Impegno per la Giustizia | `Battle Scars` (Hellbreaker) / `Commitment to Justice` (Eagle Knight) |
| Diverse Weapon Expert, Juggernaut's/Ironclad Fortitude, Resolute, Eagle Eye, Master Spotter, Arcana of Iron | **talenti d'archetipo** di livello 12 (Arcana of Iron livello 6), non privilegi (correzione del primo giro) |
| Fire Lung, Mature Animal Companion, Mammoth Lord, Animal Trainer, Bonded Focus, Miraculous Possibility, Known Weaknesses, Rat Form, Werecreature, Ghost | talenti/Dedizioni esistenti (aggiunti alle QFA) |

## Formati verificati nel codice

- Figlio concesso da una voce: `source: 'bonus'` + `slotType` + `grantedBy` (come in `archetypeFeatInactive.test.ts`): il costruttore ora lo scrive quando c'è `grantedBy`. Il costruttore ora applica `applyGrantedFeats` (lo stesso della selezione, `featSelection.ts`) a ogni talento della specifica, quindi i figli delle GrantItem ci sono (verificato nei JSON): Titan Wrestler in Q26 (e QFA-11), Underwater Marauder in Q27, Additional Lore in Q32, Additional Lore in Q04 (Ulfen Guard). La mia affermazione precedente su Marine Marauder («nessuna concessione nel codice») era sbagliata.
- Warrior of Legend: il Diehard lo concede il **privilegio** (`fighterWarriorOfLegend`, `class-feature:warrior-of-legend:diehard`, `fighterWarriorOfLegend.ts`), non la Dedizione: QLV-12 e QFA-25 lo usano con `patch: { fighterWarriorOfLegend: 'slashing' }` (modello `fighterWarriorOfLegend.recalc.test.ts`); un legame `grantedBy: 'warrior-of-legend-dedication'` non esiste nell'app e non e' piu' scritto.
- Dedizione concessa dal racket Eldritch Trickster: il ricalcolo scarta una voce `grantedBy` scritta a mano; la produce `ensureEldritchTricksterDedication` con `eldritchTricksterArchetype: 'wizard'` (QFA-06, con asserzioni: concessa attiva, copia manuale @10 barrata a FA spento e attiva a FA acceso).
- Assurance: `choices: ['Athletics']` (`featPlanCache.test.ts`).
- Second Blessing: `choices: ['blessed-shield']`, benedizione del Devoto in `championData.blessingSelections` (`championBlessingSystem.ts`); QID-07 asserisce `getSelectedBlessings` = armamento + scudo.
- Giunzioni Cinetista: `kineticistGateMode: 'single'`, `kineticistJunctions[5] = {choice: 'expand_the_portal', junctionIds: ['water_gate_aura_junction']}`. Dinamo: `choices: ['feature:dynamo:manual-power']`.
- Guarigione Animale (Q34): `spellcasting.focusSpells` contiene l'id `Zmh4ynfnCtwKeAYl`; Animal Companion concesso da `specialization:order_animal`.
- Lengthy Diversion a L4 (QFA-22): lo scrive il ricalcolo (`feat:deceptive-tactics:lengthy-diversion`), verificato nel JSON.
- Id a 3 cifre: ultimo segmento dell'id `padStart(12,'0')` (identico a prima per i numeri < 100); regex del test `\d{12}`.

## Righe NON costruite (cosa manca davvero)

- **10-12**: archetipo incantatore preparato con slot da spegnere e Summon Animal tra i noti. Non ho cercato il codice che salva `preparedSlots`/`knownSpells` dell'archetipo: da fare con un'altra sessione, non «impossibile».
- **17-03** (solo la metà Alchimista): Mutageno Bestiale attivo; stato del mutageno non cercato nel codice. La metà Runista è in Q48.
- **FA-24** (parziale): Negromante (grave spell da talento), Geomante, Mind Smith (le Dedizioni esistono nei dati) e Conservation of Energy (nome non trovato) non inclusi.
- **FA-25** (parziale): Comandante (QFA-22) ed Evocatore (QFA-19) sì; Ladro, Spadaccino, Inventore, Pistolero con un talento di **classe** nello slot archetipo non costruiti.
- **FA-29**: JSON con `source` fuori elenco; il costruttore scrive solo valori legali e il test fa roundtrip. Si ottiene modificando a mano un file prima di importarlo dalla UI.
- **FA-05** (parziale): QFA-26 rende Sudden Charge posseduto solo in slot archetipo inattivo e il test verifica che `getEligibleFlexibilityFeats` lo offra; lo stato `fighterFlexibility.temporaryFeats` non è scritto (campo esistente, non provato).
- **Parti di interfaccia** (spunte, selettori, note sotto la runa, titolo del selettore, «acceso» della variante dove la fixture è nello stato «spento»): sempre dalla UI; le fixture mettono la scheda nello stato di partenza.

## Deviazioni dalle righe (dichiarate)

- QFA-06 è L10 (non L2): per il L2 della riga abbassare il livello dalla UI. QLV-08: Double Prey a L8, Ranger L7 (come la riga).
- QFA-12 usa l'ordine Onda (l'ordine Foglia concede già Leshy Familiar), QFA-14 la musa Maestro (Enigma concede già Bardic Lore): altrimenti il talento risulta effettivo anche a FA spento.
- Q28 è L18: Esecuzione (Gray Gardener 14) richiede Vigilante Dedication e Harsh Judgement (livello 16 in slot archetipo, Esecuzione a 18); la spunta compare solo con l'effetto «Harsh Judgement» acceso. Opportune Opening anche in Q50.
- Q52 usa `Master Spotter (Ranger)` (il nome nudo e' quello di Overwatch).
- Tabelle PF del test: Runesmith 8 e Orc 10 / Halfling 6 / Summoner 10 dai file `classes/*.json` e `ancestries/*.json`, così il controllo dei PF non salta.
- Talenti messi in slot archetipo anche se per regola richiedono prerequisiti (es. Execution, Master Spotter): il costruttore non verifica i prerequisiti, sono schede di prova.

## Comandi eseguiti

- `QA_FIXTURES_WRITE=1 npx vitest --run src/utils/qaFixtures.test.ts --maxWorkers=1` (scrittura) poi lo stesso senza scrittura: 826 ok, 8 saltati (basi), 0 falliti.
- `npx tsc -b`: pulito. `npx eslint src/utils/__fixtures__ src/utils/qaFixtures.test.ts`: pulito.
- Test che scansionano la cartella (qaFixtures, recalcIdempotent, featPlanCache.recalc, printLayout, printPages, printSheet, printSpellsPanelParity, PrintSheet) e `npm run audit:effects`: vedi sezione «Ripetizione finale».
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "scripts/qa/fixtures/**,src/utils/__fixtures__/**,src/utils/qaFixtures.test.ts,docs/report/sf2-qa-fixture-2.md,docs/lezioni/test-tipi-lint.md"`.

## Test cambiati

`qaFixtures.test.ts`: regex dell'id (`\d{12}`) e tabelle PF (Runesmith, Summoner, Orc, Halfling). Il costruttore (`qaFixtureBuilder.ts`): id a 3 cifre e `source: 'bonus'` con `grantedBy`. Nessun test riscritto per ottenere verde.

## Cosa NON è verificato

- Nessuna verifica nel browser: le fixture provano legalità, coerenza e idempotenza, più asserzioni mirate (Q24 resistenza 6/2, Q25 materiali, QFA-06, Q34 focus, Q40 Riflessi maestro, QID-07 benedizioni, QFA-22 copia in slot di classe, Q51/Q52 gradi maestro, QFA-26 offerta); gli effetti in scheda e l'italiano a schermo vanno visti dalla UI.
- Le `check` di Q27, Q31, Q35, Q36, Q37, Q38, Q39, Q41-Q49 e della maggior parte delle QFA verificano solo struttura (talenti effettivi/inattivi come dichiarati), non l'effetto numerico.
- `choiceMap: { bloodline: 'undead' }` (QFA-16) segue il formato già usato dalla fixture merged Blood Magic (Q05b), non riletto dal parser in questo giro.

## Da ricontrollare nel browser

- Q24: «Aura cinetica» accesa → resistenza al fuoco 6 (L13) / 2 (L5). Q25: materiali del Colpo (argento + ferro freddo). Q26/Q27: spunte Lottatore e Corsaro. Q28: Esecuzione, Fuoco Stordente, Trucidare, riga «Oggetto in mano» con Parata da Duello. Q50: tre spunte «Impreparato» alternative.
- Q29-Q49 (Rissoso, Mano Agile, Poligrafo, Cavaliere Aquila, Hellbreaker, Guarigione Animale 3d8, Arciere Eldritch 3d6, Vindicator +2, Beastmaster focus 1, iniziativa Inganno, Dragon Grip, Spadaccino, Danza Ribaltante, Rune Ward, Celestiale Asceso, Assurance doppia, Animista per `_id`, Mira Mortale, Trap Finder/Undead Slayer, Incredible Familiar, Patron's Breadth, Ankylostar).
- Q51/Q52: Tempra/Volontà/Percezione «maestro», arma avanzata «addestrato», nessuna CD fittizia.
- QFA-06…QFA-26 e QLV-07…QLV-12: schede con Archetipo Gratuito spento (voci barrate «Inattivo»); accendere la variante e controllare che compaiano modali/effetti.

## Advisor

Due consultazioni. **Prima** (777 test verdi): `check` troppo deboli (solo `level == N`), Q28/QFA-09/QFA-22/QFA-06/QLV-08 non corrispondevano alla riga, ritocchi fatti per far tornare i test; applicato (Q28 completata, QFA-09/24 ristrutturate, QFA-22 con copia in slot di classe, QFA-06 con la concessione vera, QLV-08 a L8, `check` reali, `source: 'bonus'`). **Seconda** (dopo il commit 188d85b3c): «solo UI» usato per «non costruito»; nomi dichiarati senza ricerca (Siamo Uno, Capriola, LV-10); FA-05 e FA-25 non riproducevano la riga; Q34 indebolita per passare; Second Blessing non letto; conteggio 53 e Summoner. Applicato: ricerca nei dati e nelle traduzioni (Siamo Uno = We Are One, Capriola = Tumble Behind, LV-10 = talenti d'archetipo), Q50/Q51/Q52/QFA-25/QFA-26 nuove, Werecreature/Ghost/Fire Lung/Bonded Focus/Known Weaknesses/Rat Form/Miraculous Possibility aggiunti, Q34 con id e Animal Companion, QID-07 con Second Blessing, QFA-11 su Wrestler → Titan Wrestler (grant documentato), righe non costruite etichettate come tali, Summoner verificato nei dati. Non applicato: leggere il parser per `choiceMap` di QFA-16 (dichiarato).

## Correttivo della revisione (8 punti)

1. QLV-12: `fighterWarriorOfLegend: 'slashing'` senza Dedizione a mano; asserisce concessione assente a L3 (dyingMax 5), presente a L2 (dyingMax 5), dyingMax 4 senza il privilegio a L2.
2. QFA-25: Diehard a mano nello slot archetipo, FA spento, privilegio attivo: la concessione c'e' a FA spento e sparisce a FA acceso (resta il Diehard a mano). Report corretto.
3. Q52: `Master Spotter (Ranger)`, nota corretta; asserisce Percezione maestro con/senza il talento e arma avanzata (poi resa esatta nel secondo correttivo: `expert` a L14, `trained` a L10, `untrained` senza il talento).
4. Costruttore: `applyGrantedFeats` su ogni talento; fixture rigenerate. Cambiate anche 4 fixture dei lotti precedenti per i figli concessi che ora hanno: Q04 (Additional Lore, Lore addestrata → «legendary» nel diff), Q16, Q22n, Q22o (Werecreature concede Toughness: il test dei PF ora aggiunge +livello per ogni Toughness effettivo). Verificato che i diff siano solo aggiunte di figli concessi.
5. Q51: Resolute spostato al 12°; confronto a L16 (Prodigious Will solo dal 17°) con/senza Resolute; Tempra con/senza Juggernaut's+Ironclad insieme e ciascuno da solo; Percezione con/senza Eagle Eye; arma avanzata «trained» con/senza Diverse Weapon Expert; nessuna `classDCs` «advanced».
6. Q28: Harsh Judgement aggiunto, vedi sopra.
7. `qaFixtures.test.ts`: regex `/^qa\d{6}-0000-4000-8000-0{9}\d{3}$/`.
8. Durate: vedi la sezione «Secondo correttivo», punto 6 (misure ripetute).

## Secondo correttivo (ricontrollo)

1. **QFA-11**: tolta la voce manuale di Titan Wrestler; ora c'e' una voce sola (il costruttore la concede), `source: bonus`, slot archetipo, `grantedBy: wrestler-dedication`. Il controllo dei duplicati di `qaFixtures.test.ts` copre anche i figli concessi: al massimo una per (talento, genitore, livello, choiceParentId), o quante sono le GrantItem del genitore che danno quel talento (Hellbreaker Dedication concede due Additional Lore: lo dichiarano i suoi dati, non una whitelist). Riga 30 corretta (vedi sopra).
2. **Q52 / Arcana of Iron**: l'app e' **corretta**, nessun bug. Regola (Battlecry!, Arcana of Iron, e description Foundry): «You become trained in advanced weapons. If you gain the Weapon Expertise class feature, your proficiency in martial and advanced weapons increases to expert». Il Mago ha il privilegio **Weapon Expertise** all'11° (Player Core, sezione Mago: «Weapon Expertise 11th … simple weapons and unarmed attacks → expert»; nei dati `classes/wizard.json` lo elenca con uuid `Weapon Expertise`, e `class-features/weapon-expertise.json` ha il caso «Witch, Wizard»). L'ipotesi `activeRules.ts:803-804` + `featProficiencies.ts:133-137` non sussiste: `getReachedClassFeatures` include `weapon-expertise` per il Mago L14 (verificato con una sonda: il predicato `feature:weapon-expertise` da' `pass`, non `conditional`). Il mio commento «a L14 il Mago le ha esperto» era vero ma ambiguo, e l'asserzione accettava `trained` o `expert`: ora asserisce `expert` a L14, `trained` esatto a L10 (prima dell'11°), `untrained` senza il talento. Nessuna modifica all'app, nessun `audit:effects` completo (non c'e' codice di app toccato); `featSlugOnly.audit` 4 ok.
3. **Q28**: `Harsh Judgement` aggiunto a `effective`.
4. **Q26, Q27, Q32, QFA-11**: asseriscono la presenza (una sola) del figlio concesso e il suo `grantedBy` (Titan Wrestler da Wrestler Dedication, Underwater Marauder da Marine Marauder Dedication, Additional Lore da Eagle Knight Dedication).
5. **Costruttore**: nel ramo senza base le concessioni si calcolano su un personaggio gia' con classe, stirpe, background e livello (non su `createEmptyCharacter()`), come nel ramo base. Le fixture non sono cambiate (nessun diff oltre a QFA-11).
6. **Durate** (vitest, `--maxWorkers=3`, un comando alla volta, 3 ripetizioni; i file sono quelli del comando, il «totale» e' il tempo complessivo dall'avvio all'ultimo file, raccolta dei file e avvio dei worker compresi, non la somma dei file):

| File | run 1 | run 2 | run 3 |
|---|---|---|---|
| `qaFixtures.test.ts` (834 test) | 6,3 s | 4,4 s | 8,4 s |
| `featPlanCache.recalc.test.ts` | 20,6 s | 15,4 s | 22,9 s |
| `printLayout` / `printPages` | 0,75 / 1,10 s | 0,69 / 0,94 s | 0,81 / 1,08 s |
| `printSheet` / `printSpellsPanelParity` | 0,10 / 0,24 s | 0,15 / 0,16 s | 0,16 / 0,19 s |
| `recalcIdempotent` / `PrintSheet.test.tsx` | 0,004 / 0,60 s | 0,004 / 0,46 s | 0,005 / 0,53 s |
| totale | 88,4 s | 70,0 s | 84,2 s |

La variazione tra ripetizioni (qaFixtures 4,4-8,4 s, totale 70-88 s) e' piu' grande della differenza con la misura del correttivo precedente (4,8 s e 74,4 s): il costo vero e' in `featPlanCache.recalc.test.ts` (15-23 s) che rilegge le fixture, non nelle fixture in se'. Una misura sulla base senza le mie fixture non e' stata fatta.

## Ripetizione finale

Dopo il correttivo: `qaFixtures.test.ts` 826 ok / 8 saltati; scansioni 885 ok / 8 saltati / 0 falliti; `tsc -b` e eslint puliti; `featSlugOnly.audit` 4 ok (l'audit completo era 250 ok prima del correttivo, che non tocca i file che scandisce); `check:delegato` verde.

## Lezione nuova

docs/lezioni/test-tipi-lint.md — fixture QA con concessioni: Dedizione del racket via `ensureEldritchTricksterDedication`, figlio concesso `source: 'bonus'` + `grantedBy`, niente talento già concesso da una specializzazione nello slot archetipo.
