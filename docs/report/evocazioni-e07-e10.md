# Evocazioni E7-E10: testi delle altre evocazioni tradotti (lotti 7, 8, 9 e 10 di 10)

## Esito

I quattro lotti sono tradotti per intero: 563 voci, 182.166 caratteri inglesi diventati 206.227 caratteri italiani. Nessun testo `it` resta vuoto. I campi `en`, `name` e `creatures` sono quelli dell'estrazione, senza modifiche. Il controllo `check.cjs` (scratchpad) trova 0 problemi in ogni lotto: dadi, CD e annotazioni sono uguali all'inglese, non ci sono unità inglesi né forme vietate. Le forme vietate controllate sono «tiro salvezza di», «di status», «prova secca», «danni acidi», «gelo», «convocato» e simili. Il glossario non è stato toccato. I 30 termini nuovi proposti (9 in E7, 8 in E8, 7 in E9, 6 in E10) sono stati approvati dall'utente nella revisione #482. Dopo la revisione ne restano 29 davvero nuovi, perché Throw Rock è tornato al nome già approvato (sezione E9).

Correzioni della revisione #482, sulla stessa PR:
- «Tiro salvezza tiro salvezza» ridotto a «Tiro salvezza su» in 5 voci di E10;
- runa Striking nella forma unica «<arma> +N colpo potente» in 4 voci;
- Throw Rock = «Lancio di Roccia»;
- «capacità Fiuto» con la maiuscola in E7.

Il dettaglio è nelle sezioni dei lotti.

Branch `claude/evocazioni-e07-e10` (da `origin/claude/evocazioni-n5`, con `origin/lavoro/migliorie-6` unito). C'è un commit per lotto:

| Lotto | Commit |
|---|---|
| E7 | `e141fb995` |
| E8 | `204234464` |
| E9 | `2194936ac` |
| E10 | `ad916bf26` |

Il commit di E9 corregge anche «prova secca» in «prova semplice» in due voci di E7 ed E8. «Prova semplice» è la resa dei testi delle creature (glossario creature, riga 333).

## File cambiati e comportamento

| File | Voci | Creature |
|---|---|---|
| `src/data/i18n/creatures-evoc-texts/e07.it.json` | 141 | 61 |
| `src/data/i18n/creatures-evoc-texts/e08.it.json` | 146 | 62 |
| `src/data/i18n/creatures-evoc-texts/e09.it.json` (nuovo) | 129 | 46 |
| `src/data/i18n/creatures-evoc-texts/e10.it.json` (nuovo) | 147 | 51 |
- `docs/report/evocazioni-e07-e10.md`: questo report.

I file iniziali li ha scritti `scripts/extract-mc-texts.mjs` (`--set evocazioni --min-level -1 --max-level 15 --first 1 --parts 10 --part N`). Per E10 l'estrazione è stata lanciata con `--expect-first angoyang`, e la prima creatura era quella attesa. Quando l'app è in italiano, a schermo cambiano le capacità di queste creature:
- nell'anteprima del selettore «Evoca una creatura»;
- nella scheda della creatura evocata;
- nell'archivio dei mostri del GM, se la creatura c'è.

Non cambia nessun nome di creatura, capacità o Colpo: quelli erano già approvati in N5.

