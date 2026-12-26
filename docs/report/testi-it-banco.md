# Testi italiani segnalati dal banco

## Esito

Correzioni applicate su `claude/testi-it-banco`, base `77637c640`, senza commit. Il file dei rilievi aggiuntivi `vuoto.txt` era vuoto.

Ho contato nel diff di Vitest del log `log-banco-818-031daca65.txt` le righe con strato, livello, lingua italiana e indicazione «inglese», senza ricontare il riepilogo intermedio. I 1.025 scarti di `scarti-banco-818-031daca65.txt` si dividono in 738 di scheda, 239 di comandi e 48 di pannelli. Raggruppando per testo da correggere, indipendentemente da PG, livello, larghezza e lettore, i casi sono 14. Le due frasi di Bon Mot sono un solo caso.

## File e comportamento

Nella tabella F indica `src/data/i18n/feats.it.json`, S indica `src/data/i18n/spells.it.json` e T indica `src/data/translations.ts`. Le prove sulle descrizioni sono in `src/utils/qaTestiRicontrollo.test.tsx:40` e verificano sia il testo semplice sia il dettaglio formattato. I frammenti inglesi identificano i punti delle descrizioni originali.

| Caso | Scarti | File e riga | Resa italiana | Prova |
|---|---:|---|---|---|
| Masquerade of Seasons Stance | 436 | F 6559 | «i passi iniziali della Mascherata delle Stagioni» | «opening steps to the Masquerade of Seasons» designa il ballo. Il talento resta «Posizione della Mascherata delle Stagioni» come in T 3353. |
| Bon Mot | 210 | F 4134 | «alla tua Battuta Pungente» e «se usi di nuovo Battuta Pungente con successo» | «a retort to your Bon Mot» e «issue another Bon Mot and succeed», nome in F 456. |
| Quick Repair | 78 | F 4488 | «perde il tratto esplorazione» | «loses the exploration trait», `src/i18n/it.ts:5334` e `actions.it.json:541`. |
| Swift Sneak | 42 | F 4940 | «Puoi usare Furtività Rapida» | «You can use Swift Sneak», nome in F 3458. |
| Improved Poison Weapon | 46 | F 4412 | «il veleno applicato con Arma Avvelenata» | «a poison you apply with Poison Weapon», T 3371. Il rimando iniziale e il richiamo successivo coincidono. |
| Educate Allies | 35 | F 4409 | «bonus di circostanza personale da Esperto di Spettacoli» | «personal circumstance bonus from Well-Versed», T 916. |
| Impossible Polymath | 6 | F 5088 | «usando Polimata Esoterico» | «using Esoteric Polymath», F 1205. |
| Reactive Distraction | 8 | F 5097 | «Usi Distrazione Perfetta», «pronta all'uso» | «You use Perfect Distraction», T 3368. |
| Ricochet Stance (Rogue), ft | 27 | F 5448 | «per una distanza pari al suo incremento di gittata» | «a number of feet equal to its listed range increment». Il rimando alla gittata non ha un valore fisso da convertire. |
| Supporto del lupo | 81 | `src/utils/companionSupport.ts:84–92` | «Tendini Lacerati (Lupo)» | `banco/sessione.ts:524` passa il nome del modello. `src/data/pets.ts:153–155,186–187` contiene entrambe le lingue. `companionSupport.test.ts:41` verifica anche Wolf Junior e la resa inglese. |
| Ricordare Conoscenza | 48 | `src/i18n/it.ts:5299` | «Conoscenza dell'Enigma» senza glossa | F 4115 e glossario 518. `SkillActionsModal.tsx:431` usa la stessa chiave per Arcano, Artigianato, Natura, Occultismo, Religione e Società. Prova del dizionario nelle due lingue. |
| at least one firearm | 5 | `src/utils/spellText.ts:250` | «addestrato in almeno un'arma da fuoco» | «trained in Deception and at least one firearm» di Alkenstar Agent Dedication. Il validatore può restituire solo il secondo requisito. Prova DOM in `src/components/desktop/FeatPrereqLine.dom.test.tsx:48`. |
| Quickened | 1 | `src/utils/grantedFlagLabel.ts:45–46` | «Velocizzato» | «You are permanently … Quickened» di Eternal Composition. La concessione viene da `conditionitems.Item.Quickened`. Prova DOM sul nome in `FeatPrereqLine.dom.test.tsx:48`, T 4513 e glossario 163. |
| Phantasmal Minion | 2 | S 2438 | «Evochi un Servitore Fantasmatico» | «You summon a … Phantasmal Minion», S 1119 e glossario 69. Etichetta italiana sul riferimento alla creatura. |

