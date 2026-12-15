# Lotto 3F-a: N07, compagni

Branch `claude/fix-3f-n07` da `lavoro/migliorie-6`. Decisione dell'utente (2026-11-28): il compagno di classe compare anche nella scheda Compagni e la finestra della classe aggiunge la specializzazione. Le 5 scelte di disegno sono state confermate dal coordinatore prima del codice.

## Fonte di verità

I quattro campi `rangerCompanion` / `druidCompanion` / `commanderCompanion` / `championCompanion`, estesi con nome, note, specializzazioni, taglia, velocità del Corridore, tratto dell'Auspicio e `separateFromPets`. La scheda Compagni mostra una carta **ricavata** da lì (`classCompanionPets`), mai salvata in `pets[]`. Scheda e finestra usano lo stesso calcolo (`calculateCompanionStats`, spostato in `companionStats.ts` e riesportato da `petStats.ts`: senza lo spostamento si apriva un ciclo di import che rompeva 12 file di test).

## Cosa fa

- Carta di classe nella scheda Compagni (per prima, quindi è quella che «Cacciare la Preda» legge per il Ranger): PF, specializzazione, scelta agile/selvaggio e nome modificabili; niente «Elimina» né spunte megafauna/addestrato; senza nome mostra il nome del tipo.
- Finestra della classe: gli stessi bottoni della specializzazione della scheda Compagni (`CompanionSpecializations`).
- La linguetta «Compagni» compare quando c'è un campo di classe (il nome «Destriero fedele» non bastava a farla comparire).
- Le azioni del compagno animale nella scheda Azioni valgono anche per il solo compagno di classe.
- L'esportazione del personaggio porta con sé il tipo di compagno del Custom Pack scelto per la classe (senza, una voce unita avrebbe perso la definizione).
- Cambiare tipo conserva nome e scelte.

## Cosa vede l'utente all'apertura di una scheda salvata

| Scheda salvata | Dopo l'apertura |
|---|---|
| compagno solo di classe | una carta nella scheda Compagni; i dati salvati non cambiano |
| solo voce nella scheda Compagni | come prima |
| stesso tipo in entrambi | **una carta sola**: nome, note, specializzazioni, taglia, velocità, tratto, scelta agile/selvaggio e PF della voce (dove differiscono vince la voce); la voce sparisce da `pets[]`. Non ha più «Elimina»: segue il talento di classe |
| tipo diverso | due carte |
| voce megafauna o addestrata | due carte |
| più voci uguali | si unisce solo la prima; con più classi e stesso tipo la prende la prima (ranger, druido, comandante, campione) |

Chi ha Beastmaster Dedication, Mammoth Lord Dedication o Undead Master Dedication può avere più compagni: **nessuna unione**, restano la carta di classe e la voce (e il segno `separateFromPets` le tiene separate anche se la dedizione viene poi tolta). Sono le tre dedizioni la cui descrizione ammette più compagni; Additional Companion e Lead the Pack richiedono Beastmaster.

L'unione avviene una volta (`separateFromPets`). Il segno viene messo anche quando, nella versione nuova, si aggiunge un compagno animale dalla scheda o si sceglie quello di classe con una voce già presente: il secondo compagno voluto non viene fuso al caricamento dopo. Una voce non si unisce se il talento di classe è in uno slot d'archetipo con Archetipo Gratuito spento.

Limite: la voce unita sparisce anche se in seguito il talento di classe viene tolto (la carta di classe si nasconde col talento e torna con lui; i dati restano salvati).

## Cambio di numeri

Per le carte di classe lo stadio e i posti di specializzazione contano **tutti** i talenti da compagno, come la scheda Compagni (prima il modale contava solo quelli della sua classe). Dove c'è un talento di un'altra fonte i numeri del modale possono salire.

