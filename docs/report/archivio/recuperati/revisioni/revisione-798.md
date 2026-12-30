# Revisione della PR #798: lotto L4 del banco (schema dell'atteso, eccezioni a cricchetto)

Ramo `claude/cert-l4`, punta `39ae90329`, diff contro `7ce855543`. File: `src/certificazione/atteso.schema.ts` e `.test.ts`,
`eccezioni.json`, `eccezioni.test.ts` (più `docs/report/cert-l4.md`, letto per ultimo). Revisione in sola lettura.

## Esito

**Da correggere prima del merge: 0 alte, 3 medie, 6 basse, 1 cosmetica.** Lo schema accetta tutte le voci già unite e
rifiuta le forme sbagliate che i test dichiarano. Le medie sono tre punti in cui un errore realistico passa sia lo schema sia
i test di contenuto di #792: l'ho verificato eseguendo i test sulle tabelle guastate.

## Come ho verificato

- Ho copiato nello scratchpad `src/certificazione` della punta, collegando `node_modules` e `src/data/pf2e` del worktree con
  una junction. Le tabelle sono identiche a quelle della punta.
- Schema sulle tabelle vere (`node --experimental-strip-types`): `rogue`, `bard`, `comune` e i 5 file di talenti danno
  0 errori. `caricaAtteso()` restituisce 227 voci.
- `vitest run atteso.schema.test.ts eccezioni.test.ts`: 72 test su 72 verdi. `atteso.test.ts` e `talenti.test.ts` sulle
  tabelle intatte: 55 su 55 verdi.
- **Mutazioni eseguite davvero** (`mut.mjs` nello scratchpad). Per ogni guasto: lo applico al JSON, lancio `caricaAtteso()` e
  poi `vitest run atteso.test.ts talenti.test.ts`, infine ripristino. La colonna «contenuto» della sezione (1) viene da queste
  esecuzioni. Due guasti di controllo sono stati rossi nel contenuto (grado anticipato, `cap` 5), quindi i test leggono le
  tabelle modificate.
- Non ho eseguito `tsc` né lint.

## Rilievi

### Medie

**M1. La «prova positiva» di un'eccezione è una sottostringa qualsiasi del file (eccezioni.test.ts, `provaMancante`).**
Il controllo è `readFileSync(file).includes(prova.test)`. Quindi `test: "expect"` o `test: "it("` passa con qualunque file
di test esistente, e passa anche una frase scritta in un commento: il test del lotto stesso si appoggia a un commento
(`// voce finta per provare il cricchetto`). Non controlla nemmeno che sia il titolo di un test, che il test non sia
`.skip`/`.todo`, né che il file giri in una configurazione della suite.
Risposta alla domanda 2: con `NUMERO_VOCI` esatto non si alza il massimo senza aggiungere una voce, ma si possono aggiungere
insieme voce e numero con una prova finta, e la guardia resta verde.
Correzione: cercare il titolo come argomento di `it(`/`test(` (anche `it.each(...)(`), escludere `.skip`/`.todo` e vietare
`eccezioni.test.ts` come file di prova. Va aggiunto il caso: `prova.test: 'expect'` → mancante.

**M2. Il livello dei `forcedFeats` non è confrontato con niente (atteso.schema.ts, `rimandi`).**
Per i `forcedFeats` delle sottoclassi e degli archetipi di classe, `rimandi` passa a `validaRiferimenti` solo `{ slug, id }`:
il livello va perso. Ho provato `forcedFeats[0].level = 1` (Avenger) e `= 20` (Wellspring Mage): passano lo schema,
`atteso.test.ts` e `talenti.test.ts`.
Regola: «You must select Avenger Dedication / Wellspring Mage Dedication as your 2nd-level class feat»
(`class-features/avenger.json`, `wellspring-magic.json`), e le voci hanno livello 2.
Il report del delegato dice «ogni talento citato in una tabella di classe con la sua voce (stesso `_id` e livello)», ma per
i `forcedFeats` non è così.
Correzione: passare `level` (uguale al livello della voce, o almeno non inferiore) e, con `slot: "class"`, esigere
`gains.feats.class === 1` a quel livello.

