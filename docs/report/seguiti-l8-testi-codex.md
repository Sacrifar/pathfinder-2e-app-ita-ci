# Seguiti L8 — testi, filtri e ricerca

## Esito
Ramo `claude/codex-seguiti-l8`, base `2ae986270`. Corrette D14, L8.1 e L8.3–L8.10. L8.2 già risolta sulla base. Nessun commit, push o PR. Nessun campo nuovo di Character. In BUG-REGISTRO B1520, B1521 e B1523–B1530. Le voci di seguiti-in-attesa restano al coordinatore.

## File e comportamento

| Voce | Causa, correzione e lettori controllati |
|---|---|
| D14 | Talon coincideva con Claw in pets.ts e nei testi di evocazioni e bestiario. Ora Sperone e Speroni, inclusi i composti di fuoco, le capacità, i prerequisiti e grantedUnarmedStrikes. Claw resta Artiglio. Aggiornato GLOSSARIO-IT. Restano i titoli di talenti e posizioni e i nomi propri di ordini e fazioni. I Colpi non hanno un indice di nomi precedenti. |
| L8.1 | In translations.ts 18 descrizioni usavano psico come aggettivo. Ora psichico con accordi, incluso il plurale. Nessun titolo di talento cambiato. Psico trova la classe Psichico. |
| L8.2 | Non riprodotta. rituals.ts consulta già RITUAL_COST_IT di ritualTextsIt.ts. La sonda costi.mjs ha confrontato uno per uno 174 rituali con il JSON. 137 costi, 135 stringhe distinte, 37 senza costo. Nessuna discrepanza nei numeri, nelle monete, nei riferimenti a grado o livello. Dettaglio in costi.json nello scratchpad. Nessuna modifica. |
| L8.3 | Etichette locali Olfatto nel modulo dell'oggetto personale e negli effetti situazionali, testo separato nel modale del licantropo. Fiuto nelle tre viste. Feral Senses vale in forma animale o ibrida, impreciso entro 9 m. Restano il senso generico in prosa e l'alias di importazione. |
| L8.4 | I filtri propri saltavano la ricerca dei nomi precedenti. formerItalianNames e formerCatalogNames ora servono anche azioni della scheda, condizioni, tattiche, stirpi, lignaggi, background, classi e creature. Per le lingue si riusa LANGUAGE_ALIASES. Per le divinità si cercano anche aree e domini, senza inventare nomi precedenti. |
| L8.5 | Il confronto letterale perdeva accenti e apostrofi. searchText.ts normalizza maiuscole, segni combinanti e apostrofi. Sfoglia e ricerca GM indicizzano i nomi una volta. Negli altri cataloghi si riusano i nomi in cache per oggetto. Restano ricerca per tratti, prerequisiti, descrizione dove già prevista, alias Remaster e filtri negativi dell'archivio. Artigianato continua a cercare nel solo nome mostrato con i suoi alias. |
| L8.6 | In traitLabel mancava force fra i suffissi di versatile. Aggiunto accanto a fire, spirit, vitality e alle lettere dei danni fisici. |
| L8.7 | browseData capitalizzava solo la prima lettera del tratto. Ora usa localizeTrait e quindi formatTraitLabel come i dettagli. Anche i due elenchi del cineta mostravano tratti grezzi. |
| L8.8 | characterActions riconosceva come Classe solo la categoria class. Ora anche archetype sia alla costruzione della carta sia al controllo della presa attiva. Invariati i posti di scelta e le varianti. |
| L8.9 | Il costo di ripiego del loader era 1 anche per attività passive. skillActivity.ts dà il tempo a Sfoglia, ActionsPanel e SkillActionsModal, incluse le righe aggiunte a mano. Il filtro numerico le esclude. Il dettaglio non riceve l'icona da un'azione. printActions esclude già tutte le azioni di abilità. |
| L8.10 | customBuff, BuffBrowser e DefensePanel mostravano un'eccezione inesistente. Player Core p. 408, Resistenza, righe 31413–31418 del txt. La resistenza a tutto copre ciascun tipo, incluso il mentale. recalcDefenses e customEffects derivano all-damage dal vecchio all anche dopo la ricarica della libreria. Le scelte salvate restano intatte. La scheda del PG espone la resistenza, chi inserisce i PF immette l'importo già risolto. |

### Altri testi dei Colpi controllati

La prova nomiColpiSensi confronta le descrizioni delle seguenti voci con il nome del Colpo. I nomi inglesi identificano i JSON.

| Voce | Significato verificato |
|---|---|
| Taloned Tengu | Attacco con gli speroni, 1d4 taglienti |
| Predator Strix | Attacco in mischia con lo sperone, 1d4 taglienti |
| Flying Animal | L'elenco delle scelte comprende sia artiglio sia sperone |
| Running Kick | Durante il movimento si usa zoccolo, piede o sperone |
| Vicious Rend | La coppia di Colpi ammette artiglio, pugno, chela o sperone |
| Talon Stance | Nella Posizione del Rapace il Colpo consentito è Sperone Rotante |
| Springboard | Sperone Rotante sia come requisito sia dopo il salto |
| Hunting Snag | Artiglio o sperone sulla creatura che ha provocato la reazione |
| Precise Hooks | Specializzazione critica per artiglio o sperone in base alla posizione |
| Blazing Talon Surge | Colpo di sperone di fuoco, come in Rain of Embers Stance |
| Feline Dance | Passaggio fra Posizione dell'Artiglio e Posizione del Rapace |

