# Revisione PR #586 (fix QA n255, testi di gioco e parser)

Base 9e87d0223, testa b93a9d9a2 (3 commit). Solo lettura.

## Esito per punto

1. **ITALIAN_SAVE_HEAD.** Va bene.
   - «sui» e «sulle» sono stati aggiunti sia a `ITALIAN_SAVE_HEAD` (`pf2eAnnotationParser.ts:483`) sia al modello gemello dei tiri che non sono salvezze (`:1037`).
   - Traboccare dell'Essenza è coperto dal test sui dati veri.
2. **Sostituzioni «su».** Vanno bene. Ho confrontato i file dei dati parola per parola (`src/data`):
   - 20 «sulla», 10 «sui» e 2 «sul» sono diventati «su». La parola prima è sempre «salvezza» (26 casi), «base» (6) o «e» (1). Quella dopo è sempre Tempra, Riflessi, Volontà o `@Check[fortitude|reflex|will…]`.
   - 3 casi «una prova di» → «un tiro salvezza»; nel Mutageno è sparito un «Ricordare Conoscenza» doppio.
   - La guardia `salvezzaSu.test.ts` ora legge tutti i `classFeatureDescriptionsIt/*.ts` e i `.ts` già elencati. Ha due controlli nuovi: «su… @Check» con l'articolo e «di» dopo «salvezza» o dopo «su X e/o».
   - Le 6 frasi miste di #582 B1 nei file non di creature sono già corrette nella base; ne resta una nelle creature (B2).
3. **Chiave Universale.** Va bene: nel repo non resta nessun «chiave scheletro».
4. **Etichette «Effetto:».** Vanno bene. Sono state tolte da Panache, dai 2 Finalizzatore Esemplare, dal Beneficio dell'Adepto del Tomo e da Scagliare Magia (Adepto, Freddo).
   - Per Dissacratore è sparita la frase in testo semplice «Effetto: Reazione Esaltata (Dissacratore).». Era solo il nome dell'effetto di Foundry: la regola della reazione è detta nel testo prima.
5. **Collegamento in coda.** Va bene, e la regola non è troppo larga.
   - `EFFECT_ONLY_LAST_SENTENCE` (`pf2eAnnotationParser.ts:689`) passa solo da `dropEffectOnlyParagraphs`. Questa funzione la chiamano `processAnnotations:979`, `cleanAndParseDescription:1264`, `richDescription.ts:132` e il loader (`pf2e-loader.ts:1859`), sempre solo in italiano. `cleanCreatureText` usa `'en'` e non ci passa.
   - Ho applicato le stesse espressioni a tutti i testi italiani non di creature (`src/data/i18n`, `classFeatureDescriptionsIt`, parti dei retaggi). La regola scatta 35 volte: 13 incantesimi, 10 talenti, 5 oggetti, 4 background e 3 privilegi.
   - In tutti i 35 casi il collegamento segue una regola già scritta per intero. Esempi: «…alle sue Velocità. Presa Acida», le Debilitazioni del Furfante («<strong>Debilitazione</strong> … danni di precisione aggiuntivi. Precise Debilitations»), Gray Shadow e Animate Rope («…Soglia di Rottura 4.)» resta intero, con la parentesi).
   - Nessun nome porta una scelta o un numero che il testo non abbia già detto.
   - **Season of Ghosts.** Nei 4 background la voce «Litigiosa» dice per intero il beneficio: «bonus di stato di +1 ai tuoi tiri salvezza fino alla fine del tuo turno successivo». Poi viene `@UUID[…campaign-effects.Item.Effect: Bickering Family]`, cioè il trascinamento dell'effetto di Foundry.
     - Il beneficio ha già il suo interruttore nel pannello situazionale («Famiglia Litigiosa: +1 di stato ai TS», `it.ts:5806`, regola in `errataSystem.ts:1186`).
     - La nuova asserzione del test (`originChoiceVariants.test.ts:154`) è corretta. Il vecchio test si limitava a controllare la traduzione del nome dell'effetto, non che il nome servisse.
   - Non serve restringere la regola. Se si volesse più prudenza, si potrebbe limitarla ai collegamenti senza `{etichetta}` scritta a mano. Non lo consiglio: le etichette tolte (Finalizzatore, Scagliare Magia) erano dello stesso tipo.