Esempio (test «un talento da compagno di un'altra fonte…»): Ranger di 8° con lupo e Mature Beastmaster Companion.

| | stadio | PF | CA | morso |
|---|---|---|---|---|
| prima | giovane | 70 | 23 | 1d8+2 |
| ora | maturo | 78 | 24 | 2d8+3 |

### Cambiano anche le carte unite nella scheda Compagni

Una voce unita segue da quel momento le regole della carta di classe (test sulle schede con il doppione):

| voce prima dell'unione | prima nella scheda Compagni | dopo |
|---|---|---|
| mai toccata (salvata «giovane»), con un talento Incredibile al livello corrente e nessuna scelta nel campo di classe | agile | **agile**: l'unione salva la scelta che la scheda mostrava (revisione del coordinatore). Una scelta già fatta nel campo di classe resta; sotto il livello del talento non si salva niente |
| selvaggia o agile, con un talento Specializzato e nessuna specializzazione | Percezione da esperto, senza aumenti da specializzato | con gli aumenti generici (Percezione da maestro): i numeri salgono |

Restano come nel modale di prima: senza la scelta di Incredibile il compagno è «maturo»; con un talento di specializzazione e nessuna specializzazione scelta restano gli aumenti generici (i numeri delle schede salvate non cambiano). Con la specializzazione scelta si aggiungono i suoi aumenti e la sua voce nelle capacità.

## Audit

- `compagni.known.ts`: tolte `compagno-di-classe-assente-dalla-scheda-compagni` (24) e `modale-senza-scelta-della-specializzazione` (10).
- `compagniAnimaliLib.ts`: cambia solo il lato «modale», che ora sceglie Distruttore col setter del campo di classe; il lato scheda Compagni è invariato.
- `testoItComponenti.ts`: monta `CompanionSpecializations`.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; file nuovo `class-companion.css`, importato da `PetsPanel`.
- Elementi toccati: `.pets-panel .pet-class-name` (nuovo: campo del nome nel titolo della carta di classe).
- Non misurato: nessuna schermata del QA ha un compagno di classe nella scheda Compagni.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.pet-class-name` | non c'era | non misurato (altezza minima 32 px) | non c'era | non misurato (altezza minima 44 px) |

## Controlli

- Test nuovi, rossi prima: `classCompanionUnified.test.ts` (carta = modale, migrazione sulle fixture `Q18-ranger-gittata-L8` e `C-ranger-compagno-custom`, in entrambi, tipo diverso, idempotenza) e `PetsPanel.classCompanion.test.tsx`. I componenti sono stati provati dopo l'implementazione.
- `test:guardie`: verde (la prima corsa aveva trovato un ciclo di import e una lettura grezza di `feats` nella migrazione, corretti).
- `audit:effects`: un rosso (componente non montato in testoIt), corretto; `testoIt` e `testoItEn` rilanciati e verdi. L'audit intero non è stato ripetuto dopo.
- `qa:lingua-layout --solo` classi Champion, Commander, Druid, Ranger, `classe-druid-compagno` e `compagno-*`: VERDE, 20 schermate@larghezza, 0 voci.
- Lint: 0 errori, 62 avvisi (tetto 62). `check:delegato --base origin/lavoro/migliorie-6`: VERDE (esito finale nel messaggio al coordinatore). Gli avvisi sugli stili in linea di `CompanionSpecializations.tsx` sono codice spostato da `CompanionView`, non stili nuovi.
- Dopo l'ultima modifica alla migrazione: `classCompanionUnified`, `importCycles`, `rawFeatsReads`, `qaFixtures`, `sheetTabs` verdi; le guardie intere non ripetute.

## Limiti e file fuori area

- Se il talento Incredibile viene da un'altra fonte (per esempio il Signore delle bestie), la finestra della classe non offre la scelta agile/selvaggio (il posto nel piano esiste solo per il talento di classe): si sceglie dalla carta nella scheda Compagni.
- `docs/MAPPA-APP.md` §2.14 aggiornata (N07 non è più aperta).
- Revisione di #414 (1 media, 1 bassa): corrette, con 11 test visti rossi prima del fix (scelta «agile» all'unione, i sette talenti Incredibile, le tre dedizioni).
- Consiglio per il QA: una schermata della scheda Compagni sulla fixture Q18; oggi nessuna mostra una carta di classe.

## Dopo l'unione: i due rossi di testoIt completo

- `PetPreyBenefits` ora si monta (la carta di classe nella scheda Compagni mostra «Contro la preda cacciata»): tolta la sua voce da `NON_MONTATI` e aggiunta al campione la voce `PetsPanel` sulla fixture Q18 (`nelCampione: true`: i pannelli di norma sono del giro completo). Percorsi non rigenerati.
- «Move» a schermo nella descrizione di «Ghosts in the Storm» (Cineticista, `ImpulsePanel` QFA-02): il rimando `Effect: Ghosts in the Storm (Move)` teneva il qualificatore in inglese; `parseUUIDAnnotation` ora lo rende «(Movimento)», la parola del tratto già in uso (`traits.move`). Nessun termine nuovo. Test rosso prima in `uuidEffettiIt.test.ts`.
- Esito: testoIt completo (`AUDIT_FULL=1`) verde, 12 test.

## Non verificato

- Suite completa, `test:isolated`, build (CI); `qa:flussi`.
- Nel browser: la carta di classe nella scheda Compagni (nessuna schermata del QA l'ha).

## Da ricontrollare nel browser

- Scheda Compagni di un Ranger con compagno di classe (fixture Q18), 1440 e 375: una carta, nome scrivibile nel titolo, nessun cestino.
- Finestra Ranger di 16° o più, scheda del compagno: bottoni della specializzazione leggibili, numeri che cambiano.
- Una scheda con lo stesso compagno nei due posti: dopo l'apertura una carta sola con nome e PF della voce.

## Test visti rossi prima del fix

- `classCompanionUnified.test.ts`: rosso prima del codice solo perché i moduli e i setter non esistevano (il file non si caricava); le singole asserzioni non sono state viste fallire una per una. «Destriero fedele» è stato visto rosso a metà lavoro (`COMPANION_SOURCES is not defined`). Il test sul «cambio di numeri» è nato dopo il codice.
- `PetsPanel.classCompanion.test.tsx`: nato dopo i componenti, mai rosso.
- Il difetto visto prima del fix sono le due righe di `compagni.known.ts` (24 e 10 casi), ora tolte.

test:guardie: VERDE (63 file della corsa principale, 12 della corsa audit, 1 isolato). In più i 28 file di test che nominano compagni, `PetsPanel` o le quattro finestre di classe: 381 test verdi.

## Checklist

1. Test rosso prima: **parziale**, vedi sopra.
2. Stringhe in due lingue: sì; nessuna chiave nuova, solo chiavi esistenti.
3. Nomi inglesi in italiano: sì; testoIt e testoItEn verdi.
4. Slug e `_id`: sì; test della migrazione col talento salvato come slug, oltre alla forma con `_id`. La lettura dal loader avviene solo sulle schede con un campo di classe non ancora unito.
5. Livello: sì; specializzazione salvata scendendo di livello e di nuovo letta salendo.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati: sì; la carta di classe non entra mai in `pets[]` (test).
8. Desktop e mobile: stessa `PetsPanel`; non guardato nel browser con un compagno di classe.
9. Doppia applicazione: sì; il calcolo è uno solo.
10. Report e codice: sì.
11. Regola dal manuale: nessuna regola nuova; i PF dell'esempio tornano con le tabelle del manuale (6 + (6 + Cos) per livello).
12. Advisor: sì.
13. Estensione ad altri oggetti: non applicabile.
14. Test di tutta l'area: sì (sopra).
15. Strade dello stesso dato: linguetta, scheda Compagni, finestra di classe, azioni, esportazione col Custom Pack, Cacciare la Preda (primo compagno della scheda). La stampa non legge `pets`.
16. Collisioni: le carte di classe hanno id `class-companion-<fonte>`, mai salvati.

## Advisor

Due consultazioni. Prima del codice: tenere i campi di classe come fonte, controllare linguetta, specializzazione non scelta, scelta di Incredibile, altri lettori di `pets` e fixture, e le domande al coordinatore. Prima della PR: dichiarare i cambi di numeri sulle carte unite, test con l'id in forma slug, controllo dell'archetipo uguale a quello di `hasCompanionFeat`, limiti nel report.

## Decisioni richieste

Nessuna.