### Tempi delle 24 attività

Lettura delle description in `actions/skill`, con controllo delle 24 righe e delle chiavi IT e EN in skillActivity.test.ts. Fortify Camp non fissa una durata né un tratto di modalità. Scelto Riposo per il contesto dell'accampamento. Lie non indica esplorazione. Track e Cover Tracks passano a un'azione solo in incontro.

| Azione del JSON | Tempo indicato |
|---|---|
| Borrow an Arcane Spell | Esplorazione · preparativi giornalieri |
| Coerce | Esplorazione · almeno 1 min |
| Cover Tracks | Esplorazione · 1 azione in incontro |
| Craft | Pausa · preparazione di 2 giorni, 1 con formula |
| Create Forgery | Pausa · di solito 1 giorno o 1 settimana |
| Decipher Writing | Esplorazione · di solito 1 min per pagina |
| Deconstruct | Pausa · 1 giorno |
| Earn Income | Pausa · prova dopo il primo giorno |
| Fortify Camp | Riposo · durata variabile |
| Gather Information | Esplorazione · di solito 2 ore |
| Identify Alchemy | Esplorazione · 10 min |
| Identify Magic | Esplorazione · 10 min |
| Impersonate | Esplorazione · 10 min |
| Learn a Spell | Esplorazione · 1 ora per grado |
| Lie | Almeno 1 round |
| Make an Impression | Esplorazione · almeno 1 min |
| Psychometric Assessment | Esplorazione · 1 min |
| Repair | Esplorazione · 10 min |
| Sense Direction | Esplorazione · circa 1 min |
| Squeeze | Esplorazione · 1 min per 1,5 m, 3 m con successo critico |
| Subsist | Pausa · anche dopo un massimo di 8 ore di esplorazione (−5) |
| Track | Esplorazione · 1 azione in incontro |
| Treat Disease | Pausa · almeno 8 ore |
| Treat Wounds | Esplorazione · 10 min, fino a 1 ora |

