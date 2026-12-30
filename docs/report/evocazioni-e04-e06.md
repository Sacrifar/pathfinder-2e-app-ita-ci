# Evocazioni E4-E6: testi delle altre evocazioni tradotti (lotti 4, 5 e 6 di 10)

## Esito

I tre lotti sono tradotti per intero: 428 voci, 137.463 caratteri inglesi diventati 154.847 caratteri italiani. Nessun testo `it` resta vuoto. I campi `en`, `name` e `creatures` sono quelli dell'estrazione, senza modifiche. Dadi, CD e annotazioni Foundry sono uguali all'inglese (controllo `verify.mjs`: 0 differenze). Il glossario non è stato toccato. Ci sono 13 termini nuovi da approvare, tutti con l'opzione consigliata già scritta nei file (tabelle per lotto).

Branch `claude/evocazioni-e04-e06` (da `origin/claude/evocazioni-n5`). Ci sono un commit di estrazione e uno di traduzione per lotto, più il merge di `origin/lavoro/migliorie-6` dopo l'unione della PR #478.

## File cambiati e comportamento

- `src/data/i18n/creatures-evoc-texts/e04.it.json`: 139 voci, 56 creature con testi.
- `src/data/i18n/creatures-evoc-texts/e05.it.json`: 142 voci, 69 creature con testi.
- `src/data/i18n/creatures-evoc-texts/e06.it.json`: 147 voci, 60 creature con testi.

I file iniziali li ha scritti `scripts/extract-mc-texts.mjs`. A schermo cambiano le capacità di queste creature, quando l'app è in italiano:
- nell'anteprima del selettore «Evoca una creatura»;
- nella scheda della creatura evocata;
- nell'archivio dei mostri del GM, se la creatura c'è.

Non cambia nessun nome di creatura, capacità o Colpo: quelli erano già approvati in N5.

Regole di resa seguite in tutti i lotti:
- **Tiri salvezza:** sempre «su» («tiro salvezza base su Riflessi CD N»).
- **Bonus e penalità:** «bonus/penalità di circostanza/stato di +N».
- **Danni persistenti:** «danni persistenti da sanguinamento/fuoco/acido/veleno» e «danni <tipo> persistenti» per mentali, fisici e spirituali.
- **Misure:** distanze in metri (5 ft = 1,5 m), pesi in kg.
- **Condizioni:** maiuscole dove l'inglese le marca come condizione; minuscole dove sono descrittive («il valore di stupefatto», «la condizione prosciugato»). `condmin.mjs` le ha controllate e i casi sono stati verificati a mano.
- **Esiti:** minuscola dopo «Successo critico:», «Successo:», «Fallimento:» e «Fallimento critico:».
- **Effetti e azioni variabili:** «Effetto: <nome IT>» in coda; «Da 1 a 3» per le azioni variabili.

## E4: Skeletal Gladiator → Bralani

Lotto di 139 voci, 46.008 caratteri EN → 51.929 IT. È stato tradotto il 2026-12-04 dalle 20:09 alle 20:21 (ora locale; stesso giorno anche per E5 ed E6). L'estrazione è `3a7653245`, la traduzione `afeeff390`. La prima creatura del lotto è Skeletal Gladiator (livello 4): i suoi testi erano già tradotti altrove. La prima creatura con testi nuovi è Skinslough (Mutapelle); l'ultima è Bralani (livello 6).

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| redcap | berretto rosso | redcap (originale) | Wild Swing (Cultist Troop) |
| Shadefields | Campi d'Ombra (dal nome approvato «Spirito del Campo d'Ombra») | Shadefields | Site Bound (Shadefield Spirit) |
| Stupor (opzione del lamento) | Torpore | Stupore | Infrasonic Moan (Cloaker); l'altra opzione, Nausea, resta «Nausea» |

### Errori dei dati inglesi

Nel file sono resi in modo fedele, salvo dove è scritto diversamente.

