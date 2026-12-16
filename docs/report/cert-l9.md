# L9 — Scheda, nomi e comandi

## Esito

Su `claude/cert-l9`, base locale `c14484101`. Nessun commit. Parte 0/14 del seme 1. I quattro personaggi hanno raggiunto il 20° livello. I 7 test L9 sono verdi con 344 rilievi dichiarati su due difetti dell'app. Il cricchetto è aggiornato alle quattro eccezioni L9 e i 165 test di `eccezioni.test.ts` sono verdi.

## Tempi e copertura

Secondi per personaggio, da un'esecuzione verde di ciascun file. La costruzione somma le tre esecuzioni del copione, una per prova. Le altre colonne dei tempi misurano il controllo dopo la costruzione.

| Personaggio | Costruzione | Stampa e piano | Scheda e comandi | Pannelli e tiri | Totale | Testi | Rossi | Comandi |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| rogue-01 | 41,0 | 5,0 | 316,3 | 46,7 | 409,0 | 1.475.064 | 104 | 7.184 |
| rogue-15 | 31,6 | 4,5 | 331,7 | 54,4 | 422,2 | 1.450.551 | 80 | 7.708 |
| rogue-29 | 33,2 | 5,4 | 324,9 | 52,4 | 415,9 | 1.455.748 | 80 | 7.688 |
| bard-08 | 28,5 | 4,2 | 344,5 | 94,0 | 471,2 | 1.391.556 | 80 | 8.216 |
| Totale | 134,3 | 19,0 | 1.317,5 | 247,4 | 1.718,2 | 5.772.919 | 344 | 30.796 |

80 livelli personaggio, 160 viste di stampa e piano, 320 combinazioni livello/lingua/larghezza montate due volte, 640 montaggi in tutto. I 344 rossi sono 24 in stampa e 320 nei dettagli delle azioni. Il giro dei comandi comprende 27.932 comandi nel primo percorso e 2.864 nel secondo. Tempi Vitest inclusi avvio e piano, 94,38 s e 1.696,51 s.

Media di 429,6 s a personaggio. Proiezione lineare sui 55, circa 394 minuti in locale e 630 sul runner con il fattore 1,6 del §2.8, prima dei costi fissi. Le finestre e le liste dei posti futuri pesano molto più della sola vista iniziale di L0. Per L11 propongo 55 parti per L9, un personaggio per parte, circa 13 minuti medi incluso il costo fisso stimato di 1,5 minuti. Con 12 parti la più popolata avrebbe cinque personaggi, circa 59 minuti. Stima basata su tre Ladri e un Bardo su macchina condivisa, da ricalibrare in CI.

## File e comportamento

`strati/scheda.ts` e `scheda.cert.test.ts` costruiscono il piano intero e filtrano prima di eseguire le azioni. A ogni salvataggio di fine livello confrontano le cinque pagine disponibili, il piano, il copione e la lettura delle statistiche in IT ed EN. I tratti di pagina 3 passano da localizeTrait come in PrintPage3.tsx:72.

`strati/comandi.ts` e `comandi.cert.test.ts` montano App in happy-dom con MemoryRouter, LanguageProvider e il personaggio nello storage. Controllano piano, classe, schede, sottoschede, dettagli, contatori, valori numerici e azioni espandibili. Il secondo percorso apre le finestre dei tiri senza lanciare i dadi e controlla anche progetti, compagni e repertorio quando presenti. La prova finale rilegge i valori dei globali, il DOM, i due storage e il modulo dei dadi dopo il ripristino.

Altri lettori controllati sono buildLevelSections, getFeatPlanChoicesCached, getFeaturePlanChoices, printLevels, printLayout, PrintSheet, readSheet, LevelSidebar, MobileCharacterSheet, ClassModalHost, FeatsPanel, SkillActionsModal e SpellsPanel.

## Difetti dell’app ed eccezioni

**Stampa, competenza non risolta.** rogue-01 dal 9° al 20° in IT e EN. `src/data/pf2e/feats/ancestry/human/level-1/viking-shieldbearer.json`, description di Viking Shieldbearer «are trained in your choice of the battle axe or longsword». La regola alla riga 51 usa un riferimento alla scelta. `src/utils/featProficiencies.ts:141–147` prende il tratto del percorso alla lettera. `src/utils/printSheet.ts:335` restituisce la categoria grezza, letta da `printLayout.ts:147` e `src/components/print/PrintSheet.tsx:113,246`. Nessuna correzione all’app. Registro +2 per scheda, una voce per lingua con livelli esatti.