6. **Testi.**
   - Interdizione del Protettore: il nome è quello di `actions.it.json:326`, messo come etichetta del collegamento (`feats.it.json`, nn7DiYYWinsSYrZy).
   - Invocare il Sangue Antico: «al tiro salvezza innescante e agli altri tiri salvezza» va bene.
   - «bonus di oggetto +N»: ho confrontato le voci cambiate di `equipment.it.json`, `equipment-combat.it.json`, `feats`, `spells` e `actions`. Per ogni voce le coppie (tipo, valore) sono identiche prima e dopo: nessun numero o tipo cambiato e nessuna chiave toccata. L'unica differenza segnalata dal mio controllo è «Il bonus è +1 oggetto» → «Il bonus di oggetto è +1», giusta.
7. **Mindshift.** **Non è stato fatto** (B1).

**I 5 oggetti con «una prova di @Check» di salvezza.** Vanno bene.
- Brillante, Benda del Terrore, Lava Ghiacciata, Occhio di Basilisco e Bastone della Potenza Arcana ora dicono «un tiro salvezza (base) [su] @Check[…]».
- `ITALIAN_SAVE_HEAD` toglie la testa e l'annotazione dice «tiro salvezza (base) su X CD N» una volta sola.
- Il test `qaN255Testi.test.ts` li rende dai dati veri e verifica che non ci sia «prova di tiro salvezza» né un «tiro salvezza» doppio.
- Il Fucile Ragno ha `{Riflessi}` come etichetta, quindi l'etichetta vince e la testa resta: «o un tiro salvezza su Riflessi contro CD 20», giusto.

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse

**B1. Il punto 7 non è stato fatto.**
- `src/data/classSpecializationDescriptionsIt.ts:87` (L'Onda Oscillante) dice ancora «Mindshift: quando usi un'azione con il tratto mindshift».
- **Fix:** «Mutamento Mentale: quando usi un'azione con il tratto mutamento mentale».

**B2. Resta una frase mista «su … o di» nelle creature** (ultima delle 6 di #582 B1).
- `src/data/i18n/creatures-summon-texts/lotto-4.it.json:177`: «la CD su Riflessi (per Sgambettare) o di Volontà (per Demoralizzare)».
- Stessa forma in `creatures-mc-texts/t07.it.json:70` (jah-tohl): «tiro salvezza CD 26 (di Tempra per i danni da critico o di Volontà per i danni mentali)».
- La guardia nuova non legge i file delle creature.
- **Fix:** «o su Volontà» e «(su Tempra … o su Volontà …)». Cambiano solo i valori `it`, le chiavi restano. Estendere `CON_DI` alla guardia delle creature, o aggiungere un caso.

## Fuori lista (preesistente)

- `src/data/i18n/spells.it.json:3579`, due volte (copertura standard e superiore): «bonus di circostanza … alla CA e alle prove di Riflessi e Furtività». Riflessi è un tiro salvezza: deve essere «alla CA, ai tiri salvezza su Riflessi e alle prove di Furtività».

## Non verificato

- Nessun test eseguito e niente browser: la revisione è di sola lettura.
- Il conteggio dei collegamenti in coda l'ho fatto con le espressioni copiate dal parser, applicate al testo grezzo dei file. Non ho usato il percorso completo di rendering.

## RIEPILOGO

0 alte, 0 medie, 2 basse.
- I punti 1-6 sono corretti. Le preposizioni cambiano solo davanti ai tiri salvezza, le riscritture dei bonus conservano valori e tipi, e i 5 oggetti hanno un test sui dati veri.
- La regola del collegamento in coda è giusta e non va ristretta: 35 casi, tutti trascinamenti di effetti dopo una regola già scritta. «Famiglia Litigiosa» non porta informazioni e ha già il suo interruttore situazionale.
- B1: «Mindshift» non corretto (punto 7).
- B2: «o di Volontà» resta in due testi di creature.
- Fuori lista: «prove di Riflessi» nella copertura (spells.it.json:3579).
