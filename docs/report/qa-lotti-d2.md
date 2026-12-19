# QA nel browser del giro D (lotti D4-D8 e fix dei critici)

## Esito
**31 righe OK su 32, nessun KO. La riga 32 (tiro condiviso nella sessione GM) è «non verificato (login)».** Sono state trovate sette anomalie fuori lista, tutte di testo o di presentazione (la più rilevante: le otto casate della Dedica Chelaxian Scion appaiono tutte come «Label»), elencate in fondo. Nessun errore di pagina né warning di React nella console durante le prove.

## Preparazione e metodo
- Branch `claude/qa-lotti-d2` da `origin/lavoro/migliorie-6` (9dd2e6e7b, #148 inclusa). Dev server Vite sulla porta 5185 (fermato a fine lavoro). Playwright 1.64.1 con Chromium 1248, profili e script nello scratchpad (niente nel repo, tranne gli screenshot).
- Viewport 1440x900 e 375x812 (mobile); italiano e un passaggio in inglese. Nessun login, nessun file di fixture modificato: i personaggi sono fixture Q con modifiche in memoria (`openFixture({mutate})`). Il livello mostrato dalla scheda è stato letto dall'interfaccia (`.level-number-new`); `curLevel()` della libreria legge il salvataggio, che può essere in ritardo di un passo.
- Personaggi: Q10 Mago L20 con Mind Smith Dedication (L4) + Mind Shards (L6) (D4); Q11 Stregone L20 con gli incantesimi di D5 e Summon Animal, abbassato a L1 per D7; Q01 Guerriero L12 per D8 e i critici (con Jotunborn, Yaoguai, Chelaxian Scion, armi, munizioni, Shield Augmentation indossato); Q10 Mago L3 Tengu; Q22g Draghetto; E-cineta Cineticista; Q04 Barbaro L18 (istinto elementale, in furia). Archivio creature del GM: `/gm/monsters` (non richiede il login).

## Tabella delle 32 righe

| # | Riga | Esito | Larghezza / lingua | Nota |
|---|---|---|---|---|
| 1 | Mind Smith, Schegge Mentali L6/7/9: dadi, TS Volontà base CD, cono | OK | 1440 e 375 it; en 1440 | L6 3d6 CD 22, L7 4d6 CD 25, L9 5d6 CD 27; «cono 4,5 m» (it), «cone 15 ft» (en) |
| 2 | Fallimento critico: dadi BASE ×2 | OK | 1440 e 375 | al L9 il tavolo 3D mostra 5 dadi (non 10); totale 32 (1440) e 50 (375) |
| 3 | Sotto il L6 la carta non c'è, risalendo torna | OK | 1440 e 375 | L5 nessuna carta, L6 di nuovo 3d6 |
| 4 | CD = la più alta tra CD di classe e CD incantesimi | OK | 1440 | al L9: classe 25, incantesimi 27, carta 27 |
| 5 | Flense: dettaglio e finestra dadi | OK | 1440 e 375, it e en | «1d4 sanguinamento persistente (solo su colpo critico) — solo creature viventi»; il pulsante «Danno» tira 2d6; pulsante del persistente con la nota |
| 6 | Ray of Corruption 7°: due pulsanti | OK | 1440 e 375, it e en | fallimento 2d12, fallimento critico 4d12 (acido persistente) |
| 7 | Enervation, Reblooded, Over the Coals: solo il persistente | OK | 1440 (it); en per Enervation | tre pulsanti, nessun «Danno»: Enervation r4 2d8/4d8/4d8, Reblooded 1d6/2d6/3d6, Over the Coals (L9) 3d8/6d8/6d8 |
| 8 | Incarnate Wild Rose | OK | 1440 e 375 | «Danno» 3d12 perforante; persistente 2d6 veleno a parte, con la nota |
| 9 | Weaponize Secret L9 | OK | 1440 | «Danno» 9d6 mentale; persistente 1d6+1 sul fallimento critico |
| 10 | Blazing Blade 2° e 4° | OK | 1440 | rango 2 nessun pulsante, rango 4 «1d6 spirituale persistente (solo su colpo critico)» |
| 11 | Weight of the World | OK | 1440 e 375 | r5 «2d12 contundente + 1d12 sanguinamento persistente», r7 «3d12 + 2d12» |
| 12 | 375 px: pulsante e nota dentro la griglia | OK | 375 | `img/qa-lotti-d2/d5-375-it-flense.png`; nessun overflow orizzontale |
| 13 | Drago adulto: Arma a Soffio con CD e metri | OK | 1440 e 375 it | «15d6 danni da fuoco in un cono di 15 m (tiro salvezza base di Riflessi CD 36)» (50 ft = 15 m nel dato) |
| 14 | Ghoul e Ghast: Fetore lungo e Paralisi | OK | 1440 it | Ghast: Fetore lungo (3 m, Tempra CD 16, Nauseata 1 …) e Paralisi; Ghoul: Paralisi (CD 15, non elfi) |
| 15 | Golem: Antimagia del Golem | OK (con nota) | 1440 e 375 it; en | Iron Golem e Clay Golem: «Danneggiato dall'acido (6d10 senza tipo, …); curato dal fuoco …; rallentato dall'elettricità». Il «'Zombie' Flesh Golem» ha il nome della capacità tradotto ma il corpo in inglese (schema diverso, come da regola «se lo schema non combacia resta inglese») |
| 16 | Cultista o Assassino: Attacco Furtivo e Schivata Agile | OK (con nota) | 1440 it | Assassin (NPC Core): «Schivata Agile» e «Attacco Furtivo» con il corpo in italiano. Drow Rogue e Wererat: nome tradotto, corpo di Schivata Agile ancora in inglese (innesco con parole diverse). Il «Cultist» cercato non ha le due capacità |
| 17 | Dadi cliccabili nei testi tradotti | OK | 1440 e 375, it e en | pulsanti `.gm-dice-link` (3d6, 15d6, 6d10…); il clic su 6d10 dell'Iron Golem apre il tavolo «Iron Golem: Antimagia del Golem – 6d10» col totale |
| 18 | Summon Animal rango 1: selezionabili, ≤12 grigie, «…e altre N…» | OK | 1440 e 375, it e en | Stregone L1: 36 selezionabili, 12 righe grigie «Non disponibile: serve Evoca Animale di rango 2», poi «…e altre 331 creature non ancora evocabili…» e «…e altre 4 creature con livello troppo alto…»; a 375 il testo va a capo (`d7-r1-375-it-fondo.png`) |
| 19 | Ricerca: trova la bloccata oltre la 12ª, i conteggi seguono | OK | 1440 e 375 | «Viper» → Vipera Gigante (Liv. 2, serve rango 3), oltre il taglio senza ricerca, e «…e altre 1…»; «Giant» → 5 selezionabili, 12 grigie, «…e altre 57…»; «Dire» → 0 grigie, «…e altre 2…» |
| 20 | Rango 10: nessuna grigia, resta «livello troppo alto» | OK | 1440 e 375 | 379 selezionabili, 0 grigie, «…e altre 4 creature con livello troppo alto per questo incantesimo». Il rango si sceglie nel menù del selettore (la riga della scheda apre a rango 1) |
| 21 | Portata sulla carta dei Colpi; Jotun's Battle Stance; Jotun's Heart; a distanza solo gittata | OK | 1440, 375, it e en | Jotunborn (Grande, portata base 1,5 m): L12 pugno/spada 1,5 m, Glaive 3 m; postura accesa: Spadone 3 m, Spada Corta 1,5 m, Glaive 3 m. L17 con Jotun's Heart: 3 m (Glaive 4,5 m), con postura 4,5 m (Glaive 6 m). Arco Lungo: solo «Incremento di gittata 30 m (max 180 m)» (en: «Reach 5 ft», «Range increment 100 ft») |
| 22 | Tengu Weapon Familiarity: la spada esercitata alza l'attacco al L3; senza spade la riga non c'è | OK | 1440, 375, en | Mago L3 Tengu: Spada Lunga +0 → +5 dopo aver scelto la spada nel pannello situazionale («Familiarità con le Armi Tengu (spada esercitata)»); senza spade la riga non compare. A 375 il pannello sta nella tab Difesa |
| 23 | Munizione caricata | OK | 1440, 375, en | Pistola: «Nessuna / Proiettile Risvegliato d'Argento (×10) / Munizioni Spettrali (×10)»; Arco e Fionda: solo le Munizioni Spettrali. Scelta la Awakened: chip «Argento» sulla carta; Ghost sull'arco: chip «Tocco Spettrale». Munizione tolta: «Nessuna (la munizione scelta non è più nell'inventario)» |
| 24 | Signature Weapon: una riga per ogni arma; arma tolta → «Nessuna arma designata» | OK | 1440, 375, en | 8 armi = 8 righe, le tre Spade Lunghe separate. Tolto l'oggetto scelto (dal salvataggio, non dal pulsante Rimuovi): «Nessuna arma designata» (en «No weapon designated»). A 375 la scelta è un modale con le stesse righe |
| 25 | Aristocratic Arms (Chelaxian Scion) | OK (con anomalia) | 1440, 375, en | Due selettori: il secondo si abilita solo dopo una prima scelta marziale/semplice della lista della casata (Jeggare: Spada Lunga sì; Falcata avanzata no; Spadone non in lista no). Falcata designata +21 (categoria inferiore: marziale, Guerriero esperto), copia non designata +19; specializzazione critica solo sulla designata. Con un Mago (non esperto) nessuna specializzazione critica. Anomalia: vedi N1 |
| 26 | Shield Augmentation | OK | 1440, 375, en | Nella scheda dell'oggetto: select «Scudo con questo aumento» + due tratti; con «Vigorosa» il Colpo di Scudo prende solo quello (regola: forceful/backswing da soli), con «Sgambetto» + «Spinta» prende entrambi. Funziona solo con l'oggetto «Indossato» (vedi N6) |
| 27 | Frasi nuove | OK (con note) | it e en | «Nessuna arma designata», «Scudo con questo aumento:», «Munizione caricata», «Portata 1,5 m» a schermo; note nella sezione frasi |
| 28 | Critico 2d8+x: 2 dadi sul tavolo, totale (somma+x)×2, riga «(2d8+x) ×2 = …» | OK | 1440, 375, en | +1 Striking Longsword: «(2d8+7) ×2 = 36»; sul tavolo 2 dadi (`d9-crit-1440-it-crit-spada.png`) |
| 29 | Triplo ×3; letale/fatale con il dado extra in coda | OK | 1440, 375, en | «(2d8+7) ×3 = 57»; Arco (Letale d10) «(1d8+2) ×2 + 1d10 = 15»; Pistola (Fatale d8) «(1d8+2) ×2 + 1d8 = 25»; il risultato del fatale compare dopo circa 6 secondi (3,5 non bastavano) |
| 30 | Altri tiri: impulso, incantesimo, attivazione oggetto (fall. critico), Soffio, Schegge, Barbaro | OK | 1440 e 375 (en per l'arma) | Impulso «(2d6) ×2 = 8»; Flense «(2d6) ×2 = 10»; Piede Esplosivo «(4d6) ×2 = 34»; Soffio del Draghetto «(3d4) ×2 = 20»; Schegge Mentali (riga 2); Esplosione Elementale del Barbaro «(18d8) ×2 = 152» |
| 31 | 375 px: il dettaglio resta nel pannello | OK | 375 | overflow del pannello 0 px in tutti i tiri; `d9-crit-375-it-crit-arco-letale.png` |
| 32 | Tiro condiviso nella sessione GM | non verificato (login) | – | la sessione remota richiede l'accesso con Google |

## Tabella di avanzamento («righe fatte / mancanti»)
| Dopo la riga | Fatte | Mancanti | Gruppo appena chiuso |
|---|---|---|---|
| 8 | 8 | 24 | D4 (1-4) e D5 fino a Incarnate Wild Rose |
| 16 | 16 | 16 | D5 e D6 (13-16) |
| 24 | 24 | 8 | D6, D7, D8 fino a Signature Weapon |
| 32 | 31 + 1 non verificata | 0 | D8 (25-27) e fix dei critici |

## Frasi italiane da rileggere (riga 27)
Lette a schermo: «Nessuna arma designata», «Scudo con questo aumento:» (con i due punti), «Munizione caricata», «Nessuna (la munizione scelta non è più nell'inventario)», «Portata 1,5 m», «Arma selezionata (prima)» e «Arma selezionata (seconda, dalla lista della tua casata)». In inglese: «No weapon designated», «Loaded ammunition», «Reach 5 ft», «Select… / Not Selected».
Rilievi di lingua: 
- il nome dell'oggetto è «Potenziamento dello Scudo» ma l'etichetta dice «Scudo con questo **aumento**»: i due termini convivono;
- sulla carta del Colpo la casella è «Posizione di Battaglia di Jotun», mentre il talento si chiama «Posizione da Battaglia del Jotun» (`feats.it.json`);
- «…e altre 1 creature non ancora evocabili» (un solo elemento: «un'altra creatura»); in inglese «…and 1 more creatures»;
- i nomi dei talenti «Arma Caratteristica», «Armi Aristocratiche» e «Familiarità con le Armi Tengu» sono quelli dei dizionari attuali.

## Anomalie fuori lista (non indagate)
- **N1 (media)**: la scelta della casata della Dedica «Chelaxian Scion» mostra tutte le otto voci come «Label» (select desktop e righe del modale mobile; anche in inglese). Il valore interno è corretto (`charthagnion`…`thrune`), ma l'utente non può distinguere le casate, quindi non può scegliere quella giusta per Aristocratic Arms. Le etichette Foundry sono chiavi `PF2E.SpecificRule.ChelaxianScion.NobleHouse.*.Label` non risolte.
- N2 (bassa): in italiano, tra i modificatori opzionali di un tiro compare «+1 Blood Magic» (non tradotto), accanto a «+1 Potenza Stregonesca (solo se: Spell Slot)» (anche «Spell Slot» resta inglese).
- N3 (bassa): «Versatile s» nei select dei tratti dello Shield Augmentation (anche in italiano).
- N4 (bassa): Mago L9 con Mind Smith: la CD incantesimo in testata è 27, la riga di dettaglio nella tab Incantesimi dice «CD incantesimo 25 / Esperto». La carta usa 27. Non indagato.
- N5 (cosmetica): finestra dadi degli incantesimi di focalizzazione (Sui Carboni Ardenti, Armare il Segreto): il mio filtro dei pulsanti ha trovato una voce senza testo né titolo; non verificato a occhio.
- N6 (cosmetica): l'oggetto «Potenziamento dello Scudo» ha di default la posizione «Pronto»; indossarlo è necessario perché i tratti arrivino al Colpo di Scudo, senza alcun avviso (come da test `shieldAugmentation.test.ts`, che lo richiede).
- N7 (cosmetica): il risultato di un tiro di danno fatale (pistola) compare dopo circa 6 secondi; a 3,5 secondi il pannello mostrava ancora il totale parziale senza la riga «(…) ×2 + 1d8 = …».

## Non verificato
- Riga 32 (login). Il pulsante Rimuovi delle armi/munizioni non è stato usato: la rimozione è stata simulata togliendo la voce dal salvataggio e ricaricando (stessa condizione dei dati).
- Over the Coals, Weaponize Secret, Blazing Blade, Reblooded, Enervation in inglese e a 375 px non sono stati ripetuti uno per uno (provati Flense, Ray of Corruption, Enervation a 1440 en; Flense, Rosa Selvatica, Peso del Mondo a 375).
- Aristocratic Arms a 375: provati scelta della casata, i due modali e l'abilitazione del secondo; il confronto dei bonus di attacco è solo a 1440.
- Cultista: la ricerca «cultist» non ha prodotto una creatura con Attacco Furtivo; verificato con «Assassin».
- Stampa, GM, cloud e login non toccati.

## Chiusura
Server Vite della porta 5185 fermato; Chromium chiuso a ogni script (`done()`). Screenshot tenuti solo per i controlli di layout (dodici file in `docs/report/img/qa-lotti-d2/`, nessun KO).