### Altre occorrenze verificate

| Caso | File e riga | Resa e prova in qaTestiRicontrollo |
|---|---|---|
| Ricochet Stance (Fighter) | F 5568 | Stesso «a number of feet equal to its listed range increment» del Ladro, quindi «per una distanza pari» anche per il Guerriero. |
| Whirling Throw | F 5702 | «10 feet, plus 5 feet × your Strength modifier» è già scritto come 3 m più 1,5 m × il modificatore di Forza. Tolta la ripetizione in piedi, mantenuta la formula dei danni. |
| Witch's Armaments | F 5790 | «by up to several feet» nei Capelli Viventi reso con «di qualche metro», senza fissare una misura esatta. |
| Persistent Servant | S 2753 | «You call forth a … Phantasmal Minion» diventa «Richiami un Servitore Fantasmatico». |

Altri lettori controllati: `getContentDescriptionIt`, `stripHtml`, `parseDescriptionBlocks`, `FeatsPanel`, `FeatBrowser` (avviso nella lista e nel dettaglio, concessioni), `getCharacterActions` e `printActions`, `WeaponsPanel` e `BattleFormTab` (stessa etichetta), `supportNotes` e `SkillActionsModal`. Nessuna modifica alle regole, alle descrizioni inglesi, agli identificatori dei riferimenti o ai dati salvati.

## Falsi positivi e termini

Nessun falso positivo tra le 1.025 righe. Fuori dagli scarti resta la glossa «Veloce (Quickened)» di Apice Cinetico in `src/i18n/it.ts:5212`, autorizzata da `docs/GLOSSARIO-IT.md:518` e `src/audit/testoIt.eccezioni.ts:75`. Le chiavi dei dizionari e i nomi interni agli UUID sono riferimenti tecnici. Le tabelle di privilegi in piedi hanno già una conversione in metri alla lettura (`docs/MAPPA-APP.md`, §2.11).

Nessun nome nuovo proposto. Per il supporto, il nome identico a quello inglese del modello standard è indistinguibile da un nome scelto uguale dal giocatore. In italiano appare il nome localizzato anche in questo caso. I modelli personalizzati e i nomi diversi conservano il nome scritto.

## Test visti rossi prima del fix

Con `npm test -- --run` sui tre file modificati e 1–2 fork, 18 prove rosse e 26 verdi. Tutti i nuovi casi sono falliti sui testi originali.

- `src/utils/qaTestiRicontrollo.test.tsx` › banco, 12 talenti e 2 incantesimi indicati nelle tabelle, più Ricordare Conoscenza.
- `src/utils/companionSupport.test.ts` › traduce il nome predefinito del lupo e conserva il nome scelto per il compagno.
- `src/components/desktop/FeatPrereqLine.dom.test.tsx` › Composizione Eterna concede Velocizzato e Dedizione dell’Agente di Alkenstar mostra in italiano anche il solo avviso sull’arma.

## Comandi eseguiti

