# Stampa degli incantesimi e distintivo della musa

## Esito

B891 e B892 implementati sul ramo `claude/codex-z2stampa`, senza commit, push o PR.

## File e comportamento

- B891. `printSpells.ts` identifica le fonti interamente distintive con `allSignature` (Supremo Eclettismo sulla vista della classe o `signature` sulla voce separata). La lista condivisa con la scheda resta estesa. `printSpellPage.ts` conserva la stampa estesa quando entra in una facciata, anche per le apparizioni dell'Animista. Se non entra, stampa una sola volta ogni ID per fonte al primo grado disponibile, senza toccare slot, conteggi o scelte singole. La nota in `it.ts` e `en.ts` usa la classe esistente `.ps-sp-stats` (3,6 mm). Con Arial 6,5 pt, System.Drawing misura circa 79,1 e 79,5 mm su 93 disponibili.
- `buildPrintPage4` restituisce `null` oppure `{ name, columns, additionalPages, blanksDropped }`. La prima facciata resta in `columns.columns`, le successive in `additionalPages[i].columns`. Ogni facciata ha due colonne e `hidden: 0`. Solo lo spazio facoltativo per scrivere a penna può essere tolto. Le caselle degli slot preparati vuoti sono righe effettive.
- `PrintPage4.tsx` crea una sezione A4 per facciata con la stessa testata. `data-page="4"` identifica la sezione incantesimi, come `5` identifica i compagni anche in assenza della 4. La rotta non ha indice, numerazione visibile o selezione pagine propri. Il dialogo nativo conta le sezioni fisiche in ordine. Il CSS di stampa interrompe la pagina dopo ogni sezione tranne l'ultima.
- Player Core, pp. 99 e 107. Un distintivo si lancia anche ai gradi superiori disponibili. Supremo Eclettismo estende questa possibilità a tutto il repertorio. Foundry, Ultimate Polymath, «All of the spells in your repertoire are signature spells for you.»

- Il controllo in `scripts/qa/print-pdf.mjs` cercava tutti i nomi sulla quarta facciata, anche quelli della quinta e delle successive. Ora ogni gruppo di nomi segue l'indice fisico della sua sezione. Il totale atteso delle fixture predefinite resta invariato, per quelle personalizzate vale `PRINT_PAGES`.
- B892. `SpellRow.tsx` separa la rimozione dalla scelta. La casella della concessione compare se si può scegliere il distintivo oppure se è già presente la stella. Una scelta salvata si può togliere anche a posti esauriti. Una stella automatica appare spuntata e disabilitata, con suggerimento IT/EN. Restano le esclusioni per trucchetti, preparati, prestiti dal libro, slot ristretti e il badge unico di Supremo Eclettismo. Le normali scelte libere mantengono le caselle disabilitate con il motivo del rifiuto.
- Player Core p. 99, Foundry Signature Spells, «For each spell rank you have access to, choose one spell of that rank to be a signature spell.» Nessuna eccezione per la musa. Il talento Sacred Spells dice «They are signature spells for you, in addition to your normal signature spells.» Faceless Trickster dice «These spells are also signature spells for you in addition to any signature spells you've already chosen». Non sono state modificate regole o scelte salvate.

Altri lettori controllati: `PrintSheet`, `PrintPage5`, `printParts.PageHead`, `print-sheet.css`, `mainSpellRepertoire`, `secondaryClassView`, `getArchetypeEntryView`, `SpellsPanel`, `SheetTabContent`, `DesktopCharacterLayout`, `MobileCharacterSheet`, `PhoneSheet`, `ArchetypeSpellEntry`, `EsotericPolymathModal` e `WizardModal`. Il grimorio del Mago elenca `wizardSpellbook.signatureSpells`. Non esiste una finestra separata per scegliere i distintivi del Bardo. Nessun intervento in `src/certificazione` o sui dati Foundry.

## Test visti rossi prima del fix

