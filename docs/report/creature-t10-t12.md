# Creature T10-T12: testi delle capacità dei Monster Core, livello 12…15 (tutta la fascia)

## Esito

Finito: i tre lotti sono tradotti, controllati e pushati sul branch `claude/creature-t10-t12-1d7665` (401 voci; termini nuovi: T10 0, T11 13, T12 7).
- Inizio 16:15 del 4/12.
- Estrazione committata in `c654d6c43` (16:23): fascia 12…15, 118 creature MC, 401 testi distinti, 133.681 caratteri inglesi.
  - T10: 45 creature, 139 testi, 44.623 caratteri; da Aeolaeka (12, `aeolaeka`) a Destiny Tempest (13, `destiny-tempest`).
  - T11: 38 creature, 134 testi, 44.592 caratteri; da Dibrasgorth (13, `dibrasgorth`) a Gylou (14, `gylou`).
  - T12: 35 creature, 128 testi, 44.466 caratteri; da Ozthoom (14, `ozthoom`) a Zhuraita (15, `zhuraita`).
- Copertura: l'indice ha 118 creature MC di livello 12…15, tutte caricate da `loadCreature` (0 saltate) e tutte assegnate a un lotto (45 + 38 + 35).

## Metodo

- Materiale per ogni lotto, con script di appoggio nello scratchpad (vite-node):
  - `prep.ts`: per ogni voce, il nome italiano della capacità (`abilityNameIt`) e delle creature (`creatureNameIt`), i nomi citati (incantesimi, azioni, condizioni) e fino a due gemelli già tradotti, cercati per testo in tutti i `creatures-*-texts`;
  - `interni.ts`: le 21 coppie di testi simili dentro la fascia 12…15 (per esempio Graveknight Warmaster e Champion, Vanyver e Sykever, Dryad Queen e Lampad Queen).
- Traduzione: un subagente sonnet per lotto, con un file di regole (rese fisse del brief, condizioni, esiti, unità) e una Edit per voce. T10 e T11 in parallelo, perché tra loro ci sono solo 4 coppie di gemelli, che ho allineato io dopo; T12 dopo T11, che ne ha 10.
- Revisione mia, voce per voce, e `check.cjs` contro il file di estrazione: chiavi invariate, nessun `it` vuoto, dadi e CD uguali all'inglese, nessuna unità imperiale, termini vietati («di status», «contrastare» per counteract, «Seguire le Tracce», «convocato», «gelo», «lanciatore principale», articolo attaccato o maiuscola dopo l'esito).

## T10: da Aeolaeka a Destiny Tempest