**M3. I numeri delle scelte (`gains.choices[].count`) non sono legati ai numeri che ripetono.**
Ho provato sul 1° livello del bardo `1st-rank spells` da 2 a 3, `cantrips` da 5 a 6, e un `signature spells` da 1 a 2:
passano schema e contenuto. Eppure sulle tabelle vere valgono queste uguaglianze, verificate livello per livello:
- `1st-rank spells`.count = `gains.repertoire.count` del rango 1 al 1° livello;
- `cantrips`.count = `gains.repertoire.cantrips` = `state.cantrips`;
- la somma dei `signature spells` fino al livello N = `state.signatureSpells` al livello N;
- `10th-rank spells` = repertorio di 10° (questa sola è già in `atteso.test.ts`, Magnum Opus).

Fonte: Player Core .txt 7727-7729 («you learn two 1st-rank occult spells of your choice and five occult cantrips»). Anche il
`count` di `trainedSkills` (`"7+Int (Avenger 3+Int)"`) non è legato a `additionalBeforeInt` (7).
Sono le scelte che il banco dovrà far fare al costruttore: un numero sbagliato qui sposta l'atteso senza che nulla diventi
rosso. Sono invarianti interne alla tabella, cioè proprio il compito dichiarato di `invariantiClasse`.

### Basse

**B1. Un'eccezione superata diventa rossa solo se uno strato chiama `confrontaEccezioni` (domanda 2).** Oggi nessuno la
chiama: le uniche chiamate sono nei test. Una voce sotto un `controllo` che nessuno strato confronta resta per sempre, e il
file resta verde. Il delegato lo dichiara e lo rimanda a L11. Con 0 voci il buco è latente, ma la prima voce arriva in L5.
Proposta: `confrontaEccezioni` registra le coppie (controllo, classe) confrontate, e una verifica finale del banco esige che
ogni voce di `eccezioni.json` appartenga a una coppia confrontata. Da mettere in L5, non in L11.

**B2. La Conoscenza Bardica scritta in due modi (domanda 3): è un buco, piccolo.** `bard.json` scrive `bardic-lore`, che è
lo slug Foundry (`feats/class/bard/level-1/bardic-lore.json`, `path: system.skills.bardic-lore`). La voce del talento scrive
`lore:bardic`. Oggi le due forme sono coerenti, ma:
- la sottoclasse accetta qualunque `^[a-z]+-lore$` e la voce qualunque `^lore:[a-z-]+$`, e nessuno le lega;
- **eseguito**: `lore:bardc` nella voce passa schema e contenuto. `talenti.test` guarda solo `/^lore:./`, e la regola Foundry
  ha un `value` oggetto, quindi viene saltata (`talenti.test` «le abilità addestrate dalle regole»);
- L7 dovrà normalizzare due grafie della stessa abilità.

Proposta: una sola forma canonica nel contratto, oppure l'invariante «ogni `<x>-lore` in `subclasses[].trainedSkills.fixed`
ha un talento concesso dalla sottoclasse con `lore:<x>` nella voce».

**B3. `classFeatOptions` a un livello senza talento di classe passa ovunque (eseguito).** Lo schema segnala solo quando
manca, e `atteso.test` guarda solo i livelli con `feats.class`. Basta l'inverso: «di troppo» se `feats.class === 0`.

**B4. Valori di `base` e degli archetipi di classe che nessuno lega a una fonte (tutti eseguiti: passano schema e
contenuto).**
- `base.firstLevelBoosts.free = 3`: lo schema accetta da 1 a 6, ma la regola fissa 4 (Player Core .txt 2329-2332;
  12955-12957 per il Ladro, 7721-7722 per il Bardo). Basta `uno(4)`.
- `base.spellcasting.tradition = 'arcane'` e `ability = 'int'`: il Bardo è occulto e usa il Carisma (Player Core .txt 7729;
  `classes/bard.json` `keyAbility: cha`).
- `classArchetypes[].slotModifier.perRank = +1`: il valore vero è −1/−1 (`wellspring-magic.json`: «Reduce your number of
  spell slots of each spell rank by 1. Reduce the number of cantrips … by 1»).
- `subclasses[].trainedSkills.chooseOne = ['arcana','arcana']`: nessun controllo di doppioni né di contenuto.

