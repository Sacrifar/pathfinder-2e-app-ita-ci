# Revisione 772-d: ricontrollo della PR #772 (punta `d17c4f002`)

Diff letto: `9bdc2a4eb..d17c4f002`, due commit (`5d803c4c5` e `d17c4f002`), nessuna unione. Le parti nuove o cambiate:
- `characterWithoutEntry`, `characterBeforeHeritage` e `MAX_BASELINE_DEPTH = 2` in `recalcAbilitiesSkills.ts`;
- `run` e `SheetWithout` in `featSkillEffects.ts`, dove `notYet`, `ordered` ed `elsewhere` sono stati tolti;
- in `featPlanChoices.ts` e `featurePlanChoices.ts`, la base presa da queste due funzioni;
- `featChoiceDisplay.ts` e `FeatsPanel.tsx`, con la nota «non attiva»;
- i testi in `i18n` e la regola CSS `.feat-choice-off`.

Verifiche eseguite in due copie temporanee del ramo, alle punte `9bdc2a4eb` e `d17c4f002`, nella cartella temporanea della sessione. Un file di test per volta, `maxForks=2`; copie rimosse a fine lavoro.

1. **Confronto con la punta precedente**: le 73 Dedizioni con concessione curata (tutte quelle del dato) su 4 schede:
   - Guerriero 8 con Abadar;
   - Ladro 8 Accolito con Shelyn e scelta Artigianato, più una Lore Aggiuntiva al 6°;
   - Mago 10 con Shelyn senza scelta, più una Lore Aggiuntiva al 8°;
   - Doppia Classe Guerriero + Chierico con Abadar.

   Caselle del piano riempite, gradi letti a livello pieno e abbassando la scheda al 3°. Risultato: 584 risultati per punta, **0 differenze**, 0 errori, tempo uguale (11,7 s contro 11,2 s).
2. **Tre talenti allo stesso livello**, in tutti e 6 gli ordini. Scheda: Guerriero 14 con Archetipo libero, Commander Dedication al 2°; al 12° Officer's Expertise, Student of Perfection Dedication e Golden Legionnaire Dedication. Confronto delle stesse schede sulle due punte.
3. **Tempi**:
   - Guerriero 20 con 0, 4, 10 e 20 concessioni curate: ricalcolo e piano a memoria vuota, sulle due punte;
   - i 358 fixture QA, ricalcolo su entrambe le punte.
4. **Nota «non attiva»** sulle 438 schede del punto 1 (tre schede tipo), al livello pieno e al 3°.
5. **Test del ramo**: 12 file, 365 test verdi su 365:
   - `giaAddestratoPianoScheda`, `dedizioniLoreFisse`, `classDeitySkill`, `skillTrainingSorcererDedication.dom`;
   - `featSkillEffects`, `featSkillGrantWalk`, `featSkillGrantsArchetypeE2`, `grantedLoreLevel`;
   - `commanderDedication`, `skillTrainingSlots`, `bloodlineSkills`, `featChoiceDisplay`.

## Esito

**Esito aggiornato dopo la discussione con Gemini (sezione in fondo): 0 alte, 1 media, 5 basse, 1 cosmetica.** C2 è ritirata: il caso c'è, ed è il punto 2 di Gemini.

Il primo esito era 0 alte, 0 medie, 0 basse, 2 cosmetiche. Il medio G2A e il basso G1 della 772-c sono chiusi (B807, B806), con le mie due schede ora nei test.

### C1 (cosmetica): il costo cresce col quadrato delle concessioni curate

Ogni talento con concessione curata ricalcola le abilità della scheda senza di lui. Dentro quel calcolo, ogni altro talento curato ne fa un altro. Quindi, con n concessioni, un ricalcolo fa circa n² ricalcoli delle abilità. Il piano aggiunge un livello: lo fa per ogni talento con la base.

Guerriero 20 con Archetipo libero (mediana di 5 ricalcoli; piano a memoria vuota, mediana di 3):

| Concessioni curate | Ricalcolo prima | Ricalcolo dopo | Piano prima | Piano dopo |
| --- | --- | --- | --- | --- |
| 0 | 17 ms | 12 ms | 0 ms | 0 ms |
| 4 | 12 ms | 12 ms | 35 ms | 34 ms |
| 10 | 18 ms | 34 ms | 149 ms | 122 ms |
| 20 | 17 ms | 95 ms | 224 ms | 693 ms |

Con le schede vere non si nota: sui 358 fixture QA il totale passa da 6,9 s a 7,6 s, nel rumore. Il delegato dichiara 19 ms con 8 concessioni, coerente con queste misure.

