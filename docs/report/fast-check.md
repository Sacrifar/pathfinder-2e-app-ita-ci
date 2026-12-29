# Prove a sequenze casuali (fast-check)

## Esito

Fatto. fast-check 5.0.1 è una devDependency e sta solo nei test. Due file provano sequenze casuali di gesti coi comandi veri dell'app; col seme e i casi della CI ritrovano tutti i sei stati difettosi indicati. Sul codice di oggi sono verdi. Un difetto nuovo, basso, è segnalato sotto e non corretto.

## File e comportamento

- `src/utils/grantOwnership.sequenze.test.ts`: talenti concessi. Prese, sostituzioni, rimozioni (riga o casella), «Svuota», livelli, riaperture, risposte. Sette famiglie di talenti in una tabella letta dalle descrizioni.
- `src/components/desktop/RestModal.risorse.dom.test.tsx`: focalizzazione, innati giornalieri, Studious Capacity, PF. Livelli, talenti tolti e ripresi, spese, danni, cure, riaperture, esportazione e importazione; «Rifocalizzare» e riposo lungo passano dai pulsanti veri.
- `src/utils/__fixtures__/sequenzeCasuali.ts`: seme fisso, `FC_CASI` e `FC_SEME`, fallimento stampato come sequenza ridotta («prendi beastbrood (class 6) → prendi gildedsoul (ancestry 1)»).
- `src/utils/importCycles.test.ts`: la guardia che tiene il banco fuori dall'app ora ferma anche gli import di fast-check e dell'aiuto comune.
- `docs/COMANDI.md`: come fare un giro lungo.

Altri lettori controllati: nessuno, il codice dell'app non cambia.

## Difetti ritrovati

Seme e casi della CI (50 per prova; seme 1 per le concessioni, 20261223 per le risorse), sul codice di allora con i soli file di test portati.

| Commit | Esito | Trovato al caso | Sequenza ridotta |
|---|---|---|---|
| `8acfcb52e` | rosso, 5 famiglie su 7 | 6, 8, 10 | shieldmarshal-dedication (ancestry 1) → gildedsoul al suo posto: concede senza requisito |
| `8acfcb52e` | (Sapienze) | 8 | additional-lore Devil (class 10) → hellbreaker-dedication (ancestry 1) → togli additional-lore: manca la Sapienza Devil |
| `e29cfa83c` | rosso, 4 famiglie | 6, 10 | shieldmarshal-dedication (ancestry 5) → gildedsoul (ancestry 1): Courtly Graces doppio |
| `e29cfa83c` | (artigianato) | 50 | aumento in Artigianato al 7° → fleet (class 6) → stonemason's-eye al suo posto: la concessione manca, passando dal posto vuoto c'è |
| `5a00ada26` | rosso, 4 famiglie | 6, 10 | shieldmarshal-dedication (ancestry 5) → gildedsoul (ancestry 1): Courtly Graces doppio |
| `1a4fa1f3e` | rosso, 1 famiglia | 6 | aumento in Artigianato al 7° → specialty-crafting (ancestry 5) → stonemason's-eye (ancestry 1): copia data dal 1° a chi ha il requisito solo dal 7° |
| `ef2d902ab` | rosso | 1 (scritta a mano) | usa fey-disguise → livello 1 → livello 18: l'uso torna |
| `f40777b0d` | rosso | 47 (Bardo), 31 (Guerriero) | spendi un punto → togli listener's-boon → riprendilo: il punto torna |

Le risorse hanno anche cinque sequenze scritte a mano (`sempre`), provate per prime con qualunque seme e in più dei 50 casi: il numero del caso le conta.

I semi sono scelti perché bastino pochi casi: su sei semi provati a 60 casi (prima del correttivo), il 4 trova solo `1a4fa1f3e` e il 5 lo manca; per `f40777b0d`, a 50 casi, quattro semi su sei non bastano. La CI quindi ferma il ritorno di questi difetti; per cercarne di nuovi servono i giri lunghi. Chi cambia un generatore deve rifare questa prova, perché lo stesso seme darà altre sequenze.