- **Prima creatura:** Aeolaeka (12, `aeolaeka`). **Ultima:** Destiny Tempest / Tempesta del Destino (13, `destiny-tempest`). 45 creature, 139 voci.
- **Caratteri:** 44.623 inglesi → 49.540 italiani (+11 %). Commit `6478a19fe` (16:38); l'allineamento a T7 (voci 89, 91-94) è nel commit di T12, la CD di Fuggire (voce 130) nel commit finale.
- **Tempi:** estrazione 16:17; traduzione finita alle 16:33 circa; revisione e controlli fino al commit del lotto.
- `names`: Berserk = «Berserk», come nei file del bestiario e degli evocati (l'estrattore lo segnalava perché nome e resa coincidono).

### Scelte di resa (T10)

- Gemelli ripresi parola per parola, cambiando solo creatura e numeri: Scivolare nella Terra (xorn, segugio di zolla), Statua (kuribu, gargoyle), Percezione dei Pensieri (contemplativo), Rovesciare (ippopotamo, evocati), Armatura del Costrutto (sciame di posate animate, t01), Percezione del Movimento (t01), Calpestare e Stritolare (forma breve degli evocati e del bestiario), Avvolgere nelle Spire (evocati), Spezzare Oggetti e Forma di Sciame (bestiario).
- **Controincantesimo del lich:** «counter» = «contrastare il lancio», poi «tentare di controbilanciare», come la descrizione del talento Controincantesimo in `feats.it.json`. Il subagente aveva scritto «neutralizzare» per non usare «contrastare»; ho preferito il testo del talento, perché counteract resta «controbilanciare» e la frase è la stessa delle regole del giocatore.
- Shadow Plane (Passo d'Ombra del betobeto-san) = «Piano delle Ombre» (glossario riga 198; corretto dopo la revisione, prima era «Oltretomba», che è il Netherworld). Gli altri «Oltretomba» dei tre lotti (T11 n.1 e n.6) traducono Netherworld. Boneyard = Ossario, come nei lotti precedenti.
- Correzioni della revisione: Sailing Lore = «Conoscenza (Navigazione)» (serpente di mare); «danni <tipo> persistenti» con i tipi aggettivo (T10 n.91 «danni perforanti persistenti», T12 n.76 «danni taglienti persistenti» e «danni spirituali persistenti»). Le forme con «da» restano «danni persistenti da fuoco/freddo/sanguinamento», come nel resto del repo (165 contro 10 per il fuoco).

### Termini nuovi (T10: 0)

Nessuno. Nel commit del lotto avevo proposto swarm strider = «camminatore sciame», ma il lotto T7 (branch `origin/claude/creature-t06-t07`, Sterminatore Brulicante) usa già «viandante sciame» negli stessi testi. Ho allineato le voci 89 e 91-94 del Profeta dei Vermi a T7, parola per parola, cambiando solo i numeri (40 PF, 3d4, 15 PF, 4d6, CD 32). La voce 94 (Forma di Sciame) ha la stessa chiave di t07 n.97 e la stessa resa: vedi «Chiavi in comune con altre sessioni».

**Decisione richiesta:** il lotto T13 (branch `origin/claude/creature-t13-t15-4a2961`, Mille Ladri, voci 39-44) scrive invece «camminatore sciame». Le sessioni parallele hanno quindi due rese per swarm strider: T7 e T10 «viandante sciame», T13 «camminatore sciame». Proposta: «viandante sciame», perché è il primo lotto ad averlo usato e T10 lo segue già.

### Errori dei dati inglesi (T10)

Nell'«it» c'è il senso del libro; l'«en» resta invariato, perché è la chiave.

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Alternativa fedele ai dati |
|---|---|---|---|---|
| Xiuh Coatl · Wrap in Coils (voce 98) | testo copiato dal mix coatl: «The mix coatl moves the creature… The mix coatl can hold…» | MC1 (riga 6080): «Wrap in Coils As mix coatl.»; il testo del mix coatl è alle righe 6004-6009 | «Lo xiuh coatl…» in tutte le frasi; «usa Stritolare» come nei dati (lo xiuh coatl ha Stritolare Superiore, ma il libro rimanda al mix coatl senza precisare) | «il mix coatl» nelle due frasi |
| Serpente di Mare · Capsize (voce 79) | «an Athletics DC 35 check with a DC of 35» (CD ripetuta) | MC1 (righe 24612-24615): «Athletics check with a DC of 35» | «una prova di Atletica con CD 35» | nessuna sensata |
| Boschetto dell'Agguato e Fiamma Angosciata (voci 101, 105, 108-113) | legature «fi/fl» perse: «fre», «difcult», «anguished fame», «solar fare», «fery» | MC2: fire, difficult, flame, flare, fiery | fuoco, difficile, fiamma angosciata, brillamento solare, infuocati | nessuna |
| Massa Carnivora · Split (voce 127) | «carniverous» | carnivorous | «massa carnivora» | nessuna |
| Massa Carnivora · Engulf (voce 130) | «Escape,» senza CD (il testo generico di Inglobare di Foundry la omette) | MC2 (riga 20137): «Escape DC 33» | «Fuggire CD 33» | «Fuggire,» |

Presenti anche nel libro:

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Tempesta del Destino · Sound Without Voice (voce 138) | «basic Will save DC 33» per un effetto senza danni (MC2, righe 7935-7937) | «tiro salvezza base di Volontà CD 33» (fedele); senza «base» la frase direbbe lo stesso |
| Lich · Drain Soul Cage (voce 60) | il testo inizia con «6th rank», che nel libro sta nel riquadro del lich (MC1, riga 18019) | «6° rango Frequenza…», come nei dati |

### Incoerenze con nomi già approvati (T10)

Nessuna.

## T11: da Dibrasgorth a Gylou

- **Prima creatura:** Dibrasgorth (13, `dibrasgorth`). **Ultima:** Gylou (14, `gylou`). 38 creature, 134 voci.
- **Caratteri:** 44.592 inglesi → 51.103 italiani (+15 %).
- **Tempi:** traduzione in parallelo a T10, finita alle 16:34 circa; revisione e guardie fino al commit del lotto.

### Scelte di resa (T11)

- Gemelli con T10 allineati: Scivolare nella Terra (urglid e grikkitog come l'aeolaeka) e la formula dei veleni (Jorogumo, Linnorm delle Rupi). Cambiare Forma degli oni (delle nevi, della caldera) identico nelle due voci.
- **Tratto Manipulate = «Manipolare»** (guardia `glossarioVietati`, regola `tratto-manipolazione`): il subagente aveva scritto «Manipolazione» in 6 voci; corrette, anche «ha il tratto manipolare» del grikkitog.
- **Tratto summon = «Convocazione»** in Cavalcatura Fantasma del cavaliere tombale, come `TRAIT_IT` e il glossario («summon = Convocazione, evita la collisione fra scuola e tratto»); il verbo «summons» è «evoca». Non è un caso di «convocato» per summoned.
- Injury = «Ferita» tra i tratti del veleno del linnorm delle rupi, come il gemello del bestiario `lotto-1` («(Ferita, Veleno)»); `TRAIT_IT` dice «Da ferita» (vedi incoerenze).
- «effects of mist» (Soffio di Pira) = «gli effetti di Nebbia», come Soffio di Fumo in T10.
- «the grabbed creature» (doprillu, gylou) = «la creatura Afferrata», con la maiuscola della condizione.
- Sotto-opzioni di Impulso dell'Alone: «Repulsione» e «Restaurazione (Guarigione, Vitalità)», con i tratti in maiuscolo.
- Patroni Abbandonati dell'owb: Occhi che Vegliano, Iovett l'Avido, Reshmit dalla Voce Pesante e Lady Razor ripresi da `src/data/deities.ts`; Husk resta in originale come Lady Razor.
- Gargantuan = Mastodontico; Fleeing = In Fuga; Morningstar = mazzafrusto, Spiked Chain = catena chiodata (`equipment.it.json`).

### Termini nuovi (T11: 13)

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| coterminous (piani) | contigui | coterminali | Dibrasgorth: Vista Planare, Trascinare Attraverso le Dimensioni |
| Befuddling Bowler | Bombetta Confondente | Bombetta Frastornante | Millindemalion: Lancio del Cappello (sotto-opzione) |
| Bewitching Beret | Basco Ammaliatore | Basco Stregato | Millindemalion: Lancio del Cappello |
| Dazzling Deerstalker | Berretto da Cacciatore Abbagliante | Deerstalker Abbagliante | Millindemalion: Lancio del Cappello |
| Fettering Fedora | Fedora Incatenante (anche nell'«Effetto:» finale) | Fedora Inceppante | Millindemalion: Lancio del Cappello |
| Tiring Tricorne | Tricorno Spossante | Tricorno Soporifero | Millindemalion: Lancio del Cappello |
| the Forsaken (semidei) | gli Abbandonati | i Reietti | Profeta Owb: Patrono Abbandonato (segue l'intestazione approvata) |
| Enkaar, the Malformed Prisoner | Enkaar, il Prigioniero Deforme | Enkaar, il Prigioniero Malformato | Profeta Owb: Patrono Abbandonato |
| Thalaphyrr Martyr-Minder | Thalaphyrr Custode dei Martiri | Thalaphyrr Guardiano dei Martiri | Profeta Owb: Patrono Abbandonato |
| Venator's Mark (effetto) | Marchio del Venator | Segno del Venator | Venator: Segnare il Bersaglio |
| water sac | sacca d'acqua | sacco d'acqua | Quai Dau To: Prosciugare l'Acqua, Soffio di Nebbia, Zampillo d'Acqua |
| Repulsion / Restoration (sotto-opzioni) | Repulsione / Restaurazione (stessa resa nei lotti paralleli T8 n.106 e T14 n.67) | Respingere / Ristoro | Drago Empireo: Impulso dell'Alone |
| Burial (regola del GM Core, p. 96) | «(vedi la sepoltura, Burial, a pagina 96 del GM Core)» | «(vedi Sepoltura a pagina 96 del GM Core)» | Urglid: Terra Vorace |

Non sono nuovi: gemma dell'anima (glossario, T1), i nomi dei patroni già in `deities.ts`, Husk (resta in originale).

### Errori dei dati inglesi (T11)

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Alternativa fedele ai dati |
|---|---|---|---|---|
| Venator · Overloaded Arc (voce 86) | «(Refex DC 33 save)», senza «basic» | MC2 (riga 849): «DC 33 basic Reflex save» | «tiro salvezza base di Riflessi CD 33» | «tiro salvezza di Riflessi CD 33» |
| Venator (voci 85-86), Exscinder · Censorious Lash (voce 12) | legature perse: «Refex», «fnds», «difcult», «efects», «frst» | — | senso normale (Riflessi, trova, difficile, effetti, prima) | nessuna |
| Urglid · Ravenous Earth (voce 76) | nome «Ravenous Earthunholy»: nome e tratto unholy incollati | — | nel testo «Terra Vorace» | — (l'intestazione è tra le incoerenze) |

Presenti anche nel libro:

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Abitatore del Profondo Anziano · Watery Void (voce 106) | il quarto esito è un secondo «Critical Success» con danni doppi e Prono (MC2, riga 7270) | «Fallimento critico:»; alternativa fedele: «Successo critico:» |
| Gigante delle Maree · Blood Tide (voce 71) | «basic Reflex DC 24», mentre le altre CD del gigante sono 33 (MC2, riga 13652) | CD 24, come dati e libro; da segnalare |

### Incoerenze con nomi già approvati (T11)

Non toccate: le segnalo.

- **Graveknight's Curse**: era «Maledizione del Graveknight» (`creatures-summon-abilities.json:124`), mentre Graveknight = «Cavaliere Tombale» (glossario riga 331). **Risolta dopo la revisione**, su richiesta del coordinatore: l'intestazione ora è «Maledizione del Cavaliere Tombale», e così l'«Effetto:» finale in T11 n.123 e T12 n.36. Il grep di «Maledizione del Graveknight» in `src` dà 0 risultati.
- **Burning Cold Fusillade** = «Fucilata di Freddo Ardente» (`creatures-bestiary-texts/lotto-1.it.json:514`), mentre il Colpo Burning Cold è «Freddo Ustionante» (`creatures-summon.json:1144`). Nel testo «Colpi di freddo ustionante». Proposta: «Fucilata di Freddo Ustionante».
- **Ravenous Earthunholy** = «Terra Vorace Empia» (`lotto-1.it.json:2687`): il nome nasce dal tratto incollato nei dati. Proposta: aggiungere anche «Ravenous Earth» = «Terra Vorace».
- **Spell Riposte** (testo di Specchio Mentale dell'abitatore del profondo anziano): l'incantesimo è «Contraccolpo Magico» (`spells.it.json:1443`, usato qui), ma `creatures-bestiary-texts/lotto-2.it.json:3246` lo chiama «Riposta all'Incantesimo».
- **Injury** (tratto): «Ferita» nel bestiario e qui, «Da ferita» in `TRAIT_IT`.
- **Dryad Queen**: il testo inglese alterna «dryad queen» e «nymph queen»; ho tenuto le due rese (regina delle driadi / regina delle ninfe), come `lotto-1` e `lotto-2`.

## T12: da Ozthoom a Zhuraita

- **Prima creatura:** Ozthoom (14, `ozthoom`). **Ultima:** Zhuraita (15, `zhuraita`). 35 creature, 128 voci.
- **Caratteri:** 44.466 inglesi → 50.384 italiani (+13 %). Commit `3eca60267` (16:52); la CD di Fuggire (voce 124) è nel commit finale.
- **Tempi:** traduzione dopo T11, finita alle 16:45 circa; revisione voce per voce e guardie fino al commit.
- **Copertura della fascia:** nessuna creatura di livello 12…15 resta fuori. L'indice ne ha 118, tutte caricate e assegnate a un lotto (45 + 38 + 35); nei campi `creatures` dei tre file ne compaiono 115. Le tre che mancano sono Cave Worm (13), Benthic Worm (15) e Ozthoom Shadow Double (14): l'estrattore non ha trovato per loro testi da tradurre, cioè le loro capacità sono già in altri file o sono capacità del glossario (Telepatia, Senso Vitale…). Non ho controllato capacità per capacità quale dei due casi valga.

### Scelte di resa (T12)

- Gemelli con T10 e T11 ripresi parola per parola: Campione Cavaliere Tombale come il Signore della Guerra di T11, Sykever come il Vanyver, Regina delle Lampadi come la Regina delle Driadi, Cambiare Forma degli oni, Armatura del Costrutto, Inglobare.
- **Nosferatu** (Signore Supremo Nosferatu, voci 69, 70, 72, 75): stesse chiavi del lotto T8 della sessione parallela, rese identiche a T8 (vedi «Chiavi in comune con altre sessioni»).
- Tratto summoned = «Evocato» (Doppi d'Ombra dell'ozthoom); tratto summon = «Convocazione», come in T11.
- Misure: 1.500 galloni = «circa 5.700 litri» (Consumare il Lago); 1d20 miglia = «1d20 × 1,5 km» (sramana). Nessun precedente nei lotti per i dadi in miglia.
- Heaven = «Cielo» (`translations.ts:4218`, glossario riga 203), come «Visione del Cielo» e «Inchiodare al Cielo» nei testi delle creature (vedi incoerenze).
- Muse del bardo (Regina delle Lampadi): musa Enigma / Maestro / Polimata. Lore muse è la musa Enigma del remaster; corretto dopo la revisione (N3), prima era «Conoscenza».
- thrall = «servo», come l'intestazione Comandare il Servo; tendril = «tentacolo» (`creatures-summon.json`); attuned = «in sintonia», come Sintonia Elementale; Shifting Rune = «Runa Mutevole» e detonating rune = «runa detonante», dai nomi già presenti (Rune Mutevoli, Runa Detonante).
- Forge of Creation = «Fucina della Creazione» (glossario N3), non «Forgia» (vedi incoerenze).
- Respirare Energia del mukradi: le tre sotto-opzioni con i tratti tra parentesi, come le altre sotto-opzioni dei lotti: «Fauci Acide (Acido)…, Fauci Fiammeggianti (Fuoco)…, Fauci Folgoranti (Elettricità)».

### Termini nuovi (T12: 7)

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| Waterlogged (effetto) | Impregnato d'Acqua (nel testo «impregnato d'acqua»; «Effetto: Impregnato d'Acqua») | Inzuppato | Berberoka: Consumare il Lago, Spruzzare Acqua (voci 28-29) |
| veiled master (il vidileth stesso) | padrone velato | maestro velato | Vidileth: Plasmare la Carne (voce 20) |
| Acid Maw | Fauci Acide | Bocca Acida | Mukradi: Respirare Energia (voce 64) |
| Flame Maw | Fauci Fiammeggianti | Bocca Fiammeggiante | Mukradi: Respirare Energia (voce 64) |
| Shock Maw | Fauci Folgoranti | Bocca Folgorante | Mukradi: Respirare Energia (voce 64) |
| arm spike (Colpo) | spuntone del braccio | aculeo del braccio | Sykever: Cambiare Postura, Schiacciare Oggetto (voci 109-110) |
| bipedal / quadrupedal stance | postura bipede / quadrupede (come l'intestazione Cambiare Postura) | posizione bipede / quadrupede | Sykever: voci 109-112 |

Non sono nuovi: servo, tentacolo, sintonia, Runa Mutevole, runa detonante, le muse (tutti da nomi già presenti) e le due conversioni di misura (scelte di resa).

### Errori dei dati inglesi (T12)

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Alternativa fedele ai dati |
|---|---|---|---|---|
| Zhuraita · Deconstruct (voce 126) | «a counteract check with a bonus of 1d20+28» | MC2 (riga 4198): «+28» | «tentando una prova di controbilanciamento di 1d20+28 (rango di controbilanciamento 8)»: il dado resta cliccabile e il numero è quello del libro | «con un bonus di 1d20+28» |
| Campione Cavaliere Tombale · Graveknight's Curse (voce 36) | «speed penalty of -10 feet», senza «status» | MC2 (riga 14133, blocco generale del cavaliere tombale): «–10-foot status penalty to Speeds» | dopo la revisione (B4) «penalità di –3 m alle Velocità», senza tipo, come i dati (il gemello di T11 ha «status» nell'inglese e resta «di stato») | «penalità di stato» come il libro |
| Tabellia · Messenger's Immunity (voce 13) | «An tabellia» | MC1 (riga 1244): «A tabellia» | «Una tabellia» | nessuna differenza |
| Wemmuth · Engulf (voce 124) | «Escape,» senza CD, come la Massa Carnivora di T10 (testo generico di Inglobare di Foundry) | MC2 (riga 29388, blocco del wemmuth): «Engulf DC 36, 4d8 bludgeoning, Escape DC 33, Rupture 36» | «Fuggire CD 33»: la CD viene dal libro, come per la Massa Carnivora di T10 (confermato dal coordinatore dopo la revisione) | «Fuggire,» come i dati |
| Sramana (voci 106, 113), Okenevem (78), Zhuraita (126-127) | legature perse: «Sufering», «feld», «afects», «efects», «self-refection», «futtering», «efect» | MC2 (righe 2192, 2197): Suffering, field, affects | senso normale | nessuna |

Presenti anche nel libro:

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Vidileth · Shape Flesh (voce 20) | «a –10 status penalty to Speed», senza «foot» (uguale nel libro, MC1 riga 947) | «penalità di stato di –3 m alla Velocità»; alternativa fedele: «–10 alla Velocità» |

### Incoerenze con nomi già approvati (T12)

Non toccate: le segnalo.

- **Graveknight's Curse**: risolta come in T11 («Maledizione del Cavaliere Tombale», anche nell'«Effetto:» della voce 36).
- **Shield Block** (Fonte del Tutto, voce 115): l'intestazione della capacità è «Parata con lo Scudo» (`gmCheat.monster.shield-block.name` in `src/i18n/it.ts:7039`, glossario riga 236, `defense.shieldBlockShort`). Nel testo dei requisiti ho scritto il nome dell'azione «Blocco con lo Scudo», come il glossario alla riga 336 («nel nome citato») e `feats.it.json` (21 volte). Il glossario ha due rese per lo stesso nome; proposta: «Parata con lo Scudo» ovunque, perché è quella della scheda del giocatore.
- **Heaven**: «Cielo» in `translations.ts:4218` e nel glossario (riga 203), «Paradiso» nelle righe 165 (Jalmeray, «Sfida del Cielo e del Paradiso») e 352 (eidolon angelico) del glossario. Qui ho scritto «Cielo».
- **Forge of Creation**: «Fucina della Creazione» in `translations.ts`, `creatures-summon`, `creatures-bestiary-texts/lotto-1`, t02 e glossario N3; «Forgia della Creazione» in `feats.it.json` (1 volta), `spells.it.json` (3) e `creatures-bestiary-texts/lotto-2` (2). Qui ho scritto «Fucina».

## Chiavi in comune con altre sessioni

L'estrattore deduplica solo contro i file presenti nel worktree. I lotti T5-T9 e T13-T15 sono sui branch delle altre sessioni, quindi le stesse chiavi «en» possono stare in due file, e la guardia «nessuna chiave in due file» (`creatureTextGuards`) diventerà rossa all'unione dei branch. L'ho controllato con `dup.cjs` (scratchpad), che legge i file degli altri branch con `git show`:

| mia voce | voce dell'altra sessione | resa |
|---|---|---|
| t10 n.94 (Profeta dei Vermi, Forma di Sciame) | t07 n.97 (`origin/claude/creature-t06-t07`) | identica |
| t12 n.69 (Signore Supremo Nosferatu, Comandare il Servo) | t08 n.152 (`origin/claude/creature-t08-t09-b506ca`) | identica |
| t12 n.70 | t08 n.153 | identica |
| t12 n.72 | t08 n.155 | identica |
| t12 n.75 | t08 n.157 | identica |

- Altri file: t05, t06, t09, t13 e t14 hanno 0 chiavi in comune. t15 non era ancora sul branch remoto all'ultimo controllo (dopo `git fetch`, 17:05).
- Le cinque rese sono ancora identiche all'ultimo controllo (`termini.cjs`, scratchpad).
- Con lo stesso script ho cercato nei lotti paralleli l'inglese dei miei termini nuovi. Ci sono solo swarm strider (T7 «viandante», T13 «camminatore»: vedi T10), Repulsion / Restoration (T8 e T14, stessa resa) e burial (T5, come parola comune). Coterminous, Forsaken, water sac, Venator's Mark, Waterlogged, veiled master, arm spike, stance, Maw e i cappelli non compaiono negli altri lotti.
- All'inizio non ho cancellato nessuna voce: chi unisce i branch tiene una delle due copie (sono identiche) e cancella l'altra.
- **Dopo l'unione di T6-T7 in `lavoro/migliorie-6`** (richiesta del coordinatore): ho fatto il merge di `origin/lavoro/migliorie-6` nel branch e tolto la voce t10 n.94 (Swarm Shape), perché la copia buona è t07 n.97, con chiave e resa identiche. Ora T10 ha 138 voci; il testo del Profeta dei Vermi resta tradotto da t07, perché la chiave è l'inglese. Le 4 chiavi in comune con t08 restano: T8 non è ancora unito e le toglierà la sessione T8-T9.
- Sulla base unita: `generate:pf2e-data`, poi guardie mirate (11 file, 99 test verdi, `creatureTextGuards` compresa) e chiavi orfane (3 file, 5 test verdi).

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`, poi `npm ci --no-audit --no-fund` (in background): mancavano i `node_modules` del worktree, e `npx vite-node` dava ECOMPROMISED.
- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 12 --max-level 15 --first 10 --parts 3 --part 1 --expect-first aeolaeka` (e `--part 2 --expect-first dibrasgorth`, `--part 3 --expect-first ozthoom`): t10, t11 e t12 scritti, primi nomi confermati. Commit `c654d6c43`.
- `prep.ts` e `interni.ts` (vite-node, scratchpad): nomi italiani, gemelli, 21 coppie interne e conteggio delle 118 creature.
- `check.cjs` (scratchpad), contro i file di estrazione: 0 differenze in `en`, `name`, `creatures`; 0 «it» vuoti; dadi e CD uguali; nessuna unità imperiale. Restano solo falsi positivi:
  - «acido»: la regola cerca «danni acidi», qui c'è «danni da acido»;
  - «contrastare il lancio» nel Controincantesimo del lich (T10, scelta di resa) e «contrastanti» come aggettivo (T12);
  - «CD 33» in più nelle due voci di Inglobare (T10 n.130, T12 n.124): è la CD di Fuggire del libro (errori dei dati).
  - Voci e caratteri finali, dopo la revisione: T10 139 voci, 49.538 caratteri; T11 134 voci, 51.109; T12 128 voci, 50.377.
- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2 creatureTextGuards creatureChunks creatureTextEffettiIt creatureTextKey creatureTextsFl summonTexts nomiDuplicati glossarioVietati luoghiGolarion creatureD1`:
  - dopo T11: 1 rosso, `glossarioVietati` (6 «Manipolazione» usato come tratto in t11); corretti in «Manipolare», poi verde;
  - dopo T12 e dopo l'allineamento di T10 a T7 (16:51): 11 file, 98 test verdi.
- Chiavi orfane, `npx vitest --run --config vitest.isolated.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`: 3 file, 5 test verdi (16:51). Senza `minForks=1` la config isolata dà RangeError su minThreads/maxThreads.
- `dup.cjs` (scratchpad): chiavi in comune con le altre sessioni, tabella sopra.
- `npm run test:guardie`: «test:guardie — tutto verde in 371 s» (16:58:27-17:04:45), tutte e tre le corse, isolati compresi. Prima di partire ha aspettato che finisse l'audit di un'altra sessione (ciclo sui `node.exe` con vitest). È partito dopo l'ultima modifica ai file dei lotti (CD di Fuggire), quindi la copre; le guardie mirate non le ho rilanciate dopo quella modifica. `git status` pulito dopo la corsa.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 5 file>"` (senza `--audit`): VERDE (area, residui, chiavi i18n, dati, `tsc -b` 0 errori, fixture QA).

## Checklist

1. **Test rosso prima del fix:** n.a. Nessuna logica cambiata.
2. **Stringhe in entrambe le lingue:** sì. L'inglese resta la chiave; l'italiano c'è in tutte le 401 voci.
3. **Nomi inglesi nell'interfaccia italiana:** sì. Distanze in metri, volumi in litri, niente ft, lb, miglia o galloni (guardia verde). Restano in originale solo i nomi di creatura che `creatureNameIt` lascia in inglese (aeolaeka, dibrasgorth, ozthoom, zhuraita, berberoka, mukradi, sykever…).
4. **Slug e `_id`:** n.a.
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati salvati:** n.a.
8. **Desktop e mobile:** le stesse stringhe passano per la stessa funzione di resa; le ricette sotto coprono 1440 e 375.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì. Conteggi presi dall'estrattore e da `check.cjs`.
11. **Regola dal manuale:** gli errori dei dati sono confrontati con Monster Core 1 e 2 (tabelle sopra).
12. **Advisor:** sì, due volte (sezione «Advisor»).
13. **Estensione ad altri oggetti:** sì. Gemelli cercati in tutti i `creatures-*-texts` e, con `dup.cjs`, nei branch delle sessioni parallele.
14. **Test di tutta l'area:** sì. Guardie che leggono i `creatures-*-texts` e guardie di glossario e nomi, poi `test:guardie`.
15. **Tutte le strade dello stesso dato:** sì. I rimandi «Effetto:» sono controllati da `creatureTextEffettiIt` (verde); i nomi nel testo coincidono con le intestazioni (`abilityNameIt`), salvo le incoerenze segnalate.
16. **Collisioni e doppioni:** dentro il branch «nessuna chiave in due file» è verde; con i branch delle altre sessioni ci sono 5 chiavi in comune, tutte con resa identica (sezione apposita).

## Test visti rossi prima del fix

- `glossarioVietati`: 6 «Manipolazione» come tratto in t11 (regola `tratto-manipolazione`), corretti in «Manipolare» prima del commit di T11, poi verde.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e a 375. Non serve una fixture: sono creature dell'archivio.

### T10

- **Aeolaeka** (prima creatura del lotto).
  - Passi: cerca «Aeolaeka» e apri la scheda.
  - Atteso in Scivolare nella Terra: «L'aeolaeka può Scavare attraverso qualsiasi materia terrosa, roccia compresa. Quando lo fa, l'aeolaeka si muove alla sua piena Velocità di scavo, senza lasciare tunnel né tracce del suo passaggio.»
- **Lich**.
  - Passi: cerca «Lich» e apri la scheda del lich (livello 12).
  - Atteso in Controincantesimo: inizia con «Innesco Una creatura lancia un incantesimo che il lich ha preparato. Effetto Il lich consuma un incantesimo preparato per contrastare il lancio dello stesso incantesimo da parte della creatura innescante.» e contiene «tenta di controbilanciare».
- **Profeta dei Vermi** (Worm Prophet).
  - Passi: cerca «Profeta dei Vermi» e apri la scheda.
  - Atteso in Discorporare: «Quando il viandante sciame viene ridotto a 0 PF…» e contiene «Gli invertebrati hanno una riserva comune di 40 PF». In nessuna capacità compare «camminatore sciame».
  - Atteso in Forma di Sciame: inizia con «(Concentrazione) Il viandante sciame si disgrega in uno sciame informe delle creature che lo compongono.»
- **Betobeto-san**.
  - Passi: cerca «Betobeto» e apri la scheda.
  - Atteso in Passo d'Ombra: contiene «fa un Passo per un istante nel Piano delle Ombre e poi ne torna, ricomparendo fino a 9 m di distanza dal punto di partenza».
- **Tempesta del Destino** (Destiny Tempest), ultima creatura del lotto.
  - Passi: cerca «Tempesta del Destino» e apri la scheda.
  - Atteso in Suono senza Voce: «(Aria, Emozione, Paura, Mentale, Occulto) Una creatura danneggiata dal Colpo di sussurro strisciante della tempesta del destino deve riuscire in un tiro salvezza base di Volontà CD 33 o diventare Spaventata 2.»

### T11

- **Dibrasgorth** (prima creatura del lotto).
  - Passi: cerca «Dibrasgorth» e apri la scheda.
  - Atteso in Vista Planare: contiene «nei piani contigui a quello in cui si trova» e «se si trova nell'Universo, può vedere nel Piano Etereo e nell'Oltretomba».
- **Millindemalion**.
  - Passi: cerca «Millindemalion» e apri la scheda.
  - Atteso in Lancio del Cappello: inizia con «(Manipolare, Mentale, Primordiale)», contiene «con un modificatore di +27 e un incremento di gittata di 6 m» e «Fedora Incatenante Il bersaglio sente un peso enorme che lo schiaccia dal cappello e subisce una penalità di circostanza di –3 m alle sue Velocità.»
- **Gigante delle Maree** (Tide Giant).
  - Passi: cerca «Gigante delle Maree» e apri la scheda.
  - Atteso in Marea di Sangue: inizia con «(Primordiale, Acqua) Il gigante delle maree Nuota, o Nuota due volte se il suo mantello dell'alta marea è attivo.» e contiene «2d6 danni persistenti da sanguinamento (tiro salvezza base di Riflessi CD 24)». I dadi devono restare cliccabili.
- **Gigante d'Ombra** (Shadow Giant).
  - Passi: cerca «Gigante d'Ombra» e apri la scheda.
  - Atteso in Catena d'Ombra: inizia con «(Divino, Ombra, Teletrasporto)» e finisce con «tiro salvezza di Volontà CD 33, altrimenti viene teletrasportato in uno spazio libero entro la portata normale del gigante d'ombra.»
- **Gylou**, ultima creatura del lotto.
  - Passi: cerca «Gylou» e apri la scheda.
  - Atteso in Perspicacia Indispensabile: inizia con «Frequenza una volta al giorno Innesco Il gylou tenta una prova di abilità ma non ha ancora tirato».

### T12

- **Ozthoom** (prima creatura del lotto).
  - Passi: cerca «Ozthoom» e apri la scheda.
  - Atteso in Doppi d'Ombra: inizia con «(Concentrazione, Illusione, Luce, Occulto, Ombra, Evocato) Da 1 a 3 azioni Frequenza una volta al giorno» e contiene «crea un duplicato d'ombra in un punto qualsiasi entro 18 m da sé».
- **Berberoka**.
  - Passi: cerca «Berberoka» e apri la scheda.
  - Atteso in Consumare il Lago: contiene «consuma fino a circa 5.700 litri d'acqua al minuto e diventa impregnato d'acqua» e finisce con «la sua Velocità si riduce a 4,5 m. Effetto: Impregnato d'Acqua».
- **Mukradi**.
  - Passi: cerca «Mukradi» e apri la scheda.
  - Atteso in Respirare Energia: contiene «tiro salvezza base di Riflessi CD 36» e «Fauci Acide (Acido) Linea di acido larga 3 m e lunga 18 m che infligge 16d6 danni da acido. Fauci Fiammeggianti (Fuoco) Cono di fuoco di 18 m che infligge 16d6 danni da fuoco. Fauci Folgoranti (Elettricità) Linea di elettricità di 36 m che infligge 16d6 danni da elettricità.»
- **Vidileth**.
  - Passi: cerca «Vidileth» e apri la scheda.
  - Atteso in Plasmare la Carne: inizia con «(Maledizione, Manipolare, Occulto) Requisiti L'ultima azione del vidileth è stata un Colpo di artiglio riuscito» e contiene «a scelta del padrone velato, Maldestro 2, Infiacchito 2 oppure una penalità di stato di –3 m alla Velocità».
- **Signore Supremo Nosferatu** (Nosferatu Overlord).
  - Passi: cerca «Nosferatu» e apri la scheda del signore supremo.
  - Atteso in Comandare il Servo: «(Uditivo, Divino, Mentale) Requisiti Uno dei servi del nosferatu è presente e può sentire il nosferatu Effetto Il nosferatu dà un singolo comando a uno dei suoi servi, che il servo esegue al meglio delle sue capacità durante il suo turno successivo.»
- **Campione Cavaliere Tombale** (Graveknight Champion).
  - Passi: cerca «Cavaliere Tombale» e apri la scheda del campione.
  - Atteso: la capacità si intitola «Maledizione del Cavaliere Tombale». Il testo contiene «Stadio 2 Condannato 2, penalità di –3 m alle Velocità e non può togliersi l'armatura (1 giorno)» e finisce con «Effetto: Maledizione del Cavaliere Tombale».
- **Zhuraita**, ultima creatura del lotto.
  - Passi: cerca «Zhuraita» e apri la scheda.
  - Atteso in Decostruire: contiene «tentando una prova di controbilanciamento di 1d20+28 (rango di controbilanciamento 8)», con il dado cliccabile.
  - Atteso in Scudo della Tesi: «Un cerchio rotante di tomi circonda lo zhuraita fino all'inizio del suo turno successivo. Finché Scudo della Tesi è attivo, lo zhuraita ottiene un bonus di circostanza di +2 alla CA e ha la condizione Occultato.»

## Non verificato

- Nessuna verifica nel browser; `qa:lingua-layout` non lanciato.
- Suite completa, `test:isolated` completo, `tsc -b`, build e audit degli effetti non lanciati: da regola girano in CI (cambiano solo file JSON di testi e il report).
- L'unione con i branch T5-T9 e T13-T15 non è provata: le 5 chiavi in comune faranno diventare rossa `creatureTextGuards` finché non se ne cancella una copia. t14 e t15 non erano ancora sul branch remoto.
- Le traduzioni non hanno avuto una seconda lettura indipendente, ma solo la mia revisione dopo quella dei subagenti.

## Advisor

Consultato due volte.
- **Prima della traduzione:** metodo dei subagenti e regole fisse.
- **Prima della PR**, con 7 rilievi, tutti seguiti:
  - segnaposto nel report;
  - Wemmuth classificato male: ora è un errore dei dati, reso come il libro, e la stessa correzione vale per la Massa Carnivora di T10;
  - motivo non verificato delle 115 creature su 118: ora ci sono i nomi delle tre;
  - termini nuovi da confrontare con i branch paralleli: trovato il conflitto swarm strider T7/T13;
  - forma delle lezioni;
  - `check:delegato` da lanciare;
  - sezioni «File cambiati» e «Decisioni richieste» da aggiungere.

## Candidati

- **Candidato hook:** `npx vitest --run --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` (senza `minForks`) → aggiungere `--poolOptions.forks.minForks=1`. La lezione esiste già (`LEZIONI-AGENTI.md` riga 23, `docs/lezioni/test-tipi-lint.md` riga 125), ma i brief scrivono solo `maxForks=2` e l'errore si è ripetuto.
- **Lezione nuova:** `docs/lezioni/shell-comandi.md` — il conteggio `Get-CimInstance Win32_Process | ? CommandLine -match 'vitest'` dei brief conta anche le shell, compresa quella che conta, e non scende mai a 0; meglio filtrare `-Filter "Name='node.exe'"`.
- **Candidato strumento:** un controllo delle chiavi «en» in comune tra i lotti delle sessioni parallele (`git show <branch>:<file>`, come `dup.cjs`), da lanciare prima di tradurre: evita doppioni e rese divergenti all'unione.

## Misure

- Inizio 16:15, fine 17:10 del 4/12.
- Caratteri italiani: T10 49.540, T11 51.103, T12 50.384 (totale 151.027, contro 133.681 inglesi).

## File cambiati

- `src/data/i18n/creatures-mc-texts/t10.it.json`, `t11.it.json`, `t12.it.json`: creati dall'estrattore (solo `en`), poi compilati gli `it`. Nessun effetto sul codice: l'archivio del GM li legge con `useCreatureTexts()` quando la lingua è l'italiano.
- `docs/report/creature-t10-t12.md`: questo report.
- `docs/lezioni/shell-comandi.md`: una riga (lezione sul conteggio dei vitest).
- `src/data/i18n/feats.it.json` (dopo la revisione, su richiesta del coordinatore): nella Dedizione del Maestro del Sapere (`lyD6eXl4wc7Pq61q`, inglese «skill checks with Bardic Lore») l'ultimo «Conoscenza Bardica» diventa «Tradizione Bardica», come in `translations.ts`.
- `src/data/i18n/creatures-summon-abilities.json` (dopo la revisione, su richiesta del coordinatore): Graveknight's Curse = «Maledizione del Cavaliere Tombale». Cambia l'intestazione della capacità nell'archivio del GM in italiano.

## Correzioni dopo la revisione della PR

Il coordinatore ha segnalato 0 alte, 1 media e 4 basse; tutte corrette.
- **M1:** Wemmuth, Inglobare (T12 n.124). Prima l'ho corretto in «Fuggire», senza CD. Poi il coordinatore, vista la riga del libro (MC2 riga 29388, «Escape DC 33»), ha confermato la resa originale: «Fuggire CD 33». La CD viene dal libro, come per la Massa Carnivora (T10 n.130).
- **B1:** serpente di mare, Capsize (T10 n.79): «Conoscenza (Navigazione)».
- **B2:** «danni <tipo> persistenti». Il grep sui tre file ha trovato T10 n.91 (perforanti) e T12 n.76 (taglienti e spirituali); nessun «mentali».
- **B3:** betobeto-san, Passo d'Ombra (T10 n.15): Shadow Plane = «Piano delle Ombre». Gli altri «Oltretomba» (T11 n.1 e n.6) traducono Netherworld e restano.
- **B4:** Campione Cavaliere Tombale (T12 n.36): «penalità di –3 m», senza «di stato».
- **Fuori PR:** «Maledizione del Cavaliere Tombale» in `creatures-summon-abilities.json:124` e negli «Effetto:» di T11 n.123 e T12 n.36.
- **Seconda rilettura** (N1-N5):
  - N1: Okenevem, Divine Defenders (T12 n.76), già corretta con B2;
  - N3: Regina delle Lampadi, Inspiration (T12 n.54): lore muse = «musa Enigma», come la musa del bardo nel remaster (`classSpecializations.ts`, nameIt «Enigma»);
  - N4: Fonte del Tutto, Overflowing Tide (T12 n.120): «spingendo di 6 m le creature nell'area (o di 3 m con un tiro salvezza riuscito)»;
  - N5: Xiuh Coatl, Instrument of Retribution (T10 n.96): «arma +2 colpo potente superiore infuocata scossa», perché la runa shock è «scossa» (`equipment.it.json`).
- **N2 non applicata:** Hyakume, Lore Master (T12 n.38), Bardic Lore = «Tradizione Bardica». È il nome di `translations.ts` (righe 902 e 3831: talento e abilità), e `feats.it.json` lo usa 4 volte contro 1 «Conoscenza Bardica». Decide il coordinatore.
- Dopo la seconda rilettura: guardie mirate (11 file, 98 test) e chiavi orfane (3 file, 5 test) di nuovo verdi.
- Controlli rifatti dopo le correzioni:
  - guardie mirate (stesso comando di sopra): 11 file, 98 test verdi;
  - chiavi orfane: 3 file, 5 test verdi;
  - `check.cjs`: solo i falsi positivi elencati sopra;
  - `test:guardie` non rilanciato: cambiano solo degli «it» e un nome di capacità, coperti dalle guardie mirate (`creatureTextEffettiIt`, `summonTexts`, `glossarioVietati`, `nomiDuplicati`).

## Decisioni richieste

1. **Termini nuovi da approvare:** 20 (T11 13, T12 7), con proposta e alternativa nelle tabelle dei lotti.
2. **swarm strider:** «viandante sciame» (T7, T10) o «camminatore sciame» (T13)? Proposta: viandante.
3. **Chiavi in comune all'unione:** 5 voci identiche a T7 e T8; chi unisce tiene una copia sola, altrimenti `creatureTextGuards` diventa rossa.
4. **Shield Block:** «Parata con lo Scudo» (intestazioni, scheda) o «Blocco con lo Scudo» (talenti, glossario riga 336)? Proposta: Parata ovunque.
5. **Forge of Creation:** Fucina (proposta) o Forgia; **Heaven:** Cielo (proposta) o Paradiso.
6. **Incoerenze di T11 ancora aperte:** Freddo Ustionante, Terra Vorace, Spell Riposte, Injury (Graveknight's Curse è risolta).
7. **Errori dei dati:** confermare le rese fedeli al libro (Zhuraita 1d20+28, Inglobare della Massa Carnivora e del Wemmuth con «Fuggire CD 33» (confermato dal coordinatore); Venator «tiro salvezza base», Abitatore del Profondo Anziano «Fallimento critico») oppure scegliere le alternative fedeli ai dati.
