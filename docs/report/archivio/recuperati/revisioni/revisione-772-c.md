# Revisione 772-c: ricontrollo della PR #772 (punta `9bdc2a4eb`)

Diff letto: `c06bef1ce..9bdc2a4eb`, un solo commit e nessuna unione, 241 righe in `src`. Cambia il codice in:
- `featSkillEffects.ts`: in `run`, la scheda al livello della concessione e la maschera `notYet`; nel ciclo, l'ordine `ordered`;
- `featSkillGrantWalk.ts`: nuova funzione `additionalLoreCopiesOf`, usata da `buildWalkContext`.

Cambiano anche due file di test e due documenti (registro e report del delegato).

Verifiche eseguite in due copie temporanee del ramo, una per punta (c06 e 9bd), nella cartella temporanea della sessione. Un file di test per volta, `maxForks=2`; copie rimosse a fine lavoro.
- **Confronto tra le due punte**, con un mio file non salvato nel repo:
  - 73 Dedizioni con concessione curata, tutte quelle del dato, ciascuna su 3 schede;
  - con le caselle del piano riempite dalla prima opzione;
  - gradi letti al livello pieno e abbassando la scheda al 3°;
  - risultato: 438 risultati per punta, **0 differenze**, 0 errori.
- **Test del ramo**: 10 file, 250 test verdi su 250:
  - `dedizioniLoreFisse`, `classDeitySkill`, `skillTrainingSorcererDedication.dom`;
  - `featSkillEffects`, `featSkillGrantWalk`, `featSkillGrantsArchetypeE2`;
  - `grantedLoreLevel`, `commanderDedication`, `skillTrainingSlots`, `bloodlineSkills`.

## Esito

**0 alte, 0 medie, 0 basse, 1 cosmetica.** B1 e C1 della revisione 772-b sono chiusi.

**Esito aggiornato dopo la discussione con Gemini** (sezione in fondo): **0 alte, 1 media, 1 bassa, 2 cosmetiche**. Gemini ha ragione su G1 e su G2A. G2B è vero nel codice ma non ha un caso giocabile.

### C1 (cosmetica, dichiarata dal delegato): la scelta sostitutiva che non vale più resta scritta sotto il talento

Caso: Lore Aggiuntiva spostata dal 1° al 4°, con la Lama del Leone al 2°.
- La Conoscenza sostitutiva salvata non è più addestrata, sia al 6° sia al 3°: B803 è corretto.
- Il suo nome però resta sotto la Dedizione, e nel piano non c'è più una casella per cambiarlo o toglierlo.

È voluto: la scelta torna a valere se la Lore torna sotto il livello del talento, come vuole l'invariante del builder. Il report del delegato lo dichiara («La scelta resta salvata»).

Lo segnalo solo per il QA: chi vede l'etichetta potrebbe crederla attiva. Un'etichetta attenuata, o la nota «non vale a questo livello», lo chiarirebbe. Non blocca.

## Schede che reggono, funzione per funzione

**`run`: la scheda al livello della concessione**

Le schede che non usano le Lore, su cui il coordinatore chiedeva regressioni, coincidono tra le due punte. Tutte le Dedizioni sono prese al 2° o al 4°, poi la scheda è abbassata al 3°:
- Guerriero 8 con Abadar: Chierico e Campione danno Religione e Società; lo stesso vale per l'Oracolo.
- Ladro 8 con background Accolito (Religione già addestrata) e Shelyn con scelta Artigianato.
- Mago 10 con Shelyn senza scelta.
- Le altre Dedizioni con abilità dinamica: Stregone (Intimidire e Occultismo), Druido, Strega, Evocatore, Pistolero, `@ownSkill`.
- Il contesto dato ora al cammino è la scheda al livello del talento, che a quel livello è attivo. Quindi tutte le letture dinamiche trovano il talento:
  - `getOwnSkillChoice` filtra per `owner.level`;
  - `getWitchDedicationPatronSkill` e `getDedicationMysterySkill` filtrano per `character.level`;
  - druido, stirpe ed eidolon leggono la scelta sulla Dedizione stessa.
- `ctx.level` vale ancora il livello del talento (`level: character.level` nel contesto), quindi i passi `after` producono gli stessi `later`.
- Retaggio (`run` senza livello, cioè livello 1): stessa scheda di prima.

