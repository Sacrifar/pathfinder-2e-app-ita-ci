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
