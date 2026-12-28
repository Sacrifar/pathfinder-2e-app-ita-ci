# Audit: scelte dei talenti (G10: C20, C21, C22)

Branch `claude/audit-scelte-talenti` da `origin/lavoro/migliorie-6` (`adee35c8e`). Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Estensione chiesta dal confronto audit ↔ bug (`confronto-audit-bug.md`, righe C20-C22). **Il codice dell'app non è cambiato.**

## Esito

| Riga | Coperta | In breve |
|---|---|---|
| C20 «righe “solo se” a scelta non fatta» | **parziale (153/257)** | 20 talenti con difetti, 70 casi. I 9 di `fix-qa-e1.md` si vedono tutti, più Animal Swiftness. Negli altri **104** talenti con regole che aspettano la scelta, sulla scheda di prova non si vede niente nemmeno a scelta fatta: lì l'esito è a vuoto (vedi «Quanto vede C20») |
| C21 «talento già posseduto e dato dal background: nessun avviso» | **sì** | nessun avviso in nessuna delle 413 coppie origine / talento (79 talenti); in più, in 372 il talento del background manca al 1° livello (ST-09) |
| C22 «incantesimi del Qi esauriti ancora offerti» | **sì**, riprodotto | i 4 talenti degli incantesimi qi |

Casi attesi (confrontati con `!==`): **217** nel normale (70 di C20, 79 di ST-07 uno per talento, 68 di ST-09) e **855** nel completo (70 + 413 + 372); C22 a parte: 4.

## File

| File | Contenuto |
|---|---|
| `src/audit/sceltaTalentiLib.ts` | lo stato «talento preso e non scelto», le righe sulla scelta, l'ablazione. Riusa la libreria dell'audit di background ed eredità **senza cambiarne le firme** |
| `src/audit/sceltaTalenti.audit.test.ts` | C20 e C21 |
| `src/audit/sceltaTalentiSelettore.audit.test.ts` | C22, con il selettore dei talenti montato (`happy-dom`) |
| `src/audit/sceltaTalenti.known.ts` | i difetti noti (ST-01 … ST-09), le coppie di ST-07 per talento e di ST-09 per forma, i casi attesi |
| `scripts/obsidian/fonti.mjs`, `src/audit/obsidianEsporta.audit.test.ts` | l'elenco è **registrato** in `obsidian:esporta` in questa stessa PR (decisione del coordinatore: ogni PR registra il proprio elenco): una nota per difetto, con i casi del giro completo |

**Zone** delle note, assegnate qui: ST-01, ST-02, ST-03 e ST-08 «Talenti e archetipi»; ST-04 e ST-06 «Difese, condizioni, buff ed effetti»; ST-05 «Armi, danni, dadi, impulsi»; ST-07 e ST-09 «Background, eredità, stirpi». Un difetto senza zona o senza righe, o casi che non tornano con quelli dichiarati nel file, fermano l'esportazione. In questa PR **il vault non è stato riesportato** (lo fa il coordinatore dopo l'unione).

## Come si lancia e quanto dura

```
npx vitest run --config vitest.audit.config.ts sceltaTalenti
```

- **Normale:** i due file, 13 test (più la misura di copertura, saltata), **98 s** in tutto sul codice finale, 118 s in una corsa con il PC più carico. Nel file: C20 33-50 s, C21 15-19 s.
- **Completo** (`AUDIT_FULL=1`): i due file **286 s** nell'ultima corsa (237-239 s il solo file di C20 e C21 in quelle precedenti: C20 circa 55 s, copertura circa 60 s, C21 76-91 s). C22 è uguale nelle due modalità.
- Sono in `audit:effects` (stesso schema di nomi), non nella suite principale né nelle guardie.

## C20: prima della scelta non agisce niente

**Stato provato:** scheda di prova dell'audit sui background (Umano, Guerriero, 20° livello, qualche arma, armatura e scudo) con **la sola voce del talento** e nessuna scelta fatta.

