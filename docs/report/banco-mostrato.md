# Banco, passo 2: confrontare ciò che la scheda mostra

## Esito

Fatto, con i limiti di «Non verificato». Ramo `claude/banco-mostrato`, base `cc2509d85`, niente push. Solo banco e prove: nessuna correzione all'app, nessuna eccezione nuova.

Il giro intero in CI è **rosso** per gli errori veri elencati sotto e lo resta finché non si correggono: nessuna eccezione, per decisione del coordinatore.

## Errori veri trovati (non corretti)

Trovati su bard-01 e rogue-02 (livelli 1, 9 e 20); il n. 5 su tutte le descrizioni dei dati, il n. 6 su bard-03, il n. 7 nel giro in CI.

| # | Gravità | Errore | Probabilità nel gioco normale | Caso minimo |
|---|---|---|---|---|
| 1 | media | In inglese la scheda del privilegio **Spell Repertoire** mostra «Part One», «Part Two», «Part Three», «Spell Swapping» al posto della regola: i dati hanno solo `@Localize[PF2E.SpecificRule…]` e il testo di Foundry non è nel repo. L'italiano è a posto. | alta: ogni Bardo in inglese dal 1° livello. Oracle, Psychic, Sorcerer e Summoner hanno gli stessi segnaposto nei dati (letti nel JSON, non provati a schermo) | Bardo di 1°, inglese, mobile: Piano → Spell Repertoire |
| 2 | media | **Arcane Tattoos**: nessuno dei 7 trucchetti offerti ha la descrizione. Nella finestra di scelta, premendo Daze o Void Warp, resta il testo del talento. | media: chi prende il talento | PG con Arcane Tattoos (`Dq4JSejEdCzGNeTc`), it o en, scelta del trucchetto |
| 3 | bassa | In italiano la scelta di repertorio `deep-lore-2` offre due volte **«Luce Rivelatrice»**: Faerie Fire (`HRb2doyaLtaoCfi3`) e Revealing Light (`0qaqksrGGDj74HXE`), entrambi di 2° grado. In inglese i nomi sono diversi. | media: Bardo italiano con quella scelta (vista al 20°) | bard-01 al 20°, italiano, Piano → scelta di 2° grado di Deep Lore |
| 4 | bassa | Sul telefono una Canaglia **senza fonti di magia** vede in Incantesimi la testata con CD, attacco e grado «A» (addestrato). La linguetta compare per i rituali; il grado viene dal blocco neutro di `recalcSpells.ts` (`restoreEmptyCastingDefaults`). | media: PG non incantatori con la linguetta Rituali, solo telefono | rogue-02 al 1°, 375 px: Incantesimi → «CD incantesimo CD 14», A acceso |
| 5 | bassa | Un elenco con più paragrafi in una voce si spezza in più voci: `richDescription.ts:253` chiude la voce a ogni `<p>` e `<br>`. Una regola sola sembra fatta di 5 regole. | bassa: 11 voci dei dati (17 casi fra le due lingue) | talento Critical Debilitation: 5 punti invece di 1 |
| 6 | bassa | Nel Piano, la finestra di un'**azione concessa** da un talento o privilegio mostra il testo senza formattazione: elenchi e tabelle diventano un testo continuo. `levelSections.ts` (righe `grantedAction-…`) passa `description`, già ripulita da `stripHtml`, invece di `rawDescription`. Le parole ci sono tutte. | media: 12 azioni con elenco o tabella sono concesse da talenti o privilegi (Quick Alchemy, Elemental Blast, Base Kinesis…); quelle con lo stesso nome del privilegio non hanno questa riga | bard-03 al 13° (dedizione da Alchimista): Piano → Quick Alchemy, 0 voci di elenco invece di 2, it e en |
| 7 | bassa | Con la **Dedizione da Evocatore** le azioni Manifest Eidolon e Share Senses mostrano un riassunto scritto a mano (`characterActions.ts:82-101`); l'Evocatore di classe vede il testo completo dei dati. In Manifest Eidolon mancano tre regole: l'eidolon non supera di sua volontà i 30 m, si de-manifesta se muore, va richiamato con la stessa azione. | bassa: solo quella dedizione | rogue-26 al 1°: Azioni → Manifestare l'Eidolon |

Il n. 2 è più largo di Arcane Tattoos: la stessa causa (`featPlanChoices.ts:978`) tocca 37 talenti, fra cui il Patrono di Witch Dedication e la Scuola di Wizard Dedication, rossi nel giro.

