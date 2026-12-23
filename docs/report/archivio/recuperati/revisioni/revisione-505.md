# Revisione #505: tranche 2, lotti l40-l42 dei testi delle creature (claude/tranche2-l40-l42)

Ultimo commit `6597a11ec`. Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l40-l42.it.json`, 171 + 146 + 160 = 477 voci);
- `effectNamesIt.ts`, con 9 voci;
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r505/`, nello scratchpad.

- **Campione di fedeltà: 30 voci,** una ogni 16 per lotto, più le voci delle scelte del delegato (l40 #51, #146-151, #160, #168-170; l41 #0-4, #35; l42 #3, #12, #43, #47, #100, #133, #140).
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`: bleed (conteggio di «persistent»), Requisiti/Prerequisiti, rango/livello, status, Fetore, Gauntlight, Borsa, Raggio/Morso, abilità inglesi, Conoscenza, hora;
  - luoghi, cercando le parole maiuscole uguali in inglese e in italiano;
  - incantesimi e oggetti citati, confrontati con `spells.it.json`, `actions.it.json` ed `equipment` su `origin/lavoro/migliorie-6`.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievi

### B1: «hora» con e senza elisione
Nei tre lotti lo stesso nome compare in due forme:
- **con elisione:** «L'hora» (2), «l'hora» (1), «dell'hora» (2), «Un'hora» (2), «un'hora» (1);
- **senza elisione:** «La hora» (2), «la hora» (1), «della hora» (1).

Le forme senza elisione sono in l41 (#2 e #4, Summer's Salvation). La stessa capacità in l40 #170 dice invece «L'hora dell'estate».

**Correzione:** «l'hora / dell'hora» ovunque. È la forma più frequente, e l'h muta si elide come in «l'hotel».

## Scelte del delegato: giuste
- **Drain Life = «Risucchio Vitale»** in l40 #51. Lì è un incantesimo nella lista che attiva Bloodline Magic, insieme a Legare Non Morti, Falsa Vitalità, Danno e Cadavere Parlante. Va bene:
  - `spells.it.json` ha «Drain Life»: «Risucchio Vitale»;
  - il glossario (riga n240) dice che l'incantesimo di focalizzazione resta «Risucchio Vitale», mentre la capacità delle creature è «Prosciugare la Vita»;
  - la segnalazione di `controlla.mjs` è un falso positivo.
- **Summer Hora = «hora dell'estate»:** uniforme in l40 #168-170 e l41 #0-4, con «Salvezza dell'Estate» e «regina hora dell'estate / dell'inverno». Nessuna «hora estiva» rimasta. L'app non aveva una forma precedente.
- **«componente di focalizzazione»** (l42 #133) va bene: segue la regola di «focus = focalizzazione». In `feats.it.json` convivono ancora due «componente focus» e uno «di focalizzazione»: si possono allineare fuori lotto, facoltativo.

## Richieste del coordinatore: rispettate
- **Luoghi:**
  - tradotti Cicatrice Magica (come in `equipment-combat.it.json`), Culla di Quarzo, Bosco Axan e Mammut Ardenti (come in `equipment`, «Metuak dei Mammut Ardenti»);
  - le parole maiuscole uguali nelle due lingue sono PNG, divinità e organizzazioni: Ashen Swale (creatura), Iron Taviah, Graveclaw (la congrega), Bristlebane, Brigh, Shumfallow, Sludgespine, Powderkeg Punk, Graylok, Venexus, Metuak, Xeleria e simili.
  - Nessun luogo inglese è rimasto nel testo italiano.
- **Rango:** tutti gli incantesimi dicono «rango» (l40 #13, #51, #150, #151; l41 #0, #16; l42 #3, #157). Restano «livello» solo le creature e gli oggetti (l40 #128, l41 #91, l42 #89, #125, #150).
- **Purificare Afflizione:** non citato; nessun «Rimuovere Maledizione».
- **Bleed:** in tutte le voci con «bleed», il numero di «persistent» in inglese corrisponde a quello di «persistenti» in italiano (l40 #85 compreso: due persistenti e un «1d6 danni da sanguinamento aggiuntivi»).
- **Requisiti:** sempre al plurale, nessun «Requisito»; nessun «Prerequisites» nell'inglese.
- **Guardia della #500:** 0 Esibizione, 0 Intimidazione, 0 «Conoscenza della X».
  - Le «Conoscenza» sono «Conoscenza (Ingegneria)» (l41 #35), «prove di Conoscenza» (l41 #3) e «Ricordare Conoscenza» (l42 #47, la forma dell'app, 302 volte).
  - L'unico «Arcana» è «Cascata Arcana» (l40 #146), il nome della posizione del Magus, già in app.
- **Incantesimi legacy con il nome Remaster**, tutti uguali a `spells.it.json`:
  - ray of frost = Morso Gelido (l40 #149);
  - restore senses = Corpo Sano (l41 #2);
  - dimension door = Trasferire (l42 #3);
  - stoneskin = Resilienza della Montagna (l42 #43).
- **Oggetti legacy con il nome Remaster:**
  - Tanglefoot Bag = Bomba di Colla (l41 #79);
  - Smokestick = Palla di Fumo (l42 #100);
  - Everburning Torch = Cristallo Sempreluce.
- **Altre forme cercate, nessuna presente:** Fetore, Gauntlight, Luce del Guanto, Borsa, status.
- **PNG titolati:** «il Gilded Gunner» (l41 #113) e «il Leadsmith» (l42 #46-47) restano in originale, come Stag Lord e Vanish Man. Le varianti traducono il ruolo (l'assassino ha per intestazione «Gilded Gunner Assassin»).
- **Le 9 voci di `effectNamesIt.ts`:**
  - 7 coincidono con il nome della capacità già in app: Vomitare Catrame, Disperazione, Resistenza Runica, Assorbimento di Elettricità, Alimentato dal Fulmine, Tracannare, più Manipolare la Fortuna.
  - Nymph Queen's Inspiration non ha una capacità omonima (la capacità si chiama Inspiration).
  - Manipulate Luck (Bad) e la variante «- Drusilla (Good)» seguono la riga l04-l06 del glossario («Manipolare la Fortuna (Buona) / (Cattiva)»).
  - Il blocco è commentato e separato dagli altri; nessuna chiave doppia nel file.
  - Parole Guida (l40 #90) e Frustata di Coda (l40 #100) non hanno una voce: non c'è una capacità con quel nome inglese in app, e il report del delegato dà verdi le guardie.

## Nomi proposti e dubbi: cosa non va
Le 88 proposte vanno bene. Seguono le regole del glossario:
- Clockwork X = X a orologeria;
- Hag = megera X;
- -were = mannaro/a;
- Wraith e drake restano;
- shamblers = barcollanti;
- Desert Drake = drake del deserto, come il nome già in app.

Sui dubbi:
1. **«Colpitore Terrificante»** è il nome che l'app dà al talento del Ladro Dread Striker (`classFeatureNamesIt`), quindi va bene. **«Parata con lo Scudo»** va invece corretto in «Blocco con lo Scudo» (GLOSSARIO:352, nome in app). È un seguito fuori lotto.
2. **Smog Wraith Spawn** (nameIt «Progenie dello Spettro di Smog»): è il nameIt a essere fuori regola, perché il glossario (riga 303) dice che Wraith resta e «Spettro» è specter. **Seguito fuori lotto:** «Progenie del Wraith dello Smog». «Armi Modulari» è il nome già in app; si può lasciare.
3. **Galloni in litri:** 19 e 380 l vanno bene.
4. **Velocizzato:** è il nome della condizione in app.
5. **Errori della fonte corretti:** va bene.
6. **«tiratore» / «pistolero»:** va bene.

**Nota, non un rilievo:** la riga «Tranche 2 l01-l03» del glossario dice ancora «dimension door (incantesimo pre-Remaster) = Porta Dimensionale», e l03 la usa in una voce. Gli altri lotti (l01, l02, l04, l09 e questa PR) usano «Trasferire», come chiede ora la regola del nome Remaster. Conviene correggere la riga del glossario e quella voce di l03 nel giro di allineamento.

## Campione: fedeltà
Le 30 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (150, 30, 18, 9, 4,5, 3 e 1,5 m; 1 miglio = 1,5 km).

Sono corretti anche:
- tiri salvezza «su …»;
- condizioni maiuscole e accordate: Prosciugata, Prona/Prone, Impreparato/a, Afferrate, Trattenuta, Occultato, Confusa, Stordito, Maldestro, Nauseate, Stupefatta;
- azioni: Spingere, Seguire Tracce, Cercare, Fintare, Muoversi, Scalare, Disabilitare un Dispositivo, Demoralizzare con «Intimidire»;
- Colpo Magico e Colpo Tonante.

## Ricontrollo (04325a18d, riga del glossario): 0 alte, 0 medie, 1 bassa
Il commit aggiunge solo la riga «Tranche 2 l40-l42» in `GLOSSARIO-IT.md:170`. Contiene:
- gli 88 nomi;
- i luoghi;
- i Colpi e gli oggetti;
- le rese pre-Remaster;
- Drain Life;
- i 9 effetti.

Tutto coincide con i testi e con il report.

- **B2, la riga si contraddice su Burning Mammoth.**
  - La riga dice «PNG, organizzazioni, bande e clan in originale», ma il clan Burning Mammoth è tradotto «Mammut Ardenti» nei testi (l40 #17-24, #115-118) e in `equipment` («Metuak dei Mammut Ardenti»).
  - Nel glossario «Mammut Ardenti» non compare.
  - **Correzione:** aggiungere ai luoghi una voce come «Burning Mammoths (il clan) = **Mammut Ardenti**, come in equipment».
- **Nota:** «dimension door accanto a Translocate = Trasferire» non scioglie il contrasto con la riga l01-l03 («dimension door = Porta Dimensionale»). L'allineamento resta per il giro dedicato.
- **Unione:**
  - con `lavoro/migliorie-6`, `git merge-tree` non dà conflitti;
  - **con la #504 (`tranche2-l37-l39`) c'è 1 conflitto in `docs/GLOSSARIO-IT.md`**, perché le due righe «Tranche 2 …» sono nello stesso punto. Si risolve tenendo tutte e due le righe.
- **B1 (hora con e senza elisione) non è toccata da questo commit:** resta da correggere.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (338 s).
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 440 voci fuori dal campione le ho controllate solo con i pattern e gli script.