Venti concessioni curate su una sola scheda non sono realistiche, ma 10 lo sono (Archetipo libero al 20° con Dedizioni e talenti di archetipo). Due risparmi semplici, se servono:
1. Chiamare `without` solo per le concessioni che leggono un grado: passi `already`, `whenAll`, `whenAny`, `upgrade`, `raise`, `granted`. Un passo `trained` semplice non ne ha bisogno.
2. Calcolare `beforeHeritage` una volta per ricalcolo. Oggi lo rifà ogni scheda «senza talento», con lo stesso input, perché `characterBeforeHeritage` svuota i talenti.

Non blocca.

### C2 (cosmetica, dichiarata): il piano arriva un livello più a fondo della scheda

Per giudicare un talento, la scheda costruisce la scheda senza di lui al primo livello di annidamento e lo ripete per un secondo; oltre, vale l'ordine dell'elenco. Il piano ricalcola tutto il personaggio, e quindi scende di un livello in più.

Non ho trovato schede in cui la differenza conti:
- con i tre talenti allo stesso livello (scheda 2 delle verifiche), in tutti e 6 gli ordini il piano mostra la casella sotto Officer's Expertise e la scelta vale (grado 1);
- sulla punta precedente, in 3 ordini su 6 la scelta di Officer's Expertise non valeva (grado 0);
- la prova del delegato (`giaAddestratoPianoScheda`) confronta piano e scheda sulle 47 schede di collaudo con concessioni curate.

Per arrivare a un caso servono quattro talenti dello stesso livello che si leggono a vicenda: due Dedizioni, oppure Doppia Classe più Archetipo libero più un talento di abilità con concessione curata su una Lore fissa, che nei dati non esiste.

## Schede che reggono, funzione per funzione

**`characterWithoutEntry`**
- Riconosce il talento per identità dell'oggetto (`feats.indexOf(entry)`). `getActiveFeats` filtra senza copiare, quindi nella scheda l'oggetto è lo stesso, e nel piano `entry` è l'elemento di `character.feats`.
- Talenti di livello più alto: tolti, perché la base è al livello del talento. Aumenti: prima del livello (dopo, per Magical Knowledge). Stylish Tricks e strumenti del Thaumaturge: alla stessa soglia.
- Livello abbassato: un talento sopra il livello è inattivo e non viene giudicato. Sul confronto al 3°: 0 differenze.
- Doppia Classe: la base tiene la seconda classe. Scheda V4: 0 differenze; la prova di Student of Perfection in Doppia Classe è verde.
- Talento senza `_id` (B809): gli id sono `[id, rawId]` e il filtro richiede `f.grantedBy` non vuoto, quindi i talenti scelti dal giocatore restano.
- `gone` (B810): toglie anche i talenti successivi dello stesso livello che chiedono «già addestrato» sulla stessa abilità con nome fisso. Esclude `@deitySkill`, `@ownSkill`, `whenAny` e `whenAll` (dichiarato). Lion Blade e Twilight Talon allo stesso livello: una sola sostitutiva, sotto il secondo (test verde).

**Ricorsione**
- La profondità è limitata: `without` e `beforeHeritage` esistono solo con `depth < 2`.
- `beforeHeritage` ricalcola una scheda senza talenti e senza retaggio, quindi non chiama a sua volta né `without` né `beforeHeritage`.
- Nessuna ricorsione infinita possibile.

**Schede che non usano le Lore**
- Chierico e Campione con Abadar o Shelyn, Stregone, Oracolo, Druido, Strega, Evocatore, Pistolero, Doppia Classe: gli stessi gradi della punta precedente (confronto del punto 1).

**Piano e scheda**
- G1 (Lore Aggiuntiva spostata sopra Officer's Expertise) e G2A (Officer's Expertise e Student of Perfection allo stesso livello, nei due ordini): sono test del ramo, verdi.

**Nota «non attiva»**
- 438 schede con scelte fatte dal piano, al livello pieno e al 3°: nessuna scelta valida segnata «non attiva».
- 47 fixture: lo stesso controllo, nella prova del delegato.
- Il testo esiste in IT e in EN. L'attenuazione c'è solo nella lista dei talenti (`FeatsPanel`); altrove resta il testo «…, non attiva».

## Report del delegato e registro

- Le tabelle (Gemini 1, 2A, 2B, 3; C1) e la nota «Limite» corrispondono al codice.
- Il costo dichiarato è coerente con le mie misure. La mancanza di una misura «prima» per il piano è colmata dalla tabella di C1.
- Righe B806-B810: 803 in tutto.
- Righe 17-19 «da ricontrollare nel browser»: coerenti con il comportamento provato.