Voci del n. 5: talenti Play to the Crowd, Debilitating Venom, Coven Spell, Critical Debilitation, Stronger Debilitating Venom; incantesimi Threefold Limb, Pyrotechnics, Personal Runewell, Rusting Grasp, Summon Ancient Fleshforged; azione Drink from the Chalice.

## Esiti del giro intero in CI su `2b668f9a2`

1.082 rossi (comandi 864, pannelli 218), tutti attribuiti a una causa. Gli altri strati sono verdi.

| Causa | Rossi | PG |
|---|---|---|
| n. 1 Spell Repertoire | 40 | 20 |
| n. 2 opzioni senza descrizione | 708 | 18 |
| n. 3 due «Luce Rivelatrice» | 2 | 1 |
| n. 4 grado a chi non ha magia | 218 | 14 |
| n. 5 voce di elenco spezzata | 6 | 1 |
| n. 6 azione concessa senza formattazione | 8 | 2 |
| n. 7 azioni dell'Eidolon riassunte | 16 | 2 |
| **falso rosso del banco**, corretto | 84 | 6 |

Il falso rosso: «Scurovisione» ed «Ecolocalizzazione» fra le capacità dell'animaletto erano confrontate con l'incantesimo e il talento omonimi. Le spiega il testo del talento Pet, che la finestra mostra già: ora si controlla quello. La radice era più larga: anche domini, armi e sensi hanno nomi di incantesimi. Uno slug o un nome vale ora come voce dei dati solo se tutte le opzioni della scelta sono voci dello stesso tipo; un `_id` vale da solo.

Il giro non comprendeva i confronti su stampa e usi, scritti dopo. Nel prossimo giro il n. 2 può comparire su altri talenti: il banco ora riconosce anche le opzioni salvate col nome inglese dell'incantesimo.

## Confronti nuovi

Tutti in `src/certificazione/strati/mostrato.ts`, chiamati da `comandi.ts` durante le visite che il banco fa già.

1. **Etichetta e valore insieme.** Barra alta, colonna, abilità, CA, PF, tiri salvezza, profilo e modificatori del telefono, testata degli incantesimi, slot, Punti Focalizzazione, riga del Colpo. Il valore giusto accanto all'etichetta sbagliata è rosso. Sul telefono e nella testata la somma delle parti deve dare il totale.
2. **Gradi.** Sigle, lettere accese in ordine fino al grado atteso, `title` e `aria-label`. In Armi il suggerimento è obbligatorio; altrove, se c'è, deve essere giusto.
3. **Finestre.** Descrizione della voce giusta letta con un secondo lettore (il parser del browser): frasi presenti e in ordine, numero di voci di elenco, righe di tabella e titoli, segnaposto di Foundry. Danno della finestra uguale a quello della riga, critico ×2 e triplo ×3. CD e attacco nella finestra degli incantesimi di classe.
4. **Scelte.** Doppioni in ogni menu e finestra; ogni opzione che è una voce dei dati porta la propria descrizione; nella finestra si premono la prima e l'ultima opzione e si controllano titolo e testo.

Secondo lotto, in `src/certificazione/strati/stampato.ts`:

5. **Stampa.** `/sheet/:id/print` disegnata per davvero, una volta per livello e lingua, nella visita dei pannelli a 1440. Pagina 1: testata, caratteristiche, CA, tiri salvezza, Percezione, PF, difese, abilità, Velocità, Sensi, Lingue, CD di classe, competenze. Le parti di ogni totale si controllano una per una, perché «Altro» assorbe il resto e la somma tornerebbe sempre. Caselle dei gradi (piene, lettera, nome), caselle di Morente (4, o 5 con Diehard) e Ferito. Pagina 2: ogni talento sotto l'etichetta del suo slot, Volume, Investiti, Ricchezza. Pagina 3: simbolo del costo delle azioni. Pagina 4: numeri della voce di classe, caselle degli slot, Punti Focalizzazione.
6. **Danno stampato uguale alla scheda.** Nome, tre attacchi e danno di ogni Colpo stampato contro la riga della scheda aperta. I Colpi che non entrano devono essere contati in «+N altri».
7. **Usi degli innati**, nella linguetta e nella stampa. L'atteso si legge dal testo inglese della fonte («once per day», «at will»), mai dal registro dell'app né dal PG. Una fonte che non si sa leggere è rossa, non saltata.
8. **Risorse.** Nome, frequenza e «x / y». Fra Canaglia e Bardo la scheda conta solo Studious Capacity: ogni altra carta è rossa.

