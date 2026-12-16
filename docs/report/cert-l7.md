# L7 · Numeri e situazioni

## Esito

Implementato sul branch `claude/cert-l7`, senza commit. Verifica locale limitata alle parti 0 e 8 di 14, come da brief. Il seme 1 produce il piano completo. Si concatenano prima i Ladri e poi i Bardi e si costruiscono solo i personaggi con `indice % CERT_PARTI === CERT_PARTE`. Senza le due variabili la selezione comprende tutto il piano.

**8 personaggi, 160 salvataggi, 47024 confronti eseguiti** (37160 sui livelli e sui talenti, 9864 sulle situazioni), 72 talenti distinti in 100 copie, 550 attivazioni. 0 scarti sui confronti eseguiti, 617 occorrenze con atteso mancante. I confronti comprendono anche verifiche di presenza, conteggio, attivazione, coerenza e unicità. Le voci senza atteso si contano a parte, senza attribuire loro un valore zero. Nella sintesi finale i rossi includono queste lacune. Nel log del test `R` indica i soli scarti effettivi e `M` le lacune.

## File e comportamento

- `src/certificazione/strati/numeri.ts` legge ogni salvataggio con `readSheet`, `sheetStats`, `getStrikeRows`, `getSpellPrintData`, `buildPrintPage1` e `buildPrintPage4`. Confronta aumenti, caratteristiche, gradi, PF, competenza, CA, CD, TS e miglioramenti degli esiti, Percezione, abilità, privilegi raggiunti e futuri, attacchi, danno fisso, furtivo e specializzazione. Per la magia verifica attacco e CD, slot e repertorio per rango, trucchetti, firme, punti focalizzazione e incantesimi focalizzati di classe. I confronti fra lettori controllano anche la coerenza della stampa.
- Le scelte iniziali e gli aumenti provengono dal copione. Il grado di classe e dei talenti dichiarati si confronta esattamente dopo aver scorporato i talenti fuori tabella (`withoutFeatEntries`, `prepareCharacterUpdate`) e il contributo degli innati (`getSpellBaseProficiency`). Il grado della scheda completa deve raggiungere almeno quel minimo. Ogni differenza fra i due è un «atteso mancante». La formula dei derivati usa il grado effettivo della scheda. L'addestramento di classe comprende le abilità fisse, le scelte, l'abilità divina e i posti liberi prima di Int.
- Per ogni copia dichiarata misuro la differenza **al livello di acquisizione**. Un aumento successivo può rendere indistinguibili l'addestramento concesso e quello già posseduto. La rimozione usa `removeFeat` con l'indice della copia, `withoutFeatEntries` per le concessioni e il comando sulla fonte per le concessioni rigenerate. Svuotare la scelta del Truffatore Mistico può cambiare la chiave, svuotare la musa toglie anche il suo incantesimo. Per la Dedizione imposta da un archetipo di classe, se dichiarata, si azzera la specializzazione e si confronta la stessa scheda con e senza la copia reinserita a parità di scelte.
- La proiezione comune comprende anche iniziativa, velocità, lingue, sensi, ingombro, resistenze, dadi dei Colpi, addestramenti e capacità di lancio. Il delta vuoto controlla ogni chiave su entrambi i lati. Il rango mancante di Perfect Encore è esplicitato nel contratto di `atteso.schema.ts:580–584`. I limiti dei punti focalizzazione vengono dai delta. Il totale iniziale della musa comprende il suo talento.
- `src/certificazione/strati/situazioni.ts` riparte dalla scheda finita per ogni condizione del loader (valore 2 se graduata), interruttore, debilitazione, preda, spunta di composizione, composizione offerta agli alleati e carta suggerita. Usa `getOfferableAllyBuffs`, `getSuggestedEffects`, rango e scelte iniziali del selettore. Una carta senza scelte valide genera uno scarto. Le varianti con più fonti obbligatorie richiedono un atteso specifico. Si confrontano i delta diretti riconoscibili e si verifica l'unicità degli identificativi nei gruppi, nel pannello, nelle opzioni di tiro e dei Colpi, nelle offerte e nelle carte attive.
- L'iniziativa percorre anche le abilità disponibili in modalità GM. `getInitiativeCheck` deve selezionare la base richiesta e il tiro deve aumentare di uno aumentando di uno il solo modificatore scelto. È una prova indipendente dal valore assoluto dei bonus.
- `numeri.cert.test.ts` esegue un unico copione per entrambi i controlli, verifica l'intera sequenza dei livelli e confronta le copie misurate con quelle finali. Prova gli identificatori di entrambe le forme e altera di un punto i PF di una copia al 1° per verificare che lo scarto sia rilevato. Le eccezioni sono filtrate per personaggio prima di cercare scarti nuovi e voci superate. Un'eccezione senza copione nel piano completo fallisce anche nel giro a parti. `situazioni.cert.test.ts` prova doppioni, segno, statistiche coordinate, durata e frequenza.

## Copertura e tempi