## Correttivo dopo la revisione (2026-12-23)

Rotture messe una alla volta nel codice di oggi, in una copia di prova, col seme e i casi della CI. Prima del correttivo erano tutte verdi in CI.

| Rottura | Esito | Trovata al caso |
|---|---|---|
| G5, togliere un talento cancella le risposte degli altri (`choices` e `choiceMap`) | rosso, le 5 famiglie con una risposta | 6-27 |
| R2, l'uso innato speso si dimentica scendendo di livello | rosso, Bardo e Guerriero | 1 |
| R3, il riposo non ridà gli innati | rosso, Bardo e Guerriero | 2 |
| R5, il riposo a livello basso non ridà gli innati nascosti | rosso, Bardo e Guerriero | 3 |
| R8, lo stesso per Studious Capacity | rosso, Bardo (il Guerriero non ce l'ha) | 4 |
| R10, la ferita vecchia torna dopo il riposo | rosso, Bardo e Guerriero | 5 |

- La risposta del giocatore a ogni suo talento si confronta a ogni gesto. Se sparisce solo `choices` la prova resta verde: l'app la ricostruisce da `choiceMap`.
- «Sostituire = svuotare e riprendere» confronta anche posto, risposte e chi concede, e non salta più quando una fonte perde il requisito (vedi Esclusioni).
- Sapienze: al posto di Dwarven, Elven e Orc Lore, che fissano la materia, ci sono Wisdom from Another Life, Past Life e Nephilim Lore, che la lasciano al giocatore.
- `FC_SEME=0` vale 0; `FC_CASI=0`, e ogni valore non intero, dà un errore che dice che cosa serve.

## Difetto nuovo (basso, non corretto)

**Woodworker** («You gain the Specialty Crafting skill feat for woodworking»): nei dati la lavorazione non è fissata e la voce concessa prende la risposta di quella che sostituisce o copre. Prendi specialty-crafting con «pottery» (class 6) → prendi woodworker al suo posto: la voce di Woodworker dice «pottery»; passando dal posto vuoto resta senza risposta. Con elemental-trade al posto di specialty-crafting dice «stonemasonry».

## Esclusioni

- **Concessioni di secondo grado** (Ancestral Paragon e simili): nessuna famiglia le contiene.
- **Voci condizionate da una competenza che sale o cade**: la voce si pretende solo dal livello più alto che il requisito ha avuto dalla presa in poi, e mai se è mancato. Copie e fonti si controllano lo stesso.
- **«Sostituire = svuotare e riprendere»**, una parte fuori dal confronto. Le scelte del giocatore e gli altri talenti concessi si confrontano sempre per intero, anche quando svuotando il posto una fonte perde l'addestramento.
  - Se mentre il posto è vuoto un talento passa a una fonte rimasta, di quel talento si confronta solo da che livello vale, non chi lo concede: la voce già presa resta a lei, quindi le due strade danno giustamente fonti diverse. Se la fonte rimasta è condizionata, non si confronta nemmeno il livello: la voce copre dal livello della riga e non da quello del requisito (stesso lavoro aperto, gruppo 4). Caso trovato: aumento in Artigianato al 7° → elemental-trade (class 2) → stonemason's-eye (ancestry 1) → web-weaver al posto di elemental-trade. Sostituendo, Specialty Crafting «weaving» c'è dal 2°; svuotando prima, resta quello di Stonemason's Eye, valido solo dal 7°, e Web Weaver non dà il suo.
- **Spesa attribuita alla fonte sbagliata nella sostituzione**: per la sola focalizzazione, i punti rimasti non si controllano finché le fonti prese non sono confrontabili con quelle dell'ultimo gesto (una uscita e un'altra entrata). Massimo e limiti si controllano sempre. Innati e Studious Capacity non si sostituiscono mai nello stesso posto.
- **PF temporanei personalizzati**: nessun gesto li crea.
- **Woodworker**: la risposta della sua voce non si confronta.
- **water-sprint** di Student of Water: ammesso ma non preteso (chiede un grado più alto, che il modello non segue).