I numeri attesi vengono dall'oracolo dove li giudica. Altrimenti vengono dallo stato del PG, che lo strato `numeri` confronta già con le tabelle validate: in quel caso qui si controlla che lo schermo dica ciò che dice lo stato, non che lo stato sia giusto.

## File e comportamento

- `src/certificazione/strati/mostrato.ts` (nuovo): i confronti.
- `src/certificazione/strati/mostrato.test.ts` (nuovo): 27 prove sintetiche, suite ordinaria.
- `src/certificazione/strati/stampato.ts` (nuovo) e `stampato.test.ts` (nuovo, 21 prove sintetiche): stampa e usi.
- `src/certificazione/strati/comandi.ts`: le chiamate, e `stampa(pg)` che disegna il foglio.
- `src/certificazione/strati/numeri.ts`: esporta `gradoEsterno`.
- `src/certificazione/atteso.schema.ts`: la cartella si calcola con `dirname(fileURLToPath(import.meta.url))`. Con happy-dom Vite riscriveva `new URL('.', import.meta.url)` in un indirizzo http e il modulo non si caricava.

`prove.json` non cambia: nessuna prova `*.cert.test.ts` aggiunta o rinominata.

## Durata

Misurata sul PC, avvolgendo ogni confronto con un cronometro. Al 9° livello, due PG, quattro combinazioni: 12,5 s di confronti su 435 s di visita dei comandi (**circa 3%**); nei pannelli quasi nulla. Ai livelli 1 e 20 la quota è fra il 2% e il 3,5%. La voce più cara è la ricerca dei doppioni (7,2 s). In un caso la prima lettura delle tabelle dell'oracolo è costata circa 15 s, una volta per processo.

Stampa e usi (secondo lotto): 0,1-0,25 s per disegnare il foglio e 0,02-0,1 s di confronti, per livello e lingua; il primo di ogni PG 1-1,5 s. Su 2.280 fogli sono circa 10 minuti in tutto, divisi fra le parti dei comandi: una decina di secondi ciascuna, se restano 56.

Applicando il 3% alle parti `comandi` della CI (340-690 s) la più lunga resta intorno a 12 minuti. È una stima: il giro intero non l'ho lanciato.

## Valori attesi nuovi (da passare a Codex)

Tabella `PAROLE` e `TAGLIE` di `mostrato.ts`.

| Valori | Fonte |
|---|---|
| Caratteristiche, Tempra/Riflessi/Volontà, Percezione, CA, PF, CD, Velocità, Gittata, Punti Focalizzazione, trucchetti, grado incantesimo | GLOSSARIO-IT, tabella dei termini (righe 47-75) |
| Gradi per esteso | GLOSSARIO-IT riga 59 |
| Nuoto, Scalata, Volo, Scavo | GLOSSARIO-IT riga 272 |
| Scurovisione (Superiore), Visione crepuscolare, Fiuto, Senso Vitale, Percezione dei Pensieri / Tellurica / delle Onde | GLOSSARIO-IT riga 346 |
| 5 piedi = 1,5 m | decisione utente 2026-11-15 |
| Grado degli incantesimi innati (addestrato, esperto dal 12°) | Player Core pp. 253, 299, già in `numeri.ts` |
| Totale Armi = competenza + il migliore fra For e Des; totale Difesa = sola competenza; +0 senza addestramento | **comportamento attuale dell'app** (`martialExperience.dom.test.tsx` per il +0) |
| Sigle N/A/E/M/L, FOR…CAR, TEM/RIF/VOL, PE, Comp, Liv., Ogg, Arm, Altri; «CD di classe (…)», «Iniziativa (Percezione)»; categorie di armi e armature; Utilizzi, Cariche, Durata, Area, Danni, Guarigione; tipi di danno fisici | **solo dizionario dell'app**: il glossario non le fissa, da validare |
| Ecolocalizzazione, Percezione degli Spiriti, Percezione del Movimento, Visione del Vero, Vedere l'Invisibile; preciso/impreciso/vago | **solo dizionario dell'app**, da validare |
| Taglie italiane, maschile e femminile | nessuna fonte decisa: accettati entrambi i generi |
| Parole inglesi | termini del gioco; non riscontrati uno per uno sul manuale |

Secondo lotto, tabella `PAROLE_STAMPA` e funzione `usiDalTesto` di `stampato.ts`.