- `PrintPage4.pagination.dom.test.tsx` › Supremo Eclettismo al 20° (57 voci nascoste nel PG di prova) e rotta con tutti i rituali prima dei compagni (una sola facciata).
- `printSpellPage.test.ts` › prosegue per più facciate (233 voci nascoste) e spazio facoltativo (2 nascoste). Le precedenti aspettative sul conteggio «+N altri» qui e in `PrintPage4.test.tsx` sono sostituite come richiesto dal brief.
- `CharacterSheetPage.distintivi.dom.test.tsx` › Paura su desktop, Colpo Sicuro sul telefono classico, Evoca Animale sul nuovo telefono. Mancavano le tre caselle. Le prove su livello 2, linea di sangue, mistero, mente conscia e patrono erano già verdi.
- `SpellsPanel.sacredSpells.dom.test.tsx` › Bardo, entrambi i sacri. L'aspettativa precedente escludeva la casella anche con la stella. Il brief la richiede, quindi il test ora verifica la casella spuntata e non modificabile oltre al lucchetto e alla stella.

## Misure CSS

Letto CSS-MAPPA.md, inclusa la lista finale. In `src/styles/desktop.css` le griglie della riga e della testata hanno 10 oppure 8 colonne. La penultima è sempre il distintivo e l'ultima il potenziamento. Gli indici dalla fine mantengono l'allineamento quando manca la ✕. Sul telefono la riga usa flex con ritorno a capo e bersaglio minimo di 44 px.

| Elemento | 1440 prima/dopo | 375 prima/dopo |
|---|---|---|
| `label.spell-row-signature` | non misurato: nessun browser | non misurato: nessun browser |
| `.spell-row-heightened` | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser

- A 1440 e 375 px aprire `QLV-04-bardo-L4.json`, Incantesimi (Magia nel nuovo telefono), grado 1. Spuntare Colpo Sicuro. Attesi lucchetto, stella, nessuna ✕ e contatore 1/2. Riaprire e togliere la spunta, atteso 0/2. Controllare l'allineamento con la stella in testata su desktop e l'area tattile sul telefono.
- A 1440 e 375 px aprire `SS1-bardo-incantesimi-sacri-L8.json`, Incantesimi, grado 1. I due sacri hanno lucchetto, stella e casella spuntata disabilitata. Premere la casella non cambia il contatore.
- A 1440 e 375 px aprire `stampa-incantesimi-L9.json`, menu, «Stampa / Salva come PDF». Attese quattro facciate, due colonne nell'ultima, grado 5, focus e rituali leggibili. La prova di più facciate usa un PG esteso in memoria nei test DOM, assente fra le fixture salvate.

## Confronto e giro di critica

- Confronto prima e dopo sulle due colonne serializzate per file in ordine di nome, in italiano. Su 359 file QA, 185 schede hanno la pagina degli incantesimi. Seguono i 12 PG pieni al 20° in ordine di `SPELLCASTER_CLASSES`. Impronta SHA-256 prima e dopo `d05701479ab0974cf937d05a84ce48d50631a89c569e111d14b7d632f3071d91`. Il confronto riguarda righe, ordine e divisione in colonne. La prima soluzione abbreviava anche le apparizioni già contenute in una facciata, cambiando l'impronta. Da qui la scelta di verificare la capienza prima della sintesi.
- Il test permanente confronta le righe dell'elenco con tutte le colonne e i nomi nel DOM. Ripete le 12 classi anche con tutti i rituali per forzare la continuazione. Per il Bardo controlla esplicitamente le caselle di 10°, i punti, attacco e CD, Contro Esibizione, Inno di Coraggio e Liana Intralciante. La rotta monta le sezioni fisiche prima dei compagni del Druido DCP6.
- `CharacterSheetPage.libroBardo.dom.test.tsx` › B2 ha segnalato una regressione durante lo sviluppo. Il prestito temporaneo di Invisibilità passava il controllo dei posti. Ora la riga esclude il prestito perché esterno al repertorio. Sulle tre viste della scheda il giocatore può spuntare, salvare, riaprire, togliere la spunta, occupare il posto con Lenire e liberarlo nuovamente.
- `printSpellPage.test.ts` › spazio facoltativo. Con 150 voci seguite da 6 righe vuote la prima soluzione scartava anche le 2 che entravano. La prova aggiunta ha fallito e il correttivo conserva la facciata già composta se il seguito contiene solo righe a penna.

## Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con i file mirati. Giro finale con `--silent` in 134,74 s, 47 file verdi, 4.222 prove passate, 32 saltate in `qaFixtures.test.ts`. Inclusi i test di stampa e parità col pannello, cambio classe, libro del Bardo, selezione dei distintivi, incantesimi concessi, controlli delle traduzioni e registro dei bug.
- `tsc --project tsconfig.z2stampa.json --pretty false` sugli 11 file TS/TSX modificati o nuovi con le dichiarazioni dell'app e librerie ES2022 e DOM, zero errori. Configurazione temporanea rimossa.
- `eslint --no-ignore` sugli stessi file e su `scripts/qa/print-pdf.mjs`, zero errori e avvisi. La configurazione ordinaria ignora `scripts`. Anche `node --check scripts/qa/print-pdf.mjs` e `git diff --check` verdi.
- test:guardie: non eseguito (0 minuti). Il brief limita le prove a quelle pertinenti e vieta la PR.

## Checklist

1. Sì, riprodotti entrambi i difetti e le regressioni indicate sopra. Le prove di conservazione erano già verdi.
2. Sì, nota e suggerimento in IT e EN, nota montata nelle due lingue.
3. Sì, nomi italiani e testi di interfaccia nei dizionari.
4. N.a., nessun nuovo rilevatore. `hasUltimatePolymath` esistente riconosce slug e ID.
5. Sì, musa al 2° e 3° livello, riapertura e prove esistenti di calo e risalita.
6. N.a., pannello situazionale invariato.
7. N.a., nessun dato derivato salvato.
8. Sì, scheda desktop ed entrambe le versioni del telefono montate, misure reali da verificare.
9. Sì, una sola riga per ID per fonte nella sintesi, invariati i distintivi individuali.
10. Sì, confronto con il diff e le prove eseguite.
11. Sì, Player Core e descrizioni riportate sopra. Nessun cambio a durata, cumulo o esiti dei tiri.
12. Sì, giro di critica documentato.
13. N.a., nessuna estensione delle regole di gioco a nuovi oggetti o talenti.
14. Sì, prove vicine di stampa, scheda, distintivi, classi, localizzazione e fixture.
15. Sì, lettori indicati sopra, inclusi telefono, grimorio e PDF.
16. Sì, ID distinti per fonte, chiavi React locali a facciata e colonna, nessuna nuova chiave di memoria.

## Non verificato

Nessun browser, anteprima PDF reale o misura del layout a schermo. Il brief richiede prove montate, eseguite con happy-dom. Nessun nuovo componente di produzione, quindi nessun inventario `testoIt.audit`. Niente suite completa, build, banco o `tsc -b` completo. `check:delegato` esegue i test vicini con tre processi e senza `--no-cache`, perciò ho svolto i controlli separatamente con i parametri del brief.

## Decisioni richieste

Nessuna. Il controllo separato che nasconde «Lancia» sulla riga della musa è preesistente e resta fuori dall'intervento sulla casella.

## Candidato strumento

Un controllo del banco potrebbe confrontare l'elenco completo con le righe di tutte le facciate, contando separatamente ogni fonte e tenendo conto della nota di repertorio interamente distintivo.

## Secondo giro

B892, ramo `claude/codex-z2stampa`. La stella accanto al nome indica se oggi si può lanciare l'incantesimo come distintivo. La spunta indica se il giocatore lo ha scelto in modo permanente o lo riceve automaticamente da una fonte permanente.

- Player Core 2, pp. 148 e 153. Lo Stregone sceglie un distintivo per grado e può designarne uno per il giorno. Foundry, Arcane Evolution, «During your daily preparations, you can choose one spell in your spell repertoire to be a signature spell that day.»
- Player Core, pp. 99 e 101. Il Bardo può preparare un incantesimo che già conosce come distintivo aggiuntivo per quel giorno. Foundry, Esoteric Polymath, «If that spell is already in your spell repertoire, you can treat it as an additional signature spell that day.» Fuori dal repertorio resta un prestito.