**Maschera `notYet` (Lore delle Lore Aggiuntive successive viste «non addestrate»)**
- Lama del Leone al 2° con la Lore Aggiuntiva (Spionaggio) al 4°, nei due ordini, e con l'Artiglio del Crepuscolo al 4° prima e dopo: nessuna casella e nessun grado nascosto (test verdi).
- Lore Aggiuntiva spostata dal 1° al 4° (il mio B1): grado 0 al 6° e al 3° (test verde).
- La maschera tocca solo le chiavi di `loresFromElsewhere(character)` che non valgono al livello del talento e che non stanno in `elsewhere`. Ho controllato tutte le fonti di Lore di `recalculateSkills`:
  - addestramenti per livello (Intelligenza, retaggio, giunzione, aumenti): annotati in `elsewhere`;
  - background, classe, Lore Aggiuntive, seconda classe e apparizioni: dentro `loresFromElsewhere`;
  - l'addestramento manuale del 1° non offre Lore (`skill.id !== 'lore'`).

  Nessuna Lore addestrata prima del talento viene quindi mascherata per errore.
- Le Lore di classe che crescono (Esoterica, Non morti) e le copie del talento stesso valgono già al suo livello, quindi la maschera non le tocca.

**`ordered` (talenti con copia in fondo al livello)**
- Il caso «Avowed Insight al 4°, scritto dopo la Lama del Leone al 4°»: la casella c'è e la scelta vale (test verde).
- L'ordinamento è stabile: l'ordine dei talenti senza copia non cambia, e i passi `upgrade` di un talento con copia (Hellknight su Intimidire) ora vedono le altre concessioni del livello, come fa già il piano.
- Due talenti con copia allo stesso livello non sono possibili: le Dedizioni sono una per livello.
- Resta fuori solo il caso dichiarato dal delegato, le regole di grado dello stesso livello applicate dopo le concessioni. Non ho trovato nel dato un talento che addestri una Lore fissa con una regola di grado, quindi nessun caso giocabile.

**`additionalLoreCopiesOf` (B804)**
- Un talento senza `_id`: le Lore Aggiuntive del giocatore, che non hanno `grantedBy`, non vengono più contate come sue copie (test verde).
- Una copia salvata con lo slug, mentre il cammino riceve l'`_id`: si abbina ancora, perché gli id controllati sono `[id, rawId]`.
- I talenti dei dati di gioco hanno tutti un `_id`, come dice il delegato.

**Doppia Classe con la Dedizione dello Stregone**
- `secondClassSkills.ts:36` passava già `classOnly: true`, come avevo letto nella revisione 772-b. La prova nuova (Guerriero + Ladro con la Dedizione) è verde.

**Costo**
- `run` calcola `loresFromElsewhere` due volte per ogni concessione curata. Sono letture leggere (background, Lore Aggiuntive, apparizioni) e non cambiano niente nei risultati.

## Report del delegato e registro

- Le tabelle (Gemini 1-3, B1, C1) corrispondono al codice e ai test.
- Righe B803-B805: totale 798. I commit di «Causato da» (`38a203f10`, `c06bef1ce`) stanno nella storia del ramo.
- Righe 14-16 «da ricontrollare nel browser»: coerenti con il comportamento provato.

## Da ricontrollare nel browser

- Riga 16 del delegato e caso C1: Ladro 6, Lore Aggiuntiva (Spionaggio) al 1°, Lama del Leone al 2°. Scegli la Conoscenza sostitutiva, poi sposta la Lore Aggiuntiva al 4°.
  - Atteso: la Conoscenza scelta non è addestrata e nel piano non c'è la casella.
  - Annotare come appare il nome rimasto sotto la Dedizione.

## Discussione con Gemini (sulla punta `9bdc2a4eb`)

Prove eseguite in una copia temporanea del ramo alla punta `9bdc2a4eb`, con un mio file di prova non salvato nel repo; copia rimossa. La variante Archetipo libero è accesa dove serve.

### G1: ha ragione Gemini (per me bassa, non media)

Il cammino al livello N legge le Lore con il grado del livello finale. `resolveLoreSkills` dà alla Lore Aggiuntiva il grado del livello attuale del personaggio, prima del ciclo. `notYet` rimette a «non addestrata» solo le Lore che il personaggio non ha ancora al livello N: una Lore che già possiede resta col grado gonfiato.

I livelli dello scenario di Gemini vanno corretti. Officer's Expertise è un talento di archetipo del 12° (prerequisito Commander Dedication), non del 6°. Officer's Mastery è del 18°.

