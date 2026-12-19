# Creature T2: testi delle capacità dei Monster Core, livello −1…3, parte 2 di 3

## Esito

Fatto. Branch `claude/creature-t02-398e63`, PR in bozza verso `lavoro/migliorie-6`.
- Tradotte tutte le **143 voci** di `src/data/i18n/creatures-mc-texts/t02.it.json`: 44.011 caratteri inglesi, 49.359 italiani (+12,2 %).
- **Prima creatura della parte:** Jinkin (1, `jinkin`), come atteso: l'estrattore con `--expect-first jinkin` è passato. I testi del Jinkin sono però già tutti coperti da altri file o dalle famiglie a regola, quindi la **prima voce del file** è del Kobold Scout (Esploratore Coboldo).
- **Ultima creatura:** Pipefox (2, `pipefox`). In tutto 119 creature.
- **Misure:**
  - inizio 23:57:25 del 3/12;
  - estrazione committata alle 23:58;
  - preparazione (nomi, glossario, manuale) e traduzione insieme fra le 23:58 e le 00:09 del 4/12: circa 11 minuti;
  - test, `test:guardie`, ritocchi dopo l'advisor e report fino alle 00:21; poi commit e PR.
- **Token:** contesto della sessione a 334.202 token (84 % di 400.000) alle 00:20, di cui 249.702 di messaggi. Quota settimanale «tutti i modelli» al 53 % (il dato di partenza non è stato letto). Il file è stato scritto con una sola scrittura di circa 100.000 caratteri (inglese più italiano).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/i18n/creatures-mc-texts/t02.it.json` (nuovo) | 143 testi tradotti. `names` vuoto: l'estrattore non ha trovato nomi di capacità senza resa. |
| `docs/lezioni/test-tipi-lint.md` | Una riga: errore RangeError della config isolata con `--poolOptions.forks.maxForks`. |
| `docs/report/creature-t02.md` | Questo report. |

Nessun file di codice toccato: la traduzione si cerca al momento della resa (`summonTextIt`, `actionTextIt`), come in T1.

**Altri lettori controllati:**
- `parseUUIDAnnotation` per i 9 rimandi «Effect: …» (`creatureTextEffettiIt` verde, 0 rese diverse);
- guardie dei testi (`creatureTextGuards`), chiavi (`creatureTextKey`), chiavi orfane (3 file `*.orphans` della config isolata);
- `creatureShadeAstral` (lo shade del Piano Astrale in `creatures-extra-texts/x02`, stessa famiglia delle 22 voci shade).

### Scelte di resa

- **Shade (22 voci).** La frase comune e le etichette vengono da `creatures-extra-texts/x02.it.json` (Shade del Piano Astrale): «Linguaggio», «Capacità aggiuntiva», «Mischia», «Danno 1d8+2 contundente». Così le 23 varianti si leggono uguali. È diverso dal «Danni … perforanti» del cambiare forma di T1: ho scelto la famiglia.
- **Lingue** da `src/data/languages.ts`: Daemonic = Demoniaco, Utopian = Utopico, Cthonian = Ctonio, Empyrean = Empireo, Diabolic = Diabolico, Protean = Proteano, Shadowtongue = Lingua d'Ombra, Sussuran = Sussurrante, Pyric = Pirico, Thalassic = Talassico; Requian, Jyoti, Aklo, Petran, Talican e Muan restano in originale come lì.
- **Nomi dei piani** tradotti come nelle intestazioni già approvate (`abilityNameIt`) e nel resto dei dati: Ossario, Fucina della Creazione, Elisio, Piano Etereo, Cielo, Inferno, Universo, Abisso, Dimensione dei Sogni, Piano delle Ombre; Abaddon, Axis, Dead Vault, Maelstrom e Nirvana in originale. Dove il testo dei dati usa un nome diverso dal libro, ho tradotto fedelmente i dati (tabella «Errori dei dati» sotto).
- **Atteggiamenti e azioni:** unfriendly = scortese (glossario, riga 117); Reposition = Riposizionarsi (nome dell'azione, come «si Riposiziona» nel bestiario); disbelieve = «non credere a» (come nel bestiario).
- **Tratti** da `traitNameIt`, **condizioni** da `getConditionNameIt`, **azioni** (Muoversi, Passo, Rotolare Attraverso, Fare Buona Impressione…) da `getContentNameIt('action')`.
- **Nomi dei Colpi** da `strikeNameIt` (pugno, fauci, artiglio, baccello di spore, casa infuriata, fronte…), in minuscolo nel testo come in T1.
- **Incantesimi:** Forma di Vapore, Luce Rivelatrice, Maledizione del Marinaio, Unione con le Piante, Velo di Riservatezza, Esplosione Spirituale. **Oggetti:** Fuoco dell'Alchimista Inferiore, Elisir di Vita Inferiore, Palla di Fumo Inferiore, Veleno di Letargia, runa Tocco Spettrale.
- **Rimandi «Effetto: …».** Battle Cry e Cover hanno una resa nel parser («Grido di Battaglia», «Copertura»). Gli altri 7 (Filth Wave, Hurl Net, Protean Anatomy, Light of Truth, Elemental Field, Take Them Down!, Inspiring Display) non ne hanno: ho usato il nome italiano della capacità, come T1 con «Folleggiare Distraente». Il test resta verde perché il parser non conosce quei nomi.
- **Famiglie ripetute** scritte con le stesse frasi: Morso Peccaminoso ×4 (identiche salvo la condizione finale), Cambiare Forma ×7, Respiro Profondo ×3, Movimento Nascosto ×2 (stessa costruzione «Nascosto … per una creatura»).
- **Anatomia Proteiforme:** ripresa dal bestiario, ma con «effetti di polimorfismo» (come il tratto Polimorfismo) al posto di «effetti di metamorfosi» del bestiario: incoerenza segnalata sotto.
- **Testi già tradotti altrove** per altre creature (stessa capacità, numeri diversi): ripresi parola per parola e cambiati solo nei numeri o nella creatura.
  - Da T1: Sussurri del Ghoul (CD 18), Conoscenza della Tomba (+8), Gracidio Terrificante e Presa con la Lingua (Guerriero Boggard), Zampettare.
  - Dal bestiario: Anatomia Proteiforme, Percezione dell'Entropia, Squarciare («Squarciare con il Morso», come «Squarciare con gli Artigli»).
- **Rese prese da dati già esistenti** (non sono termini nuovi):
  - weak adjustments = aggiustamenti Debole (glossario, riga L9);
  - lesser cover = copertura minore (`it.ts`);
  - hazardous terrain = terreno pericoloso;
  - favored weapon = arma preferita;
  - Household Lore = Conoscenza (Economia Domestica) (`loreSubtypeTranslations`);
  - raccoon dog = cane procione;
  - untyped damage = danni senza tipo;
  - range increment = incremento di gittata;
  - rakshasa e kami in originale, psychopomp = psicopompo.

## Dopo la revisione di #467 (0 alte, 0 medie, 2 basse; approvazioni dell'utente del 2026-12-04, riferite dal coordinatore)

- **Approvati dall'utente:**
  - i 4 termini nuovi;
  - i nomi del Monster Core 2 per le 5 shade;
  - «Ciotola sulla Testa» per Head Bowl.
- **`t02.it.json`, solo nei campi «it»:**
  - Linguaggio Empireo, Terre dei Sogni, Oltretomba, Fratture Esterne, tratto (Legno);
  - «Squarciare con il Morso» con la maiuscola, come la voce Rend.
- **Bestiario (fix ammessi in questo lotto):**
  - `lotto-1` e `lotto-2`: «Un Fendente» → «Una Sferzata» (Swipe, come l'intestazione);
  - `lotto-2`: «marciume zombie» → «putrefazione zombie»; `names`: Head Bowl = «Ciotola sulla Testa» (era l'unica occorrenza);
  - `lotto-1`: «effetti di metamorfosi» → «effetti di polimorfismo».
- **Intestazione della shade:** `creatures-summon-abilities.json` (unica occorrenza) ora dice «Incarnazione Planare - Fratture Esterne (Le Larve)».
- **Glossario:** una riga per il lotto T2 sotto quella di T1.
- **Controlli dopo i fix:**
  - confronto con l'estrazione: 0 differenze;
  - 10 file di test, 112 verdi: `creatureTextGuards`, `summonTexts`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureChunks`, `creatureShadeAstral`, `nomiDuplicati`, `glossarioVietati`, `summonLocalization`, `bestiaryFamilies`;
  - chiavi orfane (config isolata): 2 file, 3 test verdi;
  - `test:guardie` non rilanciato dopo i fix.