| Valori | Fonte |
|---|---|
| Usi: Arcane Sense e Arcane Tattoos a volontà, Ornate Tattoo 1 al giorno, Studious Capacity 1 al giorno | descrizione inglese del talento nei JSON di Foundry. Nessun numero scritto a mano |
| Un trucchetto innato senza frequenza è a volontà (Minor Magic) | Player Core, Innate Spells (pp. 298-299) |
| Si muore a Morente 4, a 5 con Diehard | Player Core, condizione Dying e talento Diehard |
| Ferito, una casella meno di Morente | **comportamento attuale dell'app**, da validare |
| Al massimo 10 oggetti investiti | GM Core, Investing |
| Stirpe, Lignaggio, Volume, Investiti, Resistenze, Debolezze, Immunità, Morente, Ferito, incantesimi di focalizzazione, Grado, MP/MO/MA/MR | GLOSSARIO-IT righe 37, 69, 71, 90, 94, 95, 147, 183 (le monete là sono minuscole) |
| Tradizioni al maschile (Occulto, Arcano, Divino, Primevo) | **solo dizionario dell'app**: il glossario ha il femminile (riga 76) |
| Punti eroe, Massimi/Attuali/Temporanei, Cond, Altro, Tot., Mod, Mischia, Distanza, «Talento di stirpe / di classe / generico / di abilità», Ricchezza, Gratuita, Reazione, Spontaneo, Preparato, Giornaliero, Guarigione rapida, Condizioni | **solo dizionario dell'app**, da validare |

## Comandi eseguiti (con risultato)

- `src/certificazione/strati` + `atteso.schema`, `atteso`, `eccezioni` (suite ordinaria): 6 file, 516 test verdi, 160 s.
- `comandi.cert.test.ts`, solo prove sintetiche: 40 verdi, le 2 sui PG interi escluse, 81 s.
- Sonda temporanea sui PG veri (poi cancellata): bard-01 e rogue-02 al 9° (due lingue, due larghezze, 608 s), al 1° e al 20° (876 s).
- test:guardie: esito verde, tre corse su tre, 932 s.
- `check:delegato -- --base cc2509d85 --allow …`: la prima corsa ha trovato un errore di tipo e uno di eslint nei file nuovi, corretti dopo le guardie (un cast nella prova, un carattere segnaposto nel lettore). Seconda corsa verde: `tsc -b` 0 errori, eslint 0 errori, le 2 prove del banco non lanciate.
- `numeri.cert.test.ts` non lanciato: di `numeri.ts` cambia solo un `export`.

Secondo lotto (stampa e usi):

- `src/certificazione/strati` + `atteso.schema`, `atteso`, `eccezioni`: 7 file, 537 test verdi, 75 s.
- `comandi.cert.test.ts`, solo prove sintetiche: 40 verdi, le 2 sui PG interi escluse, 52 s.
- Sonda temporanea (poi cancellata), italiano e inglese a 1440: stampa di bard-01 (1, 9, 20), rogue-34 (4), bard-03 (17, 20) e bard-14 (2, 6, 13, 15-17, 19, 20). Nessun errore da stampa e usi. La visita dei comandi di bard-03 al 20° ha ridato i n. 1 e 2 della tabella e ha trovato il n. 6, con un confronto del primo lotto. Studious Capacity compare dal 16° con 1/1, Ornate Tattoo con 1/1. Tre corse della sonda si sono interrotte per limiti suoi: un `datalist` che happy-dom non legge (il banco lo corregge già), i 600 s di tempo massimo, il caricamento a freddo oltre i 15 s. I PG elencati sono quelli arrivati in fondo ai confronti.
- `check:delegato -- --base cc2509d85 --allow …`: «ESITO: VERDE, NON lanciate: 2 del banco».
- test:guardie dopo il secondo lotto: esito verde, tre corse su tre, 761 s.

Dopo il giro in CI (falso rosso corretto):

- Sonda temporanea (poi cancellata) su 357 talenti con scelte e Pet, it e en: 37 talenti senza descrizioni, più Pet da Pirate's Pet; nessun dominio, arma o senso scambiato per un incantesimo.
- Stessa sonda sulla scheda vera, due lingue e due larghezze: rogue-12 al 3° (animaletto) zero rilievi; rogue-28 al 1° solo il Patrono, che è il n. 2.
- `strati/` e attesi: 7 file, 539 test verdi. Prove sintetiche di `comandi.cert.test.ts`: 40 verdi, 2 escluse. `check:delegato`: «ESITO: VERDE, NON lanciate: 2 del banco».
- test:guardie non ripetuto: dopo la corsa verde cambiano solo `mostrato.ts`, la sua prova e questo report.

