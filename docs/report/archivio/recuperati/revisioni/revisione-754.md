# Revisione PR #754: nomi italiani delle condizioni, parentesi «e/o», refuso posion

## Ricontrollo alla punta 0da7d3f72

**Esito: approvabile dopo 2 basse** (B1 qui sotto, ancora aperta, più B2). 0 bloccanti, 0 alte, 0 medie; C1 resta come nota.

### Il commit nuovo (0da7d3f72)
- In `rollAtomWordsIt.ts`, `SITUATION_ROW_NAMES_IT` va in fondo a `WORDS`, quindi il nome approvato della riga vince sempre. Le 22 voci che ripetevano quell'atomo con un'altra resa sono state tolte da `SLUG_WORDS`, e il controllo delle sovrapposizioni ora dà zero: lo spread non copre nessuna resa già approvata.
- `rollAtomRowNames.test.ts` controlla le 49 chiavi di `SITUATION_ROW_NAMES_IT`. La condizione deve finire con il nome della riga: l'etichetta del tipo, come «Tuo effetto: …», resta davanti.
- `target:mark:champions-extra-damage` diventa «Danni Extra del Campione», come la riga `self:effect:champions-extra-damage`.

### Altri casi uguali: scansione di tutte le righe vere
Per controllare che non restino altri casi ho rifatto, in una copia temporanea della punta nello scratchpad, la stessa ricerca della guardia `situationalRowNames.test.ts`: più di 5000 schede di prova e 475 righe reali del pannello. Per ogni riga ho confrontato il suo nome con la condizione dello stesso atomo.

Risultato:
- 4 righe danno una resa diversa per la stessa cosa (B2).
- Gli altri 46 casi non sono difetti:
  - gli interruttori delle armi «oggetto – attivazione», dove la condizione prende apposta solo l'attivazione (`weaponSwitchActivationName`);
  - atomi interruttore che non compaiono mai come condizione. Quel confronto dà testo inglese, ma la guardia `rollAtomEnglish`, che legge le condizioni vere, è verde.

Ho controllato anche gli altri nomi di talenti, privilegi e retaggi in `SLUG_WORDS` contro `translations.ts` e `classFeatureNamesIt.ts`; corrispondono:
- Fiale Avanzate (Lanciabombe), Scoperta di Campo Superiore (Chirurgo), Benefattore Draconico, Forza di Otto Legioni;
- Goblin Stomaco di Ferro, Goblin Denti Affilati, Seme della Fame, Strumento del Direttore, Famiglia Litigiosa;
- Uno con gli Spiriti, Mistero Vario.
- Furia Spirituale e Furia Lignea sono coerenti con Istinto dello Spirito e Istinto Ligneo.

### B2 (bassa): quattro righe hanno un nome e la loro condizione un altro
| atomo | riga del pannello | condizione | fonte |
|---|---|---|---|
| `expanded-buckler` | Scudo di Virgulto | brocchiere espanso | `rollAtomWordsItSlugs.ts` (questa PR) |
| `unexpected-strike` | Marchio della Testa Fessa | Colpo Inaspettato | `rollAtomWordsItSlugs.ts` (questa PR) |
| `playing-conductors-instrument` | Strumento in uso | Strumento del Direttore in uso | `rollAtomWordsItSlugs.ts` (questa PR) |
| `has-sarangay-head-gem` | Gemma della Fronte | hai la gemma frontale dei sarangay | `rollAtomWordsIt.ts:118` (preesistente) |

- **Scenario:** è lo stesso caso dei 22 corretti nel commit, sfuggito perché il test nuovo legge solo le chiavi di `SITUATION_ROW_NAMES_IT`.
  - `has-sarangay-head-gem` compare davvero come condizione: è nei predicati di Warding Jewel, Deflecting Jewel e Convocation of Earth and Moon. Chi ha la Gemma della Fronte vede la riga con un nome e la condizione con un altro.
  - Gli altri tre nomi della PR non sono più verificabili come condizione, se l'interruttore li toglie; l'incoerenza resta però latente.
