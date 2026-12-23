# Revisione 772-b: ricontrollo della PR #772 (punta `c06bef1ce`)

Diff letto: le correzioni del delegato tra `f7258ecb5` e `c06bef1ce`, senza l'unione della base (#770). L'unione `4f2812a77` è pulita (nessun conflitto risolto a mano).

Commit esaminati:
- `38a203f10`: rilievi sulla #772, cioè il posto dello Stregone, le Lore concesse e le etichette delle caselle tolte;
- `04f562e6d`: registro B796-B801;
- `6e11a84de`: l'aumento dello stesso livello e le vecchie chiavi;
- `c06bef1ce`: le Lore date da altre fonti e i rossi della CI.

Verifiche eseguite in una copia separata del ramo alla punta, nella cartella temporanea della sessione, con un file per volta e `maxForks=2`:
- `dedizioniLoreFisse.test.ts`, `classDeitySkill.test.ts` e `skillTrainingSorcererDedication.dom.test.tsx`: 138 test verdi su 138;
- un file di prova mio, non salvato nel repo, per i due casi descritti sotto (A e B).

## Esito

**0 alte, 0 medie, 1 bassa, 1 cosmetica.**

### B1 (bassa): la Lore Aggiuntiva presa a un livello successivo conta come «già addestrata» al livello del talento

`loresFromElsewhere` (`loreSources.ts`) non tiene più conto del livello. Conta come «altra fonte» anche una Lore Aggiuntiva presa dopo la Dedizione:
- in `c06bef1ce` il parametro `level` è stato tolto;
- `resolveLoreSkills` prende tutti i talenti attivi al livello attuale del personaggio.

Il piano, invece, giudica la scheda al livello della casella (`featPlanChoices`, baseline a `slotLevel`). Le due cose non coincidono.

Scheda di prova (provata nella copia del ramo):
1. Guerriero 6 con Lore Aggiuntiva (Espionage) al 1° e Dedizione della Lama del Leone al 2°.
2. Nel piano compare la casella della Lore sostitutiva. Scelgo Absalom Lore.
3. Sposto la Lore Aggiuntiva dal 1° al 4°.

Risultato:
- nel piano non c'è più nessuna casella;
- Absalom Lore resta addestrata (grado 1);
- sotto il talento resta l'etichetta «Absalom Lore», che dal piano non si può più cambiare né togliere;
- abbassando il personaggio al 3° livello, Absalom torna a 0: il grado cambia secondo un talento di un livello successivo.

Regola (description di Lion Blade / Hellknight / Aldori): «già addestrato» si giudica quando prendi il talento. Al 2° Spionaggio non era addestrato, quindi la scelta salvata non dovrebbe valere. La scheda è quella sbagliata, il piano è giusto.

Prima di questo giro non succedeva: in `f7258ecb5` la copia valeva sempre «non addestrata», quindi la casella non c'era e nessuna scelta poteva restare salvata.

Rimedio suggerito: dare a `loresFromElsewhere` il livello del talento e contare solo i talenti Lore Aggiuntiva (e le apparizioni) fino a quel livello. Va aggiunto un test con la Lore Aggiuntiva spostata a un livello più alto.

Lo stesso schema vale per Hellknight, Aldori, Hellbreaker e per tutte le Dedizioni con `loreOrFree(…, true)`: Twilight Talon, War Mage, Golden Legionnaire, Ulfen Guard, Blackjacket, Eagle Knight, Draconic Acolyte, Wild Hunter, Wylderheart.

### C1 (cosmetica): fonti dello stesso livello lette nell'ordine dell'elenco

In `applyFeatSkillGrants`, le Lore registrate in `elsewhere` dalle concessioni curate di altri talenti dello stesso livello dipendono dall'ordine in `character.feats`. Le regole AEL dello stesso livello vengono applicate dopo tutti i talenti. Il piano invece conta sempre tutti i talenti di quel livello.

Non ho trovato un caso giocabile: le Dedizioni stanno ai livelli pari, e due Dedizioni allo stesso livello non sono ammesse. Le altre concessioni con una Lore a scelta sono:
- talenti di stirpe e retaggi (livelli dispari o al 1°);
- Know the Beat, che è al 3°;
- Final Union, al 20°: con l'archetipo libero al 20° servirebbe anche una Dedizione al 20°.

Lo segnalo solo perché la regola «stesso livello» non è scritta. Basterebbe un commento accanto a `note`.

## Schede che reggono, funzione per funzione

**`SkillTrainingModal` e `skillTrainingSlots`, con `classOnly` sempre attivo**
- Guerriero con Intimidire e Occultismo al 1° e Dedizione dello Stregone (Aberrante) al 2°: le due restano scelte nella finestra e «Applica» non le toglie (test dom verde).
- Stregone di classe: le abilità della stirpe restano gratuite (il ramo `classId === Sorcerer` non cambia).
- Doppia Classe con Stregone come seconda classe: passa da `getSecondClassTrainedSkills` (`classOnly` già attivo lì).
- Il ramo «senza elenco salvato» di `getSkillTrainingPicks` adesso conterebbe le abilità della Dedizione. Non si raggiunge: tutti i chiamanti passano `manualSkillTraining ?? []`.

