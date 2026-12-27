# Revisione PR #768: aumenti di abilità e concessioni dei talenti in ordine di livello

- **Punta:** d56abbb92, ramo `claude/fix-ordine-aumenti-abilita`.
- **Diff:** contro `origin/lavoro/migliorie-6`, con base comune d5eaf91ed (la #766 è già unita).
- **Report del delegato:** `docs/report/fix-ordine-aumenti-abilita.md`.

## Esito
**Approvabile dopo 1 bassa (B1, con decisione).** 0 bloccanti, 0 alte, 0 medie, 1 cosmetica.

## 1. L'ordine nello stesso livello: lo sceglie il giocatore
- **Cosa dicono le regole:** Player Core, «Leveling Up», p. 29 (.txt riga circa 2720): «You can perform the steps in the leveling-up process in whichever order you want». L'esempio è un aumento di attributo dello stesso livello, preso prima di un talento che lo richiede. Quindi l'ordine **non è fisso**: lo sceglie il giocatore. AoN riporta la stessa frase nella pagina «Leveling Up»; non l'ho riaperta.
- **Fra livelli diversi l'ordine invece è fisso:** un aumento del 3° avviene al 3° e un talento del 10° al 10°. Questa è la correzione vera della PR (Provocatore, Xun, Maestria dell'Ufficiale), e lì non c'è niente da scegliere.

**Prima il talento o prima l'aumento? Quale ordine conviene al giocatore**
- **Concessione semplice** («diventi esperto in X», senza «se già»):
  - prima il talento: X sale con il talento, poi l'aumento lo alza ancora (entro il limite del livello);
  - prima l'aumento: il talento non aggiunge niente.
  - Prima il talento è sempre uguale o migliore.