- **Fix consigliato:**
  - Per i tre oggetti, la forma già usata per le armi in `ROLL_OPTION_NAME` (`rollOptionToggleName.ts`): «Scudo di Virgulto – Brocchiere Espanso», «Marchio della Testa Fessa – Colpo Inaspettato». Così la riga dice oggetto e attivazione, e la condizione ne prende la seconda parte da sola.
  - Per `playing-conductors-instrument` e `has-sarangay-head-gem`, la resa della riga anche nella condizione.
  - Poi estendere `rollAtomRowNames.test.ts` a tutte le righe vere, con l'eccezione «oggetto – attivazione». Candidato strumento: la scansione dello scratchpad è un copia-incolla della guardia `situationalRowNames.test.ts`, che costruisce già l'elenco delle righe, più il confronto: si può aggiungere lì come secondo `it`, senza un'altra passata su 5000 schede.

### B1 ancora aperta
In `origin/claude/fix-condizioni-nomi` c'è ancora `'hp-percent': 'Punti Ferita ridotti'` (`rollAtomWordsItSlugs.ts:262`).

---

## Prima revisione (punta baed12d3f)

Punta `baed12d3f`, ramo `claude/fix-condizioni-nomi`, diff contro `origin/lavoro/migliorie-6`: 16 file, +698 −95. Report del delegato: `docs/report/fix-condizioni-nomi.md`.

**Esito: approvabile dopo 1 bassa** (0 bloccanti, 0 alte, 0 medie, 1 bassa, 1 cosmetica).

## Rilievi

### B1 (bassa): «hp-percent» diventa «Punti Ferita ridotti» e perde la soglia

- **Dove:** `src/utils/rollAtomWordsItSlugs.ts:281` (`'hp-percent': 'Punti Ferita ridotti'`). La causa sta in `src/utils/rollAtomTree.ts:33-38`: un `lte`/`lt` su `hp-percent` diventa l'atomo nudo `hp-percent`, e il 50 o il 25 si perde.
- **Scenario:** la riga compare solo quando `facts.hpPercent` è indefinito, cioè prima che il massimo dei PF sia noto (`activeRules.ts:909`): è un caso raro.
  - Ravening's Desperation ha due righe: +1 sotto il 50% e un altro +1 sotto il 25%. In italiano tutte e due dicono «solo se: Punti Ferita ridotti», quindi non si capisce quale spuntare.
  - Lo stesso vale per Desperate Wrath (≤ 50%), Petrified Skin (< 50%) e Bloodsoaked Dash (≤ 50%).
  - In inglese era già «Hp Percent»: il buco non nasce con questa PR, ma il nome nuovo lo rende definitivo.
- **Fix consigliato:** in `rollAtomTree`, per `lte`/`lt` su `hp-percent`, produrre un atomo con la soglia (come già si fa per `target:within:N`), per esempio `hp-percent:lte:50` / `hp-percent:lt:25`. Poi un'etichetta in `rollAtomLabel` con la sua chiave nei due dizionari: «Punti Ferita al 50% o meno» / «sotto il 25%», e in inglese «HP at or below 50%». Il test va su Ravening's Desperation: le due righe devono avere testi diversi.

### C1 (cosmetica): il report dice «in inglese 0 cambiamenti», ma le condizioni miste cambiano anche in inglese

- **Dove:** `docs/report/fix-condizioni-nomi.md:39` e `:44`.
- Il confronto su 1805 condizioni vale per i **nomi**: `SLUG_WORDS` si legge solo con `language === 'it'` (`rollAtomLabel.ts:150`). Le condizioni miste e/o invece ora si scrivono con le parentesi anche in inglese: Kanchil diventa «(Lie or Sense Motive) and …», come vuole il test `r6SoloSeOr` e come ha deciso il coordinatore.
- Non è un difetto: va solo precisato nel report, per chi fa il QA in inglese.

## Verificato

### Nomi
È stato controllato un campione largo: tutta la tabella «Decisioni» e tutto `rollAtomWordsItSlugs.ts`. I nomi sono stati confrontati con `translations.ts`, `src/data/i18n/*.json`, `GLOSSARIO-IT.md` e l'indice dei nomi approvati.

- **Oggetti**, tutti identici a `equipment.it.json`:
  - Sigillo del Domatore, Stella Fiammeggiante, Clessidra Funesta, Bobina a Scossa;
  - Maniglia Fantasmagorica, Lingua di Demone Sottaceto, Corno di Demone Lucidato;
  - Cristallo di Brina, Zanna Sanguigna, Tonico Lenitivo, Magnetite Spinosa;
  - Triade di Spine, Geode della Trinità, Stendardo Ardente, Stendardo del Furfante, Stendardo delle Fatture;
  - Tatuaggio Protettivo (Diavolo), Appoggi per le Mani Cornuti, Bracciale del Medico;
  - Flauto Sinuoso, Randello del Cappellano, Occhiali dell'Alchimista, Cresta di Drago;
  - Mirino Senza Stelle, Specchio del Vuoto, Stufato del Servitore, Scapolare degli Scudi.
  - Elisir di Vita «Supremo» è coerente con gli altri «(True)».
