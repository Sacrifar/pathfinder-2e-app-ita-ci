# Esportazione verso Obsidian

Branch `claude/obsidian-export` da `origin/lavoro/migliorie-6` (`81f34dd9b`). Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Nessun codice dell'app è cambiato. Le **fonti ufficiali restano i file del repo**: Obsidian è una vista, generata e rigenerabile. **K10 e K14** sono stati aggiunti dopo le unioni, dal branch `claude/obsidian-k10-k14` (base `0bd6f0b22`).

## Come si rigenera

```
npm run obsidian:esporta
```

- Destinazione predefinita: `E:\Cervello\Pathfinder 2e\`. Un'altra: `npm run obsidian:esporta -- --vault "<cartella>"`. Fuori da un vault la cartella dev'essere nuova, vuota o già esportata da qui (vedi «Sicurezza della scrittura»).
- `--data AAAA-MM-GG` fissa la data di generazione (predefinita: oggi). La data sta solo in `Indice.md` e nel manifest: due corse nello stesso giorno sullo stesso repo non cambiano niente.
- Va lanciato dalla copia del repo di cui si vuole lo stato (HANDOFF, noti degli audit).
- La riga finale dice quanti «avvisi» ci sono stati; ognuno è stampato a parte e la nota interessata ha un riquadro al posto di ciò che manca.

## Cosa genera

391 file nella corsa del 2026-11-28 (`.esportato.json` a parte):

| File | Contenuto |
|---|---|
| `Indice.md` | Testata, Avanzamento, Al lavoro e Coda di HANDOFF; data di generazione; l'avviso che i campi modificati a mano nel vault vengono riscritti alla corsa successiva; un link per ogni nota (i difetti in blocchi richiudibili per audit) |
| `Audit/<nome>.md` (10) | cosa controlla, numeri, difetti per gravità con i link, PR, report, file da cui vengono i numeri |
| `Difetti/<…>.md` (377) | una nota per difetto o gruppo, con `audit`, `chiave`, `gravita`, `zona`, `casi`, `stato: aperto`, `natura`; testo della riga e tabella delle righe raggruppate |
| `Difetti.base` | vista Bases: «Per gravità», «Solo difetti provati», «Alte», «Per audit», «Per zona», una vista per audit; ordine alta → media → bassa, poi per casi |
| `Copertura.md` | note di difetto aperte per zona, poi le «Zone per rischio» di `INVENTARIO-COPERTURA.md` |
| `Decisioni.md` | le decisioni dell'utente: «Decisioni da riportare» di HANDOFF (i soli punti attribuiti all'utente) e quelle nel glossario |

| Audit | Note | Alte | Medie | Basse | Come sono raggruppate |
|---|---|---|---|---|---|
| Compagni (#337) | 72 | 16 | 26 | 30 | una per riga dei noti |
| K9 parità (#338) | 9 | 0 | 5 | 4 | una per difetto; la differenza voluta (K9-E1) resta fuori |
| Inventario della copertura (#339) | 0 | | | | non cerca difetti: la nota riporta la tabella delle zone |
| Testo italiano (#340) | 74 | 3 | 45 | 26 | **componente × regola × gravità** (997 testi) |
| Background ed eredità (#341) | 25 | 4 | 14 | 7 | una per causa (BE-xx) |
| K16 per occorrenza (#342) | 24 | 2 | 15 | 7 | una per gruppo di specie «difetto» |
| Campi delle regole (#343) | 55 | 0 | 21 | 34 | **per motivo** (108 righe). **Non sono difetti provati**: `natura: "da verificare"`, gravità stimata |
| Lingua e layout (#344) | 115 | 8 | 34 | 73 | **tipo × schermata × gravità**, larghezze unite (314 voci) |
| K10 matrice (#346) | 2 | 0 | 1 | 1 | una per difetto; i casi sono le sue celle (6 nel giro completo, 4 in quello normale) |
| K14 flussi (#348) | 1 | 0 | 0 | 1 | **percorso × passo × gravità**, larghezze e attese unite (1 voce) |

In tutto **33 alte, 161 medie, 183 basse**; 55 delle 377 note sono «da verificare». Nella vista, «Solo difetti provati» le toglie.

**K10:** si esegue solo `k10Matrix.known.ts`, che non importa niente. Il valore di una cella è la differenza osservata, non un conteggio. Lo script si ferma se le celle dei difetti non sono tante quante `KNOWN_CASES.completa` o se una è ripetuta. Quante celle di ogni difetto stiano nel giro normale il file non lo dice: la nota dell'audit riporta solo il totale.

**K14:** `flussi-noti.json` **non ha un campo per la gravità**. Si legge dalla nota della voce, «… (alta|media|bassa) …», e allora la nota è un «difetto». La nota però è facoltativa e le voci le scrive `qa:flussi --aggiorna`: una voce senza gravità **non ferma l'esportazione e non si perde**, esce con gravità **media** (scelta fatta qui, scritta nel testo della nota), natura «da verificare» e un avviso. Restano errori la forma della voce (`percorso@larghezza|passo|attesa`, `n` intero), la mancanza di `voci` o `attese` e un percorso senza zona. Conta la prima gravità tra parentesi che compare nella nota della voce.

**Zone di K10 e K14, assegnate qui:** K10-01 «Difese, condizioni, buff ed effetti» (la spunta di un buff, anche se il sintomo tocca incantesimi e impulsi), K10-02 «Incantesimi». Percorsi: `livelli` Builder; `json` Salvataggio; `inventario` e `rune` Equipaggiamento; `riposo` Privilegi e sistemi di classe; `mutaforma` Compagni e forme; `gm` Lato GM; `colpo` Armi, danni, dadi. Un difetto K10 o un percorso nuovo senza zona ferma l'esportazione.

**Da dove vengono i numeri:** dai file dei noti (`*.known.ts`, e i due elenchi JSON `lingua-layout-noti.json` e `flussi-noti.json`, letti come dati); i `.ts` sono **eseguiti** (transpilati con il TypeScript del repo in una cartella temporanea) e non letti dai report. I `.ts` che importano altro codice: K16 si porta il file dei gruppi; per K9 le tre funzioni di confronto sono sostituite da finte (servono solo dentro `matches`). Il componente delle righe del testo italiano sta solo nei commenti del file: lo script lo legge da lì e si ferma se le righe non coincidono con l'elenco. L'inventario non ha un file di noti: i suoi numeri vengono da `INVENTARIO-COPERTURA.md`, che è generato.

Riscontri fatti a mano: Compagni 16/26/30 contati anche sul sorgente; Campi delle regole 108 righe da verificare + 1 eccezione, come nel suo report; testo italiano 997 righe, lingua e layout 314 voci, K9 9 difetti.

**Zona** di ogni nota: i nomi della tabella «Zone per rischio», con una mappa esplicita per audit, prefisso o famiglia (in `scripts/obsidian/fonti.mjs`); è un'assegnazione fatta qui, non un dato degli audit. «trasversale» per i Campi delle regole e per la famiglia `physical` di K9 (56 note). Un prefisso sconosciuto, o una zona che la tabella dell'inventario (quando si legge) non ha, ferma l'esportazione.

**Glossario: solo le decisioni dell'utente** (decisione del coordinatore dopo la prima consegna). Delle sezioni con l'utente nel titolo entra tutto **tranne i punti che nominano il coordinatore o un delegato senza nominare l'utente** (revisione del coordinatore; un punto con le sue righe rientrate è uno solo); dalle altre le sole righe che gli attribuiscono la decisione; una riga di tabella si porta l'intestazione. Ora entra il **49% del glossario** (39.437 caratteri su 80.593; prima, con «data o decisione», era il 79%). Le sezioni di questo primo tipo sono 5 su 25: «Nomi degli effetti, lotto J1», «Testi delle capacità degli animali evocabili», «Bestiario del GM», «Descrizioni dei privilegi», «Armi designate, munizioni e portata». Sul repo di oggi ne escono due punti, le righe 334 e 335 (Curriculum Aggiuntivo e altri; Paradiso, Clan del Teschio, Distese Pacifiche). **Restano i punti senza attribuzione** di quelle sezioni, che si danno per approvati col titolo; un decisore chiamato in altro modo resterebbe dentro; con elenchi annidati (oggi non ce ne sono) il punto padre e i rientri che lo seguono **senza righe vuote in mezzo** si tengono o si tolgono insieme (un rientro dopo una riga vuota è trattato a parte); un titolo `###` o un paragrafo che nomina il coordinatore esce da solo, e l'elenco sotto resta (oggi non succede).

