# Revisione PR #701 — `claude/fix-forme-talenti-2` (fe90e5ea3)

## Ricontrollo del delta (8266bcc1f)

Il delta da fe90e5ea3 sono due commit: 0ac01c23d e 8266bcc1f. La base è ancora 4a7592481. `merge-tree` è pulito con `lavoro/migliorie-6` e con la #698.

**Verdetto: approvabile, 0 alte, 0 medie, 0 basse.**

### B1: risolto
In `translations.ts` il blocco `PF2E.SpecificRule.AnimalShape.*` (righe 3935-3939) ora sta sopra il commento `// Mind Smith Dedication…`, e il commento è subito prima delle voci MindWeapon.

### Nome del talento: «Assumere Forma Animale»
- Il nome nuovo compare in tutti i posti dove serve:
  - `translations.ts`, con un commento che dice che va confermato con l'utente;
  - `featChoice.animalShapeForm` in `it.ts`;
  - la description di `OpSHTPkoZDrqR0Mq` in `feats.it.json`;
  - la fixture FT6, il suo costruttore e il test delle stringhe.
- La chiave inglese non è cambiata.
- Grep sul resto:
  - le due «*Forma Animale*» rimaste in `feats.it.json` (righe 6202 e 8254) sono l'incantesimo, in corsivo: vanno bene così;
  - l'etichetta `PF2E.SpecificRule.AnimalShape.AnimalForm` = «Forma Animale» è l'incantesimo scelto: va bene;
  - in `WerecreatureArchetypeModal` «Forma Animale» è la forma del licantropo, non il talento: va bene.
- Il termine è nuovo, quindi va nell'elenco dei termini da far approvare all'utente. Non blocca.

### Commit 0ac01c23d: ranghi di una forma che viene solo da un innato
`getBattleFormRankOptions`, ramo incantesimo, dopo i rami oggetto e talento: se `innateOnlyRanks` restituisce dei ranghi, la linguetta offre solo quelli ≥ del rango della forma.
- **Regola:** è giusta. Un innato si lancia al rango che dice la fonte; un trucchetto innato si intensifica alla metà del livello arrotondata per eccesso (Player Core, «Innate Spells»).
- **Rango di ogni innato:** `heightenedRank` della voce, altrimenti il rango dell'incantesimo. È lo stesso rango che usa la linguetta Innati: nome «(N)», `getInnateDamageRank`, `consumeArmedSpellshape` con `innateSpell.heightenedRank`. Quindi le due linguette dicono la stessa cosa.
  - `heightenedRank` arriva già risolto dal registro (`innateSpellSources.ts:295-308`), anche quello di `heightenedRankByLevel`. Per questo i ranghi dalla tabella per livello della #698 (Mortal Herald e simili) arriveranno giusti.
- **Un innato che è anche un trucchetto o un incantesimo di focalizzazione** prende `max`, cioè `maxCastableRank`, la metà del livello arrotondata per eccesso: è giusto.
- **«Solo innato»:** `allCharacterSpellIds` sul personaggio senza `innateSpells`.
  - Il registro degli innati non scrive niente in `grantedSpells` né in `knownSpells` (grep su `recalcSpells`), quindi un innato non sembra un incantesimo noto e il fix scatta davvero.
  - Un incantesimo anche noto, preparato, nel libro, di focalizzazione, `heightenedSpells` o concesso da un oggetto (`itemGrantedSpells`) offre ancora tutti i ranghi: è giusto, perché da quelle fonti si intensifica.
- **Casi limite:**
  - due innati a ranghi diversi danno l'unione dei ranghi, senza doppioni;
  - un innato sotto il rango della forma viene tolto dal filtro, quindi una variante di rango più alto non compare;
  - `innateSpells` si ricostruisce da zero a ogni ricalcolo, quindi la regola del builder sul livello vale;
  - il `!` su `character.spellcasting` è sicuro, perché se ci sono innati `spellcasting` esiste.
- **Test** (`battleFormInnateRanks.test.ts`): 5 casi che coprono senza rango, rango fisso, due fonti, anche noto, solo noto. Le attese sono giuste: Dragon Form ha rango 6, e a livello 14 si arriva al rango 7.
- **Da ricontrollare dopo l'unione con la #698**, come scrive anche il delegato: Stone Form, Shape of the Dragon e Phoenix's Flight devono offrire nella linguetta Forma lo stesso rango che mostra la linguetta Innati.