**Dettagli delle azioni di abilità, chiavi di traduzione a schermo.** Tutti e quattro i personaggi al primo livello, IT ed EN, a entrambe le larghezze. Aprire Inganno e poi Mentire. `src/components/desktop/SkillActionsModal.tsx:361–373,570–575` mostra per ogni tratto il risultato di `t` con prefisso `traits.`. Per i cinque tratti sotto la chiave manca in entrambi i dizionari. `src/hooks/useLanguage.tsx:250–251` restituisce la chiave. Le traduzioni sono disponibili in `src/utils/traitLabel.ts:39–40`. La description di Lie in `src/data/pf2e/actions/skill/lie.json:15` inizia con «You try to fool someone with an untruth». Le chiavi provengono da `system.traits.value`, non dal testo della description.

| File in `src/data/pf2e/actions/skill/` | Azione | Tratti grezzi, prefisso `traits.` |
|---|---|---|
| create-a-diversion.json | Creare un Diversivo | mental |
| feint.json | Fintare | mental |
| lie.json | Mentire | auditory, linguistic, mental |
| make-an-impression.json | Fare Buona Impressione | auditory, linguistic, mental |
| request.json | Richiedere | auditory, linguistic, mental |
| coerce.json | Costringere | auditory, emotion, linguistic, mental |
| demoralize.json | Demoralizzare | auditory, emotion, fear, mental |
| command-an-animal.json | Comandare un Animale | auditory |

Registro **+2 per comandi**, una voce per classe. Le otto azioni sono comuni. Per ciascun personaggio la prova positiva richiede l'elenco esatto delle 20 coppie in ognuna delle quattro viste al primo livello e verifica che la traduzione italiana esista nel lettore dei tratti. L'impronta di 80 occorrenze ordinate comprende anche le coordinate della vista. Una variazione di lingua, voce, livello o larghezza riapre il rilievo. In totale il delta L9 è **+4**.

## Come si legge la misura

Ogni personaggio si costruisce con `Sessione.esegui` fino a ciascuno dei venti salvataggi del copione. Il filtro è sul numero progressivo del personaggio, a partire da zero, nella concatenazione Ladro e Bardo. La stampa e il piano si provano in 40 combinazioni livello/lingua per personaggio. Ciascun giro React ne prova 80 aggiungendo le larghezze di 1440 e 375. Nessun livello escluso.

Un testo è un campo stampabile, una stringa del piano, un nodo di testo o un attributo letto dopo il montaggio o un'interazione. Le ripetizioni contano. Ogni difetto distinto per vista conta una volta. Il confronto con le eccezioni include personaggio, lingua, eventuale larghezza, rilievo e lista esatta dei livelli. La prova in happy-dom importa il JSON perché l'URL del modulo nello schema è HTTP. Il test ordinario ne valida schema, duplicati e titoli delle prove.

La lingua si controlla con un lessico di etichette IT/EN, nomi tradotti, parole inglesi frequenti e forme grezze. Un titolo bibliografico in `.detail-source` corrispondente al titolo originale del loader è un nome proprio. Identità e collisioni sono per tipo di voce e lingua. Il confronto con il nome del loader riporta al medesimo nome nelle diverse viste. I numeri di riferimento sono quelli di `readSheet`, condivisi con l'app. Il controllo è sulla coerenza di visualizzazione. La verifica indipendente delle regole compete agli altri strati.

I due ordini invertono pagine, sottoschede, righe e pulsanti. La navigazione di pagina e di classe viene ripetuta a ogni livello. I comandi per voce vengono esercitati alla prima comparsa per personaggio, lingua, larghezza e direzione. La risposta di una riga di piano fa parte della chiave, quindi il posto vuoto e il posto compilato fanno due giri ciascuno. Un'apertura con ritorno vale un comando, una linguetta attivata vale un comando. Il conteggio esclude i clic ausiliari per tornare alla schermata iniziale. Il Ladro ha la finestra del racket. Il Bardo senza dedizioni con finestra propria ha il selettore vuoto previsto da `ClassModalHost.tsx:119–132`.

## Comandi eseguiti

