# Aumenti di abilità e concessioni dei talenti in ordine di livello

Ramo `claude/fix-ordine-aumenti-abilita`, PR verso `lavoro/migliorie-6` (la #766 è già unita).

## Esito

Corretto. Il calcolo delle abilità va livello per livello: al livello L arrivano i gradi di quel livello (Intelligenza, porta cinetica, retaggio, scelte delle dedizioni), poi le concessioni e le regole di grado dei talenti di L, poi gli aumenti di L. Ogni talento legge i gradi del suo livello, e nessun aumento si somma sopra a un grado dato dopo.

**Regola unica nello stesso livello: prima il talento, poi l'aumento.** Il Player Core p. 29 lascia al giocatore l'ordine dei passi di un livello; la regola unica è una scelta di coerenza fra piano, menu dell'aumento e scheda, **non** dà sempre il grado più alto (per esempio la Dedizione del Provocatore di chi è già esperto in tutte e tre le abilità: con l'ordine inverso darebbe un grado in più). **Un'eccezione:** Magical Knowledge chiede un grado di partenza e si applica dopo gli aumenti del suo livello (e prima di quelli successivi), nel piano, nel menu e nella scheda.

## Rilievi della seconda revisione (35119c6f6)

| Rilievo | Esito |
| --- | --- |
| B1: piano dell'eredità con la base al livello attuale | Vero (test rosso). La base è ora il 1° livello, senza talenti né aumenti. |
| C1: commento «prima il talento» | Riscritto. |
| C2: ramo della divinità in `getFeatChoiceTrainings` | È codice morto oggi (nessuna dedizione ha la scelta `deity`). **Lasciato apposta**: `claude/fix-abilita-divinita-dedizioni` sta aggiungendo l'abilità della divinità e potrebbe usarlo. |
| Gemini 1: Xun nel piano, secondo menu vuoto | Vero (test rosso con `getCuratedGrantChoices`). Il numero di abilità ancora da salire si conta prima delle scelte: i menu oltre quel numero passano al ripiego. |
| Gemini 2: Magical Knowledge e aumento dello stesso livello | Vero (3 test rossi: piano, menu dell'aumento, aumento di un livello successivo). |
| Gemini 3: regole con soglia solo nel predicato | **Nessun caso nei dati**: nessuna regola di grado dei talenti ha `self:level` o `feat:` nel predicato (e gli Overdrive dell'Inventore non hanno predicato). Aggiunta la guardia in `skillIncreaseOrder.test.ts`, che diventa rossa quando comparirà. |
| Gemini 4: «Creare» nel titolo di un test | Corretto in «Artigianato». |

## Rilievi sul #768

| Rilievo | Esito |
| --- | --- |
| B1: l'aumento su una Conoscenza che un talento successivo crea | Fatto, opzione (a): l'aumento la crea al suo livello. |
| C1: due import su una riga | Fatto. |
| Seguito: Xun «se già esperto» | Fatto: offre le elencate ancora da salire, poi le altre abilità in cui si è addestrati. |
| Seguito: scatti di Brilliant Crafter e Operatic Adventurer | Test aggiunti: verdi già prima (controllo, non correzione). |
| Gemini 1: addestramenti di un livello successivo | Vero per Intelligenza e abilità in più delle dedizioni (visti rossi), e anche per l'Umano Esperto al 5°. **Falso per la divinità delle dedizioni**, vedi sotto. |
| Gemini 1: regole di grado al livello finale | Vero per Maestro di Sapere e Studi Duali (visti rossi). Per Acrobat non c'è un effetto osservabile. |
| Gemini 2: piano senza Trucchi Eleganti e Taumaturgo | Vero per i Trucchi Eleganti (test rosso). Per il Taumaturgo il piano non può differire (le quattro abilità sono già addestrate dalla classe), ma il menu dell'aumento del 9° mostrava già il suo aumento: corretto entrambi. |
| Gemini 3: `Math.min` e `Infinity` | **Non riproducibile**, vedi sotto. Il codice è comunque sparito e la guardia di `featLevelReaders` è tornata com'era (una lettura). |
| Gemini 5: nomi nei test | Fatto. |

**B1, l'esempio della revisione non regge per il Demolitore.** La sua description dice «You become trained in Engineering Lore or become an expert in it if you were already trained»: con l'aumento del 3° che la crea, al 6° il talento la porta a **esperto**, non resta addestrata. Il test del Demolitore controlla quindi addestrata al 5° ed esperta al 6°; il caso «resta addestrata» è provato con la Dedizione del Comandante (concessione semplice «addestrato»).

**Divinità delle dedizioni (Gemini 1 e 3).** `Cleric Dedication` non ha nessun `ChoiceSet` nel JSON e quelli di `Champion Dedication` sono `championDedication`, `attribute` e `cause`: `choices.deity` non viene mai letta. Provato con un test temporaneo: un Guerriero con `deityId` e l'una o l'altra dedizione non ha l'abilità della divinità. Quindi il caso di `Math.min` non si raggiunge. Vedi «Visto di passaggio».

**Menu dell'aumento (B1).** Elenca le abilità della scheda com'era prima di quell'aumento, al livello dell'aumento: le Conoscenze di talenti presi più avanti non ci sono (provato: al 3°, con il Demolitore al 6°, nessuna Conoscenza). Il caso di B1 nasce quindi da una fonte della Conoscenza tolta o cambiata dopo l'aumento (per esempio il background), o da una scheda già salvata.

## File cambiati e comportamento

- `recalcAbilitiesSkills.ts`: Intelligenza, porta cinetica e retaggio non si applicano più subito ma al loro livello (una Conoscenza nuova tiene il suo posto nell'elenco). Gli aumenti si spendono insieme ai talenti; un aumento su una Conoscenza che non c'è la crea. Conoscenza (Bardica) si calcola per ultima. Il menu dell'aumento non conta gli aumenti del Taumaturgo dello stesso livello o successivi.
- `featSkillEffects.ts`: giro per livello. Le regole che seguono il livello o i gradi (Conoscenze definite dalla regola, formule su `@actor`) si rileggono a ogni livello e dopo l'ultimo aumento; quelle «se già addestrato» una volta sola. `applyAdditionalSkillChoices` e `applyDeitySkillsFromDedications` sono diventate un solo elenco di addestramenti con il livello del talento.
- `featSkillGrantWalk.ts`: i gradi «al 5°/7°» restituiti a parte (`later`) e dati al loro livello; l'opzione «prima quelle da salire» vale anche per l'esperto.
- `featSkillGrants.ts`: Xun.
- `featPlanChoices.ts`: la scelta sotto un talento si calcola senza gli aumenti del suo stesso livello, Trucchi Eleganti e Taumaturgo compresi.
- `thaumaturgeImplement.ts`: `getThaumaturgicPicksBefore`.
- `magicalKnowledge.ts`: il talento si applica al suo livello, dopo gli aumenti di quel livello.
- `featurePlanChoices.ts`: la scelta dell'eredità si calcola al 1° livello, senza talenti né aumenti.
- Test: `skillIncreaseOrder.test.ts` (30 casi), `featLevelReaders.audit.test.ts` (conteggi: `featSkillEffects.ts` da 4 a 3, `recalcAbilitiesSkills.ts` di nuovo 1).

## Comandi eseguiti

- Casi nuovi visti rossi prima del codice: 11 (B1 ×2, Intelligenza, abilità in più, Umano Esperto, Maestro di Sapere, Studi Duali, Xun ×2, Trucchi Eleganti, menu del Taumaturgo).
- `skillIncreaseOrder`, `featSkillGrantWalk`, `qaFixtures`: verdi. **Nessuna fixture QA cambia in questo giro.**
- `featLevelReaders.audit.test.ts`: verde.
- `npx tsc -b` pulito; `npm run lint` 0 errori (60 avvisi preesistenti).
- File di test collegati (abilità, talenti, fixture): 99 con un rosso, corretto (`walkSkillGrant` restituiva `later` anche vuoto); poi altri 53 elencati, 52 eseguiti tutti verdi (`foundryCreatureToGMMonster` è fuori dalla suite principale).
- Menu dell'aumento, divinità delle due dedizioni e fonte della Conoscenza cambiata: provati con un test temporaneo, poi cancellato.
- Base con la #765 unita nel ramo, senza conflitti. Dopo l'unione: `tsc -b` pulito, lint 0 errori, 9 file mirati verdi (`qaFixtures` compreso).

Dopo la seconda revisione: 5 casi visti rossi (eredità, Xun nel piano, Magical Knowledge ×3); `skillIncreaseOrder`, `featSkillGrantWalk`, `incantatori.activeFeats`, `featLevelReaders`, `qaFixtures` verdi; altri 134 file di test di piano, concessioni e aumenti tutti verdi; `tsc -b` pulito, lint 0 errori. Nessuna fixture QA cambia.

## Ricontrollo (ecef9ae03): Xun, secondo menu

Il revisore ha visto il secondo menu riproporre l'abilità scelta nel primo. La causa era più larga: in `takePick` il contatore degli slot stava dentro `ctx.picks?.[…]` e senza scelte salvate (il piano) non avanzava. Tutti i menu di una concessione erano `grantPick_0`: scelta la prima abilità, il secondo mostrava lo stesso valore e la scheda ne alzava una sola. Vale per ogni concessione con due o più scelte (Old Soul, Xun…); la riga era così già sulla base (B770).

- Correzione: il contatore avanza sempre. Il filtro già presente nel piano toglie dal secondo menu la scelta del primo.
- Vale anche per le scelte dell'eredità nel piano (`heritage-grant-N`).
- Schede già salvate: la scheda legge le scelte per posizione, quindi restano tutte e due; anche il piano ora legge prima la posizione (`getFeatChoiceValue`), perché il vecchio nome della seconda scelta faceva comparire il suo valore nel primo menu (test).
- L'unico talento che la scheda legge per nome è la Dedizione dell'Evocatore: una scheda con `grantPick_0` in due posizioni ne perderebbe una (era già così). Il piano di oggi non offre quei menu; **non corretto**.
- Trovato di passaggio, **non corretto** (B771): nel piano la Dedizione dell'Evocatore non offre l'abilità a scelta per quelle dell'eidolon già addestrate, probabilmente perché la base del piano toglie il talento e con lui l'eidolon (causa dedotta dal codice). La Dedizione della Strega e del Pistolero usano lo stesso tipo di riferimento: non verificate. **Già in lavorazione nella #772** (con Strega e Pistolero); per i numeri: la #768 tiene B763-B771.
- Test: 2 casi visti rossi; 177 file di piano, concessioni, aumenti, scelte dei talenti e `qaFixtures` verdi; `tsc -b` pulito, lint 0 errori. Gli audit non leggono questi nomi (nessun `grantPick` in `src/audit`).

## Fixture QA cambiate (2, dal primo giro)

- `QFA-27-bardo-deep-lore-spento-L18`: Conoscenza (Bardica) da addestrato a **esperto**. Il Bardo è leggendario in Occultismo per gli aumenti (3°, 7°, 15°).
- `Q19b-investigatore-L9`: solo l'**ordine** delle Conoscenze nell'elenco; gradi uguali.

## Cosa NON è verificato

- Niente nel browser.
- Suite completa, audit, guardie e build: li fa la CI.
- Il costo: le regole di grado che crescono si rileggono a ogni livello e il piano ricalcola per ogni slot; non misurato (da guardare nel browser se il piano rallenta al 20°).
- Trucchi Eleganti nel piano: coperto solo dal test (serve un talento «se già» al 3° sull'abilità dello stile, che dall'interfaccia non si mette in quello slot).
- Acrobat, Fan Dancer, Twilight Speaker: rilette a ogni livello, senza un test proprio (stessa strada di Brilliant Crafter).
- Apparizioni dell'Animista, Conoscenza Aggiuntiva e Conoscenza di classe che crescono con il livello usano ancora il grado del livello attuale.

## Da ricontrollare nel browser

Tutte a 1440 e 375, IT ed EN. Scheda di un Guerriero salvo dove detto.

1. 10°, aumenti su Intrattenere al 3° e al 7°, talento Dedizione del Provocatore: Intrattenere è **esperto**. Aggiungendo un aumento all'11° diventa maestro.
2. 6°, Intimidazione aumentata al 3° e al 5°, Furtività addestrata, talento Favore dei Cavalieri Infernali (Hellknight Preferment) con «Furtività» scelta sotto il talento: Intimidazione e Furtività **esperte**.
3. Ladro 12° con Dedizione del Comandante (2°), Competenza dell'Ufficiale (12°) e aumento del 12° su Conoscenza (Guerra): **nessuna** richiesta di un'altra Conoscenza sotto il talento; Conoscenza (Guerra) maestro.
4. Bardo 18° con Conoscenza Bardica e Occultismo aumentato al 3°, 7° e 15°: Conoscenza (Bardica) **esperta**; al 14° addestrata.
5. Guerriero 5°, Inganno non addestrato. Nell'ordine: aumento di Intelligenza al 5° e Inganno come abilità in più di quel livello; poi aumento del 3° su Inganno. Inganno resta **addestrato**.
6. Guerriero 6°. Nell'ordine: background Stagnino; aumento del 3° su Conoscenza (Ingegneria) (nel menu passa da addestrata a esperta); cambio del background con uno senza quella Conoscenza (l'aumento resta); Dedizione del Demolitore al 6°. Portando il personaggio al 5°, Conoscenza (Ingegneria) è **addestrata**; al 6° è **esperta**.
7. Ladro 8°: Atletica, Inganno, Intimidire, Furtività e Società addestrate; aumenti dal 2° al 5° sulle prime quattro (esperte); Dedizione della Lega Aurea di Xun all'8°. Sotto il talento le due scelte non offrono nessuna delle quattro elencate, offrono Società.
8. Taumaturgo 9° con l'aumento in più del 9° (finestra del Taumaturgo) su Religione. Aprendo l'aumento normale del 9°, Religione risulta **addestrata** (si può portare a esperto), non già esperta.

9. Guerriero 4° con eredità Vishkanya Sangue Antico, Società non addestrata al 1° livello, aumento del 3° su Società: il riquadro dell'eredità **non** chiede un'abilità a scelta. Addestrando Società fra le abilità iniziali, invece, la chiede.
10. Ladro 8° con la Dedizione di Xun e Atletica, Inganno, Intimidire esperte (Furtività no), Società addestrata: nel piano il primo menu offre Furtività, il secondo le altre addestrate (non è vuoto). Scelta Furtività nel primo, il secondo resta da scegliere e non offre più Furtività; scelta Società, la scheda dà Furtività e Società esperte.
12. Guerriero 4° con eredità versatile Dhampir e Anima Antica (Old Soul, talento ancestrale di 1°) scelta dal piano: due menu distinti; scelta Arcano nel primo, il secondo è ancora vuoto e non offre Arcano; scelta Occultismo, la scheda dà Arcano e Occultismo addestrate.
11. Ladro 8° con la Dedizione del Taumaturgo e Conoscenza Magica (Magical Knowledge) scelta all'8° dal piano, Arcano e Natura addestrate, aumento dell'8° su Arcano: il talento offre Arcano in «da esperto a maestro» e non in «da addestrato a esperto»; scegliendo Arcano e Natura la scheda dà Arcano maestro e Natura esperta. Il menu dell'aumento dell'8° mostra Natura addestrata.

## Visto di passaggio

- **Funzione mancante:** la Dedizione del Chierico (e del Campione) non addestra l'abilità della divinità: non c'è la scelta della divinità nei dati, e `character.deityId` si legge solo per le classi.
- Studio Flessibile (Investigatore) addestra prima degli aumenti: un aumento sulla stessa abilità la porta a esperta finché dura la scelta.

## Decisioni

- A pari livello prima il talento, poi l'aumento (sopra).
- Un aumento su una Conoscenza che non è sulla scheda la crea: vale anche se la Conoscenza veniva da un background poi cambiato (prima la scelta restava senza effetto).
- Una scheda salvata può **scendere** di un grado dove aveva il grado in più: è la correzione.
- **Confermato dal coordinatore:** Magical Knowledge (Conoscenza Magica) si applica **dopo** gli aumenti del suo livello, eccezione a «prima il talento»: dà il grado più alto ed è quello che la scheda faceva già per l'aumento dello stesso livello. Alternativa: prima il talento anche qui (senza eccezione né `beforeIncreasesOf`); allora chi ha l'aumento dello stesso livello sull'abilità scelta in «da esperto a maestro» perde un grado. Una scheda salvata può scendere di un grado solo se l'abilità scelta arriva al grado di partenza con un aumento di un livello **successivo** al talento, caso fuori regola. Nessuna fixture QA cambia.
- Registro: B763-B771 (B754-B762 sono della #766). `claude/fix-stendardo-impugnato` aveva un B763 diverso: la #768 si unisce prima e tiene B763-B769, l'altro lotto rinumera (decisione del coordinatore). Il primo commit del lotto chiama i primi due B757 e B758, i numeri di prima della revisione.