Tempi in secondi. La prima colonna di tempi include sessione, letture e controprova sui PF. La colonna dei confronti somma i due controlli.

| Parte | Personaggio | Livelli | Delta | Situazioni | Copie | Attivazioni | Confronti | Atteso mancante |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | rogue-01 | 20,40 | 1,15 | 10,62 | 12 | 68 | 5822 | 105 |
| 0 | rogue-15 | 14,63 | 1,11 | 7,91 | 13 | 68 | 5569 | 69 |
| 0 | rogue-29 | 18,09 | 1,25 | 8,17 | 13 | 64 | 4959 | 66 |
| 0 | bard-08 | 13,27 | 1,18 | 8,12 | 12 | 69 | 6402 | 67 |
| 8 | rogue-09 | 21,25 | 1,42 | 9,50 | 13 | 71 | 5514 | 92 |
| 8 | rogue-23 | 27,39 | 1,71 | 9,44 | 13 | 68 | 5320 | 69 |
| 8 | bard-02 | 21,99 | 1,04 | 10,44 | 12 | 73 | 7454 | 82 |
| 8 | bard-16 | 14,32 | 1,14 | 6,75 | 12 | 69 | 5984 | 67 |

Media di 29,04 s a personaggio. Le situazioni richiedono 8,87 s contro i 3–4 s della stima iniziale del §2.8, che comprendeva condizioni e interruttori. Qui ci sono anche le carte, tutte le abilità di iniziativa e le prove dei doppioni per ciascuna attivazione. Per 55 personaggi stimo 26,6 minuti in serie sul PC, più il costo fisso di caricamento. Con 14 parti da 3 o 4 personaggi lo strato è compatibile con la divisione prevista. Non ho misurato la CI.

## Atteso mancante

Il log elenca le chiavi per personaggio e accorpa i livelli uguali. Qui si contano le occorrenze prima del raggruppamento. «Atteso mancante» include un testo privo di delta utilizzabile dal banco. Non implica necessariamente l'assenza di una descrizione.

**73 occorrenze per livelli e talenti**.

| Copione | N. | Valori da completare |
| --- | ---: | --- |
| rogue-01 | 37 | 34 osservazioni di gradi superiori dovuti a talenti esterni alla tabella di classe per armatura pesante, attacco e CD di incantesimo. Delta `other` di Poison Weapon. Voci Prescient Planner e Prescient Consumable concesse da Predictive Purchase. |
| rogue-15 | 1 | Delta `other` della Dedizione del Magus. |
| rogue-29 | 2 | Delta `other` della Dedizione del Mago e lingue al cambio di Int, verificate anche a Int costante. |
| rogue-09 | 21 | 18 osservazioni per il grado di attacco e CD degli innati ai livelli 12–20. Delta `other` per Bard Dedication, Minor Magic e Poison Weapon. |
| rogue-23 | 1 | Delta `other` di Sorcerer Dedication. |
| bard-02 | 11 | 10 osservazioni del grado di Tempra modificato dai talenti fuori tabella ai livelli 3–8 e 17–20. Delta `other` di Eternal Composition. |

**544 situazioni senza delta diretto confrontabile**. Sono 344 prove delle 43 condizioni e 165 di iniziativa con abilità, Conoscenze comprese. Seguono le altre 35, raggruppate per identificativo.

- 9 stati. Nimble Dodge (Ladri 01 e 09), Incredible Improvisation (09 e 15), Talent Envy e Trap Finder (15), spunta di composizione (tutti e tre i Bardi).
- 13 debilitazioni. Enfeebled e Speed Penalty per tutti e cinque i Ladri, Clumsy e Weakness Vicious per il Ladro 01 e Critical per il Ladro 09.
- 1 composizione offerta, Rallying Anthem del Bardo 02.
- 12 carte. Energy Aegis per i tre Bardi, Masquerade of Seasons Stance per il Bardo 08, Eye of the Arclords per il Ladro 09, Saoc Astrology per il Ladro 23 e il Bardo 16, Rallying Anthem e le quattro varianti di Inspire Heroics (Courage e Defense, +2 e +3) per il Bardo 02.

Per le altre sei attivazioni, due per ciascun Bardo, il banco confronta il bonus diretto al Colpo. Ogni prova riparte dalla stessa base.

## Difetti dell'app ed eccezioni

Nessun difetto dell'app confermato nei due campioni. Nessuna aggiunta a `eccezioni.json`, variazione del cricchetto zero. Nella parte 8 il valutatore ha scritto 18 volte su stderr `Formula variable not found: @item.badge.value`. Non c'è uno scarto numerico associato nelle grandezze confrontabili. Resta un avviso da ricontrollare quando saranno disponibili i delta delle carte.

## Comandi eseguiti