## Da ricontrollare nel browser

- Riga 17 del delegato: a 1440 e 375, in IT ed EN, che la scelta «non attiva» si legga attenuata e con la nota, e che non sposti la riga del talento.

## Discussione con Gemini

Ogni punto è provato con lo stesso file di test (`probeG`), copiato in due copie temporanee del ramo, a `d17c4f002` e a `9bdc2a4eb`. Copie rimosse a fine lavoro.

| Punto | Gemini | Io | Accordo |
| --- | --- | --- | --- |
| 1A | media | bassa, regressione | sul difetto sì, sulla gravità no |
| 1B | media | bassa, preesistente | sul difetto sì, sulla gravità no |
| 2 | media | media, regressione | sì |
| 3 | media | bassa | sul difetto sì, sulla gravità no |
| 4 | bassa | bassa, regressione nel codice | sì |
| 5 | bassa | bassa | sì |

### 1A. Ha ragione Gemini sul difetto; gravità bassa, non media

Scheda: Guerriero 2 con Archetipo libero, Commander Dedication (casella di classe) e Student of Perfection Dedication (casella dell'archetipo), entrambe al 2°, nei due ordini. Ho fatto la scelta nella casella sostitutiva di Commander.

| Punta | Ordine | Warfare Lore | Lore scelta |
| --- | --- | --- | --- |
| `d17c4f002` | Commander prima | esperto | addestrata |
| `d17c4f002` | Student prima | esperto | addestrata |
| `9bdc2a4eb` | Commander prima | esperto | non addestrata |
| `9bdc2a4eb` | Student prima | addestrato | addestrata |

- Sulla punta nuova ognuno vede l'altro, e la scheda dà sia esperto sia la Lore gratuita: è il doppio vantaggio che B810 vuole evitare.
- La causa è quella di Gemini: `askedSkills` conta solo i passi `already` con nome fisso; il passo `up` di Student non entra in `gone`.
- Sulla punta precedente ne arrivava uno solo, quindi è una regressione su questa scheda.

Gravità: la scheda viola le regole. Player Core 2: «once you take a dedication feat, you can't select a different dedication feat until you complete your dedication by taking two other feats». Quindi due Dedizioni allo stesso livello non sono mai legali, con o senza Archetipo libero o Doppia Classe.

La nota di Gemini dice che la scheda è possibile «come la scheda del 12°» del revisore. Non è così: quella scheda (G2A della 772-c) univa Officer's Expertise, un talento di classe non Dedizione, a Student of Perfection Dedication, ed era legale.

La stessa coppia legale regge anche sulla punta nuova. Student, al grado esperto, non aggiunge nulla, e Officer's dà la sostitutiva: un vantaggio a testa, in tutti e 6 gli ordini della prova a tre talenti.

Resta bassa e non cosmetica perché B810 corregge proprio un caso fuori regola dello stesso tipo, e il rimedio è economico: in `askedSkills` contare anche i passi `upgrade` e quelli dinamici risolti (`@…`).

### 1B. Ha ragione Gemini nel codice; gravità bassa, preesistente

Scheda: Guerriero 2 con Archetipo libero, Druid Dedication e Sorcerer Dedication con stirpe elementale (Natura), al 2°, nei due ordini. Ho riempito le caselle del piano con la prima opzione.

- Su **entrambe** le punte compaiono due caselle sostitutive, una per Dedizione: le scelte salvate sono `[ordine, Acrobatics]` e `[elemental, Acrobatics]`.
- Non è una regressione: `9bdc2a4eb` dava lo stesso.
- È ancora una scheda con due Dedizioni allo stesso livello, fuori regola come la 1A.

Il rimedio della 1A copre anche questo caso, se `askedSkills` risolve `@bloodlineSkill0` e `@witchPatronSkill`.

### 2. Ha ragione Gemini: media, regressione. La mia C2 era sbagliata

Scheda di Gemini: Guerriero 6. Ho provato anche una versione con livelli legali: Guerriero 12 con Archetipo libero.

- Lion Blade Dedication al 2°, sostitutiva salvata Warfare Lore;
- Additional Lore (Espionage) al 4°;
- Commander Dedication al 6°, sostitutiva salvata Dueling Lore;
- Aldori Duelist Dedication al 10°, sostitutiva salvata Fishing Lore.

I talenti d'archetipo in mezzo, che servono alla legalità, non toccano i gradi. Ho provato anche le varianti 4°/6°.

| Punta | Fishing Lore sulla scheda | Casella sotto Aldori | Lista dei talenti |
| --- | --- | --- | --- |
| `d17c4f002` | addestrata | nessuna | «Fishing Lore, not active» |
| `9bdc2a4eb` | non addestrata | nessuna | «Fishing Lore» |

La scheda dà una Lore gratuita che il piano non offre, e la lista dei talenti la dice «non attiva».

La catena è quella descritta da Gemini:
1. A profondità 2, la scheda senza Commander, dentro la scheda senza Aldori, non ha più `without`.
2. Lì Lion Blade legge `list`, che contiene già la copia di Espionage dell'Additional Lore del 4°, e applica Warfare.
3. Così Commander vede Warfare e applica Dueling, e Aldori vede Dueling e applica Fishing.

Bastano tre Dedizioni in fila, ciascuna con una sostitutiva salvata, su una scheda legale. Le sostitutive salvate che non valgono più capitano spostando una Additional Lore. La mia C2 diceva che servivano quattro talenti dello stesso livello: era un errore, per questo la ritiro.

### 3. Ha ragione Gemini sul difetto; gravità bassa, non media

Scheda: Guerriero 4, Lion Blade Dedication al 2° con sostitutiva salvata Fishing Lore e senza Espionage altrove. In italiano:

| Caso | Etichetta |
| --- | --- |
| scelta non attiva | `["Inganno", "Fishing Lore, non attiva"]` |
| scelta attiva (con Additional Lore Espionage al 2°) | `["Inganno", "Conoscenza (Pesca)"]` |

Senza casella, `fallbackFeatChoiceLabel` cerca `loreSubtypeTranslations['Fishing Lore']`, mentre la chiave è `Fishing`. Su `9bdc2a4eb` la stessa scelta compariva come «Fishing Lore», quindi il nome non tradotto c'era già; la nota «non attiva» è nuova.

Gravità bassa: è un testo in inglese dentro una nota attenuata della lista dei talenti, e i gradi sono giusti. Il rimedio è `getLoreNameIt`, più un'asserzione sul nome nel test di `dedizioniLoreFisse.test.ts`.

### 4. Ha ragione Gemini nel codice: bassa, regressione nel codice, effetto non visibile nella mia prova

`run(heritageGrant, …, before && { build: character, skills: before })` passa la scheda al livello pieno. `buildWalkContext` prende `level: character.level`, e `afterRank` dà subito il grado di `after: [[5, 'expert']]`. Sulla punta precedente la chiamata usava il 1°.

Prova: Lorekeeper Shisk con scelte Fishing Lore e Arcana e un aumento ad Arcana al 3°, al livello 8 e al livello 4. Le due punte danno gli stessi gradi (Arcana esperto, Fishing esperto all'8°). L'effetto si vede solo con un talento del 2°-4° che chieda «almeno esperto» su quell'abilità, e non ne ho trovati.

Rimedio: `build: characterBeforeHeritage(character)`, come fa già il piano in `featurePlanChoices.ts`.

### 5. Ha ragione Gemini: bassa

Summoner Dedication con eidolon elementale: le scelte salvate sono `["elemental", ""]`, e `parseFeatChoices` conta 2 scelte proprie (l'eidolon e la tradizione del drago).

Con una sostitutiva salvata al secondo posto (`["elemental", "Fishing Lore"]`) e senza casella, la scheda non la applica (Fishing non addestrata), ma la lista la mostra come «Fishing Lore», senza nota. È solo un'etichetta: la scelta non attiva non viene attenuata.

## Esito aggiornato

**0 alte, 1 media, 5 basse, 1 cosmetica.**

| Rilievo | Gravità | Punto di Gemini | Regressione rispetto a `9bdc2a4eb` |
| --- | --- | --- | --- |
| Catena di tre Dedizioni con sostitutive salvate | media | 2 | sì |
| `askedSkills` non conta `up` | bassa | 1A | sì, su scheda fuori regola |
| `askedSkills` non conta i passi dinamici | bassa | 1B | no, preesistente, su scheda fuori regola |
| Lore non tradotta nella nota «non attiva» | bassa | 3 | sì, la nota è nuova |
| Retaggio giudicato al livello pieno | bassa | 4 | sì, nel codice |
| Summoner: sostitutiva non attiva senza nota | bassa | 5 | sì, la nota è nuova |
| Costo quadratico (C1) | cosmetica | — | — |

C2 è ritirata e assorbita dal punto 2.
