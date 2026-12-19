# L8 — Scelte e proprietà del banco

## Ritocco finale della PR 807

Base `96f10284d`, branch `claude/cert-l8`. Due chiavi del banco L8 in `strati/scelte.ts`, con prova in `strati/scelte.cert.test.ts`. Nessun cambiamento all’app, al piano, alla sessione o al registro delle eccezioni.

### Test visti rossi prima del fix

Nel giro del coordinatore sui 55 PG (`giro-l8-2.txt`, 37/38) falliva «controlla righe e offerte, verifica ogni concessione e la risposta delle caselle pendenti» alla riga 183. Il test aggiunto «confronta sulla stessa chiave l’abilità di Quah Bond diretta e quella sostitutiva» è stato visto rosso in locale. Medicina diretta e Natura sostitutiva risultavano una sola risposta sulla chiave comune.

- **Quah Bond** (*Lost Omens Character Guide*, p. 12, `quah-bond.json`, «or another skill of your choice, if you're already trained in that skill»). La sostituzione scrive due campi. Prima comparivano solo le chiavi per posizione. Il banco le conserva e registra anche sulla chiave comune l’abilità effettiva di Assurance, normalizzata in minuscolo. Il test verifica anche che Medicina diretta e Medicina sostitutiva contino una volta sola.
- **Tattoo Artist** (*Impossible Magic*, p. 241, `tattoo-artist.json`, «you gain the formulas for four common magical tattoos of 7th level or lower»). I Bardi arrivano alla concessione da maestro con formule note diverse. L’indice 1 dopo le esclusioni portava alla stessa quarta formula dell’indice 0. Solo per questa concessione aperta del Bardo, L8 distanzia gli indici di quattro posti. La sessione seleziona ciascuna formula dal libro aggiornato. Il confronto continua a usare gli ID salvati posizione per posizione.

Altri lettori controllati: `copione`, `Sessione` (scelta, formule e vincolo di Assurance), `valoriAperti`, `verificaVarianti`, `aggrega` e la replica delle formule in `proprieta.ts`.

### Risposte e tempi

Confronto delle righe `CERT_L8` sulle cinque parti che contengono tutte le occorrenze delle due chiavi. Per i quattro Ladri la risposta coincide con quella di Assurance. Le due chiavi numerate delle sostituzioni conservano tre valori distinti ciascuna. Per i Bardi ciascuna delle quattro posizioni da maestro ha due ID diversi. Prima del ritocco anche `bard-18` aveva `LDtIZ822rqBD88U2` al quarto posto.

| Parte su 14 | PG | Abilità o quarta formula | Costruzione (s) | Rimozioni e copie (s) |
|---|---|---|---:|---:|
| 0 | rogue-29 | society | 17,28 | 26,61 |
| 1 | bard-09 | Bewitching Bloom (Magnolia) `LDtIZ822rqBD88U2` | 14,11 | 25,39 |
| 7 | rogue-22 | nature | 19,92 | 29,53 |
| 9 | rogue-10 | survival | 24,35 | 32,24 |
| 10 | rogue-11 | medicine | 26,67 | 39,97 |
| 10 | bard-18 | Boozy Bottle `Lj6diNjoD5ilz7jd` | 13,30 | 17,84 |

### Comandi eseguiti

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati/scelte.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con `CERT_PARTI=14`, parti 0, 1, 7, 9 e 10. **25/25 per parte** in 210,24, 249,06, 226,60, 207,30 e 244,76 s. Sui 20 PG la media dei tempi interni è 47,67 s a PG, circa 44 minuti stimati per 55 PG sullo stesso PC escluso l’avvio.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con parte 0 di 14, **344/344** in 74,75 s.

- `npx.cmd tsc -b --noEmit` e `npx.cmd eslint src/certificazione/strati/scelte.ts src/certificazione/strati/scelte.cert.test.ts` superati. Totale **469/469** (125 nelle cinque parti e 344 ordinari), esclusi i lanci diagnostici.

### Checklist del ritocco

1. Rosso iniziale confermato nel log e per il nuovo test in locale.
2–9. Nessuna modifica a interfaccia, traduzioni, identificativi, regole di livello, effetti, inventario o applicazione dei bonus.
10–11. Risposte ricontate dai frammenti, fonti riportate sopra.
12–13. Advisor non disponibile. Nessuna estensione ad altri talenti.
14–16. Verificate tutte le occorrenze delle due chiavi, i lettori e la collisione fra valori identici.

Nessun nuovo difetto dell’app o eccezione. Nessuna decisione richiesta. Il giro intero sui 55 PG e l’aggregazione di tutte le 14 parti restano al coordinatore. Nessuna suite completa, build, CI o prova browser. `test:guardie` non ripetuto per il ritocco mirato su PR già aperta. `check:delegato` non eseguito perché imposta tre fork in `scripts/check-delegato.mjs:202`. Nessun commit o push.

## Secondo correttivo della PR 807

Base `ee3673e57`, branch `claude/cert-l8`. Solo banco L8 e registro. Le sezioni dei due interventi precedenti sono storiche.

### Requisiti del selettore

Il confronto riguarda la voce nel posto aperto, con lo stato al livello del posto. Per ogni requisito mancante secondo l’atteso si verifica la presenza del testo specifico in `warnings` (riga e dettaglio in `FeatBrowser.tsx:711-716,847-850`) oppure il blocco di Seleziona (`featOffers.ts:270-301`). Un avviso estraneo non basta. I casi sconosciuti restano in `mancanti`. La prova diretta ha trovato l’avviso su racket, prerequisiti col nome breve e Dedizioni di classe. Per Colpo Agile manca proprio il requisito nel dato, come documentato nel primo correttivo. L’offerta senza avviso resta un rilievo.

### Dal log alle cause

Il log del coordinatore contiene 110 resoconti per 55 PG. Ho contato 400 messaggi nelle liste `errori`, compresi quelli già dichiarati. Le 209 righe aggregate sui prerequisiti comprendono 31 vecchie voci e 178 scarti. Le 62 sulle copie attive comprendono 14 vecchie voci e 48 scarti. Sono conteggi del log di partenza. I tempi e i test di questo giro sono separati.

- **Copie.** Le copie attive in eccesso di un non ripetibile sono in `copieInEccesso` per fonte e ordine. Nessun raddoppio dei derivati era dimostrato dalle 62 righe. Restano bloccanti l’assenza di copie, il conteggio dei ripetibili, gli effetti diversi dalla sola fonte anche se identici nei due ordini, la perdita anticipata della fonte e il mancato ripristino. Seguito per il coordinatore in `redundantFeatCopies.ts:20-25,54-70` e `featSlotUsage.ts` sulle fonti automatiche non riconosciute. La copia assorbita da una Dedizione di classe è valida solo se resta la concessione originaria (`classArchetypeDedication.ts:145-155`).
- **Caselle.** Il banco completa le risposte accessorie su una copia al 20° e rilegge piano e valori. Le proprietà continuano a partire dal personaggio di L6. Per le Conoscenze aperte si sceglie fra i suggerimenti, per le tattiche fra quelle base. Per Deep Lore si passa da `featurePlanChoices.ts:449-465` per ogni rango. Le risposte delle Dedizioni del racket rimangono sotto controllo separato. Per la Dedizione dell’Evocatore il menu Forza/Destrezza è nella carta (`EidolonOptions.tsx:87`), quello del tipo nel talento (`featChoiceParsing.ts:724-738`).
- **Ripresa.** Il suffisso posizionale del genitore viene risolto nella replica quando il posto è univoco. Questo corregge la permutazione di Muse Multiple. Per la Dedizione dello Psichico si riconferma la scelta anche quando appare già compilata dalla migrazione (`featChoiceMigration.ts:58-65`). Per la Strega il confronto dell’alternativa usa la chiave completa, compreso l’identificativo del genitore. I 2.066 riordini di `feats` nel vecchio log sono misure. Si verificano ancora voci per posto, ordine dei superstiti e ripresa in coda, senza eccezioni sugli indici.
- **Rilievo 24.** Applicati i quattro testi della tabella del primo correttivo. Invariati `id`, `voce` e prova. Le quattro stringhe restano verifiche esatte dei casi originali.

### Cricchetto e tabella delle cause

**Da 64 a 17 voci, delta −47.** Sette voci di scelte, dieci di proprietà. Le cause distinte sono 16. L’unico scarto tra i due conteggi è la coppia di prove storiche su Song of Marching e Symphony of the Unfettered Heart. Il punto 4 richiede di conservare entrambe le stringhe `voce`. Hanno una sola chiave nel confronto. Per le altre cause comuni alle due classi il campo `classe` dello schema indica la classe del caso di riferimento. La verifica riguarda entrambe. Il registro conserva le prove positive dei due test di integrazione.

| Chiave | Voci nel registro | Causa, verifica e riferimento applicativo |
|---|---:|---|
| `nimble-strike` | 1 | Requisito omesso già in `nimble-strike.json`. Colpo Agile al 10° con e senza Rotolata Agile, `prereqValidator.ts:305-329`. Nel log 35 PG con almeno un’offerta. |
| `privilegio-avenger` | 1 | Il filtro di `fighterWarriorOfLegend.ts:47-49` usato in `levelSections.ts:263,790` lascia Attacco a Sorpresa al 1° per Avenger. Verificato l’intero elenco, compresi i doppioni. |
| `necromancer` | 1 | Sette menu del Truffatore Mistico senza la Dedizione del Necromante. Elenco statico in `rogueEldritchTrickster.ts:17-29`. Verificata anche la concessione scelta. |
| `sostituzione-racket` | 1 | Dieci caselle di abilità delle Dedizioni del Truffatore. `featPlanChoices.ts:371-380` ricostruisce la base e `rogueEldritchTrickster.ts:44-53` rigenera la Dedizione. Il banco prova la risposta. Rimane la voce storica del Magus. |
| `armatura` | 1 | Quattro menu riaperti di Armor Proficiency con pesante oltre a media, `featChoiceOptions.ts:105-109` e `featPlanChoices.ts:639-644`. Verificata la scelta salvata. |
| `fourberie` | 1 | Fane’s Fourberie non offre il menu all’ingresso nella posizione. Nessuna opzione nelle caselle del talento né negli effetti suggeriti (`effectSuggestions.ts:153`, `featPlanChoices.ts:354`). |
| `filtro-musa` | 1 | Sei menu di Muse Multiple. Il filtro dei talenti di primo livello del Bardo e i prerequisiti del PG non impongono che il talento richieda la musa selezionata (`featChoiceOptions.ts:451-505`, `featPlanChoices.ts:574-593`). Rilevati Well-Versed e Hymn of Healing. |
| `concessione-futura` | 1 | Sei concessioni di Blocco con lo Scudo e sette di Untrained Improvisation. La copia manuale al 19° impedisce quella precedente e rimuoverla non basta (`grantOwnership.ts:193-196`, `featActions.ts:102-109`). Con Untrained Improvisation cambiano anche le abilità in scheda e stampa. |
| `dedizione-futura` | 1 | Avenger, tre PG. La copia futura impedisce la concessione al 2° in `classArchetypeDedication.ts:156-161`. Dopo la rimozione ritorna. Nell’ordine inverso la voce concessa assorbe la copia. |
| `ripresa-sostituzione` | 1 | Quattro risposte di abilità non più offerte alla ripresa della Dedizione del racket. `featPlanChoices.ts:557-559` esclude le abilità già addestrate. Confronto con la stessa alternativa sull’originale. Rimane il caso del Mago. |
| `base-archetipo` | 1 | Una sequenza di salti e quattro riprese cambiano la fotografia della competenza o della tradizione. `recalcSpells.ts:325-326` memorizza la base dell’incantatore prima dell’archetipo. Restano sotto confronto i valori finali. |
| `ordine-focus` | 2 | 29 riprese. In `recalcSpells.ts:522-523,571-582` prima vengono le fonti di devozione, poi gli archetipi. Verifica delle due sequenze e della concatenazione con gli incantesimi della classe. Le due prove del Bardo restano esatte. |
| `ordine-fonti` | 1 | Tre riprese di Dedizioni cambiano l’ordine di `spellcastingFromFeats`, ricreato da `featProficiencies.ts:104-110`. Controllato l’accodamento. |
| `ordine-innati` | 1 | Minor Magic e Arcane Sense. La tradizione del blocco con soli innati segue il primo (`recalcSpells.ts:417-422`). Verificati anche dati e ordine degli incantesimi. |
| `ordine-bonus` | 1 | General Training. I modificatori vengono ricostruiti nell’ordine dei talenti da `activeRules.ts` e `recalcModifiers.ts`. Un valore diverso o una permutazione estranea fallisce. |
| `ripresa-formule` | 1 | Sei riprese di Alchemical Crafting. Le quattro formule restano nel formulario ma il comando rifiuta quelle già presenti (`CraftingPanel.tsx:49-52`, `alchemicalCraftingFormulas.ts:104-112`). Riprovate le conferme. L’eccezione richiede che tutte e quattro siano ancora note. |

### Fonti e lettori del correttivo

Nessuna regola di gioco modificata. Oltre ai riferimenti del primo correttivo ho confrontato i seguenti testi locali con le descrizioni dei dati di gioco.

- *Player Core*, pp. 101, 107, 175, 252. Muse Multiple limita la concessione a «a 1st-level feat that requires that muse». Deep Lore chiede «Add one spell to your repertoire of each spell rank you can cast». Per Colpo Agile il manuale richiede Rotolata Agile. Alchemical Crafting aggiunge «the formulas for four common 1st-level alchemical items». La regola non prescrive l’ordine dei campi JSON.
- *War of Immortals*, p. 53. Avenger impone la Dedizione al secondo livello e sostituisce Attacco a Sorpresa con Cacciare Prede. Il JSON specifica «You do not gain the … Surprise Attack … class feature».
- *Pathfinder Society Guide*, p. 118. Fane’s Fourberie richiede una decisione entrando nella posizione («as daggers or darts»), valida fino all’uscita.
- *Battlecry!*, p. 52. La Dedizione del Comandante prevede «two common mobility or offensive tactics». *Guns & Gears*, p. 127. Scegliere una via può aprire una sostituzione («if you were already trained in this skill, you become trained in a skill of your choice»).
- *Impossible Magic*, p. 91. La Dedizione dell’Evocatore distingue il tipo dalla caratteristica iniziale («Strength or Dexterity»). La verifica interroga il selettore renderizzato in memoria, non misura gli aumenti successivi.

Altri lettori controllati: `FeatBrowser` (riga, dettaglio e pulsante), `featOffers`, `prereqValidator`, `levelSections`, `getOwnedClassFeatures`, `featChoiceOptions`, `featChoiceMigration`, `featPlanChoices`, `featurePlanChoices`, `commanderTactics`, `summonerDedication`, `EidolonOptions`, `CraftingPanel`, `alchemicalCraftingFormulas`, `getEffectiveFeats`, `classArchetypeDedication`, `recalcSpells`, `featProficiencies`, `readSheet`, `buildPrintPage1` e la raccolta per L11.

### Raccolta delle parti

Il singolo PG fallisce per una causa sconosciuta. Per dichiarare superata una causa serve il giro intero. L11 dovrà conservare sia le righe `CERT_L8` sia le righe `CERT_L8_PROPRIETA` nello stesso file e passarlo in `CERT_L8_RISPOSTE` al test di aggregazione. Il test esige i due frammenti di ogni parte con gli stessi PG. Nel giro senza partizione il controllo delle voci superate avviene direttamente alla fine di ciascuno strato.

### Tempi del secondo correttivo

| PG | Caselle | Tolti | Fonti di copie | Segnalazioni informative | Costruzione e scelte (ms) | Proprietà (ms) | Di cui rimozioni (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| rogue-01 | 137 | 48 | 7 | 3 | 15391 | 28804 | 10425 |
| rogue-15 | 118 | 46 | 5 | 2 | 18217 | 22409 | 7943 |
| rogue-29 | 133 | 46 | 5 | 1 | 15478 | 22738 | 8062 |
| bard-08 | 132 | 35 | 5 | 2 | 10731 | 14275 | 4853 |
| rogue-09 | 131 | 46 | 5 | 2 | 19600 | 32845 | 9694 |
| rogue-23 | 134 | 46 | 5 | 2 | 15392 | 21485 | 7726 |
| bard-02 | 144 | 36 | 6 | 2 | 12099 | 19954 | 7039 |
| bard-16 | 138 | 34 | 4 | 1 | 10639 | 17215 | 5263 |
| rogue-12 | 138 | 45 | 4 | 1 | 17879 | 19444 | 7231 |
| rogue-26 | 116 | 46 | 5 | 1 | 18851 | 24405 | 9414 |
| bard-05 | 134 | 34 | 4 | 1 | 10906 | 17957 | 5177 |
| bard-19 | 129 | 36 | 6 | 1 | 13229 | 15836 | 4763 |
| rogue-13 | 116 | 45 | 4 | 1 | 13992 | 23769 | 10046 |
| rogue-27 | 137 | 46 | 5 | 1 | 16501 | 27624 | 10638 |
| bard-06 | 133 | 34 | 4 | 1 | 11209 | 14155 | 4703 |
| bard-20 | 125 | 34 | 4 | 1 | 9260 | 11973 | 3714 |
| Totale | 2095 | 657 | 78 | 23 | 229374 | 334888 | 116691 |

Parti 0, 8, 11 e 12 su 14. Nove Ladri e sette Bardi. Con le medie per classe su 35 Ladri e 20 Bardi, circa **33,3 minuti** in serie, escluso l’avvio. Con 12 parti, fattore 1,6 e 90 s fissi, stima media di 5,9 minuti a parte. Confermerei 12 parti per L11.

### Test visti rossi prima del fix

- Nel log di partenza erano rossi i due test di integrazione di `scelte.cert.test.ts` per scelte e proprietà. Nei giri diagnostici delle parti 2, 4 e 9 ho riprodotto fra l’altro la Dedizione di classe, le chiavi della mente cosciente, il menu dell’eidolon e la perdita di `choiceMap` delle formule.
- `proprieta.cert.test.ts` prova 09, rossa quando il conteggio in eccesso era ancora bloccante. Il controllo sull’effetto doppio è rimasto. La prova della sequenza di devozione è stata aggiunta dopo la correzione, il caso di Muse Multiple era rosso nel log.
- `scelte.cert.test.ts` prova della caratteristica dell’eidolon, rossa confrontando il menu del tipo. Prova di più livelli e cause superate, rossa con il registro precedente. La nuova prova degli avvisi è partita rossa per funzione mancante. Per i casi di regressione ho provato anche avviso estraneo, avviso assente e blocco aggirato.
- Il test delle caselle sulla parte 11 è stato rosso anche dopo la prima modifica. La via della Dedizione del Pistolero apre una seconda domanda sull’abilità (`featPlanChoices.ts:177,378`, `featSkillGrantWalk.ts:320`). Le caselle nuove entrano una volta in coda e si verificano anche le risposte preesistenti. La parte completa è poi passata.

### Comandi eseguiti

- I comandi della versione verificata sono `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con `CERT_PARTI=14`, parti 0, 8, 11, 12. **38/38** per parte in 177,71 s, 181,10 s, 174,40 s e 161,53 s. La parte 4 era verde con **37/37** in 149,52 s prima dell’ultima prova di ordine e del restringimento dei tipi. Non entra nel totale.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con parte 0, **344/344** in 61,87 s, ripetuti in 65,12 s dopo l’ultima modifica.
- Dopo la modifica alla coda, oltre alla parte 11 completa, ho ripetuto il controllo delle caselle con `-t "controlla righe e offerte"` sulle parti 0, 7 e 12, verde in 88,04 s, 88,83 s e 85,09 s. Il totale **497/497** conta quattro parti da 38, i 344 controlli ordinari e la prova delle caselle della parte 7. Esclude le ripetizioni, i giri diagnostici e le guardie.
- `npx.cmd tsc -b --noEmit` e `npx.cmd eslint` sui cinque file TypeScript modificati verdi. `git diff --check` pulito. I file di codice sono `strati/scelte.ts`, `strati/proprieta.ts`, i rispettivi `.cert.test.ts` e `eccezioni.test.ts`. Completano la consegna `eccezioni.json` e questo report.
- test:guardie: **verde**. `npm.cmd run test:guardie` in 573 s (593 s compresa la rigenerazione). Principale 6.047 superati e 32 saltati in 362 s, audit 195 superati e 3 saltati in 141 s, isolati 14 superati in 69 s. Nessun file generato nel diff. Per verificare che il PC fosse libero ho confrontato due letture di `Get-Process` come da `docs/lezioni/shell-comandi.md:24`, perché `Get-CimInstance` dava accesso negato.

### Checklist

1. **Test rosso prima del fix** — solo in parte. I due test di integrazione erano rossi. Dettagli sopra.
2. **Stringhe bilingui** — n.a., diagnostica del banco.
3. **Nomi inglesi** — n.a., nessun testo utente aggiunto.
4. **Slug e identificativi** — sì per i talenti della prova, risolti con `getFeatById`. Nessun nuovo registro di dati di gioco.
5. **Livello** — sì, offerte per livello, discesa, risalita e concessione anteriore alla copia manuale.
6. **Pannello situazionale** — n.a., invariato.
7. **Inventario** — n.a., nessuna scrittura di derivati.
8. **Desktop e mobile** — n.a., nessun CSS o componente modificato.
9. **Doppia applicazione** — sì, confronto con la sola fonte in entrambi gli ordini.
10. **Report e codice** — sì, ricontati registro, parti e misure dei singoli PG.
11. **Manuali** — sì per i casi di regole, riferimenti sopra. Nessun intervento sulle regole dell’app.
12. **Advisor** — n.a., strumento non disponibile, nessuna consultazione.
13. **Estensioni** — n.a., nessuna correzione di oggetti o talenti.
14. **Test dell’area** — sì per i file L8 e i tre controlli richiesti. Campionamento come da brief.
15. **Lettori** — sì per il banco, elencati sopra.
16. **Collisioni** — sì, cause sconosciute, eccezioni superate, frammenti duplicati e ordine delle copie.

### Non verificato e consegna

- Resta al coordinatore il giro intero sui 55 PG, compreso il controllo globale delle cause superate. Le quattro parti complete coprono 11 cause su 16. Per `privilegio-avenger`, `fourberie`, `filtro-musa`, `dedizione-futura` e `ordine-bonus` il riscontro di partenza è nel log del coordinatore.
- Per atteso-2, in `mancanti` ci sono la tradizione del repertorio delle Dedizioni dello Stregone e della Strega, i trucchetti standard per mente dello Psichico (parte 4) e i prerequisiti di `sawtooth-grapple` (log del coordinatore).
- Nessuna suite completa, build, CI o sessione browser. `check:delegato` non eseguito perché `scripts/check-delegato.mjs:202` imposta tre fork. Le prove del brief usano al massimo due fork. Nessun commit o push.
- **Da ricontrollare nel browser** per L10, su un Ladro con requisiti mancanti, confrontare avviso sulla riga, dettaglio e disponibilità del pulsante. L8 legge lo stato del selettore. Per l’eidolon legge anche le opzioni del componente renderizzato in memoria.
- **Decisioni richieste** — nessuna. Per l’integrazione applicare il delta −47 alle voci di L8 e conservare gli apporti degli altri lotti.

**ESITO: cause 16, eccezioni da 64 a 17, test 497/497 verdi, guardie verdi**

## Primo correttivo della PR 807

Base `ff8abfeb5`, branch `claude/cert-l8`. Modifiche al solo banco. In fondo resta il resoconto della prima consegna come riferimento storico.

Dei 24 rilievi, tutti confermati, ho corretto i 23 di logica. Per il 24 ho preparato le quattro sostituzioni in fondo al correttivo. Il vincolo di sola aggiunta impedisce di applicarle alle voci esistenti. Le due parti e i tre file di controllo totalizzano **412/412** prove superate su 8 personaggi, senza contare due volte le ripetizioni mirate.

### Rilievi della revisione

| N. | Esito | Motivo e prova di regressione |
|---|---|---|
| 1 | Vero | La ripresa ordinaria accoda la voce (`featSelection.ts:196-199`) per qualsiasi PG. Si confrontano i superstiti in ordine e tutti i campi per posto. Gli indici storici restano misure controllate. Prova con tre voci di `rogue-02` e inversione dei superstiti. |
| 2 | Vero | Muse Multiple esclude la principale e le muse delle altre copie. Prova Maestro con una copia Guerriero. |
| 3 | Vero | Ordine e mistero hanno un’abilità fra parentesi nella tabella. La mente può avere l’articolo inglese nel menu. Alias limitati alle tre Dedizioni e controllo negativo. |
| 4 | Vero | Il filtro della seconda scelta richiede la musa scelta. Si cercano i talenti di primo livello della sottoclasse nell’atteso. Enigma esclude Hymn of Healing. |
| 5 | Vero | Si verifica se la scheda consente davvero la presa e si confrontano separatamente i requisiti dell’atteso, dando precedenza a `expectedPrerequisites`. Prova di Colpo Agile con e senza il requisito. |
| 6 | Vero | Le liste chiuse di riempimento sono nell’inventario L5. La terza opzione di Viking Shieldbearer è rilevata. |
| 7 | Vero | Le due caselle innate di Minor Magic esistono anche senza indice. Controllo di numero, rango, rarità e tradizione, compresa l’offerta divina in una lista arcana. |
| 8 | Vero | La ripresa automatica nascondeva perdite estranee. Il banco verifica la parentela delle voci mancanti prima di riprendere il talento. Prova con due voci manuali scomparse. |
| 9 | Vero | Si confrontano anche molteplicità e, per i non ripetibili, derivati con la sola fonte. Prove con due copie attive e con effetto doppio in entrambi gli ordini. |
| 10 | Vero | La cache precede la scrittura (`characterStorage.ts:477-486`). Il test cancella l’archivio a cache calda. L’importazione verifica i due PG dal JSON persistito. |
| 11 | Vero | `pets` conserva i compagni della Dedizione. Si misurano stadio e statistiche risolte, comprese le abilità, oltre alle fonti di classe. Prova con un orso. |
| 12 | Vero | Due varianti pianificate possono coincidere. Ogni parte emette le risposte vere. L’aggregazione verifica anche parti mancanti e ripetute e fallisce su due valori uguali. |
| 13 | Vero | Le righe di Intelligenza e delle concessioni gratuite sono controllate separatamente. La prova le fa sparire entrambe. |
| 14 | Vero | Il nome viene dal posto del copione. Il retaggio non occupa il posto di stirpe anche a parità di livello e tipo. |
| 15 | Vero | A ogni livello si confrontano le figlie del piano fino a quel livello. Prova di assenza al 2° e presenza al 20°. |
| 16 | Vero | Unico alias per la chiave attesa `weakness` di Vicious Debilitations. Una chiave di Heartless Debilitations rimane diversa. |
| 17 | Vero | Ogni nuova firma ha una chiave per rango. Le risposte multiple hanno chiavi distinte, comprese le due capacità di Pet. |
| 18 | Vero | L’identità della concessione include `choiceParentId` e quella della copia `planChoiceId`. La prova distingue due figli omonimi dello stesso livello. |
| 19 | Vero | Una risposta alternativa fa proseguire le altre caselle. Si confronta il risultato con la stessa alternativa sull’originale. Prova con Acrobazia e seconda risposta. |
| 20 | Vero | Gli indici da soli non distinguono due rotazioni. Si controllano anche la sequenza dopo la rimozione e l’accodamento esatto. |
| 21 | Vero | Prima della prova si ripristinano cache e archivio al solo originale, anche per costruzioni già in memoria. |
| 22 | Vero | La parte 55 di 56 è vuota. La selezione la respinge prima dei test. |
| 23 | Vero | La rinumerazione segue `affixedTo` e le risposte di designazione nelle due rappresentazioni. Le copie scambiate e gli orfani restano visibili. Volatili da 10 a 13. |
| 24 | Vero | Glossario IT, righe 63 e 122. Le quattro motivazioni richiedono Arcano, Acrobazia e incantesimi di focalizzazione. |

### Test visti rossi prima del fix

Prove numerate come sopra. Prima esecuzione con filtro numerico, 15 fallimenti per 02–07, 12–17 e 21–23. Seconda esecuzione, 8 fallimenti per 01, 08–11 e 18–20. Nei casi senza un confronto precedente ho isolato il risultato preesistente (nessuna segnalazione) dietro le funzioni poi collegate al banco. La riga 24 è di sola prosa.

### Fonti e lettori

- *Player Core*, pp. 101 e 175. Muse Multiple richiede «a 1st-level feat that requires that muse» e ogni copia una musa diversa. La description di Colpo Agile cita «If you use the … Nimble Roll … feat» e il JSON omette il prerequisito. [Archives of Nethys, Nimble Strike](https://2e.aonprd.com/Feats.aspx?ID=4962) conferma il requisito del manuale.
- *Lost Omens Character Guide*, p. 13. Viking Shieldbearer limita la scelta a «the battle axe or longsword». Minor Magic richiede «two cantrips from the common cantrips that are available in that tradition». Pet (*Player Core*, p. 259) chiede «choose two of the following abilities».
- *Player Core 2*, p. 188. La Dedizione dà un compagno giovane, Mature Beastmaster Companion dice «All of your animal companions grow up». *Howl of the Wild*, p. 65. Chorus Companion dice «trained in Performance (or expert if it was already trained)».
- Altri lettori controllati: `featChoiceParsing`, `featChoiceOptions`, `featPlanChoices`, `featSlotRows`, `featOffers`, `prereqValidator`, `spellOffers`, `companionStats`, `companionStage`, `redundantFeatCopies`, `characterStorage`, `designatedItems` e i copioni di L5 e L6.

### Cricchetto e rilievi applicativi del correttivo

**Da 13 a 64, delta +51**. Si aggiungono 33 voci per `scelte` e 18 per `proprieta`. Le 51 voci sono occorrenze nei due sottoinsiemi, più occorrenze possono dipendere dalla stessa causa. Nessuna modifica applicativa.

| Voci | Riscontro |
|---|---|
| 31 | Un gruppo per PG e identica sequenza di livelli dei posti. Gli identificativi completi e i livelli sono parte della chiave. `FeatBrowser.tsx:936-940` usa il risultato di `featOffers.ts:270-300`. `prereqValidator.ts:269,305-328,1124-1129` tratta alcuni requisiti come avvisi. Sono scelte consentite dalla scheda anche quando il PG non soddisfa il requisito. L’avviso non bloccante è una decisione dell’app. L8 registra la differenza dalle regole. |
| 1 | `rogue-02`, Armor Proficiency. La risposta media è conservata. Il menu aperto dopo la presa permette anche quella pesante perché vede già la media (`featChoiceOptions.ts:105-109`, `featPlanChoices.ts:557-559,638-640`). Il talento dà il grado successivo rispetto alla situazione precedente. *Player Core*, p. 252, «If you were trained in both, you become trained in heavy armor». |
| 1 | `rogue-16`, Dedizione del Necromante assente. Stessa causa dei due Truffatori della parte 0. |
| 14 | `getEffectiveFeats` restituisce due copie di un non ripetibile. `redundantFeatCopies.ts:20-25,54-70` riconosce solo alcune fonti automatiche. Coinvolti Blocco con lo Scudo, Untrained Improvisation, le due concessioni di Predictive Purchase, le Dedizioni del Magus e del Mago e Bardic Lore. È una misura delle voci efficaci, non una dimostrazione di raddoppio numerico. I derivati con la copia manuale vengono confrontati anche con la sola fonte. |
| 2 | `rogue-02` al 9° e `rogue-30` al 13°, Blocco con lo Scudo perso con la copia manuale futura. Stessa causa di `rogue-01`. |
| 1 | `rogue-16`, sostituzione di Arcano con Acrobazia alla ripresa della Dedizione del Magus. Stessa causa di `rogue-29`. |
| 1 | `bard-09`, Dirge of Doom all’8°, «You learn the … Dirge of Doom … composition cantrip». Accodamento nei due elenchi di incantesimi di focalizzazione come per `bard-08`. |

Per le 31 voci, il campo controllato è `system.prerequisites.value` dei JSON dei talenti, con la correzione indipendente per Colpo Agile. Le Dedizioni Avenger e Wellspring Mage richiedono l’opzione di classe corrispondente. Clever Gambit e Methodical Debilitations richiedono Mastermind, Distracting Feint e Tactical Debilitations Scoundrel, Unbalancing Blow e Precise Debilitations Thief, Brutal Beating, Vicious Debilitations e Ambushing Knockdown Ruffian, Eldritch Debilitations Eldritch Trickster. Ricochet Feint richiede Ricochet Stance, Implausible Purchase richiede Predictive Purchase, Shared Sight richiede Soulsight. I nomi con suffisso della classe sono risolti nella tabella. *Player Core*, pp. 171, 175–177, per i casi del Ladro. Il nome della sottoclasse viene dal copione.

### Aggregazione per L11

Ogni parte scrive una riga `CERT_L8` con numero, totale, PG e risposte per chiave. A fine matrice L11 dovrà raccogliere le righe dello stesso giro in un unico log, impostare `CERT_L8_RISPOSTE` al percorso del log e lanciare il solo test `aggrega i valori effettivi di tutte le parti del piano`. Il controllo rifiuta una parte assente, doppia, con PG errati o senza risposte. La prova locale usa due frammenti sintetici, compreso il caso di varianti con risposta identica. La matrice reale non è stata eseguita.

### Tempi del correttivo

| PG | Caselle | Tolti | Concessioni | Costruzione e scelte (ms) | Proprietà (ms) | Di cui rimozioni (ms) |
|---|---:|---:|---:|---:|---:|---:|
| rogue-01 | 137 | 48 | 7 | 16747 | 31213 | 11718 |
| rogue-15 | 118 | 46 | 5 | 13300 | 23600 | 8684 |
| rogue-29 | 133 | 46 | 5 | 13877 | 22509 | 8308 |
| bard-08 | 132 | 35 | 5 | 10412 | 14413 | 4832 |
| rogue-02 | 120 | 49 | 8 | 16594 | 29790 | 10016 |
| rogue-16 | 127 | 45 | 4 | 16422 | 23532 | 8752 |
| rogue-30 | 123 | 45 | 4 | 12630 | 18854 | 6731 |
| bard-09 | 141 | 35 | 5 | 11060 | 14943 | 4794 |
| Totale | 1031 | 349 | 43 | 111042 | 178854 | 63835 |

Sei Ladri e due Bardi, 160 livelli costruiti. Con le medie per classe applicate a 35 Ladri e 20 Bardi si stimano 31,7 minuti in serie prima dell’avvio. Con 12 parti, fattore 1,6 e 90 secondi fissi come nel §2.8, circa 5,7 minuti medi per parte. Confermerei 12 parti per L11. Stima indicativa su PC condiviso. Le misure si riferiscono ai due giri con le proprietà.

### Controlli del correttivo

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, con `CERT_PARTI=14`, prima parte 1 e poi parte 0. **34/34** su ciascuna, rispettivamente in 175,52 e 177,96 secondi. Emesse 44 e 32 risposte aperte. La prova in più sulla voce 3 ha evidenziato anche la caratteristica dello Psichico. Il menu corrispondente è quello degli aumenti del Truffatore Mistico (`classKeyAbility.ts:12-23`). Il test dei tre menu reali è verde dopo aver distinto la caratteristica dalla mente.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con parte 0 di 14. **344/344** in 66,66 secondi.
- `npx.cmd tsc -b --noEmit`, `npx.cmd eslint src/certificazione/strati src/certificazione/eccezioni.test.ts` e `git diff --check` verdi.
- test:guardie e check:delegato non eseguiti. Il brief limita le prove locali ai file mirati, senza suite completa, build, audit, CI o browser. Nessun commit, push o cambio di branch. Nessun CSS o testo dell’interfaccia modificato. Advisor non disponibile.

Ho poi ripetuto `scelte.cert.test.ts` col filtro `-t "^(?!verifica la rimozione)"` per coprire i ranghi previsti anche in assenza di aggiunte al repertorio, l’offerta dello Psichico e il numero di firme. Parte 0, **20/20** in 81,60 secondi. Parte 1, **20/20** in 88,89 secondi. La prova delle proprietà, già verde in entrambe, è esclusa dal filtro.

### Limiti e consegna ad atteso-2

- **Atteso mancante, una voce**. Per la Dedizione dello Psichico manca una corrispondenza strutturata fra ogni mente cosciente e i suoi trucchetti standard. La description chiede «one standard psi cantrip of your choice from your conscious mind». Il banco confronta l’elenco delle menti e distingue la caratteristica, verifica il rango delle offerte e segnala la lacuna in `mancanti` quando incontra la fonte. La lista dell’app non è usata come atteso. Nei due sottoinsiemi costruiti non ci sono lacune segnalate a runtime. Il menu dello Psichico è stato provato a parte.
- Restano 47 PG da eseguire dal coordinatore. Nessuna previsione di verde sugli altri PG. Il controllo dei requisiti usa le voci dell’atteso, per i talenti fuori tabella restano livello, doppioni e le liste chiuse dell’inventario. I casi non interpretati sono indicati in `mancanti`. Per i compagni si confrontano le abilità risolte, incluso il grado di Esibizione, e l’attività di Chorus Companion. L’eventuale mancanza dello stesso bonus in entrambe le costruzioni è materia dello strato numerico.
- **Rilievo 24**. Il vincolo del brief consente solo aggiunte in coda a `eccezioni.json`. Le quattro motivazioni già presenti restano da sostituire senza cambiare `voce`. Testi pronti per il coordinatore nella tabella seguente.

| ID | Motivazione corretta |
|---|---|
| `l8-rogue-29-wizard-dedication` | La sostituzione di Arcano ha assegnato Acrobazia, selezionata poi anche nell’addestramento iniziale. Riprendendo la Dedizione la casella non offre più Acrobazia. |
| `l8-bard-08-song-of-marching` e `l8-bard-08-symphony-of-the-unfettered-heart` | La ripresa accoda il talento e cambia l’ordine dei due elenchi di incantesimi di focalizzazione. Si controllano anche molteplicità, identità degli incantesimi e derivati. |
| `l8-rogue-15-magus` | La ricostruzione senza Dedizione del Magus rigenera la Dedizione del racket e fa risultare già addestrato Arcano. La prova verifica che la casella aggiuntiva sia compilabile. |

<details>
<summary>Prima consegna (storico, precedente al correttivo)</summary>

### Esito

Implementato su `claude/cert-l8`, senza commit né modifiche all’app. Prova locale sulla parte 0 di 14. Dei 55 personaggi pianificati, costruiti i quattro agli indici globali 0, 14, 28 e 42, prima i Ladri poi i Bardi. Seme 1.

**Cricchetto aggiornato**. In `src/certificazione/eccezioni.test.ts`, `NUMERO_VOCI` passa da 0 a **13** per le 3 voci di `scelte` e le 10 di `proprieta` in `src/certificazione/eccezioni.json`. Le tredici voci corrispondono a sette rilievi applicativi e sei dipendenze dall’ordine. Il conteggio delle sole proprietà §2.5 esclude i tre rilievi dello strato 2.

## File e comportamento

- `src/certificazione/strati/scelte.ts` usa il copione di L6 con `Sessione`. Conserva gli stati delle azioni e i venti livelli costruiti. Per ogni livello legge le righe di `buildLevelSections`, confronta posti, occupanti e privilegi con l’atteso, verifica aumenti, addestramento e scelte di classe. Al 20° controlla tutte le righe pendenti con `isChoicePending` e confronta le figlie con i menu della scheda.
- Per gli elenchi chiusi confronta anche le opzioni mai selezionate e le molteplicità. Per le Dedizioni del Truffatore Mistico filtra l’atteso per i prerequisiti di caratteristica. Per le debilitazioni identifica le debolezze tramite il talento concedente quando il nome della chiave cambia tra danno e fonte. Per le opzioni in gioco, come Masquerade of Seasons Stance, legge anche il menu dell’effetto.
- Per gli elenchi aperti controlla livello, ripetibilità e risposta offerta. Distingue i talenti visibili ma disabilitati da quelli selezionabili. Per isolare livello e doppioni considera soddisfatti gli altri prerequisiti nel controllo dell’intero elenco, lasciando a L6 la verifica della presa effettiva. Verifica gradi, ranghi, lingue, formule e firme nei rispettivi percorsi. Le caselle contate includono i posti di talento, le singole scelte di aumenti, abilità, lingue, formule e incantesimi, le scelte di classe e talento e quelle in gioco. Il numero misura controlli di casella, non opzioni né identificativi distinti.
- `proprieta.ts` confronta a ogni passo di 20 → 1 → 20 e dei salti 20 → 7 → 14 → 20 i valori di `readSheet`, `buildPrintPage1` e `resolveCompanion` per le fonti di compagno, rispetto alla costruzione terminata a quel livello. Al ritorno confronta anche tutto il salvataggio. Prova il JSON con due riaperture, la doppia migrazione e l’esportazione con `withUsedCustomDefinitions` in un `File`, importato come nuovo con `importCharacterFileAsNew`. Controlla il nuovo ID e rilegge l’archivio con `getCharacter`.
- Rigioca le risposte sia in ordine permutato con `mulberry32(1)`, sia partendo dal 20° e scegliendo ai posti originari. Per superare il vincolo di livello corrente di Sessione riusa le trasformazioni della scheda e `prepareCharacterUpdate`. Confronta i derivati finali. Per togliere e riprendere i talenti parte ogni volta dal PG completo, rimuove i concessi tramite il genitore e riapplica le risposte perse tramite le nuove caselle. Verifica la scomparsa effettiva di ogni voce e cerca concessioni perse da un altro genitore.
- Per ogni concessione prova la copia manuale prima e dopo la fonte. Dove la scelta volontaria di un non ripetibile viene bloccata, verifica il blocco e la disponibilità dopo la rimozione. Per le concessioni automatiche simula anche la compresenza in archivio tramite `applyFeatSelection`, compreso l’ordine che l’interfaccia blocca. Controlla attività al livello della fonte, copie al 20° e derivati con e senza copia manuale.
- `volatili.ts` esporta `VOLATILI` (dieci percorsi motivati) e `senzaVolatili(pg)` per L10. Chiamare su ciascun lato dopo la prima apertura con `prepareStoredCharacter`. Omette ID del PG e date, rinumera gli ID delle istanze e i riferimenti associati. Conserva orfani, ID di catalogo, campi nuovi e ordine delle liste.
- `scelte.cert.test.ts` condivide la costruzione fra i due controlli, verifica l’appartenenza delle eccezioni al piano e segnala anche quelle superate. `proprieta.cert.test.ts` copre le differenze di chiavi e liste, `volatili.cert.test.ts` copre immutabilità, collegamenti, identificativi duplicati e campi da conservare.

Altri lettori controllati: `getFeaturePlanChoices`, `getFeatPlanChoices`, `getSlotFeats`, `getBoostSources`, `getEldritchArchetypeOptions`, `getOfferedSpells`, `getEffectiveFeats`.

## Regole di ordine e casi di L0

Si permutano le tre selezioni anagrafiche e i gruppi di talenti del medesimo livello. Il retaggio segue la stirpe, la specializzazione segue la classe, gli aumenti precedono i posti che possono richiederli. Il talento precede le sue risposte e concessioni, l’acquisizione dell’incantesimo precede la firma. L’addestramento che fa scattare una sostituzione deve già esistere al momento della Dedizione.

| Differenza di L0 | Trattamento in L8 |
|---|---|
| Conversione da `_id` a slug, ID delle resistenze, liste vuote | Normalizzazione della prima apertura. Una seconda variazione resta visibile. |
| Suffisso posizionale di `planChoiceId` | Identificativo d’istanza, con controllo del riferimento al genitore. |
| Posizione in `feats` dopo la ripresa | Il confronto completo rileva il riordino. Una seconda verifica per talento, livello, posto, fonte e concedente distingue una permutazione dalla perdita di dati. Si conservano risposte e copie e si misurano i derivati sulla scheda originale. |
| Ordine dell’addestramento, casella che si sposta | Una permutazione può cambiare l’ordine di inserimento. La compattazione dei vuoti era un difetto distinto. Ora `skillTrainingSlots.ts:157-178` conserva i vuoti interni. L6 conferma il gruppo insieme. |
| PF del compagno e competenza dell’archetipo | Fotografie storiche. Per i diversi ordini contano i valori risolti. |
| Aldori, Rampollo Chelaxiano, Addestramento Generale Avanzato | Perdere concessioni di altre copie o gradi di Conoscenza è un difetto. |
| Discepolo del Drago | Perdere tipo di drago e abilità dopo aver reinserito la risposta è una violazione del ripristino. |
| Arcidemonio, Arcane Tattoos, Competenza nelle Armature, incantesimi delle Dedizioni | Fonte a parità di resistenza o liste con le stesse voci in altro ordine sono sensibili all’ordine. Restano sotto confronto. |

Questa classificazione non certifica la risoluzione dei singoli casi storici fuori campione.

## Tredici voci dichiarate

I riferimenti al codice dell’app sono sotto `src/utils/`. Le brevi citazioni vengono dalle description JSON. I test positivi sono in `scelte.cert.test.ts`, con il titolo esatto registrato in ogni eccezione.

### Strato 2 — tre rilievi applicativi

1. **Dedizione del Necromante assente**, `rogue-15` e `rogue-29` al 1°. Con Intelligenza 14 (+2) il menu propone Magus, Psychic, Witch e Wizard. Manca Necromancer, che richiede Int +2 e ha i tre talenti di incantatore. `rogueEldritchTrickster.ts:17-29` contiene l’elenco statico filtrato da `rogueChoices.ts:25-35`. In `eldritch-trickster.json` ([Advanced Player’s Guide, p. 134](https://2e.aonprd.com/Rackets.aspx?ID=4)) si legge “Choose a multiclass archetype that has a basic, expert, and master spellcasting feat.” e “though you must meet its other prerequisites.” In `necromancer-dedication.json` ([Impossible Magic, p. 89](https://2e.aonprd.com/Archetypes.aspx?ID=387)) si legge “Your key spellcasting attribute for necromancer archetype spells is Intelligence, and they are occult necromancer spells.” Il tag Foundry `spellcasting-multiclass-archetype` manca sulla Dedizione. Questo interessa anche `src/certificazione/banco/inventario.ts:288-289,323` se si vuole pianificarne l’acquisto. L8 ne verifica l’offerta tramite l’atteso. In entrambi i PG il test verifica che la Dedizione effettivamente scelta sia concessa.
2. **Sostituzione ancora in sospeso**, `rogue-15` al 20°. Compare `feat-0-conditionalSkill_0` di Magus Dedication senza addestramento manuale in Arcana. La base senza la voce in `featPlanChoices.ts:371-380` passa dal ricalcolo che rigenera la Dedizione (`characterRecalculator.ts:126`, `rogueEldritchTrickster.ts:44-53`). La condizione di `dedicationAnalyzer.ts:411-422` vede così Arcana già addestrata. Il test seleziona un’opzione e controlla che la casella registri il valore. `magus-dedication.json` (Secrets of Magic, p. 75) e `wizard-dedication.json` (Player Core, p. 223) specificano “You become trained in Arcana; if you were already trained in Arcana, you instead become trained in a skill of your choice.”

### Proprietà — quattro rilievi applicativi

1. **Sostituzione non ripristinabile**, `rogue-29`. Al 20° togliere e riprendere la Dedizione del Mago ottenuta al 1°. Acrobatics, risposta originale per Arcana, figura anche tra gli addestramenti manuali insieme ad Arcana. Il menu ora offre Lore, Occultism, Performance, Religion, Society e Thievery. Il test verifica che un’alternativa venga salvata. `featPlanChoices.ts:557-559` esclude le abilità addestrate. Possibile origine della doppia scelta in `skillActions.ts:65,73-79`, dove ricostruire l’offerta senza gli addestramenti manuali toglie anche la sovrapposizione di Arcana. Il copione riempie i posti liberi in `src/certificazione/banco/sessione.ts:251-274`. Regola di Wizard Dedication riportata sopra.
2. **Concessione persa con la copia manuale futura**, tre occorrenze. Inserire la copia manuale al 19° prima della fonte di livello inferiore. La concessione manca al livello della fonte e togliere la copia manuale al 20° non la fa tornare. Nell’ordine inverso il test verifica presenza anticipata e permanenza dopo la rimozione. Il controllo di possesso in `grantOwnership.ts:193-196` non distingue il livello della copia. Rimozione in `featActions.ts:102-109`.
   - `rogue-01`, Viking Shieldbearer al 9° e Shield Block. `viking-shieldbearer.json` (Lost Omens Character Guide, p. 13) dice “You gain the @UUID[Compendium.pf2e.feats-srd.Item.Shield Block] reaction”.
   - `rogue-15` al 9° e `bard-08` al 17°, Clever Improviser e Untrained Improvisation. `clever-improviser.json` (Player Core, p. 64) dice “You gain the @UUID[Compendium.pf2e.feats-srd.Item.Untrained Improvisation] general feat.” Dopo la rimozione cambiano sia scheda sia stampa, per quattro abilità del Ladro (Athletics, Nature, Religion, Survival) e nove del Bardo.
   - Controprova senza eccezione per Predictive Purchase. `rogueGrantedFeats.ts:26-30` rigenera le concessioni. `predictive-purchase-rogue.json` (Player Core, p. 174) dice “You gain the @UUID[Compendium.pf2e.feats-srd.Item.Prescient Planner] and @UUID[Compendium.pf2e.feats-srd.Item.Prescient Consumable] feats.”

### Proprietà — sei dipendenze dall’ordine

**Quattro voci per l’ordine dei talenti**. Il test confronta `feats` nell’ordine salvato. In `featSelection.ts:197-199` la nuova presa in un posto vuoto accoda il talento. Si contano 155 operazioni che riordinano `feats` (41, 42, 41 e 31 nell’ordine della tabella sotto). Per ogni PG una voce registra l’insieme esatto degli indici originari (da zero) delle rimozioni che producono una permutazione. Lo spostamento entra nel gruppo solo se tutte le voci coincidono anche in ogni campo dopo l’abbinamento per posto. Perdite, risposte modificate o cambiamenti dei derivati producono altri rilievi. La causa è comune a talenti con regole diverse. La stessa ripresa può incidere anche su un altro elenco, come nei due casi seguenti.

**Due voci per l’ordine degli incantesimi**. In `bard-08` riprendere al 20° ciascuno dei due talenti seguenti cambia le posizioni in `spellcasting.focusSpells` e `spellcasting.archetypeFocusSpells`. `featSelection.ts:197-199` accoda la voce, `archetypeSpellFeats.ts:516,715-720` raccoglie in ordine e `recalcSpells.ts:477,523,571` salva gli elenchi. Si tratta dell’ordine di acquisizione nell’app. Non emerge una precedenza imposta dal manuale. Restano sotto test identità, molteplicità e derivati.

- Song of Marching al 6°, `song-of-marching.json` (Player Core, p. 103), “You learn the @UUID[Compendium.pf2e.spells-srd.Item.Song of Marching] composition cantrip”.
- Symphony of the Unfettered Heart al 10°, `symphony-of-the-unfettered-heart.json` (Player Core, p. 105), “You learn the @UUID[Compendium.pf2e.spells-srd.Item.Symphony of the Unfettered Heart] composition spell”.

## Tempi della parte 0 di 14

Secondi per personaggio nell’ultima esecuzione. Le rimozioni sono già incluse nelle proprietà.

| PG | Caselle | Voci tolte | Concessioni | Costruzione e scelte | Proprietà | Di cui rimozioni |
|---|---:|---:|---:|---:|---:|---:|
| rogue-01 | 134 | 48 | 7 | 22,315 | 43,776 | 16,199
| rogue-15 | 115 | 46 | 5 | 17,098 | 31,231 | 11,710
| rogue-29 | 131 | 46 | 5 | 18,381 | 28,696 | 9,553
| bard-08 | 129 | 35 | 5 | 13,132 | 18,081 | 6,100
| Totale | 509 | 175 | 22 | 70,926 | 121,784 | 43,562

Ottanta livelli costruiti. Con 53,832 s medi per Ladro e 31,213 s per l’unico Bardo, la proiezione su 35 Ladri e 20 Bardi è di circa **41,8 minuti** per L8 in serie, di cui 9,3 minuti per togliere e rimettere, escluso l’avvio. Con le ipotesi del §2.8 (fattore 1,6 e 90 s fissi) circa 7,1 minuti medi per parte con 12 parti. Terrei le 12 parti per L11, misurando la più lenta in CI. Il campione piccolo e il PC condiviso rendono la stima indicativa.

## Comandi eseguiti

Per Vitest in PowerShell, `$env:CERT_PARTI="14"; $env:CERT_PARTE="0"`. Un comando alla volta.

- `npx.cmd vitest run --config vitest.cert.config.ts src/certificazione/strati --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 9/9 verdi in 229,45 s inclusi avvio e raccolta.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` — 344/344 prima delle aggiunte. Con le prime nove voci, 343/344 in 91,04 s. Dopo le quattro voci sull’ordine di `feats`, ripetuto `src/certificazione/eccezioni.test.ts` con gli stessi parametri, 164/165 in 16,98 s. Falliva solo `ha esattamente il numero di voci scritto nel test`, che attendeva 0 e trovava 13.
- `npx.cmd vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.maxForks=2` — **165/165 verdi in 18,76 s** dopo l’aggiornamento del cricchetto. Riferimenti alle prove positive validi. Anche `npx.cmd eslint src/certificazione/eccezioni.test.ts` è verde.
- `npx.cmd tsc -b --noEmit` e `npx.cmd eslint src/certificazione/strati` — entrambi verdi.
- test:guardie: non eseguito. Nessuna PR prevista dal brief. Saltato anche `check:delegato` perché `scripts/check-delegato.mjs:202` imposta tre fork.

## Test visti rossi prima del fix

Prima di registrare le eccezioni, `scelte.cert.test.ts › controlla righe e offerte, verifica ogni concessione e la risposta delle caselle pendenti` e `scelte.cert.test.ts › verifica la rimozione di ogni voce, le copie e il ripristino dei derivati` segnalavano i casi descritti sopra. Nessun fix applicativo in questo lotto. I test unitari del nuovo banco sono nati insieme alle funzioni.

## Checklist

1. **Test rosso prima del fix** — sì per i rilievi dei due controlli, n.a. per i nuovi helper.
2. **Stringhe in entrambe le lingue** — n.a., diagnostica interna.
3. **Nomi inglesi nell’interfaccia italiana** — n.a., nessun testo a schermo.
4. **Slug e identificativi Foundry** — sì per i percorsi attraversati prima e dopo la migrazione tramite `getFeatById`, nessun registro di gioco aggiunto. Nessuna prova mirata sugli apostrofi.
5. **Livello** — sì, venti livelli, discese, risalite e salti.
6. **Righe inerti nel pannello situazionale** — n.a., nessun intervento sul pannello.
7. **Dati calcolati nell’inventario** — n.a., nessuna scrittura di regole.
8. **Desktop e mobile** — n.a., nessuna modifica alle schede.
9. **Doppia applicazione** — sì per le copie del campione, compreso il percorso dedicato di `rogueGrantedFeats`.
10. **Report e codice** — sì, conteggi dai test e limiti dichiarati.
11. **Regola dal manuale** — sì, riferimenti e frasi JSON sopra. Per il Truffatore Mistico e la Dedizione del Necromante verificati anche i riferimenti su Archives of Nethys.
12. **Advisor** — n.a., strumento assente.
13. **Estensione ad altri oggetti** — n.a., nessuna correzione di contenuti.
14. **Test di tutta l’area** — parziale, eseguiti i test indicati nel brief sulla parte assegnata.
15. **Tutte le strade dello stesso dato** — n.a. per modifiche all’app. Lettori attraversati elencati sopra.
16. **Collisioni e doppioni** — sì, collegamenti tra copie, identità di istanza, righe e valori duplicati, azzeramento dell’archivio di prova.

## Advisor

Non disponibile. Nessun CSS toccato.

## Da ricontrollare nel browser

Nessuna modifica visiva. Per L10 sono utili i menu delle Dedizioni al 1° e la ripresa della Dedizione del Mago al 20°. L8 prova il contenuto del file esportato e la successiva importazione in ambiente di test, senza scaricamento dal browser.

## Non verificato

- Nessuna costruzione degli altri 51 PG, suite completa, build, CI o QA browser. I risultati e le eccezioni valgono per la parte osservata.
- Ogni parte verifica il piano intero, comprese le varianti degli elenchi aperti. Il controllo dei due valori effettivamente ottenuti verifica gli insiemi completi disponibili nella stessa parte. Per le caselle distribuite tra più parti serve il giro senza suddivisione o l’aggregazione dei valori per chiave in L11.
- Un solo seme e i gruppi permutabili del copione. Nessuna enumerazione di tutti gli ordini possibili.

## Decisioni richieste

Nessuna decisione di prodotto. È probabile che anche altri PG presentino il riordino di `feats`. Non sono state inserite eccezioni preventive per casi non eseguiti. Restano da verificare gli altri personaggi. Se L7 o L9 aggiungono eccezioni, il coordinatore riallineerà il cricchetto all’unione.

Esito storico della prima consegna su 4 personaggi e 509 caselle controllate, con 10 proprietà violate (4 difetti app e 6 regole d'ordine), 10 campi volatili e 353/353 test verdi nelle rispettive ultime esecuzioni.

</details>

Esito storico del primo correttivo, 23 corretti, 0 falsi, 0 fuori ambito, atteso mancante 1, eccezioni +51, test 412/412 verdi.