**Due controlli:**
1. **Righe sulla scelta:** nel pannello situazionale (voci non risolte e interruttori, con **le stesse due selezioni del pannello**: `isDefenseDCOnlyEffect` e `groupsForPanel`, importate dall'app; una funzione unica che dia le righe del pannello non c'è, e crearla avrebbe toccato l'app) e tra le spunte sui tiri, le righe del talento la cui condizione nomina un'opzione di una sua scelta. Si guardano le condizioni della riga, non il testo «solo se». L'ablazione del secondo controllo legge invece il pannello senza quelle selezioni (è la superficie della libreria riusata).
2. **Ablazione:** per ogni regola che aspetta una scelta del talento, toglierla non deve cambiare niente di ciò che il giocatore vede (scheda, concessioni, numeri, tiri, pannello, Colpi). Le caselle del piano sono escluse.

**Popolazione e campione:** 313 talenti con una scelta, 257 con almeno una regola che la aspetta. Normale: **148**, cioè tutti quelli con un elenco fisso di opzioni, uno su quattro degli altri (dipende solo dal nome del talento), i 9 di `fix-qa-e1.md` e ogni talento elencato tra i noti. Completo: tutti i 313. Il completo trova gli stessi casi del normale: l'unico talento in più (`eternity-incinerating-blaze`) è ora tra i noti, quindi sta anche nel campione.

**Risultati:** 70 casi su 20 talenti.

| Noto | Gravità | Casi | Che cosa | Talenti |
|---|---|---|---|---|
| ST-01 | media | 34 | righe «solo se: <opzione>» prima della scelta | Animal Senses, Animal Swiftness, Aqueous Dragonblood, Arcane Locomotion, Bloodline Mutation, Eyes of Night, Greater Animal Senses, Hold Mark, Natural Senses, Summiting Dragonblood |
| ST-02 | media | 20 | la barra in alto (computer e telefono) elenca come «Situazionali» i sensi e le Velocità di **tutte** le opzioni | gli stessi, tranne Animal Swiftness e Hold Mark |
| ST-03 | bassa | 1 | anche a scelta fatta la spunta sul tiro nomina i quattro marchi | Hold Mark |
| ST-04 | bassa | 10 | righe e interruttori offerti prima della scelta che ne decide il bersaglio (abilità, arma, icona) | Eldritch Researcher Dedication, Mortal Possibility, Signature Weapon (chiede anche Improved Signature Weapon, che il personaggio non ha), Infinite Blades, Mated Birds, Eternity-Incinerating Blaze |
| ST-05 | bassa | 2 | il Colpo concesso c'è già, «1d4+8 senza tipo» | Foxfire, Sprite's Spark |
| ST-06 | bassa | 3 | riga «scelta ancora da fare nella fonte»: nel pannello non attiva niente, e lì stanno solo righe che si attivano (decisione dell'utente del 2026-11-13) | Benefactor's Resistance, Draconic Resistance, Bloodline Mutation |

- **I 9 di `fix-qa-e1.md`** (Animal Senses, Natural Senses, Greater Animal Senses, Eyes of Night, Aqueous e Summiting Dragonblood, Hold Mark, Arcane Locomotion, Bloodline Mutation) hanno tutti righe sulla scelta. Il **decimo** è Animal Swiftness.
- **A scelta fatta** (prima opzione di ogni casella) le righe sulla scelta spariscono in tutti, tranne Hold Mark (ST-03).
- **Spuntare quelle righe dà l'effetto senza scegliere:** provato con una sonda su Bloodline Mutation (con tutte le spunte accese compaiono scurovisione, volo e nuoto). Sugli altri della seconda sonda (ST-04 tranne Eternity-Incinerating Blaze, ST-06, Hold Mark, Animal Swiftness), accese le spunte, niente cambia fuori da pannello e spunte sui tiri.
- **Riga «scelta ancora da fare»** (ST-06): il pannello la mostra di proposito, ma è un difetto (decisione del coordinatore, per la regola dell'utente del 2026-11-13). Un talento che ne mostrasse una senza essere in ST-06 fa diventare rosso l'audit.

### Quanto vede C20

Misura nel completo (test «C20, copertura», dietro `AUDIT_FULL=1`), **a cricchetto** (dopo la revisione di #354): l'elenco dei talenti provati sta in `sceltaTalenti.known.ts` (`KNOWN_PROVEN`) e il numero di quelli con regole che aspettano in `KNOWN_WAITING`; un talento provato in più o in meno fa diventare rosso il completo, e nel normale è rosso un nome dell'elenco che non è più tra quelli con regole che aspettano. I nomi a vuoto stanno in `audit-out/scelta-talenti-completa.json`, `c20Copertura`. per ogni talento con regole che aspettano la scelta, fatta la prima opzione di ogni casella, almeno una di quelle regole si vede?

| Talenti con regole che aspettano la scelta | 257 |
|---|---|
| almeno una regola si vede a scelta fatta (**provati**) | **153** |
| nessuna si vede (**a vuoto**) | **104**, di cui 28 senza che la scelta si riesca a fare |

Per i 104 il controllo di ablazione non dimostra niente: la scheda di prova (Umano Guerriero di 20°, senza Dedizioni, icone, abilità maestre) non dà loro modo di agire. Il controllo sulle righe (il primo) vale comunque quando una riga compare. Nessuno dei 20 talenti con difetti è tra i 104. Quanti dei 104 stiano nel campione normale non l'ho contato. **Per chiuderli servirebbero schede su misura** (classe, stirpe, Dedizione di ognuno): non fatto.

**Visto accanto, non controllato dall'audit:**
- **Sprite's Spark:** sulla scheda di prova la casella non offre **nessuna** delle sue 13 opzioni. Non ho provato con la stirpe Folletto.
- **Mortal Possibility:** casella senza opzioni sulla scheda di prova, che non ha abilità maestre. **Bloodline Mutation:** due caselle (i tratti) senza opzioni.
- **Senza casella nel piano** sulla scheda di prova: Dragon Disciple Dedication, Dragonet Breath, Magical Knowledge, Morphic Strike.

## C21: talento già posseduto e dato anche dall'origine

**Stato:** quello `gia-posseduto` dell'audit sui background: il giocatore ha il talento in un posto di talento di abilità del 2° livello, poi sceglie il background o l'eredità che lo dà. Solo talenti non ripetibili: 413 coppie (379 background, 34 eredità), 79 talenti. Normale: la prima coppia di ogni talento (79); completo: tutte.

**Controllo:** sulla riga del piano della copia del giocatore deve comparire un segnale (valore diverso, `staleNote`, `lockedNote`, `valueFlags`) che sulla stessa scheda **senza** l'origine non c'è. Non pretende un testo preciso. In tutte le coppie la riga del giocatore è stata trovata.

**Risultato:** nessun avviso in nessuna coppia (ST-07). Copie nella scheda al 20° livello: **una** in 372 coppie (resta solo quella del giocatore), **due** in 40 e **tre** in 1 (il doppione è BE-07, già noto).

**ST-09 (media), un difetto a parte:** in **372** coppie nel completo (68 nel normale) **al 1° livello il talento del background non c'è**: la copia del giocatore, di 2° livello e quindi sopra il livello, blocca la concessione, mentre per l'invariante del builder una voce sopra il livello non conta (decisione del coordinatore; `fix-qa-e1-4.md` lo dava come limite noto). Si conta solo se lo stesso background, da solo, al 1° livello il talento lo dà. La **forma** è una sola, «background», con le coppie contate (`KNOWN_BLOCKED`): nelle 34 coppie con un'eredità non succede (la scheda tiene due copie, che è BE-07). Una forma nuova o un numero diverso fanno diventare rosso l'audit.

### L'avviso di ST-07

**Regole:** nei manuali **non ho trovato una regola generale** per un talento ricevuto due volte. Cercate nel Player Core 1 (e nel GM Core) le formule «same feat», «already have», «more than once», «can't select/take a feat», «redundant»: esiste la regola per le **abilità** addestrate due volte (si addestra un'altra abilità; una Conoscenza solo con un'altra Conoscenza), che non parla di talenti, e le righe «Special» dei singoli talenti ripetibili.

**App oggi:** il talento non si raddoppia (salvo BE-07), quindi il posto speso dal giocatore non gli dà niente in più, e il piano non lo dice.

**Approvata dal coordinatore:** una nota sulla riga **del giocatore**, l'unica che può cambiare, nella forma di «Già scelto in un'altra copia di questo talento» (`staleNote`), senza togliere niente da sola:
- IT: «Già concesso da «{origine}»: qui puoi sceglierne un altro.»
- EN: la chiave corrispondente si scrive quando si farà il fix (per esempio «Already granted by “{origin}”: you can pick another one here.»).

Scartata: la nota sulla riga del background, che il giocatore non può cambiare.

## C22: gli incantesimi del Qi esauriti

**Fonte ritrovata:** `fix-qa-e1-4.md`, limiti di B1 («Incantesimi del Qi» è il nome del talento): «la scheda offre solo i due incantesimi nominati, mentre il testo ammette anche “un altro incantesimo qi di quel rango”. Una terza copia ora non ha opzioni e resta “da scegliere”».

**Osservato** sui quattro talenti (Qi Spells, Advanced, Master, Grandmaster), tutti ripetibili «scegliendo ogni volta un incantesimo diverso»: la casella offre due incantesimi; presi entrambi, **il selettore vero** scrive ancora «Selezionato (ripetibile)» e il pulsante «Seleziona» è attivo; la casella della terza copia non ha opzioni. 4 casi (ST-08).

**Il difetto è il selettore** (decisione del coordinatore): l'atteso è che un talento con gli incantesimi esauriti **non sia offerto**, cioè assente dalla lista o in lista e disattivato, come un talento non ripetibile già preso (Robustezza, il controllo dello strumento: offerto finché non lo si ha, poi in lista ma disattivato). «Offerto» è misurato come **in lista** (la sua riga `.browser-item`, cercata per nome) **e selezionabile**. Quanto è lunga la lista degli incantesimi non conta. Il test prende copie finché la casella offre qualcosa, quindi resta valido se la lista cambia. Coperti solo questi quattro talenti: gli altri ripetibili con un elenco finito non sono controllati.

## Prove di rosso

I tre difetti sono **vivi** nell'app: non si possono reintrodurre. Sono provati **nei due versi**.

**Giro A, voci note tolte** (una per riga: la chiave di Foxfire, `toughness` da C21, Qi Spells da C22): 4 test rossi. C20 «nuovi: foxfire»; C21 «nuovi: toughness»; casi 147 invece di 149; C22 rosso su Qi Spells.

**Giro B, app corretta per il tempo del test** (poi annullato):

| Riga | Correzione temporanea | Rosso |
|---|---|---|
| C20 | le opzioni delle scelte dei talenti trattate come «non scelte», come già per le eredità (`activeRules.ts`, `situationalEffects.ts`) | **38 risultati su 53 spariti**, nessuno nuovo, nessun errore; i 15 rimasti non passano da un'opzione con nome (ST-04, ST-05, ST-06 in parte, un modello di Animal Swiftness) |
| C21 | una nota di prova sul posto di abilità del 2° livello quando c'è un background (`levelSections.ts`) | **73 talenti su 79** spariti (restano muti quelli la cui prima coppia è un'eredità, che la nota di prova non raggiunge) |
| C22 | «Seleziona» disattivato per un talento qi già posseduto (`FeatBrowser.tsx`) | **4 talenti su 4** rossi, più il conteggio |

La prima prova di C20 **non valeva** (mancava un import nella modifica temporanea: i talenti andavano in errore); è stata ripetuta. In quella stessa corsa C21 e C22 **valgono**, riletti nel registro: C21 rosso sul confronto finale con 73 «spariti» e nessun «nuovo» (i controlli su errori e righe mancanti, che vengono prima, erano passati); C22 rosso su `visto: false` invece di `true` per tutti e quattro, senza errori (il file del selettore non passa dal modulo rotto).

**Dopo:** `git diff` rispetto al branch base vuoto sull'app e i quattro file identici (`cmp`) alle copie fatte prima. Ripristini con Edit; due volte la rimozione di una riga ne ha unite due, visto con `git diff` e corretto. L'elenco dei noti dopo il giro A è stato invece ripristinato **con `cp`** dalla mia copia nello scratchpad, non con Edit.

**ST-09** (aggiunto dopo la decisione del coordinatore), nei due versi: con l'app corretta per il tempo del test (in `backgroundItemFeats.ts` blocca la concessione solo una copia non superiore al livello) le coppie bloccate passano da 68 a **0**, senza errori, e l'unica voce «sparita» è `…origine-bloccata-al-1-livello:background` (ST-07 non cambia); con la voce tolta dall'elenco, la stessa chiave è «nuova» con 68 casi e il conteggio dei casi è rosso (79 invece di 217, con il solo C21 eseguito). Dopo, `backgroundItemFeats.ts` identico alla copia.

**Dopo la revisione di #354** (0 alte, 0 medie, 3 basse):
- **Cricchetto sui provati:** tolto `wormskin` dall'elenco e messo `toughness` → rosso il completo («nuovi: wormskin», «spariti: toughness») e rosso il controllo che gira anche nel normale (`toughness` non è un talento con regole che aspettano).
- **«Offerto» nella lista:** con il selettore corretto per il tempo del test in modo da **togliere dalla lista** i talenti qi già presi (il pulsante restava premibile, perché il dettaglio è preselezionato) → 4 su 4 rossi più il conteggio. La misura di prima, sul solo pulsante, qui sarebbe rimasta verde.
- **Filtro del pannello:** il completo dopo la correzione dà gli stessi risultati di prima (verde sui noti). **Non ha una prova rossa:** oggi nessun talento ha una riga sulla scelta che il pannello scarti per quel filtro, e non ho costruito un caso finto.
- Dopo le prove: `FeatBrowser.tsx` e l'elenco identici alle copie.

**Controlli dello strumento, nel test:** a scelta fatta l'ablazione vede le regole del talento (Hold Mark), quindi «non agisce» non è un lettore cieco; il confronto di C21 vede una nota o un segnale nuovo e ignora quello che c'era già (righe finte); un talento non ripetibile già posseduto (Robustezza) nel selettore non si può riprendere.

**Non provato:** ogni singola chiave dei 70 casi non è stata tolta una per una; il cricchetto è lo stesso.

## Test visti rossi prima del fix

Non c'è nessun fix: l'audit descrive difetti presenti e il codice dell'app non cambia. I rossi visti sono le **prove di rosso** qui sopra:
- `sceltaTalenti.audit.test.ts` › «C20: prima della scelta…» (voce nota tolta; app corretta per il tempo del test);
- `sceltaTalenti.audit.test.ts` › «C21: il piano avvisa…» (idem) e «i casi dei difetti sono quelli elencati» (147 invece di 149);
- `sceltaTalentiSelettore.audit.test.ts` › i quattro talenti del Qi (voce nota tolta; selettore corretto per il tempo del test);
- il primo giro dei due test di C20 e C21, con l'elenco ancora vuoto.

## Limiti

- **Una scheda sola:** Umano Guerriero di 20°, anche per talenti di altre classi e stirpi. Effetti e caselle che dipendono da classe, stirpe, abilità maestre o oggetti posseduti possono non vedersi: è il motivo dei 104 talenti a vuoto («Quanto vede C20»).
- **Solo lo stato senza scelta;** il «dopo» è la prima opzione di ogni casella, e solo per i talenti con righe sulla scelta.
- L'ablazione giudica le regole che **nominano** una scelta del talento. Una regola che non la nomina non è giudicata.
- Nel campione normale i talenti con scelta aperta sono uno su quattro: un difetto nuovo in uno degli altri si vede solo nel completo.
- C21: il segnale è cercato sulla riga della copia del giocatore, in un posto di abilità del 2° livello; altri livelli o posti non sono provati.
- I campi temporali sono esclusi dalla libreria riusata.

## Comandi eseguiti

PC condiviso: prima di ogni comando pesante, attesa che non girasse un altro vitest, tsc, build o Playwright (fino a 14 minuti). `maxForks=2`.

- `npm run generate:pf2e-data`: dati invariati.
- I due file nuovi con i noti definitivi: completo **13 su 13**; dopo la misura di copertura, il file di C20 e C21 nel completo **8 su 8** e i due file nel normale **13 su 13** (1 saltato). Prima, il completo senza noti era servito a raccogliere i risultati.
- Le prove di rosso qui sopra; due sonde temporanee in `src/audit`, poi cancellate.
- `tsc --noEmit` sui due test nuovi (`tsc -b` non copre `src/audit`): 0 errori nei file nuovi, dopo una conversione di tipo resa esplicita; `npm run lint`: 0 errori, 62 avvisi (il tetto).
- `inventarioCopertura` e `obsidianEsporta` (il primo legge tutti i file di test): 33 su 33.
- test:guardie: esito verde in 222 s (63 + 10 + 1 file; 3.694 + 132 + 2 test, 11 saltati), a PC libero.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 5 file>"` (senza `--audit`): tutti i controlli verdi (`tsc -b` 0 errori) tranne, alla prima corsa, le sezioni di questo report, poi aggiunte; la seconda corsa è **VERDE** in tutto.

**Dopo le decisioni e l'unione della base:** normale dei tre file (i due dei talenti e quello dell'esportazione) **53 su 53**, 1 saltato (la copertura), 132 s; completo di C20 e C21 **8 su 8** (237 s), che conferma 855 casi e 372 per ST-09. Il file dell'esportazione ha 40 test, due dei quali nuovi per questo elenco (note, zone, casi; adattatore su dati finti). In questo secondo giro: `test:guardie` verde (224 s), `check:delegato` VERDE sui 7 file, lint senza errori (62 avvisi, il tetto), tipi dei test toccati senza errori, `inventarioCopertura` 2 su 2. L'advisor **non era disponibile**.

**Dopo la revisione di #354:** completo dei due file talenti **14 su 14** (286 s); normale dei due file talenti, dell'esportazione e dell'inventario **55 su 55**, 1 saltato (111 s); tipi dei test toccati e lint senza errori; `check:delegato` VERDE sugli 8 file e `test:guardie` verde (229 s). È cambiata anche la riga C20 di `confronto-audit-bug.md` (**parziale 153/257**, con una nota: i totali di quel report restano quelli dell'analisi).

## Checklist (DELEGA)

Il codice dell'app non è toccato. 1. Test rosso: sì, nei due versi. 2-3. Stringhe dell'app: nessuna (i testi proposti stanno solo qui). 4. Slug e `_id`: le chiavi usano lo slug; la voce di prova usa `rawId || id`. 5. Livello: vedi «A parte» in C21. 6. Righe inerti del pannello: ST-06. 7, 9. Non applicabile. 8. Desktop e mobile: ST-02 letto nel codice per entrambi (`TopBar`, `MobileCharacterSheet`), non visto a schermo. 10. Il report dice quello che fa il codice: numeri presi dai JSON delle corse. 11. Regole: cercate nei manuali per C21, testo non copiato. 12. Advisor: sì. 13-16. Non applicabile.

## Da ricontrollare nel browser

- Animal Senses preso e non scelto: barra in alto «Situazionali: …» e righe del pannello.
- Hold Mark a scelta fatta: testo della spunta sui tiri salvezza.
- Tre copie di Qi Spells: la terza senza incantesimi.
- Sprite's Spark su un personaggio con la stirpe Folletto: la casella offre le opzioni?

## Decisioni del coordinatore (dopo la prima consegna)

1. **C21:** sì alla nota sulla riga del giocatore, accorciata in «Già concesso da «{origine}»: qui puoi sceglierne un altro.».
2. **ST-06:** le righe «scelta ancora da fare nella fonte» **non** restano nel pannello: sono difetti.
3. **1° livello:** la concessione bloccata da una copia sopra il livello è un difetto (ST-09), raggruppato per forma.
4. **C22:** il difetto è il selettore.
5. **Ordine:** ogni PR registra il proprio elenco noto in `fonti.mjs`.

Dopo queste decisioni la base (`lavoro/migliorie-6`) è stata unita nel branch.

## Advisor

Consultazioni: **2**.
1. **Prima di scrivere:** file nuovi e noti separati da quelli letti da `obsidian:esporta`; rilevare sulle condizioni delle righe e solo quelle legate alla scelta, con il controllo a scelta fatta; «scelta ancora da fare» come specie a parte; popolazione prima del campione; per C21 una nota sulla riga del giocatore e il 1° livello a parte; per C22 la funzione vera del selettore; prove di rosso nei due versi.
2. **A lavoro committato:** rileggere nel registro il motivo dei rossi di C21 e C22 del giro con l'import mancante (validi); **misurare quanto vede C20** (in quanti talenti, fatta la scelta, una regola si vede); rilanciare il normale sul codice finale; scrivere che i noti vanno registrati nel lavoro Obsidian e chiedere l'ordine al coordinatore.

## Candidato strumento

- **Attesa del PC libero:** uno script che aspetta che non girino altri comandi pesanti (di qualunque sessione) e poi lancia il comando. Usato qui da scratchpad (`attendi-pc.ps1`, 20 righe); utile a ogni sessione quando il PC è condiviso.
- **Candidato hook** (lezione già scritta, errore ripetuto: `docs/lezioni/modificare-file.md`): Edit con `new_string` vuota e `old_string` che inizia con un a capo → unisce due righe; rimedio: sostituire sulla stessa riga e controllare `git diff`.