- `npx vitest run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con i 49 file mirati, compresi i tre aggiornati, i test che citano i termini, le traduzioni, i pannelli e `qaFixtures.test.ts`. Esito verde in 103,56 s, 4.760 prove superate e 32 saltate nelle fixture QA.
- `git diff --check` pulito. In `docs/MAPPA-APP.md` §2.11 ho aggiunto i percorsi delle concessioni e degli avvisi parziali del catalogo.
- `npm run test:guardie` — test:guardie: verde in 544 s. Fase principale 96 file in 302 s, controlli con configurazione audit inclusi nello script 14 file in 180 s, isolati 3 file in 62 s. Totale 6.257 prove superate e 35 saltate (32 in `qaFixtures` e 3 in `testoIt`).
- `npx eslint` sui sette file TS e TSX modificati — uscita 0.
- `npx tsc --noEmit -p tsconfig.json` — uscita 0.
- Altri 18 file mirati con `npx vitest run` e gli stessi limiti. Incluse le scansioni delle descrizioni, i testi QA, le azioni in scheda e stampa, i pannelli di supporto e abilità. Tutte le 167 prove superate in 43,41 s.
- `npx vitest run --config vitest.isolated.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/data/i18n/index.test.ts` — 2 prove superate in 12,14 s. Le tre esecuzioni mirate dopo le correzioni totalizzano 68 file e 4.929 prove superate. Le guardie sono conteggiate a parte perché ripetono alcuni file.

## Checklist

1. **Test rosso prima del fix** — Sì, 18 prove fallite sui testi segnalati.
2. **Stringhe in entrambe le lingue** — Sì, nessuna nuova chiave. Riutilizzate le coppie già presenti nei dati dei compagni e nei dizionari. La chiave inglese per l'Enigma resta in `src/i18n/en.ts:5399`.
3. **Nomi inglesi nell'interfaccia italiana** — Sì, ricontrollate le rese dei casi in tabella e le distanze.
4. **Slug e identificatori Foundry** — Non applicabile, nessun rilevatore di talenti modificato.
5. **Livello** — Non applicabile, nessuna soglia modificata.
6. **Righe inerti nel pannello situazionale** — Non applicabile, nessuna nuova spunta.
7. **Dati calcolati non salvati nell'inventario** — Non applicabile, nessuna scrittura.
8. **Desktop e mobile** — Sì per le sorgenti comuni e le prove automatiche. Nessun controllo visivo diretto.
9. **Doppia applicazione** — Non applicabile, nessun effetto applicato dal codice modificato.
10. **Corrispondenza tra report e codice** — Sì, conteggi ricavati dal log completo e righe verificate nel diff.
11. **Regola dal manuale** — Non applicabile, solo localizzazione. Confrontate le descrizioni originali senza modificare le regole.
12. **Advisor** — Non applicabile, strumento assente.
13. **Estensione ad altri oggetti** — Sì, quattro ulteriori descrizioni lette e provate separatamente. La traduzione delle concessioni usa la tabella delle condizioni dell'app.
14. **Test di tutta l'area** — Sì, ricerca di nomi e slug nei test locali, incluse le prove di traduzione e gli altri lettori.
15. **Tutte le strade dello stesso dato** — Sì, lettori elencati sopra.
16. **Collisioni e doppioni** — Sì, nessuna nuova chiave, nessun cambiamento negli id delle carte o negli UUID. Il limite sui nomi uguali al modello è indicato sopra.

## Da ricontrollare nel browser

I nuovi casi hanno prove automatiche. Per il controllo visivo facoltativo a 1440 e 375 px, dalla scheda italiana con le fixture di `scripts/qa/fixtures`:

| Personaggio | Passi | Atteso |
|---|---|---|
| `Q19b-investigatore-L9.json` | Aprire Talenti e Furtività Rapida di livello 8 nel piano del PG. | «Puoi usare Furtività Rapida mentre scavi, scali, voli o nuoti». |
| `shadow-L18.json` | Aprire Azioni e Battuta Pungente. Leggere Successo Critico e Fallimento Critico. | «alla tua Battuta Pungente» e «se usi di nuovo Battuta Pungente con successo». |
| `DCP10-ranger-precisione-lupo-L5.json` | Aprire Armi o Attacco e leggere la spunta di supporto sul Colpo senz'armi. | «Tendini Lacerati (Lupo)». Questa fixture copre il compagno di classe. Il nome iniziale Wolf del banco è coperto da `companionSupport.test.ts`. |

## Non verificato

Come richiesto, nessun giro del banco, browser reale, build, suite generale, audit autonomo o `tsc -b`. Il controllo della PR 818 non è in questo branch. I risultati riguardano le sorgenti e le prove locali. Omesso `check:delegato` perché `scripts/check-delegato.mjs:202` impone tre fork anche con `--no-tsc`. Eseguiti separatamente i controlli del brief con al massimo due fork.

## Decisioni richieste

Nessuna.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Candidato hook

Se `Get-CimInstance` riceve «Accesso negato», ignorare lo zero a valle e confrontare due letture di `Get-Process` come da `docs/lezioni/shell-comandi.md:24`. Qui l'autorizzazione per la lettura delle righe di comando non è riuscita. Prima delle guardie i tre processi Node avevano CPU invariata nelle due letture.

## Candidato strumento

Il riepilogo degli scarti perde il testo di comandi e pannelli. Raggruppare anche quelle righe per frase segnalata renderebbe visibili subito i casi poco frequenti, come la singola concessione Quickened.

ESITO: casi corretti 14 su 14, falsi positivi 0, nomi nuovi proposti 0, guardie verdi sì

## Correttivo 1

PR #820, branch `claude/testi-it-banco`, sopra `ea8739591`, senza commit. Questa sezione aggiorna il rapporto iniziale. I sei rilievi provengono da `grezzo-820-finale1.json`. Il file aggiuntivo `vuoto.txt` era vuoto.

### Test visti rossi prima del fix

- **R1** — `companionSupport.test.ts` › «distingue Wolf e Lupo» mostrava due volte «Tendini Lacerati (Lupo)». `sessione.cert.test.ts` › «sostituisce il compagno di Zoofonia» trovava «Wolf» al posto di «Lupo». Entrambi verdi dopo la correzione. Il salvataggio non distingue il nome precompilato da quello scelto. In `companionSupport.ts` ogni nome presente prevale in entrambe le lingue, anche «Wolf». Solo in assenza di nome si traduce il modello standard. Nessuna migrazione. In `banco/sessione.ts` il banco inserisce come nome obbligatorio il nome italiano del tipo («Lupo», poi «Orso» nella prova di sostituzione). Così le risposte rimangono distinte anche per `valoriAperti` e il copione del browser usa lo stesso nome.
- **R2** — `qaTestiRicontrollo.test.tsx` › Persistent Servant, rosso in entrambe le rese con «gregario». «The servant isn't a minion» ora è «Il servitore non è un tirapiedi» in `spells.it.json`. Il nome «Servitore Fantasmatico» resta invariato. Riferimenti in `GLOSSARIO-IT.md` righe 69 e 171 e `traitLabel.ts` riga 135. In `translations.ts` non c'è una voce autonoma per il tratto.
- **R3** — Stesso file › Witch's Armaments, rosso in entrambe le rese con «di qualche metro». Per «by up to several feet» in `feats.it.json` ora si legge «fino a circa un metro», come da glossario righe 12 e 16.
- **R4** — Nelle prove di regressione ho alterato temporaneamente in memoria entrambe le descrizioni caricate. Ho visto fallire Bon Mot senza la fine anticipata, Reactive Distraction con «pronto», Ricochet Stance del Ladro con la distanza raddoppiata e del Guerriero con «ulteriori Colpire», Whirling Throw con base 6 m. Per il Guerriero è essenziale il punto dopo «Colpi», perché «Colpire» inizia con quelle stesse lettere. I controlli coprono anche la replica di Battuta Pungente, le due frasi di Distrazione Reattiva e le distanze per il danno e per l'ostacolo.
- **R5** — Stesso file › Swift Sneak e Phantasmal Minion, rossi togliendo temporaneamente in memoria rispettivamente `descriptionIt` e `rawDescriptionIt`. Le 14 prove leggono ora gli oggetti di `getFeats()` e `getSpells()`. Il testo semplice viene dal primo campo, il dettaglio dal secondo tramite `parseDescriptionBlocks` e `blocksToPlainText`. Nessun recupero manuale dal dizionario per le descrizioni.
- **R6** — `SkillActionsModal.enigmasKnowledge.dom.test.tsx` › Ricordare Conoscenza (it), rosso aggiungendo temporaneamente «(Enigma's Knowledge)» alla fine della nota italiana. Al posto della verifica del prefisso, la prova espande l'azione di Arcano nella finestra vera e controlla la nota completa in italiano e inglese. Verifica che sparisca e ritorni al passaggio 12 → 11 → 12, con slug e ID Foundry. Il testo di partenza specifica «with any skill you can use to … Recall Knowledge» e «only use Automatic Knowledge once per round».

Tutte le alterazioni temporanee sono state rimosse e le prove sono verdi sui contenuti effettivi. Altri lettori controllati: `PetsPanel`, `classCompanionPets`, `printCompanions`, `supportNotes`, `WeaponsPanel`, `BattleFormTab`, `valoriAperti`, `copioneBrowser`, `applyItalian`, i selettori in `useLanguage` e `SkillActionsModal`.

### Verifiche e limiti del correttivo

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Superate 509 prove in 13 file in 77,84 s, comprese le prove DOM di Armi, Forma e azioni di abilità, le prove sui testi e il piano del banco.
- Con `--config vitest.cert.config.ts` e filtro `Zoofonia|R5 rifiuta .*compagn|R5 rifiuta il cambio di ID|R4 riapre Arcano`, altre 8 prove superate in 50,64 s in `sessione.cert.test.ts` e `comandi.cert.test.ts`. Escluse dal filtro altre 104 prove, incluso il caso che costruisce tutti i 57 PG. Totale mirato di 517 prove.
- Per il controllo dei processi `Get-CimInstance` ha dato accesso negato e la richiesta di autorizzazione non è riuscita. Come indicato in `docs/lezioni/shell-comandi.md`, ho atteso la fine dei processi attivi e verificato due letture stabili di `Get-Process` prima delle guardie.
- Nessun browser reale, giro intero del banco, build, suite generale, audit autonomo o `tsc -b`. Come nella verifica iniziale, `check:delegato` impone tre fork e supera il limite del brief. Nessuna modifica ai CSS. Nessuna decisione richiesta o consultazione Advisor (strumento assente).
- `npm run test:guardie` — test:guardie: verde in 491 s. Fase principale 96 file (248 s), audit incluso 14 file (179 s), isolati 3 file (64 s). In totale 6.257 prove superate e 35 saltate (32 fixture QA e 3 testoIt).
- `npx eslint` sui sei file TS e TSX del correttivo e `npx tsc --noEmit -p tsconfig.json` terminati entrambi con codice 0.

### Checklist del correttivo

1. **Rosso prima del fix** — Sì, prove e regressioni simulate descritte per R1–R6.
2. **Due lingue** — Sì, nomi e nota di Arcano provati in entrambe, nessuna chiave nuova.
3. **Italiano** — Sì, tratto e misura conformi al glossario. I nomi propri si conservano.
4. **Slug e ID** — Sì, provati entrambi per Conoscenza dell'Enigma.
5. **Livello** — Sì, andata e ritorno tra 12 e 11.
6. **Spunte inerti** — Non applicabile, cambiano solo le etichette.
7. **Inventario** — Non applicabile, nessuna modifica.
8. **Desktop e mobile** — Lettori comuni e prove DOM, nessuna verifica visiva a 1440 o 375 px.
9. **Doppia applicazione** — Non applicabile, nessun effetto modificato.
10. **Report** — Sì, verificati diff e risultati dei comandi.
11. **Manuale** — Non applicabile, sole correzioni di lingua confrontate con le descrizioni originali.
12. **Advisor** — Non disponibile.
13. **Estensioni** — Non applicabile, nessuna estensione ad altri oggetti.
14. **Area** — Sì per i test mirati indicati sopra, con filtro per il banco.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, due lupi con nomi e ID distinti e sostituzione a ID invariato nel banco.

ESITO: rilievi chiusi 6 su 6 (rifiutati con prova 0), guardie verdi sì

## Correttivo 2

PR #820, branch `claude/testi-it-banco`, sopra `e46a55397`, senza commit. R7 proviene da `grezzo-820-verifica1.json`. Il file aggiuntivo `vuoto.txt` era vuoto.

In `src/utils/companionSupport.ts` la spunta usa il nome salvato dal giocatore se contiene almeno un carattere diverso da uno spazio. In sua assenza sceglie il nome del modello nella lingua della scheda, anche per i compagni personalizzati. In italiano, se manca la traduzione, rimane il nome inglese. Nessuna modifica ai dati salvati o alle regole di Supporto.

Altri lettori controllati: `classCompanionPets` restituisce una stringa vuota se il Ranger non ha dato un nome al compagno. `PetsPanel` e `printCompanions` scelgono già il nome localizzato del modello. `WeaponsPanel` e `BattleFormTab` mostrano la stessa etichetta, che `supportNotes` usa anche come fonte del promemoria.

### Test visti rossi prima del fix

`src/components/desktop/CompanionSupport.dom.test.tsx` › «Ranger con Moon Owl personalizzato (it, senza nome): Supporto: Gufo Lunare». Sulla carta della spada lunga la spunta mostrava «Supporto: Moon Owl». Prima della correzione falliva solo questa prova. Passavano già i tre controlli in inglese senza nome («Support: Moon Owl»), in italiano con nome esplicito «Moon Owl» e in inglese con nome esplicito «Ulula». Dopo la correzione passano tutte e quattro le prove.

### Verifiche del correttivo 2

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, 39 prove superate in 40,32 s su quattro file. `CompanionSupport.dom.test.tsx` (7), `BattleFormTab.support.dom.test.tsx` (3), `companionSupport.test.ts` (16) e `customPets.test.ts` (13).
- `npx eslint src/utils/companionSupport.ts src/components/desktop/CompanionSupport.dom.test.tsx` e `npx tsc --noEmit -p tsconfig.json` terminati con codice 0. Tutti i comandi sono stati eseguiti in sequenza.
- `test:guardie` escluso dal brief. Saltato `check:delegato` perché imposta tre fork. Nessun browser reale, giro completo del banco, audit, suite completa, build o `tsc -b`.

### Checklist del correttivo 2

1. **Rosso prima del fix** — Sì, riprodotto R7 nel DOM. I tre casi di controllo erano già verdi.
2. **Due lingue** — Sì, provate entrambe con e senza nome proprio.
3. **Italiano** — Sì, «Gufo Lunare» se manca il nome e «Moon Owl» se scritto dal giocatore.
4. **Slug e ID** — Non applicabile, nessuna modifica al riconoscimento dei talenti.
5. **Livello** — Non applicabile, nessuna soglia modificata.
6. **Spunte inerti** — Non applicabile, cambia solo il nome nella spunta esistente.
7. **Inventario** — Non applicabile, nessun dato salvato cambia.
8. **Desktop e mobile** — Prove DOM dei pannelli Armi e Forma. Nessun controllo visivo a 1440 o 375 px.
9. **Doppia applicazione** — Non applicabile, nessun effetto modificato.
10. **Report** — Sì, confrontato con diff e risultati dei comandi.
11. **Manuale** — Non applicabile, sola localizzazione.
12. **Advisor** — Non disponibile, nessuna consultazione.
13. **Estensioni** — Non applicabile, nessun altro oggetto o talento modificato.
14. **Area** — Sì, quattro file mirati, inclusi i modelli personalizzati e i compagni standard.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, una sola spunta sulla spada lunga anche quando il nome salvato coincide con il nome inglese del modello. Chiave `petId` invariata.

ESITO: R7 chiuso sì, test verdi sì