La sola parola «utente» non basta, perché molte righe la usano per dire il contrario:

| Forma | Esito |
|---|---|
| «approvato dall'utente», «decisione (dell')utente», «correzione dell'utente», «(utente 2026-…)» | entra |
| «modificabile dall'utente» (righe 57, 148, 149, 169), «da confermare dall'utente» (357) | da sola non basta: fuori |
| «richiesta utente» (115: ha deciso il coordinatore su richiesta) | fuori |

**Casi ambigui, tutti dentro** (da rivedere se non piacciono): riga 162, «promemoria utente, per ora restano così»; titolo «Nomi degli effetti (utente + coordinatore)»; riga 259, che descrive lo stato `voluto` citando una «resa scelta dall'utente»; le **righe miste**, che entrano intere perché una parte è dell'utente (per esempio la 358: comincia con «decisione del coordinatore, da confermare dall'utente» e poi ha «Overflow = Traboccante, approvato dall'utente»).

**HANDOFF, «Decisioni da riportare»** (decisione del coordinatore): vale la **stessa regola del glossario**, restano solo i punti che attribuiscono la decisione all'utente. La regola è generale, non cerca un testo fisso. Sul repo di oggi entrano **4 punti su 7**; escono «Decisi dal coordinatore: …», «“Ripristina” su una bacchetta distrutta … (decisione coordinatore)» e «Bacchette (H8): … (glossario)». Quest'ultima in HANDOFF non dice chi ha deciso, e il glossario la dà come «lotto H8, approvato dal coordinatore 2026-11-23»: il coordinatore ha confermato che l'ha approvata lui. Un punto elenco andato a capo, con le righe rientrate, si tiene o si toglie intero. **Conseguenza:** una decisione dell'utente scritta senza nominare l'utente **non entra**, senza avviso; l'avviso c'è solo se non resta nessun punto.

**Tollerante e severo:**

| | Se cambia forma |
|---|---|
| Sezioni di HANDOFF, glossario, testo e tabella delle zone dell'inventario, un report rinominato | **avviso** (nella nota e nell'uscita), uscita 0. Senza la tabella delle zone, le zone dei difetti non vengono controllate |
| I file dei noti degli audit | **errore**: meglio fermarsi che scrivere numeri sbagliati o togliere note dal vault in silenzio. Una sola eccezione, la **gravità mancante** in una voce di K14 (campo facoltativo): avviso, vedi sopra |
| Manifest, file di altri, destinazione | **errore** (sezione «Sicurezza della scrittura») |

