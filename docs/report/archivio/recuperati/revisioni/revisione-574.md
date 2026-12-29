# Revisione PR #574: residui creature 4 (TS dei PNG, condizioni maiuscole)

Branch `claude/residui-creature-4`, punta `3f793ee95`, verso `lavoro/migliorie-6` (merge-base `cead6a986`). `git merge-tree` dà un merge pulito. Revisione in sola lettura, senza test.

**Esito: 0 alte, 0 medie, 4 basse.**

## Campione
- **Maiuscole nuove:** le ho lette tutte, 138 parole cambiate nei 33 file JSON, nel loro contesto (script word-diff nello scratchpad).
  - Sono tutte la condizione di gioco: «diventa Prosciugata 1», «finché è Spaventato», «la condizione Morente», «creature Afferrate o Trattenute», «Il necromante non è Prosciugato», «se viene Pietrificato».
  - Nessuna è caduta su un nome o su una frase comune. «Ferito», «Nascosto», «Prono» e «Invisibile» non sono stati toccati fuori dai contesti sicuri.
  - «la creatura che ha Afferrato o Trattenuto» (t14, t15, summon lotto-1) è un uso verbale, ma è già la forma prevalente nei testi: circa 30 «che ha Afferrato» contro circa 6 minuscole preesistenti. Quindi niente rilievo.
- **Minuscole lasciate:** 26 voci di `COMMON_USES` confrontate con l'inglese.
  - Sono usi comuni: «if spooked», «when frightened» per il velociraptor e il pitone, «sleeping or restrained subject», «paralyzed in awe», «held in place», «a quickened version», «the sensation of being slowly petrified», «so fatigued that they must lie down», «concealment» come posizione, «hidden or concealed treasure».
  - Le parti del corpo pietrificate del pipistrello pietroso restano minuscole e vanno bene.

## B1 (bassa): «pietracuore» convive con «Pietra del Cuore»
La PR usa «pietracuore» (`monsterTextIt.ts:458, 513`), in linea con:
- l'oggetto `Heartstone` = «Pietracuore» (`equipment.it.json:2504`);
- le descrizioni della megera notturna («noti come Pietracuore», «Balzo Etereo della sua Pietracuore»);
- la «pietracuore risucchiante» di Aslynn.

Restano però tre «Pietra del Cuore»:
- `creatures-bestiary-texts/lotto-2.it.json:7`: «-2 a tutti i tiri salvezza (se la Pietra del Cuore è perduta)». È la stessa frase che la nota nuova rende «(se la pietracuore va perduta)», quindi lo stesso testo compare in due forme.
- `equipment.it.json:4517`: «Skarja's Heartstone» = «Pietra del Cuore di Skarja». Accanto, la nota dei TS di Skarja dice ora «se Skarja non ha la sua pietracuore».
- `monsterRowsIt.ts:517`: `'from heartstone': 'dalla Pietra del Cuore'`.

Correzione: «Pietracuore» in tutte e tre, cioè «Pietracuore di Skarja», «dalla Pietracuore» e la stessa frase della nota in lotto-2:7.

## B2 (bassa): la nota «non-primal emotion effects» perde «tiri salvezza» e non combacia con l'altra traduzione
`monsterTextIt.ts:516-517`, `monsterRowsIt.test.ts:227`.

«+2 status to all non-primal emotion effects» diventa «+2 di stato a tutti gli effetti di emozione non primordiali»: in italiano sembra un bonus dato agli effetti. Lo stesso dato, scritto per intero nell'abilità, è già tradotto in `creatures-bestiary-texts/lotto-2.it.json:54`: «+2 di stato a tutti i tiri salvezza contro gli effetti di emozione non primevi». Lì però c'è «primevi», mentre il tratto/tradizione primal è «primordiale».

Correzione:
- nota: «+2 di stato ai tiri salvezza contro tutti gli effetti di emozione non primordiali», o la stessa forma di lotto-2:54;
- lotto-2:54: «primevi» → «primordiali».

## B3 (bassa): il pipistrello pietroso mescola maiuscola e minuscola per la pietrificazione parziale
`creatures-tranche-texts/l09.it.json:44` contro `:42`.

L'inglese dice «a creature that has been petrified, either partially or completely … Hardness of petrified creatures». La PR scrive «una creatura che è stata Pietrificata, in parte o del tutto … delle creature Pietrificate». Ma nella capacità gemella (:42) «viene parzialmente pietrificato» e le parti del corpo restano minuscole, perché la pietrificazione parziale non è la condizione Pietrificato. «Del tutto» lo è, «in parte» no: la frase copre entrambi.

Correzione: minuscola in :44, come in :42, con le due frasi in `COMMON_USES`. In alternativa, lasciare così e accettare l'incoerenza, che è minima.

## B4 (bassa): la lista chiusa toglie le frasi da tutti i file
`creatureConditionCase.test.ts:73-79`.

Ogni frase di `COMMON_USES` viene cancellata da ogni file in cui compare (`rest.split(phrase).join(' ')`), quante che siano le occorrenze. Un testo nuovo che usa la stessa frase come condizione passa senza segnalazione: per esempio «quando è spaventato, subisce…» in una capacità, o «diventa così affaticata da» in un effetto. Le stesse frasi sono già usate come usi comuni nelle descrizioni.

Il rischio è basso, perché le frasi sono lunghe 2-4 parole, ma la lista non è chiusa del tutto. La #575 ha risolto lo stesso problema con i conteggi.

Correzione: lista `frase → numero di occorrenze` (o `file → frasi`), con `toEqual` sui conteggi. Così sia una nuova occorrenza sia una tolta rendono rosso il test.

## Controllato senza rilievi
- **Lista chiusa dei residui** (`monsterRowsItScan.test.ts`): ridotta a 5 pezzi, tutti davvero dati rotti («# arrows», «HP #», «Immunities aging», «composite shortbow», «disease» staccato).
  - Le frasi dei PNG di Skarja ora si traducono con frasi fisse e regex ancorate (`^…$`), quindi non toccano altro.
  - «i fallimenti critici contro le malattie diventano fallimenti» è corretta.
- **Test del Dreshkan:** controlla la frase intera con le maiuscole e gli articoli aggiunti («il sanguinamento, gli effetti di morte, le malattie, Condannato… e Nauseato»).
- **«Infiacchito»:** al posto di «indebolito» in lotto-1, come nel glossario (enfeebled).
- **Regex del test:**
  - sono a solo minuscolo, quindi le maiuscole non vengono contate;
  - le parole ambigue sono controllate solo dopo «diventa», «condizione» e «contro» o prima di un numero, come dichiarato;
  - c'è il controllo dei vecchi usi che non compaiono più, e il numero minimo di file è maggiore di 100.

## Non verificato
Nessun test eseguito. Ho confrontato con l'inglese le minuscole del campione, non tutte le voci di `COMMON_USES`, che sono circa 120.