In PowerShell ho usato `npx.cmd` e ho eseguito un solo comando di verifica alla volta.

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con `CERT_PARTI=14`, prima con `CERT_PARTE=0` e poi con `CERT_PARTE=8`. Verdi 8/8 in ciascuna parte, rispettivamente 148,05 s e 169,48 s. Insieme ai 344 test ordinari sono 360 esecuzioni verdi di 352 test distinti.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` verde, 344/344 in 91,97 s.
- `npx.cmd tsc -b --noEmit` e `npx.cmd eslint` sui quattro file TypeScript, entrambi verdi.
- `git diff --check` e controllo degli spazi finali anche sui cinque file nuovi.
- `test:guardie` non eseguito, nessuna PR in questo lotto. Non eseguiti `check:delegato`, suite completa, build, audit o giro dei 55.

## Test visti rossi prima del fix

`numeri.cert.test.ts › misura tutti i livelli, le copie dei talenti e le situazioni della parte` ha segnalato 108 scarti nella prima implementazione e 41 nella seconda. Ho corretto nel banco il momento della rimozione, gli effetti della chiave, le concessioni della musa e i gradi esterni alla classe. Il blocco neutro di magia può rimanere salvato anche senza fonti (`recalcSpells.ts:437–454`). Il registro delle fonti distingue questo caso (`spellSources.ts:281–302`). Ho anche corretto l'importazione di `getLanguageChoices`.

Nella parte 8 i primi 65 scarti hanno portato a separare i gradi degli innati e i loro trucchetti, il contributo di Canny Acumen, il talento incluso nella dotazione iniziale della musa, il rango di Perfect Encore e le varianti di Inspire Heroics. Ho verificato le descrizioni JSON di Minor Magic, Canny Acumen, Maestro, Perfect Encore, Fortissimo Composition e delle due carte di Courage potenziato. I test unitari nuovi documentano il comportamento del banco. Non tutti hanno avuto un'esecuzione rossa separata.

## Checklist

1. **Test rosso prima del fix** · Parziale. Scarti del test integrato e controprove sopra descritte.
2. **Stringhe in entrambe le lingue** · N.a. Solo diagnostica del banco.
3. **Nomi inglesi nell'interfaccia italiana** · N.a. Nessuna modifica dell'interfaccia.
4. **Slug e `_id`** · Sì. Prova sullo slug reale del loader e sull'identificatore Foundry delle copie misurate.
5. **Livello** · Sì per la salita da 1 a 20 e le soglie. La discesa è del lotto proprietà.
6. **Righe inerti nel pannello situazionale** · Parziale. Attivazione, unicità e delta disponibili. Mancano attesi per diverse righe.
7. **Dati calcolati nell'inventario** · N.a. Nessuna scrittura di campi derivati.
8. **Desktop e mobile** · N.a. Nessun componente modificato.
9. **Doppia applicazione** · Sì per i delta confrontati e gli identificativi delle righe misurate. Nessuna nuova applicazione di regole.
10. **Coerenza del report** · Sì. Tempi e conteggi dal log delle due parti.
11. **Regola dal manuale** · N.a. Il banco legge il contratto del lotto L4 e non introduce correzioni di regole.
12. **Advisor** · N.a. Strumento non disponibile.
13. **Estensioni ad altri oggetti** · N.a. Nessun oggetto modificato.
14. **Test di area** · Parziale. Eseguiti i controlli richiesti nel brief, senza PR.
15. **Lettori del dato** · Sì per i percorsi indicati in «File e comportamento». Non sono cambiati dati di gioco.
16. **Collisioni e doppioni** · Sì. Righe, copie, partizione e pulizia dello spazio di archiviazione tra personaggi.

## Da ricontrollare nel browser

Nessuna modifica visiva. Il lotto legge i modelli delle pagine di stampa in inglese. Non monta il DOM della scheda.

## Non verificato

- I restanti 47 personaggi e il giro intero spettano al coordinatore. La rimozione della Dedizione imposta dall'archetipo di classe non è passata dai due campioni. I copioni del pilota non equipaggiano armi, quindi le prove del Colpo riguardano le righe disponibili di serie.
- Le formule comuni e le situazioni sono stringhe. Il banco interpreta le forme note, non è un valutatore di prosa arbitraria. Il banco estrae soglie e costanti dalla formula e implementa la struttura dei calcoli per tipo di statistica. Non si verifica ogni parola del testo. Le abilità variabili delle Dedizioni usano anche i lettori della scelta di divinità, ordine, mistero, stirpe, patrono, eidolon o apparizione. Le prove di coerenza tra lettori non sono un secondo oracolo di regole.
- Il controllo di unicità distingue gli identificativi. Due effetti semanticamente equivalenti con identificativi diversi possono sfuggire. Un delta diretto verificato non certifica le clausole condizionali della stessa frase, ad esempio un TS contro la paura. Le prove delle carte usano le scelte iniziali, senza esaurire tutte le combinazioni.

## Decisioni richieste

Alla sessione dell'atteso servono le voci elencate sopra. Sarebbe utile esprimere per ogni variante di situazione il selettore, la condizione e la differenza numerica in campi distinti. Non ho modificato lo schema né i dati dell'atteso.