| Capacità (creatura) | Errore | Proposta |
|---|---|---|
| Hypnotic Thrum | Area a linea o cono, ma il testo dice «each creature in the emanation» | «nell'area» |
| Ritual Gate (Lurker In Light) | Allineamento e componenti verbale/materiale/somatica (regole pre-Remaster) | Togliere la frase sull'allineamento; tratto concentrazione al posto delle componenti |
| Construct Armor (Animated Axe) | Il testo parla di «animated hatchet» | «ascia animata» (nel file: «accetta animata», come dice il testo) |
| Construct Armor, Hardness 8 (Dismemberment Table) | Il testo parla di «animated armor» | «tavolo da smembramento» |
| Sudden Surge (Withered) | L'innesco dice «the husk zombie's turn» | «dell'avvizzito» |
| Swipe (Valgomorus) | «A counts as two attacks»: manca «Swipe» | Resa con «Sferzata» |
| Telekinetic Storm (Pathfinder Sentinel) | «on a failure» per un Colpo (copiato dal poltergeist) | Verificare: per un Colpo vale «se colpisce» |
| Static Field | «reflex save» senza «basic», ma con danni | Verificare se è un tiro salvezza base |

### Incoerenze con nomi approvati (non toccate)

- **Sapstriker:** il Colpo Sap dell'Arboreal Sapstriker è «Sfollagente» (N5), ma è linfa d'albero; la capacità Sap è resa «Linfa».
- **Grimstalker:** Grimstalker Sap è «Linfa dell'Inseguitore Cupo», mentre la creatura resta «Grimstalker».
- **Wight Spawn:** qui è «Progenie del Wight». Nei lotti del bestiario la stessa capacità del wight vagabondo è resa «Generare Wight Vagabondo».
- **Animated Axe:** il nome è «Ascia Animata», ma il testo dice accetta (hatchet); nel testo ho scritto «accetta animata».

## E5: Carved Beast → Yeongno / The Elite Appraiser

Lotto di 142 voci, 46.160 caratteri EN → 51.730 IT, tradotto dalle 20:22 alle 20:32. L'estrazione è `09e461ae9`, la traduzione `3c7ce90c8`. La prima creatura è Carved Beast (Bestia Intagliata, livello 6); l'ultima è Yeongno / The Elite Appraiser.

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| spectral thrall / corrupted thralls | schiavo spettrale / schiavi corrotti | servo spettrale | Spectral Corruption, Pain Starvation (Specter, Poisoning Room Specter) |
| warshard | frammento di guerra (dal nome approvato «Guarigione dei Frammenti di Guerra») | warshard | Reactive Shield Arm, Warshard Healing |
| Burial Site Bound (citata) | Vincolato al Luogo di Sepoltura | Legato al Luogo di Sepoltura | Feral Possession (Vrykolakas Spawn) |
| Gloaming Arbor | in originale, come già nelle descrizioni degli oggetti | Pergolato del Crepuscolo | Warden's Protection |

### Errori dei dati inglesi

| Capacità (creatura) | Errore | Proposta |
|---|---|---|
| Electromagnetic Disruption (Living Lodestone) | «they automatically reverses polarity» (concordanza) | Al singolare, come nel file |
| Glass Armor (Glass Sentry) | Il testo parla di «sand sentry» (copiato dalla sentinella di sabbia) | «sentinella di vetro» (nel file resa fedele: «sentinella di sabbia») |
| Pain Starvation (Specter, Poisoning Room Specter) | Cambio di allineamento da legale malvagio a caotico malvagio (pre-Remaster) | Togliere la frase sull'allineamento |
| Feral Possession (Vrykolakas Spawn) | «remove curse» è il nome pre-Remaster | «Purificare Afflizione» |
| Sprinkle Pixie Dust (Shadebound Pixie Guard) | Gelo Soprannaturale dichiara «basic will save» e poi «basic Fortitude save» | Verificare quale vale (nel file ci sono tutti e due) |
| Eerie Call | «Sustain this affect» | «effect» (resa corretta) |
| Grievous Strike / Sneak Attack (Gluttondark Babau) | «It make»; «precision damage precision damage» | Rese corrette |
| Ornamental Breath (Crystal Dragon) | «reflex save» senza «basic», ma con danni | Verificare se è un tiro salvezza base |