- **Incantesimi, talenti e azioni**, identici ai dati italiani:
  - Carica Improvvisa, Escogitare uno Stratagemma, Imposizione delle Mani, Raffica di Artigli;
  - Mistero Vario, Spruzzo di Stelle, Blasonare l'Energia (nome di riga);
  - Danza dell'Intercessione, Finalizzatore Illimitato, Cascata Arcana, Morsi dello Sciame;
  - Dono Stagionale, Fiamme Funebri, Giardino della Morte, Ruggito del Drago;
  - Budino Nero, Melma Grigia, Gelatina Ocra, Verme delle Caverne, Pienamente Alato, Conoscenza Esoterica.
  - Aspetto della Potenza/Rapidità/Intuito corrisponde a `spells.it.json` di Spirito della Bestia.
- **Glossario:**
  - Disarmare, Intuire le Intenzioni, Ricordare Conoscenza, Vincolato dalla Maledizione;
  - penalità per attacchi multipli, grado di competenza, Prono;
  - Arma a Soffio (riga 292), Celeste Asceso (riga 245), Mutamento Mentale;
  - «A due mani d6…d12», come `traitLabel.ts:88` («A due mani»);
  - «copertura maggiore da prono», come `it.ts:6872-6873`;
  - «entro 9 m» (metri).
- **Background di Edgewatch**, coerenti con `translations.ts` e con il glossario (riga 404):
  - Guardia Portuale, Guardia Postale, Guardiano del Gettone, Guardia Erudita, Soli Insonni.
  - «Guardia del Porto» non compare più.
- **Significati controllati sui dati:**
  - `dance-of-intercession:1/2` = usi rimasti (`{item|frequency.value}`; 2 = un grado peggiore, 1 = due gradi peggiori), quindi «1 uso rimasto» / «2 usi rimasti» è giusto;
  - `action:pull` (Stivali Radice) = «Tirare»;
  - `unstable-state` (inventore) = «Funzione Instabile»;
  - `ascended-celestial-will` = «tiro due volte», come nella description;
  - `fey-form:elanax` è un refuso dello slug, ma l'etichetta «Elananx» è giusta.
- Nessuna chiave di `SLUG_WORDS` si sovrappone alle tabelle già esistenti di `rollAtomWordsIt.ts` (252 chiavi più quelle di `same()`), e nessuna è doppia. Lo spread in coda quindi non cambia nessuna resa già approvata.

### Albero e/o
- `group()` appiattisce i gruppi annidati con lo stesso connettivo. Per questo ogni gruppo interno ha il connettivo opposto a quello del genitore, e le parentesi a ogni livello interno sono sempre necessarie, mai di troppo. Il livello esterno resta senza parentesi.
- `pruneRollAtomTree` toglie le condizioni non mostrate. Un gruppo rimasto con un figlio solo lascia il posto al figlio, quindi niente «( )» né «(A)». Lo coprono i test «una condizione che non si mostra più».
- Se un atomo mostrato non sta nell'albero, il testo torna all'elenco con le virgole di prima: non si inventa una struttura.
- Il nome della riga si toglie solo dentro un «e», come prima.
- `rename = resolveRowAtom` allinea gli atomi dell'albero a quelli già risolti della riga.
- Tutti i lettori di `rollAtomsJoin`/`conditionsJoin` passano dal formattatore e non confrontano il valore con 'or'/'and': i tre pannelli, `PersistentStrikeButtons`, `battleFormRollModifiers`, `weaponOwnRules`. Il tipo `RollAtomsJoin` è propagato.
- La baseline di `situationalNoChange` cambia di una sola voce (Cercare entro 9 m e nascosto o non individuato), per effetto della decisione.