### Da ricontrollare nel browser (in più)
- Una scheda con una forma solo innata, una volta unita la #698: nel menu Rango della linguetta Forma c'è un solo valore, uguale al «(N)» della linguetta Innati.
- FT6 in italiano: il riquadro di scelta si intitola «Assumere Forma Animale: incantesimo di forma (scelta definitiva)» e il menu offre «Forma Animale».

### Comandi eseguiti (ricontrollo)
- `git fetch`, `git log`, `git show` dei due commit.
- Lettura di `battleFormTab.ts` (`getBattleFormRankOptions`, `maxCastableRank`, `knownNames`) e di `inventorArmor.ts` (`allCharacterSpellIds`).
- Grep su `heightenedRank`, `grantedSpells` e «Forma Animale».
- `merge-tree` con la base e con la #698.
- Nessun test lanciato.

---

- **Merge-base:** 4a7592481, uguale alla base attuale (contiene la #695 e la #697). `git merge-tree` con `origin/lavoro/migliorie-6` è pulito.
- **Con le PR aperte:** nessun conflitto di testo né con la #698 (`fix-innati-forme`) né con la #699 (`fix-blasonare-scudo`). C'è però un vincolo sull'ordine di unione con la #698: vedi «Ordine di unione».
- **Dimensioni:** 30 file. Il codice è circa 1000 righe di diff, letto tutto; più i test, le fixture e il report del delegato.

## Verdetto
**Da correggere: 0 alte, 0 medie, 1 bassa (B1, un commento fuori posto).**

Tutto il resto è in ordine:
- l'unione con #695 e #697;
- le cinque voci della PR;
- la scelta su Rampaging Form.

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — `translations.ts`: il blocco di Animal Shape separa il commento di Mind Smith dalle sue voci.**
- **Dove:** in `foundryOptionLabelTranslationsIt` (riga 3934 circa).
- **Ordine attuale:**
  1. il commento `// Mind Smith Dedication: shape and daily damage type of the mind weapon (Arma mentale)`;
  2. il commento `// Animal Shape: …`;
  3. le quattro voci `PF2E.SpecificRule.AnimalShape.*`;
  4. le voci `PF2E.SpecificRule.MindWeapon.*`.
- **Problema:** il commento di Mind Smith ora sta sopra le voci di Animal Shape.
- **Correzione:** spostare il blocco di Animal Shape prima del commento di Mind Smith.

## Unione con la #695 e la #697 (6ca5e7a36): nessuna modifica persa
Ho letto l'unione con `git show --remerge-diff`. Mostra solo i 5 file in conflitto; tutti gli altri file sono identici all'unione automatica.
- **`scripts/test-guardie.mjs`.** Sono registrate tutte e due le guardie: `battleFormFeatCoverage.test.ts` (#701) e `spellGrantingItemsForms.census.test.ts` (#697).
- **`BattleFormTab.tsx`**
  - **Attivazione:** `handleActivate` ha il blocco `needsRage` e `grantedBy` (#701). Ha anche `let next`, il `tempHp` dell'oggetto e il resto della #697.
  - **Riquadro dei PF temporanei:** il valore passa da `grantedTempHp(...)` della #697, la nota da `tempHpStacked` / `tempHpGranted` della #701.
  - **Pannello di attivazione:** sono presenti, nell'ordine:
    1. la riga «Da: … · Frequenza: …»;
    2. il pulsante del tiro dell'oggetto (#697);
    3. il pulsante Attiva, spento con `needsRage`;
    4. l'avviso «serve la Furia»;
    5. le note dell'oggetto (#697).
- **`i18n` en/it.** «Talento o retaggio» / «Feat or heritage» al posto di «Talento» / «Feat». Restano tutte le chiavi `battleForm.source.item`, `itemPick`, `itemConsumed`, `itemSpent`, `itemRoll`, `useFromTab` della #697.
- **`battleFormState.ts`**
  - **Opzioni:** ci sono sia `grantedBy` sia `tempHp`.
  - **PF temporanei:** `grants.some(g => g.ownStatistics) ? 0 : options.tempHp ?? battleFormTempHp(state)`.
    - Con statistiche proprie (Furia Animale) sono 0.
    - Altrimenti valgono quelli dell'oggetto (Bloodhammer Reserve) o quelli della forma, come nella #697.

## Le voci della PR, sulle description e sui manuali
- **Regola del tratto rage.** Player Core 2: «You must be raging to use abilities with the rage trait, and they end automatically when you stop raging». Da qui seguono tre comportamenti:
  - Attiva è spento fuori dalla Furia;
  - `stopRaging` chiude la forma prima di togliere i PF della Furia, e la fine dei 10 round passa da `stopRaging`;
  - il riposo lungo chiude solo la forma di furia (`isRageBattleForm` legge `grantedBy`).
- **Furia Animale** (description: «effects of the 3rd-rank animal form spell except you use your own statistics, temporary Hit Points, and unarmed attacks … retain the constant abilities of your gear … frog … 15 feet»):
  - **dati:** rango 3, variante dell'animale dell'istinto (lupo → Canide);
  - **cosa resta della forma:** CA propria sempre; niente abilità, Colpi o PF temporanei della forma; taglia, Velocità, sensi e tratti restano;
  - **nota della rana:** «lingua 4,5 m».

  Che le Velocità e i sensi restino a carico della forma è una lettura ragionevole di «statistics». Gli animali senza variante (formica, pipistrello, ecc.) li sceglie il giocatore: il testo non indica un ripiego. Sono decisioni dichiarate.
- **Trasformazione in Drago** (PC2, riga 5273): Forma di Drago di 6° rango, con:
  - CA e attacco propri sempre (`ownAc`, `ownAttack`);
  - il danno della Furia, dimezzato sugli agili; con la Furia Draconica è un addendo a parte, col tipo del soffio;
  - la CD di classe sul Soffio (`calculateClassDCWithConditions` con Forza);
  - i PF temporanei sommati a quelli presenti;
  - al 18° livello: volo +20 di stato, bonus ai danni +12 (sostituisce quello della forma, solo sui Colpi con dadi) e nota «+14» al Soffio;
  - drago limitato a `barbarianInstinctChoice.dragonType`;
  - frequenza PT10M dai dati.
- **PF sommati alla fine della forma** (`max(0, attuali − 10)`): i danni presi si contano prima sulla parte della Furia. Le regole non dicono da quale parte si scalano; è una decisione dichiarata, non la segnalo.
- **Animal Shape.**
  - La description dice «choose either aerial form, animal form, dinosaur form, or insect form; after you choose a form, you can't change the form».
  - Il codice aggiunge un ChoiceSet `animalShapeForm` in `FEAT_SUPPLEMENT_RULES`, e la `pick` sulle quattro voci.
  - Senza scelta restano offerte tutte e quattro le famiglie: in modalità builder è corretto, e i test del lotto 1 restano validi.
  - Etichette: EN «Animal Shape: form spell (permanent choice)», IT con i nomi degli incantesimi di `spells.it.json`.
- **Volpe dei kitsune.** Dark Fields ed Earthly Wilds dicono entrambe «Your alternate form is a fox, which has the statistics of 1st-rank Pest Form». Il codice dà la Forma di Parassita di 1° rango, senza scadenza (Cambiare Forma). Gli altri retaggi non lo dicono e restano fuori.
- **Frequenza nella linguetta.** È un promemoria senza contatore. Viene da:
  - `system.frequency` del talento, con `featFrequencyOverride`;
  - per Rampaging Form da `FEAT_FREQUENCY_FROM_TEXT` («Once per day»), perché nei dati Foundry manca;
  - per un innato col nome della forma da `itemFrequency` o dagli usi al giorno.
- **Fonte salvata (`grantedBy`).**
  - Ci sono 4 punti d'aggancio: selezione, stato, `sanitizeBattleFormState` (conserva il campo e anche `tempHpStacked`) e `featGrantsFor(…, grantedBy)`. Grazie a quest'ultimo Rat Form e Critter Shape non si confondono.
  - Gli stati salvati prima, senza il campo, mostrano ancora «Talento».
- **Modalità builder.** `activeFeatGrants` ora scorre `getEffectiveFeats`, che esclude i talenti sopra il livello: le regole del builder restano rispettate.
- **Ciclo di import.** `battleFormEnd.ts` è un modulo foglia: importa solo il tipo e `featBattleForms`. `battleFormState` lo riesporta, quindi i chiamanti non cambiano.

## Rampaging Form senza errata: giusto
- **Il testo è sbagliato.** La description di `feat-effects/effect-rampaging-form.json` non corrisponde al talento: parla di «living ice» nella versione di fuoco e indica Velocità 30 e Fauci 2d8.
- **Le regole invece sono giuste.** La regola `BattleForm` coincide con il talento («canine form of 5th-rank Animal Form and 7th-rank Fiery Body»):
  - CA 18 + livello, 20 PF temporanei;
  - Fauci +18, 4d8+7, portata 15;
  - Velocità terrestre e di volo 40;
  - immunità al fuoco, resistenza alla precisione, debolezza a freddo e acqua.
- **Il testo non compare a schermo.** `battleForms.ts` lo legge in `def.description`, ma né la linguetta, né `battleFormView`, né la consultazione (Browse) lo usano: lo cercano solo gli audit. Rampaging Form non è nemmeno nella libreria degli effetti.
- **Conclusione:** un errata oggi non cambierebbe niente per l'utente. Se un giorno la linguetta mostrerà `def.description`, quel testo andrà corretto prima.

## Ordine di unione con la #698 (da sapere prima di unire)
- **Il conflitto.** Gli 11 esclusi `GRUPPO_4` della guardia nuova sono esattamente talenti che la #698 registra come innati:
  - Form of The Sea, Stone Form, Storm Form;
  - Merge with the Source, Form of the Beloved Mother;
  - Fey Influence, Fey Ascension;
  - Skeletal Transformation;
  - Shape of the Dragon, Shape of the Cloud Dragon;
  - Phoenix's Flight.
- **Cosa succede.** Fra le due PR non c'è conflitto di testo, ma appena sono unite entrambe la prova «nessun escluso è in realtà coperto» diventa rossa.
- **Cosa fare.** Chi unisce per secondo toglie le 11 voci da `ESCLUSI` in `battleFormFeatCoverage.test.ts`. Il delegato lo dichiara nel report.

## Fuori lista (non di questa PR)
- **Nome di Animal Shape.** In italiano il talento si chiama «Forma Animale» (`translations.ts`), come l'incantesimo Animal Form (`spells.it.json`). Il titolo del riquadro diventa quindi «Forma Animale: incantesimo di forma» con, fra le opzioni, «Forma Animale». Si legge, ma è ambiguo. Va deciso un nome diverso per il talento (termine nuovo: da chiedere).
- **True Shapeshifter.** Funzione mancante, che il delegato ha già segnalato: da assegnare.
- **`stopRaging`.** Toglie i PF della Furia solo se sono intatti. È un bug che c'era già, segnalato dal delegato.

## Da ricontrollare nel browser
- Le ricette 1-5 del report del delegato (FT1, FT3, FT6, FT7, FT8), a 1440 e 375, in IT ed EN. Punti in particolare:
  - **FT7:** Attiva spento fuori dalla Furia; con la Furia, CA propria e nessun Colpo della forma; alla fine della Furia la forma si chiude.
  - **FT8:** PF temporanei 22 → 32 → 22 terminando la forma; Furia Draconica +16 fuoco a parte sulle Fauci.
  - **Riposo lungo:** chiude la forma di furia e lascia le altre.
- Dopo l'unione con la #697: Bloodhammer Reserve ha ancora i suoi PF temporanei; il pulsante del tiro e le note dell'oggetto ci sono, insieme alla riga «Da: …».

## Comandi eseguiti
- `git fetch`, `git log --first-parent`, `git merge-base`.
- `git merge-tree` con la base, con la #698 e con la #699.
- `git show --remerge-diff 6ca5e7a36`.
- `git diff` del codice (1008 righe) e lettura del report del delegato.
- `git show` di `battleFormFeatCoverage.test.ts`, `featSlotUsage.getEffectiveFeats`, `effectiveFeatNames`, `translations.ts` (riga 3930 circa).
- Description di Animal Rage, Dragon Transformation, Animal Shape, Dark Fields Kitsune, Earthly Wilds Kitsune e Rampaging Form, più l'effetto di Rampaging Form, con uno script nello scratchpad.
- Player Core 2: tratto rage e Dragon Transformation.
- `git grep` su chi legge `description`, sui nomi IT e sul blocco delle traduzioni.
- Nessun test lanciato.