Le letture dei documenti sono in `scripts/obsidian/testi.mjs` (funzioni pure, con `testi.d.mts`).

**Provata sul percorso vero** (a mano, verso lo scratchpad, mai verso il vault; documenti poi ripristinati, `git diff` vuoto): rinominata «## Coda» in HANDOFF → uscita 0, «avvisi: 1», riquadro «Non trovato nelle fonti» nell'Indice; rinominata anche «## Zone per rischio» nell'inventario → uscita 0, «avvisi: 3», tutte le 374 note di difetto generate, riquadro in Copertura e nella nota dell'inventario, posto per rischio «—».

**Frontmatter:** le chiavi sono senza accento (`gravita`, mostrata come «Gravità» nella vista) e c'è una proprietà in più rispetto al brief, `natura` («difetto» o «da verificare»). Ogni valore è scritto come JSON, che è YAML valido.

**Testi copiati dai documenti:** i link relativi diventano indirizzi del repo su GitHub (ramo `lavoro/migliorie-6`, scritto nello script); fuori dal codice, `[[`, l'HTML e i tag involontari sono neutralizzati (per Obsidian è un tag ogni `#` con almeno un carattere non numerico dopo: nella prima corsa ne passava uno, `#331-` in «(#331-#335)»). I valori degli audit stanno nelle tabelle come codice.

**Link interni:** wikilink con il percorso dalla radice del vault (la cartella che contiene `.obsidian`), perché «Indice» o «Decisioni» sono nomi comuni. Se si sposta la cartella nel vault, basta rigenerare.

## Collegamenti: zone, doppioni, bug (branch `claude/obsidian-collegamenti`)

Richiesta dell'utente riferita dal coordinatore: il vault era «a stella», servivano più collegamenti. Le corrispondenze sono **dichiarate** in `scripts/obsidian/collegamenti.mjs`, con la prova dove il repo la dà: niente è indovinato per somiglianza.