### Refusi
- **posion:** `fixChrysanthemumPoison` cambia solo l'elemento `item:trait:posion` del predicato, e l'unico dato che lo contiene è il Leshy Crisantemo (FlatModifier sui TS, circostanza +1). Il resto della regola resta com'è.
  - Viene chiamata da `fixKnownHeritageRuleTypes`, che il caricatore usa per tutti i retaggi (`pf2e-loader.ts:1422`).
  - Il test `fixKnownTypos` legge il retaggio caricato. Il predicato diventa `item:trait:poison`, che corrisponde al testo «saving throws against poison».
- **contruct:** era già corretto. Stonebane in `errataSystem.ts:1676-1683` e il test `r4K16a.test.ts:77`.
- `UNTRANSLATED_ATOMS` resta con i soli due refusi grezzi. Hanno senso: il controllo legge i dati grezzi, e un nome italiano nasconderebbe il refuso se la correzione saltasse.

### Inglese in IT
- I due auto-test di `rollAtomEnglish` ora usano atomi inventati `zz-…`, con la stessa logica: il test non è stato indebolito.

## Fuori da questa PR (preesistenti, solo segnalati)
- `equipment.it.json`: «Bile del Drago di Salamoia» e «Scaglia di Drago Salmastro» usano due nomi per lo stesso drago (Brine). La PR usa «drago di Salamoia».
- Già nel report del delegato: lo slug `item:slug:falling-star` contro l'incantesimo `falling-stars` (L'Onda Oscillante), e i titoli di alcuni interruttori ancora in inglese.

## Non verificato
- Nessuna prova nel browser e nessuna suite: per mandato sono stati letti solo diff, codice, test e dati.

---

## Ricontrollo finale alla punta 98bb41229 (diff da 0da7d3f72)

Commit: 0e66d7397, 6a08baea1, 37da8d690, 98bb41229.

**Esito: approvabile.** 0 bloccanti, 0 alte, 0 medie, 0 basse, 1 cosmetica (C2). B1 e B2 della revisione precedente sono chiuse.

### B1, soglia dei Punti Ferita: chiusa
- `hpThresholdAtom(op, value)` (`rollAtomTree.ts:18`) trasforma `{lt|lte|gt|gte: ['hp-percent', N]}` nell'atomo `hp-percent:<op>:<N>`.
- La usano tutti e tre i lettori di condizioni:
  - `rollAtomTree`, quindi anche `collectRollAtoms`;
  - `predicateConditions` in `weaponOwnRules.ts:126`;
  - `rollAtomsOf` in `adjustModifierRules.ts:228`, cioè le spunte della finestra di tiro.
  - Non ne esistono altri: `:within:` si crea solo in `rollAtomTree`.
- Dati: ho scansionato tutte le regole con `hp-percent` (equipaggiamento, talenti, effetti). Le forme presenti sono 4:
  - `lte 50`: Desperate Wrath, Bloodsoaked Dash;
  - `lt 50`: Heroes' Call, Petrified Skin, Ravening's Desperation, Strike True;
  - `lt 25`: Ravening's Desperation, Strike True;
  - `gte 25`: Strike True.
  - Sempre con `'hp-percent'` primo e un numero secondo: nessuna forma sfugge.
- Testi:

  | operatore | IT | EN |
  |---|---|---|
  | `lt` | «Punti Ferita sotto il N%» | «Hit Points below N%» |
  | `lte` | «al N% o meno» | «at N% or lower» |
  | `gt` | «sopra il N%» | «above N%» |
  | `gte` | «almeno al N%» | «at N% or higher» |

  Corretti e distinti tra loro. Le due righe di Ravening's Desperation ora si leggono diverse (test `rollAtomHpThreshold.test.ts`, anche nella finestra a PF massimi ignoti).
- Il calcolo non cambia: `activeRules.ts:1290` legge ancora il predicato, non l'atomo. Nessuna baseline o known contiene `hp-percent`. La parola `'hp-percent': 'Punti Ferita ridotti'` resta solo per l'atomo nudo, che i dati non usano più.