### Incoerenze con nomi approvati (non toccate)

- **Glass Sentry:** il nome è «Sentinella di Vetro», ma i testi la chiamano sentinella di sabbia.
- **Retributive Strike:** l'abilità è «Colpo Punitivo», l'azione è «Colpo Retributivo»: due rese per lo stesso nome.
- **Shield Block:** il talento è «Blocco con lo Scudo», l'abilità è «Parata con lo Scudo». Nei testi ho usato «Blocco con lo Scudo», come da glossario.

## E6: Theletos → Ghost Monk

Lotto di 147 voci, 45.295 caratteri EN → 51.188 IT, tradotto dalle 20:32 alle 20:41. L'estrazione è `39ee0ea1a`, la traduzione `baaf90b6c`. La prima creatura è Theletos (livello 7); l'ultima è Ghost Monk (Fantasma Monaco, livello 9).

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| Serene Circle (luogo di Axis) | Cerchio Sereno (Axis resta in originale) | Circolo Sereno | Rejuvenation (Ghost Monk) |
| Laughing Gas (opzione del soffio) | Gas Esilarante | Gas della Risata | Hilarious Exhalation (Mocking Dragon (Young) e (Young, Spellcaster)) |
| Slippery Puddle (opzione del soffio) | Pozza Scivolosa | Pozzanghera Scivolosa | Hilarious Exhalation (come sopra) |
| Slowing Gas (opzione del soffio) | Gas Rallentante | Gas Rallentatore | Breath Weapon (Copper Dragon (Young) e (Young, Spellcaster)) |
| Tentacle Rend | Squarciare con i Tentacoli | Lacerazione dei Tentacoli | Rend (Afflicted Irnakurse) |
| wraithvine child | liana figlia | figlio della liana spettrale | Parasitic Rejuvenation (Wraithvine) |

### Errori dei dati inglesi

| Capacità (creatura) | Errore | Proposta |
|---|---|---|
| Burn Alive (Usher) | Ha il tratto Fuoco, ma i danni sono da freddo (il gemello del Guardian of the Faithful fa danni da fuoco) | Correggere il tratto o il tipo di danno (nel file è fedele) |
| Construct Armor, Hardness 10 (Guardian of the Faithful) | «an giant animated statue» | «a giant» (resa corretta) |
| Forge Warshard Weapon (Warshard-Empowered Levaloch) | «A creatures on the line» | Al plurale, come nel file |
| Banished from the Ground (Baykok) | «incontact» | «in contact» (resa corretta) |
| Bloody Mist (Well-Fed Dandasuka) | Tiro salvezza non marcato «basic», ma infligge danni | Verificare se è un tiro salvezza base |
| Mind Lash / Soul Scream (Afflicted Irnakurse) | «non-evil» (pre-Remaster) | Adeguare alla regola Remaster (per esempio «non sacrileghe») oppure togliere; nel file è fedele |
| Wraithvine Venom (Wraithvine) | Manca il tratto Veleno | Aggiungere il tratto |
| Sense Portal (Glurorchaes) | Cita il Piano delle Ombre, mentre l'ostiario base cita l'Ossario (Boneyard) | Verificare la fonte (nel file è fedele: Piano delle Ombre / Universo) |
| Spore Tendrils (Drakauthix PFS 3-15) | «persistent poison», senza «damage» | Resa come «danni persistenti da veleno» |
| Rejuvenation (Ghost Monk) | Cita la stanza «A8» dell'avventura | Lasciato così (è testo dell'avventura) |

### Incoerenze con nomi approvati (non toccate)