- Le tabelle sotto («Errori dei dati», incoerenze) descrivono lo stato prima della revisione: ora vale la colonna «Proposta dal libro».

## Termini nuovi (4)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| Master's Eyes (attività) | Occhi del Maestro | Occhi del Padrone | Designate Master (Raktavarna): segue «Designare il Maestro», già approvato |
| planar thread | filo planare | filo dei piani | Iivlar Weaving (Saggio Nato dai Jotun) |
| sinspawn (nome generico) | progenie del peccato | progenie peccaminosa | Sinful Bite (Progenie dell'Invidia, della Gola, dell'Avidità, della Lussuria) |
| afterimage | immagine residua | immagine fantasma | Shadowplay (Lama Sussurrante Wayang) |

### Incoerenze con nomi già approvati (segnalate, non toccate)

- **Swipe.** L'intestazione mostra «Sferzata» (`abilityNameIt`), ma i lotti del bestiario scrivono nel testo «Un Fendente conta come due attacchi». In T2 ho usato «Una Sferzata», come l'intestazione. Uno dei due andrebbe allineato all'altro.
- **Zombie Rot.** L'intestazione mostra «Putrefazione Zombie»; il testo del bestiario (`lotto-2`) dice «marciume zombie». In T2 ho usato «putrefazione zombie».
- **Shade (Outer Rifts).** Il nome della creatura è «Shade (Fratture Esterne)», l'intestazione della capacità «Incarnazione Planare - Abisso (Le Larve)». Il testo dice «Abisso», come i dati.
- **Polymorph nel testo.** Il bestiario (Anatomia Proteiforme) scrive «effetti di metamorfosi»; T2 scrive «effetti di polimorfismo», come il tratto.
- **Head Bowl.** Il nome approvato è «Ciotola di Teschio», ma la capacità parla della conca sulla testa del kappa (non di un teschio). Nel testo ho scritto «ciotola». Il nome si potrebbe correggere in «Ciotola sulla Testa».