### B2, le 4 righe: chiusa
- Scudo di Virgulto e Marchio della Testa Fessa hanno la forma «oggetto – attivazione» in `ROLL_OPTION_NAME`:

  | | IT | EN |
  |---|---|---|
  | Scudo di Virgulto | «Scudo di Virgulto – Brocchiere Espanso» | «Sapling Shield - Expanded Buckler» |
  | Marchio della Testa Fessa | «Marchio della Testa Fessa – Colpo Inaspettato» | «Cleft Head Marking - Unexpected Strike» |

  - I nomi degli oggetti coincidono con `equipment.it.json`, senza il grado.
  - «Colpo Inaspettato» è il nome dell'attivazione nella description italiana.
  - Lo Scudo di Virgulto non ha un'attivazione con nome («Activate 1 (concentrate)»): «Brocchiere Espanso» viene dall'opzione Foundry `expanded-buckler` e c'era già prima, in minuscolo, come condizione.
  - Le voci tolte da `ITEMS` fanno sì che la condizione «solo se» prenda l'attivazione (`weaponSwitchActivationName`).
- `playing-conductors-instrument`: la condizione è «strumento in uso», come la riga e come `playing`.
- `has-sarangay-head-gem`: la condizione è «Gemma della Fronte», come la riga.

### La guardia nuova (`situationalRowNames.test.ts`): solida per lo scopo, con limiti noti
- Su ogni riga del pannello costruita dalle schede di prova, se l'atomo è anche una condizione mostrata da qualche regola (`collectRollConditions`: dati più regole scritte nel codice), la condizione italiana deve:
  - finire con il nome della riga, maiuscole a parte;
  - oppure essere l'attivazione di un nome «oggetto – attivazione».
- L'eccezione `terrain:dreamlands` è una sola, esatta e motivata: la riga è «Nelle Terre dei Sogni», la condizione «Terreno: Terre dei Sogni».
- `arrayContaining(['has-sarangay-head-gem', 'terrain:moonlight'])` impedisce che il filtro si svuoti senza che nessuno se ne accorga.
- Limiti: non sono difetti delle correzioni, li segnalo perché il coordinatore sappia cosa la guardia non vede.
  1. Il confronto con `endsWith` è largo: una condizione «X della Fronte» passerebbe contro una riga «Fronte». Serve per i prefissi delle condizioni («Terreno: …»), quindi si può aggirare solo con un nome che sia suffisso dell'altro.
  2. Controlla solo l'italiano: una differenza solo inglese passerebbe.
  3. Vede solo le righe che le schede di prova fanno comparire: una fonte senza scheda di prova resta fuori. Il test vicino «ogni riga ha un nome italiano» ha lo stesso limite.
- Non serve cambiarla ora.

### Le attese cambiate: decisioni, non verde forzato
- `rollOptionToggleName.test.ts`: «Scudo di Virgulto» diventa «Scudo di Virgulto – Brocchiere Espanso» (EN «Sapling Shield - Expanded Buckler»). È la forma «oggetto – attivazione» scelta per B2. Il commento la richiama e la regola «nome dell'oggetto senza il grado» resta provata (Bacchetta dell'Ampliamento, nome dell'oggetto senza grado).
- `rollAtomLabelWords.test.ts`: «hai la gemma frontale dei sarangay» diventa «Gemma della Fronte». È il fix consigliato da me nel ricontrollo precedente (riga e condizione con lo stesso nome).
- `rollAtomEnglish.test.ts`: solo il raccolto spostato in `rollAtomConditions.testhelper.ts`, condiviso con la guardia. Nessuna `expect` tolta.
- In più `rollAtomRowNames.test.ts` prova «Implemento impugnato: Lanterna / Arma».

### Drago «di Salamoia»: corretto
- «Brine Dragon Scale» diventa «Scaglia di Drago di Salamoia», come vuole `GLOSSARIO-IT.md:283` («di Salamoia»).
- Le due descrizioni sono allineate: «draghi di salamoia», e nella tabella della scaglia della gola «Acido: Nero, di salamoia*, rame».
- Nel codice non resta nessun «drago salmastro».

### «Equipped»: già corretto sulla base
- 9db3affba (QA n264) è antenato di 0da7d3f72.
- `formatRollAtom` (`rollAtomLabel.ts:126,143-147`) scrive «Implemento impugnato: <nome>» (EN «Implement held: …») per `implement:<id>:equipped`, `shield-implement:equipped` e `weapon-implement:equipped`, con il nome dell'implemento da `getImplementName`.
- La punta lo conserva e lo prova (`rollAtomRowNames.test.ts`).

### C2 (cosmetica)
`rollAtomLabel.ts:139`: `const key =within[1] …` senza spazio dopo `=`, introdotto dal diff. Il lint del repo probabilmente non lo segnala.

### Non verificato
Nessuna suite e niente browser: la CI la fa girare il coordinatore.
