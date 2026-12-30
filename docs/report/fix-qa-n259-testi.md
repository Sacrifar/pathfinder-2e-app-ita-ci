# Fix del QA n259: testi, temi e GM

## Esito

Fatti i 5 punti, i 3 rilievi della revisione #600 e il nuovo nome «Danza del Brocchiere». Branch `claude/fix-qa-n259-testi`, base `lavoro/migliorie-6` `e01c5dd1e`, PR #600 in bozza. Le misure nel browser le fa il QA.

## File e comportamento

1. **Brocchiere** (`src/data/i18n/equipment.it.json`): «con il tuo bucclero» diventa «con il tuo brocchiere». Era l'unico «bucclero» nei testi italiani; «brocchiere» è la resa già usata per il nome dell'oggetto.
2. **Esemplare, tema scuro** (`src/styles/exemplar-modal.css`): il riquadro della schermata del QA è quello della linguetta Scintilla; «Ikon selezionati» c'è anche nella Panoramica. Sono scuri entrambi, e con loro le altre superfici chiare della stessa finestra (Scintilla, righe della linguetta Ikon, filtri, talenti, avviso, barra di scorrimento), con i token `--desktop-*`. Le classi generiche (`.warning-message`, `.feat-item`, `.feat-name`) ora valgono solo dentro la finestra: il CSS è caricato in modo pigro, quindi prima «sporcavano» il resto della scheda solo dopo aver aperto la finestra.
3. **Tracker del GM** (`src/styles/gm-session.css`): il layout stretto già esistente (nome e pulsanti sopra, PF/CA/condizioni sotto) scatta sotto i 560 px di tracker invece che sotto i 500. **Larghezze stimate, non misurate** (dalla schermata del QA): circa 505 px a 1280 e circa 590 a 1440 con la barra aperta; 1366 sta vicino alla soglia e va misurato. Le righe a 1280 diventano più alte (atteso circa 98 px come a 800, prima 74).
4. **Spadaccino d'archetipo** (`SwashbucklerArchetypeModal.tsx`): tolta la riga «Fonte». Scelta: in quella finestra e nel pannello situazionale la fonte scritta è sempre `manual`, che al tavolo non dice nulla; un'etichetta «Manuale» sarebbe rumore. La regola CSS `.panache-source` resta, ora inutilizzata.
5. **Shade (Cripta dei Morti)** (`creatures-descriptions/n2a-01.it.json`, `creatures-mc-texts/t02.it.json`): «I rinchiusi» e «Gli ingabbiati» diventano «Gli Ingabbiati». Chiavi inglesi invariate.