Test iniziali con `CERT_PARTI=14 CERT_PARTE=0`, un comando alla volta, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/strati/scheda.cert.test.ts`
- `npx vitest run --config vitest.cert.config.ts src/certificazione/strati/comandi.cert.test.ts`
- Dopo aver raggruppato per classe le otto azioni comuni, ripetuti i tre test di stampa e piano e il file dei comandi con `-t "controlla tiri|ripristina i valori|usa i dadi"`. Verdi 3/3 e 3/3 selezionati, in 110,67 s e 354,73 s. Il percorso principale era già verde nel giro completo del file. I conteggi coincidono. Le ripetizioni non sono sommate nella tabella.
- Prima del riallineamento, `npx vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --silent` con 343/344 verdi. Unico rosso il numero fisso di voci a zero in `eccezioni.test.ts:329`. Schema e prove positive verdi.
- Dopo l’aggiornamento di `NUMERO_VOCI` da 0 a 4, `npx vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.maxForks=2` ha superato 165/165 test in 15,89 s.
- `npx tsc -b --noEmit` e `npx eslint` sui quattro file TS verdi.
- `test:guardie` e `check:delegato` non eseguiti. Il brief limita le prove ai file indicati e a due fork, senza PR.

## Test visti rossi prima del fix

`src/certificazione/eccezioni.test.ts:329` attendeva zero voci e ne trovava quattro.

`scheda.cert.test.ts`, verifica della scelta di Viking Shieldbearer e delle competenze. Prima raccolta senza modulo scheda, poi mancavano lo storage in Node e l’URL file dello schema in happy-dom. Il primo confronto ha segnalato 428 casi, inclusi tratti non ancora tradotti e un composto inglese nel corpo di una frase. Il segnaposto di Viking Shieldbearer è rimasto rosso prima delle due eccezioni. La prova positiva verifica la scelta registrata, la comparsa del segnaposto e la sua assenza sotto soglia.

`comandi.cert.test.ts`, apertura e chiusura in due ordini. Prime prove diagnostiche interrotte dopo aver visto i casi di titoli delle fonti e cambi di posizione dei talenti. Il test di tiri, progetti, compagni, repertorio e tratti è stato visto rosso sulle 320 occorrenze nelle azioni prima di aggiungere le eccezioni. Il lettore delle prove positive ha segnalato una variabile locale omonima della funzione it di Vitest, ora rinominata nomeIt. Le prove sintetiche del rilevatore e del partizionamento e la prova di ripristino sono nate con il banco, senza una correzione dell'app da provare.

## Checklist

1. Prove viste rosse elencate sopra.
2. IT ed EN esercitati, nessun testo nuovo dell'app.
3. Controllo automatico di lingua e segnaposto con i limiti indicati sotto.
4. Risoluzione dei talenti tramite getFeatById e delle magie con getSpellByStoredId. Nessun registro di regole nuovo.
5. Tutti i livelli in salita. La prova dell'eccezione copre anche il livello precedente.
6. Nessuna modifica alle condizioni situazionali.
7. Nessuna modifica al salvataggio dei dati derivati.
8. Stessi copioni a 1440 e a 375.
9. Nessuna modifica al calcolo di effetti.
10. Conteggi dai risultati dei test. Limiti in «Non verificato».
11. Nessuna regola di gioco implementata. Per il difetto di presentazione si veda la description sopra.
12. Advisor non disponibile.
13. Nessuna estensione a oggetti o talenti.
14. File mirati del brief e guardie su piano, eccezioni e dipendenze. Nessuna PR.
15. Lettori e passaggi elencati in «File e comportamento».
16. Controlli di unicità, ripristino di storage, DOM, globali e moduli finti.

## Advisor

Nessuna consultazione, strumento assente.

## Da ricontrollare nel browser

Nessuna modifica all'app. Per riprodurre i difetti, aprire la stampa di rogue-01 al 9° e leggere le competenze di pagina 1 in entrambe le lingue. Aprire anche Inganno e poi Mentire a 1440 e 375.

## Non verificato

Giro intero, altri semi, CI, build, suite generale, browser, impaginazione e dadi 3D esclusi dal brief. Happy-dom non misura la visibilità CSS. Il rilevatore linguistico è euristico. Le etichette e le parole non comprese nel lessico possono sfuggire. Nella prosa inglese un composto può coincidere con uno slug, come call-and-response. Il test cerca gli slug isolati e quelli incorporati in etichette.

Il giro opera per selettori sulle voci presentate dalle schede costruite. Non dimostra automaticamente che un nuovo pulsante introdotto nell'app sia censito. Il contenuto si confronta con il nome, il livello o i contatori quando la voce ha un riferimento nel piano o nella scheda. Per le finestre generiche senza riferimento si controllano apertura, presenza di contenuto, testi e chiusura. Non si effettuano acquisti, conferme di cambi, attivazioni di risorse o tiri. Eventuali nuovi casi nelle altre 13 parti restano da classificare.

## Decisioni richieste

Il coordinatore riallineerà `NUMERO_VOCI` all’unione con L7 e L8. Nessun intervento sull'app in questo lotto.

ESITO: personaggi 4, livelli montati 80, testi controllati 5.772.919 (rossi 344: difetti app 2), comandi 30.796, test 351/351 verdi (risultati cumulativi dopo la verifica mirata).