Per alcuni il posto giusto è `atteso.test.ts`, fuori da questa PR. Li segnalo come errori realistici che lo schema lascia
passare.

**B5. Lo schema e `talenti.test.ts` usano vocabolari diversi per le stesse voci.**
- `STATISTICHE` dello schema contiene solo i 10 valori presenti oggi. `talenti.test` accetta 22 `SIMPLE_STATS` (`maxHP`,
  `ac`, `speed`, `initiative`, `attack`, `damage`, `bulk`, `resistance`, `maxBoundItems`…), più `skill:<x>` e le 15
  `proficiency:<x>`.
- `DIPENDE_DA` non ha `choice`, che `talenti.test` accetta.
- Per `trainedSkills.rank` lo schema accetta da 1 a 4, `talenti.test` esige 1.

Oggi i dati passano entrambi. Alla prossima classe, una voce valida per uno dei due può essere rossa per l'altro. Meglio un
solo vocabolario, esportato dallo schema.

**B6. Livello della scelta della divinità dell'Avenger libero (eseguito).** `subclasses[].choices[0].level = 5` passa
schema e contenuto. Il testo (`avenger.json`, «You must choose a deity to be a follower of») la lega alla scelta del racket,
cioè al 1° livello.

### Cosmetiche

**C1. Un'interpretazione con indice singolo è rossa per sbaglio.** In `raggiunge`, `levels[3].state.slots` viene trattato
come filtro per slug e dà «non porta a nulla» (eseguito). Sono ammessi solo `[]` e `[n..m]`. Sbaglia dalla parte sicura.
Basta un commento sul formato, oppure accettare `^\d+$` come indice.

## (1) Lo schema accetta le voci vere e rifiuta quelle sbagliate? Quali errori realistici passano?

Accetta tutte le voci di `atteso/**`: 0 errori. Tutti i guasti dei test (24 di classe, 5 di comune, 9 di talenti,
11 di riferimenti, 9 di eccezioni) sono rossi con il percorso giusto. Guasti realistici, tutti eseguiti:

| Guasto | Schema | Contenuto (#792), eseguito |
|---|---|---|
| `forcedFeats.level` 1 (Avenger) o 20 (Wellspring) | passa | **passa** → M2 |
| `1st-rank spells` 2→3, `cantrips` 5→6, `signature spells` 1→2 | passa | **passa** → M3 |
| `lore:bardc` nella voce di Bardic Lore | passa | **passa** → B2 |
| `classFeatOptions` a un livello senza talento di classe | passa | **passa** → B3 |
| `firstLevelBoosts.free` 3, `tradition` arcane, `ability` int, `slotModifier` +1, `chooseOne` ripetuto | passa | **passa** → B4 |
| divinità dell'Avenger al 5° | passa | **passa** → B6 |
| grado anticipato di un livello (`ranks.unarmed` del ladro al 4°: 1→2, resta monotono) | passa | rosso |
| `cap` della Riserva 5 in una voce | passa | rosso (`talenti.test` «tetto di 3») |
| riga aggiunta `reaction` al posto di `action` (reach-spell) | passa | rosso (`talenti.test` «righe aggiunte») |

Gli altri guasti li ho provati solo sullo schema. Per il contenuto ho solo letto il test indicato, senza eseguirlo:
- `cantripRank` sbagliato o che scende, `signatureSpells` o `repertoireBeforeMuse` che scendono: passano lo schema, li
  copre `atteso.test` 461-472;
- specializzazione con maestro < esperto e `remaster > all`: passano lo schema, li coprono le uguaglianze di `atteso.test`;
- `requires.level` di una debilitazione sbagliato: passa lo schema, lo copre `atteso.test` 367-372;
- `maxSkillRank` 4 al 1° e slot di 10° al 1°: rossi nello schema (per «scende» al livello dopo).

## Vincoli che nascono da una regola (variante esaustiva, una riga per vincolo)

«Aperta» vuol dire che ho letto la fonte in questa revisione.

| Vincolo nello schema | Fonte | Aperta? | Esito |
|---|---|---|---|
| `level` 1-20, 20 righe in ordine | Player Core, tabelle di avanzamento (.txt 7664-7670, 12890-12896) | sì | ok |
| grado 0-4, `rankValues` | Player Core .txt 30766-30772 (untrained…master; legendary nella riga successiva) | sì | ok |
| `classHP = hpPerLevel × livello` | Player Core .txt 2680-2686 e 7424-7428; `classes/rogue.json` e `bard.json`: `hp: 8` | sì | ok |
| `hpPerLevel` 6-12 | sanità, non regola (dichiarato dal delegato) | — | ok |
| talento per tipo 0-1 a livello, `skillIncreases` 0-1 | `classes/*.json`: il ladro ha `skillFeatLevels` 1-20 e `skillIncreaseLevels` 2-20, mai due nello stesso livello | sì | ok |
| `attributeBoosts` 0-4 | Player Core .txt 7721-7729 e 12955-12963 (4 al 1°, poi ogni 5 livelli) | sì | ok |
| `firstLevelBoosts.free` 1-6 | Player Core .txt 2329-2332: sempre 4 | sì | troppo largo → B4 |
| `maxSkillRank` 2-4 e non scende | Player Core .txt 13040-13043 e 7939-7943 (maestro al 7°, leggendario al 15°) | sì | ok |
| `focusPoints` e `focusPointsAtFirstLevel` 0-3 | Player Core .txt 7783 e 12127 («never hold more than 3») | sì | ok |
| delta `cap` 1-10 | il tetto di 3 lo impone solo `talenti.test` («tetto di 3», eseguito: rosso) | sì | largo ma coperto |
| `slots` 10 ranghi, 0-5, non scendono | tabella del Bardo; il 5 è un limite di sanità | in parte (la tabella completa la controlla `atteso.test`) | ok |
| `cantrips` 0-10 e non scende | Player Core .txt 7729 («five occult cantrips») | sì | ok |
| `cantripRank` 1-10 | metà del livello, controllato da `atteso.test` | no (letto solo il test) | ok |
| `sneakAttack` `Nd6`, non scende | `class-features/sneak-attack.json`: `faces 6`, numero 1/2/3/4 a 1/5/11/17 | sì | ok |
| `weaponSpecialization` 0-20 o null | `weapon-specialization.json`: 2/3/4 per grado | sì | ok (l'ordine fra soglie lo controlla solo il contenuto) |
| `saveUpgrades` vocabolario chiuso | regole `AdjustDegreeOfSuccess` (lette nel test, non nei JSON) | no | ok come forma |
| `repertoire` rango 1-10, numero 1-10 | Player Core .txt 7727-7729; repertorio della tabella | sì | ok |
| `choices.what` (`COSA_SI_SCEGLIE`), `from` (`DA_DOVE`) | vocabolario chiuso ricavato dai valori veri; contenuto solo per Magnum Opus e lo scambio | sì (dati) | forma ok, numeri non legati → M3 |
| `choices.count` `N+Int` | `classes/*.json` `trainedSkills.additional` 7 / 4 | sì | forma ok, non legato → M3 |
| `additionalBeforeInt` 0-10 | `classes/rogue.json` 7, `bard.json` 4 | sì | ok |
| `keyAbility` caratteristica | `classes/rogue.json` `dex`, `bard.json` `cha` | sì | ok |
| `spellcasting.tradition` 4 tradizioni, `ability` | Player Core .txt 7729 (occulto) | sì | forma ok, valore non legato → B4 |
| `grants.type` (`action`/`feat`/`focusSpell`/`repertoireSpell`), `rank` 0-10 | concessioni delle sottoclassi; tipo e rango coperti in parte da `atteso.test` (righe sulla musa) | no | ok come forma |
| `focus.classSpells.kind` (`focus spell`/`composition cantrip`) | `composition-spells` (coperto da `atteso.test` «incantesimi di focalizzazione di classe») | no | ok |
| `TIPI_RIGA` di `added` (action, reaction, freeAction, activity, …) | gli stessi 12 di `ADDED_TYPES` in `talenti.test`; costo dai dati (eseguito: rosso) | sì | ok |
| scelte dei talenti: `count` 1-40, `countByLevel` 1-20, `options` almeno 1 | forma; `options ≥ count` lo controlla solo `talenti.test` | sì | ok |
| `subclasses[].choices` (`deity`, count 1, `from: deities`) | `avenger.json` («You must choose a deity») | sì | forma ok, livello libero → B6 |
| `DIPENDE_DA` | vocabolario chiuso dai valori veri; `talenti.test` ha anche `choice` | sì | → B5 |
| `slotModifier` −3…3 | `wellspring-magic.json`: −1/−1 | sì | forma ok, valore non legato → B4 |
| `forcedFeats.level` (talento di classe del 2°) | `avenger.json`, `wellspring-magic.json` | sì | **non legato** → M2 |
| `classFeats.level` = livello della voce, `takenAt` ≥ livello della voce | voci dei talenti | sì | ok |
| `trainedSkills.rank` della voce 1-4 | il talento dà «addestrato»; `talenti.test` esige 1 | sì | largo ma coperto → B5 |
| delta `proficiency:*` 1-4, `cantrips/focusPoints/spellSlots` `+N` | scala dei gradi | sì | ok |
| debilitazioni: slug oppure `anyOf`, `racket` fra le sottoclassi | `debilitating-strike.json` (letto tramite `atteso.test` 374-380) | no | ok |
| `classFeatOptions` obbligatorio dove c'è un talento di classe | `classFeatLevels` (`classes/*.json`) | sì | ok; non vietato altrove → B3 |
| campi da incantatore a tutti i livelli o a nessuno | `system.spellcasting` (0 ladro, 1 bardo) | sì | ok |
| `eccezione.classe` rogue/bard, `controllo` chiuso | progetto del banco §2.1 | no (non letto per brief) | ok |

## Quale guasto lascerebbe verde ogni test

- «caricano senza errori e sono intere»: `forcedFeats.level` sbagliato (M2).
- «%s: quello che atteso.test non guarda»: `base.spellcasting.tradition` sbagliata (eseguito, B4). Il test guarda solo se il
  campo c'è.
- Guasti alle tabelle di classe (24 casi): un grado anticipato di un livello che resta monotono (eseguito: lo schema passa,
  solo `atteso.test` lo vede).
- «un tipo di radice sbagliato»: nessuno che conti.
- comune (5 casi): una `formula` sbagliata nel testo (solo «non vuoto»).
- talenti (9 casi): `lore:bardc` (eseguito, B2).
- Riferimenti (11 casi più «senza guasti»): livello dei `forcedFeats` (M2).
- «numero di voci»: nessuno, l'uguaglianza è esatta.
- «nessuna voce per una classe certificata»: `CERTIFICATE` non aggiornato quando una classe viene certificata.
- «ogni voce ha la sua prova positiva»: `prova.test: 'expect'` (M1).
- Forma di un'eccezione (9 casi): `voce` scritta diversa da come la produce il controllo. Diventa rossa solo se lo strato la
  confronta (B1).
- Cricchetto (4 casi): uno strato che non chiama `confrontaEccezioni` (B1).

## Report del delegato contro codice

- Dichiara «ogni talento citato … stesso `_id` e livello»: per i `forcedFeats` il livello manca (M2).
- Dichiara il limite delle eccezioni mai confrontate (B1) e la doppia grafia della Conoscenza (B2): coincide con quanto ho
  trovato.
- Non dice che la prova positiva è una sottostringa del file (M1), né che i numeri delle scelte non sono legati (M3).
- Fra i controlli «in più di atteso.test» elenca i «gradi»: in più ci sono solo la scala 0-4 e il fatto che non scendono.
  Un grado anticipato lo vede solo `atteso.test` (eseguito).
- Ha ragione a candidare `eccezioni.test.ts` per `test-guardie`: oggi gira solo nella suite principale (non è `.cert.test`).

## Da ricontrollare nel browser

Niente: la PR non tocca l'app.

## Non verificato

- `tsc -b` e lint sulla punta.
- Le righe «Aperta? no» della tabella dei vincoli: coperte da test di contenuto che ho letto ma non verificato contro la
  fonte.
- `docs/certificazione/prova-metodo.md` e il progetto del banco §2.1/§2.4: non letti, come chiede il brief.