## Checklist

1. Test rosso prima del fix: sì, ogni caso sintetico parte da un DOM giusto e diventa rosso con un solo errore.
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app; le parole attese sono in it e en.
3. Nomi inglesi nell'interfaccia italiana: n.a. per l'app; i confronti girano nelle due lingue.
4. Slug e `_id`: sì, le opzioni si risolvono con entrambi; uno slug vale solo se il nome mostrato è il suo.
5. Livello: provato su PG a 1, 9 e 20.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; ciò che manca è in «Non verificato».
11. Regola dal manuale: n.a., nessuna regola nuova; fonti nella tabella.
12. Giro di critica: sì. Il lettore delle descrizioni, provato su tutte le 18.244 rese (talenti, incantesimi, azioni, due lingue), dava falsi rossi accanto alle annotazioni. Corretto: ne restano 17, tutti del n. 5. Tre attesi sbagliati miei corretti: selettore desktop senza dettaglio, privilegi comuni a più classi, grado degli innati.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i test di `strati/` e degli attesi; le prove sintetiche di `comandi.cert.test.ts`.
15. Tutte le strade dello stesso dato: sì, scheda desktop, telefono e stampa, coi limiti di «Non verificato».
16. Collisioni e doppioni: n.a.

**Altri lettori controllati**: `comandi.cert.test.ts` chiama `pulsanti`, `tiri` e `verificaRiga` con DOM minimi: i confronti nuovi partono solo quando il giro ha un copione, quindi quelle prove non cambiano.

## Test visti rossi prima del fix

Nessuna correzione all'app, quindi nessun test «prima del fix». Le prove di `mostrato.test.ts` provano ogni confronto nei due versi: verde sul DOM giusto, rosso con l'errore introdotto.

## Da ricontrollare nel browser

I sette errori della tabella, prima di correggerli: li ho visti solo in happy-dom.

## Non verificato

- **Giro intero in CI**: fatto su `2b668f9a2`, non sullo stato finale. Stampa, usi e la correzione del falso rosso aspettano il prossimo giro e possono dare altri rossi, veri o miei.
- **Al 1° e al 20° livello** solo italiano a 1440 e inglese a 375. La visita dei comandi di rogue-02 al 1° in italiano a 1440 non è partita: la prima pagina, a freddo, ha superato i 15 s di attesa nella mia sonda.
- **Stampa**: visti bard-01, bard-03, bard-14 e rogue-34, non gli altri 53 PG. Restano fuori le etichette della biografia (campi vuoti nei PG del banco), i numeri dei compagni (pagina 5, nessun atteso nel banco), le voci di archetipo della pagina 4 (solo il formato, non i valori), la CA con armatura (solo il totale). Non si vede se un testo esce dal foglio: happy-dom non impagina.
- **Usi**: gli innati di un oggetto e le risorse create a mano dal giocatore non hanno un atteso. Le altre classi hanno più risorse (Mago, Oracolo, Stregone): non sono nel banco.
- **Danno**: l'atteso dell'oracolo vale solo per il pugno. Per le altre armi si controlla che finestra e riga coincidano, non che il danno sia giusto.
- **Descrizioni**: le due parole accanto a ogni annotazione e i frammenti sotto le tre parole non si giudicano. Ordine e parole sì, il grassetto no.
- **Anteprime**: solo la prima e l'ultima opzione di ogni finestra.

## Decisioni richieste

1. Gli errori 1-5: deciso dal coordinatore, niente eccezioni, si correggono. I n. 6 e 7 sono nuovi: vale lo stesso?
2. Armi, categoria senza addestramento: la scheda mostra +0 anche con For o Des positive, mentre il tiro avrebbe il modificatore. È voluto da un test; confermare.
3. «Taglia: Medio» accanto a «Mastodontica» del glossario: quale genere?
4. Il glossario scrive l'etichetta «Senza Addestramento», l'app «Senza addestramento». Il confronto segue l'app.
5. «A mani nude» come categoria di armi: il glossario ha «senz'armi» per gli attacchi.
6. I badge dei gradi in Difesa e in Incantesimi non hanno il suggerimento che hanno in Armi: aggiungerlo?

## Lezione nuova

In un file di prova con `@vitest-environment happy-dom`, `new URL('.', import.meta.url)` diventa un indirizzo http e `fileURLToPath` lancia «The URL must be of scheme file». Usare `dirname(fileURLToPath(import.meta.url))`.