Regole di resa seguite in tutti i lotti:
- **Tiri salvezza:** sempre «su» («tiro salvezza base su Riflessi CD N»). Nei blocchi di malattie e veleni la forma è «Tiro salvezza su Tempra CD N», anche dove l'inglese ripete l'etichetta. Correzione della revisione: 5 voci di E10 (#12, #29, #60, #69, #100) avevano «Tiro salvezza tiro salvezza»; ora sono nella forma semplice e nei quattro file non ci sono altri doppioni.
- **Controbilanciare:** counteract = «controbilanciare», con «prova / rango / modificatore di controbilanciamento».
- **Bonus e penalità:** «bonus/penalità di circostanza/di stato di +N».
- **Prova semplice:** flat check = «prova semplice».
- **Danni persistenti:** «danni persistenti da fuoco/sanguinamento», altrimenti «danni <tipo> persistenti».
- **Condizioni:** maiuscole dove l'inglese le marca come condizione, minuscole dove l'inglese le scrive minuscole o sono descrittive.
- **Esiti:** minuscola dopo «Successo critico:», «Successo:», «Fallimento:» e «Fallimento critico:».
- **Misure:** distanze in metri (5 ft = 1,5 m; 1 mile = 1,5 km).
- **Rune, nomi legacy, abbreviazioni:** rune come nei lotti T e N («runa di proprietà tocco spettrale»). La runa Striking ha la forma unica «<arma> +N colpo potente», con le rune di proprietà dopo e senza «con/di/a/del». Correzione della revisione in 4 voci:
  - E7 #125: «lancia +1 colpo potente sacra»;
  - E9 #59: «arma +2 colpo potente sacra»;
  - E10 #56: «arma +2 colpo potente superiore infuocata superiore»;
  - E10 #133: «runa per armi +1 colpo potente». Nomi legacy di incantesimi resi col nome attuale dove il testo li cita come regola (vedi errori). «Effetto: <nome IT>» in coda, «Da 1 a 3» per le azioni variabili.

## E7: Honor Guard → Sootsoldiers

Lotto di 141 voci, 45.206 caratteri EN → 51.476 IT. È stato tradotto il 2026-12-04 dalle 20:10 alle 20:22 (ora locale; stesso giorno anche per gli altri lotti). La prima creatura del lotto, Honor Guard (livello 9), ha già i testi tradotti altrove. La prima creatura con testi nuovi è Magical Forge (Forgia Magica); l'ultima è Sootsoldiers (Soldati di Fuliggine, livello 10).

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| slaver demon | demone schiavista | demone negriero | Kalavakus (#102-104) |
| Flower Headbutt | Testata Floreale | Testata del Fiore | Counteflora (#86) |
| dimensional anchor (effetto) | ancora dimensionale | vincolo dimensionale | #60 |
| Frost / Paralyzing Gas (modi del soffio) | Brina / Gas paralizzante | Gelo / Gas Paralizzante | Breath Weapon del drago d'argento giovane (#130) |
| HP Threshold (truppe) | soglia di PF | soglia dei Punti Ferita | Wight Battalion (#137) |
| Damage Reduction | Riduzione dei danni | Riduzione del danno | Shield Archon (#128) |
| charged with grief | carico di dolore | carico di afflizione | Asp of Grief (#55-56) |
| seven primary sins | sette peccati principali | sette peccati capitali | Sinswarm (#26) |
| dragonmist | nebbia di drago (dal nome della capacità) | — | Cloud Dragon (#80) |

### Errori dei dati inglesi

Nel file sono resi in modo fedele, salvo dove è scritto diversamente.

| Capacità (creatura) | Errore | Resa / proposta |
|---|---|---|
| Construct Armor, Hardness 8 (Magical Forge, #1) | Testo della fornace animata («the furnace»), CA 24 | Tradotto come scritto; verificare la fonte |
| Engulf (Swarm Form) (Nanoshard Swarm, #6) | «Escape» senza CD; il manuale (Rage of Elements) dà CD 27 | «Fuggire CD 27» |
| Nome #13 | «Always Ready for a Scufe» (Scuffle) | Nome non toccato |
| Sinful Bite (#29) | Etichetta dell'effetto in mezzo all'elenco degli effetti | Ordine lasciato |
| Phantom Mount (#72) | «Unlike phantom steed» (nome legacy) | «a differenza di Cavalcatura Meravigliosa» |
| Shrieking Scream (#78) | «can't use Frightening Scream again» | Nome della capacità, «Urlo Stridente» |
| Radiate Cold (#121) | «Immobilized (Escape)» senza CD; «their its turn» | «Immobilizzata (Fuggire)», «fino alla fine del suo turno» |
| Courageous Switch (#129) | «Dimension Door» (legacy; l'innato è Translocate) | «Trasferire» |
| Misaligned Gears (Broken Centurion, #62) | Il testo parla dello «spiral centurion» | Lasciato |
| Line 100 e #2 E8 | Mia resa iniziale «prova secca» | Corretta in «prova semplice» |

### Incoerenze: come le ho risolte (revisione #482)

- **#24 Eldritch Interference:** allineato al nome approvato «Interferenza Arcana» (`creatures-bestiary-texts/lotto-2`). Il gemello del bestiario che dice «interferenza misteriosa» non è un mio file.
- **Swarm Form / Engulf:** allineati al nome della capacità «Forma Sciamante» (lotto-1) e al glossario, riga 241 (Engulf = «Inglobare», mai «Inghiottire»). Fuori dai miei file restano due cose da segnalare al coordinatore:
  - il nome «Engulf (Swarm Form)» = «Inghiottire (forma di sciame)» in lotto-2 contraddice il glossario;
  - in `spells.it.json` l'incantesimo Swarm Form è «Forma di Sciame».
- **#128 Retributive Strike (E7) e #83 (E10):** «Colpo Retributivo» ovunque, per decisione del coordinatore riportata nel glossario (revisione #482). Prima entrambe le voci dicevano «Colpo Punitivo».
- **#26 Sin Scent:** «fiutare» e «capacità Fiuto», col nome con la maiuscola (glossario, riga 340: Scent come senso = Fiuto; l'abilità si chiama «Fiuto del Peccato»).

## E8: Sootsoldiers (The Radiant Host) → Llorona

Lotto di 146 voci, 47.173 caratteri EN → 52.946 IT, tradotto dalle 20:24 alle 20:34. La prima creatura è Sootsoldiers (The Radiant Host) (Soldati di Fuliggine (La Schiera Radiosa), livello 10); l'ultima è Llorona (livello 12).

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| Lord of Fire | Signore del Fuoco | Signore delle Fiamme | Flames of Taargick |
| Lambent King | Re Lambente (Atreia) | Re Splendente | Flames of Taargick |
| echo form | forma d'eco | forma eco | Wailing Dragon |
| Flame / Weakening Gas (modi del soffio) | Fiamma / Gas indebolente | Fiamme / Gas debilitante | Breath Weapon del drago d'oro giovane |
| Acid / Slowing Gas (modi del soffio) | Acido / Gas rallentante | Acido / Gas che rallenta | Breath Weapon del drago di rame adulto |
| Ardent Proclamation / Chastising Word | Proclama ardente / Parola di rimprovero | Proclamazione ardente / Parola castigatrice | Powerful Utterance del drago visir giovane |
| Core Rulebook | Manuale di Gioco | Manuale Base | #75 |
| pneumonic / septicemic plague | peste polmonare / peste setticemica | — | Algea |

### Errori dei dati inglesi

| Capacità (voce) | Errore | Resa / proposta |
|---|---|---|
| #18 | «young» in una creatura adulta | Tradotto come scritto |
| #20 | «affect» al posto di «effect» | Resa col senso corretto |
| #12 | «remove curse» (nome legacy) | Nome attuale dell'incantesimo |
| #34 | Scuole di magia (pre-Remaster) | Tradotto come scritto |
| #36 | «6th level» per il rango | «6° rango» |
| #66, #112 | «Escape» senza CD | «Fuggire» senza CD |
| #74 | «Escape» senza CD, non trovata nei manuali | «Fuggire» senza CD |
| #75 | Core Rulebook / glyph of warding (legacy) | «Manuale di Gioco», nome attuale del glifo |
| #76 | purify food and drink, neutralize poison (legacy) | Nomi attuali |
| #87, #134 | «evil» (allineamento) | Tradotto come scritto |
| #98 | «ki» | «qi», come nei lotti T |

### Incoerenze: come le ho risolte (revisione #482)

- **#37 drain magic:** non è un nome legacy ma la capacità Drain Magic dell'algea. Il testo usa già il nome approvato «Prosciugare la Magia» (lotto-2).
- **Gemelli:** alcuni gemelli dei lotti del bestiario usano ancora «tiro salvezza di»; qui sempre «su», come da regola. I gemelli non sono miei file.
- **#13:** «Affaticato» resta maiuscolo, come da regola (condizione maiuscola dove l'inglese la marca).

## E9: Mocking Dragon (Adult, Spellcaster) → Agent of Taraksun

Lotto di 129 voci, 44.109 caratteri EN → 49.647 IT, tradotto dalle 20:37 alle 20:46. La prima creatura è Mocking Dragon (Adult, Spellcaster) (livello 12, capacità Graceless Domain); l'ultima è Agent of Taraksun / Nikaramsa (livello 14).

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| Laughing Gas / Slippery Puddle (modi del soffio) | Gas esilarante / Pozza scivolosa | Gas ilarante / Pozzanghera scivolosa | Breath Weapon del drago d'ottone adulto |
| Lightning / Repulsion Gas (modi del soffio) | Fulmine / Gas repulsivo | Lampo / Gas respingente | Breath Weapon del drago di bronzo adulto |
| ice devil | diavolo del ghiaccio | diavolo glaciale | Cold Aura, Tactician of Cocytus (#53-54) |
| phytohydra | fitoidra | idra vegetale | Phytohydra |
| pale stranger | straniero pallido | forestiero pallido | Silent Stalker (#97, #100) |
| Towering Stance (Disbelieved) | Posizione Torreggiante (smascherata) | (non creduta) | Nikaramsa (#128) |
| Throw Rock | ~~Lanciare Rocce~~ → «Lancio di Roccia» (nome già approvato) | — | Twins of Rowan (#114) |

### Errori dei dati inglesi

| Capacità (creatura) | Errore | Resa / proposta |
|---|---|---|
| Rebuke Soul (Monadic Deva, #6) | Tratto «Good» accanto a «Holy», «non-good target» (pre-Remaster) | Tradotto come scritto |
| Protected by the Ancestors (Taiga Giant, #24) | «enchantment and illusion effects» (scuole legacy) | «effetti di ammaliamento e di illusione» |
| Claimer of the Slain (Valkyrie, #25) | «of the appropriate alignment» | Tradotto come scritto |
| Stone Grip (#48), Engulf (Living Magma, #70) | «Escape» senza CD | «Fuggire» senza CD |
| Tactician of Cocytus (#54), Ghaele's Gaze (#58) | «evil» / «non-good» | Tradotti come scritti |
| Reveal Shame (Sage Dragon, #91) | In coda «Sanguine Knowledge As young sage dragon.»: titolo di un'altra capacità finito nel testo | Coda lasciata |
| Salty Clutch (Saltborn Stalkers, #94) | «or Restrained on a critical success» (quasi certamente critical failure) | Tradotto come scritto |
| Self-Loathing, Undying Vendetta (Silent Stalker, #97, #100) | «the pale stranger» (nome legacy della creatura) | «straniero pallido» |
| Aim as One (Terra-Cotta Garrison, #107) | CD 25, bassa per la creatura (le altre capacità hanno CD 30) | Lasciata |
| Throw Stump (#114) | Il testo finisce con «Throw Rock» | «Lancio di Roccia» |

### Incoerenze: come le ho risolte (revisione #482)

- **#114 Throw Rock:** il glossario (righe 200 e 242) ha già Throw Rock = «Lancio di Roccia», quindi ho sostituito la mia proposta «Lanciare Rocce». Così i termini nuovi di E9 passano da 7 a 6.
- **#81 Scream:** «Deafened» resta maiuscolo nel fallimento e «deafened permanently» minuscolo nel fallimento critico, come da regola (condizione maiuscola solo dove l'inglese la marca).
- **#53 Cold Aura:** «diavolo del ghiaccio» (termine approvato) e «gelugon» (nome in originale, glossario riga 157).

## E10: Angoyang → Vizier Dragon (Adult)

Lotto di 147 voci, 45.678 caratteri EN → 52.158 IT, tradotto dalle 20:48 alle 20:55. La prima creatura è Angoyang (livello 14, attesa dal brief); l'ultima è Vizier Dragon (Adult) (Drago Visir (Adulto), livello 15).

### Termini nuovi

| Inglese | Proposta consigliata (nel file) | Alternativa | Dove compare |
|---|---|---|---|
| Bone Corpse / Cloudless Void / Sundered Veins (posizioni) | Cadavere d'Ossa / Vuoto senza Nuvole / Vene Squarciate | Cadavere Ossuto / Vuoto Sereno / Vene Spezzate | Stance of Death (Minister of Tumult, #40) |
| blinding sickness | malattia accecante (dal nome della capacità) | — | Elder Elemental Tsunami (#12-13) |
| caustic (runa per armi) | caustica | corrosiva | Ruinous Weapons (Shraen Graveknight, #133) |
| leiomano (arma) | leiomano (invariato) | — | Striking Koa (Nightmarchers, #48) |
| burning wings (Colpo) | ali ardenti | ali fiammeggianti | Flamewing Buffet (Peri, #57) |
| Mass Improved Grab | Afferrare Migliorato di Massa (dal nome della capacità) | — | Dezullon Thicket (#102-103) |

### Errori dei dati inglesi

| Capacità (creatura) | Errore | Resa / proposta |
|---|---|---|
| Swipe Countenance (Ijhyeojin, #22) | «The sakhil» (refuso di «sahkil») | «il sahkil» |
| Reap Souls (Joseung Saja, #24) | «can't be return to life» | «non può essere riportata in vita» |
| Truth Vulnerability (Lie-Master, #33) | «zone of truth» (nome legacy; il gemello E9 dice Ring of Truth) | «Anello della Verità» |
| Strike as One (Pageant Troupe, #52) | «2 8d8+12» tra 2d8+2 e 4d8+15 (quasi certamente 3d8+12) | Dadi lasciati come scritti |
| Breath Weapon (Silver Dragon (Adult, Spellcaster), #65) | «within 40-foot cone a must» | Resa normale |
| Tortured Gaze (Tormented (Impalement), #80) | «take 8d4 bleed» senza «persistent», ma la frase dopo parla di danno persistente | «8d4 danni da sanguinamento» |
| Daemonic Trap Making (Crucidaemon, #95) | «spell of an appropriate level» (livello legacy per il rango) | «di livello appropriato» |
| Sacrilegious Aura (Shraen Graveknight, #127) | Tratto «Evil» | «Male», come il gemello di E7 |
| Self-Repair (Soulbound Ruin, #138) | «a good deity» | Tradotto come scritto |

### Incoerenze: come le ho risolte (revisione #482)

- **#69 Timberweb:** nei testi la creatura è «ragnatela di legname», allineata al nome approvato «Ragnatela di Legname» (`creatures-summon.json`). Fuori dai miei file resta da segnalare al coordinatore il nome della capacità «Tossina del Timberweb» (lotto-1), che non segue il nome della creatura.
- **Condizioni minuscole negli stadi** (#12, #29, #69: «enfeebled 2», «drained 2», «clumsy 2»): restano minuscole, come da regola del brief (maiuscole solo dove l'inglese le marca).
- **caustic:** «caustica», termine ora approvato.

## Comandi eseguiti

- **`npx vite-node scripts/extract-mc-texts.mjs -- --set evocazioni ... --part 9` e `--part 10 --expect-first angoyang`:** file scritti. E9 ha 46 creature e 129 testi; E10 ha 51 creature e 147 testi, a partire da Angoyang. I confini di E7-E10 sono rimasti invariati.
- **`node check.cjs <lotto> <estrazione> --info`** (scratchpad), su ognuno dei 4 lotti: 0 problemi. Le note `--info` sono condizioni minuscole che seguono l'inglese, numeri di piedi convertiti e un rapporto di lunghezza fuori soglia (#137 di E10, 1,64). Le ho controllate a mano.
- **`node dup-e.cjs e07 e08 e09 e10`:** 0 voci in comune con i lotti E1-E6 degli altri branch. L'unico nome in comune è «Gestalt», identico.
- **Guardie mirate, dopo ogni lotto:** `npx vitest --run --poolOptions.forks.maxForks=2` su creatureTextGuards, creatureChunks, creatureTextSources, creatureTextsFl, nomiDuplicati, glossarioVietati, creatureN5 e summonTexts.test. Risultato: 7 file, 79 test passati.
- **Test degli orfani, dopo ogni lotto:** `npx vitest --run --config vitest.isolated.config.ts ... bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`. Risultato: 3 file, 5 test passati.
- **`npm run test:guardie`** (PC libero, 0 processi vitest prima del via): tutto verde in 222 s. Corsa principale 64 file, 4.286 test passati e 30 saltati; corsa audit 12 file, 160 test; corsa isolati 1 file, 2 test.
- **`npm run check:delegato`** (senza `--audit`): VERDE. Residui, stili, chiavi i18n, dati `src/data/pf2e/` intatti, `tsc -b` con 0 errori e fixture QA sono OK. Il controllo dell'area è stato saltato (manca `--allow`); eslint e test vicini non avevano file da controllare. Il controllo vede solo il report: i JSON dei lotti erano già committati.

## Non verificato

- Nessun controllo nel browser: le ricette sono sotto.
- Suite completa, `test:isolated` completo, build, lint e audit degli effetti non sono stati lanciati in locale: per regola si fanno nella CI o li fa il coordinatore. `tsc -b` è girato dentro `check:delegato`.
- Non ho controllato sui manuali, una per una, le rese delle capacità con dati sospetti (#94 di E9, #52 di E10). Le ho riportate come errori, senza correggerle.

## Da ricontrollare nel browser

Le ricette valgono con l'app in italiano e il dev server riavviato dopo il pull (cambiano file JSON).

Per il selettore serve un personaggio di livello 20 che abbia l'incantesimo nello slot di rango 10:
- Mago per Evoca Drago;
- Chierico per Evoca Celestiale ed Evoca Demone;
- Druido per Evoca Elementale ed Evoca Pianta o Fungo.

Passi:
1. Scheda → Incantesimi → pulsante «Evoca…» nella riga dell'incantesimo. In alternativa: scheda «Compagni» → «+ Aggiungi evocazione», poi «Incantesimo» e «Rango» 10.
2. Nel campo «Cerca per nome» scrivere il nome della creatura.
3. Cliccare la riga: l'anteprima a destra mostra le capacità.

### E7

1. **Evoca Drago, rango 10: «Drago di Magma (Giovane)».** Soffio Piroclastico comincia con «(Fuoco, Primordiale) Il drago soffia una vampata di magma che infligge 5d6 danni da fuoco + 3d12 danni contundenti in un cono di 9 m (tiro salvezza base su Riflessi CD 28).»
2. **Evoca Elementale, rango 10: «Signore della Tempesta».** Disperdersi comincia con «Innesco Il signore della tempesta subisce danni da un'azione ostile. Effetto Il signore della tempesta si disperde.» e contiene «entro 15 m dal punto in cui si è disperso».
3. **Evoca Drago, rango 10: «Drago d'Argento (Giovane)».** Arma a Soffio contiene «Brina (arcano, freddo) Il drago soffia una nube di brina in un cono di 9 m che infligge 10d6 danni da freddo (tiro salvezza base su Riflessi CD 29).» e «Gas paralizzante (arcano, incapacitante)».
4. **Evoca Drago, rango 10: «Drago Saggio (Giovane)».** Interferenza Arcana comincia con «(Aura, Occulto) 27 m, tiro salvezza su Volontà CD 25.» e contiene «l'interferenza arcana di questo drago». Non deve comparire «misteriosa».

### E8

1. **Evoca Drago, rango 10: «Drago d'Oro (Giovane)».** Arma a Soffio contiene «Fiamma (arcano, fuoco) Il drago soffia una vampata di fiamme in un cono di 9 m che infligge 11d6 danni da fuoco (tiro salvezza base su Riflessi CD 31).» e «Gas indebolente (arcano)».
2. **Evoca Drago, rango 10: «Drago di Rame (Adulto)».** Arma a Soffio contiene «Acido (acido, arcano) Il drago soffia acido in una linea di 24 m che infligge 13d6 danni da acido (tiro salvezza base su Riflessi CD 32).» e «Gas rallentante (arcano)».
3. **Evoca Drago, rango 10: «Drago del Desiderio (Giovane)».** Soffio della Perdita contiene «infliggendo 11d6 danni mentali in un cono di 9 m (tiro salvezza su Volontà CD 29)». Allontanato col Desiderio contiene «ottenendo resistenza 15 a tutti i danni».
4. **Evoca Pianta o Fungo, rango 10: «Folla di Leshy».** La capacità con le azioni variabili comincia con «Da 1 a 3 Frequenza una volta per round Effetto I leshy assaltano ogni creatura nemica entro 1,5 m, con un tiro salvezza base su Riflessi CD 30.» e finisce con «3d8+16 danni senza tipo».

### E9

1. **Evoca Demone, rango 10: «Glabrezu».** Lancio Stabile dice «Quando una reazione interromperebbe un incantesimo del glabrezu, il demone può effettuare una prova semplice CD 15, evitando l'interruzione con un successo.» Non deve comparire «prova secca».
2. **Evoca Celestiale, rango 10: «Ghaele».** Sguardo del Ghaele dice «(Divino, Visivo) Quando un ghaele fissa lo sguardo su una creatura non buona, la creatura subisce gli effetti di Decreto Divino (tiro salvezza su Volontà CD 33).» Lama Sacra dice «Qualsiasi arma diventa un'arma +2 colpo potente sacra finché il ghaele la impugna.»
3. **Evoca Elementale, rango 10: «Figura-tra-le-Nuvole».** Venti Forti dice «(Aria, Aura) 18 m. L'aria nell'emanazione è terreno difficile per le creature che volano e non hanno il tratto aria.» Tempesta di Piume contiene «Vola per 37,5 m».
4. **Evoca Drago, rango 10: «Drago Vorpal (Adulto)».** Banchetto di Sangue contiene «Ogni creatura in un'emanazione di 6 m subisce i danni persistenti da sanguinamento che sta subendo in quel momento più 10d6 danni da vuoto (tiro salvezza base su Volontà CD 33).»
5. **Evoca Drago, rango 10: «Drago di Magma (Adulto)».** Espulsione Vulcanica contiene «subisce 4d6 danni persistenti da fuoco» e «una penalità di stato di –3 m alle sue Velocità».

### E10

1. **Evoca Drago, rango 10: «Drago delle Nuvole (Adulto)».** Soffio di Nube Temporalesca dice «(Elettricità, Primordiale) Il drago soffia una nube temporalesca che infligge 15d6 danni da elettricità in un cono di 15 m (tiro salvezza base su Riflessi CD 34).». Forme nella Nebbia contiene «altrimenti sono Impreparate per 1 round».
2. **Evoca Drago, rango 10: «Drago d'Oro (Adulto)».** Arma a Soffio contiene «in un cono di 12 m che infligge 15d6 danni da fuoco (tiro salvezza base su Riflessi CD 37)» e «Infiacchita 2 per 1 minuto (o Infiacchita 3 con un fallimento critico)».
3. **Evoca Demone, rango 10: «Nalfeshnee».** Avversione alla Confisca dice «(Mentale) L'avidità di un nalfeshnee è tale che perdere i propri averi gli causa danno. Se a un nalfeshnee viene rubato un oggetto, il demone subisce 3d6+10 danni mentali.»
4. **Evoca Elementale, rango 10: «Uthul».** Schianto di Fulmini contiene «Il fulmine infligge 6d12 danni da elettricità a tutte le creature in una linea di 9 m, con un tiro salvezza base su Riflessi CD 34». Forma di Turbine contiene «viene scagliata di 1d4 × 3 m in una direzione casuale».
5. **Evoca Drago, rango 10: «Drago Visir (Adulto)».** Enunciazione Potente contiene «Proclama ardente (occulto, fuoco) Il drago soffia una vampata di fiamme in un cono di 12 m che infligge 16d6 danni da fuoco (tiro salvezza base su Riflessi CD 36).»

## Decisioni richieste

Nessuna. L'utente ha approvato i 30 termini nuovi (revisione #482). Throw Rock è poi tornato al nome già approvato «Lancio di Roccia», quindi i termini realmente nuovi sono 29:
- 9 in E7;
- 8 in E8;
- 6 in E9;
- 6 in E10.

Da segnalare al coordinatore, fuori dai miei file:
- in `creatures-bestiary-texts/lotto-2`, il nome «Engulf (Swarm Form)» = «Inghiottire (forma di sciame)» contraddice il glossario (Engulf = «Inglobare», capacità «Forma Sciamante»);
- in lotto-1, «Timberweb Toxin» = «Tossina del Timberweb» non segue il nome della creatura «Ragnatela di Legname».