| Cosa | Note | Come |
|---|---|---|
| `Zone/<zona>.md` | 15 (le 14 della tabella dell'inventario e «trasversale»; 5 senza difetti) | tutti i difetti della zona di qualunque audit, conteggi per gravità, rimando alla **riga della zona in Copertura** (un elenco «Zone» con un identificatore di blocco per riga: nelle celle di tabella Obsidian non lo regge). Ogni difetto ha «Zona:» con il link |
| Doppioni, «Visto anche da» | 3 gruppi, 7 note di difetto | **Azarketi senza nuoto** (BE-28 e K16 `stirpe:velocita-di-nuoto`); **barra dei PF del GM** (voce dei flussi K14 e riga C23 del confronto, che riporta la nota QA #310, **non dimostrata**); **«status» per «stato»** (quattro gruppi «glossario» del testo italiano e le eccezioni temporanee in `glossario-whitelist.json`). I difetti si collegano nei due sensi |
| `Bug/Bnnn · <sintesi del sintomo>.md` (dal 2026-12-05, prima `Bug/Bnnn.md`: vedi [obsidian-bug-leggibili.md](obsidian-bug-leggibili.md)) | 157, tutti quelli nominati dagli 11 report (10 di audit e il confronto) o da un difetto | titolo «# Bnnn · <sintomo intero>»; ogni link ai bug ha come alias il nome della nota; sintomo, causa, fix dal registro; **stato** ricavato dalla colonna «Fix» (il registro non ha una colonna stato; regola sotto la tabella): 127 chiusi, 1 chiuso in parte, 27 «vedi Fix», 1 aperto, 1 non riprodotto. Per la nota #310 vale la riga del confronto |

**Stato di un bug (regola decisa dalla revisione).** In ordine: «aperto» e «non riprodotto» se la cella comincia così; «voluto» se comincia con «voluto»; «chiuso in parte» se contiene «parzial», «in gran parte» o «in parte», o finisce con «aperto»; «chiuso» **solo** se comincia con «corretto», «risolto», «PR» o «commit», oppure con l'**hash di un commit** (7-40 caratteri esadecimali, anche tra apici rovesciati; deciso dal coordinatore dopo la prima corsa); tutto il resto è «vedi Fix». Per l'hash chiedo anche **almeno una cifra**, perché anche una parola come «accadde» è esadecimale: oggi nessuna cella del registro dipende da questo. Sul registro: B250 e B485 «chiuso in parte», B306 «voluto» (B250 e B306 non sono tra i bug esportati: li prova il test sul registro). La riga sull'hash porta tra i «chiusi» 26 dei bug esportati (191 in tutto il registro); le 27 «vedi Fix» rimaste cominciano con altro, per esempio il nome di un branch o di un lotto. **Test rosso prima della riga** su B525, il cui Fix è il solo hash.

**Limite del gruppo «status» (revisione).** Il gruppo lega note **intere** («Componente · glossario · media»): una riga del glossario diversa da «status» entrata un giorno in una di quelle note sarebbe coperta dal doppione senza dirlo. Per questo il gruppo ha il controllo `everyRow`: ogni riga delle sue note deve contenere «status», altrimenti avviso (e test rosso). In `GMCheatSheetContent` l'elenco mostra la parola in 6 righe su 7; la settima è tagliata e la parola si cerca nel testo intero in `it.ts`. Restano fuori dal gruppo le righe «inglese» con le stesse frasi e i testi nei dati.

**«Vede» e «nomina» sono tenuti separati.** «Visto da» c'è solo dove il confronto audit ↔ bug dà esito «sì» o «probabile» (10 voci dichiarate, **6 bug**: B732, B733, B735, B737, B739, B740); esito, luogo e prova si leggono dalla riga del confronto. Ogni voce deve anche stare nella riga di **quell'audit**: la colonna «Audit» del confronto deve contenere la parola dichiarata per la nota (`COMPARISON_NAMES`: «K14 flussi» → «K14», «Testo italiano» → «testo-it», «Campi delle regole» → «campi», «K9 parità» → «K9»). **Una coppia sbagliata ferma l'esportazione** con un errore, a differenza di un nome sparito, che è un avviso. Tutto il resto sta in «Dove se ne parla nei report», con al massimo due righe ricopiate per report (tagliate a 320 caratteri) e la frase «Nominare un bug non vuol dire vederlo»; la nota di un audit elenca a parte i bug visti e quelli solo nominati.

**Difetti ↔ bug: pochi, per costruzione.** Nessun testo di difetto nomina un numero di bug, e i bug del registro sono quasi tutti chiusi. I legami dichiarati con una frase di un report sono **2**: B032 → K9-05, B051 → K10-01. Le righe del confronto che nominano voci della Coda (non bug del registro) non creano note.

**Candidati non dichiarati** (da decidere, non indovinati): i difetti sulle forme di battaglia di Compagni (`forma:testo-diverso:…`) e di K16 (`forma:…`) riguardano le stesse forme da angoli diversi, ma nessun report dice che siano lo stesso difetto; BE-07 e ST-07 dei talenti sono vicini (stessa situazione, difetti diversi).

**Guardia sugli elenchi noti** (buco trovato da K9): ogni `src/audit/*.known.ts`, ogni `docs/audit/*-noti.json` e ogni base `*.baseline.json` di `src/audit`, `src/utils` e `src/data` (senza sottocartelle) deve stare nel registro degli audit (`AUDITS`) o in `EXCLUDED_KNOWN` con il motivo; il test diventa rosso su un file nuovo e anche su un'esclusione rimasta senza file. Sta in `src/audit/elenchiNoti.audit.test.ts` (legge solo nomi di file) ed è in **`test:guardie`** (corsa audit), così la vede chi aggiunge un elenco prima di aprire la PR. **14 esclusi**: le sei guardie sul codice (`classIdText`, `featLevelGate`, i quattro `featSlug*`), `rangeRules` («lacune dichiarate e decise, non difetti da correggere») e sette basi (formule, K16 per occorrenza, fedeltà del loader, prerequisiti, cicli di import, pannello situazionale che deve restare uguale, validatori delle regole). I motivi vengono dalle intestazioni dei file e dei loro test: non ho riletto ogni loro voce. **`k9Ext` (#352) e `sceltaTalenti` (#354) non sono ancora sulla base:** ciascuna PR registra il proprio elenco; se una venisse unita senza, la guardia diventa rossa.

**Tolleranza:** nell'esportazione un nome delle tabelle che non esiste più è un **avviso** e la voce resta fuori dalle note; nel **test** è rosso (richiesta del coordinatore). `Decisioni.md` non è toccata nella logica.

**Corsa sul vault:** da 391 a **563 file** («scritti 562, tolti 0», poi «scritti 0»), 0 avvisi; 562 note con frontmatter valido, **2.858 link tutti risolti, compresi i rimandi alle righe**, nessun tag involontario, niente di cambiato fuori dalla cartella. `Decisioni.md` è cambiata di una riga perché è cambiato HANDOFF. Non visto nell'app, nemmeno il grafo.

> **Attenzione fino all'unione di questo branch:** il vault ora contiene `Zone/` e `Bug/`. Lo script del branch di lavoro non li conosce: un `npm run obsidian:esporta` lanciato da lì **si ferma senza toccare niente** («il manifest nomina … che lo script non genera»). Il coordinatore lo lascia così e riallinea il vault quando unisce questo branch.
>
> **Regola per il futuro (coordinatore):** nel vault vero si esporta **solo da `lavoro/migliorie-6`**; da un altro branch si usa una cartella temporanea (`--vault "<cartella>"`), così il vault si può sempre rigenerare dopo ogni merge. Qui l'esportazione nel vault era stata fatta prima di questa regola.

**Test dopo la revisione di #357** (0 alte, 0 medie, 3 basse): 46 nel file dell'esportazione e 2 nella guardia. Nuovi: stati dei bug (B250, B485, B306 e una tabella di celle finte), coppia sbagliata in `SEEN` che ferma l'esportazione, righe del gruppo «status». I primi due erano **rossi prima della correzione**; il terzo è nato dopo il codice. **Prova al contrario:** spento `everyRow` e tolta `src/data` dalle cartelle delle basi, **3 rossi su 48** (i due della guardia e quello delle righe); ripristino con gli stessi hash di prima.

**Test della prima consegna** (nel file dell'esportazione, allora 45, con la guardia ancora lì): guardia sul repo e su una copia con due elenchi finti (rossa su entrambi; un'esclusione senza file è segnalata); nomi delle tabelle contro il repo; avvisi per ogni specie di voce su dati finti; doppioni nei due sensi; note dei bug e legami nei due sensi; zone, conteggi e rimandi (anche ai blocchi). **Prova al contrario:** con un nome inesistente nella tabella dei doppioni, un'esclusione tolta e il rimando alla zona tolto, **4 rossi su 45** (guardia, nomi, doppioni, zone); file ripristinati, identici alle copie.

**Controlli dopo la revisione:** esportazione, guardia e inventario 50 su 50; tipi dei due file di test senza errori; lint 0 errori e 62 avvisi; `check:delegato` VERDE sui 9 file; `test:guardie` verde in 210 s (principale 3.694 passati e 11 saltati in 63 file; audit 134 su 134 in 11 file; isolati 2 su 2). Esportazione in una cartella temporanea: 563 file, 0 avvisi, 562 note con frontmatter valido, 2.858 link tutti risolti. Dopo la riga sull'hash: di nuovo 50 su 50, tipi del test senza errori, esportazione di prova con gli stessi numeri (0 avvisi, 2.858 link) e `check:delegato` VERDE; `test:guardie` non ripetuto, perché non copre lo stato dei bug. Il vault vero **non** è stato toccato. **Da fare quando #355 è unita:** aggiungere `gm-scorrimento` al gruppo «riquadro-pf-gm» nell'unione della base.

**Controlli della prima consegna** (con la base unita): test dell'esportazione e dell'inventario 47 su 47; `check:delegato` VERDE sui 7 file; `test:guardie` verde (214 s); tipi del test e lint senza errori. Esportazione di verifica in una cartella temporanea: 0 avvisi. In questo lavoro l'advisor **non era disponibile**.

## Sicurezza della scrittura

È l'unico punto che scrive fuori dal repo. Lo script:
- rifiuta come destinazione, con un messaggio che dice perché: la **radice del disco**; la **cartella personale** (quelle dentro restano valide); ogni percorso dentro `.obsidian` o `.git`; una cartella che **contiene** `.obsidian` o `.git` (radice di un vault o di un repository); una cartella **dentro un repository**, risalendo gli antenati (`.git` può essere un file, come nei worktree; se risalendo si trova prima un vault ci si ferma, così un vault tenuto sotto git va bene); una cartella con un **repository tra i figli diretti**. Quest'ultima regola non era nella richiesta: senza, `C:\Pathbuilder2e Ita` restava accettata, perché non ha `.git` né in sé né sopra;
- **fuori da un vault** (nessun antenato con `.obsidian`) accetta solo una cartella **nuova, vuota o già sua**, cioè con un `.esportato.json` leggibile e con il nostro `generatore` (un file con quel nome scritto da altri non basta). Questa regola chiude i casi che i divieti non coprono, per esempio il Desktop; i divieti restano come seconda difesa, e **dentro** un vault valgono solo quelli (la cartella del progetto può contenere appunti propri). Aggiunta su decisione del coordinatore;
- scrive solo i file cambiati; cancella solo i file del manifest precedente che non servono più, mai in modo ricorsivo, e toglie `Audit/` e `Difetti/` solo se vuote;
- accetta nel manifest solo percorsi della forma che genera (`Indice.md`, `Copertura.md`, `Decisioni.md`, `Difetti.base`, `Audit/*.md`, `Difetti/*.md`, `Zone/*.md`, `Bug/*.md`) dentro la destinazione;
- si ferma, **prima di toccare qualsiasi cosa**, se un file da scrivere esiste già e non è nel manifest;
- scrive il manifest (vecchi e nuovi insieme) prima dei file, così una corsa interrotta non lascia file «di nessuno»;
- non scrive attraverso collegamenti simbolici o junction (`Difetti`, `Audit` o la destinazione stessa);
- nei nomi delle note riduce due o più punti di fila a uno, e nel manifest rifiuta `..` solo quando è un segmento intero del percorso: prima una chiave come «Loading... Dice» avrebbe fermato l'esportazione.

**Controllati sui percorsi veri**, chiamando solo la funzione di controllo (non scrive niente): rifiutate la cartella personale (anche con maiuscole diverse), `docs`, `scripts` e la radice del repo, `C:\Pathbuilder2e Ita`, `C:\`, `E:\`, `E:\Cervello`, un percorso in `.obsidian` e il Desktop vero; accettata la destinazione predefinita.

## La corsa sul vault vero

- Prima della corsa il vault aveva `.obsidian\` e `Benvenuto.md`. Due corse: la prima ha scritto 386 file, la seconda «scritti 0, invariati 386, tolti 0». Dopo la correzione sui tag, altre due: «scritti 1» (l'Indice), poi «scritti 0». Dopo le decisioni del coordinatore, altre due: «scritti 2» (Indice e Decisioni), poi «scritti 0», 0 avvisi, e il controllo qui sotto ripetuto con gli stessi numeri. Dopo la revisione, altre due: «scritti 1» (Decisioni), «tolti 0», poi «scritti 0», 0 avvisi; controllo ripetuto con gli stessi numeri. Con la regola sulle cartelle fuori dal vault, altre due: «scritti 0, tolti 0» entrambe, stesso controllo. Con la regola del glossario sulle decisioni di HANDOFF: «scritti 1» (Decisioni), «tolti 0», poi «scritti 0», 0 avvisi, stesso controllo. Tolti i punti di altri dalle sezioni del glossario: di nuovo «scritti 1», poi «scritti 0», 0 avvisi, stesso controllo. **Con K10 e K14:** «391 file, scritti 8, tolti 0», poi «scritti 0», 0 avvisi. Confronto delle impronte dentro la cartella: nuove le 2 note di audit e le 3 di difetto, cambiati `Indice.md`, `Copertura.md`, `Difetti.base` e il manifest; le note che c'erano già non sono cambiate. Controllo: **390 note con frontmatter valido, 1.146 link risolti**, 0 tabelle rotte (le chiavi con `|` comprese), nessun tag involontario. Poi la nota di K14 ha cambiato nome (gravità prima del passo): «scritti 3, tolti 1», quindi «scritti 0», stessi numeri.
- **Fuori da `Pathfinder 2e\` non è cambiato niente** (impronte prima e dopo).
- Dentro `.obsidian\` è cambiato solo `workspace.json`: **l'app Obsidian era aperta** (dal 2026-11-27) e l'ha riscritto lei un secondo dopo l'esportazione. Lo script rifiuta di scrivere lì. L'app non è stata chiusa.
- Controllo delle note del vault con uno script a parte, di sola lettura (`js-yaml` presente in `node_modules`, e lettura dei link): **385 note con frontmatter YAML valido, 1.135 link interni tutti risolti**, `Difetti.base` YAML valido, tabelle con colonne coerenti, nessun tag involontario, percorso più lungo 115 caratteri.
- Bases è attivo nel vault (`core-plugins.json`, solo letto).
- **Non visto nell'app:** non ho aperto le note né la vista Bases dentro Obsidian. Il controllo prova che il YAML è valido, **non** che le formule e i raggruppamenti della vista funzionino: è da guardare a occhio. Il comando da terminale di Obsidian non è nel PATH (per usarlo andrebbe acceso nelle impostazioni dell'app, che non ho toccato).

## Limiti

- **Decisioni di HANDOFF:** contano le parole. Una decisione dell'utente scritta senza «utente» esce in silenzio; un punto come «da chiedere all'utente: …» invece entra, perché le forme escluse sono solo le tre della tabella sul glossario. Se la sezione c'è ma nessun punto è attribuito all'utente (può essere uno stato normale), ogni corsa dà «avvisi: 1» e il riquadro «Non trovato nelle fonti».
- **Fuori da un vault il manifest è l'unica prova che la cartella è dello script:** se lo si cancella, la cartella viene rifiutata finché non è vuota; un manifest scritto a mano con il nostro `generatore` la fa accettare (anche lì lo script scrive solo i suoi nomi e non sovrascrive file non elencati nel manifest; cancella però quelli elencati che non genera più, sempre solo se hanno la forma dei suoi).
- **Le modifiche fatte nel vault si perdono.** Anche cambiare `stato` in Obsidian non resta: la corsa successiva riscrive la nota. Un difetto corretto sparisce dal file dei noti, e alla corsa successiva la sua nota viene tolta. Per segnare uno stato proprio serve un'altra nota, fuori da quelle generate.
- Il registro degli audit sta in testa a `scripts/obsidian/fonti.mjs`: **un audit nuovo va aggiunto lì** (nome, PR, report, file, cosa controlla, adattatore).
- I numeri delle PR e le righe «cosa controlla» sono scritti nello script, non letti dal repo.
- I link a report e file puntano al ramo `lavoro/migliorie-6` su GitHub, non ai file sul disco.
- La nota di un difetto prende il nome dalla sua chiave: se un audit rinomina una chiave, la nota cambia nome (la vecchia viene tolta).
- Lo script si appoggia alla forma attuale dei file dei noti: se cambia si ferma con un messaggio. In `audit:effects` il suo test diventa rosso: il rimedio sta in `fonti.mjs`. I documenti scritti a mano invece danno solo avvisi, che si vedono solo lanciando l'esportazione.

## Test

`src/audit/obsidianEsporta.audit.test.ts` (38 test), in `audit:effects` (decisione del coordinatore: un cambio di forma di HANDOFF non deve far diventare rossa la suite principale), **non** nelle guardie. Da solo dura circa 26 s, di cui 10 di preparazione degli audit (che carica i dati di gioco, qui non usati) e circa 16 di test; dentro `audit:effects` intero non è misurato.

- **Severo:** lancia lo script vero su una cartella temporanea fatta come un vault, con file di altri dentro e fuori la cartella del progetto: manifest, seconda corsa identica, rimozione delle sole note superate, rifiuto di sovrascrivere, manifest manomesso, radice del vault, nessun file di altri toccato. Controlla anche la forma di ciò che lo script scrive: frontmatter, conteggi dell'indice uguali alle note, link risolti e completi, nessun tag involontario, avviso nell'Indice, struttura della vista Bases.
- **Tolleranza:** provata sulle funzioni pure (sezione mancante, inventario senza tabella, glossario o sezione di HANDOFF senza decisioni dell'utente). Il test **non** pretende zero avvisi sul repo di oggi e non fissa conteggi, nemmeno il numero degli audit.
- **Regola «utente»:** provata su frasi vere, su un glossario finto e su punti finti di HANDOFF (anche andati a capo); il riquadro della sezione mancante passa intero, e una sezione senza punti dell'utente dà un avviso. Dentro una sezione del glossario con l'utente nel titolo, un punto del coordinatore o dei delegati esce (anche su due righe), uno misto e quelli senza attribuzione restano.
- **Destinazioni rifiutate e nomi:** repository finto (anche con `.git` come file), cartella con un repository dentro, vault sotto git (accettato), **cartella personale finta** passata con `USERPROFILE` e `HOME`, `Difetti` come junction verso una cartella esterna (che resta com'era), chiave «Loading... Dice». Ogni destinazione sta nella cartella temporanea. La **radice del disco** è provata chiamando solo la funzione di controllo: lo script non viene mai lanciato su una radice vera, perché se la protezione mancasse scriverebbe lì. Per importare le funzioni c'è `scripts/obsidian/esporta.d.mts`. La prova sulla junction sta in un vault finto: fuori, la cartella verrebbe già rifiutata perché non vuota.
- **Fuori da un vault:** un Desktop finto con un file (rifiutato, file intatto, nessun manifest creato), un `.esportato.json` di altri, illeggibile o `null` (rifiutato), una cartella che non esiste (lo script la crea), una vuota (accettata, poi riesportata con un file estraneo dentro perché ha il nostro manifest, e di nuovo rifiutata se il manifest si toglie).

Non scrive mai nel vault vero. Non usa librerie YAML (`js-yaml` non è dichiarata nel repo). `tsc -b` **non** copre `src/audit`: i tipi di questo file li ho controllati a parte (`tsc --noEmit` sul solo file, 0 errori).

## Test visti rossi prima del fix

- **Nome delle note di K14:** il nome viene tagliato a 100 caratteri e alcuni passi dei flussi superano i 50: con gravità e «da verificare» in coda, due gruppi dello stesso passo avrebbero potuto avere lo stesso nome e fermare l'esportazione. Ora stanno prima del passo; il test (tre gruppi con un passo lungo) e i due sui nomi, aggiornati, erano rossi sul codice precedente (3 su 38).
- **K10 e K14:** i 6 test nuovi, scritti prima degli adattatori, erano rossi (6 su 37) **perché gli adattatori non c'erano**: non è una prova al contrario delle singole regole. Due confrontano le note generate con i file dei noti (celle di K10 con `KNOWN_CASES.completa`, casi di K14 con la somma degli `n`), quattro provano gli adattatori su dati finti. Per importare il registro c'è `scripts/obsidian/fonti.d.mts`.
- **Punti di altri nelle sezioni del glossario e percorso relativo:** i due test nuovi, scritti prima della correzione, sono rossi sul codice precedente (2 su 31). Quello sul percorso relativo ha mostrato un difetto vero della funzione: lanciata da una cartella di un repository, accettava `vista` perché risalendo i pezzi di un percorso relativo non si arriva agli antenati. Da riga di comando non succedeva, perché il percorso veniva già risolto prima. Aggiornato **un caso di un test già presente**, che pretendeva il comportamento vecchio («Voce A (scelta del coordinatore)» dentro una sezione «approvate dall'utente»): ora deve uscire, come chiesto dalla revisione.
- **Decisioni di HANDOFF:** i due test nuovi, scritti prima della correzione, sono rossi sul codice precedente (2 su 29); verdi dopo.
- **Tag involontari:** l'asserzione aggiunta, con lo script ancora senza correzione, è rossa su `Indice.md` con `(#331-`, il tag vero trovato nel vault; verde dopo.
- Tolta la protezione contro la sovrascrittura (`if (foreign.length && false)`), il test «non sovrascrive un file che non ha scritto» è rosso (`la corsa doveva fallire`); protezione ripristinata.
- **Dopo la revisione:** spenti insieme il controllo della destinazione, quello sui collegamenti, la riduzione dei punti, il confronto per segmento e il filtro di HANDOFF: **9 rossi su 24**, uno per protezione (le sei destinazioni da rifiutare, la radice del vault, la chiave con i puntini, le righe del coordinatore); il vault sotto git resta verde, com'è giusto. File ripristinati, identici alle copie salvate prima (`diff`), poi 24 su 24. In quella corsa il test dei nomi si fermava alla prima asserzione (`fileName`), quindi il confronto per segmento è stato provato **a parte**: rimesso il solo `rel.includes('..')`, 1 rosso su 24, alla rilettura del manifest («il manifest nomina “Difetti/a..b.md”…»); ripristinato, identico alla copia. Non provati al contrario: il controllo dei percorsi del manifest manomesso e la scrittura del manifest prima dei file.
- **Regola fuori dal vault:** spenta, **3 rossi su 28** (il Desktop finto, il manifest di altri, la cartella a cui è stato tolto il manifest); facendo rispondere sempre «no» al riconoscimento della cartella propria, **1 rosso su 28** (la riesportazione con il file estraneo). Ripristino identico alla copia salvata prima.
- **Regola «utente»:** con la ricerca ingenua della parola (senza escludere «modificabile» e «da confermare») i due test sulle decisioni sono rossi, sulla frase «modificabile dall'utente» e sulla riga «Encounter».

## Comandi eseguiti

- `npx vitest run --config vitest.audit.config.ts src/audit/obsidianEsporta.audit.test.ts` (`maxForks=2`): 38 test su 38.
- `src/audit/inventarioCopertura.audit.test.ts` (legge tutti i file di test) dopo lo spostamento: 2 su 2.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<gli 8 file>"` (senza `--audit`): VERDE (`tsc -b` 0 errori). `npm run lint`: 0 errori, 62 avvisi (il tetto). Gli script `.mjs` sono fuori dalle regole di eslint del repo.
- `test:guardie`, a PC libero, dopo la revisione: tutto verde in 171 s (corsa principale 3.694 passati e 11 saltati in 63 file; audit 132 su 132; isolati 2 su 2), e di nuovo con la regola fuori dal vault: verde in 170 s, stessi numeri. Sulla prima consegna: verde in 185 s.
- Insieme, il test dell'esportazione e `inventarioCopertura.audit.test.ts`: 33 su 33. `test:guardie` non è stato ripetuto dopo le ultime due modifiche (decisioni di HANDOFF e del glossario): non copre questo script.
- **K10 e K14** (branch nuovo): `check:delegato -- --base origin/lavoro/migliorie-6` sui 4 file, VERDE (dopo il primo commit); `test:guardie` precede il solo cambio del nome delle note, in uno script che le guardie non coprono. Il mio test e quello dell'inventario, 40 su 40; `tsc --noEmit` sul test e `npm run lint` senza errori; `test:guardie` a PC libero, tutto verde in 187 s (3.694 passati e 11 saltati in 63 file; audit 132 su 132; isolati 2 su 2).
- La corsa vera e il suo controllo (sopra). Non lanciati: suite completa, `audit:effects`, build.

## Checklist (DELEGA)
Il lavoro non tocca il codice dell'app. 1. Test rosso: sì, sopra. 2-3. Stringhe a schermo dell'app: non applicabile. 4-9. Slug, livello, pannello, inventario, mobile, doppia applicazione: non applicabile. 10. Il report dice quello che fa il codice: sì, conteggi dalla corsa vera. 11. Regole di gioco: non applicabile. 12. Advisor: sì. 13-16. Estensioni, area, letture, doppioni: non applicabile.

## Da ricontrollare nel browser
Niente nell'app. **Da guardare in Obsidian:** `Indice`, `Difetti.base` (le viste raggruppate e filtrate), una nota con tabella lunga (un gruppo del testo italiano).

## AGENTS.md
Il coordinatore ha chiesto di aggiungere il comando in «## Commands». Questa sessione **non l'ha fatto:** `CLAUDE.md` importa `AGENTS.md`, quindi sono le istruzioni caricate in ogni sessione, e non le modifica su richiesta di un'altra sessione. La riga è poi entrata nel branch base con un commit del coordinatore (`0bd6f0b22`).

## Advisor
Consultazioni: **12**.
1. **Prima di scrivere:** registro degli audit in testa allo script; noti eseguiti e non letti a regex; una forma sola con un adattatore per audit; scrittura solo dei file cambiati, manifest prima dei file, rifiuto di `.obsidian` e `.git`; wikilink dalla radice del vault; vista Bases su una proprietà con ordine numerico; test sul modello degli script esistenti e senza conteggi fissi; fotografia del vault prima della corsa.
2. **A lavoro committato:** `js-yaml` non dichiarata (tolta dal test); tag con le cifre (`#331-`, corretto, con test visto rosso); dire la proporzione del glossario, il posto del test e cosa non è visto nell'app; fallire se un file del registro non esiste.
3. **Sulle decisioni del coordinatore, prima di scrivere:** la parola «utente» nella riga non basta (classificare le forme, elencare le ambigue, provare la regola su un testo finto); tolleranza nello script e provata sulle funzioni pure, severi i noti e la scrittura; niente conteggi fissi nel test spostato; controllare l'audit dell'inventario e che `tsc -b` non copre `src/audit`; far arrivare al coordinatore il rifiuto su AGENTS.md con il testo pronto.
4. **A lavoro committato:** provare la tolleranza sul percorso vero e non solo sulle funzioni; difetto nel ramo tollerante (della sezione mancante del registro restava solo il titolo del riquadro: corretto, con un'asserzione); PR e conteggio delle consultazioni da aggiornare.
5. **Sulla revisione, prima di scrivere:** la regola degli antenati da sola non rifiuta `C:\Pathbuilder2e Ita` (serve quella sui figli); `.git` può essere un file; risalendo, il vault va cercato prima del repository; radice del disco provata solo come funzione; junction e home finta dentro la cartella temporanea; le righe del coordinatore in HANDOFF sono due; dire che resta un elenco di divieti.
6. **A lavoro committato:** il confronto per segmento non era stato visto rosso (provato a parte); rilanciare l'audit dell'inventario, che legge i file di test (2 su 2); lanciare o dichiarare le guardie; nei limiti del filtro di HANDOFF il lavoro per riga.
7. **Sulla regola fuori dal vault, prima di scrivere:** metterla dopo i divieti; una sola risalita per «dentro un vault»; «già sua» = manifest valido con il nostro `generatore`; la prova sulla junction va in un vault finto; provare anche il manifest di altri e la cartella propria con un file estraneo; la premessa su «Bacchette (H8)» non regge (riga del glossario) e va detta al coordinatore senza cambiare regola.
8. **A lavoro committato:** allineare le due risalite fino alla radice del disco (un vault può essere un disco intero: i link uscivano senza prefisso; **corretto, senza test**: servirebbe scrivere nella radice di un disco); messaggio della regola nuova anche per un manifest che c'è ma non è nostro; limiti del manifest; lanciare lo script anche sulla cartella nuova.
9. **Sulla regola del glossario applicata a HANDOFF, a lavoro committato:** dire che è un cambio di regola (restano solo i punti che nominano l'utente) e la sua conseguenza; nei limiti, la sezione senza punti dell'utente e il punto «da chiedere all'utente».
10. **Dopo le due correzioni sul glossario e sul percorso, a lavoro committato:** dire in chiaro il caso di test cambiato; limiti della divisione in punti (titoli e paragrafi, rientro dopo una riga vuota).
11. **K10 e K14, prima di scrivere:** la gravità di K14 si legge dalla nota senza fermarsi quando manca (la nota è facoltativa); nomi indipendenti dal testo lungo dell'attesa; casi di K10 = numero di celle, con la somma controllata; adattatori provati su dati finti.
12. **K10 e K14, a lavoro committato:** controllare la lunghezza del nome delle note di K14 (corretto, con test visto rosso); dire perché i primi 6 test erano rossi; aggiornare le fonti dei numeri e i comandi.

## Candidato strumento
Nessuno.