**`buildWalkContext`: `ownLores`, `skillKey`, `elsewhere`, e `before` per `whenAll`/`whenAny`**
- Hellbreaker su una scheda nuova: le copie salvano `Devil`/`Hellknight`, e `loreKey` le normalizza come «Devil Lore». `whenAny` le azzera, quindi niente posto in più. Il mio rilievo C1 della revisione 772 è chiuso.
- Hellbreaker con Hellknight Lore già presa a parte: la copia «Hellknight» non viene creata (`elsewhere` del talento) e `whenAny` vede Hellknight a 1. Il posto in più c'è, nel piano e nella scheda.
- Lama del Leone e Hellknight in tutti e due gli ordini, con la Lore presa a parte e poi tolta: il test passa, e la scelta torna quando torna la fonte.
- Caso A (provato): War Mage al 2° e Golden Legionnaire all'8°, con l'8° preso per primo. C'è una sola copia (quella del Golden Legionnaire) e una sola casella, sotto il Golden Legionnaire. La scelta vale (grado 1). Va bene così: all'8° Warfare era già addestrata. Nell'ordine normale: una casella, sotto il talento dell'8°.
- Giunzione del Cineta «Lore: Espionage» contro «Espionage Lore»: `skillKey`/`loreKey` le unisce. Test verde.
- Retaggio Born of Item e aumento di un livello precedente (normale o Custom): test verdi.
- Aumento dello stesso livello: il piano lo esclude (`increasesBelow`), e la scheda lo registra in `elsewhere` solo dopo i talenti di quel livello. Coincidono (test del Ladro verde).

**`getFeatChoiceTrainings` (non toccata, ma alimenta `elsewhere`)**
- La copia di Lore Aggiuntiva non diventa un addestramento allo stesso livello: `parseFeatChoices` le dà la scelta `lore`, quindi `saved.slice(1)` è vuoto. Le regole di Additional Lore nel dato sono `[]`.

**`applyGrantedFeats` (`claimed` / `mine`)**
- Hellbreaker scelto di nuovo: ogni concessione riprende la copia con la propria Lore.
- Scheda vecchia con «Demon Lore» e una copia vuota: le copie restano, nessuna diventa doppia.
- Jotunborn Lore (due concessioni senza `preselectChoices`): `claimed` vale sempre falso e il comportamento resta quello di prima.

**`featPlanChoices` e `isPresetGrantedLore`**
- Le copie di Hellbreaker con Devil/Hellknight non hanno la casella.
- Una copia vecchia con «Demon Lore» resta modificabile (test verde).
- La Golden Erinyes con la copia vuota: non tocca `isPresetGrantedLore`.

**Migrazione (`withoutRankPick`, `withoutSkillPick`, `withoutMarshalTypo`)**
- Dandy, tre forme salvate (`['2','2']`, `['2']`, `[null,'1']`): diventano `[]` senza etichette, con Inganno e Società a 1. Il mio rilievo C2 della revisione 772 è chiuso.
- Le cinque Dedizioni con casella di abilità tolta: le scelte proprie nel dato sono 0 (Linguist dopo l'errata, Field Propagandist, Shieldmarshal, Runescarred) e 1 (Guerrilla), e corrispondono a `FORMER_SKILL_BOXES`. Nessuna ha scelte di concessione curata che la pulizia potrebbe tagliare: le concessioni sono `up(...)` o `steps: []`.
- Guerrilla nuova `['thievery-trained']`: resta com'è. La chiave propria `…_skill_0` non viene presa dall'espressione regolare.
- Idempotenza: al secondo caricamento tutte e tre le funzioni restituiscono la stessa voce.
- Maresciallo: `_id` `MYzRfNExDYp25rro`, verificato. Il dato ha `imtimidation-trained` solo nel valore della scelta. Nel codice non restano altri riferimenti al refuso, oltre all'errata e alla migrazione.

**`featurePlanChoices` (Shelyn in Doppia Classe)**
- Chierico + Guerriero, Guerriero + Chierico, Guerriero + Campione, Chierico + Campione: la riga sta sotto la classe giusta (test verde).
- `hasClassFeatureOf` e `classFeatSlotOf` leggono la stessa vista, quindi la riga non finisce sotto «secondaryClass» per chi non ha una seconda classe.

**Registro e note**
- Righe B796-B802: 795 in tutto, come dice il conteggio.
- I commit di «Causato da» (`77639693c`, `1da65c5d8`, `38a203f10`) stanno nella storia del ramo.
- `ruleFields.known` (−5 `adjustName`, −1 `ChoiceSet.priority`) e `sceltaTalenti.known` (257 → 256) tornano con le cinque scelte tolte.

## Regole controllate

- Hellbreaker (description completa): «Additional Lore for both Devil Lore and Hellknight Lore. If you were already trained in one or both … a Lore skill of your choice». Una sola scelta in più, cioè `whenAny`.
- Lion Blade, Hellknight, Aldori: «già addestrato» si giudica al momento del talento. Su questo si basa B1.

## Report del delegato, confrontato col codice

Corrisponde al codice. Una precisazione: il punto «Contano come altra fonte … un aumento di un livello precedente, un punto di Intelligenza, la Lore Aggiuntiva» non dice che la Lore Aggiuntiva conta anche quando è presa a un livello successivo (B1). Le altre voci della tabella (rilievi di Gemini 1-5, B798, rossi della CI) le ho ritrovate nel diff e nei test.

## Da ricontrollare nel browser

- Caso B1: Guerriero 6, Lore Aggiuntiva (Spionaggio) al 1°, Lama del Leone al 2°. Scegli la Conoscenza sostitutiva, poi sposta la Lore Aggiuntiva al 4°. Atteso dopo la correzione: la Conoscenza scelta non è più addestrata (come quando si toglie la Lore Aggiuntiva).