Altri lettori controllati: `SpellsPanel` passa la stessa riga alle tre viste e alla Dedizione nel blocco principale. `ArchetypeSpellEntry` mostra le stelle della Dedizione separata, `EsotericPolymathModal` indica la preparazione e `WizardModal` elenca i distintivi del grimorio. Nessuno di questi tre imposta una casella di scelta permanente. `signatureSpellRules` decide i posti e `toggleSignatureSpellOf` modifica solo le scelte salvate.

### Test visti rossi prima del fix

- `CharacterSheetPage.distintivi.dom.test.tsx` sul codice originale, 8 rosse e 11 verdi. Sei casi «Paura del giorno» di 5° livello su desktop e telefono, compresa la spunta tolta e rimessa sullo Stregone. Due casi «posti esauriti». La casella risultava spuntata e disabilitata con il suggerimento della concessione automatica anche quando il posto era libero.
- Le prove di conservazione per le tre fonti permanenti, la coincidenza di Faceless Trickster con il preparato del Bardo e il prestito sul telefono erano già verdi. La prova B2 esistente copre il prestito su desktop.
- Giro di critica, «Faceless Trickster lascia liberare il posto di una scelta precedente, poi resta fisso». La prima modifica bloccava anche Forma Minuscola già salvata fra le scelte, lasciando occupato un posto. In `SpellRow.tsx` resta possibile togliere la vecchia scelta come prima. La concessione fissa continua a dare la stella. Il Rianimatore conserva il blocco e il suggerimento propri.

La prova parte da Paura appresa prima dei preparativi. Una prima versione del personaggio la aggiungeva dopo Evoluzione Arcana e la registrava fra le concessioni temporanee. Ora il test controlla anche questo dato. Dopo il clic si ricarica da localStorage, si esegue il riposo lungo e si sceglie Sonno dal piano dello Stregone o dal libro del Bardo. Paura resta spuntata, Sonno ha la stella e il motivo del posto occupato. Tolta la spunta, Paura perde la stella. La prova dello Stregone cambia espressamente la scelta nei nuovi preparativi. Il solo riposo azzera la preparazione del Bardo, mentre la scelta di Evoluzione Arcana resta nel piano finché si cambia.

### Verifiche del secondo giro

- Fatto senza commit, push o PR. Unico file dell'app modificato, `src/components/desktop/SpellRow.tsx`. Aggiornati la prova montata, B892 nel registro, §2.2 della mappa e questo report. Stampa invariata.
- `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui file pertinenti. 46 file verdi in 185,48 s, 4.210 prove superate e 32 saltate in `qaFixtures.test.ts`. Verdi tutte le 20 prove di `CharacterSheetPage.distintivi.dom.test.tsx`.
- `tsc --project tsconfig.z2stella.json --pretty false` sui due TSX con dichiarazioni dell'app e librerie ES2022 e DOM, zero errori. Rimossa la configurazione temporanea. `eslint` sugli stessi file e `git diff --check` verdi.
- Non eseguiti browser reale, suite completa, build, banco, audit e `tsc -b` completo. `test:guardie` non eseguito (0 minuti, nessuna PR). Come nel primo giro, verifiche separate perché `check:delegato` usa tre processi e omette `--no-cache`.

### Checklist del secondo giro

1. Sì, otto regressioni sul codice originale e una sulla prima correzione.
2. N.a., nessun testo nuovo. Suggerimenti esistenti verificati in italiano.
3. Sì, nomi italiani nelle righe montate.
4. N.a., nessun rilevatore nuovo.
5. Sì, prove vicine di livello, sospensione e ritorno.
6. N.a., pannello situazionale invariato.
7. N.a., nessun campo salvato nuovo.
8. Sì, desktop e due viste del telefono con happy-dom.
9. Sì, contatore 1/3 con scelta salvata e stella del giorno insieme.
10. Sì, verificati diff e conteggi.
11. Sì, fonti e durata sopra.
12. Sì, caso della vecchia scelta di Forma Minuscola.
13. N.a., nessuna estensione ad altri talenti.
14. Sì, prove vicine di pannello, libro, Dedizioni, classi, posti, lingua e fixture.
15. Sì, lettori indicati sopra.
16. Sì, sovrapposizione di fonti verificata, chiavi invariate.