- **Heavy Aura (Deep End Sarglagon):** il gemello in t07 usa «Ingombrata», mentre qui ho usato la condizione «Sovraccarico/Sovraccarica».
- **Wraith/Spettro:** le creature Wraith restano «wraith», ma i nomi approvati delle capacità dicono «Spettro» (Progenie dello Spettro, Assorbire lo Spettro). Nei testi la creatura resta «wraith» («Progenie del Wraith» quando è il nome della creatura generata).
- **Drain Life:** il nome della capacità è «Prosciugare la Vita»; l'effetto citato in coda è «Effetto: Risucchio Vitale», come il nome IT dell'oggetto effetto.

## Correzioni dopo la revisione di #480 (2026-12-04)

I 13 termini nuovi sono stati approvati dall'utente. I soffi dei draghi di E6 sono scritti con la sola iniziale maiuscola: «Gas esilarante», «Pozza scivolosa», «Gas rallentante» (scelta del coordinatore).

- **B1, condizioni:** ogni uso di una condizione ora ha la maiuscola, concordata, anche senza valore. Esempi: «Maldestro 1», «Stupefatta 1», «la creatura Afferrata», «la condizione Prosciugato», «il valore di Spaventato». È la forma dei lotti MC approvati: «creatura Afferrata» compare 55 volte, «condizione Prosciugato» 18. Restano minuscole le parole che lì non sono condizioni: ferita/ferite, «carapace rotto», «spore invisibili», «reazioni confuse», «spettro nascosto», «abbia osservato». In E5 corretto anche «diventa Affascinato» in «Affascinata» (Eerie Call).
- **B2:** «polline di drake schioccante» (Spray Pollen).
- **B3:** «tridente +1 colpo potente» (regola unica del coordinatore per la runa nella prosa: «<arma> +N colpo potente», senza preposizione). È l'unica runa Striking nei tre file.
- **B4:** «danni extra di precisione» in Sneak Attack (E5) e Anticipatory Attack (E6).
- **Minore:** «fantasmi monaci» (Rejuvenation del Ghost Monk).
- **Esiti:** dopo «Successo:», «Fallimento:» e gli altri esiti resta la minuscola (decisione del coordinatore).

Incoerenze risolte allineando i testi ai nomi già approvati:

| Incoerenza | Scelta |
|---|---|
| Animated Axe: testo «accetta animata» | «ascia animata», come il nome approvato «Ascia Animata» |
| Glass Sentry: testo «sentinella di sabbia» | «sentinella di vetro», come il nome approvato (l'errore dei dati inglesi resta segnalato sopra) |
| Wraith Spawn: «Progenie del Wraith» nel testo | «Progenie dello Spettro» / «progenie dello spettro», come il nome approvato della capacità; la creatura wraith resta «wraith» (senza nome italiano nei dati) |
| Shield Block in Phase Blade (Skymetal Striker) | Resta «Blocco con lo Scudo»: è la reazione generica di uno scudo (talento approvato), non la capacità di una creatura («Parata con lo Scudo») |
| Retributive Strike | «Colpo Retributivo» nei 2 testi di E5 (arconte lanterna, arconte legionario): decisione del coordinatore, come in actions.it.json. Il nome della capacità nell'intestazione lo allinea la sessione di E1-E3 |
| Sap / Sapstriker | Già allineati: capacità «Linfa», Colpo «Sfollagente», creatura «percuotilinfa arboreo» |
| Grimstalker Sap | Il nome della capacità è quello approvato; la creatura resta «grimstalker» (senza nome italiano nei dati) |
| Wight Spawn («Progenie del Wight») | È il nome approvato della capacità evocata; la resa «Generare Wight Vagabondo» del bestiario è in un altro file e non l'ho toccata |
| Heavy Aura | Resta «Sovraccarico/Sovraccarica», il nome approvato della condizione; il gemello in t07 («Ingombrata») è da allineare in quel file |
| Drain Life, «Effetto: Risucchio Vitale» | Lasciato così: è la stessa resa già usata in altri 5 testi approvati |

## Comandi eseguiti

Tutti dal worktree.

| Comando | Esito |
|---|---|
| `node scripts/extract-mc-texts.mjs` (estrazione di e04, e05, e06) | 139, 142 e 147 voci |
| `node <scratchpad>/verify.mjs eNN <commit estrazione>`, per lotto | 0 vuote, 0 differenze in en/name/creature, 0 dadi o CD diversi. Restano 2 avvisi falsi: E4 Paralysis «tiro salvezza di questo tipo», E5 Capsize «DC of 25» |
| `node <scratchpad>/condmin.mjs eNN`, per lotto | Casi minuscoli tutti descrittivi, controllati a mano |
| `npx vitest --run --poolOptions.forks.maxForks=2` su creatureTextGuards, creatureChunks, creatureTextsFl, nomiDuplicati, glossarioVietati, creatureN5, creatureTextEffettiIt, per lotto | 7 file, 74 test verdi |
| `npx vitest --run -c vitest.isolated.config.ts summonTexts.orphans bestiaryTexts.orphans`, per lotto | 2 file, 3 test verdi |
| `git merge origin/lavoro/migliorie-6` (PR #478 unita) | Senza conflitti (GLOSSARIO-IT.md, extract-mc-texts.mjs) |
| `npm run test:guardie` (dopo il merge; 0 vitest già attivi) | Tutto verde in 262 s: principale 64 file, 4286 test (30 saltati); audit 12 file, 160 test; isolati 1 file, 2 test |

## Non verificato

- **Browser:** nessuna prova nel browser; le ricette sono nella sezione seguente.
- **Termini nuovi:** sono proposte da approvare.
- **Errori dei dati:** quelli segnati «verificare» non sono stati controllati sui manuali, perché non cambiano la traduzione.
- **Controlli pesanti:** suite completa, build e `tsc -b` non sono stati lanciati in locale: lo fa la CI o il coordinatore.

## Da ricontrollare nel browser

Le ricette valgono con l'app in italiano e il dev server riavviato dopo il pull (cambiano file JSON).

Per il selettore serve un personaggio di livello 20 che abbia l'incantesimo nello slot di rango 10:
- Mago per Evoca Non Morto ed Evoca Drago;
- Bardo per Evoca Entità;
- Chierico per Evoca Celestiale;
- Druido per Evoca Pianta o Fungo ed Evoca Elementale.

Passi (`SpellRow.tsx`, `SummonPickerModal.tsx`):
1. Scheda → Incantesimi → pulsante «Evoca…» nella riga dell'incantesimo. In alternativa: scheda «Compagni» → «+ Aggiungi evocazione», poi «Incantesimo» e «Rango» 10.
2. Nel campo «Cerca per nome» scrivere il nome della creatura.
3. Cliccare la riga: l'anteprima a destra mostra le capacità.

### E4

1. **Evoca Entità, rango 10: «Cloaker»** (livello 5). Nell'anteprima, Lamento Infrasonico (Infrasonic Moan) comincia con «(Uditivo, Emozione, Mentale) Il cloaker emette un lamento infrasonico che ha uno degli effetti seguenti.» e propone l'opzione «Torpore». Shadow Shift dice «I cloaker sono Occultati nella luce fioca anche per le creature con visione in penombra e scurovisione.»
2. **Evoca Non Morto, rango 10: «Spirito del Campo d'Ombra»** (livello 5). Legato al Luogo (Site Bound) comincia con «Lo spirito del Campo d'Ombra è legato ai Campi d'Ombra.». Corrupting Gaze finisce con «Una creatura che fallisce il tiro salvezza è anche Stupefatta 1 per 1 minuto.»
3. **Evoca Non Morto, rango 10: «Mutapelle»** (Skinslough, livello 4). Sloughing Sickness contiene «Tiro salvezza su Tempra CD 18 Stadio 1 portatore senza effetti negativi (1 ora)». Nessun «tiro salvezza di Tempra».
4. **Evoca Celestiale, rango 10: «Bralani»** (livello 6). Whirlwind Blast dice «(Aria, Divino) Il bralani genera una linea di 6 m di vento abrasivo che infligge 7d6 danni contundenti (tiro salvezza base su Riflessi CD 24).». Wind Form dice «Un bralani vola alla sua piena Velocità in Forma di Vapore.»

### E5

1. **Evoca Non Morto, rango 10: «Spettro»** (Specter, livello 7). Corruzione Spettrale (Spectral Corruption) comincia con «(Maledizione, Divino, Incapacitazione, Mentale) Lo spettro effettua un Colpo di tocco vile.» e contiene «tiro salvezza su Volontà CD 24». Sunlight Powerlessness dice «Uno spettro colto dalla luce solare è Maldestro 2 e Rallentato 2 finché resta alla luce del sole.»
2. **Evoca Elementale, rango 10: «Sentinella di Vetro»** (livello 6). Armatura di Vetro (Glass Armor) comincia con «Quando la sentinella di vetro subisce danni da fuoco o da elettricità». I dati inglesi dicono «sand sentry», ma il testo italiano usa «vetro», come il nome approvato (vedi gli errori di E5; ricetta corretta dopo il QA n240).
3. **Evoca Drago, rango 10: «Drago di Cristallo (Giovane, Incantatore)»** (livello 7). Soffio Ornamentale (Ornamental Breath) dice «(Primordiale) Il drago esala un torrente di rocce e minerali frantumati in un cono di 9 m che infligge 7d6 danni perforanti (tiro salvezza su Riflessi CD 25).». La riga senza «Incantatore» mostra lo stesso testo.
4. **Evoca Pianta o Fungo, rango 10: «Bestia Intagliata»** (livello 6). Dig In comincia con «La bestia intagliata affonda le radici nel terreno per proteggersi meglio e fare presa.». Top-Heavy contiene «La CD di qualsiasi tentativo di far cadere Prona la bestia intagliata è ridotta di 5».

### E6

1. **Evoca Non Morto, rango 10: «Nervo Scoperto»** (Raw Nerve, livello 8). Sovraccarico Sinaptico dice «(Incapacitazione, Mentale, Occulto) Il nervo scoperto rilascia una scarica di energia mentale in un cono di 9 m, infliggendo 4d12 danni mentali a ogni creatura nel cono (tiro salvezza su Volontà CD 23).» e poi «Fallimento critico: la creatura subisce danni doppi ed è Stordita 2.»
2. **Evoca Non Morto, rango 10: «Baykok»** (livello 9). Bandito dal Suolo dice «Un baykok non può toccare volontariamente superfici di terra o di roccia. Se è costretto a entrare in contatto con una superficie del genere, diventa Infiacchito 2 finché resta in contatto.»
3. **Evoca Entità, rango 10: «Galvo»** (livello 9). Campo Elettrico dice «(Aura, Elettricità) 1,5 m. 1d12 danni da elettricità (tiro salvezza base su Riflessi CD 26)».
4. **Evoca Pianta o Fungo, rango 10: «Drakauthix»** (livello 9). Tirare a Sé (Reel In) dice «Il drakauthix trascina di 4,5 m più vicino a sé tutte le creature che ha Afferrato.». Viticci di Spore finisce con «subisce una penalità di circostanza di –4 a questo tiro salvezza.». La riga «Drakauthix (PFS 3-15)» mostra le stesse frasi; Spore Oscuranti dice «almeno 15 danni taglienti» invece di 10.
5. **Evoca Pianta o Fungo, rango 10: «Drake Schioccante»** (Snapdrake, livello 8). Impennata di Velocità dice «(Movimento) Frequenza 3 volte al giorno Effetto Il drake schioccante si sposta fino al doppio della sua Velocità.»

## Decisioni richieste

- Approvare i 13 termini nuovi (3 in E4, 4 in E5, 6 in E6), o indicare l'alternativa.
- Decidere se correggere gli errori dei dati con le errata.