- **Concessione con «se già»** («esperto in X; se lo eri già, un'altra abilità»):
  - prima il talento: X diventa esperto, e l'aumento può alzare X o un'altra abilità Y;
  - prima l'aumento: X diventa esperto, e il talento dà la scelta in più Z.
  - Il giocatore ottiene lo stesso valore spostando l'aumento su un'altra abilità, perché quasi tutte le scelte in più valgono un grado (addestrato in un'altra abilità; esperto in un'altra Conoscenza già addestrata), come un aumento.
- **Unica eccezione:** una scelta in più che vale **due** gradi, come «expert in a skill of your choice» della Dedizione del Provocatore quando era già esperto in tutte e tre le abilità. Lì l'aumento prima del talento rende un grado in più. Il caso è molto stretto: Provocatore al 10° con un aumento allo stesso livello, cioè solo il Ladro o l'Investigatore, e solo se è già esperto in Intrattenere, Acrobazia e Atletica.
- **Le scelte sotto il talento** (`requireUntrained`, `baselineRank`): ora il piano le calcola senza l'aumento dello stesso livello. Un'abilità addestrata dall'aumento di quel livello si può ancora scegliere come «non addestrata», e nel ricalcolo il talento viene prima e l'aumento la alza dopo. È coerente e non toglie opzioni utili. I prerequisiti per scegliere un talento non passano da qui, quindi l'esempio del manuale (aumento e poi talento che lo richiede) non cambia.

**Cosa consiglio:** tenere «prima il talento» come regola unica e non aggiungere un interruttore per livello. Fra i due ordini è quello che dà al giocatore il grado più alto, tranne l'eccezione stretta qui sopra, che non vale un'interfaccia. Va scritto nelle note: «nello stesso livello l'app applica il talento prima dell'aumento; il manuale lascia scegliere, e questo è l'ordine più favorevole». Se un giorno serve, si può aggiungere un caso apposito solo per il Provocatore.

## 2. Le fixture cambiate sono giuste
- **QFA-27 (Sapere Bardico esperto):** la description dice «If you have legendary proficiency in Occultism, you gain expert proficiency in Bardic Lore». Il bardo di 18° con aumenti su Occultismo al 3°, 7° e 15° è leggendario, quindi Sapere Bardico esperto è giusto. Prima valeva addestrato perché il Sapere si calcolava prima degli aumenti. Il test copre il 14° (addestrato) e il 15° (esperto).
- **Q19b:** cambia solo l'ordine di tre Saperi nell'elenco, i gradi sono uguali. È l'effetto del nuovo ordine in cui vengono creati. Non è un errore, ma in QA quell'elenco può comparire in un altro ordine.

## 3. Altre schede tipiche che scendono senza motivo
- **Il delegato** ha ricalcolato tutte le fixture prima e dopo: cambia solo QFA-27, e sale. Io non ho rifatto il confronto per questa PR; quello della #766 (353 fixture) l'ho fatto io, con 0 differenze.
- **Quando una scheda scende:** solo se ha un aumento a un livello ≥ 7 speso su X, prima di un talento di livello **più alto** che dà un grado su X senza una scelta in più. È esattamente il caso che le regole vietano, quindi non scende mai senza motivo.
- **I casi più comuni** sono sicuri:
  - un'abilità di classe aumentata e poi un talento che dà lo stesso grado con «se già»: prende la scelta in più, già prima della PR (#766);
  - un aumento speso dopo il talento: sale come prima (c'è il test).
- **Nota del deploy:** va scritta come dice il report.

## 4. Codice
- **Il giro per livello in `applyFeatSkillGrants`:** al livello L vengono le concessioni curate dei talenti di L, poi le regole di grado (`ActiveEffectLike`) di L, poi `spend` (gli aumenti di L: normali, Custom, del taumaturgo, dello spadaccino). I limiti per livello degli aumenti (esperto fino al 6°, maestro dal 7°, leggendario dal 15°) restano.
- **Addestramenti di un livello successivo:** `trainedAt` nasconde a un talento più basso le abilità addestrate più tardi (Intelligenza, porta cinetica, divinità della Dedizione del Chierico o del Campione). Una concessione che le alza toglie il segno. È corretto.
- **Piano e scheda:** il piano usa lo stesso confine (`before(slotLevel)`), quindi il caso del Ladro di 12° chiede un Sapere solo se la scheda lo applica (c'è il test).
- **Pulizia:** `withIncreases` e `withIncreasesBefore` sono stati tolti; il registro passa da `featLevelReaders` 1 a 2 con il motivo scritto.
- **Registro:** aggiunti B763 e B764. Ho ricontato: 764 righe con ID unici, fonte 320/285/65/50/44, audit 70/24/670, 10 aperte. Coincide con la testa, e nessun altro ramo usa quei numeri.

## B1 (bassa, decisione): un aumento su un Sapere che un talento successivo crea vale un grado in più
- **Dove:** `recalcAbilitiesSkills.ts`, coda `pending`, e il test «un aumento su un sapere che un talento successivo crea resta valido».
- **Scenario:** un aumento al 3° su Conoscenza (Ingegneria), che però arriva dalla Dedizione del Demolitore al 6°. La coda tiene l'aumento e lo applica quando il Sapere compare, quindi al 6° Conoscenza (Ingegneria) è **esperto**.
- **Le regole:** al 3° l'aumento addestra un'abilità nuova (un aumento può farlo, e un Sapere conta). Al 6° la Dedizione trova il Sapere già addestrato. Il risultato giusto è **addestrato**, più l'eventuale scelta «se già» del talento. Per arrivare a esperto serve un altro aumento.
- **Gravità:** è lo stesso errore che la PR corregge altrove (un aumento precedente che si somma a una concessione successiva). Non è una regressione, perché prima della PR dava lo stesso risultato. È raro e riguarda un grado.
- **Decisione:**
  - (a) consigliata: l'aumento su un Sapere che non c'è ancora lo crea addestrato al suo livello (il nome finisce con «Lore»), e il talento dopo lo vede «già addestrato»;
  - (b) tenerlo così come scelta voluta («il giocatore intendeva alzare il Sapere del talento») e scriverlo nel report.
- **Da controllare insieme:** il menu dell'aumento del 3° oggi probabilmente elenca i Saperi della scheda al livello attuale, compresi quelli dei talenti futuri. Va deciso insieme ad (a).

## C1 (cosmetica)
In `featSkillEffects.ts`, riga 21, due import sono finiti sulla stessa riga: `...from './featSkillGrantWalk';import { buildSheetFacts, ...`. Basta andare a capo.

## Seguiti (non sono rilievi)
- Xun della Lega Dorata: «se eri già esperto, due altre abilità addestrate» non è modellato. Il delegato lo dichiara; va messo in lotto.
- Le vecchie scelte aggiuntive delle dedizioni (`additionalSkill`, `conditionalSkill_*`) valgono ancora a tutti i livelli: dichiarato.
- Brilliant Crafter e Operatic Adventurer: l'equivalenza è solo ragionata (gli scatti coincidono con 3, 7 e 15). Basterebbe un test a ogni scatto.

## Da ricontrollare nel browser
- Le quattro ricette del report.
- Q19b: l'elenco dei Saperi nel nuovo ordine (T2, T3, Società dei Pathfinder), a 1440 e a 375.

## Non verificato
- Niente suite, niente test delle guardie, niente audit e niente browser.
- Non ho rifatto il confronto delle fixture per questa PR: mi baso sul report e sui due file di fixture cambiati.
- Ho letto il diff, il Player Core p. 29 (.txt) e le description del Provocatore e di Sapere Bardico.