Prova:
- Guerriero 16, Commander Dedication al 2°, Lore Aggiuntiva (Warfare) al 2°, Officer's Expertise al 12°.
- Nel piano compare la casella sostitutiva: Warfare al 12° è maestro grazie alla Lore Aggiuntiva, quindi «già esperto». Scelgo Fishing Lore, che va a 1.
- Sposto la Lore Aggiuntiva al 14°. Al 12° Warfare ora è solo addestrata, e il piano non mostra più la casella.
- Al 16°, però, Fishing Lore resta a 1: la scelta nascosta vale. Al 13° torna a 0.

È lo stesso schema del mio B1 della revisione 772-b. Il nome resta sotto il talento senza una casella nel piano. La differenza è che la Lore esisteva già prima, quindi la maschera non la tocca.

Bassa e non media perché serve una scelta già salvata e poi lo spostamento della Lore Aggiuntiva. Senza una scelta salvata, la scheda ha un posto in più ma vuoto, e non cambia niente.

Non è nato in questa PR: la lista al livello finale c'era già prima. Ma B803 («ogni concessione legge la scheda al suo livello») lo copre solo a metà.

Rimedio: nel cammino, prendere il grado delle Lore Aggiuntive e delle altre Lore di `loresFromElsewhere` al livello N. Per esempio applicare `resolveLoreSkills` con `at` invece del grado di partenza, oppure far crescere le Lore Aggiuntive livello per livello dentro il ciclo.

### G2A: ha ragione Gemini (media)

`ordered` sposta in fondo al livello solo i talenti con una copia di Lore Aggiuntiva. Due talenti senza copia dello stesso livello che si leggono a vicenda dipendono ancora dall'ordine in `character.feats`. Il piano, invece, li giudica sempre contro tutto il livello.

Il mio «due Dedizioni allo stesso livello non sono possibili» non copre il caso di una Dedizione insieme a un talento che non è una Dedizione: è stato un errore della mia 772-c.

L'esempio di Gemini (Commander Dedication con Avowed Insight al 4°) non è giocabile: Avowed Insight è un talento di stirpe del 1°. Il difetto però c'è con una scheda vera.

Prova:
- Guerriero 12 con Archetipo libero, Commander Dedication al 2°.
- Al 12°: Officer's Expertise nella casella di classe e Student of Perfection Dedication nella casella dell'archetipo libero.
- Student of Perfection rende Warfare esperta («già addestrato → esperto»). Officer's Expertise vede quindi «già esperto», e il piano mostra la sua casella sostitutiva in tutti e due gli ordini.
- Student preso prima: la scelta vale (Absalom Lore a 1).
- Officer's Expertise preso prima nell'elenco: la scelta **non vale** (Absalom Lore a 0).

È una casella che non fa niente, con un modo normale di costruire la scheda, a un solo livello e senza spostamenti. Per questo media.

È probabilmente precedente alla PR, perché l'ordine nell'elenco c'era già. Ma B805 dice «ordine nel livello come nel piano», e questo vale solo per i talenti con copia.

Rimedio: per ogni talento con una concessione curata, giudicare «già addestrato / già esperto» contro il livello intero senza quel talento, come fa il piano. Per esempio:
1. un primo passaggio del livello che raccoglie le operazioni di tutte le concessioni;
2. il cammino di ciascun talento, rifatto contro la lista del livello meno le sue operazioni.

In alternativa, almeno ordinare per ultimi tutti i talenti con passi `already`, `whenAny` o `whenAll`. Due di questi talenti che si leggono a vicenda restano un caso circolare: va deciso e scritto.

### G2B: vero nel codice, nessun caso giocabile (cosmetica)

Le regole di grado ActiveEffectLike dello stesso livello girano dopo il cammino (`applyRuleSkillRanks` dopo il ciclo dei talenti). Il piano invece le conta. Il delegato lo dichiara.

L'esempio di Gemini, Natural Skill su una Lore, non si può avere allo stesso livello di una Dedizione: Natural Skill è un talento umano del 1°, e le Dedizioni partono dal 2°. Nei dati non ho trovato talenti di livello pari che addestrino una Lore fissa con una regola di grado. La regola va scritta nel commento; se arriva un caso, vale il rimedio di G2A.

### Esito aggiornato

- **M1 (G2A)**: media.
- **B1 (G1)**: bassa.
- **C1**: cosmetica, il nome salvato resta sotto il talento.
- **C2 (G2B)**: cosmetica.
