# QA nel browser del giro E (lotti E1, E2, E3, D6b e correzioni del giro D)

## Esito
**22 righe OK su 23, 1 KO (riga 4, solo testo: in italiano il nome della spunta e il tratto perso restano in inglese; il comportamento è giusto).** Alcune righe hanno note (sotto). Nessun errore di pagina o warning di React nella console.

## Preparazione e metodo
- Branch `claude/qa-lotti-e` da `origin/lavoro/migliorie-6` (6e0898eb3, #154 inclusa). Dev server Vite sulla porta 5186 (fermato a fine lavoro). Playwright 1.64.1, Chromium 1248, profili e script nello scratchpad. Nessun login, nessun file di fixture toccato (modifiche in memoria con `openFixture({mutate})`).
- Larghezze 1440 e 375 px, italiano, e un passaggio in inglese per le etichette. Dove sotto non è scritto altro, la riga è stata provata a 1440 e 375 in italiano e a 1440 in inglese.
- Personaggi: Q05 Monaco (L14 portato a 18), Q01 Guerriero L12 (armi, Hilt Hammer, Raise Haft, Fighter's Fork, ecc.), Q10l Leshy (Grasping Reach), Q22p Magus (Student of the Staff), Q19a Spadaccino L16 (Perfect Finisher), Q06 Ladro L16, Q07 Campione L16, Orco/Dhampir su base Q01, Archivio creature del GM (`/gm/monsters`) e Stregone Q11 L1 (Summon Animal).

## Tabella delle 23 righe

| # | Riga | Esito | Larghezza / lingua | Nota |
|---|---|---|---|---|
| 1 | Monaco, Diamond Fists + Effortless Reach: Pugno con forceful, deadly d10, reach; un solo letale; critico con deadly | OK | 1440 e 375 it; en 1440 | Pugno: «Agile, Accurata, Senz'armi, Magico, Portata, Letale d10, Vigorosa…», Portata 3 m (en «Reach 10 ft»); un solo «Letale d10»; titolo del critico «(1d6+10)×2 + 1d10 contundente» |
| 2 | Hilt Hammer (10°): «Versatile C» (it), «B» (en); l'arco no | OK | 1440 e 375 it; en 1440 | Pugno, Colpo di Scudo, Spada Lunga («Versatile P, Versatile C»), Pugnale («Versatile T, Versatile C»); Arco Lungo senza |
| 3 | Raise Haft: spadone a due mani con parry | OK | 1440 e 375 it; en | Spadone «Versatile P, Parata» (en «Parry»); la Spada Lunga a una mano no |
| 4 | Fighter's Fork, spunta «Lunghezza fluida» | **KO (testo)** | 1440 e 375 it; en 1440 | Vedi KO 4 sotto: il comportamento è giusto, ma il nome della spunta è «Fluid Length» e il tratto perso «Thrown 20» anche in italiano |
| 5 | Grasping Reach con la spunta | OK | 1440 e 375 it; en 1440 | Spadone d12 → d10, «Portata» e Portata 3 m; la riga dice «dado di danno un passo più piccolo» (en «damage die one step smaller»); spenta torna d12 e 1,5 m. La spunta in italiano si chiama «Portata Prensile» |
| 6 | Hand of the Lich: Pugno 1d6, magico, senza non letale | OK | 1440 e 375 it; en 1440 | Pugno «Agile, Accurata, Senz'armi, Magico», 1d6+8 |
| 7 | Student of the Staff + bastone magico + Arcane Cascade: deadly d6 | OK | 1440 e 375 it | Bastone del Viandante: «Magico, Bastone, A due mani d8» → con Cascata Arcana accesa «+ Letale d6, Arcano»; spenta torna come prima |
| 8 | Perfect Finisher + Panache: spunta «tira due volte» su arma agile/accurata, 2d20 armata, esclusiva | OK | 1440 e 375 it; en 1440 | Con Panache la spunta «Finalizzatore Perfetto» compare su Pugno, Fioretto, Pugnale; non su Spada Lunga né Arco Lungo; armata, il tiro lancia 2 d20 e prende il migliore (titolo «Finalizzatore Perfetto: tira due volte, tieni il risultato migliore»); armare «Finalizzatore Sicuro» toglie la spunta di Perfetto e viceversa. «Colpo Preciso» (+5d6) non è esclusivo (non è un finalizzatore a sé) |
| 9 | Perfect Finisher + sfortuna: «fortuna e sfortuna si annullano», un d20 | OK | 1440 it | Con «Sussurri Inquietanti» (Discomfiting Whispers) armata insieme: titolo «…; fortuna e sfortuna si annullano: tiro normale», un solo d20 sul tavolo (`e2b-sfortuna-1440-it-tiro.png`). Non ripetuto a 375 e in inglese: il mio script non raggiunge «+Bonus» in quelle viste |
| 10 | Surprise Attack nel primo round: spunta +2 (Ladro, Assassino, Rogue Dedication) | OK | 1440 it (375 e en per il Ladro/Dedica non ripetuti uno per uno) | «+2 Attacco a Sorpresa» sulle carte del Ladro, del Guerriero con Assassin Dedication + Surprise Attack e del Guerriero con Rogue Dedication; nessuna spunta senza il talento |
| 11 | Solo Dancer: «agisce dopo di te nell'iniziativa» | OK | 1440 it, en | Con Fan Dancer Dedication + Solo Dancer: spunta «+2 Danzatore Solista» (en «Solo Dancer»); armata, nel pannello dadi: «Primo round di combattimento: contro una creatura che agisce dopo di te nell'iniziativa: il bersaglio è Impreparato…» |
| 12 | Nessun doppione nel pannello situazionale | OK | 1440 e 375 it | La riga di Perfect Finisher non compare due volte (pannello situazionale e carte) |
| 13 | Sanguine Tenacity: Prosciugato 2 Tempra −1; Indebolito 2 −1 a For e danno; Nauseato 2 resta −2 | OK | 1440 it (375 per Prosciugato) | Tempra base +21; Prosciugato 2 senza talento +19, con talento +20; Indebolito 2: danno +5 senza, +6 con; Nauseato 2 con talento: Tempra +19, CA 30, CD di classe 29 (−2) |
| 14 | Svetocher (Dhampir) con Prosciugato 2 | OK (con nota) | 1440 it | Tempra +21 → +20 (−1, contro −2 senza talento). **CD di classe e attacchi non cambiano** (31): non è un errore, vedi nota 14 |
| 15 | Orco con Lifeblood's Call: +2, +4 con Condannato 2, +6 con Condannato 3 | OK | 1440 e 375 it; en 1440 | Il tick «Richiamo della Linfa Vitale» compare con Condannato o Ferito: Condannato 1 → +2, Condannato 2 → +4, Condannato 3 → +6 (en «Lifeblood's Call»). Senza condizioni non c'è (come da testo del talento) |
| 16 | Intimidating Prowess: For +3 e Intimidazione maestra un tick +1; For +5 un tick +2 | OK | 1440 e 375 it; en 1440 | Un solo tick «+1 Circostanza – Intimidire (Prodezza Intimidatoria…)» con For +3; un solo tick «+2» con For +5 |
| 17 | Resilient Mind, Campione: tick base +1, tick alternativo con valore pieno vs non morti, esclusivi | OK | 1440 e 375 it; en | «+1 Circostanza – Tutti i tiri salvezza (solo se: Mentale)» e «+2 … (Mentale, Non morto)», entrambi spenti all'inizio; armarne uno spegne l'altro |
| 18 | Ravening's Desperation sotto il 25% PF: +2 a Sopravvivenza e Furtività | OK | 1440 it e en (375 non letto) | PF 32/164: Furtività +4 → +6, Sopravvivenza +3 → +5; con PF al 30% +1 (Sopravvivenza +4); a PF pieni nessun bonus |
| 19 | Archivio creature (it): Drago, Ghoul, Golem, Cultista; nomi tradotti e non tagliati a 375; termini | OK (con nota) | 1440 e 375 it | Capacità tradotte: Arma a Soffio, Frenesia Draconica, Slancio Draconico, Calore del Drago (Drago); Consumare la Carne, Febbre del Ghoul, Paralisi; Antimagia del Golem, Marcia Inesorabile; «Colpo Reattivo» (Aapoph Serpentfolk), «Squarciare» (Forest Troll), «Percezione Tellurica (impreciso) 27 m» (Adamantine Dragon); nomi lunghi («Rigenerazione 20 (Disattivata da elettricità o fuoco)») senza tagli e senza overflow. **«Intuire le Intenzioni»**: non l'ho trovata come capacità di nessuna creatura provata (esiste come nome d'azione): non verificata. Il «Camazotz Cultist» ha una sola capacità («Trarre Sangue») |
| 20 | Chelaxian Scion: casate col nome, non «Label» | OK | 1440 e 375 it; en 1440 | Charthagnion, Elliendo, Henderthane, Jeggare, Leroung, Narikopolus, Sarini, Thrune (select desktop e modale mobile) |
| 21 | Carte delle armi «Versatile T/C/P» (it), «S/B/P» (en), anche in stampa | OK | 1440 e 375 it; en 1440 | Pugnale «Versatile T», Spada Lunga/Spadone «Versatile P», Hilt Hammer «Versatile C»; la stampa (`/sheet/<id>/print`) riporta «Versatile T» e «Versatile P» (en «Versatile S/P»). «C» provato sulle carte (riga 2), non in stampa |
| 22 | Shield Augmentation: avviso solo se non indossato né investito | OK | 1440 e 375 it; en 1440 | «Pronto»: «Il potenziamento dà i suoi tratti al Colpo di Scudo solo se l'oggetto è «Indossato»…»; «Indossato» e «Investito» (non indossato): nessun avviso |
| 23 | Evocazioni: singolare «…e un'altra creatura» / «…and one more creature» | OK | 1440 e 375 it; en 1440 | Summon Animal a rango 1, ricerca «Viper»: «…e un'altra creatura non ancora evocabile (serve un rango più alto dell'incantesimo)» / «…and one more creature you cannot summon yet (a higher spell rank is needed)» |

## KO 4: «Lunghezza fluida» (Fighter's Fork)
- **Passi**: Guerriero Q01 L12 con +1 Forchetta del Combattente impugnata (in memoria) → lingua italiana → pannello Effetti situazionali → accendere la spunta della Forchetta.
- **Atteso**: spunta «Lunghezza fluida»; da accesa la riga dice «perde: Lancio».
- **Visto**: la spunta si chiama «**Fluid Length**» (en «Fluid Length»); la riga dice «I Colpi che rispettano la regola ottengono: Portata; perde: **Thrown 20** (Forchetta del Combattente)». Il tratto sulla carta, invece, è «Da lancio 20» (la carta lo traduce, la riga della spunta no). Il comportamento è giusto: da accesa la carta passa da «Magico, Da lancio 20 / Portata 1,5 m» a «Magico, Portata / Portata 3 m»; da spenta torna come prima (1440 e 375).
- **Screenshot**: `img/qa-lotti-e/e1-s4-1440-it-on.png`.
- **Gravità**: bassa (testo). Il nome «Fluid Length» è l'etichetta della regola Foundry; il tratto perso passa da un'altra via di traduzione rispetto ai chip dei tratti.

## Note sulle righe
- **Riga 14**: per regola il Prosciugato dà una penalità di stato pari al suo valore alle prove basate su Costituzione, «such as Fortitude saves» (Player Core 1, condizioni, Drained), e fa perdere PF: **non tocca la CD di classe né i tiri per colpire**. Il Svetocher (`AdjustModifier` sul solo Tempra) li lascia infatti invariati (31 e attacchi uguali). La riga della lista («CD di classe e attacchi −2») non vale per Prosciugato. Con Nauseato 2 sì: CD di classe 29 e Tempra +19 (−2), non alleviati.
- **Riga 8**: «Colpo Preciso» (+5d6 sul finalizzatore) si può armare insieme a Finalizzatore Perfetto; esclusivi tra loro sono Perfetto e Sicuro.
- **Riga 15**: Lifeblood's Call vale con Condannato **o** Ferito (il tick +2 compare già con Condannato 1).
- **Riga 19**: «Colpo Reattivo» si vede con il nome in italiano (`Colpo Reattivo · Reazione`); il drago ha invece «Attacco di Opportunità (solo fauci)», che è un'altra capacità.

## Tabelle di avanzamento («righe fatte / mancanti»)
| Dopo la riga | Fatte | Mancanti | Gruppo |
|---|---|---|---|
| 7 | 7 | 16 | E1 |
| 12 | 12 | 11 | E2 |
| 18 | 18 | 5 | E3 |
| 23 | 23 | 0 | D6b e correzioni |

## Anomalie fuori lista
- La riga della lista 14 contiene un'attesa non corretta per le regole (vedi nota 14): da correggere nella lista del coordinatore, non nell'app.
- Nessun'altra anomalia di rilievo oltre al KO 4.

## Non verificato
- «Intuire le Intenzioni» nell'Archivio (riga 19): nessuna creatura provata ha quella capacità.
- Riga 9 a 375 px e in inglese (la creazione dell'effetto «Sussurri Inquietanti» non è riuscita con il mio script in quelle viste); riga 10 a 375 e in inglese; riga 18 a 375 (la lettura delle abilità sul mobile non ha dato valori).
- «Versatile C» in stampa (provati T e P).
- Stampa e GM oltre quanto scritto; nessun login.

## Chiusura
Server Vite della porta 5186 fermato; Chromium chiuso a ogni script. Screenshot tenuti solo per il KO e per i controlli di layout (dodici file in `docs/report/img/qa-lotti-e/`).