## Comandi eseguiti

Uno alla volta, `maxForks=2`.

- I due file col seme della CI: verdi. In locale circa 11 s le concessioni e 9 s le risorse.
- Giri lunghi sul codice di oggi: concessioni con `FC_CASI=700`, semi 1-6, 42 prove su 42 verdi; risorse con `FC_CASI=500`, semi 1-5, 10 su 10 verdi.
- Test vicini (`rimozioneConcessi`, `focusPool*`, `innate*`, `longRest`, `importCycles`, tutti i `RestModal*`): verdi.
- `npx tsc -b`, eslint sui file toccati, `git diff --check`: puliti.
- `npm run test:guardie`: tutto verde in 591 s (6.273 prove passate, 35 saltate).
- `check:delegato -- --base 8b8f17025`: verde.
- Dopo il correttivo: seme della CI verde (circa 9 s le concessioni, 10 s le risorse); semi 0, 2, 3, 4 e 5 verdi, 35 prove su 35 per le concessioni (`FC_CASI=700`) e 10 su 10 per le risorse (`FC_CASI=300`); `importCycles`, `rimozioneConcessi` e tutti i `RestModal*`, `tsc -b`, eslint, `git diff --check` e `check:delegato` verdi. `test:guardie` non è stato rifatto per intero: solo la guardia degli import.
- Dopo il ritocco (tolta l'esclusione delle fonti che perdono l'addestramento), concessioni: seme della CI verde, semi 2, 3, 5 e 6 verdi (28 prove su 28, `FC_CASI=700`); G5 e i quattro commit vecchi rossi agli stessi casi; `tsc -b`, eslint e `git diff --check` puliti.

## Checklist

1. Test rosso prima del fix: sì, sui sei commit della tabella.
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app.
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: sì, le schede hanno gli `_id` alla presa e gli slug dopo la riapertura, e i confronti passano da `getFeatById`.
5. Livello: sì, sotto e sopra la soglia di ogni talento, più volte per sequenza.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati salvati: sì per le risorse seguite, con riapertura, esportazione e importazione.
8. Desktop e mobile: n.a., nessuna schermata cambia.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, numeri presi dai giri finali.
11. Regola dal manuale: le regole attese sono quelle decise nelle correzioni già unite e nelle `description` dei talenti; nessuna regola nuova.
12. Giro di critica: sì. La prima versione delle concessioni era verde anche sul codice vecchio (mancava la regola «senza requisito nessuna copia nuova» e molti gesti andavano a vuoto). I giri lunghi hanno poi trovato due errori del modello, non dell'app: l'addestramento che arriva prima a talento già preso, e il confronto fra sostituire e svuotare, che guardava il livello della riga invece di quello effettivo.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, vedi Comandi eseguiti.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: sì, una copia per fonte e nessuna voce senza fonte.

## Test visti rossi prima del fix

- `grantOwnership.sequenze.test.ts` e `RestModal.risorse.dom.test.tsx`: la tabella sopra.
- Le stesse due prove sulle sei rotture del correttivo.
- `importCycles.test.ts` › «è rossa anche su fast-check…»: prova la guardia su import finti; il revisore l'ha vista rossa su un file vero.

## Da ricontrollare nel browser

Niente.

## Non verificato

- Tempi in CI: misurati solo in locale. Il limite è 20 s per file.
- Schede coi PF modificati da Costituzione, stirpe o Risucchiato, e altre risorse giornaliere (slot, usi degli oggetti, innati a ore o settimanali): fuori dalle sequenze.
- Suite completa, build e audit: in CI.

## Decisioni richieste

Nessuna.