### Errori dei dati inglesi (confrontati con il Monster Core 2 in `Manuali txt`)

Come chiede il brief, l'italiano traduce fedelmente i dati. Per correggerlo come il libro (come M1 di T1 per i wisp) basta un ok: la resa proposta è nell'ultima colonna. L'«en» resta invariato, perché è la chiave.

| Creatura · capacità | Dati Foundry | Monster Core 2 | Italiano scritto (fedele) | Proposta dal libro |
|---|---|---|---|---|
| Shade (Elysium) | Language Celestial | Language Empyrean (p. 282) | Linguaggio Celestiale | Linguaggio Empireo |
| Shade (Dreamlands) | Dimension of Dreams | Dreamlands | Dimensione dei Sogni | Terre dei Sogni (= intestazione) |
| Shade (Netherworld) | Shadow Plane | Netherworld | Piano delle Ombre | Oltretomba (= intestazione) |
| Shade (Outer Rifts) | Abyss | Outer Rifts | Abisso (= intestazione) | Fratture Esterne (= nome della creatura) |
| Shade (Plane of Wood) | tratto (Metal) | non stampato per variante; «gain any trait associated with creatures from their plane» | (Metallo) | (Legno), dedotto dalle altre varianti elementali |

Errori presenti anche nel libro: ho tradotto il senso evidente e lo segnalo.

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Danzatore delle Dune Suli · Distracting Dance | «takes a –2 circumstance bonus to Perception checks» | «subisce una penalità di circostanza di –2» |
| Saggio Nato dai Jotun · Plane-Hopper Dash | «a +5-status bonus to their Speed» (senza unità; libro p. MC2 riga 16735) | «bonus di stato di +1,5 m alla sua Velocità» |
| Ostovite · Scuttle Away | «The ostovite within Steps or Strides» | «L'ostovite fa un Passo o si Muove» |

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part 2 --expect-first jinkin`: t02 scritto, 143 voci, 0 nomi senza resa; confini T1/T2/T3 identici al report di T1. Commit `2e370e2b5`.
- Confronto con il commit di estrazione (script nello scratchpad): 0 differenze in `en`, `name`, `creatures`; 143 voci, 0 «it» vuoti; dadi e CD uguali all'inglese in tutte le voci; nessuna unità imperiale.
- Stesso estrattore con `--dry`: 143 voci, già tradotte 143, nessuna «ATTENZIONE».
- `npx vitest run creatureTextGuards, summonTexts, creatureChunks, creatureTextKey, creatureTextEffettiIt` (maxForks=2): 5 file, 28 test verdi; «effetti con resa diversa dal parser: 0».
- `npx vitest run creatureShadeAstral, creatureN1, creatureN2, creatureN3, creatureD1, creatureOriginal, creatureNames.unique` (maxForks=2): 7 file, 33 test verdi.
- `npx vitest run luoghiGolarion, summonTexts.caricamento` (maxForks=2): 2 file, 14 test verdi.
- `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`: 3 file, 5 test verdi (nessuna chiave orfana). Con `--poolOptions.forks.maxForks=2` era uscito con RangeError senza eseguire test (vedi «Lezione nuova»).
- test:guardie: verde in 226 s (00:12:12-00:16:10), tutte e tre le corse (principale, audit, isolati).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<3 file>"`: VERDE (area, residui, tsc -b 0 errori, chiavi i18n, dati intatti, fixture QA), 00:16:19-00:17:41.

