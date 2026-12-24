# Revisione PR #589: testi delle creature e parser dal QA n256 (R1, FL6, FL10)

Branch `claude/fix-qa-n256-creature`, testa `43ccb9365`, base `dacbb1711`. Revisione in sola lettura: diff, report del delegato e tabella dei 43 tagli, prove con Node sul codice vecchio e nuovo, manuale Draconic Codex.

**Esito: 0 alte, 1 media, 1 bassa.**

## Punti richiesti

### 1. Lista chiusa dei 18 nomi (`trailingAbilityName.ts:57-65`)
- **Prova eseguita.** Ho applicato `stripTrailingAbilityName` vecchio e nuovo a tutti i 16.372 testi `it` di `creatures-*-texts/` (bestiary, evoc, extra, mc, summon, tranche).
  - 461 testi cambiano. Di questi, 442 perdono in coda il *proprio* nome («Cambiare Forma» su Change Shape, «Presenza Spaventosa» su Frightful Presence…). Nell'app quel nome cadeva già, perché `GMMonsterStatBlock.tsx:1058` passa anche `action.nameIt`; nella mia prova non c'era il nome italiano. Quindi non è un cambiamento.
  - Ne restano 18, più Kanya. Sono tutti nella tabella dei 43 del delegato e tutti uguali: un nome rimasto attaccato dopo la fine della frase.
    - Throat Grab, …lanciare incantesimi. **Afferrare**
    - Web Sense, …la sua ragnatela. **Percezione Tellurica**
    - Toxic Gulp, …Rottura 15 **Inghiottire Intero**
    - Protective Platter, …per essere tenuto. **Alzare uno Scudo**
    - e gli altri.
  - Nessuno toglie una parte della regola.
- **I 43 della tabella:** letti tutti, nessun taglio di testo vero.
- **Il caso «…usa Afferrare.» è protetto in due modi:**
  - il nome deve seguire un punto, una parentesi, un «;» o un numero, quindi «più Afferrare» e «usa Afferrare» restano;
  - con il punto finale non c'è corrispondenza (`$` senza punteggiatura).
- `.replace(/;$/, '')` si applica a ogni testo in entrambe le lingue, ma non cambia nessun testo oltre a «; Difese della Truppa» (0 casi «solo ;»).
- **Limite accettabile:** un nome incollato che non è nella lista resta, e il delegato lo dichiara.

### 2. Chiavi inglesi identiche: confermato
- **Dati.** In `l01`, `l28`, `l48`, `l56` ho confrontato `name` ed `en` di ogni voce tra la base e il branch: identici. Cambiano solo 5 campi `it`.
- **Codice, per costruzione.**
  - `dropEffectOnlyParagraphs` si chiama solo con `language === 'it'`: `pf2eAnnotationParser.ts:995`, `:1280`, `pf2e-loader.ts:1859`, `richDescription.ts:132`.
  - `levelStepsIt` si applica solo se `this.it`.
  - `italianLevelStepDice` restituisce `undefined` se la lingua non è `it`.
  - `stripTrailingAbilityName` non è nel percorso di `cleanCreatureText`: si usa solo per la resa a schermo.
- **Test.** `qaN256Creature.test.ts:58` e `:76` coprono il diario e la formula in inglese. Gli orfani delle creature (config isolata) sono verdi secondo il delegato; io non li ho lanciati.
- **Nota.** A schermo, in inglese, cade ora anche «Spell Effect: Courageous Anthem (Kanya)» (`EFFECT_LABELS_TAIL`). È solo visualizzazione, non la chiave. Va bene.

### 3. FL6, paragrafi con solo un collegamento al diario: uno toglie informazioni (M1)
- **Dove agisce la regola.** 234 paragrafi nei file italiani. 231 sono in fondo al testo, dopo l'ultima frase, e sono il nome dell'archetipo o della classe (Vendicatore, Ladro, Mago…): solo navigazione di Foundry, toglierli va bene.
- **Dedizione del Taumaturgo e Scheggia Gelida:** rientrano in quei 231, il caso giusto.
- **Due paragrafi all'inizio:** Forgiatore di Anime prima di `<h3>`, Creatura Mutaforma prima di `<hr>`. Anche lì il nome è un titolo ripetuto, si può togliere.
- **Il caso sbagliato è in M1.**

### 4. FL10 Traboccare dell'Essenza: formula corretta
- **Manuale** (Draconic Codex, Essence Overflow, talento 6): 6d6, poi +1d6 all'8° e ogni 2 livelli successivi.
- **Formula:** `(5 + floor((livello - 4)/2))d6`, cioè 6d6 al 6°, 7d6 all'8°, 8d6 al 10°. Corrisponde.
- **Resa in italiano:**
  - con il livello del personaggio o del talento noto, `italianLevelStepDice` (`pf2eAnnotationParser.ts:299`) dà il numero, per esempio 6d6;
  - senza livello: «5d6 (+1d6 ogni 2 livelli oltre il 4°)». È esatta, ma vedi B1.
- **Articolo:** «l’8°» e «l’11°» corretti.

### 5. «Effetto:» rimasti: sistemati, il testo resta comprensibile
- **Golem Alchemico** (l01, l28): «…fino alla fine del turno successivo del bersaglio 3 Fulmine in Bottiglia…». Tolta solo l'etichetta, la tabella 1d6 è intatta.
- **Noppera-bo** (l48, due voci): «…a tua scelta. Corazzato…» e «…a tua scelta. Comandante…».
- **l56** (Magia del Sangue Aberrante, il «Rukh» del brief): «…per 1 round. Incantesimi dei doni stregoneschi…».
- **Kanya:** «…di +2 invece di +1.» (tolta la coda con `EFFECT_LABELS_TAIL`).
- Il test `qaN256Creature.test.ts:38` verifica che le 5 etichette siano assenti dai testi italiani e presenti nella chiave.