## Comandi eseguiti
- Vitest con `--run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. Primo gruppo, 74 prove su 7 file. Nel secondo gruppo 193 su 194 al primo controllo, poi corretta la preparazione del PG di prova e ripassati i file pertinenti. Terzo gruppo con ricerca, attività, libreria e bugRegistryAreas, 127 su 127 in 11 file.
- `src/i18n/` e `src/data/i18n/`, incluse formeTestiIt, parità dizionari, importCycles e scansioni spellDamageLocalizeScan, localizedEntityTextScan, descriptionSaveTextScan, monsterTextItScan e descriptionRawFormulaScan. 696 prove verdi in 57 file, 386,53 s.
- Browser locale su localhost porta 5196, kit QA con pluginSessioneFinta e richieste esterne bloccate. Sonde, esito.json e shots in `qa-codex/seguiti-l8`.
- `src/data/i18n/index.test.ts` con configurazione isolata, 2 prove verdi. TypeScript mirato tramite types.mjs, 69 file e 0 diagnostici. Adeguati due usi preesistenti di Array.at e Object.hasOwn alla libreria ES2020 nei file già interessati. `git diff --check` pulito.
- `npm.cmd run check:delegato -- --base 2ae986270 --no-tsc --allow …` senza audit, sui 108 file presenti all'avvio. `single.cjs` nello scratchpad limita a un fork i comandi Vitest interni e disattiva la cache. Fixture QA e 70 file di test verdi. ESLint su 69 file, nessun errore e 11 avvisi già presenti sulla base. TypeScript eseguito separatamente. Ultima riga `ESITO: VERDE`.
- Dopo l'estensione di D14 ai lignaggi e ai testi delle tecniche, 112 file totali. Ripetuto TypeScript su tutti i 72 file TS e TSX con zero diagnostici. ESLint sui tre ulteriori moduli dei lignaggi e sulla prova estesa, zero errori e zero avvisi. Ripetuti nomiColpiSensi, heritageDescriptionsIt, formeTestiIt, i18nParity, importCycles, skillActivity, listSearch, bugRegistryAreas, descriptionRawFormulaScan, localizedEntityTextScan, loadSites e descriptionSaveTextScan. 71 prove verdi in 12 file, 58,37 s.
- Il giro finale ha prodotto 16 schermate e 16 misure senza scorrimento orizzontale della pagina. I due file con prefisso errore- si riferiscono ai tentativi precedenti della sonda, che selezionava un'opzione nascosta e cercava la scheda mobile nella barra sbagliata.
- test:guardie: non lanciato, nessuna PR in questo incarico.

## Checklist
1. Rosso prima del fix — sì per i difetti riprodotti. Altri controlli di conservazione aggiunti dopo i rossi. L8.2 verde sulla base.
2. Stringhe IT ed EN — sì, chiavi in entrambe le lingue e prova delle etichette.
3. Nomi a schermo — sì, tratti composti e unità localizzate. I nomi inglesi restano ricercabili.
4. Slug e ID — non applicabile a nuovi registri di talenti. Il filtro opera sull'oggetto già risolto.
5. Livello — sì, mossa al 4° e inattiva al 3°. Nessuna cancellazione.
6. Righe situazionali — non applicabile, cambia solo il nome del senso.
7. Dati derivati — sì, resistenza derivata al ricalcolo, senza riscrivere il pacchetto.
8. Desktop e mobile — sì per le schermate misurate sotto. Le altre sono indicate nelle ricette.
9. Doppia applicazione — sì, una sola resistenza dopo due ricalcoli della libreria.
10. Corrispondenza report e codice — sì, controllate le tabelle e i conteggi.
11. Manuale — sì per la resistenza. Per i tempi si rimanda alle description per nome, riassunte sopra senza copiare i manuali.
12. Critica — sì, trovati il secondo percorso delle abilità e il selettore troppo largo a 375 px.
13. Estensione ad altri oggetti — nessuna nuova regola di oggetti. Tabella per tutte le attività.
14. Area — sì per i test mirati e di area. Nessuna suite completa locale.
15. Lettori — vedi tabella e MAPPA-APP 2.11. Nessuna variazione al tiro o all'intensificazione.
16. Collisioni — sì, distinti Claw e Talon, precedenza al nome attuale nelle omonimie, cache legata anche al catalogo.

## Test visti rossi prima del fix
- D14, L8.1, L8.3 — nomiColpiSensi.test.ts, tutte e tre le prove. Al giro di critica il confronto diretto fra testi e attesi ha rilevato altri nove scarti fra lignaggi, azioni e talenti. Aggiornato prerequisitesL4It.test.ts perché artiglio e sperone ora devono restare distinti.
- L8.2 — rituals.testoIt.test.ts e rituals.test.ts già verdi.
- L8.4–5 — listSearch.test.ts, filtro del background e Appraiser’s Eye in IT ed EN. ActionsPanel.search.dom.test.tsx, Sgambettare non trovava Sbilanciare. In formerItalianNames.test.ts il confronto EN ora impone la conservazione dei risultati precedenti e consente quelli aggiuntivi. La prova della ricerca sul solo nome mostrato specifica tale modalità.
- L8.6–7 — skillActivity.test.ts, Versatile forza e formattazione di Entrench-Ranged.
- L8.8 — customArchetypeSlot.test.ts, Cool Move fuori dal filtro Classe.
- L8.9 — skillActivity.test.ts, attività in Sfoglia e Riparare sulla scheda. ActionsPanel.search.dom.test.tsx, Arcano senza indicazione dei preparativi giornalieri. Il primo PG vuoto non aveva abilità, poi provato il guerriero ricalcolato.
- L8.10 — customBuff.test.ts, nome e tipo dell'effetto all salvato. Sostituito il vecchio dizionario finto con le etichette reali.

## Misure CSS
Nessun CSS toccato. Con il tempo dettagliato in ogni opzione, il filtro portava la pagina da 375 a 490 px IT e 444 px EN. Raggruppato per modalità, ora resta a 375 px in entrambe le lingue e a 1440 su desktop. I tempi completi restano sulle carte.

## Da ricontrollare nel browser
Usare sessione finta sulla porta 5196 in IT ed EN a 1440 e 375. Per la scheda partire da `Cbis-guerriero-buckler-pulito.json` salvo indicazione diversa.

| Voce | Passi e atteso |
|---|---|
| D14 | In DCP10-ranger-precisione-lupo-L5.json cambiare compagno in Uccello, poi Dromeosauro. Colpo Sperone / Talon. Su una creatura con Claw resta Artiglio. In Sfoglia → Lignaggi verificare anche Taloned Tengu (con gli speroni) e Predator Strix (con lo sperone). |
| L8.1 | Sfoglia → Classi, digitare Psico. Deve apparire Psichico / Psychic. Nel testo italiano di Homing Beacon controllare dardo psichico. |
| L8.2 | In BP2-mago-pergamene-L5.json aprire Rituali e cercare Animate Object. Costo italiano «oli rari, vedi i Rituali di Creazione delle Creature». |
| L8.3 | Aprire l'editor oggetto personale e aggiungere un senso. Confrontare con il tipo di senso nelle opzioni situazionali. In entrambi Fiuto / Scent. |
| L8.4 | Azioni, cercare Sgambettare in IT. Atteso Sbilanciare. In Sfoglia → Lignaggi cercare Cangiante, atteso il risultato Changeling. In Lingue digitare demoniaco, atteso Daimonico. |
| L8.5 | Sfoglia → Talenti, digitare appraiser's. Un risultato, Occhio del Valutatore / Appraiser’s Eye. |
| L8.6 | Selezionare Surki e il lignaggio Breaker Surki, attivare l'evoluzione del cuneo da scavo. Sul Colpo verificare Versatile forza / Versatile Force. |
| L8.7 | Sfoglia → Equipaggiamento, aprire Fortress Plate, atteso Entrench-Ranged in EN. Controllare anche Micidiale d10 per deadly-d10. |
| L8.8 | Nel pacchetto personale creare Cool Dedication di tipo archetipo al 2° e Cool Move di tipo archetipo come azione al 4°. Sceglierli nei posti di classe del guerriero. Azioni → Classe mostra Cool Move al 4°, la nasconde al 3° e la ripropone al 4°. |
| L8.9 | Sfoglia → Azioni, cercare Treat Wounds e Squeeze, confrontare con la tabella. In scheda → Azioni, Riparare mostra Esplorazione · 10 min / Exploration · 10 min. Il filtro da un'azione conserva Avanzare ed esclude Riparare. |
| L8.10 | Aggiungere bonus personale Resistenza 5 → Tutti i danni / All damage. Ricaricare, controllare che in Difesa resti una sola voce da 5, toglierla e verificare che sparisca. |

## Non verificato
Il giro Playwright copre Appraiser’s Eye, Treat Wounds, Squeeze e Riparare. Le altre ricette non sono state percorse a mano. Nessuna suite completa, build, tsc -b, audit o prova cloud. Nessuna simulazione di sottrazione automatica dei PF per tipo di danno. Dopo le ultime integrazioni di D14 sono stati ripetuti i controlli pertinenti, senza rilanciare per intero check:delegato.

## Decisioni richieste
Nessuna.

## Correttivo

Ramo `claude/codex-seguiti-l8-fix`, base `628232558`. Riprodotti entrambi i rossi della CI, 63 prove su 65 superate prima delle correzioni.

- A.1. In Difesa la resistenza da 5 è «Tutti i danni». Aggiornata la prova DOM che verifica anche ricarica e rimozione.
- A.2. La ricerca «a» include ora Freedom, «Libertà» (`4ddJSjC9Zz5DX0oG`). In inglese e nel tratto mythic manca la a. In italiano c'è solo la à finale, che `matchesSpellSearch` ora trova tramite `isInNameOfToday`. La revisione ha verificato che le altre 161 voci conservano l'ordine. Impronta osservata e adottata `168:9e608651 162:567b20a4`. Nessuna modifica al filtro o ai dati dei riti.
- Ripetute entrambe le prove DOM della CI, 65 su 65 verdi in 62,81 s.
- Rilievi 1–3 e osservazione a. Dieci prove rosse prima della correzione in nomiColpiSensi e skillActivity, poi 18 su 18 verdi. Nelle tre forme il termine inglese è talon (uccello, deinonico, fenice). In Aberrant Form resta claw. Verificati anche i testi inglesi per Fiuto, le unità della scheda e il Klar in Treasure Vault Remastered p. 21.
- Rilievo 4 e osservazione b. Undici prove rosse in listSearch e formerNamesSearch, comprese due sul dettaglio di Sfoglia che chiamava direttamente localizeTrait. Poi verdi le ricerche delle tre creature in entrambi gli elenchi e le carte degli oggetti. Le prime prove delle specializzazioni montavano ClassSpecializationBrowser. Il giro dalla scheda ha mostrato che quel componente non è in uso. Rimossa la modifica a quel file e spostata la prova in PlanChoiceModal con le opzioni vere di getFeaturePlanChoices.
- Nel giro di critica due rossi su 280 prove. Il testo del famiglio era duplicato in witchPatron.ts. La guardia di traitLabel rimuoveva solo l'ultimo parametro e chiedeva le vecchie chiavi parziali del Klar. Ora controlla la chiave richiesta al dizionario dal formattatore. Invariata la lista chiusa delle eccezioni.

### Testi e lettori controllati

- D14, B1520. In Aerial Form, Dinosaur Form e Monstrosity Form cambia il nome dello stesso Colpo indicato da battleFormTab. Verificati anche i dadi e la portata nel testo. In Dragon Form e Aberrant Form resta Artiglio.
- L8.3, B1523. Confronto riga per riga con l'inglese. Fiuto in 84 testi, contando separatamente le due versioni del privilegio di Wilding Steward. Sono 6 lignaggi, Feral Child, 24 talenti, 25 oggetti, 8 incantesimi, 18 testi di creature e le due versioni del privilegio. Conservati Olfatto Acuto, l'olfatto comune, il paragone con quello di un umano in Thoughtsense e la distinzione tra olfatto comune e Fiuto in Olfactory Stimulators. Anche i casi di Bloodscent, Fear Scent e Perfect Scent descrivono espressamente un senso preciso. Nessuna modifica alle chiavi inglesi dei testi di creatura.
- L8.7, B1527. Sfoglia passa da strikeTraitText sia per le etichette sia per i tratti del dettaglio. Conversione con formatDistance anche per shield-throw. La stessa funzione serve WeaponsPanel, SituationalEffectsPanel e strikeData per la stampa. Nessuna modifica a distanze salvate o tiri.
- B1531, unico difetto nuovo. La descrizione del Klar cita la lama integrata, i tipi sono nel tratto `integrated-1d6-s-versatile-p`. Separati danno base e alternativa. Nelle versioni inglesi restano S e P. In italiano T e P. Con `integrated-1d6-s` resta solo T. Gli stessi tratti sono su Hippopotamus Klar, Sanguine Klar nelle due versioni, Razor Disc e Highhelm War Shield nelle tre versioni.
- L8.4, B1524. Aggiunti Forager, Chained Drained Troll e Subaquatic Marauder per SummonPickerModal e creatureSearch. La cronologia di classSpecializations e witchPatron dà 32 nomi precedenti per 30 opzioni, compresi due nomi ciascuno per Outwit e Mastermind. Enigma e Maestro coincidono con i nomi inglesi. Invariati identificatori, ordine, scelte e livello.

Altri lettori controllati: ricerca rapida GM con BrowseItemDetailBody, archivio GM, scheda delle evocazioni con loadSummonTexts, piano di creazione e selezione del racket da RogueModal. Mappa aggiornata in §2.11.

### Verifiche del correttivo

- Prove rosse sul selettore reale prima del fix in PlanChoiceModal, 8 su 8. Testato anche l'apostrofo curvo in L’Iscritto, la ricerca col nome attuale dopo quella col precedente e l'assenza di doppioni.
- Vitest senza cache, un solo fork. In `src/i18n/`, `src/data/i18n/` e prove di area, 1.000 su 1.001 verdi in 69 file. Unico rosso `drainedTermScan`, che riconosceva «Prosciugato» anche nella chiave storica. Le tre chiavi delle creature sono ora in minuscolo, usate solo per cercare. La voce mostrata resta «Troll Risucchiato Incatenato». Guardia invariata, ripetuta verde.
- Giro integrato di 28 file, 494 su 494 verdi in 283,29 s. Comprende i due file della CI con l'asserzione esplicita su Freedom, i nove del lotto, i filtri di specializzazioni e creature, i rituali, le guardie su tratti, registro e cicli d'importazione. Nel giro precedente verdi anche le prove DOM di ContentBrowser, archivio GM, scelta delle evocazioni, offerte dei talenti e tattiche.

### Ricette QA del correttivo

Sessione finta su localhost, porta 5196, IT ed EN, a 1440 e 375 px. Sonde e schermate in `qa-codex/seguiti-l8-fix`.

| Percorso | Passi e risultato atteso |
|---|---|
| A.1 e A.2 | Ripetere la ricetta L8.10. Su `O3S5-mago-un-rito-L5.json`, Incantesimi → Rituali → aggiungi, cercare «a». Fra i 162 risultati compare Libertà / Freedom. |
| D14 e L8.3 | In Sfoglia → Incantesimi aprire Aerial Form, Dinosaur Form e Monstrosity Form. Nelle prime due «sperone (agile)» e «fiuto impreciso 9 m», nella terza «sperone (agile, portata 4,5 m)». In Aberrant Form «artiglio (agile, portata 3 m)». In inglese talon, scent e claw. |
| L8.7 e Klar | Sfoglia → Equipaggiamento. War Javelin mostra Lancio 9 m / Thrown 30 ft. Razor Disc mostra Scudo da lancio 6 m / Shield-Throw 20 ft e Integrato 1d6 T / Integrated 1d6 S. Klar mostra Integrato 1d6 T (versatile P) / Integrated 1d6 S (versatile P). |
| L8.4 creature | Archivio GM in italiano, filtri vuoti. Cercare a turno «Foraggiatore», «Troll Prosciugato Incatenato» e «Predone Subacqueo». Attesi Foraggiere, Troll Risucchiato Incatenato e Razziatore Subacqueo. |
| L8.4 specializzazioni | `G-bardo-composizioni-L5.json`, livello 1 → Musa. Sul telefono prima Altro → Creazione e livelli. Digitare «Polimata», scegliere l'unico risultato Eclettismo / Polymath, confermare e riaprire Musa. La selezione resta. |

### Esito del correttivo

Riprodotti e chiusi A.1, A.2, i quattro rilievi e le osservazioni a e b. Nessuna voce richiesta rimasta aperta o non riprodotta. Le osservazioni c–f restano fuori per indicazione del brief. Aggiornate B1520, B1523, B1524 e B1527, aggiunta solo B1531. Nessun campo nuovo in `Character`, nessuna modifica a CSS, varianti o dati salvati.

- Nel browser verificate le quattro forme, i tre oggetti e la scelta della musa. Le 32 schermate valide sono in `shots`, le misure in `esito.json` e `mobile.json`. Nessuno scorrimento orizzontale della pagina. Riducendo la finestra con la scelta già aperta, il titolo appariva tagliato durante il passaggio al telefono. Ripetuta la prova partendo da 375 × 812 in entrambe le lingue, titolo largo 351 px su 351, scelta confermata e ritrovata alla riapertura. I due scatti `errore-mobile-*` documentano un tentativo della sonda partita dalla scheda Colpi, poi corretta per passare da Altro.
- Difesa, riti e ricerca delle tre creature verificati con prove automatiche. Queste ricette non sono state ripetute nel browser durante il correttivo. In Sfoglia è stato controllato un campione dei testi di Fiuto.
- Verdi anche le due prove di `src/data/i18n/index.test.ts` con configurazione isolata. TypeScript mirato sui 17 file TS e TSX, zero diagnostici dopo aver sostituito il preesistente `update.mock.calls.at(-1)` nella prova delle offerte con `update.mock.lastCall`, compatibile con ES2020.
- Per il Klar la descrizione Foundry dice «The lightweight shield allows for quick attacks with its integrated blade.» Il tratto specifica i tipi di danno. Il test parametrico in `skillActivity.test.ts` copre le due forme del tratto in IT e EN, quello in `formerNamesSearch.dom.test.tsx` controlla il dettaglio aperto dalla lista.

Il controllo `check:delegato --base 628232558 --no-tsc` ha verificato l'area dei 38 file, la parità delle chiavi, le fixture QA e i test di 9 file, tutti verdi. ESLint su 17 file senza errori o nuovi avvisi. TypeScript eseguito separatamente come sopra. `git diff --check` pulito. Suite completa, build, `tsc -b` e audit lasciati alla CI. `test:guardie` non eseguito in questo correttivo senza PR.

```
ESITO: VERDE
```

Una prova verde su un selettore dismesso può nascondere un errore nella scheda. Come controllo futuro, una prova che apra Musa dal piano del bardo e cerchi «Polimata» rileverebbe anche un cambio del modale.

## Correttivo 2

Ramo `claude/codex-seguiti-l8-fix`, base `aba5db14d`. Nessun commit, push o PR.

### Test visti rossi prima del fix

- CI 1. `magusItalianNames` › QA F-17 trovava solo `src/data/formerCatalogNames.ts`. Escluso quel percorso perché contiene i nomi di ricerca degli studi. Restano i confronti sui nomi attuali.
- CI 2. `trattiItalianiQaN263` › archivio creature cercava la chiave parziale del Klar. Ora chiede la chiave a `formatTraitLabel`. Al primo giro sono emerse anche sette forme di Micidiale con più dadi, trattate separatamente da `monsterTraitLabel`. Nessuna voce aggiunta a TRAIT_IT.
- CI 3. `condizioniMaiuscole.altri` › testi scritti a mano trovava una minuscola in più. Ripristinate le maiuscole dei tre nomi precedenti di creature. Riprodotto anche il rosso di `drainedTermScan`, che ora richiede una sola occorrenza del nome storico esatto di Chained Drained Troll nel file degli alias. Invariata la scansione delle minuscole.

Altri lettori controllati: nessun accesso alla chiave parziale nell'app. `bestiaryFamilies`, `customPets` e `summonLocalization` usano la tabella per famiglie, importazione e adattamento planare. Il Klar passa dal formattatore. Verdi i tre file della CI con drainedTermScan, monsterDisplay, traitLabel e skillActivity, 102 prove su 102 con un fork senza cache.

### Ricontrollo e prove

Prima delle modifiche, 16 prove rosse e 8 verdi nei tre file mirati. Dopo le correzioni, 188 prove verdi in 11 file, incluse le prove DOM di ricerca, Difesa e inventario, il registro e i cicli d'importazione.

- A, B1523. In `nomiColpiSensi` erano rossi i testi di forme e talenti, i tre collegamenti e le bombe. La ricerca precedente di «olfatto» perdeva «odorato», «olfattivo» e i riferimenti senza etichetta. Corrette dieci descrizioni, in aggiunta alle 84 del primo correttivo. Le etichette dei riferimenti vengono controllate dopo `parseDescriptionBlocks`, lo stesso passaggio usato da RichDescription. UUID invariati. «Robusto» è il nome di Tough in `familiarAbilitiesIt.ts`.
- B, B1524. Sei rossi in `formerNamesSearch.dom` sul piano del mago e dell'evocatore. Mancavano i nomi precedenti di cinque scuole e dell'Eidolon Vegetale. Inoltre `PlanChoiceModal` cercava solo nella scelta `classSpecialization`. Ora considera anche `wizard-school`, che riceve gli stessi ID Foundry da `getAllArcaneSchools`. In totale 38 nomi per 36 opzioni. Invariati pacchetti personalizzati, seconda classe, identificatori e salvataggi.
- Osservazione 1, B1532. Due rossi in `formerNamesSearch.dom` per il disco in Difesa e quattro in `GearPanelSections.dom` per i dettagli in inventario. `EquipmentBrowser` e `GearPanel` usavano la sola traduzione del tratto. Entrambi ora passano da `strikeTraitText` come Sfoglia. In inventario `customTraitLabel` risolve prima i nomi personalizzati. Le altre chiamate a questa funzione conservano la formattazione precedente.
- Osservazione 2, B1533. Rosso sul testo grezzo del famiglio in `nomiColpiSensi`. In `witch.ts` ora si legge 18 m come in `witchPatron.ts`. Il lettore `getClassFeatureDescriptionIt` applicava già la conversione, quindi i 60 ft erano riproducibili nel sorgente, senza prova di un errore a schermo.

### Riscontri sui dati

Lette le descrizioni intere di Foundry. Qui cambiano solo testi e unità visualizzate, senza modifiche alle regole.

| Voce | Riscontro in inglese e atteso in italiano |
|---|---|
| Animal Form | «Low-light vision and imprecise scent 30 feet.» → Visione crepuscolare e fiuto impreciso 9 m |
| Shifting Form | «You gain scent 60 feet (imprecise).» → fiuto impreciso con una gittata di 18 m |
| Evolution Surge | «as an imprecise sense up to 30 feet» → Fiuto come senso impreciso fino a 9 m |
| Sensitive Nose | «You gain imprecise scent with a range of 30 feet.» → fiuto impreciso con una gittata di 9 m |
| Nocturnal Senses | «if you have scent the range of your imprecise scent increases to 60 feet» → se possiedi il fiuto, la gittata del tuo fiuto impreciso aumenta a 18 m |
| Growing Eel Friend | I due riferimenti alle capacità del famiglio Scent e Tough mostrano Fiuto e Robusto |
| Durian Bomb, Lesser, Moderate, Greater e Major | In tutte e quattro «suppressing any scent special sense they might have» → la bomba sopprime il senso speciale Fiuto nelle creature che lo possiedono, per la durata di Nauseato |
| Wilding Steward | «with a range of 60 feet until the start of your next turn» → gittata di 18 m fino all'inizio del tuo turno successivo |
| Razor Disc | «specialized throwing shield», `shield-throw-20` → Scudo da lancio 6 m |
| War Javelin | «a leather thong to retrieve it after it's thrown», `thrown-30` → Lancio 9 m |
| Longbow | «at an extreme distance», `volley-30` → Parabola 9 m |
| Blunderbuss | «within a short, broad area», `scatter-10` → Dispersione 3 m |

Altri lettori controllati: `featurePlanChoices`, `classSpecializations`, `wizardArcaneSchool`, `witchPatron`, `classFeatureDescriptionsIt/index`, i dettagli di Sfoglia, il pannello Armi e la stampa. Aggiornata la mappa §2.11. Nessun campo nuovo in Character, nessuna modifica a CSS, layout o varianti.

### Da ricontrollare nel browser

Il brief riserva il giro alla revisione. A 1440 e 375 px, in italiano e inglese, usare una sessione finta. Sul telefono si raggiungono le scelte del livello 1 da Altro → Creazione e livelli.

| Voce | Fixture, passi e risultato atteso |
|---|---|
| A, incantesimi | Da Sfoglia → Incantesimi, aprire nell'ordine Animal Form, Shifting Form, Evolution Surge. Cercare le frasi della tabella precedente, compreso «Fiuto» al posto di «Scent» nel terzo. In inglese restano scent e 30, 60, 30 feet. |
| A, talenti | In Sfoglia → Talenti cercare Sensitive Nose, Nocturnal Senses e Growing Eel Friend. Attesi fiuto impreciso 9 m, aumento a 18 m e «Fiuto e Robusto». In inglese 30 feet, 60 feet e «Scent and Tough». |
| A, bombe | In Sfoglia → Equipaggiamento cercare Durian Bomb e aprire i quattro gradi. In ogni descrizione «il senso speciale Fiuto» e in inglese «scent special sense». |
| B, scuole | `BP2-mago-pergamene-L5.json`, livello 1 → Scuola arcana. Cercare a turno «Proteiforme», «Magia Civica», «da Battaglia», «Scuola di Ars Grammatica», «Mantidi Rosse». Attese Scuola della Forma Protean, Scuola della Magia Civile, Scuola della Magia Bellica, Scuola dell'Ars Grammatica, Scuola di Magia della Mantide Rossa. In inglese School of Protean Form, School of Civic Wizardry, School of Battle Magic, School of Ars Grammatica, Red Mantis Magic School. Selezionare l'ultima, Accetta e riaprire per verificare la selezione. |
| B, eidolon | `D-evocatore-eidolon-L5.json`, livello 1 → Eidolon. Cercare «Pianta», scegliere Eidolon Vegetale / Plant Eidolon, Accetta, riaprire. La stessa voce resta selezionata. |
| 1, scudo | `BP2-mago-pergamene-L5.json`, Difesa → Equipaggia scudo → Razor Disc. Verificare Scudo da lancio 6 m / Shield-Throw 20 ft. Aggiungi gratis → Rimuovi dallo slot scudo → Equipaggiamento → aprire il disco. Attesa la stessa distanza. |
| 1, armi | Stessa fixture, Armi → Aggiungi arma → War Javelin → Aggiungi gratis → Riponi. Aprire l'arma in Equipaggiamento. Ripetere per Longbow e Blunderbuss. Attesi Lancio 9 m / Thrown 30 ft, Parabola 9 m / Volley 30 ft, Dispersione 3 m / Scatter 10 ft. |
| 2, famiglio | `D-strega-famiglio-L5.json`, livello 1 → Patrono → Attendente Selvatico → Accetta. Aprire la panoramica del Fattucchiere, sezione Capacità del Famiglio. Famiglio dei Sensi Acuti indica «raggio di 18 m», in inglese «60-foot range». Il testo sorgente del privilegio è verificato a parte in Vitest. |

### Comandi e giro di critica

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1` con i file di ogni gruppo. Ricerca delle scansioni con `readdirSync`, `glob`, cammini ricorsivi, riferimenti a src/data e nomi dei file di controllo. Inclusi i test di `src/i18n` e `src/data/i18n` della configurazione principale, i controlli di glossario e dei sorgenti, le prove che citano le voci modificate, `importCycles` e `bugRegistryAreas`.
- Primo giro esteso di 153 file in 907,95 s. 3.555 prove verdi, una facoltativa saltata e un rosso in `classFeatureDescriptionsIt` › witch › Wilding Steward. Confrontava i numeri grezzi 60 e 18. Usata la lista motivata `WITCH_TEST_EXCEPTIONS` solo per il confronto numerico di questa voce. In compenso `nomiColpiSensi` verifica esplicitamente «with a range of 60 feet» dalla descrizione Foundry e 18 m in entrambi i testi italiani.
- Secondo giro di 30 file in 358,69 s. 1.547 prove verdi, compreso il file prima rosso. L'unica prova saltata in entrambi i giri è la stessa, la completezza di tutti i privilegi con `CF_REQUIRE_COMPLETE=1`. Verdi anche le scansioni di formule, tiri salvezza e annotazioni residue nelle descrizioni.
- Dopo le prove rosse e il fix ho aggiunto sei prove DOM in inglese con conferma dell'ID corrente e una prova sull'oggetto personale con «Lancio 30» e un tratto libero. Tutte verdi al primo giro. Verificati anche la nuova interfaccia del telefono e il cambio di lingua nei dettagli dell'inventario. Nessuna prova nel browser.
- Verificati gli altri accessi ai nomi di capacità. In `feats.it.json` rimane un altro riferimento a Tough insieme a Construct in Alchemical Familiar, fuori dalle dieci descrizioni del ricontrollo. La versione scritta a mano in `translations.ts` usa già Robusto e Costrutto. Non verificato a schermo.
- TypeScript mirato con `types.mjs` dello scratchpad L8, 12 file e zero diagnostici. `git diff --check` pulito.
- test:guardie non eseguito come comando aggregato. Nessuna PR prevista. Le scansioni mirate sono state lanciate con un solo fork. Suite completa, audit, build e `tsc -b` restano alla CI.