Altri lettori controllati: le classi `ikon*`/`spark*` sono usate solo da `ExemplarModal`; i testi creature sono letti da `summonTexts`/`creatureDescriptions` (cambia solo l'italiano); `panacheSource` è mostrato solo dalla finestra d'archetipo; `.gm-session-tracker-panel` è solo in `SessionPanel`, quindi la nuova soglia vale ovunque quel pannello sia montato da 768 px in su (anche la tabella condivisa dei giocatori), e nessuna costante JS ripete la vecchia soglia di 500. Non toccate le finestre di opzioni di armi, armature e scudi, il dettaglio oggetti e la vendita.

**Aggiunte dopo la prima consegna:**
- Decisione utente (riferita dal coordinatore): il talento «Buckler Dance» è **«Danza del Brocchiere»** (`feats.it.json`, glossario). «Scudetto» resta solo negli oggetti Scute ed Escutcheon.
- Revisione #600, M1: anche la finestra dello Spadaccino di classe (`SwashbucklerModal.tsx`) non mostra la fonte quando è `manual` (Panache acceso dal pannello situazionale); le azioni vere restano («Fonte: Rotolare Attraverso»).
- Revisione #600, B1: «nessun ikon / risultato / talento» usano `--desktop-text-muted`.
- Revisione #600, B2: in `exemplar-modal.css` anche `.class-info`, `.section-title`, `.subsection-title`, `.class-description` e `.filter-group` valgono solo dentro la finestra (o i suoi filtri).

## Comandi eseguiti

- Vitest mirati (`maxForks=2`): `ExemplarModal*` 18 verdi; `qaN258Classi` + `SF2Qa1eModals` 7 verdi; `qaN259Testi` 2 verdi; `creatureDescriptionsShared` 13 verdi; tracker e CSS del GM (6 file) 46 verdi.
- `npx eslint` sui file TypeScript toccati: pulito.
- Dopo la revisione: `qaN258Classi`, `SF2Qa1eModals`, `ExemplarModal*`, `qaN259Testi` verdi (31 test).
- test:guardie: tutto verde in 540 s (dopo l'ultima modifica ai testi).
- Orfani delle creature (config isolata, 3 file): 5 test verdi. Dopo, nessun testo di creature è cambiato.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b` e lint puliti).

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova (una tolta in entrambe).
3. Nomi inglesi nell'interfaccia italiana: sì, tolto `manual`.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì per il codice; da misurare nel browser.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola di gioco.
12. Advisor: sì (sezione «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, lanciati i test che citano i file toccati.
15. Tutte le strade dello stesso dato: sì (vedi «Altri lettori controllati»).
16. Collisioni e doppioni: sì, chiavi dei testi creature invariate.

## Test visti rossi prima del fix

- `ExemplarModal.temaScuro.test.ts` › «nessuno sfondo chiaro…» e «i titoli «Ikon selezionati»…»
- `qaN258Classi.dom.test.tsx` › «Archetipo (QA n259): col Panache dato a mano nessuna «Fonte: manual»»
- `qaN259Testi.test.ts` › Buckler e Shade
- `gmTrackerNomi.css.test.ts` › «la riga va su due piani sotto i 560 px di tracker»
- `qaN258Classi.dom.test.tsx` › «Spadaccino di classe (revisione #600)…»
- `ExemplarModal.temaScuro.test.ts` › «revisione #600 B1…» e «revisione #600 B2…»
- `qaN259Testi.test.ts` › «il talento Buckler Dance è «Danza del Brocchiere»»

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole in `exemplar-modal.css` (file della sola finestra) e in `gm-session.css` (tracker del GM, dove c'era già la soglia).
- Elementi toccati: riquadri dell'Esemplare; `.gm-session-tracker-panel .gm-combatant-main` e `.gm-combatant-line`.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| riquadri dell'Esemplare | non misurato: nessun browser | solo colori e bordi di 1 px | non misurato: nessun browser | solo colori e bordi di 1 px |
| riga del tracker del GM, altezza (1440, barra aperta) | 58 px (QA n259) | attesa 58 px, non misurato | n.a. (regola da 768 px) | n.a. |
| stessa riga a 1280, barra aperta | 74 px (QA n259) | attesa circa 98 px, non misurato | n.a. | n.a. |

## Da ricontrollare nel browser

- `Q20-esemplare-ikon-L10`: apri la finestra dell'Esemplare («Gestione Esemplare») e passa per le linguette Panoramica, Ikon, Scintilla Divina e Talenti, a 1440 e 375. Atteso: nessun riquadro bianco o chiaro; i due riquadri «Ikon selezionati» hanno sfondo grigio scuro e testo chiaro.
Tracker del GM. Fixture: sessione GM (5181) con l'incontro di G3 del QA n259 (due «Arcidrago della Palude (Incantatore)»), avviato in sessione, righe chiuse. **Regola da verificare:** a ogni larghezza misura `.gm-combatant-list` (`clientWidth`); sotto 560 px la riga ha nome e pulsanti sopra e PF, CA e «+» sotto (alta circa 98 px); da 560 px in su è su una riga sola (circa 58 px). In entrambi i casi si leggono il nome e il numero (« 1», « 2»), mai «Arci…».

- 1280×800, barra aperta (tracker atteso circa 505 px): due piani, righe circa 98 px, nome leggibile almeno fino a «Arcidrago della Palude…» + « 1» / « 2».
- 1366×768, barra aperta (larghezza non stimabile con sicurezza, vicina alla soglia): annota la larghezza; layout come dice la regola; del nome si legge almeno «Arcidrago…» + numero. Se il tracker è tra 560 e 580 px e il nome è tagliato prima, è un KO della soglia.
- 1440×900, barra aperta (tracker atteso circa 590 px): una riga di 58 px, nome circa 142 px come nel QA n259. Se il tracker misura meno di 560 px è un KO della soglia.
- 1440×900, barra chiusa: una riga di 58 px, nome circa 204 px (invariato).
- 950×800 (colonna unica): nessuna riga rotta né pulsante fuori dalla riga; layout come dice la regola.
- `Q40-guerriero-spadaccino-evasiveness-L12`, finestra d'archetipo → linguetta Panache → «Ottieni Panache». Atteso: «Hai Panache!» e nessuna riga «Fonte».
- `QLV-10-spadaccino-L1`: accendi il Panache dalla sua spunta nel pannello situazionale, poi apri «Gestione Spadaccino» → Panache. Atteso: «Hai Panache!» senza riga «Fonte». Poi «Usa Finalizzatore (Perdi Panache)» e «Rotolare Attraverso»: «Fonte: Rotolare Attraverso».
- Dopo aver aperto e chiuso la finestra dell'Esemplare (`Q20-esemplare-ikon-L10`), apri la linguetta degli oggetti magici e la finestra di un talento d'archetipo: titoli chiari su scuro, senza bordo chiaro.
- Sfoglia → Talenti → cerca «Brocchiere»: il talento si chiama «Danza del Brocchiere».
- `O3S3-guerriero-rune-armatura-scudo-L8` → aggiungi lo scudo «Brocchiere» e aprine il dettaglio. Atteso: «con il tuo brocchiere finché hai quella mano libera».
- Pannello GM → Archivio creature → cerca «shade dead vault» → apri «Shade (Cripta dei Morti)». Atteso: la descrizione inizia con «Gli Ingabbiati vengono inviati»; la capacità «Incarnazione Planare - Cripta dei Morti (Gli Ingabbiati)» contiene «Gli Ingabbiati vengono mandati».

## Advisor

Una consultazione: segnalati il selettore `.filter-group select` rimasto globale (ora limitato a `.ikons-filters`), le larghezze del tracker presentate come misure (ora stime), «Danza dello Scudetto» da far decidere e le ricette del QA incomplete.

## Non verificato

Layout vero (nessun browser: DELEGA lo vieta se il brief non lo chiede); suite completa, `tsc -b`, audit e build (del coordinatore).