## Rilievi

### Media

**M1. Dedizione del Mago Catartico: in italiano sparisce l'elenco delle emozioni tra cui scegliere** (`pf2eAnnotationParser.ts:699`, `:711-713`; dati `feats.it.json`, chiave `dkuY22d3yLUBcqhq`)
- **Cosa succede.** Il testo dice «Scegli un'emozione che sarà la tua emozione catartica» e, dopo il titolo «**Stati Emotivi:**», elenca le emozioni, ognuna in un `<p>` che contiene solo un collegamento al diario: «Rabbia», «Stupore», «Paura», «Odio», «Gioia», «Amore», «Miseria», «Orgoglio», «Rimorso»…
  - `JOURNAL_ONLY_PARAGRAPH` toglie tutti quegli 11 paragrafi, «Mago Catartico» in fondo compreso.
  - In italiano resta «Stati Emotivi:» senza niente sotto, e il giocatore non vede più le opzioni della scelta.
  - L'app non ha un selettore dell'emozione: `featChoiceParsing.ts:483` dà solo la tradizione. Il testo è l'unico posto dove l'elenco compare.
- **Origine.** Il problema nasce da questa PR; in inglese resta tutto.
- **Unico caso.** Ho cercato in tutti i file `i18n` i paragrafi del diario che sono più di uno nello stesso testo, che seguono un titolo con «:» o che hanno testo dopo: questo è l'unico.
- **Proposta.** Togliere un paragrafo del diario solo se è l'ultimo del testo e non è preceduto da un altro paragrafo dello stesso tipo né da un titolo che finisce con «:». Oppure, più semplice: togliere solo se nel testo c'è un solo paragrafo del diario.
  - Con questa regola i 231 casi in coda restano tolti.
  - Il Mago Catartico resta intero.
  - Aggiungere un test di protezione con quel testo.

### Bassa

**B1. Traboccare dell'Essenza senza livello noto parte da «5d6»** (`foundryFormulaText.ts:193-203`)
- «5d6 (+1d6 ogni 2 livelli oltre il 4°)» è giusto in aritmetica, ma nessuno può avere 5d6: il talento è di 6° livello e il manuale scrive «6d6».
- Compare solo quando né il livello del personaggio né quello del talento sono noti. Nella maggior parte dei casi l'app mostra il numero.
- **Proposta, facoltativa.** Se nel contesto c'è il livello del talento, usarlo; altrimenti lasciare così. Basta verificare che `featLevel` arrivi anche dove oggi manca. È una rifinitura, non un errore di regole.

## Fuori lista
Nessuno.

## Non verificato
- Nessuna prova nel browser.
- Test non lanciati, né i file `qaN256*` né gli orfani isolati: mi baso sul report del delegato e sulle prove con Node di `trailingAbilityName.ts` vecchio e nuovo.
- La caduta dei paragrafi del diario nel Mago Catartico l'ho ricavata leggendo la regola, non eseguendola: il parser ha dipendenze che non ho caricato.

## Da ricontrollare nel browser
In italiano:
1. **Mago Catartico.** Sfoglia talenti, Dedizione del Mago Catartico: sotto «Stati Emotivi:» devono comparire le emozioni. Oggi non compaiono (M1).
2. **Dedizione del Taumaturgo:** il testo non finisce con «Taumaturgo». **Oggetti, Scheggia Gelida:** nessun nome in coda.
3. **Traboccare dell'Essenza:**
   - in Sfoglia talenti: «6d6» se il livello del talento arriva, altrimenti «5d6 (+1d6 ogni 2 livelli oltre il 4°)»;
   - sulla scheda di un personaggio di 10° livello: «8d6».
4. **GM, blocco statistiche:**
   - Kanya, Coraggio della Musa: finisce con «invece di +1.»;
   - Golem Alchemico, Camere Alchemiche: nessun «Effetto: Fiala di Gelo»;
   - Impersonatore Noppera-bo: nessun «Effetto: Capacità Impersonata»;
   - Fanteria Scheletrica: finisce con «60 (2 segmenti)»;
   - Toxic Sewer Gator, Sorso Tossico: finisce con «Rottura 15».
5. **In inglese:** Kanya senza «Spell Effect: …» in coda, il resto invariato.

## RIEPILOGO
- **0 alte, 1 media, 1 bassa.**
- **M1:** la regola FL6 toglie in italiano l'elenco delle emozioni del Mago Catartico (10 paragrafi del diario, più «Mago Catartico»), e resta «Stati Emotivi:» vuoto. Proposta: togliere solo il paragrafo del diario finale e isolato, più un test di protezione.
- **B1:** senza livello noto, Traboccare dell'Essenza dice «5d6 (+1d6 ogni 2 livelli oltre il 4°)»: esatto, ma il talento parte da 6d6.
- **Il resto è corretto:**
  - i 43 tagli e la scansione di tutti i 16.372 testi italiani: nessun pezzo di regola tolto;
  - chiavi inglesi identiche, sia nei dati sia per costruzione;
  - formula corretta sul manuale;
  - le 5 «Effetto:» sistemate e il testo resta comprensibile.