### Checklist del correttivo 2

1. Sì, tre rossi CI, 16 del ricontrollo e due controlli collegati sui nomi e sulle unità. Le prove aggiuntive del giro di critica sono nate dopo il fix.
2. Sì, testi italiani confrontati con le fonti inglesi. Nessuna nuova chiave UI.
3. Sì, verificati i tre collegamenti del ricontrollo e le unità in italiano.
4. Non applicabile ai rilevatori. Per le scelte confermato l'ID dell'opzione attuale.
5. Non applicabile, nessuna soglia.
6. Non applicabile, nessun effetto situazionale.
7. Sì, dati dell'inventario invariati.
8. Parziale, verificati i componenti condivisi in DOM. Misure a 1440 e 375 alla revisione.
9. Sì, le distanze sono convertite una volta a partire dallo slug.
10. Sì, conteggi verificati sui risultati e sul diff.
11. Non applicabile a modifiche di regole. Fonti dei testi sopra.
12. Sì, verificati anche l'ID restituito alla conferma della scelta, la lingua inglese e i tratti liberi.
13. Sì, quattro gradi della bomba e quattro oggetti riportati sopra.
14. Sì, scansioni di area e test pertinenti con le esclusioni indicate.
15. Sì, lettori indicati sopra e mappa aggiornata.
16. Sì, la ricerca col nome attuale dopo il precedente non duplica la voce. Le chiavi delle traduzioni restano invariate.

### Esito del correttivo 2

Riprodotti e chiusi i tre rossi CI, i rilievi A e B e le osservazioni 1 e 2 del ricontrollo. Nessuna voce del brief non riprodotta o incompleta. Aggiornate B1523 e B1524, aggiunte B1532 e B1533. I tre rossi riguardavano i controlli dei nomi e del Klar già registrati. Nessuna voce rimossa da `seguiti-in-attesa.md`.

Con `vitest.isolated.config.ts` sono passate 12 prove su 12 in 117,93 s nei tre file `monsterRowsItScan`, `gameDataModuleScan` e `data/i18n/index`. Il controllo `npm run check:delegato -- --base aba5db14d --no-tsc --allow …` sui 18 file del diff, con un fork e senza audit, ha confermato area, parità delle chiavi, fixture QA e sette file di test verdi. ESLint sui 12 file TS/TSX senza errori o nuovi avvisi. TypeScript mirato eseguito separatamente. Nessuna decisione richiesta.

```
ESITO: VERDE
```

Un controllo futuro potrebbe confrontare i nomi storici con tutte le sorgenti delle opzioni, comprese le scuole di `wizardArcaneSchool`, e passare dal filtro reale del piano.