## Checklist

1. Test rosso prima del fix: n.a. Nessuna logica cambiata; le guardie dei testi sono già scritte e girano su tutti i file (vedi sotto).
2. Stringhe in entrambe le lingue: sì. L'inglese resta la chiave; l'italiano c'è per tutte le 143 voci.
3. Nomi inglesi nell'interfaccia italiana: sì. Distanze in metri, niente ft o lb (guardia verde). Restano in originale solo i nomi propri già approvati (shade, pneuma, nixie, kappa, kami, wayang…).
4. Slug e `_id`: n.a. (nessun registro).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: le stesse stringhe passano per la stessa funzione di resa. Le ricette sotto coprono 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì. I conteggi vengono dall'estrattore e dallo script di confronto.
11. Regola dal manuale: n.a. per le regole. Gli errori dei dati sono confrontati con il Monster Core 2 (tabella sopra).
12. Advisor: consultato prima di scrivere e prima di dichiarare finito (sezione «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì. Lanciati tutti i test che nominano `creatures-mc-texts` o `creatureTextSources` (grep) e i test delle creature N1-N3, D1 e shade.
15. Tutte le strade dello stesso dato: sì. Rimandi «Effetto:» controllati con `parseUUIDAnnotation`. I nomi nel testo coincidono con le intestazioni (`abilityNameIt`), salvo le incoerenze già approvate segnalate sopra.
16. Collisioni e doppioni: sì. «Nessuna chiave in due file» è verde (`creatureTextGuards`). L'estrattore esclude i testi delle altre cartelle e quelli già visti.

## Test visti rossi prima del fix

Nessuno: il lotto aggiunge solo traduzioni, senza logica. Le guardie (`creatureTextGuards`, `creatureTextEffettiIt`, `summonTexts`) erano verdi già al primo giro sul file tradotto.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e 375. Nessuna fixture: sono creature dell'archivio.

- **Esploratore Coboldo** (Kobold Scout).
  - Passi: cerca «Esploratore Coboldo» e apri la scheda.
  - Atteso in Costruire una Trappola: inizia con «(Manipolare) L'esploratore coboldo crea una trappola rudimentale» e contiene «1d6 danni perforanti e 1 danno persistente da sanguinamento con un tiro salvezza base di Riflessi CD 16». I dadi devono restare cliccabili.
- **Melma di Fogna** (Sewer Ooze).
  - Passi: cerca «Melma di Fogna» e apri la scheda.
  - Atteso in Ondata di Sudiciume: contiene «una penalità di –3 m alle sue Velocità per 1 minuto» e finisce con «Effetto: Ondata di Sudiciume».
- **Shade (Elisio)**.
  - Passi: cerca «Shade (Elisio)» e apri la scheda.
  - Atteso in Incarnazione Planare - Elisio (I Prescelti): contiene «Santificazione sacra Linguaggio Empireo Capacità aggiuntiva immune ad Accecato e Abbagliato Mischia pugno +7, Danno 1d8+2 contundente».
- **Progenie dell'Invidia** (Envyspawn).
  - Passi: cerca «Progenie dell'Invidia» e apri la scheda.
  - Atteso in Morso Peccaminoso: finisce con «Fallimento critico: Nauseata 2 più Infiacchita 2 per 1 minuto».
- **Pipefox**.
  - Passi: cerca «Pipefox» e apri la scheda.
  - Atteso in Erudizione Rapida: «(Concentrazione) Requisiti Il pipefox ha visto lanciare un trucchetto nell'ultimo minuto; Effetto Il pipefox può lanciare il trucchetto che ha visto come incantesimo arcano innato per 1 minuto.»

## Non verificato

- Nessuna verifica nel browser; `qa:lingua-layout` non lanciato.
- Non lanciati la suite completa, `test:isolated` per intero (lanciati solo i tre test delle chiavi orfane) e gli audit: sono controlli del coordinatore.
- Token consumati: non letti.
- Il tratto del Wood Pneuma non è stampato nel libro per singola variante: la scelta «(Legno)» si basa sulla regola «gain any trait associated with creatures from their plane» e sulle altre cinque varianti elementali.

## Advisor

2 consultazioni:
1. Prima di scrivere: controllo dei rimandi «Effetto:» con `parseUUIDAnnotation`, nomi dell'intestazione contro il testo (Swipe, Zombie Rot), frase comune degli shade presa da x02, lingue da `languages.ts`, errori dei dati confrontati col libro, tratti e condizioni dalle funzioni dell'app.
2. Prima della PR: resa fedele ai dati per le 5 voci shade (il brief lo chiede; prima avevo seguito il libro), «Riposizionarsi», «scortese», «non credere a», Movimento Nascosto uniforme, incoerenza «metamorfosi/polimorfismo», misure e token letti. Dopo questi ritocchi: confronto con l'estrazione (0 differenze) e `creatureTextGuards`, `summonTexts`, `creatureTextEffettiIt` di nuovo verdi (19 test, 00:20); `test:guardie` e `check:delegato` non rilanciati dopo i ritocchi (solo testo dentro `it`).

## Lezione nuova / Candidato strumento

- Lezione nuova: docs/lezioni/test-tipi-lint.md — con `--config vitest.isolated.config.ts` l'opzione `--poolOptions.forks.maxForks=2` dà «RangeError: options.minThreads and options.maxThreads must not conflict» e nessun test parte; senza opzioni di pool e con il filtro per nome (`bestiaryTexts.orphans`) i test girano.
- Candidato strumento: anche qui, come in T1, i nomi italiani di creature, capacità, Colpi, incantesimi, tratti, condizioni e rimandi «Effetto:» li ho raccolti con due script di appoggio nello scratchpad (`abilityNameIt`, `creatureNameIt`, `strikeNameIt`, `getContentNameIt`, `traitNameIt`, `getConditionNameIt`, `parseUUIDAnnotation`). Un'opzione `--glossario` dell'estrattore che li stampi per il lotto, insieme ai testi della stessa capacità già tradotti in altri file, li renderebbe uguali per T3-T15 → script (estensione di `extract-mc-texts.mjs`).
- Candidato strumento: un controllo che confronti il nome italiano di una capacità nell'intestazione con quello usato nel testo della stessa voce («Una Sferzata/un Fendente conta…», «putrefazione/marciume zombie») vedrebbe le incoerenze tra lotti → test sui `creatures-*-texts`.
